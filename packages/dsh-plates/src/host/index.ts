/**
 * dsh-plates — Cordis host face.
 * M1 ships hermetic core; M2 wires ctx.plates / routes / preflight.
 */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION, probeHealth, createPlatesService } from '../core/index.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth, createPlatesService }

export function apply(ctx: Context): void {
  try {
    const plates = createPlatesService({
      getGalley: () => {
        try {
          return typeof ctx.get === 'function' ? (ctx.get('galley') as never) : undefined
        } catch {
          return undefined
        }
      },
    })
    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('plates', plates)
      if (typeof withdraw === 'function') ctx.effect(() => withdraw, 'plates: service')
    } else {
      ;(ctx as Record<string, unknown>).plates = plates
    }
    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch {
    /* never throw from apply */
  }
}
