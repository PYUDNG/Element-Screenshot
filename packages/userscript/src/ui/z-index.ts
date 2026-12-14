/**
 * The z-index of the script's own overlay.
 *
 * The value is a user setting because the browser gives us no way to be sure we
 * are above everything: page widgets, other userscripts and extension overlays
 * all compete for the same layer, and whoever is later in the paint order wins.
 * One below the CSS maximum is the default, and the settings panel follows one
 * level above (see `resolvePanelZIndex`) so it always stays reachable.
 */
export const DEFAULT_UI_Z_INDEX = 2_147_483_646
export const MAX_UI_Z_INDEX = 2_147_483_647

/**
 * The floor for the setting.
 *
 * It guards against an obvious slip (a `0` or a negative value would put the
 * script under any positioned page content) without taking away the reason the
 * setting exists: lowering it to get out of the way of a page's own overlay.
 */
export const MIN_UI_Z_INDEX = 10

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
  return Math.min(MAX_UI_Z_INDEX, Math.max(MIN_UI_Z_INDEX, Math.round(parsed)))
}

/**
 * The layer the settings panel lives on: one above the script's own UI, capped
 * at the CSS maximum. When the UI already sits at the maximum both share it and
 * the panel wins by mount order (it is appended to the document later).
 */
export function resolvePanelZIndex(uiZIndex: unknown): number {
  return Math.min(MAX_UI_Z_INDEX, resolveUiZIndex(uiZIndex) + 1)
}
