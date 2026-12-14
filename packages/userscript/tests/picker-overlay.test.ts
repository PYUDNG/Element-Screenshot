import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { createI18n } from '@element-screenshot/settings'
import type { I18n, SettingsController } from '@element-screenshot/settings'
import PickerOverlay from '../src/ui/PickerOverlay.vue'
import { appMessages } from '../src/messages'
import type { PickerHover, ShotAppApi, ShotState } from '../src/ui/api'

function createApi(
  state: Partial<ShotState> = {},
  i18n?: I18n,
  values: Record<string, unknown> = {}
) {
  const reactiveState = reactive<ShotState>({
    mode: 'picking',
    hover: null,
    box: null,
    marquee: null,
    cursor: { x: 0, y: 0 },
    capturing: false,
    ready: false,
    error: null,
    captureSize: null,
    previewUrl: null,
    toasts: [],
    fab: { left: 0, top: 0, dock: null },
    viewport: { width: 1200, height: 800 },
    input: 'mouse',
    pinching: false,
    resolving: false,
    regionPending: false,
    ...state
  })

  const api = {
    state: reactiveState,
    settings: {
      get: (key: string) =>
        key in values ? values[key] : key === 'capture.borderColor' ? '#2563eb' : undefined
    } as unknown as SettingsController,
    i18n: i18n ?? ({ t: (key: string) => key } as unknown as I18n),
    startPicker: vi.fn(),
    cancel: vi.fn(),
    zoom: vi.fn(),
    cycleScroll: vi.fn(),
    confirm: vi.fn(),
    selectPage: vi.fn(),
    suppressClickAfterRelease: vi.fn(),
    copy: vi.fn(async () => {}),
    save: vi.fn(async () => {}),
    usePreviewFallback: vi.fn(),
    repositionFab: vi.fn(),
    setFabPosition: vi.fn(),
    toast: vi.fn(),
    isUiEvent: () => true
  }

  return api as unknown as ShotAppApi
}

function hover(overrides: Partial<PickerHover> = {}): PickerHover {
  return {
    label: 'div.feed',
    width: 768,
    height: 800,
    rect: { left: 0, top: 0, width: 768, height: 800 },
    contentWidth: 768,
    contentHeight: 1321,
    scrollAxis: 'y',
    scrollable: true,
    depth: 9,
    total: 10,
    fullPage: false,
    inFrame: false,
    frameLevel: 0,
    ...overrides
  }
}

function frame(wrapper: ReturnType<typeof mount>, kind: 'visible' | 'content') {
  return wrapper.find(`[data-frame="${kind}"]`)
}

