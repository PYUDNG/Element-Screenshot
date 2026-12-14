/**
 * The z-index of the script's own overlay.
 *
 * The value is a user setting because the browser gives us no way to be sure we
 * are above everything: page widgets, other userscripts and extension overlays
 * all compete for the same layer, and whoever is later in the paint order wins.
 * One below the CSS maximum is the default, which keeps the settings panel (one
 * above by mount order) on top while leaving room for a page that needs the very
 * top.
 */
export const DEFAULT_UI_Z_INDEX = 2_147_483_646
export const MAX_UI_Z_INDEX = 2_147_483_647

/**
 * Clamp whatever the settings store holds into the CSS range. A typo such as
 * an empty field must not push the UI behind the page or turn the value into
 * `NaN`, which the browser would ignore.
 */
export function resolveUiZIndex(value: unknown): number {
  if (value === null || value === undefined) return DEFAULT_UI_Z_INDEX
  if (typeof value === 'string' && value.trim() === '') return DEFAULT_UI_Z_INDEX
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) return DEFAULT_UI_Z_INDEX
  return Math.min(MAX_UI_Z_INDEX, Math.max(0, Math.round(parsed)))
}
