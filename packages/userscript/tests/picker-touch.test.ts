import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PickTarget } from '../src/core/pick-target'
import {
  ElementPicker,
  PINCH_JOIN_MS,
  PINCH_STEP_RATIO,
  pinchLayerDelta
} from '../src/core/picker'
import type { ElementPickerOptions } from '../src/core/picker'

function layer(element: Element): PickTarget {
  return {
    element,
    frame: null,
    frameElementId: null,
    path: [],
    frameLevel: 0,
    label: element.tagName.toLowerCase(),
    rect: { left: 0, top: 0, width: 10, height: 10 },
    box: { left: 0, top: 0, width: 10, height: 10 },
    scrollAxis: null,
    fullPage: element === document.documentElement
  }
}

/** Outermost first, which is what `resolve` answers and the picker expects. */
function layers(): PickTarget[] {
  const outer = document.createElement('section')
  const middle = document.createElement('article')
  const inner = document.createElement('div')
  return [layer(outer), layer(middle), layer(inner)]
}

let current: ElementPicker | null = null

function createPicker(overrides: Partial<ElementPickerOptions> = {}): ElementPicker {
  current = new ElementPicker({
    onHover: vi.fn(),
    onSelect: vi.fn(),
    onCancel: vi.fn(),
    resolve: () => layers(),
    resolveDocument: () => layer(document.documentElement),
    ...overrides
  })
  return current
}

interface Hover {
  element: Element | null
  index: number
  total: number
}

function lastHover(onHover: ReturnType<typeof vi.fn>): Hover {
  const call = onHover.mock.calls.at(-1) ?? []
  const target = (call[0] ?? null) as PickTarget | null
  return { element: target?.element ?? null, index: Number(call[1]), total: Number(call[2]) }
}

function pointer(
  type: string,
  x: number,
  y: number,
  init: PointerEventInit = {}
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'touch',
    clientX: x,
    clientY: y,
    button: 0,
    ...init
  })
}

function dispatch(event: Event): void {
  window.dispatchEvent(event)
}

function click(x: number, y: number): void {
  window.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 })
  )
}

function tap(x: number, y: number, id = 1): void {
  dispatch(pointer('pointerdown', x, y, { pointerId: id }))
  dispatch(pointer('pointerup', x, y, { pointerId: id }))
  click(x, y)
}

let now = 1_000_000

afterEach(() => {
  current?.stop()
  current = null
  vi.restoreAllMocks()
  now = 1_000_000
  document.body.innerHTML = ''
})

function useClock(): void {
  vi.spyOn(Date, 'now').mockImplementation(() => now)
}

