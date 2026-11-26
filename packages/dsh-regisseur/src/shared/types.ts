/**
 * dsh-regisseur — shared constants & public type authority.
 */
export const PLUGIN = 'dsh-regisseur'
export const VERSION = '0.0.1'

export interface HealthProbe {
  ok: true
  plugin: typeof PLUGIN
  version: string
}
