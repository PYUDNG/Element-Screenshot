<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import {
  CameraIcon,
  CloseIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon
} from '@element-screenshot/settings'
import type { ShotAppApi } from './api'
import { computePickerLabelPosition } from './picker-label'

const props = defineProps<{
  app: ShotAppApi
}>()

const state = props.app.state
const t = (key: string, params?: Record<string, string | number>): string =>
  props.app.i18n.t(key, params)

const borderColor = computed(() =>
  String(props.app.settings.get('capture.borderColor') ?? '#2563eb')
)
const borderWidth = computed(() => {
  const value = props.app.settings.get('capture.borderWidth')
  return typeof value === 'number' && Number.isFinite(value) ? value : 2
})
const crosshairWidth = computed(() => {
  const value = props.app.settings.get('capture.crosshairWidth')
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(8, Math.max(1, Math.round(value)))
    : 1
})
/** Kept pixel-aligned and centred on the cursor while the line gets thicker. */
const crosshairVerticalStyle = computed<CSSProperties>(() => ({
  width: `${crosshairWidth.value}px`,
  left: `${Math.round(state.cursor.x - crosshairWidth.value / 2)}px`
}))
const crosshairHorizontalStyle = computed<CSSProperties>(() => ({
  height: `${crosshairWidth.value}px`,
  top: `${Math.round(state.cursor.y - crosshairWidth.value / 2)}px`
}))
const pointerPassthrough = computed(() => props.app.settings.get('capture.pointerPassthrough') === true)
/** The picker layout follows the pointer the user is actually using. */
const touchInput = computed(() => state.input === 'touch')
/**
 * Touch always gets the capture surface, even with mouse passthrough on: a
 * finger cannot hover a page for the top window to pick from, and the surface is
 * what keeps the gesture out of the page. Passthrough remains a mouse feature.
 */
const showPickSurface = computed(() => !pointerPassthrough.value || touchInput.value)

/** The layer pill fades out shortly after the pinch ends. */
const layerChipVisible = ref(false)
let layerChipTimer: number | null = null
watch(
  () => state.pinching,
  (active) => {
    if (layerChipTimer !== null) {
      window.clearTimeout(layerChipTimer)
      layerChipTimer = null
    }
    if (active) {
      layerChipVisible.value = true
    } else {
      layerChipTimer = window.setTimeout(() => {
        layerChipVisible.value = false
        layerChipTimer = null
      }, 300)
    }
  }
)
onBeforeUnmount(() => {
  if (layerChipTimer !== null) window.clearTimeout(layerChipTimer)
})

/**
 * The capture box can be taller (or wider) than what is on screen: that is the
 * scroll content this element would add. Draw it dashed so the difference is
 * visible, and keep the visible box solid.
 */
const contentBoxStyle = computed<CSSProperties>(() => {
  const box = state.box
  if (!box) return {}
  return {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    borderColor: borderColor.value,
    borderWidth: `${Math.max(1, borderWidth.value - 1)}px`,
    borderStyle: 'dashed',
    boxSizing: 'border-box',
    opacity: 0.75
  }
})

const visibleStyle = computed<CSSProperties>(() => {
  const rect = state.hover?.rect
  if (!rect) return {}
  return {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderColor: borderColor.value,
    borderWidth: `${borderWidth.value}px`,
    borderStyle: 'solid',
    boxSizing: 'border-box'
  }
})

const showsContentBox = computed(() => {
  const box = state.box
  const rect = state.hover?.rect
  if (!box || !rect) return false
  return (
    box.width - rect.width > 0.5 ||
    box.height - rect.height > 0.5 ||
    Math.abs(box.left - rect.left) > 0.5 ||
    Math.abs(box.top - rect.top) > 0.5
  )
})

const marqueeStyle = computed<CSSProperties>(() => {
  const marquee = state.marquee
  if (!marquee) return {}
  return {
    left: `${marquee.left}px`,
    top: `${marquee.top}px`,
    width: `${marquee.width}px`,
    height: `${marquee.height}px`,
    borderColor: borderColor.value,
    borderWidth: `${borderWidth.value}px`,
    borderStyle: 'dashed',
    boxSizing: 'border-box',
    // Dim everything outside the rectangle without a second full-screen layer.
    boxShadow: '0 0 0 100vmax rgb(0 0 0 / 0.22)'
  }
})

const marqueeLabelStyle = computed(() => {
  const marquee = state.marquee
  if (!marquee) return {}
  const position = computePickerLabelPosition(
    marquee.left,
    marquee.top,
    state.viewport.width,
    state.viewport.height
  )
  return {
    left: `${position.left}px`,
    top: `${position.top}px`,
    maxWidth: `${position.maxWidth}px`
  }
})

const marqueeSize = computed(() =>
  state.marquee ? `${state.marquee.width} × ${state.marquee.height}` : ''
)

