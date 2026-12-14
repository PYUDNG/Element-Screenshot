import { native } from './native'
import type { PickTarget } from './pick-target'
import { exceedsDragThreshold, isCaptureRegion, regionFromPoints } from './region'
import type { Point } from './region'
import type { TargetBox } from './target'

export interface ElementPickerOptions {
  onHover: (target: PickTarget | null, index: number, total: number) => void
  onSelect: (target: PickTarget) => void
  onCancel: () => void
  /**
   * Layers under a point, outermost first. A frame has to be asked over the
   * bridge, so this may answer later; the picker keeps showing the previous
   * stack until it does.
   */
  resolve: (x: number, y: number) => PickTarget[] | Promise<PickTarget[]>
  /** The whole document, for Ctrl+A. */
  resolveDocument: () => PickTarget
  onCursor?: (x: number, y: number) => void
  isUiEvent?: (event: Event) => boolean
  /** A drag passed the click threshold and became a rectangle. */
  onRegionStart?: () => void
  onRegionChange?: (rect: TargetBox) => void
  onRegionEnd?: (rect: TargetBox) => void
  /** A touch-drawn region is ready; it waits for confirm() instead of capturing. */
  onRegionReady?: (rect: TargetBox) => void
  onRegionCancel?: () => void
  /** A two-finger pinch started (true) or ended (false). */
  onPinch?: (active: boolean) => void
  /** One pinch step: true when the fingers spread, false when they close. */
  onPinchStep?: (spread: boolean) => void
  /** The user reversed the default zoom direction (wheel, +/−, pinch). */
  isZoomInverted?: () => boolean
  /** The layer lookup is waiting for a frame bridge answer. */
  onResolveChange?: (resolving: boolean) => void
}

interface DragSession {
  start: Point
  current: Point
  moved: boolean
}

/**
 * Events the picker has to see before the page does.
 *
 * The picker used to add its listeners when picking started, which is after every
 * page script registered its own — and `stopImmediatePropagation()` only stops
 * listeners that run *after* it. A page listening on `window` (capture) therefore
 * saw the clicks the picker was meant to consume, and a page that swallowed them
 * could make the picker deaf. Registering these once at document-start puts the
 * picker first in the queue for the lifetime of the page; every handler starts by
 * checking `active`, so an idle page behaves exactly as before.
 *
 * `wheel` is deliberately not in the list: it needs `passive: false` so the page
 * cannot scroll under the picker, and a permanent non-passive wheel listener would
 * make every page's scrolling wait for JavaScript. `mousemove` / `pointermove` are
 * in it because a stale crosshair is just as broken as a dead click.
 */
const EARLY_EVENTS = [
  'mousemove',
  'pointermove',
  'pointerdown',
  'mousedown',
  'mouseup',
  'pointerup',
  'pointercancel',
  'click',
  'dblclick',
  'keydown',
  'contextmenu',
  'dragstart',
  'resize',
  'blur'
] as const

/**
 * Two fingers have to land this close together to be a pinch. A finger arriving
 * after a drag has already started is someone parking a second hand, not zooming.
 */
export const PINCH_JOIN_MS = 200

/** Finger distance change that counts as one layer step while pinching. */
export const PINCH_STEP_RATIO = 1.2

/** `click` that a finished touch or mouse drag must not deliver to the page. */
const CLICK_SUPPRESS_MS = 500

/** A touch tap that stays inside this radius keeps the layer the user picked. */
const TOUCH_REPOSITION_SLOP = 4

/**
 * Layer delta for one zoom step in the default direction of that input: wheel
 * up, `+`, and spreading two fingers walk outward, toward `<html>`, unless the
 * user reversed the zoom direction (the inverted setting).
 */
export function zoomLayerDelta(outward: boolean, inverted: boolean): number {
  return outward !== inverted ? -1 : 1
}

/** The picker that owns the always-on listeners; there is one per page. */
let dispatchTo: ((event: Event) => void) | null = null
let earlyInstalled = false

