import { describe, expect, it, vi } from 'vitest'
import { createGMFetch, createGMXHRClass, referrerFor } from '../src/net/gm-fetch'
import type { GMRequest, GMRequestOptions } from '../src/net/gm-fetch'

function requestWithBlob(body = 'hello'): GMRequest {
  return (details) => {
    setTimeout(() => {
      details.onload?.({
        status: 200,
        statusText: 'OK',
        responseHeaders: 'Content-Type: text/plain\r\nX-Test: yes',
        response: new Blob([body], { type: 'text/plain' }),
        finalUrl: details.url
      })
    }, 0)
    return { abort: vi.fn() }
  }
}

describe('GM fetch adapter', () => {
  it('resolves a Response with headers, status and body', async () => {
    const fetchFn = createGMFetch({ request: requestWithBlob() })
    const response = await fetchFn('https://example.com/data')
    expect(response.status).toBe(200)
    expect(response.statusText).toBe('OK')
    expect(response.headers.get('x-test')).toBe('yes')
    expect(await response.text()).toBe('hello')
  })

  it('resolves protocol-relative URLs before calling the manager', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        details.onload?.({ status: 200, response: new Blob(['']) })
        return { abort: vi.fn() }
      }
    })

    await fetchFn('//fonts.gstatic.com/font.woff2')
    expect(seen[0]?.url).toBe(new URL('//fonts.gstatic.com/font.woff2', location.href).href)
  })

  it('times out a manager request that never calls back', async () => {
    vi.useFakeTimers()
    try {
      const abort = vi.fn()
      const fetchFn = createGMFetch({
        request: () => ({ abort }),
        timeout: 1_000
      })
      const promise = fetchFn('https://example.com/stuck')
      const assertion = expect(promise).rejects.toMatchObject({ name: 'TimeoutError' })
      await vi.advanceTimersByTimeAsync(1_000)
      await assertion
      expect(abort).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('passes method, headers and body to the manager request', async () => {
    const seen: GMRequestOptions[] = []
    const request: GMRequest = (details) => {
      seen.push(details)
      details.onload?.({
        status: 201,
        responseHeaders: 'Content-Type: text/plain',
        response: new Blob(['ok'])
      })
      return { abort: vi.fn() }
    }

    const fetchFn = createGMFetch({ request })
    await fetchFn('https://example.com', {
      method: 'POST',
      headers: { 'X-Custom': '1' },
      body: 'a=1'
    })

    const details = seen[0]
    expect(details?.method).toBe('POST')
    expect(details?.data).toBe('a=1')
    expect(details?.headers).toMatchObject({ 'x-custom': '1' })
  })

  it('rejects network errors and ignores non-2xx status bodies', async () => {
    const fetchFn = createGMFetch({
      request: (details) => {
        details.onerror?.({ status: 0 })
        return { abort: vi.fn() }
      }
    })
    await expect(fetchFn('https://example.com/fail')).rejects.toThrow(/Network error/)

    const notFound = createGMFetch({
      request: (details) => {
        details.onload?.({
          status: 404,
          responseHeaders: 'Content-Type: text/plain',
          response: new Blob(['missing'])
        })
        return { abort: vi.fn() }
      }
    })
    const response = await notFound('https://example.com/missing')
    expect(response.status).toBe(404)
    expect(response.ok).toBe(false)
    expect(await response.text()).toBe('missing')
  })

  it('retries a rejected resource with the referer the browser would send', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        const retried = details.headers?.Referer !== undefined
        details.onload?.({
          status: retried ? 200 : 403,
          responseHeaders: retried ? 'Content-Type: image/jpeg' : 'Content-Type: text/html',
          response: new Blob([retried ? 'jpeg-bytes' : '<html>403 Forbidden</html>'])
        })
        return { abort: vi.fn() }
      },
      documentUrl: () => 'https://i.pximg.net/img-master/2023/a_p0_master1200.jpg'
    })

    const response = await fetchFn('https://i.pximg.net/img-master/2023/a_p0_master1200.jpg')

    expect(seen).toHaveLength(2)
    expect(seen[0]?.headers).not.toHaveProperty('Referer')
    expect(seen[1]?.headers).toMatchObject({
      Referer: 'https://i.pximg.net/img-master/2023/a_p0_master1200.jpg'
    })
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('jpeg-bytes')
  })

  it('sends the bare origin for a cross-origin resource', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        details.onload?.({
          status: details.headers?.Referer ? 200 : 403,
          response: new Blob(['x'])
        })
        return { abort: vi.fn() }
      },
      documentUrl: () => 'https://www.pixiv.net/artworks/105644468'
    })

    await fetchFn('https://i.pximg.net/img-master/2023/a_p0_master1200.jpg')

    expect(seen[1]?.headers?.Referer).toBe('https://www.pixiv.net/')
  })

  it('keeps the first response when the retry does not help', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        details.onload?.({
          status: 403,
          responseHeaders: 'Content-Type: text/html',
          response: new Blob([`failed-${seen.length}`])
        })
        return { abort: vi.fn() }
      },
      documentUrl: () => 'https://i.pximg.net/img/a.jpg'
    })

    const response = await fetchFn('https://i.pximg.net/img/a.jpg')

    expect(seen).toHaveLength(2)
    expect(response.status).toBe(403)
    expect(await response.text()).toBe('failed-1')
  })

  it('does not retry when the caller already set a referer', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        details.onload?.({ status: 403, response: new Blob(['no']) })
        return { abort: vi.fn() }
      }
    })

    await fetchFn('https://i.pximg.net/img/a.jpg', { headers: { referer: 'https://example.com/' } })

    expect(seen).toHaveLength(1)
    expect(seen[0]?.headers).toMatchObject({ referer: 'https://example.com/' })
  })

  it('does not retry a request that is not a GET', async () => {
    const seen: GMRequestOptions[] = []
    const fetchFn = createGMFetch({
      request: (details) => {
        seen.push(details)
        details.onload?.({ status: 403, response: new Blob(['no']) })
        return { abort: vi.fn() }
      }
    })

    await fetchFn('https://i.pximg.net/img/a.jpg', { method: 'POST', body: 'a=1' })

    expect(seen).toHaveLength(1)
  })

  it('derives referers the way a browser does', () => {
    const page = 'https://www.pixiv.net/artworks/105644468'
    expect(referrerFor('https://www.pixiv.net/favicon.ico', page)).toBe(page)
    expect(referrerFor('https://www.pixiv.net/favicon.ico#x', page)).toBe(page)
    expect(referrerFor('https://i.pximg.net/img/a.jpg', page)).toBe('https://www.pixiv.net/')
    expect(referrerFor('http://i.pximg.net/img/a.jpg', page)).toBeNull()
    expect(referrerFor('data:image/png;base64,AA', page)).toBeNull()
    expect(referrerFor('https://i.pximg.net/img/a.jpg', undefined)).toBeNull()
    expect(referrerFor('https://i.pximg.net/img/a.jpg', 'not a url')).toBeNull()
  })

  it('aborts the manager request through AbortSignal', async () => {    const abort = vi.fn()
    const fetchFn = createGMFetch({
      request: (details) => ({
        abort: () => {
          abort()
          details.onabort?.({ status: 0 })
        }
      })
    })
    const controller = new AbortController()
    const promise = fetchFn('https://example.com/slow', { signal: controller.signal })
    controller.abort()
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })
    expect(abort).toHaveBeenCalled()
  })
})

