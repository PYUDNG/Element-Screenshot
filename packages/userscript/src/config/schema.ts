import { DEFAULT_SHORTCUT } from '@element-screenshot/settings'
import type { SettingsTab, SettingsValues } from '@element-screenshot/settings'
import { isValidSiteRule } from '../core/site-policy'
import { DEFAULT_UI_Z_INDEX, MIN_UI_Z_INDEX, MAX_UI_Z_INDEX } from '../ui/z-index'

const validateRule = (value: string): string | null =>
  isValidSiteRule(value) ? null : 'app.site.invalidRule'

/**
 * The “Advanced settings” switch in the General tab.
 *
 * Marked fields disappear while it is off. Hiding a field is enough: the panel
 * drops a group whose fields are all invisible, and a tab whose groups are all
 * gone, so the switch also decides which accordions exist without any extra code.
 * Values are kept either way — turning the switch off is not a reset.
 */
const isAdvanced = (values: SettingsValues): boolean => values['ui.advanced'] === true

/**
 * One palette shared by every colour preference, so the accent and selection
 * frame never drift apart. It is the union of the two lists they used to have.
 * Both fields still accept any hex value typed or picked by hand.
 */
const COLOR_PRESETS = [
  '#2563eb',
  '#7c3aed',
  '#0f766e',
  '#16a34a',
  '#b45309',
  '#f59e0b',
  '#dc2626',
  '#be123c',
  '#18181b'
]