/**
 * Put the picker's listeners in front of every page listener.
 *
 * Called from the entry point before the page has parsed a single script, and
 * again (idempotently) when a picker is constructed so a test or an embedding
 * harness that mounts the picker directly still gets the listeners.
 */
export function installEarlyPickerListeners(): void {
  if (earlyInstalled) return
  earlyInstalled = true
  const forward = (event: Event): void => {
    dispatchTo?.(event)
  }
  for (const type of EARLY_EVENTS) native.addEventListener(window, type, forward, true)
}

/**
 * Page-level element picker. All listeners live in the capture phase so page
 * handlers never see the clicks, wheels, drags or keystrokes used for
 * selection. A press that stays inside the drag threshold still picks the
 * element under the cursor; a longer press drags out a capture region.
 */
export class ElementPicker {
  private active = false
  private stack: PickTarget[] = []
  private index = 0
  /** Identifies the newest resolution; older answers are dropped. */
  private resolution = 0
  private cursor = { x: 0, y: 0 }
  private rafId = 0
  private drag: DragSession | null = null
  /** A click arriving after a drag, and how long it may still be consumed. */
  private suppressClick = false
  private suppressClickUntil = 0
  /** Also swallow that click when it lands on our own UI (long-press release). */
  private suppressUiClick = false
  private previousCursor = ''
  private previousCursorPriority = ''
  private previousUserSelect = ''
  private previousUserSelectPriority = ''
  /** Touch pointers currently on the pick surface, by pointer id. */
  private readonly touches = new Map<number, Point>()
  /** The finger that positioned the picker; null while pinching or after it lifts. */
  private primaryTouch: number | null = null
  private touchDownAt = 0
  /** Finger distance anchor while two fingers pinch. */
  private pinch: { pointers: [number, number]; reference: number } | null = null
  /** The last pointer event was a touch, so its click must not select. */
  private touchInput = false
  private resolving = false
  /** A touch-drawn region waiting for the capture button. */
  private pendingRegion: TargetBox | null = null
  /** Swallow the click produced when the finger holding a long press lifts. */
  private suppressClickAfterRelease = false

  constructor(private readonly options: ElementPickerOptions) {
    dispatchTo = (event) => this.handleEvent(event)
    installEarlyPickerListeners()
  }

  /** Route one of the always-on capture listeners to its handler. */
  handleEvent(event: Event): void {
    switch (event.type) {
      case 'mousemove':
        this.handleMouseMove(event as MouseEvent)
        break
      case 'pointermove':
        this.handlePointerMove(event as PointerEvent)
        break
      case 'pointerdown':
      case 'mousedown':
        this.handlePointerDown(event)
        break
      case 'pointerup':
      case 'mouseup':
        this.handlePointerUp(event)
        break
      case 'pointercancel':
        this.handlePointerCancel(event as PointerEvent)
        break
      case 'click':
        this.handleClick(event as MouseEvent)
        break
      case 'dblclick':
        this.handleDblClick(event as MouseEvent)
        break
      case 'keydown':
        this.handleKeyDown(event as KeyboardEvent)
        break
      case 'contextmenu':
        this.handleContextMenu(event as MouseEvent)
        break
      case 'dragstart':
        this.handleDragStart(event as DragEvent)
        break
      case 'resize':
        this.handleResize()
        break
      case 'blur':
        this.handleBlur()
        break
      default:
        break
    }
  }

  get isActive(): boolean {
    return this.active
  }