describe('touch picker', () => {
  it('positions on a touch tap without selecting, and confirm captures the layer there', () => {
    useClock()
    const stack = layers()
    const resolve = vi.fn(() => stack)
    const onSelect = vi.fn()
    const onCursor = vi.fn()
    const onHover = vi.fn()
    const page = vi.fn()
    const picker = createPicker({ onSelect, onCursor, onHover, resolve })

    picker.start()
    expect(lastHover(onHover).index).toBe(2)
    window.addEventListener('click', page, true)
    try {
      const cursorCalls = onCursor.mock.calls.length
      const resolveCalls = resolve.mock.calls.length
      dispatch(pointer('pointerdown', 40, 60))
      // The press itself must not move the target: the first finger of a pinch
      // lands exactly like this and must leave an existing selection alone.
      expect(onCursor.mock.calls.length).toBe(cursorCalls)
      expect(resolve.mock.calls.length).toBe(resolveCalls)
      dispatch(pointer('pointerup', 40, 60))
      expect(onCursor.mock.calls.length).toBe(cursorCalls + 1)
      expect(onCursor).toHaveBeenLastCalledWith(40, 60)
      expect(resolve).toHaveBeenLastCalledWith(40, 60)
      click(40, 60)

      // A touch tap only positions: no capture, and the page sees no click.
      expect(onSelect).not.toHaveBeenCalled()
      expect(page).not.toHaveBeenCalled()
      expect(picker.isActive).toBe(true)

      picker.confirm()
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ element: stack[2]?.element })
      )
      expect(picker.isActive).toBe(false)
    } finally {
      window.removeEventListener('click', page, true)
    }
  })

  it('keeps the chosen layer when the same point is tapped again', () => {
    useClock()
    const onHover = vi.fn()
    const picker = createPicker({ onHover })
    picker.start()
    picker.cycle(-1)
    expect(lastHover(onHover).index).toBe(1)

    tap(512, 384)
    expect(lastHover(onHover).index).toBe(1)

    tap(600, 400)
    expect(lastHover(onHover).index).toBe(2)
  })

  it('waits for confirm after a touch drag, and consumes the click that follows', () => {
    useClock()
    const onSelect = vi.fn()
    const onRegionStart = vi.fn()
    const onRegionChange = vi.fn()
    const onRegionReady = vi.fn()
    const onRegionEnd = vi.fn()
    const page = vi.fn()
    const picker = createPicker({
      onSelect,
      onRegionStart,
      onRegionChange,
      onRegionReady,
      onRegionEnd
    })
    picker.start()
    window.addEventListener('click', page, true)
    try {
      dispatch(pointer('pointerdown', 10, 10))
      dispatch(pointer('pointermove', 60, 60))
      expect(onRegionStart).toHaveBeenCalledTimes(1)
      expect(onRegionChange).toHaveBeenLastCalledWith({ left: 10, top: 10, width: 50, height: 50 })
      dispatch(pointer('pointerup', 60, 60))
      click(60, 60)

      // A touch region only becomes pending; it is not captured until the button.
      expect(onRegionReady).toHaveBeenCalledWith({ left: 10, top: 10, width: 50, height: 50 })
      expect(onRegionEnd).not.toHaveBeenCalled()
      expect(onSelect).not.toHaveBeenCalled()
      expect(picker.isActive).toBe(true)
      expect(page).not.toHaveBeenCalled()

      picker.confirm()
      expect(onRegionEnd).toHaveBeenCalledWith({ left: 10, top: 10, width: 50, height: 50 })
      expect(onSelect).not.toHaveBeenCalled()
      expect(picker.isActive).toBe(false)
    } finally {
      window.removeEventListener('click', page, true)
    }
  })

  it('drops a canceled touch drag instead of capturing or leaving it stuck', () => {
    useClock()
    const onSelect = vi.fn()
    const onRegionStart = vi.fn()
    const onRegionEnd = vi.fn()
    const onRegionCancel = vi.fn()
    const picker = createPicker({ onSelect, onRegionStart, onRegionEnd, onRegionCancel })
    picker.start()

    dispatch(pointer('pointerdown', 10, 10))
    dispatch(pointer('pointermove', 80, 80))
    expect(onRegionStart).toHaveBeenCalledTimes(1)
    dispatch(pointer('pointercancel', 80, 80))
    expect(onRegionCancel).toHaveBeenCalledTimes(1)
    expect(onRegionEnd).not.toHaveBeenCalled()
    expect(picker.isActive).toBe(true)

    // The next tap must start clean instead of finishing the canceled region.
    tap(200, 200)
    expect(onSelect).not.toHaveBeenCalled()
    picker.confirm()
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('steps a layer as the two fingers move apart and together', () => {
    useClock()
    const onPinch = vi.fn()
    const onPinchStep = vi.fn()
    const onRegionStart = vi.fn()
    const onRegionCancel = vi.fn()
    const onCursor = vi.fn()
    const picker = createPicker({ onPinch, onPinchStep, onRegionStart, onRegionCancel, onCursor })
    picker.start()
    const cursorCalls = onCursor.mock.calls.length
    expect(onCursor).toHaveBeenLastCalledWith(
      Math.round(window.innerWidth / 2),
      Math.round(window.innerHeight / 2)
    )

    dispatch(pointer('pointerdown', 50, 50, { pointerId: 1 }))
    expect(onCursor.mock.calls.length).toBe(cursorCalls)
    dispatch(pointer('pointerdown', 150, 50, { pointerId: 2 }))
    expect(onPinch).toHaveBeenLastCalledWith(true)
    expect(onRegionStart).not.toHaveBeenCalled()
    expect(onRegionCancel).toHaveBeenCalledTimes(1)

    // 100px -> 200px is a step apart; 200px -> 50px is a step closer.
    dispatch(pointer('pointermove', 250, 50, { pointerId: 2 }))
    expect(onPinchStep).toHaveBeenLastCalledWith(true)
    dispatch(pointer('pointermove', 100, 50, { pointerId: 2 }))
    expect(onPinchStep).toHaveBeenLastCalledWith(false)
    expect(onPinchStep).toHaveBeenCalledTimes(2)

    // Pinching changes layers only: the position stays where it was before the pinch.
    expect(onCursor.mock.calls.length).toBe(cursorCalls)

    // Lifting one finger ends the pinch; the other one is ignored until it lifts.
    dispatch(pointer('pointerup', 100, 50, { pointerId: 2 }))
    expect(onPinch).toHaveBeenLastCalledWith(false)
    dispatch(pointer('pointermove', 350, 350, { pointerId: 1 }))
    expect(onPinchStep).toHaveBeenCalledTimes(2)
    expect(onRegionStart).not.toHaveBeenCalled()
    dispatch(pointer('pointerup', 350, 350, { pointerId: 1 }))
    expect(picker.isActive).toBe(true)
  })

  it('ignores a second finger that lands after the pinch window', () => {
    useClock()
    const onPinch = vi.fn()
    const onPinchStep = vi.fn()
    const onRegionStart = vi.fn()
    const onRegionChange = vi.fn()
    const onRegionReady = vi.fn()
    const onRegionEnd = vi.fn()
    const picker = createPicker({
      onPinch,
      onPinchStep,
      onRegionStart,
      onRegionChange,
      onRegionReady,
      onRegionEnd
    })
    picker.start()

    dispatch(pointer('pointerdown', 50, 50, { pointerId: 1 }))
    now += PINCH_JOIN_MS + 1
    dispatch(pointer('pointerdown', 150, 50, { pointerId: 2 }))
    expect(onPinch).not.toHaveBeenCalled()

    // The first finger still draws the region; the late finger does nothing.
    dispatch(pointer('pointermove', 100, 100, { pointerId: 1 }))
    expect(onRegionStart).toHaveBeenCalledTimes(1)
    const changes = onRegionChange.mock.calls.length
    dispatch(pointer('pointermove', 300, 300, { pointerId: 2 }))
    expect(onRegionChange.mock.calls.length).toBe(changes)
    expect(onPinchStep).not.toHaveBeenCalled()

    dispatch(pointer('pointerup', 100, 100, { pointerId: 1 }))
    expect(onRegionReady).toHaveBeenCalledWith({ left: 50, top: 50, width: 50, height: 50 })
    expect(onRegionEnd).not.toHaveBeenCalled()
    expect(picker.isActive).toBe(true)
    picker.confirm()
    expect(onRegionEnd).toHaveBeenCalledWith({ left: 50, top: 50, width: 50, height: 50 })
  })

  it('refuses to confirm while the layers under the point are still resolving', async () => {
    useClock()
    const outer = document.createElement('section')
    const inner = document.createElement('div')
    const pending: Array<(stack: PickTarget[]) => void> = []
    let calls = 0
    const onSelect = vi.fn()
    const onHover = vi.fn()
    const onResolveChange = vi.fn()
    const picker = createPicker({
      onSelect,
      onHover,
      onResolveChange,
      resolve: () => {
        calls += 1
        if (calls === 1) return [layer(outer), layer(inner)]
        return new Promise<PickTarget[]>((resolve) => pending.push(resolve))
      }
    })

    picker.start()
    expect(lastHover(onHover).element).toBe(inner)
    expect(onResolveChange).not.toHaveBeenCalled()

    dispatch(pointer('pointerdown', 100, 100))
    expect(onResolveChange).not.toHaveBeenCalled()
    dispatch(pointer('pointerup', 100, 100))
    expect(onResolveChange).toHaveBeenLastCalledWith(true)
    expect(picker.isResolving).toBe(true)

    picker.confirm()
    expect(onSelect).not.toHaveBeenCalled()

    pending[0]?.([layer(outer), layer(inner)])
    await vi.waitFor(() => expect(onResolveChange).toHaveBeenLastCalledWith(false))
    expect(picker.isResolving).toBe(false)

    picker.confirm()
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ element: inner }))
  })

  it('maps spreading to outer layers by default and reverses it on request', () => {
    expect(pinchLayerDelta(true, false)).toBe(-1)
    expect(pinchLayerDelta(false, false)).toBe(1)
    expect(pinchLayerDelta(true, true)).toBe(1)
    expect(pinchLayerDelta(false, true)).toBe(-1)
  })

  it('uses the configured pinch step ratio', () => {
    useClock()
    const onPinchStep = vi.fn()
    const picker = createPicker({ onPinchStep })
    picker.start()
    dispatch(pointer('pointerdown', 0, 0, { pointerId: 1 }))
    dispatch(pointer('pointerdown', 100, 0, { pointerId: 2 }))
    const justUnder = 100 * (PINCH_STEP_RATIO - 0.01)
    dispatch(pointer('pointermove', justUnder, 0, { pointerId: 2 }))
    expect(onPinchStep).not.toHaveBeenCalled()
    dispatch(pointer('pointermove', 150, 0, { pointerId: 2 }))
    expect(onPinchStep).toHaveBeenCalledWith(true)
  })

  it('leaves an already-positioned target alone when a new pinch starts', () => {
    useClock()
    const onCursor = vi.fn()
    const onHover = vi.fn()
    const onPinch = vi.fn()
    const picker = createPicker({ onCursor, onHover, onPinch })
    picker.start()
    tap(40, 60)
    expect(onCursor).toHaveBeenLastCalledWith(40, 60)
    const cursorCalls = onCursor.mock.calls.length
    const hoverCalls = onHover.mock.calls.length

    // The first finger of the next pinch lands far away from the chosen point.
    dispatch(pointer('pointerdown', 200, 200, { pointerId: 1 }))
    dispatch(pointer('pointerdown', 300, 200, { pointerId: 2 }))
    expect(onPinch).toHaveBeenLastCalledWith(true)
    expect(onCursor.mock.calls.length).toBe(cursorCalls)
    expect(onHover.mock.calls.length).toBe(hoverCalls)

    dispatch(pointer('pointerup', 300, 200, { pointerId: 2 }))
    dispatch(pointer('pointerup', 200, 200, { pointerId: 1 }))
    expect(onCursor).toHaveBeenLastCalledWith(40, 60)
  })

  it('leaves region mode when the next touch starts, then positions a new element', () => {
    useClock()
    const stack = layers()
    const onRegionReady = vi.fn()
    const onRegionCancel = vi.fn()
    const onRegionEnd = vi.fn()
    const onSelect = vi.fn()
    const picker = createPicker({
      onRegionReady,
      onRegionCancel,
      onRegionEnd,
      onSelect,
      resolve: () => stack
    })
    picker.start()
    dispatch(pointer('pointerdown', 10, 10))
    dispatch(pointer('pointermove', 60, 60))
    dispatch(pointer('pointerup', 60, 60))
    expect(onRegionReady).toHaveBeenCalledWith({ left: 10, top: 10, width: 50, height: 50 })
    expect(onRegionCancel).not.toHaveBeenCalled()

    dispatch(pointer('pointerdown', 200, 200))
    expect(onRegionCancel).toHaveBeenCalledTimes(1)
    dispatch(pointer('pointerup', 200, 200))
    click(200, 200)
    picker.confirm()
    expect(onRegionEnd).not.toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ element: stack[2]?.element }))
  })

  it('swallows the click that follows the release of a long-press gesture', () => {
    useClock()
    const page = vi.fn()
    const picker = createPicker()
    window.addEventListener('click', page, true)
    try {
      picker.armClickAfterRelease()
      // The long press opened settings while the finger was still down; the
      // picker is idle by the time the finger lifts.
      dispatch(pointer('pointerup', 10, 10))
      click(10, 10)
      expect(page).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('click', page, true)
    }
  })

  it('swallows a long-press release click that lands on our own UI', () => {
    useClock()
    const page = vi.fn()
    // Every click is reported as a UI event, as it would be inside the settings panel.
    const picker = createPicker({ isUiEvent: () => true })
    window.addEventListener('click', page, true)
    try {
      picker.armClickAfterRelease()
      dispatch(pointer('pointerup', 10, 10))
      click(10, 10)
      expect(page).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('click', page, true)
    }
  })
})
