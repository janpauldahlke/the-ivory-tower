/** Companion identity (M7). The package is `dsh-web-discovery`; the
 *  plugin id / Loader row id mirrors the package name (sibling convention). */
export const PLUGIN = 'dsh-web-discovery'
export const VERSION = '1.0.0'

/**
 * Contract v1 receipt (P_03 / DECISIONS §11). Public API for P_07 alias.
 *
 * B3 (DSH built-in, 2026-10-20): tool `web_search`, args `{ queries: string[] }`
 * (1–4), output `{ content?, sources:[{url,title?,snippet?,publishedAt?}],
 * truncated }`. v1 is a **superset** for one query: map `queries[0]` → search,
 * `urls[]` → `sources[]` (drop `i`/`flags`/`label` or keep as extras).
 */
export type DiscoveryLabel = 'primary' | 'reference' | 'forum' | 'commercial' | 'junk'
export type DiscoveryFlag = 'dup_host' | 'login_cue' | 'token_miss' | 'denylisted' | 'docs_cue'

export interface DiscoveryReceiptUrlV1 {
  i: number
  url: string
  host: string
  title?: string
  snippet?: string
  flags: DiscoveryFlag[]
  label: DiscoveryLabel
}

export interface DiscoveryReceiptV1Ok {
  v: 1
  ok: true
  query: string
  engine: string
  count: number
  dropped: number
  categorizer: 'heuristic' | 'llm-local' | 'llm-remote' | 'heuristic (llm unavailable)'
  urls: DiscoveryReceiptUrlV1[]
  /** Present when hits were written to a mission discovery.json. */
  recorded?: string
  /** Prior engine failures when auto fell through (P_08 — additive). */
  notes?: string[]
}

export interface DiscoveryReceiptV1Err {
  v: 1
  ok: false
  error: string
}

export type DiscoveryReceiptV1 = DiscoveryReceiptV1Ok | DiscoveryReceiptV1Err
