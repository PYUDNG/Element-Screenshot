import { describe, expect, it } from 'vitest'
import { DEFAULT_UI_Z_INDEX, MAX_UI_Z_INDEX, resolveUiZIndex } from '../src/ui/z-index'

describe('UI z-index', () => {
  it('defaults to one below the CSS maximum', () => {
    expect(DEFAULT_UI_Z_INDEX).toBe(2_147_483_646)
    expect(MAX_UI_Z_INDEX).toBe(2_147_483_647)
  })

  it('keeps an explicit value', () => {
    expect(resolveUiZIndex(2_147_483_647)).toBe(MAX_UI_Z_INDEX)
    expect(resolveUiZIndex(9_999)).toBe(9_999)
    expect(resolveUiZIndex('12000')).toBe(12_000)
    expect(resolveUiZIndex(0)).toBe(0)
  })

  it('clamps values outside the CSS range', () => {
    expect(resolveUiZIndex(9_999_999_999)).toBe(MAX_UI_Z_INDEX)
    expect(resolveUiZIndex(-5)).toBe(0)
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
