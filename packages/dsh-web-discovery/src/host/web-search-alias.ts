/**
 * P_07 — thin `web_search` alias over discovery core (DSH built-in shape).
 *
 * Args:  { queries: string[] }  (1-4; we run queries[0] only in v0 — rest ignored with note)
 * Out:   { content?: string, sources: [{url,title?,snippet?}], truncated: boolean }
 *
 * Registered only when env `ALIAS_WEB_SEARCH=1` (or config aliasWebSearch via
 * that env) so it does not collide with the stock DSH plugin until opted in.
 */
import type { Context } from '@deepseek-ai/cordis'
import { enginesForConfig, llmConfigFrom, readDiscoveryConfig, resolveBrowser39Bin } from './config.ts'
import { createBrowser39Engine } from './engines/browser39.ts'
import { createSearxngEngine } from './engines/searxng.ts'
import { categorizeWithOptionalLlm } from './llm-categorizer.ts'
import { fitReceiptChars } from './categorizer.ts'
import { clampLimit, runDiscoverySearch } from './discovery-tool.ts'
import type { DiscoveryEngine, DiscoveryEngineKind } from './discovery-port.ts'

function renderJson(_args: unknown, value: unknown) {
  return [{ type: 'text' as const, text: JSON.stringify(value) }]
}

function buildEngines(cwd: string) {
  const config = readDiscoveryConfig(cwd)
  const presence = enginesForConfig(config)
  const engines: Partial<Record<DiscoveryEngineKind, DiscoveryEngine>> = {}
  if (presence.searxng) engines.searxng = createSearxngEngine({ endpoint: config.searxngEndpoint })
  if (presence.browser39) {
    const inv = resolveBrowser39Bin(config.browser39Bin)
    if (inv) engines.browser39 = createBrowser39Engine({ bin: inv.cmd, binPrefixArgs: inv.prefixArgs })
  }
  return { engines, config }
}

export function registerWebSearchAlias(ctx: Context): () => void {
  return ctx.tools.register({
    name: 'web_search',
    description:
      'Local web search (dsh-web-discovery alias). Pass queries (1-4 strings); ' +
      'v0 runs the first query via discovery engines (browser39 / SearXNG). ' +
      'Returns sources[{url,title?,snippet?}]. Untrusted external data.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['queries'],
      properties: {
        queries: {
          type: 'array',
          items: { type: 'string' },
          description: '1-4 search queries; v0 uses queries[0] only.',
        },
        cwd: { type: 'string', description: 'Project cwd (defaults to session cwd).' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: {
          content: { type: 'string' },
          sources: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: true,
              properties: {
                url: { type: 'string' },
                title: { type: 'string' },
                snippet: { type: 'string' },
              },
            },
          },
          truncated: { type: 'boolean' },
        },
      },
      render: renderJson,
    },
    execute: async (
      args: { queries?: string[]; cwd?: string },
      exec: { agent?: { session?: { header?: { cwd?: string } } } },
    ) => {
      const queries = (args.queries ?? []).map((q) => String(q).trim()).filter(Boolean)
      if (queries.length === 0) {
        return { sources: [], truncated: false, content: 'queries must contain at least one query' }
      }
      const cwd =
        (typeof args.cwd === 'string' && args.cwd.trim()) ||
        exec.agent?.session?.header?.cwd ||
        ''
      if (!cwd) {
        return { sources: [], truncated: false, content: 'cwd required' }
      }
      try {
        const { engines, config } = buildEngines(cwd)
        const result = await runDiscoverySearch({ engines }, queries[0], { limit: clampLimit(undefined) })
        if (!result.ok) {
          return { sources: [], truncated: false, content: result.error }
        }
        const categorized = await categorizeWithOptionalLlm(result.query, result.urls, llmConfigFrom(config))
        const fitted = fitReceiptChars(categorized.rows, config.receiptCharBudget)
        const sources = fitted.map((r) => ({
          url: r.url,
          ...(r.title ? { title: r.title } : {}),
          ...(r.snippet ? { snippet: r.snippet } : {}),
        }))
        const truncated = queries.length > 1 || categorized.rows.length > fitted.length
        const content =
          queries.length > 1
            ? `Used queries[0] only (${queries.length} supplied). Engine=${result.engine}; categorizer=${categorized.categorizer}.`
            : `Engine=${result.engine}; categorizer=${categorized.categorizer}.`
        return { content, sources, truncated }
      } catch (error) {
        return {
          sources: [],
          truncated: false,
          content: `search_failed: ${error instanceof Error ? error.message : String(error)}`,
        }
      }
    },
  })
}
