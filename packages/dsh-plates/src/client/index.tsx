/**
 * dsh-plates — browser client face (ModuleLoader CJS entry).
 */
import { PLUGIN } from '../shared/types.ts'
import { platesUi } from '../shared/i18n.ts'
import { PlatesIcon } from './PlatesIcon.tsx'
import { PlatesPane } from './PlatesPane.tsx'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']

const TAB_ID = 'plates'
const STYLE = `
.dsh-plates-pane{display:flex;flex-direction:column;gap:8px;padding:8px 10px;height:100%;overflow:auto;background:var(--ivory-paper,#FAF7F2);color:#1C1917;font:12px/1.4 "Liberation Sans",system-ui,sans-serif}
.dsh-plates-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-plates-head-actions{display:flex;gap:6px}
.dsh-plates-head button,.dsh-plates-actions button{appearance:none;border:1px solid #E3DCD0;background:#fff;color:#1C1917;border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit}
.dsh-plates-head button:hover,.dsh-plates-actions button:hover{border-color:#1C1917}
.dsh-plates-actions button:disabled{opacity:.45;cursor:not-allowed}
.dsh-plates-empty,.dsh-plates-note{margin:0;color:#57534E}
.dsh-plates-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.dsh-plates-card{border:1px solid #E3DCD0;border-radius:6px;background:#fff;overflow:hidden}
.dsh-plates-card img{display:block;width:100%;max-height:220px;object-fit:contain;background:#FAF7F2;border-bottom:1px solid #E3DCD0}
.dsh-plates-meta{padding:8px;display:flex;flex-direction:column;gap:6px}
.dsh-plates-title{font-weight:700}
.dsh-plates-sub{display:flex;flex-wrap:wrap;gap:6px 10px;color:#57534E;align-items:center}
.dsh-plates-kind{text-transform:uppercase;letter-spacing:.04em;font-size:10px}
.dsh-plates-id{font:11px/1 "Liberation Mono",ui-monospace,monospace;background:#F3EDE2;padding:1px 4px;border-radius:3px}
.dsh-plates-mounted{color:#3D6B4F}
.dsh-plates-draft{color:#57534E}
.dsh-plates-actions{display:flex;flex-wrap:wrap;gap:6px}
`

export function apply(ctx: {
  effect: (fn: () => unknown, label?: string) => void
  sidebarRightTabs?: {
    register: (tab: {
      id: string
      order?: number
      label: { en: string; de?: string }
      icon?: unknown
      render: (props: Record<string, unknown>) => unknown
    }) => () => void
  }
}): void {
  const style = document.createElement('style') as HTMLStyleElement
  style.setAttribute('data-dsh-plates', '')
  style.textContent = STYLE
  document.head.appendChild(style)
  ctx.effect(() => () => style.remove(), 'plates: style')

  const tabs = ctx.sidebarRightTabs
  if (!tabs?.register) return
  const ui = platesUi('en')
  const unregister = tabs.register({
    id: TAB_ID,
    order: 295,
    label: { en: ui.tabLabel, de: 'Bildtafeln' },
    icon: <PlatesIcon />,
    render: (props) => <PlatesPane {...props} />,
  })
  ctx.effect(() => unregister, 'plates: sidebar tab')
}
