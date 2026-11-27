export interface PlatesConfig {
  /** Enable plugin surfaces. Default: `true`. */
  readonly enabled?: boolean
  /** Auto-prune unmounted draft plates older than N hours (`1..720`). Default: `24`. */
  readonly unmountedTtlHours?: number
  /** Max unmounted draft plates kept per Course (`4..200`, LRU by `updatedAt`). Default: `24`. */
  readonly maxUnmountedDrafts?: number
}

export interface ResolvedPlatesConfig {
  readonly enabled: boolean
  readonly unmountedTtlHours: number
  readonly maxUnmountedDrafts: number
}

const KNOWN_KEYS = new Set(['enabled', 'unmountedTtlHours', 'maxUnmountedDrafts'])

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function resolvePlatesConfig(rawConfig: unknown = {}): ResolvedPlatesConfig {
  if (rawConfig === undefined || rawConfig === null) {
    return { enabled: true, unmountedTtlHours: 24, maxUnmountedDrafts: 24 }
  }
  if (!isPlainObject(rawConfig)) {
    throw new Error('PlatesConfig: expected a plain object')
  }
  const raw = rawConfig
  for (const key of Object.keys(raw)) {
    if (!KNOWN_KEYS.has(key)) {
      throw new Error(`PlatesConfig: unknown key "${key}"`)
    }
  }

  let enabled = true
  if (raw.enabled !== undefined) {
    if (typeof raw.enabled !== 'boolean') {
      throw new Error('PlatesConfig: enabled must be a boolean')
    }
    enabled = raw.enabled
  }

  let unmountedTtlHours = 24
  if (raw.unmountedTtlHours !== undefined) {
    const n = Number(raw.unmountedTtlHours)
    if (!Number.isFinite(n) || n < 1 || n > 720) {
      throw new Error('PlatesConfig: unmountedTtlHours must be 1..720')
    }
    unmountedTtlHours = Math.floor(n)
  }

  let maxUnmountedDrafts = 24
  if (raw.maxUnmountedDrafts !== undefined) {
    const n = Number(raw.maxUnmountedDrafts)
    if (!Number.isFinite(n) || n < 4 || n > 200) {
      throw new Error('PlatesConfig: maxUnmountedDrafts must be 4..200')
    }
    maxUnmountedDrafts = Math.floor(n)
  }

  return { enabled, unmountedTtlHours, maxUnmountedDrafts }
}