  start(): void {
    if (this.active) return
    this.active = true
    this.drag = null
    this.suppressClick = false
    this.suppressClickUntil = 0
    this.suppressUiClick = false
    this.touches.clear()
    this.primaryTouch = null
    this.pinch = null
    this.pendingRegion = null
    this.suppressClickAfterRelease = false
    this.setResolving(false)

    const rootStyle = (native.document.documentElement ?? document.documentElement).style
    this.previousCursor = rootStyle.getPropertyValue('cursor')
    this.previousCursorPriority = rootStyle.getPropertyPriority('cursor')
    this.previousUserSelect = rootStyle.getPropertyValue('user-select')
    this.previousUserSelectPriority = rootStyle.getPropertyPriority('user-select')
    rootStyle.setProperty('cursor', 'crosshair', 'important')
    rootStyle.setProperty('user-select', 'none', 'important')

    // Everything else is already listening (see EARLY_EVENTS); the wheel is
    // added here so a page's normal scrolling never pays for a passive:false
    // listener it does not need.
    native.addEventListener(window, 'wheel', this.handleWheel, { capture: true, passive: false })

    this.cursor = {
      x: Math.round(window.innerWidth / 2),
      y: Math.round(window.innerHeight / 2)
    }
    this.options.onCursor?.(this.cursor.x, this.cursor.y)
    this.refresh()
  }

  stop(): void {
    if (!this.active) return
    this.active = false
    this.drag = null
    this.suppressClick = false
    this.suppressClickUntil = 0
    this.suppressUiClick = false
    this.touches.clear()
    this.primaryTouch = null
    this.pendingRegion = null
    this.endPinch()
    this.setResolving(false)

    native.removeEventListener(window, 'wheel', this.handleWheel, true)

    if (this.rafId) {
      native.cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }

    const rootStyle = (native.document.documentElement ?? document.documentElement).style
    if (this.previousCursor) {
      rootStyle.setProperty('cursor', this.previousCursor, this.previousCursorPriority)
    } else {
      rootStyle.removeProperty('cursor')
    }
    if (this.previousUserSelect) {
      rootStyle.setProperty('user-select', this.previousUserSelect, this.previousUserSelectPriority)
    } else {
      rootStyle.removeProperty('user-select')
    }
  }

  cycle(delta: number): void {
    if (!this.active || this.stack.length === 0) return
    const next = Math.min(Math.max(this.index + delta, 0), this.stack.length - 1)
    if (next === this.index) return
    this.index = next
    this.emitHover()
  }

  /**
   * Walk the layer stack for one zoom input. `outward` is that input's default
   * direction: wheel up, `+`, and a spreading pinch walk outward toward
   * `<html>`; wheel down, `−`, and a closing pinch walk inward. The user's
   * reversed-direction setting flips all of them together.
   */
  zoom(outward: boolean): void {
    this.cycle(zoomLayerDelta(outward, this.options.isZoomInverted?.() ?? false))
  }

  /**
   * Jump straight to the next (or previous) layer that scrolls by itself.
   * Walking a deep stack one layer at a time is the slow part of picking a
   * scroll container that shares its box with an un-scrollable wrapper.
   */
  cycleScroll(delta: number): void {
    if (!this.active || this.stack.length === 0) return
    const step = delta >= 0 ? 1 : -1
    for (
      let index = this.index + step;
      index >= 0 && index < this.stack.length;
      index += step
    ) {
      const target = this.stack[index]
      if (target && target.scrollAxis !== null) {
        this.index = index
        this.emitHover()
        return
      }
    }
  }

  /**
   * Confirm the layer currently shown. Mouse clicks select directly; the touch UI
   * needs an explicit button because a finger has no hover to preview with.
   */
  confirm(): void {
    if (!this.active || this.resolving) return
    if (this.pendingRegion) {
      const rect = this.pendingRegion
      this.pendingRegion = null
      this.stop()
      this.options.onRegionEnd?.(rect)
      return
    }
    this.selectCurrent()
  }

  /**
   * Swallow the click produced when the finger that started a long-press lifts.
   * The press has already opened settings under that finger, so the release
   * click must not land on the panel. The click is armed when the release
   * pointerup arrives, not at press time (the finger may stay down for a while).
   */
  armClickAfterRelease(): void {
    this.suppressClickAfterRelease = true
  }