const labelStyle = computed(() => {
  const box = state.box
  if (!box) return {}
  const position = computePickerLabelPosition(
    box.left,
    box.top,
    state.viewport.width,
    state.viewport.height
  )
  return {
    left: `${position.left}px`,
    top: `${position.top}px`,
    maxWidth: `${position.maxWidth}px`
  }
})

const dimensions = computed(() => {
  if (state.hover) return `${state.hover.width} × ${state.hover.height}`
  if (state.box) return `${state.box.width} × ${state.box.height}`
  return ''
})

/** `可滚动 ↓2341px`: what this layer would add if it were captured. */
const scrollBadge = computed(() => {
  const hover = state.hover
  if (!hover || !hover.scrollAxis) return ''
  const label = t('app.hint.scrollable')
  if (hover.scrollAxis === 'y') return `${label} ↓${hover.contentHeight}px`
  if (hover.scrollAxis === 'x') return `${label} →${hover.contentWidth}px`
  return `${label} ↕${hover.contentWidth}×${hover.contentHeight}`
})

const canGoShallower = computed(() => (state.hover?.depth ?? 1) > 1)
const canGoDeeper = computed(() => (state.hover?.depth ?? 1) < (state.hover?.total ?? 1))
/**
 * `+` normally walks outward (up to the page root); the reversed-direction
 * setting swaps what the two buttons do, including their disabled state and
 * accessible labels.
 */
const zoomInverted = computed(() => props.app.settings.get('picker.invertZoom') === true)
const plusHint = computed(() =>
  zoomInverted.value ? 'app.hint.deeper' : 'app.hint.shallower'
)
const minusHint = computed(() =>
  zoomInverted.value ? 'app.hint.shallower' : 'app.hint.deeper'
)
const canZoomPlus = computed(() =>
  zoomInverted.value ? canGoDeeper.value : canGoShallower.value
)
const canZoomMinus = computed(() =>
  zoomInverted.value ? canGoShallower.value : canGoDeeper.value
)
</script>

