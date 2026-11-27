/** dsh-fundus — browser client face (ModuleLoader CJS entry). */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN } from '../shared/types.ts'
import { t, type LocaleCode } from '../shared/i18n.ts'
import { FundusIcon } from './FundusIcon.tsx'
import { FundusPane } from './FundusPane.tsx'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']

const STYLE = `[data-dsh-fundus],.dsh-fundus-pane{--f-paper:var(--ivory-paper,#FAF7F2);--f-desk:var(--ivory-desk,#EFE9DF);--f-ink:var(--ivory-ink,#1C1917);--f-muted:var(--ivory-ink-muted,#57534E);--f-line:var(--ivory-line,#E3DCD0);--f-ok:var(--ivory-verified,#3D6B4F);color:var(--f-ink);font:13px/1.45 ui-sans-serif,system-ui,sans-serif}.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px;background:var(--f-paper)}.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;color:var(--f-muted);font-size:12px}.dsh-fundus-refresh,.dsh-fundus-pills button,.dsh-fundus-id{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:4px;cursor:pointer;padding:2px 8px}.dsh-fundus-search{width:100%;border:1px solid var(--f-line);border-radius:4px;padding:6px 8px;background:#fff;color:var(--f-ink)}.dsh-fundus-pills{display:flex;gap:4px;flex-wrap:wrap}.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px}.dsh-fundus-card{display:flex;gap:8px;border-top:1px solid var(--f-line);padding-top:8px;cursor:pointer}.dsh-fundus-thumb{width:48px;height:48px;object-fit:cover;background:var(--f-desk);flex:none}.dsh-fundus-card-body{min-width:0;flex:1}.dsh-fundus-card header{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.dsh-fundus-meta,.dsh-fundus-card footer,.dsh-fundus-empty{color:var(--f-muted);font-size:12px}.dsh-fundus-detail{white-space:pre-wrap;background:var(--f-desk);padding:8px;border-radius:4px;font-size:12px}.dsh-fundus-id{font-family:ui-monospace,monospace;font-size:11px}`

function resolveLocale(ctx: Context): LocaleCode {
  try {
    const loc =
      typeof ctx.get === 'function' ? (ctx.get('locale') as { lang?: string } | undefined) : undefined
    return loc?.lang === 'de' ? 'de' : 'en'
  } catch {
    return 'en'
  }
}

function label(ctx: Context, key: 'tabTitle' | 'tabDescription') {
  return t(resolveLocale(ctx), key)
}

export function apply(ctx: Context): void {
  if (typeof document !== 'undefined' && !document.querySelector('style[data-dsh-fundus]')) {
    const el = document.createElement('style')
    el.setAttribute('data-dsh-fundus', '')
    el.textContent = STYLE
    document.head.appendChild(el)
    ctx.effect(() => () => el.remove(), 'fundus: style')
  }
  const tabs = ctx.sidebarRightTabs as { register: (d: Record<string, unknown>) => () => void }
  const slots = ctx.slots as {
    inject: (n: string, f: () => () => void) => () => void
    register: (s: { name: string; key: string }, c: unknown) => () => void
  }
  const disposeType = tabs.register({
    id: 'fundus',
    kind: 'fundus',
    title: () => label(ctx, 'tabTitle'),
    guide: [
      {
        id: 'fundus',
        order: 290,
        title: () => label(ctx, 'tabTitle'),
        description: () => label(ctx, 'tabDescription'),
        icon: FundusIcon,
      },
    ],
  })
  const disposeBody = slots.inject('sidebar.right.pane.tab', () =>
    slots.register({ name: 'sidebar.right.pane.tab', key: 'fundus' }, FundusPane),
  )
  ctx.effect(
    () => () => {
      disposeBody()
      disposeType()
    },
    'fundus: rightbar tab',
  )
}
