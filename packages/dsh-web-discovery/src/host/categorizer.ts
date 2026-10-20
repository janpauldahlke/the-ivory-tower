/**
 * Categorizer (P_03 / DECISIONS §4): heuristic labels + flags + sort.
 * LLM impl is P_04 (opt-in). Every row always gets a label.
 */
import { DEFAULT_RECEIPT_CHAR_BUDGET } from './config.ts'
import type { DiscoveryHit } from './discovery-port.ts'

export type DiscoveryLabel = 'primary' | 'reference' | 'forum' | 'commercial' | 'junk'
export type DiscoveryFlag = 'dup_host' | 'login_cue' | 'token_miss' | 'denylisted' | 'docs_cue'

export interface CategorizedRow {
  i: number
  url: string
  host: string
  title?: string
  snippet?: string
  flags: DiscoveryFlag[]
  label: DiscoveryLabel
}

export interface CategorizeResult {
  rows: CategorizedRow[]
  dropped: number
  categorizer: 'heuristic' | 'llm-local' | 'llm-remote' | 'heuristic (llm unavailable)'
}

export interface CategorizerOptions {
  /** Host substrings — match → drop (counted in dropped). */
  denylist?: string[]
  /** Host substrings — boost toward front. */
  priors?: string[]
}

export interface Categorizer {
  categorize(query: string, hits: DiscoveryHit[], opts?: CategorizerOptions): CategorizeResult
}

const LOGIN_RE = /login|signin|sign-in|auth|sso|paywall|subscribe|cookie/i
const DOCS_HOST_RE = /^(docs|developer|dev|api|learn)\.|\.github\.io$/i
const DOCS_PATH_RE = /\/docs?\/|\/reference\/|\/api\//i
const FORUM_RE = /stackoverflow\.com|stackexchange\.com|reddit\.com|discourse\.|forum\./i
const COMMERCIAL_RE = /\/pricing|\/cart|\/shop|amazon\.|ebay\./i
const JUNK_RE = /pinterest\.|facebook\.com\/|twitter\.com\/|x\.com\//i

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

function queryTokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((t) => t.length >= 3)
}

function labelFor(host: string, url: string, flags: DiscoveryFlag[]): DiscoveryLabel {
  if (flags.includes('denylisted')) return 'junk'
  if (JUNK_RE.test(host) || JUNK_RE.test(url)) return 'junk'
  if (FORUM_RE.test(host)) return 'forum'
  if (COMMERCIAL_RE.test(url) || COMMERCIAL_RE.test(host)) return 'commercial'
  if (flags.includes('docs_cue') || host.endsWith('.org') || host === 'github.com') return 'primary'
  if (host.endsWith('.edu') || host.endsWith('.gov')) return 'reference'
  return 'reference'
}

const LABEL_RANK: Record<DiscoveryLabel, number> = {
  primary: 0,
  reference: 1,
  forum: 2,
  commercial: 3,
  junk: 4,
}

export function createHeuristicCategorizer(): Categorizer {
  return {
    categorize(query, hits, opts = {}) {
      const denylist = (opts.denylist ?? []).map((s) => s.toLowerCase())
      const priors = (opts.priors ?? []).map((s) => s.toLowerCase())
      const tokens = queryTokens(query)
      const seenHosts = new Set<string>()
      let dropped = 0
      const kept: CategorizedRow[] = []

      for (const hit of hits) {
        const host = hostOf(hit.url)
        const flags: DiscoveryFlag[] = []
        if (denylist.some((d) => host.includes(d) || hit.url.toLowerCase().includes(d))) {
          dropped++
          continue
        }
        if (seenHosts.has(host)) flags.push('dup_host')
        else seenHosts.add(host)
        if (LOGIN_RE.test(hit.url) || LOGIN_RE.test(hit.title ?? '')) flags.push('login_cue')
        if (DOCS_HOST_RE.test(host) || DOCS_PATH_RE.test(hit.url)) flags.push('docs_cue')
        const blob = `${hit.title ?? ''} ${hit.snippet ?? ''}`.toLowerCase()
        if (tokens.length > 0 && tokens.every((t) => !blob.includes(t) && !hit.url.toLowerCase().includes(t))) {
          flags.push('token_miss')
        }
        const label = labelFor(host, hit.url, flags)
        kept.push({
          i: 0,
          url: hit.url,
          host,
          ...(hit.title ? { title: hit.title } : {}),
          ...(hit.snippet ? { snippet: hit.snippet } : {}),
          flags,
          label,
        })
      }

      kept.sort((a, b) => {
        const fa = a.flags.length
        const fb = b.flags.length
        const pa = priors.some((p) => a.host.includes(p)) ? 0 : 1
        const pb = priors.some((p) => b.host.includes(p)) ? 0 : 1
        if (pa !== pb) return pa - pb
        if (LABEL_RANK[a.label] !== LABEL_RANK[b.label]) return LABEL_RANK[a.label] - LABEL_RANK[b.label]
        if (fa !== fb) return fa - fb
        return 0
      })

      return {
        rows: kept.map((r, i) => ({ ...r, i: i + 1 })),
        dropped,
        categorizer: 'heuristic',
      }
    },
  }
}

/** Default receipt char budget (~1.5k tokens). Prefer config `receiptCharBudget`. */
export const RECEIPT_CHAR_BUDGET = DEFAULT_RECEIPT_CHAR_BUDGET

export function fitReceiptChars<T extends { title?: string; snippet?: string }>(
  rows: T[],
  budget = RECEIPT_CHAR_BUDGET,
): T[] {
  const out: T[] = []
  let used = 0
  for (const row of rows) {
    const title = row.title?.slice(0, 120)
    const snippet = row.snippet?.slice(0, 180)
    const cost =
      ((row as { url?: string }).url?.length ?? 0) + (title?.length ?? 0) + (snippet?.length ?? 0) + 32
    if (used + cost > budget && out.length > 0) break
    out.push({
      ...row,
      ...(title !== undefined ? { title } : {}),
      ...(snippet !== undefined ? { snippet } : {}),
    })
    used += cost
  }
  return out
}
