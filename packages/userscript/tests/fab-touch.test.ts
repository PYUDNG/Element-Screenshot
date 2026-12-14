import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import Fab from '../src/ui/Fab.vue'
import { native } from '../src/core/native'
import type { ShotAppApi, ShotState } from '../src/ui/api'

function createApi() {
  const state = reactive<ShotState>({
    mode: 'idle',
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
    fab: { left: 100, top: 100, dock: null },
    viewport: { width: 1200, height: 800 },
    input: 'mouse',
    pinching: false,
    resolving: false
  })
  const open = vi.fn()
  const api = {
    state,
    settings: {
      get: (key: string) => (key === 'trigger.fabSize' ? 48 : undefined),
      open
    },
    i18n: { t: (key: string) => key },
    startPicker: vi.fn(),
    cancel: vi.fn(),
    setFabPosition: vi.fn(),
    repositionFab: vi.fn()
  }
  return { state, api: api as unknown as ShotAppApi, open, raw: api }
}

let timers = new Map<number, () => void>()
let nextTimer = 1

function fireTimers(): void {
  const pending = [...timers.values()]
  timers.clear()
  for (const callback of pending) callback()
}

beforeEach(() => {
  timers = new Map()
  nextTimer = 1
  vi.spyOn(native, 'setTimeout').mockImplementation((handler) => {
    const id = nextTimer
    nextTimer += 1
    if (typeof handler === 'function') timers.set(id, () => handler())
    return id
  })
  vi.spyOn(native, 'clearTimeout').mockImplementation((handle) => {
    timers.delete(handle)
  })
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', {
    configurable: true,
    writable: true,
    value: vi.fn()
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  timers.clear()
})

function pointer(
  type: string,
  x: number,
  y: number,
  init: PointerEventInit = {}
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    pointerType: 'touch',
    clientX: x,
    clientY: y,
    ...init
  })
}

function click(element: Element): void {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
}

function mountFab() {
  const context = createApi()
  const wrapper = mount(Fab, { props: { app: context.api } })
  return { ...context, wrapper, button: wrapper.get('button').element }
}

describe('floating button long press', () => {
  it('opens settings after a touch hold, and not the picker', async () => {
    const { button, open, raw, wrapper } = mountFab()

    button.dispatchEvent(pointer('pointerdown', 120, 120))
    await nextTick()
    expect(wrapper.find('[data-hold-ring]').exists()).toBe(true)
    expect(raw.startPicker).not.toHaveBeenCalled()

    fireTimers()
    button.dispatchEvent(pointer('pointerup', 120, 120))
    click(button)

    expect(open).toHaveBeenCalledTimes(1)
    expect(raw.cancel).toHaveBeenCalled()
    expect(raw.startPicker).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('still opens the picker on a short touch tap', () => {
    const { button, open, raw, wrapper } = mountFab()

    button.dispatchEvent(pointer('pointerdown', 120, 120))
    button.dispatchEvent(pointer('pointerup', 120, 120))
    click(button)

    expect(raw.startPicker).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('cancels the hold as soon as the finger starts dragging', async () => {
    const { button, open, raw, wrapper } = mountFab()

    button.dispatchEvent(pointer('pointerdown', 120, 120))
    await nextTick()
    button.dispatchEvent(pointer('pointermove', 140, 140))
    await nextTick()
    expect(raw.setFabPosition).toHaveBeenCalled()
    expect(wrapper.find('[data-hold-ring]').exists()).toBe(false)
    fireTimers()
    button.dispatchEvent(pointer('pointerup', 140, 140))
    click(button)

    expect(raw.setFabPosition).toHaveBeenLastCalledWith(100, 100, true)
    expect(raw.startPicker).not.toHaveBeenCalled()
    expect(open).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('opens settings if the release never produces a click', () => {
    const { button, open, wrapper } = mountFab()

    button.dispatchEvent(pointer('pointerdown', 120, 120))
    fireTimers()
    button.dispatchEvent(pointer('pointerup', 120, 120))
    expect(open).not.toHaveBeenCalled()

    fireTimers()
    expect(open).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('does not arm the hold for a mouse press', async () => {
    const { button, open, raw, wrapper } = mountFab()

    button.dispatchEvent(pointer('pointerdown', 120, 120, { pointerType: 'mouse' }))
    await nextTick()
    expect(wrapper.find('[data-hold-ring]').exists()).toBe(false)
    expect(timers.size).toBe(0)
    button.dispatchEvent(pointer('pointerup', 120, 120, { pointerType: 'mouse' }))
    click(button)

    expect(raw.startPicker).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('mentions the long press in the title on a touch device', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        media: '(hover: hover)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }))
    )
    const { wrapper } = mountFab()
    expect(wrapper.get('button').attributes('title')).toBe(
      'app.fab.label · app.fab.settingsHint'
    )
    wrapper.unmount()
  })
})
