/** dsh-fundus — browser client face (ModuleLoader CJS entry). */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN } from '../shared/types.ts'
import { t } from '../shared/i18n.ts'
import { FundusIcon } from './FundusIcon.tsx'
import { FundusPane, type FundusSlotProps } from './FundusPane.tsx'
import { readLocaleCode, type LocaleContextLike } from './locale.ts'

export const name = PLUGIN
export const inject = ['slots', 'sidebarRightTabs']

const STYLE = `
[data-dsh-fundus],.dsh-fundus-pane{
  --f-paper:var(--ivory-paper,#FAF7F2);
  --f-desk:var(--ivory-desk,#EFE9DF);
  --f-surface:var(--ivory-surface,#FFFFFF);
  --f-ink:var(--ivory-ink,#1C1917);
  --f-muted:var(--ivory-ink-muted,#57534E);
  --f-line:var(--ivory-line,#E3DCD0);
  --f-ok:var(--ivory-verified,#3D6B4F);
  --f-ok-bg:rgba(61,107,79,0.12);
  color:var(--f-ink);
  font:13px/1.45 ui-sans-serif,system-ui,sans-serif;
}
body[data-ds-dark-theme] [data-dsh-fundus],body[data-ds-dark-theme] .dsh-fundus-pane{
  --f-paper:var(--ivory-paper,#1C1917);
  --f-desk:var(--ivory-desk,#262220);
  --f-surface:var(--ivory-surface,#2C2724);
  --f-ink:var(--ivory-ink,#F5F2EB);
  --f-muted:var(--ivory-ink-muted,#B5AEA4);
  --f-line:var(--ivory-line,#3D3732);
  --f-ok:var(--ivory-verified,#6EA884);
  --f-ok-bg:rgba(110,168,132,0.18);
}
.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px 10px;background:var(--f-paper);box-sizing:border-box}
.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--f-muted);font-size:12px}
.dsh-fundus-refresh,.dsh-fundus-btn,.dsh-fundus-sort{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:3px 8px;font-size:11px;line-height:1.35}
.dsh-fundus-btn:hover,.dsh-fundus-refresh:hover{border-color:var(--f-muted)}
.dsh-fundus-btn:disabled{opacity:.5;cursor:default}
.dsh-fundus-btn-accent{font-weight:600;border-color:var(--f-ok);color:var(--f-ok)}
.dsh-fundus-search-wrap{position:relative;display:flex;align-items:center}
.dsh-fundus-search,.dsh-fundus-path-in{width:100%;box-sizing:border-box;border:1px solid var(--f-line);border-radius:6px;padding:6px 26px 6px 9px;background:var(--f-surface);color:var(--f-ink);font-size:12px}
.dsh-fundus-search:focus,.dsh-fundus-path-in:focus{outline:1.5px solid var(--f-ok);border-color:var(--f-ok)}
.dsh-fundus-search-clear{position:absolute;right:6px;border:none;background:transparent;color:var(--f-muted);cursor:pointer;font-size:12px;padding:2px 4px;line-height:1}
.dsh-fundus-controls{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-fundus-pills{display:inline-flex;gap:4px;flex-wrap:wrap}
.dsh-fundus-pills button{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:3px 9px;font-size:11px;font-weight:500}
.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-tags-bar{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.dsh-fundus-tag-chip{border:1px solid var(--f-line);background:transparent;color:var(--f-muted);border-radius:12px;cursor:pointer;padding:2px 8px;font-size:11px;line-height:1.35}
.dsh-fundus-tag-chip:hover{color:var(--f-ink);border-color:var(--f-muted)}
.dsh-fundus-tag-chip.is-workspace{border-color:var(--f-ok);color:var(--f-ink)}
.dsh-fundus-tag-chip.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-tag-more{border-style:dashed}
.dsh-fundus-tag-mode{margin-left:auto;border:1px solid var(--f-ok);background:var(--f-ok-bg);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:2px 7px;font-size:10.5px;font-weight:600}
.dsh-fundus-import{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--f-line);border-radius:6px;background:var(--f-desk);font-size:12px}
.dsh-fundus-upload-label{display:flex;flex-direction:column;gap:3px;font-weight:600}
.dsh-fundus-path-row{display:flex;gap:4px}
.dsh-fundus-notice{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--f-ok);border-radius:6px;background:var(--f-ok-bg);color:var(--f-ink);font-size:12px}
.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;padding-right:2px}
.dsh-fundus-card{display:flex;gap:10px;border:1px solid var(--f-line);border-radius:7px;padding:9px 10px;background:var(--f-surface);cursor:pointer;transition:border-color .12s ease}
.dsh-fundus-card:hover,.dsh-fundus-card.is-expanded{border-color:var(--f-muted)}
.dsh-fundus-card-body{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}
.dsh-fundus-card-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.dsh-fundus-card-title-row{display:flex;align-items:baseline;gap:6px;min-width:0;flex:1}
.dsh-fundus-title{font-size:13px;font-weight:600;color:var(--f-ink);overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.dsh-fundus-kind-badge{flex-shrink:0;font-size:10px;font-weight:600;letter-spacing:.02em;padding:1px 5px;border-radius:4px;background:var(--f-desk);border:1px solid var(--f-line);color:var(--f-muted)}
.dsh-fundus-actions{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap;flex-shrink:0}
.dsh-fundus-meta{display:flex;flex-wrap:wrap;align-items:center;gap:5px;color:var(--f-muted);font-size:11.5px}
.dsh-fundus-match-pill{background:var(--f-ok-bg);color:var(--f-ok);font-weight:600;padding:1px 6px;border-radius:10px;font-size:11px}
.dsh-fundus-snippet{margin:2px 0 0;color:var(--f-ink);font-size:12.5px;line-height:1.45;opacity:.92}
.dsh-fundus-card-foot{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:2px}
.dsh-fundus-tag-mini{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-muted);border-radius:10px;padding:1px 7px;font-size:10.5px;cursor:pointer}
.dsh-fundus-tag-mini.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-license{margin-left:auto;font-size:10.5px;color:var(--f-muted)}
.dsh-fundus-chat-upload-pill{display:inline-block;padding:1px 6px;border-radius:10px;background:var(--f-desk);border:1px solid var(--f-line);color:var(--f-muted);font-size:10.5px}
.dsh-fundus-passages{margin-top:6px;padding-top:8px;border-top:1px solid var(--f-line);display:flex;flex-direction:column;gap:8px;cursor:default}
.dsh-fundus-passage-row{padding:7px 8px;border-radius:5px;background:var(--f-desk);display:flex;flex-direction:column;gap:4px}
.dsh-fundus-passage-head{display:flex;justify-content:space-between;align-items:center;gap:6px}
.dsh-fundus-passage-loc{font-size:11px;font-weight:600;color:var(--f-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-fundus-passage-text{margin:0;font-size:12.5px;line-height:1.5;color:var(--f-ink);white-space:pre-wrap;word-break:break-word}
.dsh-fundus-expand-all{align-self:flex-start}
.dsh-fundus-media-row{align-items:flex-start}
.dsh-fundus-media-thumb-sm{width:64px;height:64px;object-fit:cover;border-radius:5px;background:var(--f-desk);border:1px solid var(--f-line);flex-shrink:0;cursor:zoom-in}
.dsh-fundus-media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.dsh-fundus-media-tile{display:flex;flex-direction:column;border:1px solid var(--f-line);border-radius:7px;overflow:hidden;background:var(--f-surface);cursor:pointer}
.dsh-fundus-media-tile:hover{border-color:var(--f-muted)}
.dsh-fundus-media-tile-frame{aspect-ratio:4/3;background:var(--f-desk);display:flex;align-items:center;justify-content:center;overflow:hidden}
.dsh-fundus-media-tile-img{width:100%;height:100%;object-fit:contain;cursor:zoom-in}
.dsh-fundus-media-tile-info{padding:6px 8px;display:flex;flex-direction:column;gap:4px}
.dsh-fundus-media-tile-title{font-size:12px;font-weight:600;color:var(--f-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-fundus-empty-box{display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 12px;text-align:center}
.dsh-fundus-empty{margin:0;color:var(--f-muted);font-size:12.5px}
.dsh-fundus-load-more{display:flex;justify-content:center;padding:6px 0}
.dsh-fundus-dialog{border:1px solid var(--f-line);border-radius:8px;padding:12px;background:var(--f-paper);color:var(--f-ink);max-width:90vw;max-height:90vh}
.dsh-fundus-dialog::backdrop{background:rgba(0,0,0,.55)}
.dsh-fundus-dialog-inner{display:flex;flex-direction:column;gap:8px}
.dsh-fundus-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.dsh-fundus-dialog-img{max-width:86vw;max-height:68vh;object-fit:contain;background:var(--f-desk);border-radius:4px}
`

function label(ctx: Context, key: 'tabTitle' | 'tabDescription') {
  return t(readLocaleCode(ctx as unknown as LocaleContextLike), key)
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
  const ConnectedFundusPane = (slotProps: FundusSlotProps = {}) => (
    <FundusPane {...slotProps} ctx={ctx as unknown as LocaleContextLike} />
  )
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
