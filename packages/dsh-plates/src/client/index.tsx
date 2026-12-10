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
import {
  PlatesPane,
  partitionPlatesByDocument,
  resolvePlatesLocale,
  setPlatesClientContext,
  usePlatesSlotContext,
} from './PlatesPane.tsx'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']
export const TAB_ID = 'plates'
export const TAB_KIND = 'plates'
export {
  PlatesIcon,
  PlatesPane,
  partitionPlatesByDocument,
  resolvePlatesLocale,
  usePlatesSlotContext,
}

const STYLE = `
.dsh-plates-pane{display:flex;flex-direction:column;gap:8px;padding:8px 10px;height:100%;overflow:auto;background:var(--ivory-paper,#FAF7F2);color:var(--ivory-ink,#1C1917);font:12px/1.4 "Liberation Sans",system-ui,sans-serif}
.dsh-plates-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-plates-head-actions{display:flex;gap:6px}
.dsh-plates-head button,.dsh-plates-actions button,.dsh-plates-section-toggle{appearance:none;border:1px solid var(--ivory-line,#E3DCD0);background:var(--ivory-paper,#fff);color:var(--ivory-ink,#1C1917);border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit}
.dsh-plates-head button:hover,.dsh-plates-actions button:hover,.dsh-plates-section-toggle:hover{border-color:var(--ivory-ink,#1C1917)}
.dsh-plates-actions button:disabled{opacity:.45;cursor:not-allowed}
.dsh-plates-empty,.dsh-plates-note{margin:0;color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-note{padding:4px 8px;border-radius:4px;border:1px solid var(--ivory-verified,#3D6B4F);background:rgba(61,107,79,.1);color:var(--ivory-verified,#3D6B4F)}
.dsh-plates-section{display:flex;flex-direction:column;gap:6px}
.dsh-plates-section-head{font-weight:700;font-size:11px;color:var(--ivory-ink-muted,#57534E);padding:2px 0}
.dsh-plates-section-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;font-weight:700;font-size:11px;background:var(--ivory-desk,#EFE9DF)}
.dsh-plates-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.dsh-plates-card{border:1px solid var(--ivory-line,#E3DCD0);border-radius:6px;background:var(--ivory-paper,#fff);color:var(--ivory-ink,#1C1917);overflow:hidden}
.dsh-plates-card img{display:block;width:100%;max-height:220px;object-fit:contain;background:#FAF7F2;border-bottom:1px solid var(--ivory-line,#E3DCD0);cursor:zoom-in}
.dsh-plates-meta{padding:8px;display:flex;flex-direction:column;gap:6px}
.dsh-plates-title{font-weight:700}
.dsh-plates-sub{display:flex;flex-wrap:wrap;gap:6px 10px;color:var(--ivory-ink-muted,#57534E);align-items:center}
.dsh-plates-kind{text-transform:uppercase;letter-spacing:.04em;font-size:10px}
.dsh-plates-id{font:11px/1 "Liberation Mono",ui-monospace,monospace;background:var(--ivory-desk,#F3EDE2);color:var(--ivory-ink,#1C1917);padding:1px 4px;border-radius:3px;cursor:pointer}
.dsh-plates-mounted{color:var(--ivory-verified,#3D6B4F)}
.dsh-plates-draft{color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-actions{display:flex;flex-wrap:wrap;gap:6px}
.dsh-plates-dialog{max-width:92vw;max-height:88vh;border:1px solid var(--ivory-line,#E3DCD0);border-radius:8px;padding:12px;background:var(--ivory-paper,#FAF7F2);color:var(--ivory-ink,#1C1917);box-shadow:0 12px 36px rgba(0,0,0,.28)}
.dsh-plates-dialog::backdrop{background:rgba(28,25,23,.55)}
.dsh-plates-dialog-body{display:flex;flex-direction:column;gap:8px}
.dsh-plates-dialog-img{display:block;width:min(86vw,960px);max-height:70vh;object-fit:contain;background:#FAF7F2;border:1px solid var(--ivory-line,#E3DCD0);border-radius:4px}
`

function resolveClientLocale(ctx: Context): LocaleCode {
  return resolvePlatesLocale(ctx)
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

  setPlatesClientContext(ctx)
  const disposeType = tabs.register(definition)
  const disposeBody = slots.inject('sidebar.right.pane.tab', () =>
    slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, PlatesPane),
  )

  ctx.effect(
    () => () => {
      setPlatesClientContext(null)
      disposeBody()
      disposeType()
    },
    'plates: rightbar tab',
  )
}
