/**
 * dsh-compaction-studio — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import { PLUGIN, VERSION, type HealthProbe } from '../shared/types.ts'

export { PLUGIN, VERSION }
export type { HealthProbe }

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