  /** Capture the whole document, the same path as Ctrl+A. */
  selectPage(): void {
    if (!this.active) return
    this.selectAll()
  }

  /** True while a frame bridge is being asked for the layers under the cursor. */
  get isResolving(): boolean {
    return this.resolving
  }

  /**
   * Ask the layers under the cursor again, without a pointer move.
   *
   * Something other than the pointer can change the answer — a frame's size
   * arrives over the bridge a moment after the box was drawn. `keepIndex` leaves
   * the layer the user picked with the wheel selected, so a late answer does not
   * throw their choice away.
   */
  invalidate(options: { keepIndex?: boolean } = {}): void {
    if (!this.active) return
    this.refresh(options.keepIndex === true)
  }

  private emitHover(): void {
    this.options.onHover(this.stack[this.index] ?? null, this.index, this.stack.length)
  }

  private setResolving(value: boolean): void {
    if (this.resolving === value) return
    this.resolving = value
    this.options.onResolveChange?.(value)
  }

  private refresh(keepIndex = false): void {
    const resolution = (this.resolution += 1)
    let layers: PickTarget[] | Promise<PickTarget[]>
    try {
      layers = this.options.resolve(this.cursor.x, this.cursor.y)
    } catch (_error) {
      return
    }
    if (Array.isArray(layers)) {
      this.setResolving(false)
      this.applyStack(layers, keepIndex)
      return
    }
    this.setResolving(true)
    void layers
      .then((stack) => {
        // A newer move (or a selection) has already taken over.
        if (resolution !== this.resolution || !this.active) return
        this.setResolving(false)
        this.applyStack(stack, keepIndex)
      })
      .catch(() => {
        // Keep the previous stack; a frame that cannot answer is not an error.
        if (resolution !== this.resolution || !this.active) return
        this.setResolving(false)
      })
  }

  private applyStack(stack: PickTarget[], keepIndex = false): void {
    // `resolve` answers outermost first, so the innermost layer is selected.
    this.stack = stack
    // A capture region being dragged owns the box; keep the layer stable until it
    // ends. A press that has not moved yet must still receive late frame layers.
    if (this.drag?.moved) return
    const innermost = Math.max(0, this.stack.length - 1)
    this.index = keepIndex ? Math.min(this.index, innermost) : innermost
    this.emitHover()
  }

  private scheduleRefresh(): void {
    if (this.rafId) return
    this.rafId = native.requestAnimationFrame(() => {
      this.rafId = 0
      if (!this.active) return
      this.refresh()
    })
  }

  private isUi(event: Event): boolean {
    if (this.isPickSurface(event)) return false
    return this.options.isUiEvent?.(event) ?? false
  }

  private isPickSurface(event: Event): boolean {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : []
    return path.some(
      (node) =>
        (node as Node).nodeType === 1 &&
        native.getAttribute(node as Element, 'data-element-screenshot-pick-surface') !== null
    )
  }

  private viewport(): { width: number; height: number } {
    return { width: window.innerWidth, height: window.innerHeight }
  }

  private pointerTypeOf(event: Event): string {
    return (event as Partial<PointerEvent>).pointerType ?? ''
  }

  /**
   * A finger landed on the pick surface. The first one only starts the gesture:
   * positioning waits until the finger lifts without moving, because the first
   * finger of a pinch must not move the already-chosen target. A second finger
   * within {@link PINCH_JOIN_MS} starts a pinch; a later or additional finger is
   * ignored until the screen is clear again.
   */
  private handleTouchDown(event: PointerEvent): void {
    if (this.pinch) return
    if (this.touches.size === 2) {
      const elapsed = Date.now() - this.touchDownAt
      if (
        this.primaryTouch !== null &&
        elapsed <= PINCH_JOIN_MS &&
        this.drag?.moved !== true
      ) {
        this.startPinch()
        return
      }
    }
    if (this.touches.size > 1) return

    // A new gesture leaves region mode; the layers are gone until the tap lands.
    this.clearPendingRegion()
    this.primaryTouch = event.pointerId
    this.touchDownAt = Date.now()
    this.startDrag(event)
  }