describe('GM XMLHttpRequest shim', () => {
  const request: GMRequest = (details) => {
    setTimeout(() => {
      details.onload?.({
        status: 200,
        statusText: 'OK',
        responseHeaders: 'Content-Type: text/plain\r\nX-Test: yes',
        response: new Blob([details.url.includes('json') ? '{"a":1}' : 'hello'], {
          type: 'text/plain'
        })
      })
    }, 0)
    return { abort: vi.fn() }
  }

  it('loads text responses and exposes headers', async () => {
    const GMXHR = createGMXHRClass(request)
    const xhr = new GMXHR()
    const loaded = new Promise<void>((resolve, reject) => {
      xhr.onload = () => resolve()
      xhr.onerror = () => reject(new Error('xhr failed'))
    })

    xhr.open('GET', 'https://example.com/text')
    xhr.responseType = 'text'
    xhr.send()

    await loaded
    expect(xhr.status).toBe(200)
    expect(xhr.statusText).toBe('OK')
    expect(xhr.responseText).toBe('hello')
    expect(xhr.response).toBe('hello')
    expect(xhr.getResponseHeader('x-test')).toBe('yes')
    expect(xhr.getAllResponseHeaders()).toContain('content-type')
    expect(xhr.readyState).toBe(4)
  })

  it('parses JSON responses', async () => {
    const GMXHR = createGMXHRClass(request)
    const xhr = new GMXHR()
    const loaded = new Promise<void>((resolve) => {
      xhr.onload = () => resolve()
    })
    xhr.open('GET', 'https://example.com/json')
    xhr.responseType = 'json'
    xhr.send()
    await loaded
    expect(xhr.response).toEqual({ a: 1 })
  })
})
