/**
 * Deterministic `RegisseurConfig` validator & resolver.
 */
import type { RegisseurMode, ResolvedRegisseurConfig } from '../shared/types.ts'

const VALID_MODES = new Set<RegisseurMode>(['plan', 'build', 'review'])
const ALLOWED_KEYS = new Set([
  'enabled',
  'defaultMode',
  'maxSessions',
  'maxRepairsPerTurn',
  'deskRitual',
])

export function resolveRegisseurConfig(rawConfig: unknown = {}): ResolvedRegisseurConfig {
  if (rawConfig === undefined) {
    return Object.freeze({
      enabled: true,
      defaultMode: 'build',
      maxSessions: 30,
      maxRepairsPerTurn: 1,
      deskRitual: true,
    })
  }

  if (typeof rawConfig !== 'object' || rawConfig === null || Array.isArray(rawConfig)) {
    throw new Error('RegisseurConfig: expected plain configuration object')
  }

  const raw = rawConfig as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new Error(`RegisseurConfig: unknown key "${key}"`)
    }
  }

  let enabled = true
  if (raw.enabled !== undefined) {
    if (typeof raw.enabled !== 'boolean') {
      throw new Error('RegisseurConfig: "enabled" must be a boolean')
    }
    enabled = raw.enabled
  }

  let defaultMode: RegisseurMode = 'build'
  if (raw.defaultMode !== undefined) {
    if (typeof raw.defaultMode !== 'string' || !VALID_MODES.has(raw.defaultMode as RegisseurMode)) {
      throw new Error('RegisseurConfig: "defaultMode" must be "plan", "build", or "review"')
    }
    defaultMode = raw.defaultMode as RegisseurMode
  }

  let maxSessions = 30
  if (raw.maxSessions !== undefined) {
    if (
      typeof raw.maxSessions !== 'number' ||
      !Number.isInteger(raw.maxSessions) ||
      raw.maxSessions < 5 ||
      raw.maxSessions > 200
    ) {
      throw new Error('RegisseurConfig: "maxSessions" must be an integer in 5..200')
    }
    maxSessions = raw.maxSessions
  }

  let maxRepairsPerTurn = 1
  if (raw.maxRepairsPerTurn !== undefined) {
    if (
      typeof raw.maxRepairsPerTurn !== 'number' ||
      !Number.isInteger(raw.maxRepairsPerTurn) ||
      raw.maxRepairsPerTurn < 0 ||
      raw.maxRepairsPerTurn > 2
    ) {
      throw new Error('RegisseurConfig: "maxRepairsPerTurn" must be an integer in 0..2')
    }
    maxRepairsPerTurn = raw.maxRepairsPerTurn
  }

  let deskRitual = true
  if (raw.deskRitual !== undefined) {
    if (typeof raw.deskRitual !== 'boolean') {
      throw new Error('RegisseurConfig: "deskRitual" must be a boolean')
    }
    deskRitual = raw.deskRitual
  }

  return Object.freeze({
    enabled,
    defaultMode,
    maxSessions,
    maxRepairsPerTurn,
    deskRitual,
  })
}
