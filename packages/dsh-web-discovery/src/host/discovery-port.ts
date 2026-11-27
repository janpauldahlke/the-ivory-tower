/**
 * DiscoveryPort (D-M7.1): the named port the companion hides engines behind.
 * The mission core never calls an engine — it only sees URLs in / URLs out
 * (plan/M_7_discovery.md "Companion shape").
 *
 * Engines are OPTIONAL (D-M7.2): no Serper key, no SearXNG, no `browser39
 * search` binary → the port reports `no_engine` (D-M7.3), a supported state.
 * The core degrades to fixtures / human-supplied URLs.
 */

/** One discovered URL (D-M7.1 shape: `{url, title?, snippet?}`). */
export interface DiscoveryHit {
  url: string
  title?: string
  snippet?: string
}

export type DiscoveryEngineKind = 'serper' | 'searxng' | 'browser39'

/** Auto order (DECISIONS §6 / P_08): serper → browser39 → searxng. */
export const DISCOVERY_ENGINES: readonly DiscoveryEngineKind[] = ['serper', 'browser39', 'searxng']

/** Wall-clock budget per discovery_search across all engines (DECISIONS §2). */
export const MAX_DISCOVERY_MS = 45_000
/** Soft cap for the browser39 attempt inside the total budget. */
export const MAX_BROWSER39_MS = 25_000

/** Default results per search (DECISIONS §2: 5 — the main model judges a small
 *  table nearly for free, and every extra row is token tax in the receipt).
 *  Single source of truth: the tool layer, both engines and the tool schema
 *  description all read this. Raise per call via `limit` (clamped 1..50). */
export const DEFAULT_LIMIT = 5
/** Hard ceiling for a caller-supplied `limit`. */
export const MAX_LIMIT = 50

export interface SearchOptions {
  /** Max results to return (default DEFAULT_LIMIT). */
  limit?: number
  /** Pin one engine; absent = auto (serper → browser39 → searxng). */
  engine?: DiscoveryEngineKind
}

/** A concrete local engine. `search` resolves to 0..n hits (empty = no
 *  results, NOT no_engine — the engine was reachable and said "nothing"). */
export interface DiscoveryEngine {
  readonly kind: DiscoveryEngineKind
  search(query: string, opts?: SearchOptions): Promise<DiscoveryHit[]>
}

/** The port shape as consumed by (future) mission-core integrations. */
export interface DiscoveryPort {
  search(query: string, opts?: SearchOptions): Promise<DiscoveryHit[]>
}

export type DiscoveryErrorCode =
  /** No engine available (Serper key absent, SearXNG unreachable, browser39 missing). Supported state. */
  | 'no_engine'
  /** Serper network / timeout (maps to no_engine / fall-through at the tool layer). */
  | 'serper_unreachable'
  /** Serper 401/403 (maps to no_engine / fall-through; surface in notes). */
  | 'serper_auth'
  /** Serper 4xx/5xx / malformed reply (fall-through + notes; pinned → no_engine). */
  | 'serper_failed'
  /** SearXNG endpoint configured but nothing answers (maps to no_engine at the tool layer). */
  | 'searxng_unreachable'
  /** browser39 binary not found (maps to no_engine at the tool layer). */
  | 'browser39_missing'
  /** browser39 binary exists but the search failed (network, engine error) — NOT no_engine. */
  | 'browser39_failed'
  /** The search engine blocked the request (e.g. DDG bot challenge — the CLI
   *  reports HTTP 202 with no results). Engine-availability failure → maps to
   *  no_engine at the tool layer (fall through / next engine), not search_failed. */
  | 'browser39_blocked'
  /** Wall-clock budget exhausted across engines (P_02 / DECISIONS §2). */
  | 'budget_exhausted'

/** Engine-level failure with a stable code (never thrown into the tool layer
 *  unrendered — the tool maps it to the `{ ok: false, error }` contract). */
export class DiscoveryEngineError extends Error {
  constructor(
    readonly code: DiscoveryErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'DiscoveryEngineError'
  }
}
