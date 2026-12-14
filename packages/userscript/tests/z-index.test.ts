import { describe, expect, it } from 'vitest'
import {
  DEFAULT_UI_Z_INDEX,
  MAX_UI_Z_INDEX,
  MIN_UI_Z_INDEX,
  resolvePanelZIndex,
  resolveUiZIndex
} from '../src/ui/z-index'

describe('UI z-index', () => {
  it('defaults to one below the CSS maximum', () => {
    expect(DEFAULT_UI_Z_INDEX).toBe(2_147_483_646)
    expect(MAX_UI_Z_INDEX).toBe(2_147_483_647)
    expect(MIN_UI_Z_INDEX).toBe(10)
  })

  it('keeps an explicit value', () => {
    expect(resolveUiZIndex(2_147_483_647)).toBe(MAX_UI_Z_INDEX)
    expect(resolveUiZIndex(9_999)).toBe(9_999)
    expect(resolveUiZIndex('12000')).toBe(12_000)
    expect(resolveUiZIndex(MIN_UI_Z_INDEX)).toBe(MIN_UI_Z_INDEX)
  })

  it('clamps values outside the UI range', () => {
    expect(resolveUiZIndex(9_999_999_999)).toBe(MAX_UI_Z_INDEX)
    expect(resolveUiZIndex(-5)).toBe(MIN_UI_Z_INDEX)
    expect(resolveUiZIndex(0)).toBe(MIN_UI_Z_INDEX)
    expect(resolveUiZIndex(12.6)).toBe(13)
  })

  it('falls back to the default when the stored value is unusable', () => {
    expect(resolveUiZIndex(undefined)).toBe(DEFAULT_UI_Z_INDEX)
    expect(resolveUiZIndex(null)).toBe(DEFAULT_UI_Z_INDEX)
    expect(resolveUiZIndex('')).toBe(DEFAULT_UI_Z_INDEX)
    expect(resolveUiZIndex('auto')).toBe(DEFAULT_UI_Z_INDEX)
    expect(resolveUiZIndex(Number.NaN)).toBe(DEFAULT_UI_Z_INDEX)
  })
})

describe('settings panel z-index', () => {
  it('sits one level above the UI', () => {
    expect(resolvePanelZIndex(999)).toBe(1_000)
    expect(resolvePanelZIndex(DEFAULT_UI_Z_INDEX)).toBe(MAX_UI_Z_INDEX)
  })

  it('follows the UI floor', () => {
    expect(resolvePanelZIndex(0)).toBe(MIN_UI_Z_INDEX + 1)
    expect(resolvePanelZIndex(undefined)).toBe(MAX_UI_Z_INDEX)
  })

  it('never exceeds the CSS maximum', () => {
    expect(resolvePanelZIndex(MAX_UI_Z_INDEX)).toBe(MAX_UI_Z_INDEX)
    expect(resolvePanelZIndex(9_999_999_999)).toBe(MAX_UI_Z_INDEX)
  })
})
