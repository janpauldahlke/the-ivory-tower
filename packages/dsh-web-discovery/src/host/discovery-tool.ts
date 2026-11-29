/**
 * Discovery tool logic (pure): engine selection + the no_engine contract
 * (D-M7.3) + wall-clock budget (P_02 / DECISIONS §2) + Serper fall-through
 * notes (P_08).
 *
 * Selection:
 * - explicit `engine` pin → that engine only; absent or unreachable →
 *   `no_engine` (naming the engine + why).
 * - no pin → auto: try `serper` then `browser39` then `searxng`
 *   (DISCOVERY_ENGINES order); the first engine that answers wins. Prior
 *   engine failures are attached as `notes` on the success receipt (do not
 *   silently swap). ALL of them absent/unreachable → `no_engine` with the
 *   combined reasons.
 *
 * Budget: `MAX_DISCOVERY_MS` total across engines; browser39 gets at most
 * `MAX_BROWSER39_MS` of that. Exhaustion → `budget_exhausted: …`.
 *
 * `no_engine` is a SUPPORTED STATE (missing discovery is fine — the core
 * degrades to fixtures/human-supplied URLs), so it renders as a clean
 * `{ ok: false, error: 'no_engine: …' }`, never a crash. A pinned or
 * auto-selected engine that EXISTS but fails a query (browser39 non-zero
 * exit) surfaces as `search_failed: …` — that is a query failure, not an
 * absent engine. Serper auth/HTTP failures fall through like availability
 * misses (credits / API toll), not search_failed.
 */
import {
  enginesForConfig,
  readDiscoveryConfig,
  resolveBrowser39Bin,
  resolveSerperApiKey,
  type DiscoveryConfig,
} from './config.ts'
import { createBrowser39Engine } from './engines/browser39.ts'
import { createSearxngEngine } from './engines/searxng.ts'
import { createSerperEngine } from './engines/serper.ts'
import {
  DEFAULT_LIMIT,
  DISCOVERY_ENGINES,
  DiscoveryEngineError,
  MAX_BROWSER39_MS,
  MAX_DISCOVERY_MS,
  MAX_LIMIT,
  type DiscoveryEngine,
  type DiscoveryEngineKind,
  type DiscoveryHit,
  type DiscoveryPort,
  type SearchOptions,
} from './discovery-port.ts'

export interface DiscoveryToolDeps {
  /** Engines present by config (endpoint configured / binary expected). */
  engines: Partial<Record<DiscoveryEngineKind, DiscoveryEngine>>
  /** Override wall clocks in tests. */
  maxDiscoveryMs?: number
  maxBrowser39Ms?: number
  /** Injectable clock for hermetic budget tests. */
  nowMs?: () => number
}

export type DiscoveryToolResult =
  | {
      ok: true
      query: string
      engine: DiscoveryEngineKind
      count: number
      urls: DiscoveryHit[]
      /** Prior engine failures when auto fell through (P_08 — additive). */
      notes?: string[]
    }
  | { ok: false; error: string }

/** Normalize a caller-supplied `limit`: default `DEFAULT_LIMIT`, rounded,
 *  clamped to 1..`MAX_LIMIT`, non-finite → default. The tool layer and the
 *  core share this so the schema text and the behaviour can't drift. */
export function clampLimit(limit: unknown): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) return DEFAULT_LIMIT
  return Math.min(MAX_LIMIT, Math.max(1, Math.round(limit)))
}

const FALL_THROUGH_CODES = new Set([
  'serper_unreachable',
  'serper_auth',
  'serper_failed',
  'searxng_unreachable',
  'browser39_missing',
  'browser39_blocked',
  'budget_exhausted',
])

function engineReason(kind: DiscoveryEngineKind, error: DiscoveryEngineError): string {
  switch (error.code) {
    case 'serper_unreachable':
    case 'serper_auth':
    case 'serper_failed':
      return `serper: ${error.message}`
    case 'searxng_unreachable':
      return 'searxng not running at the configured endpoint'
    case 'browser39_missing':
      return 'browser39 search binary not found'
    case 'browser39_blocked':
      return 'browser39 blocked by the search engine (bot challenge / rate limit)'
    case 'budget_exhausted':
      return 'discovery wall-clock budget exhausted'
    default:
      return `${kind} engine error (${error.code})`
  }
}

function absentReason(kind: DiscoveryEngineKind): string {
  switch (kind) {
    case 'serper':
      return 'serper key not set'
    case 'searxng':
      return 'searxng endpoint not configured'
    case 'browser39':
      return 'browser39 search not configured'
  }
}

