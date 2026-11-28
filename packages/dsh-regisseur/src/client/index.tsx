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
.regisseur-pill-bar{display:flex;align-items:center;justify-content:space-between;height:24px;padding:0 8px;margin-bottom:4px;border-radius:6px;background:var(--ivory-paper,#FAF7F2);border:1px solid var(--ivory-line,#E3DCD0);color:var(--ivory-ink,#1C1917);font-size:11.5px;line-height:1;user-select:none}
.regisseur-pill-bar[data-busy="true"]{opacity:.55;pointer-events:none}
.regisseur-pill-seg{display:inline-flex;align-items:center;gap:2px}
.regisseur-pill-btn{height:18px;padding:0 8px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer;opacity:.72;transition:background .12s,opacity .12s}
.regisseur-pill-btn:hover:not(:disabled){opacity:1;background:rgba(28,25,23,.06)}
.regisseur-pill-btn[data-active="true"]{opacity:1;font-weight:600;background:rgba(28,25,23,.1)}
.regisseur-pill-btn[data-active="true"][data-mode="review"]{color:var(--ivory-accent,#B3402A)}
.regisseur-pill-meta{display:inline-flex;align-items:center;gap:8px;font-size:11px;opacity:.82}
.regisseur-lock-btn{height:18px;padding:0 6px;border:1px solid var(--ivory-line,#E3DCD0);border-radius:4px;background:transparent;color:var(--ivory-accent,#B3402A);font:inherit;cursor:pointer}
.regisseur-lock-auto,.regisseur-brief-dot{display:inline-flex;align-items:center;gap:3px}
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
