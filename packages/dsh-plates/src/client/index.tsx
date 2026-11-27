/**
 * dsh-plates — browser client face (ModuleLoader CJS entry).
 *
 * Registers the "Plates" right-sidebar tab type + guide capsule at the TOP LEVEL
 * of `apply` (never inside a React effect) and binds `PlatesPane` to the
 * `sidebar.right.pane.tab` slot under key `'plates'`.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SidebarRightTabDefinition } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import { PLUGIN } from '../shared/types.ts'
import { platesUi, type LocaleCode } from '../shared/i18n.ts'
import { PlatesIcon } from './PlatesIcon.tsx'
import { PlatesPane, usePlatesSlotContext } from './PlatesPane.tsx'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']
export const TAB_ID = 'plates'
export const TAB_KIND = 'plates'
export { PlatesIcon, PlatesPane, usePlatesSlotContext }

const STYLE = `
.dsh-plates-pane{display:flex;flex-direction:column;gap:8px;padding:8px 10px;height:100%;overflow:auto;background:var(--ivory-paper,#FAF7F2);color:var(--ivory-ink,#1C1917);font:12px/1.4 "Liberation Sans",system-ui,sans-serif}
.dsh-plates-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-plates-head-actions{display:flex;gap:6px}
.dsh-plates-head button,.dsh-plates-actions button{appearance:none;border:1px solid var(--ivory-line,#E3DCD0);background:var(--ivory-paper,#fff);color:var(--ivory-ink,#1C1917);border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit}
.dsh-plates-head button:hover,.dsh-plates-actions button:hover{border-color:var(--ivory-ink,#1C1917)}
.dsh-plates-actions button:disabled{opacity:.45;cursor:not-allowed}
.dsh-plates-empty,.dsh-plates-note{margin:0;color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.dsh-plates-card{border:1px solid var(--ivory-line,#E3DCD0);border-radius:6px;background:#fff;overflow:hidden}
.dsh-plates-card img{display:block;width:100%;max-height:220px;object-fit:contain;background:#FAF7F2;border-bottom:1px solid var(--ivory-line,#E3DCD0)}
.dsh-plates-meta{padding:8px;display:flex;flex-direction:column;gap:6px}
.dsh-plates-title{font-weight:700}
.dsh-plates-sub{display:flex;flex-wrap:wrap;gap:6px 10px;color:var(--ivory-ink-muted,#57534E);align-items:center}
.dsh-plates-kind{text-transform:uppercase;letter-spacing:.04em;font-size:10px}
.dsh-plates-id{font:11px/1 "Liberation Mono",ui-monospace,monospace;background:#F3EDE2;padding:1px 4px;border-radius:3px;cursor:pointer}
.dsh-plates-mounted{color:var(--ivory-verified,#3D6B4F)}
.dsh-plates-draft{color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-actions{display:flex;flex-wrap:wrap;gap:6px}
`

function resolveClientLocale(ctx: Context): LocaleCode {
  try {
    const svc = (typeof ctx.get === 'function' ? ctx.get('locale') : undefined) as
      | { current?: string; locale?: string; getSnapshot?: () => { locale?: string } }
      | undefined
    const raw = svc?.current ?? svc?.locale ?? svc?.getSnapshot?.()?.locale ?? ''
    if (String(raw).toLowerCase().startsWith('de')) return 'de'
  } catch {
    /* Cordis proxy-safe fallback */
  }
  return 'en'
}

export interface ClientSlotsLike {
  inject(slotName: string, fn: () => () => void): () => void
  register(target: { name: string; key?: string }, component: unknown): () => void
}

export interface ClientSidebarTabsLike {
  register(definition: SidebarRightTabDefinition): () => void
}

export function apply(ctx: Context): void {
  if (typeof document !== 'undefined' && document.head) {
    const style = document.createElement('style')
    style.setAttribute('data-dsh-plates', '')
    style.textContent = STYLE
    document.head.appendChild(style)
    ctx.effect(() => () => style.remove(), 'plates: style')
  }

  const tabs = ctx.sidebarRightTabs as ClientSidebarTabsLike | undefined
  const slots = ctx.slots as ClientSlotsLike | undefined
  if (!tabs?.register || !slots?.inject || !slots?.register) return

  const definition: SidebarRightTabDefinition = {
    id: TAB_ID,
    kind: TAB_KIND,
    title: () => platesUi(resolveClientLocale(ctx)).tabLabel,
    guide: [
      {
        id: TAB_ID,
        order: 295,
        title: () => platesUi(resolveClientLocale(ctx)).tabLabel,
        description: () => platesUi(resolveClientLocale(ctx)).tabDescription,
        icon: PlatesIcon,
      },
    ],
  }

  const disposeType = tabs.register(definition)
  const disposeBody = slots.inject('sidebar.right.pane.tab', () =>
    slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, PlatesPane),
  )

  ctx.effect(
    () => () => {
      disposeBody()
      disposeType()
    },
    'plates: rightbar tab',
  )
}
