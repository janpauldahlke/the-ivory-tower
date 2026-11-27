/**
 * Serper.dev engine (P_08): machine-friendly Google SERP via HTTP JSON.
 *
 * Query:  POST {endpoint}  body { q, num }  header X-API-KEY
 * Reply:  { organic: [{ title, link, snippet, position, date? }, …], … }
 *
 * Maps organic only (ignore KG / answerBox / PAA / related). No gl/hl —
 * locale is another plugin’s job. Injectable fetch for hermetic smoke;
 * never call the live API from tests (credit burn).
 *
 * Absence (no key) = engine not registered. Auth / 4xx / 5xx / timeout →
 * DiscoveryEngineError so the tool can fall through and surface the miss.
 */
import {
  DEFAULT_LIMIT,
  DiscoveryEngineError,
  type DiscoveryEngine,
  type DiscoveryHit,
  type SearchOptions,
} from '../discovery-port.ts'

export const DEFAULT_SERPER_ENDPOINT = 'https://google.serper.dev/search'

export interface SerperEngineOptions {
  /** Serper API key (never logged). */
  apiKey: string
  /** POST URL (default google.serper.dev/search). */
  endpoint?: string
  /** Injectable fetch (default: globalThis.fetch). */
  fetchImpl?: typeof fetch
  /** Per-query timeout in ms (default 10000). */
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 10_000

interface SerperOrganicRow {
  title?: unknown
  link?: unknown
  snippet?: unknown
}

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() !== '' ? v : undefined
}

/** Map one Serper organic row → DiscoveryHit (skips non-http(s) links). */
export function mapSerperOrganic(row: SerperOrganicRow): DiscoveryHit | null {
  const url = asString(row.link)
  if (!url) return null
  let isHttp = false
  try {
    const u = new URL(url)
    isHttp = u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return null
  }
  if (!isHttp) return null
  const hit: DiscoveryHit = { url }
  const title = asString(row.title)
  if (title) hit.title = title
  const snippet = asString(row.snippet)
  if (snippet) hit.snippet = snippet
  return hit
}

export function createSerperEngine(opts: SerperEngineOptions): DiscoveryEngine {
  const apiKey = opts.apiKey.trim()
  const endpoint = (opts.endpoint ?? DEFAULT_SERPER_ENDPOINT).replace(/\/+$/, '') || DEFAULT_SERPER_ENDPOINT
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const fetchImpl = opts.fetchImpl ?? fetch

  return {
    kind: 'serper',
    async search(query: string, searchOpts: SearchOptions = {}): Promise<DiscoveryHit[]> {
      if (!apiKey) {
        throw new DiscoveryEngineError('serper_auth', 'serper API key is not configured')
      }
      const limit = searchOpts.limit ?? DEFAULT_LIMIT
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({ q: query, num: limit }),
      }).catch((error: unknown) => {
        throw new DiscoveryEngineError(
          'serper_unreachable',
          `serper unreachable: ${error instanceof Error ? error.message : String(error)}`,
        )
      })
      if (res.status === 401 || res.status === 403) {
        throw new DiscoveryEngineError(
          'serper_auth',
          `serper auth failed (HTTP ${res.status})`,
        )
      }
      if (!res.ok) {
        throw new DiscoveryEngineError('serper_failed', `serper HTTP ${res.status}`)
      }
      let body: unknown
      try {
        body = await res.json()
      } catch (error) {
        throw new DiscoveryEngineError(
          'serper_failed',
          `serper replied non-JSON: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
      const organic = (body as { organic?: unknown })?.organic
      if (!Array.isArray(organic)) {
        throw new DiscoveryEngineError('serper_failed', 'serper reply has no organic[]')
      }
      const hits: DiscoveryHit[] = []
      for (const row of organic as SerperOrganicRow[]) {
        const hit = mapSerperOrganic(row)
        if (hit) hits.push(hit)
        if (hits.length >= limit) break
      }
      return hits
    },
  }
}
