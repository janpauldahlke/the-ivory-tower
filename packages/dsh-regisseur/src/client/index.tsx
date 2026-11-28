/**
 * `dsh-regisseur` — Browser Client Entry (`lib/client.js`, ModuleLoader CJS bundle).
 */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION } from '../shared/types.ts'
import { createModePillBar, resolveSlotRuntime } from './ModePillBar.tsx'

export const name = PLUGIN
export const inject = ['slots']
export { resolveSlotRuntime }

const STYLESHEET = `
.regisseur-dock{display:flex;flex-direction:column;gap:4px;margin-bottom:4px;color:var(--ivory-ink,#1C1917);font-size:11.5px;line-height:1.35}
.regisseur-pill-bar{display:flex;align-items:center;justify-content:space-between;height:24px;padding:0 8px;border-radius:6px;background:var(--ivory-paper,#FAF7F2);border:1px solid var(--ivory-line,#E3DCD0);line-height:1;user-select:none}
.regisseur-dock[data-busy="true"] .regisseur-pill-seg,.regisseur-dock[data-busy="true"] .regisseur-lock-btn{opacity:.55;pointer-events:none}
.regisseur-pill-seg{display:inline-flex;align-items:center;gap:2px}
.regisseur-pill-btn{height:18px;padding:0 8px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer;opacity:.72;transition:background .12s,opacity .12s}
.regisseur-pill-btn:hover:not(:disabled){opacity:1;background:rgba(28,25,23,.06)}
.regisseur-pill-btn[data-active="true"]{opacity:1;font-weight:600;background:rgba(28,25,23,.1)}
.regisseur-pill-btn[data-active="true"][data-mode="review"]{color:var(--ivory-accent,#B3402A)}
.regisseur-pill-meta{display:inline-flex;align-items:center;gap:6px;font-size:11px;opacity:.88}
.regisseur-brief-btn,.regisseur-lock-btn{height:18px;padding:0 6px;border:1px solid var(--ivory-line,#E3DCD0);border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:3px}
.regisseur-brief-btn[data-open="true"]{background:var(--ivory-desk,#EFE9DF);font-weight:600}
.regisseur-lock-btn{color:var(--ivory-accent,#B3402A)}
.regisseur-lock-auto{display:inline-flex;align-items:center;gap:3px}
.regisseur-brief-card{padding:7px 10px;border-radius:6px;background:var(--ivory-paper,#FAF7F2);border:1px solid var(--ivory-line,#E3DCD0);display:flex;flex-direction:column;gap:3px;font-size:11px;max-height:160px;overflow-y:auto}
.regisseur-brief-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:2px}
.regisseur-brief-close{border:0;background:transparent;color:inherit;cursor:pointer;font-size:13px;line-height:1;padding:0 3px;opacity:.7}
.regisseur-brief-row{word-break:break-word}
`.trim()

export function apply(ctx: Context): void {
  ctx.effect(() => {
    if (typeof document === 'undefined' || !document.head) return undefined
    const styleEl = document.createElement('style')
    styleEl.setAttribute('data-dsh-regisseur', VERSION)
    styleEl.textContent = STYLESHEET
    document.head.appendChild(styleEl)
    return () => { styleEl.remove() }
  }, 'regisseur: stylesheet')

  const slots = ctx.slots
  if (!slots || typeof slots.register !== 'function') return
  const ModePillBar = createModePillBar(ctx)
  const mount = () =>
    slots.register({ name: 'conversation.input.dock', id: 'regisseur-mode-pill', order: -5 }, ModePillBar)
  const dispose = typeof slots.inject === 'function' ? slots.inject('conversation.input.dock', mount) : mount()
  ctx.effect(() => dispose, 'regisseur: slot conversation.input.dock')
}
