/**
 * dsh-compaction-studio — shared constants & public type authority.
 */
export const PLUGIN = 'dsh-compaction-studio'
export const VERSION = '0.0.1'

export interface HealthProbe {
  ok: true
  plugin: typeof PLUGIN
  version: string
}
