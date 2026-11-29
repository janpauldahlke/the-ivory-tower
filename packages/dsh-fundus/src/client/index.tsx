/** dsh-fundus — browser client face (ModuleLoader CJS entry). */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN } from '../shared/types.ts'
import { t, type LocaleCode } from '../shared/i18n.ts'
import { FundusIcon } from './FundusIcon.tsx'
import { FundusPane, type FundusSlotProps } from './FundusPane.tsx'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']

const STYLE = `[data-dsh-fundus],.dsh-fundus-pane{--f-paper:var(--ivory-paper,#FAF7F2);--f-desk:var(--ivory-desk,#EFE9DF);--f-ink:var(--ivory-ink,#1C1917);--f-muted:var(--ivory-ink-muted,#57534E);--f-line:var(--ivory-line,#E3DCD0);--f-ok:var(--ivory-verified,#3D6B4F);color:var(--f-ink);font:13px/1.45 ui-sans-serif,system-ui,sans-serif}.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px;background:var(--f-paper);box-sizing:border-box}.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--f-muted);font-size:12px}.dsh-fundus-refresh,.dsh-fundus-pills button,.dsh-fundus-id,.dsh-fundus-btn{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:4px;cursor:pointer;padding:2px 8px;font-size:11px}.dsh-fundus-search,.dsh-fundus-path-in{width:100%;box-sizing:border-box;border:1px solid var(--f-line);border-radius:4px;padding:6px 8px;background:#fff;color:var(--f-ink);font-size:12px}.dsh-fundus-import{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--f-line);border-radius:6px;background:var(--f-desk);font-size:12px}.dsh-fundus-pills{display:flex;gap:4px;flex-wrap:wrap}.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.dsh-fundus-card{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--f-line);padding-top:8px;cursor:pointer}.dsh-fundus-media-preview{max-height:160px;width:100%;object-fit:contain;background:var(--f-desk);border-radius:4px;cursor:zoom-in}.dsh-fundus-card-body{min-width:0;flex:1}.dsh-fundus-card header{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}.dsh-fundus-actions{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap}.dsh-fundus-meta,.dsh-fundus-card footer,.dsh-fundus-empty{color:var(--f-muted);font-size:12px}.dsh-fundus-chat-upload-pill{display:inline-block;margin-right:6px;padding:1px 6px;border:1px solid var(--f-line);border-radius:999px;background:rgba(61,107,79,0.08);color:var(--f-ok);font-size:10px;letter-spacing:0.02em;vertical-align:middle}.dsh-fundus-detail{white-space:pre-wrap;background:var(--f-desk);padding:8px;border-radius:4px;font-size:12px}.dsh-fundus-id{font-family:ui-monospace,monospace;font-size:11px}.dsh-fundus-notice{padding:4px 8px;border-radius:4px;border:1px solid var(--f-ok);background:rgba(61,107,79,0.1);color:var(--f-ok);font-size:11px;display:flex;justify-content:space-between;align-items:center}.dsh-fundus-dialog{max-width:90vw;max-height:85vh;border:1px solid var(--f-line);border-radius:8px;padding:12px;background:var(--f-paper);color:var(--f-ink);box-shadow:0 12px 36px rgba(0,0,0,0.28)}.dsh-fundus-dialog::backdrop{background:rgba(28,25,23,0.55)}`

function resolveLocale(ctx: Context): LocaleCode {
  try {
    const loc =
      typeof ctx.get === 'function'
        ? (ctx.get('locale') as {
            current?: string
            locale?: string
            lang?: string
            getLocale?: () => string
            getSnapshot?: () => { active?: string; locale?: string }
          } | undefined)
        : undefined
    const docLang =
      typeof document !== 'undefined' && typeof document.documentElement?.lang === 'string' && document.documentElement.lang.trim()
        ? document.documentElement.lang.trim()
        : undefined
    const snap = loc?.getSnapshot?.()
    const raw =
      snap?.active ??
      snap?.locale ??
      loc?.current ??
      loc?.locale ??
      loc?.lang ??
      loc?.getLocale?.() ??
      docLang ??
      ''
    return String(raw).toLowerCase().startsWith('de') ? 'de' : 'en'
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
  const ConnectedFundusPane = (slotProps: FundusSlotProps = {}) => <FundusPane {...slotProps} ctx={ctx} />
  const disposeBody = slots.inject('sidebar.right.pane.tab', () =>
    slots.register({ name: 'sidebar.right.pane.tab', key: 'fundus' }, ConnectedFundusPane),
  )
  ctx.effect(
    () => () => {
      disposeBody()
      disposeType()
    },
    'fundus: rightbar tab',
  )
}