export function createSettingsTabs(): SettingsTab[] {
  return [
    {
      id: 'capture',
      title: 'app.tab.capture',
      icon: 'camera',
      groups: [
        {
          id: 'picker',
          title: 'app.group.picker',
          defaultOpen: true,
          fields: [
            {
              type: 'switch',
              key: 'capture.pointerPassthrough',
              label: 'app.field.pointerPassthrough',
              description: 'app.field.pointerPassthroughDesc',
              default: false
            },
            {
              type: 'switch',
              key: 'picker.invertZoom',
              label: 'app.field.invertZoom',
              description: 'app.field.invertZoomDesc',
              default: false
            },
            {
              type: 'select',
              key: 'picker.frameDepth',
              label: 'app.field.frameDepth',
              description: 'app.field.frameDepthDesc',
              default: '2',
              visible: isAdvanced,
              options: [
                { value: '1', label: 'app.field.frameDepth1' },
                { value: '2', label: 'app.field.frameDepth2' },
                { value: '3', label: 'app.field.frameDepth3' },
                { value: '4', label: 'app.field.frameDepth4' },
                { value: '5', label: 'app.field.frameDepth5' },
                { value: '6', label: 'app.field.frameDepth6' }
              ]
            }
          ]
        },
        {
          id: 'output',
          title: 'app.group.output',
          fields: [
            {
              type: 'select',
              key: 'capture.scale',
              label: 'app.field.scale',
              description: 'app.field.scaleDesc',
              default: 'auto',
              options: [
                { value: 'auto', label: 'app.field.scaleAuto' },
                { value: '1', label: '1×' },
                { value: '2', label: '2×' },
                { value: '3', label: '3×' }
              ]
            },
            {
              type: 'switch',
              key: 'capture.backgroundAuto',
              label: 'app.field.backgroundAuto',
              description: 'app.field.backgroundAutoDesc',
              default: true,
              visible: (values) => values['capture.transparent'] !== true
            },
            {
              type: 'color',
              key: 'capture.background',
              label: 'app.field.background',
              description: 'app.field.backgroundDesc',
              default: '#ffffff',
              visible: (values) =>
                values['capture.transparent'] !== true && values['capture.backgroundAuto'] !== true
            },
            {
              type: 'switch',
              key: 'capture.transparent',
              label: 'app.field.transparent',
              description: 'app.field.transparentDesc',
              default: false
            },
            {
              type: 'switch',
              key: 'capture.expandNested',
              label: 'app.field.expandNested',
              description: 'app.field.expandNestedDesc',
              default: false,
              visible: isAdvanced
            }
          ]
        }
      ]
    },
    {
      id: 'trigger',
      title: 'app.tab.trigger',
      icon: 'keyboard',
      groups: [
        {
          id: 'shortcut',
          title: 'app.group.shortcut',
          defaultOpen: true,
          fields: [
            {
              type: 'shortcut',
              key: 'capture.shortcut',
              label: 'app.field.shortcut',
              description: 'app.field.shortcutDesc',
              default: DEFAULT_SHORTCUT
            }
          ]
        },
        {
          id: 'fab',
          title: 'app.group.fab',
          defaultOpen: true,
          fields: [
            {
              type: 'switch',
              key: 'trigger.fabShow',
              label: 'app.field.fabShow',
              description: 'app.field.fabShowDesc',
              default: true
            },
            {
              type: 'range',
              key: 'trigger.fabSize',
              label: 'app.field.fabSize',
              description: 'app.field.fabSizeDesc',
              default: 48,
              min: 40,
              max: 64,
              step: 2,
              unit: 'px'
            },
            {
              type: 'number',
              key: 'trigger.fabX',
              label: 'app.field.fabPosition',
              default: 1,
              visible: () => false
            },
            {
              type: 'number',
              key: 'trigger.fabY',
              label: 'app.field.fabPosition',
              default: 1,
              visible: () => false
            },
            {
              // Edge the button is docked to, persisted so a reload keeps it
              // parked half outside the viewport.
              type: 'text',
              key: 'trigger.fabDock',
              label: 'app.field.fabPosition',
              default: '',
              visible: () => false
            }
          ]
        }
      ]
    },
    {
      id: 'appearance',
      title: 'app.tab.appearance',
      icon: 'palette',
      groups: [
        {
          id: 'theme',
          title: 'app.group.theme',
          defaultOpen: true,
          fields: [
            {
              /*
               * Owned here rather than by the library's built-in General tab: the
               * panel only adds its own `theme` field when the schema has none, so
               * declaring it moves it out of General without a second switch.
               */
              type: 'select',
              key: 'theme',
              label: 'settings.builtin.theme',
              description: 'settings.builtin.themeDescription',
              default: 'auto',
              options: [
                { value: 'auto', label: 'settings.builtin.themeAuto' },
                { value: 'light', label: 'settings.builtin.themeLight' },
                { value: 'dark', label: 'settings.builtin.themeDark' }
              ]
            },
            {
              type: 'color',
              key: 'ui.primary',
              label: 'app.field.primaryColor',
              description: 'app.field.primaryColorDesc',
              default: '#2563eb',
              swatches: COLOR_PRESETS
            }
          ]
        },
        {
          id: 'frame',
          title: 'app.group.frame',
          fields: [
            {
              type: 'color',
              key: 'capture.borderColor',
              label: 'app.field.borderColor',
              description: 'app.field.borderColorDesc',
              default: '#2563eb',
              swatches: COLOR_PRESETS
            },
            {
              type: 'range',
              key: 'capture.borderWidth',
              label: 'app.field.borderWidth',
              description: 'app.field.borderWidthDesc',
              default: 2,
              min: 1,
              max: 8,
              step: 1,
              unit: 'px'
            },
            {
              type: 'range',
              key: 'capture.crosshairWidth',
              label: 'app.field.crosshairWidth',
              description: 'app.field.crosshairWidthDesc',
              default: 1,
              min: 1,
              max: 8,
              step: 1,
              unit: 'px'
            }
          ]
        },
        {
          id: 'layering',
          title: 'app.group.layering',
          fields: [
            {
              /*
               * No value is right for every page: the script shares the layer
               * with page widgets, other userscripts and extension overlays, and
               * the one that paints last wins. One below the maximum keeps the
               * settings panel on top by default.
               *
               * Advanced, because a wrong value is not a real risk: the layer
               * either wins or loses, and the default already beats almost
               * everything. Everyone who never meets a conflict should not have
               * to wonder what this number is.
               */
              type: 'number',
              key: 'ui.zIndex',
              label: 'app.field.zIndex',
              description: 'app.field.zIndexDesc',
              default: DEFAULT_UI_Z_INDEX,
              min: MIN_UI_Z_INDEX,
              max: MAX_UI_Z_INDEX,
              step: 1,
              visible: isAdvanced
            }
          ]
        }
      ]
    },
    {
      id: 'sites',
      title: 'app.tab.sites',
      icon: 'globe',
      groups: [
        {
          id: 'rules',
          title: 'app.group.rules',
          defaultOpen: true,
          fields: [
            {
              type: 'list',
              key: 'site.include',
              label: 'app.field.include',
              description: 'app.field.includeDesc',
              default: [],
              placeholder: 'example.com',
              validate: validateRule
            },
            {
              type: 'list',
              key: 'site.exclude',
              label: 'app.field.exclude',
              description: 'app.field.excludeDesc',
              default: [],
              placeholder: '*.example.com',
              validate: validateRule
            }
          ]
        }
      ]
    }
  ]
}
