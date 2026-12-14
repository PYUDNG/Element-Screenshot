<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { CameraIcon } from '@element-screenshot/settings'
import { native } from '../core/native'
import type { ShotAppApi } from './api'
import { peekStyle } from './fab-position'

const props = defineProps<{
  app: ShotAppApi
}>()

const state = props.app.state
const size = computed(() => {
  const value = props.app.settings.get('trigger.fabSize')
  return typeof value === 'number' && Number.isFinite(value) ? value : 48
})
const label = computed(() => props.app.i18n.t('app.fab.label'))

/**
 * A docked button is parked half outside the viewport. Hovering it — or dragging
 * it — slides it back in, so the hidden half is only reachable through the
 * pointer instead of being permanently on screen.
 */
const hovered = ref(false)
const dragging = ref(false)
/** A touch/pen press is being held for the settings entry. */
const holding = ref(false)
const canHover = computed(() => {
  if (typeof window.matchMedia !== 'function') return true
  return window.matchMedia('(hover: hover)').matches
})
const title = computed(() =>
  canHover.value
    ? label.value
    : `${label.value} · ${props.app.i18n.t('app.fab.settingsHint')}`
)
const revealed = computed(() => hovered.value || dragging.value || !canHover.value)
const peek = computed(() =>
  canHover.value ? peekStyle(state.fab, revealed.value) : { transform: 'none', opacity: 1 }
)

const style = computed(() => ({
  left: `${state.fab.left}px`,
  top: `${state.fab.top}px`,
  width: `${size.value}px`,
  height: `${size.value}px`,
  transform: peek.value.transform,
  opacity: `${peek.value.opacity}`
}))

let pointerId: number | null = null
let startX = 0
let startY = 0
let startLeft = 0
let startTop = 0
let moved = false
let suppressClick = false
/** Hold this long and the press becomes the in-page settings entry. */
const LONG_PRESS_MS = 600
/** Fallback for a release whose click never arrives; a click normally beats it. */
const SETTINGS_CLICK_GRACE_MS = 600
let holdTimer: number | null = null
let settingsTimer: number | null = null
let longPressFired = false
let settingsPending = false

function clearHoldTimer(): void {
  if (holdTimer !== null) {
    native.clearTimeout(holdTimer)
    holdTimer = null
  }
}

function clearSettingsTimer(): void {
  if (settingsTimer !== null) {
    native.clearTimeout(settingsTimer)
    settingsTimer = null
  }
}

function openSettings(): void {
  props.app.cancel()
  props.app.settings.open()
}

/**
 * Hover is derived from the pointer position rather than from `pointerenter` /
 * `pointerleave`: enter and leave are suppressed while a pointer capture is
 * active, so after dragging the button to an edge it could stay parked under the
 * cursor until the pointer left and came back. The hit test uses the resting
 * (revealed) box, which keeps the state stable while the button slides.
 */
function isOverFab(x: number, y: number): boolean {
  const box = state.fab
  return x >= box.left && x <= box.left + size.value && y >= box.top && y <= box.top + size.value
}

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerType === 'touch' || pointerId !== null) return
  hovered.value = isOverFab(event.clientX, event.clientY)
}

function handlePointerOut(event: PointerEvent): void {
  // The pointer left the window entirely: no further moves will arrive.
  if (event.relatedTarget === null) hovered.value = false
}

onMounted(() => {
  native.addEventListener(window, 'pointermove', handlePointerMove, { passive: true })
  native.addEventListener(window, 'pointerout', handlePointerOut, true)
})