  private clearPendingRegion(): void {
    if (!this.pendingRegion) return
    this.pendingRegion = null
    this.stack = []
    this.index = 0
    this.options.onRegionCancel?.()
  }

  /** Position the picker at a tap point, keeping the chosen layer when it is the same spot. */
  private positionTouch(point: Point): void {
    const samePoint =
      this.stack.length > 0 &&
      Math.hypot(this.cursor.x - point.x, this.cursor.y - point.y) <= TOUCH_REPOSITION_SLOP
    this.cursor = point
    this.options.onCursor?.(point.x, point.y)
    this.refresh(samePoint)
  }

  /**
   * End a single-finger touch gesture. A tap positions the picker; a drag that
   * draws a region becomes pending and waits for confirm(); a tiny drag is
   * treated like a tap so a little jitter still positions the picker.
   */
  private finishTouchDrag(event: PointerEvent): void {
    const drag = this.drag
    if (!drag) return
    this.updateDrag(event)
    this.drag = null
    if (!drag.moved) {
      this.positionTouch(drag.start)
      return
    }
    const rect = regionFromPoints(drag.start, drag.current, this.viewport())
    if (!isCaptureRegion(rect)) {
      this.options.onRegionCancel?.()
      this.positionTouch(drag.start)
      return
    }
    this.pendingRegion = rect
    this.options.onRegionReady?.(rect)
  }

  private startPinch(): void {
    const points = [...this.touches.values()]
    const first = points[0]
    const second = points[1]
    if (!first || !second) return
    this.pinch = {
      pointers: [...this.touches.keys()].slice(0, 2) as [number, number],
      reference: Math.hypot(second.x - first.x, second.y - first.y)
    }
    this.primaryTouch = null
    this.cancelDrag()
    this.options.onPinch?.(true)
  }

  private updatePinch(): void {
    const pinch = this.pinch
    if (!pinch) return
    const first = this.touches.get(pinch.pointers[0])
    const second = this.touches.get(pinch.pointers[1])
    if (!first || !second) return
    const distance = Math.hypot(second.x - first.x, second.y - first.y)
    if (this.resolving || pinch.reference <= 0) {
      pinch.reference = distance
      return
    }
    if (distance >= pinch.reference * PINCH_STEP_RATIO) {
      pinch.reference = distance
      this.options.onPinchStep?.(true)
    } else if (distance <= pinch.reference / PINCH_STEP_RATIO) {
      pinch.reference = distance
      this.options.onPinchStep?.(false)
    }
  }

  private endPinch(): void {
    if (!this.pinch) return
    this.pinch = null
    this.options.onPinch?.(false)
  }

  private startDrag(event: MouseEvent): void {
    if (this.drag || event.button !== 0) return
    const point = { x: event.clientX, y: event.clientY }
    this.drag = { start: point, current: point, moved: false }
    this.suppressClick = false
  }

  /**
   * Update the running drag. Returns true when the event belonged to a drag, so
   * the caller skips hover hit-testing for it.
   */
  private updateDrag(event: MouseEvent): boolean {
    const drag = this.drag
    if (!drag) return false

    if (drag.current.x === event.clientX && drag.current.y === event.clientY) return true
    drag.current = { x: event.clientX, y: event.clientY }
    if (!drag.moved && !exceedsDragThreshold(drag.start, drag.current)) {
      return true
    }
    if (!drag.moved) {
      drag.moved = true
      this.options.onRegionStart?.()
    }
    this.options.onRegionChange?.(regionFromPoints(drag.start, drag.current, this.viewport()))
    return true
  }

