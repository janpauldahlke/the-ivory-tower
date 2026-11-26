/**
 * dsh-compaction-studio — Cordis host face.
 */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION, probeHealth } from '../core/index.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth }

export function apply(ctx: Context): void {
  try {
    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch {
    /* never throw from apply */
  }
}