onUnmounted(() => {
  clearHoldTimer()
  clearSettingsTimer()
  pointerId = null
  holding.value = false
  native.removeEventListener(window, 'pointermove', handlePointerMove)
  native.removeEventListener(window, 'pointerout', handlePointerOut, true)
})

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0 || pointerId !== null) return
  const target = event.currentTarget as HTMLElement
  target.setPointerCapture(event.pointerId)
  pointerId = event.pointerId
  startX = event.clientX
  startY = event.clientY
  startLeft = state.fab.left
  startTop = state.fab.top
  moved = false
  longPressFired = false
  settingsPending = false
  suppressClick = false
  dragging.value = true
  clearHoldTimer()
  clearSettingsTimer()
  if (event.pointerType === 'touch' || event.pointerType === 'pen') {
    holding.value = true
    holdTimer = native.setTimeout(() => {
      holdTimer = null
      if (pointerId !== event.pointerId || moved) return
      longPressFired = true
      if (typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(10)
        } catch {
          // Vibration is best effort only.
        }
      }
    }, LONG_PRESS_MS)
  }
  event.preventDefault()
}

function onPointerMove(event: PointerEvent): void {
  if (pointerId !== event.pointerId) return
  // Once the hold has fired, the press belongs to the settings gesture: moving
  // the finger must not suddenly start dragging the button.
  if (longPressFired) return
  const deltaX = event.clientX - startX
  const deltaY = event.clientY - startY
  if (!moved && Math.hypot(deltaX, deltaY) > 4) {
    moved = true
    clearHoldTimer()
    holding.value = false
  }
  if (!moved) return
  props.app.setFabPosition(startLeft + deltaX, startTop + deltaY, false)
}

function finishPointer(event: PointerEvent, cancelled: boolean): void {
  if (pointerId !== event.pointerId) return
  pointerId = null
  dragging.value = false
  clearHoldTimer()
  holding.value = false
  if (longPressFired) {
    longPressFired = false
    moved = false
    if (!cancelled) {
      // Open on the click so the release cannot fall onto the panel that just
      // appeared. If the browser sends no click, the timer opens it anyway.
      suppressClick = true
      settingsPending = true
      clearSettingsTimer()
      settingsTimer = native.setTimeout(() => {
        settingsTimer = null
        if (!settingsPending) return
        settingsPending = false
        suppressClick = false
        openSettings()
      }, SETTINGS_CLICK_GRACE_MS)
    }
    return
  }
  if (moved) {
    props.app.setFabPosition(state.fab.left, state.fab.top, true)
    suppressClick = true
    moved = false
  }
  // A docked button that was dropped under the pointer has to stay revealed.
  hovered.value = isOverFab(event.clientX, event.clientY)
}

function onPointerUp(event: PointerEvent): void {
  finishPointer(event, false)
}

function onPointerCancel(event: PointerEvent): void {
  finishPointer(event, true)
}

function onClick(event: MouseEvent): void {
  if (settingsPending) {
    settingsPending = false
    suppressClick = false
    clearSettingsTimer()
    event.preventDefault()
    event.stopPropagation()
    openSettings()
    return
  }
  if (suppressClick) {
    suppressClick = false
    return
  }
  props.app.startPicker()
}

watch(size, () => props.app.repositionFab())
</script>

<template>
  <button
    type="button"
    class="es-fab pointer-events-auto fixed flex cursor-grab touch-none select-none items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-700 outline-none transition duration-150 ease-out hover:border-primary-400 hover:text-primary-600 focus-visible:ring-2 focus-visible:ring-primary-500/50 active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-primary-500 dark:hover:text-primary-400"
    :style="style"
    :aria-label="label"
    :title="title"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @click="onClick"
    @contextmenu.prevent
    @keydown.enter.prevent="app.startPicker()"
    @keydown.space.prevent="app.startPicker()"
  >
    <span
      v-if="holding"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 rounded-full bg-primary-500/10"
    />
    <svg
      v-if="holding"
      data-hold-ring
      aria-hidden="true"
      viewBox="0 0 100 100"
      class="pointer-events-none absolute -left-1 -top-1 h-[calc(100%+8px)] w-[calc(100%+8px)] -rotate-90 text-primary-500"
    >
      <circle
        cx="50"
        cy="50"
        r="46"
        pathLength="100"
        fill="none"
        stroke="currentColor"
        stroke-width="4"
        class="es-hold-ring"
      />
    </svg>
    <CameraIcon :size="Math.round(size * 0.44)" />
  </button>
</template>