export async function runDiscoverySearch(
  deps: DiscoveryToolDeps,
  rawQuery: string,
  opts: SearchOptions = {},
): Promise<DiscoveryToolResult> {
  const query = rawQuery.trim()
  if (!query) {
    return { ok: false, error: 'query_required: pass a non-empty search query' }
  }
  const limit = clampLimit(opts.limit)
  const now = deps.nowMs ?? (() => Date.now())
  const started = now()
  const maxTotal = deps.maxDiscoveryMs ?? MAX_DISCOVERY_MS
  const maxB39 = deps.maxBrowser39Ms ?? MAX_BROWSER39_MS

  const candidates: DiscoveryEngineKind[] = opts.engine
    ? [opts.engine]
    : DISCOVERY_ENGINES.filter((k) => deps.engines[k] !== undefined)

  if (candidates.length === 0) {
    return {
      ok: false,
      error:
        'no_engine: no discovery engines configured ' +
        '(serper key not set; searxng endpoint not configured; browser39 search not configured) ' +
        '— missing discovery is a supported state; supply URLs directly (fixtures or manual)',
    }
  }

  const failures: string[] = []
  for (const kind of candidates) {
    const elapsed = now() - started
    if (elapsed >= maxTotal) {
      return {
        ok: false,
        error: `budget_exhausted: discovery exceeded ${maxTotal}ms across engines (${failures.join('; ') || 'no engine answered in time'})`,
      }
    }
    const engine = deps.engines[kind]
    if (!engine) {
      failures.push(absentReason(kind))
      continue
    }
    // Soft cap: browser39 may not start if it would blow its own slice.
    if (kind === 'browser39' && elapsed >= maxB39) {
      failures.push(`browser39 skipped (already ${elapsed}ms ≥ ${maxB39}ms soft cap)`)
      continue
    }
    try {
      const urls = await engine.search(query, { limit })
      const result: Extract<DiscoveryToolResult, { ok: true }> = {
        ok: true,
        query,
        engine: engine.kind,
        count: urls.length,
        urls,
      }
      if (failures.length > 0) result.notes = [...failures]
      return result
    } catch (error) {
      if (error instanceof DiscoveryEngineError && FALL_THROUGH_CODES.has(error.code)) {
        failures.push(engineReason(engine.kind, error))
        continue
      }
      if (error instanceof DiscoveryEngineError && error.code === 'browser39_failed') {
        return { ok: false, error: `search_failed: ${error.message}` }
      }
      return {
        ok: false,
        error: `search_failed: ${error instanceof Error ? error.message : String(error)}`,
      }
    }
  }

  const reason =
    candidates.length === 1 && opts.engine
      ? `${opts.engine}: ${failures[0] ?? 'unavailable'}`
      : failures.join('; ')
  return { ok: false, error: `no_engine: ${reason} — missing discovery is a supported state; supply URLs directly (fixtures or manual)` }
}

export interface BuildEnginesOptions {
  /** Injectable fetch for Serper / SearXNG (hermetic tests). */
  fetchImpl?: typeof fetch
  env?: NodeJS.ProcessEnv
}

/** Wire engines from a resolved DiscoveryConfig (shared by tool / alias / port). */
export function enginesFromConfig(
  config: DiscoveryConfig,
  opts: BuildEnginesOptions = {},
): Partial<Record<DiscoveryEngineKind, DiscoveryEngine>> {
  const env = opts.env ?? process.env
  const presence = enginesForConfig(config, env)
  const engines: Partial<Record<DiscoveryEngineKind, DiscoveryEngine>> = {}
  if (presence.serper) {
    const apiKey = resolveSerperApiKey(config, env)
    engines.serper = createSerperEngine({
      apiKey,
      endpoint: config.serperEndpoint,
      ...(opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}),
    })
  }
  if (presence.searxng) {
    engines.searxng = createSearxngEngine({
      endpoint: config.searxngEndpoint,
      ...(opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}),
    })
  }
  if (presence.browser39) {
    const inv = resolveBrowser39Bin(config.browser39Bin)
    if (inv) engines.browser39 = createBrowser39Engine({ bin: inv.cmd, binPrefixArgs: inv.prefixArgs })
  }
  return engines
}

/**
 * Build a DiscoveryPort for a project cwd (hermetic tests / non-Cordis).
 * Under Cordis the live contract is the sibling plugin + discovery.json bridge,
 * not missions importing this factory.
 */
export function createDiscoveryPort(cwd: string): DiscoveryPort {
  const config = readDiscoveryConfig(cwd)
  const engines = enginesFromConfig(config)
  return {
    async search(query: string, opts?: SearchOptions): Promise<DiscoveryHit[]> {
      const result = await runDiscoverySearch({ engines }, query, opts)
      if (!result.ok) {
        const code =
          result.error.startsWith('no_engine:')
            ? 'no_engine'
            : result.error.startsWith('budget_exhausted:')
              ? 'budget_exhausted'
              : 'browser39_failed'
        throw new DiscoveryEngineError(code, result.error)
      }
      return result.urls
    },
  }
}