  /** Finish the drag; a plain click is handed back to the click handler. */
  private endDrag(event: MouseEvent): boolean {
    const drag = this.drag
    if (!drag) return false

    this.updateDrag(event)
    this.drag = null
    if (!drag.moved) return false

    // A drag also fires `click`; consume it so the region is not replaced by the
    // element under the release point. `stop()` clears the flag, so arm it after.
    const rect = regionFromPoints(drag.start, drag.current, this.viewport())
    this.stop()
    this.suppressClick = true
    this.suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS
    this.suppressUiClick = false
    if (isCaptureRegion(rect)) this.options.onRegionEnd?.(rect)
    else this.options.onRegionCancel?.()
    return true
  }

  private cancelDrag(): boolean {
    if (!this.drag) return false
    this.drag = null
    this.options.onRegionCancel?.()
    return true
  }

  private selectAll(): void {
    this.stop()
    this.options.onSelect(this.options.resolveDocument())
  }

  private selectCurrent(): void {
    const target = this.stack[this.index]
    if (!target) return
    this.stop()
    this.options.onSelect(target)
  }

  private cancel(): void {
    this.stop()
    this.options.onCancel()
  }

  private readonly handleMouseMove = (event: MouseEvent): void => {
    // A touch tap can produce compatibility mouse events in some browsers; the
    // touch already positioned the picker and must not be moved (or re-indexed).
    if (!this.active || this.touchInput || this.touches.size > 0 || this.isUi(event)) return
    this.cursor = { x: event.clientX, y: event.clientY }
    this.options.onCursor?.(this.cursor.x, this.cursor.y)
    if (this.updateDrag(event)) return
    this.scheduleRefresh()
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const pointerType = event.pointerType
    this.touchInput = pointerType === 'touch'
    if (!this.active) return
    if (pointerType === 'touch') {
      if (!this.touches.has(event.pointerId)) return
      this.touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (this.pinch) {
        if (this.pinch.pointers.includes(event.pointerId)) this.updatePinch()
        return
      }
      if (event.pointerId !== this.primaryTouch) return
      if (this.isUi(event)) return
      this.updateDrag(event)
      return
    }
    if (!this.drag) return
    if (this.isUi(event)) return
    this.updateDrag(event)
  }

