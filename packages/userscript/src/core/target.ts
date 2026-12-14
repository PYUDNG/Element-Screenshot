import { native } from './native'
import { scrollContainerInfo } from './scroll-axis'
import type { ScrollAxis } from './scroll-axis'
import { frameContentSize, frameDocument, frameOuterSize } from './frame-size'
import type { FrameSize } from './frame-size'

export interface TargetBox {
  left: number
  top: number
  width: number
  height: number
}

export interface TargetInfo {
  label: string
  /** The element's border box on screen: what the user sees right now. */
  rect: TargetBox
  /** The capture box: `rect` grown to the element's own scrollable content. */
  box: TargetBox
  scrollAxis: ScrollAxis | null
  /** True when this element scrolls by itself, so the capture gets longer. */
  scrollable: boolean
  element: Element
}

const IGNORED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'LINK',
  'META',
  'TITLE',
  'HEAD',
  'NOSCRIPT',
  'TEMPLATE'
])

const UI_ROOT_ATTRIBUTE = 'data-element-screenshot-root'

/**
 * True for the script's own UI, including the nodes inside its shadow root.
 *
 * `closest()` stops at a shadow boundary, so the host attribute has to be
 * looked up tree by tree. Without that walk the picker's own full-screen
 * capture surface is a valid target: it lives in the UI's shadow root, covers
 * the viewport and accepts pointer events.
 */
export function isUiElement(element: Element): boolean {
  let node: Element | null = element
  let guard = 0
  while (node && guard < 64) {
    guard += 1
    if (node.hasAttribute(UI_ROOT_ATTRIBUTE)) return true
    if (node.parentElement) {
      node = node.parentElement
      continue
    }
    const root = node.getRootNode()
    node = root.nodeType === 11 ? (root as ShadowRoot).host : null
  }
  return false
}

/**
 * Returns every element under the point, topmost first, including open shadow
 * roots. Closed shadow roots cannot be pierced and resolve to their host.
 *
 * The script's own host is a full-screen fixed layer, so it is always the
 * topmost entry of the document stack. It is dropped before the walk chooses a
 * shadow host to descend into; otherwise the walk would enter the UI's own
 * shadow root and stop there instead of reaching the page's shadow content.
 */
export function getElementStack(x: number, y: number, doc: Document = document): Element[] {
  let stack = Array.from(native.elementsFromPoint(doc, x, y)).filter(
    (element) => !isUiElement(element)
  )
  let top: Element | undefined = stack[0]
  let guard = 0

  while (top?.shadowRoot && guard < 32) {
    guard += 1
    let inner: Element[]
    try {
      inner = Array.from(native.elementsFromPoint(top.shadowRoot, x, y)).filter(
        (element) => !isUiElement(element)
      )
    } catch {
      break
    }
    if (inner.length === 0) break
    stack = [...inner, ...stack]
    top = inner[0]
  }

  const seen = new Set<Element>()
  const result: Element[] = []
  for (const element of stack) {
    if (seen.has(element)) continue
    seen.add(element)
    if (IGNORED_TAGS.has(element.tagName)) continue
    result.push(element)
  }
  return result
}

function parsePx(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * The content a frame can show beyond its own box.
 *
 * An `<iframe>` is a scroll container whose scroll size lives in another document,
 * so its own `scrollWidth` / `scrollHeight` only ever describe the box. Picking the
 * frame itself expands that document, which is why its capture box has to grow to
 * it here — the picker draws the same box the capture will produce.
 */
function frameContent(element: Element): FrameSize | null {
  if (element.tagName !== 'IFRAME') return null
  return frameContentSize(frameDocument(element as HTMLIFrameElement))
}

export function getTargetBox(element: Element): TargetBox {
  const doc = element.ownerDocument
  const rect = native.getBoundingClientRect(element)

  if (element === doc.documentElement) {
    /*
     * The root takes the document's full scroll size, horizontal overflow
     * included: a page that really is wider than the viewport has to come out
     * whole. The price is that a page which only *accidentally* overflows (an
     * off-screen table, an unbreakable string) produces a canvas wider than the
     * viewport, and viewport-fixed layers stay at the left edge of it — that is
     * the page's own layout, not something the capture can rearrange.
     */
    const width = Math.max(doc.documentElement.scrollWidth, doc.documentElement.clientWidth)
    const height = Math.max(doc.documentElement.scrollHeight, doc.documentElement.clientHeight)
    return { left: 0, top: 0, width, height }
  }

  const style = native.getComputedStyle(element)
  const borderX = parsePx(style.borderLeftWidth) + parsePx(style.borderRightWidth)
  const borderY = parsePx(style.borderTopWidth) + parsePx(style.borderBottomWidth)

  let width = Math.max(Math.ceil(rect.width), element.scrollWidth + borderX)
  let height = Math.max(Math.ceil(rect.height), element.scrollHeight + borderY)

  const content = frameContent(element)
  if (content) {
    const outer = frameOuterSize(element, content)
    width = Math.max(width, outer.width)
    height = Math.max(height, outer.height)
  }

  return {
    left: rect.left,
    top: rect.top,
    width,
    height
  }
}

/**
 * The element's border box as it is on screen. For the root element this is the
 * viewport, because the document itself has no meaningful border box.
 */
export function getVisibleBox(element: Element): TargetBox {
  const doc = element.ownerDocument
  const rect = native.getBoundingClientRect(element)
  if (element === doc.documentElement) {
    const win = doc.defaultView
    return {
      left: 0,
      top: 0,
      width: Math.max(1, Math.round(win?.innerWidth ?? rect.width)),
      height: Math.max(1, Math.round(win?.innerHeight ?? rect.height))
    }
  }
  return {
    left: rect.left,
    top: rect.top,
    width: Math.max(1, Math.ceil(rect.width)),
    height: Math.max(1, Math.ceil(rect.height))
  }
}

export function elementLabel(element: Element): string {
  const tag = element.tagName.toLowerCase()
  const id = element.id ? `#${element.id}` : ''
  const rawClass = typeof element.className === 'string' ? element.className : ''
  const classes = rawClass
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => `.${name}`)
    .join('')
  const label = `${tag}${id}${classes}`
  return label.length > 80 ? `${label.slice(0, 77)}...` : label
}

export function describeTarget(element: Element): TargetInfo {
  const scroll = scrollContainerInfo(element)
  return {
    label: elementLabel(element),
    rect: getVisibleBox(element),
    box: getTargetBox(element),
    scrollAxis: scroll.axis,
    scrollable: scroll.axis !== null,
    element
  }
}

export function resolveCandidate(stack: readonly Element[], index: number): Element | null {
  if (stack.length === 0) return null
  const clamped = Math.min(Math.max(index, 0), stack.length - 1)
  return stack[clamped] ?? null
}
