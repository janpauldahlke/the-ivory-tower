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

export function resolvePlatesConfig(rawConfig: unknown = {}): ResolvedPlatesConfig {
  const raw = (rawConfig ?? {}) as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (!KNOWN_KEYS.has(key)) {
      throw new Error(`PlatesConfig: unknown key "${key}"`)
    }
  }

  const enabled = raw.enabled === undefined ? true : Boolean(raw.enabled)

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