describe('picker overlay frames', () => {
  it('draws the visible box solid and the scroll content dashed', () => {
    const app = createApi({
      hover: hover(),
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    const visible = frame(wrapper, 'visible')
    const content = frame(wrapper, 'content')
    expect(visible.exists()).toBe(true)
    expect(content.exists()).toBe(true)

    const visibleStyle = (visible.element as HTMLElement).style
    const contentStyle = (content.element as HTMLElement).style
    expect(visibleStyle.height).toBe('800px')
    expect(visibleStyle.borderStyle).toBe('solid')
    expect(contentStyle.height).toBe('1321px')
    expect(contentStyle.borderStyle).toBe('dashed')

    expect(wrapper.text()).toContain('↓1321px')
    expect(wrapper.text()).toContain('768 × 800')
  })

  it('skips the dashed frame when the element does not scroll', () => {
    const app = createApi({
      hover: hover({
        rect: { left: 0, top: 0, width: 320, height: 240 },
        width: 320,
        height: 240,
        contentWidth: 320,
        contentHeight: 240,
        scrollAxis: null,
        scrollable: false
      }),
      box: { left: 0, top: 0, width: 320, height: 240 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(frame(wrapper, 'visible').exists()).toBe(true)
    expect(frame(wrapper, 'content').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('app.hint.scrollable')
  })

  it('reports a horizontal scroll container with a width', () => {
    const app = createApi({
      hover: hover({
        rect: { left: 0, top: 0, width: 600, height: 300 },
        width: 600,
        height: 300,
        contentWidth: 2400,
        contentHeight: 300,
        scrollAxis: 'x'
      }),
      box: { left: 0, top: 0, width: 2400, height: 300 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(wrapper.text()).toContain('→2400px')
    expect(frame(wrapper, 'content').exists()).toBe(true)
  })

  it('marks a layer that lives inside a frame', () => {
    const app = createApi({
      hover: hover({ label: 'div.card', inFrame: true, scrollAxis: null, scrollable: false }),
      box: { left: 0, top: 0, width: 768, height: 800 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(wrapper.text()).toContain('app.hint.inFrame')
    expect(wrapper.text()).toContain('div.card')
  })

  it('does not mark a layer of this document', () => {
    const app = createApi({ hover: hover(), box: { left: 0, top: 0, width: 768, height: 1321 } })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(wrapper.text()).not.toContain('app.hint.inFrame')
  })
})

describe('picker frame badge wording', () => {
  function localized(locale: string) {
    const i18n = createI18n({ locales: appMessages, defaultLocale: 'zh-CN' })
    i18n.setLocale(locale)
    return i18n
  }

  function badge(wrapper: ReturnType<typeof mount>) {
    return wrapper.findAll('span').find((span) => span.classes('bg-sky-50'))
  }

  function mountInFrame(locale: string, frameLevel = 1) {
    const app = createApi(
      {
        hover: hover({
          label: 'div.row',
          inFrame: true,
          frameLevel,
          scrollAxis: null,
          scrollable: false
        }),
        box: { left: 0, top: 0, width: 377, height: 36 }
      },
      localized(locale)
    )
    return mount(PickerOverlay, { props: { app } })
  }

  it('calls a layer inside an iframe 框架, not 帧内', () => {
    const wrapper = mountInFrame('zh-CN')

    expect(badge(wrapper)?.text()).toBe('框架')
    expect(wrapper.text()).not.toContain('帧内')
  })

  it('says iframe in English', () => {
    const wrapper = mountInFrame('en')

    expect(badge(wrapper)?.text()).toBe('iframe')
    expect(wrapper.text()).not.toContain('In frame')
  })

  it('says 頁框 in Traditional Chinese', () => {
    const wrapper = mountInFrame('zh-TW')

    expect(badge(wrapper)?.text()).toBe('頁框')
    expect(wrapper.text()).not.toContain('幀內')
  })

  it('counts nested frames after the same word', () => {
    const wrapper = mountInFrame('zh-CN', 2)

    expect(badge(wrapper)?.text()).toBe('框架×2')
  })
})

describe('touch picker layout', () => {
  it('leaves the desktop bar as it was', () => {
    const app = createApi({
      input: 'mouse',
      hover: hover(),
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(wrapper.find('button[aria-label="app.action.capture"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('app.hint.touchPick')
    const minus = wrapper.get('[data-zoom-step="minus"]')
    const plus = wrapper.get('[data-zoom-step="plus"]')
    expect(minus.classes()).toContain('h-6')
    expect(plus.classes()).toContain('h-6')
    expect(wrapper.text()).toContain('app.hint.pick')
  })

  it('switches to 44px controls and a capture button for touch input', async () => {
    const app = createApi({
      input: 'mouse',
      hover: hover(),
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })
    expect(wrapper.find('button[aria-label="app.action.capture"]').exists()).toBe(false)

    app.state.input = 'touch'
    await nextTick()

    const minus = wrapper.get('[data-zoom-step="minus"]')
    const plus = wrapper.get('[data-zoom-step="plus"]')
    const capture = wrapper.get('button[aria-label="app.action.capture"]')
    expect(minus.classes()).toEqual(expect.arrayContaining(['h-11', 'w-11']))
    expect(plus.classes()).toEqual(expect.arrayContaining(['h-11', 'w-11']))
    expect(capture.classes()).toContain('h-11')
    expect(wrapper.text()).toContain('app.hint.touchPick')

    await capture.trigger('click')
    expect(app.confirm).toHaveBeenCalled()

    const fullPage = wrapper
      .findAll('button')
      .find((button) => button.text().includes('app.hint.fullPage'))
    expect(fullPage).toBeTruthy()
    await fullPage?.trigger('click')
    expect(app.selectPage).toHaveBeenCalled()
  })

  it('disables the capture and layer buttons while resolving or without a target', async () => {
    const app = createApi({
      input: 'touch',
      hover: hover(),
      resolving: true,
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })

    expect(wrapper.get('button[aria-label="app.action.capture"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-zoom-step="plus"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-zoom-step="minus"]').attributes('disabled')).toBeDefined()

    app.state.resolving = false
    app.state.hover = null
    app.state.box = null
    await nextTick()
    expect(wrapper.get('button[aria-label="app.action.capture"]').attributes('disabled')).toBeDefined()
  })

  it('shows the layer chip only while pinching', async () => {
    const app = createApi({ input: 'touch', hover: hover() })
    const wrapper = mount(PickerOverlay, { props: { app } })
    const chip = wrapper.get('[data-layer-chip]')

    expect(chip.classes()).toContain('opacity-0')
    app.state.pinching = true
    await nextTick()
    expect(chip.classes()).toContain('opacity-100')
    expect(chip.text()).toContain('9/10')
    expect(chip.classes()).toContain('bg-white/70')

    app.state.pinching = false
    await nextTick()
    // It fades out after a short grace period instead of vanishing instantly.
    expect(chip.classes()).toContain('opacity-100')
    wrapper.unmount()
  })

  it('keeps a pick surface for touch even when mouse passthrough is on', () => {
    const mouse = createApi({ input: 'mouse' }, undefined, {
      'capture.pointerPassthrough': true
    })
    const mouseWrapper = mount(PickerOverlay, { props: { app: mouse } })
    expect(mouseWrapper.find('[data-element-screenshot-pick-surface]').exists()).toBe(false)

    const touch = createApi({ input: 'touch' }, undefined, {
      'capture.pointerPassthrough': true
    })
    const touchWrapper = mount(PickerOverlay, { props: { app: touch } })
    const surface = touchWrapper.get('[data-element-screenshot-pick-surface]')
    expect(surface.classes()).toContain('touch-none')
  })

  it('keeps the capture button available for a pending touch region', async () => {
    const app = createApi({
      input: 'touch',
      marquee: { left: 10, top: 10, width: 120, height: 80 },
      regionPending: true
    })
    const wrapper = mount(PickerOverlay, { props: { app } })
    const capture = wrapper.get('button[aria-label="app.action.capture"]')

    expect(capture.attributes('disabled')).toBeUndefined()
    expect(wrapper.text()).toContain('app.hint.touchRegionReady')
    await capture.trigger('click')
    expect(app.confirm).toHaveBeenCalled()
  })

  it('centres the layer stepper in the touch bar', () => {
    const app = createApi({
      input: 'touch',
      hover: hover(),
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })
    const stepper = wrapper.get('[data-zoom-step="minus"]').element.parentElement

    expect(stepper?.className).toContain('justify-self-center')
    expect(stepper?.parentElement?.className).toContain(
      'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
    )
  })
})

describe('zoom direction controls', () => {
  it('walks outward with + by default and inward with -', async () => {
    const app = createApi({
      input: 'touch',
      hover: hover({ depth: 2, total: 3 }),
      box: { left: 0, top: 0, width: 768, height: 1321 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })
    const plus = wrapper.get('[data-zoom-step="plus"]')
    const minus = wrapper.get('[data-zoom-step="minus"]')

    expect(plus.attributes('aria-label')).toBe('app.hint.shallower')
    expect(minus.attributes('aria-label')).toBe('app.hint.deeper')
    expect(plus.attributes('disabled')).toBeUndefined()
    expect(minus.attributes('disabled')).toBeUndefined()

    await plus.trigger('click')
    await minus.trigger('click')
    expect(app.zoom).toHaveBeenNthCalledWith(1, true)
    expect(app.zoom).toHaveBeenNthCalledWith(2, false)
  })

  it('swaps the plus/minus targets and disabled states when reversed', () => {
    // At the outermost layer only walking inward is possible.
    const app = createApi(
      {
        input: 'touch',
        hover: hover({ depth: 1, total: 2 }),
        box: { left: 0, top: 0, width: 768, height: 1321 }
      },
      undefined,
      { 'picker.invertZoom': true }
    )
    const wrapper = mount(PickerOverlay, { props: { app } })
    const plus = wrapper.get('[data-zoom-step="plus"]')
    const minus = wrapper.get('[data-zoom-step="minus"]')

    expect(plus.attributes('aria-label')).toBe('app.hint.deeper')
    expect(minus.attributes('aria-label')).toBe('app.hint.shallower')
    expect(plus.attributes('disabled')).toBeUndefined()
    expect(minus.attributes('disabled')).toBeDefined()
  })
})

describe('crosshair thickness', () => {
  it('draws a 1px crosshair centred on the cursor by default', () => {
    const app = createApi({
      input: 'mouse',
      cursor: { x: 100, y: 50 }
    })
    const wrapper = mount(PickerOverlay, { props: { app } })
    const vertical = wrapper.get('[data-crosshair="vertical"]').element as HTMLElement
    const horizontal = wrapper.get('[data-crosshair="horizontal"]').element as HTMLElement

    expect(vertical.style.width).toBe('1px')
    expect(vertical.style.left).toBe('100px')
    expect(horizontal.style.height).toBe('1px')
    expect(horizontal.style.top).toBe('50px')
  })

  it('honours the configured thickness and stays centred', () => {
    const app = createApi(
      {
        input: 'mouse',
        cursor: { x: 100, y: 50 }
      },
      undefined,
      { 'capture.crosshairWidth': 4 }
    )
    const wrapper = mount(PickerOverlay, { props: { app } })
    const vertical = wrapper.get('[data-crosshair="vertical"]').element as HTMLElement
    const horizontal = wrapper.get('[data-crosshair="horizontal"]').element as HTMLElement

    expect(vertical.style.width).toBe('4px')
    expect(vertical.style.left).toBe('98px')
    expect(horizontal.style.height).toBe('4px')
    expect(horizontal.style.top).toBe('48px')
  })
})
