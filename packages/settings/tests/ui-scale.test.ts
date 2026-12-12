import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function read(relative: string): string {
  return readFileSync(new URL(relative, import.meta.url), 'utf8')
}

describe('UI scale', () => {
  it('pins the design scale so the page root font size cannot resize the UI', () => {
    const css = read('../src/ui-scale.css')
    expect(css).toContain(':where(.es-root, .es-ui-root)')
    expect(css).toContain('font-size: 16px')
    expect(css).toContain('--spacing: 4px')
    expect(css).toContain('--text-xs: 12px')
    expect(css).toContain('--text-sm: 14px')
    expect(css).toContain('--text-base: 16px')
    expect(css).toContain('--radius-md: 6px')
    expect(css).toContain('--radius-lg: 8px')
    expect(css).toContain('--radius-xl: 12px')
    // `rounded` compiles to a literal `0.25rem`, so the tokens cannot reach it.
    expect(css).toContain('border-radius: 4px')
  })

  it('is imported by both stylesheets that build a UI root', () => {
    expect(read('../src/styles.css')).toContain("'./ui-scale.css'")
    expect(read('../../userscript/src/styles.css')).toContain(
      "'../../settings/src/ui-scale.css'"
    )
  })
})