<template>
  <div class="pointer-events-none fixed inset-0">
    <div
      v-if="showPickSurface"
      data-element-screenshot-pick-surface
      class="pointer-events-auto fixed inset-0 z-0 cursor-crosshair touch-none select-none"
      aria-hidden="true"
    />

    <template v-if="state.mode === 'picking' && !state.marquee">
      <div
        data-crosshair="vertical"
        class="fixed inset-y-0 bg-primary-500/35"
        :style="crosshairVerticalStyle"
      />
      <div
        data-crosshair="horizontal"
        class="fixed inset-x-0 bg-primary-500/35"
        :style="crosshairHorizontalStyle"
      />
    </template>

    <div
      v-if="state.marquee"
      class="pointer-events-none fixed z-[5]"
      :style="marqueeStyle"
      aria-hidden="true"
    />

    <div
      v-if="state.marquee"
      class="pointer-events-none fixed z-10 flex items-center gap-2 rounded-md border border-zinc-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 shadow-sm tabular-nums backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200"
      :style="marqueeLabelStyle"
    >
      {{ marqueeSize }}
    </div>

    <div
      v-if="state.box && showsContentBox"
      data-frame="content"
      class="fixed"
      :style="contentBoxStyle"
      aria-hidden="true"
    />

    <div v-if="state.hover" data-frame="visible" class="fixed" :style="visibleStyle" aria-hidden="true" />

    <div
      v-if="state.hover && state.mode === 'picking'"
      data-hover-label
      class="pointer-events-none fixed z-10 flex max-w-[min(92vw,360px)] items-center gap-2 rounded-md border border-zinc-200 bg-white/95 px-2.5 py-1.5 text-[11px] text-zinc-700 shadow-sm backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200"
      :style="labelStyle"
    >
      <span class="truncate font-mono text-[11px] font-medium">{{ state.hover.label }}</span>
      <span
        v-if="state.hover.inFrame"
        class="shrink-0 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
      >
        {{ state.hover.frameLevel > 1 ? `${t('app.hint.inFrame')}×${state.hover.frameLevel}` : t('app.hint.inFrame') }}
      </span>
      <span class="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">{{ dimensions }}</span>
      <span
        v-if="state.hover.fullPage"
        class="shrink-0 rounded bg-primary-50 px-1.5 py-0.5 text-[10px] font-medium text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
      >
        {{ t('app.hint.fullPage') }}
      </span>
      <span
        v-else-if="scrollBadge"
        class="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
      >
        {{ scrollBadge }}
      </span>
      <span class="shrink-0 font-mono text-[10px] text-zinc-400">
        {{ state.hover.depth }}/{{ state.hover.total }}
      </span>
    </div>

    <div
      data-layer-chip
      class="pointer-events-none fixed left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium tabular-nums text-zinc-700 shadow-sm transition-opacity duration-200 dark:bg-zinc-900/60 dark:text-zinc-100"
      :class="layerChipVisible ? 'opacity-100' : 'opacity-0'"
      aria-hidden="true"
    >
      {{ state.hover?.depth ?? 0 }}/{{ state.hover?.total ?? 0 }}
    </div>

    <div
      class="pointer-events-auto fixed bottom-4 left-3 right-3 z-10 mx-auto flex max-w-[860px] flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white/95 px-3 py-2 text-xs text-zinc-700 shadow-sm backdrop-blur touch-manipulation dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200"
      @click.stop
      @pointerdown.stop
      @wheel.stop
    >
      <template v-if="touchInput">
        <div class="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <span class="flex min-w-0 items-center gap-1.5 font-medium">
            <CameraIcon :size="14" class="shrink-0 text-primary-600 dark:text-primary-400" />
            <span class="truncate">{{ t('app.hint.pickTitle') }}</span>
          </span>
          <div class="flex items-center gap-1 justify-self-center">
            <button
              type="button"
              data-zoom-step="minus"
              class="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              :disabled="state.resolving || !canZoomMinus"
              :aria-label="t(minusHint)"
              :title="t(minusHint)"
              @click="app.zoom(false)"
            >
              <MinusIcon :size="16" />
            </button>
            <span class="w-10 text-center font-mono text-xs tabular-nums">
              {{ state.hover?.depth ?? 0 }}/{{ state.hover?.total ?? 0 }}
            </span>
            <button
              type="button"
              data-zoom-step="plus"
              class="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              :disabled="state.resolving || !canZoomPlus"
              :aria-label="t(plusHint)"
              :title="t(plusHint)"
              @click="app.zoom(true)"
            >
              <PlusIcon :size="16" />
            </button>
          </div>
          <button
            type="button"
            class="inline-flex h-11 shrink-0 items-center justify-self-end gap-1.5 rounded-lg border border-primary-600 bg-primary-600 px-3 text-xs font-medium text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
            :disabled="state.resolving || (!state.hover && !state.regionPending)"
            :aria-label="t('app.action.capture')"
            :title="t('app.action.capture')"
            @click="app.confirm()"
          >
            <CameraIcon :size="16" />
            {{ t('app.action.capture') }}
          </button>
        </div>
        <div class="flex w-full items-center gap-2">
          <button
            type="button"
            class="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg border border-zinc-300 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            :title="t('app.hint.fullPage')"
            @click="app.selectPage()"
          >
            <MaximizeIcon :size="14" />
            {{ t('app.hint.fullPage') }}
          </button>
          <span
            class="min-w-0 flex-1 text-center text-[10px] leading-4 text-zinc-500 dark:text-zinc-400"
          >
            {{
              state.regionPending
                ? t('app.hint.touchRegionReady')
                : state.marquee
                  ? t('app.hint.touchRegion')
                  : t('app.hint.touchPick')
            }}
          </span>
          <button
            type="button"
            class="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg border border-zinc-300 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            :title="t('app.hint.esc')"
            @click="app.cancel()"
          >
            <CloseIcon :size="14" />
            {{ t('app.action.close') }}
          </button>
        </div>
      </template>

      <template v-else>
        <template v-if="state.mode === 'picking'">
          <span class="flex items-center gap-1.5 font-medium">
            <CameraIcon :size="14" class="text-primary-600 dark:text-primary-400" />
            {{ t('app.hint.pickTitle') }}
          </span>

          <span class="mx-1 hidden h-4 w-px bg-zinc-200 dark:bg-zinc-700 sm:block" />

          <div class="flex items-center gap-1">
            <button
              type="button"
              data-zoom-step="minus"
              class="flex h-6 w-6 items-center justify-center rounded border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              :disabled="!canZoomMinus"
              :aria-label="t(minusHint)"
              :title="t(minusHint)"
              @click="app.zoom(false)"
            >
              <MinusIcon :size="12" />
            </button>
            <span class="w-10 text-center font-mono text-[11px] tabular-nums">
              {{ state.hover?.depth ?? 0 }}/{{ state.hover?.total ?? 0 }}
            </span>
            <button
              type="button"
              data-zoom-step="plus"
              class="flex h-6 w-6 items-center justify-center rounded border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              :disabled="!canZoomPlus"
              :aria-label="t(plusHint)"
              :title="t(plusHint)"
              @click="app.zoom(true)"
            >
              <PlusIcon :size="12" />
            </button>
          </div>

          <span
            v-if="state.marquee"
            class="hidden text-[11px] text-zinc-500 dark:text-zinc-400 md:inline"
          >
            {{ t('app.hint.region') }}
          </span>
          <span v-else class="hidden text-[11px] text-zinc-500 dark:text-zinc-400 md:inline">
            {{ t('app.hint.pick') }}
          </span>

          <button
            type="button"
            class="ml-auto inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            title="Esc"
            @click="app.cancel()"
          >
            <CloseIcon :size="12" />
            {{ t('app.action.close') }}
          </button>
        </template>

        <span class="hidden items-center gap-1 text-[10px] text-zinc-400 lg:flex">
          <MaximizeIcon :size="10" />
          {{ t('app.hint.esc') }}
        </span>
      </template>
    </div>
  </div>
</template>