  private readonly handlePointerDown = (event: Event): void => {
    if (!this.active) return
    const pointerType = this.pointerTypeOf(event)
    if (pointerType === 'touch') this.touchInput = true
    else if (pointerType) this.touchInput = false
    if (this.isUi(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (pointerType === 'touch') {
      const pointer = event as PointerEvent
      this.touches.set(pointer.pointerId, { x: pointer.clientX, y: pointer.clientY })
      this.handleTouchDown(pointer)
      return
    }
    // A mouse press while fingers are still on the surface is not a new gesture.
    if (this.touches.size > 0) return
    this.clearPendingRegion()
    this.startDrag(event as MouseEvent)
  }

  private readonly handlePointerUp = (event: Event): void => {
    if (this.suppressClickAfterRelease) {
      this.suppressClickAfterRelease = false
      this.suppressClick = true
      this.suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS
      // The release happens over the panel that the long press just opened, so
      // this click is our UI's area — it still belongs to the gesture.
      this.suppressUiClick = true
    }
    if (!this.active) return
    const pointerType = this.pointerTypeOf(event)
    if (pointerType === 'touch') {
      this.touchInput = true
      const pointer = event as PointerEvent
      if (!this.touches.has(pointer.pointerId)) return
      this.touches.delete(pointer.pointerId)
      event.preventDefault()
      event.stopImmediatePropagation()
      if (this.pinch) {
        if (this.pinch.pointers.includes(pointer.pointerId)) this.endPinch()
        return
      }
      if (pointer.pointerId !== this.primaryTouch) return
      this.primaryTouch = null
      this.finishTouchDrag(pointer)
      return
    }
    if (pointerType) this.touchInput = false
    if (this.touches.size > 0) return
    if (this.endDrag(event as MouseEvent)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  private readonly handlePointerCancel = (event: PointerEvent): void => {
    if (this.suppressClickAfterRelease) this.suppressClickAfterRelease = false
    if (!this.active) return
    if (this.pointerTypeOf(event) === 'touch') {
      this.touchInput = true
      this.touches.delete(event.pointerId)
      if (this.pinch && this.pinch.pointers.includes(event.pointerId)) this.endPinch()
      if (event.pointerId === this.primaryTouch) {
        this.primaryTouch = null
        this.cancelDrag()
      }
      return
    }
    this.cancelDrag()
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (this.suppressClick) {
      const fresh = Date.now() <= this.suppressClickUntil
      const consume = fresh && (this.suppressUiClick || !this.isUi(event))
      this.suppressClick = false
      this.suppressUiClick = false
      if (consume) {
        event.preventDefault()
        event.stopImmediatePropagation()
        return
      }
    }
    // A click on our own bar belongs to the control that was clicked.
    if (this.isUi(event)) return
    if (!this.active) return
    // A touch tap only positions the picker; the touch UI has an explicit
    // capture button. Its click must still not reach the page.
    if (this.touchInput) {
      event.preventDefault()
      event.stopImmediatePropagation()
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
    this.selectCurrent()
  }

  private readonly handleDblClick = (event: MouseEvent): void => {
    if (!this.active || this.isUi(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  private readonly handleWheel = (event: WheelEvent): void => {
    if (!this.active || this.isUi(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (this.drag) return
    // Shift turns the wheel into a jump between scroll containers; some
    // platforms put a vertical wheel on the horizontal axis while Shift is held.
    const direction = event.deltaY || event.deltaX
    if (event.shiftKey) {
      if (direction) this.cycleScroll(direction > 0 ? 1 : -1)
      return
    }
    if (event.deltaY > 0) this.zoom(false)
    else if (event.deltaY < 0) this.zoom(true)
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.active || this.isUi(event)) return

    const key = event.key
    const command = event.ctrlKey || event.metaKey

    if (key === 'Escape' && this.drag) {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cancelDrag()
      return
    }

    if (command && key.toLowerCase() === 'a') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.selectAll()
      return
    }

    if (key === 'Escape') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cancel()
      return
    }

    if (event.shiftKey && (key === 'ArrowDown' || key === 'PageDown' || key === '+' || key === '=')) {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cycleScroll(1)
      return
    }

    if (event.shiftKey && (key === 'ArrowUp' || key === 'PageUp' || key === '-' || key === '_')) {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cycleScroll(-1)
      return
    }

    if (key === '+' || key === '=') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.zoom(true)
      return
    }

    if (key === '-' || key === '_') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.zoom(false)
      return
    }

    if (key === 'ArrowDown' || key === 'PageDown') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cycle(1)
      return
    }

    if (key === 'ArrowUp' || key === 'PageUp') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.cycle(-1)
      return
    }

    if (key === 'Enter') {
      event.preventDefault()
      event.stopImmediatePropagation()
      this.selectCurrent()
      return
    }

    if (
      key === ' ' ||
      key === 'Tab' ||
      key === 'Home' ||
      key === 'End' ||
      key === 'ArrowLeft' ||
      key === 'ArrowRight'
    ) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  private readonly handleContextMenu = (event: MouseEvent): void => {
    if (!this.active || this.isUi(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  private readonly handleDragStart = (event: DragEvent): void => {
    if (!this.active || this.isUi(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  private readonly handleResize = (): void => {
    if (!this.active) return
    this.touches.clear()
    this.primaryTouch = null
    this.endPinch()
    if (this.drag) this.cancelDrag()
    this.cursor = {
      x: Math.min(this.cursor.x, window.innerWidth - 1),
      y: Math.min(this.cursor.y, window.innerHeight - 1)
    }
    this.refresh()
  }

  private readonly handleBlur = (): void => {
    if (!this.active) return
    this.touches.clear()
    this.primaryTouch = null
    this.endPinch()
    this.cancelDrag()
  }
}
