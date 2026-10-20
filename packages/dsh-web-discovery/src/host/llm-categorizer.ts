/**
 * P_04 — optional OpenAI-compatible LLM categorizer (on top of heuristic).
 * Empty endpoint = off. Any failure → heuristic labels stand, mode
 * `heuristic (llm unavailable)`. Never fails the search.
 */
import type { CategorizeResult, CategorizedRow, DiscoveryLabel } from './categorizer.ts'
import { createHeuristicCategorizer } from './categorizer.ts'
import type { DiscoveryHit } from './discovery-port.ts'

export type CategorizerMode =
  | 'heuristic'
  | 'llm-local'
  | 'llm-remote'
  | 'heuristic (llm unavailable)'

export interface LlmCategorizerConfig {
  /** OpenAI-compatible base, e.g. http://127.0.0.1:8090/v1 — empty = off. */
  endpoint: string
  model: string
  /** Env var name holding the API key (not the key itself). */
  apiKeyEnv: string
  timeoutMs: number
}

const LABELS = new Set<DiscoveryLabel>(['primary', 'reference', 'forum', 'commercial', 'junk'])

function isLocalEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint)
    return u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === '::1'
  } catch {
    return false
  }
}

export function modeForEndpoint(endpoint: string): 'llm-local' | 'llm-remote' {
  return isLocalEndpoint(endpoint) ? 'llm-local' : 'llm-remote'
}

interface LlmRow {
  i?: unknown
  label?: unknown
  keep?: unknown
}

export async function categorizeWithOptionalLlm(
  query: string,
  hits: DiscoveryHit[],
  llm: LlmCategorizerConfig | null,
  fetchImpl: typeof fetch = fetch,
): Promise<CategorizeResult & { categorizer: CategorizerMode }> {
  const base = createHeuristicCategorizer().categorize(query, hits)
  if (!llm || !llm.endpoint.trim()) {
    return { ...base, categorizer: 'heuristic' }
  }

  const apiKey = llm.apiKeyEnv ? (process.env[llm.apiKeyEnv] ?? '') : ''
  const url = llm.endpoint.replace(/\/$/, '') + '/chat/completions'
  const payload = {
    model: llm.model,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'Classify search hits. Reply JSON only: {"rows":[{"i":number,"label":"primary"|"reference"|"forum"|"commercial"|"junk"}]}. ' +
          'Use 1-based i matching input. Never invent URLs. Never fetch.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          query,
          rows: base.rows.slice(0, 8).map((r) => ({
            i: r.i,
            url: r.url,
            host: r.host,
            title: r.title ?? '',
            snippet: r.snippet ?? '',
          })),
        }),
      },
    ],
  }

  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), Math.max(500, llm.timeoutMs))
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (apiKey) headers.authorization = `Bearer ${apiKey}`
    const res = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
    clearTimeout(timer)
    if (!res.ok) {
      return { ...base, categorizer: 'heuristic (llm unavailable)' }
    }
    const body = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const text = body.choices?.[0]?.message?.content ?? ''
    const parsed = JSON.parse(text) as { rows?: LlmRow[] }
    if (!Array.isArray(parsed.rows)) {
      return { ...base, categorizer: 'heuristic (llm unavailable)' }
    }
    const byI = new Map<number, DiscoveryLabel>()
    for (const row of parsed.rows) {
      const i = typeof row.i === 'number' ? row.i : Number(row.i)
      const label = typeof row.label === 'string' ? row.label : ''
      if (Number.isFinite(i) && LABELS.has(label as DiscoveryLabel)) {
        byI.set(i, label as DiscoveryLabel)
      }
    }
    if (byI.size === 0) {
      return { ...base, categorizer: 'heuristic (llm unavailable)' }
    }
    const rows: CategorizedRow[] = base.rows.map((r) => ({
      ...r,
      label: byI.get(r.i) ?? r.label,
    }))
    return {
      rows,
      dropped: base.dropped,
      categorizer: modeForEndpoint(llm.endpoint),
    }
  } catch {
    return { ...base, categorizer: 'heuristic (llm unavailable)' }
  }
}
