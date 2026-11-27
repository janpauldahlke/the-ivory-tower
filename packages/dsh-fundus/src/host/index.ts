/**
 * dsh-fundus — Cordis host face.
 */
import type { Context } from '@deepseek-ai/cordis'
import { resolveFundusConfig, openFundusVault, type FundusVault } from '../core/index.ts'
import { PLUGIN, VERSION, probeHealth } from '../core/index.ts'
import type {
  FundusServiceLike,
  FundusVisionAdapter,
  GalleyPacketLike,
  GalleyServiceLike,
  IvoryShellServiceLike,
  SourceProvenanceLike,
  StudioTailToolExecContext,
} from '../shared/types.ts'
import { attachFundusRoutes } from './httpDispatch.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth }

function renderJson(_args: unknown, value: unknown) {
  return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }]
}

function createFundusService(vault: FundusVault): FundusServiceLike {
  return {
    getVaultDir: () => vault.vaultDir,
    getStats: () => vault.getStats(),
    search: (input) => vault.search(input),
    read: (input) => vault.read(input),
    verifyQuote: (input: { text: string; provenance: SourceProvenanceLike }) =>
      vault.verifyQuote(input),
    listTailTools: () => vault.listTailTools(),
    executeTailTool: (name, args, exec?: StudioTailToolExecContext) =>
      vault.executeTailTool(name, args, exec),
    registerVisionAdapter: (adapter: FundusVisionAdapter) => vault.registerVisionAdapter(adapter),
  }
}

function registerPrimeTools(ctx: Context, vault: FundusVault): void {
  const tools = ctx.tools
  if (!tools?.register) return

  const disposeSearch = tools.register({
    name: 'fundus_search',
    description:
      'Search indexed documents, verbatim source passages, and tagged media in the local Fundus archive (FTS5/BM25, zero vision tokens).',
    parameters: {
      query: {
        type: 'string',
        required: true,
        description: 'Keywords or phrase; use "*" to list recent entries',
      },
      kind: {
        type: 'string',
        enum: ['all', 'passage', 'source', 'media'],
        description: 'Filter by entry kind (default all)',
      },
      tag: { type: 'string', description: 'Exact tag filter (case-insensitive)' },
      language: { type: 'string', description: 'ISO language code filter' },
      limit: { type: 'integer', description: 'Max hits 1..25 (default 8)' },
    },
    output: { schema: { type: 'object' }, render: renderJson },
    async execute(args: Record<string, unknown>) {
      return vault.search({
        query: String(args.query ?? ''),
        kind: (args.kind as 'all' | 'passage' | 'source' | 'media') || 'all',
        tag: typeof args.tag === 'string' ? args.tag : undefined,
        language: typeof args.language === 'string' ? args.language : undefined,
        limit: typeof args.limit === 'number' ? args.limit : undefined,
      })
    },
  })
  ctx.effect(() => disposeSearch, 'fundus: tool fundus_search')

  const disposeRead = tools.register({
    name: 'fundus_read',
    description:
      'Read a verbatim SourcePassage (pas-*) or source/media metadata (src-*) with ready-to-paste provenance.',
    parameters: {
      id: {
        type: 'string',
        required: true,
        description: 'Passage id pas-<12hex> or source/media id src-<12hex>',
      },
      includePassages: {
        type: 'boolean',
        description: 'When reading src-*, include up to 50 passages',
      },
    },
    output: { schema: { type: 'object' }, render: renderJson },
    async execute(args: Record<string, unknown>) {
      return vault.read({
        id: String(args.id ?? ''),
        includePassages: Boolean(args.includePassages),
      })
    },
  })
  ctx.effect(() => disposeRead, 'fundus: tool fundus_read')
}

function attachGalley(ctx: Context, vault: FundusVault): void {
  const run = (innerCtx: Context) => {
    const galley = (innerCtx.galley ??
      (typeof innerCtx.get === 'function' ? innerCtx.get('galley') : undefined)) as
      | GalleyServiceLike
      | undefined
    if (!galley?.registerPreflight) return
    const dispose = galley.registerPreflight('fundus-quotes', (packet: GalleyPacketLike, cwd: string) =>
      vault.checkQuotes(packet, cwd),
    )
    innerCtx.effect(() => dispose, 'fundus: galley quote preflight')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['galley'], run)
  } else if (ctx.galley) {
    run(ctx)
  }
}

function attachIvoryShell(ctx: Context, vault: FundusVault): () => void {
  let disposeShelf: (() => void) | undefined

  const refreshShelfBadge = () => {
    const shell = (ctx.ivoryShell ??
      (typeof ctx.get === 'function' ? ctx.get('ivoryShell') : undefined)) as
      | IvoryShellServiceLike
      | undefined
    if (!shell?.registerShelfItem) return
    disposeShelf?.()
    const stats = vault.getStats()
    const badge = stats.sources + stats.media
    disposeShelf = shell.registerShelfItem({
      id: 'fundus-sources',
      section: 'sources',
      label: { en: 'Sources & Media', de: 'Quellen & Medien' },
      rightTabKind: 'fundus',
      ...(badge > 0 ? { badge } : {}),
    })
  }

  const run = (innerCtx: Context) => {
    const shell = (innerCtx.ivoryShell ??
      (typeof innerCtx.get === 'function' ? innerCtx.get('ivoryShell') : undefined)) as
      | IvoryShellServiceLike
      | undefined
    if (!shell?.registerShelfItem) return
    const localRefresh = () => {
      disposeShelf?.()
      const stats = vault.getStats()
      const badge = stats.sources + stats.media
      disposeShelf = shell.registerShelfItem({
        id: 'fundus-sources',
        section: 'sources',
        label: { en: 'Sources & Media', de: 'Quellen & Medien' },
        rightTabKind: 'fundus',
        ...(badge > 0 ? { badge } : {}),
      })
    }
    localRefresh()
    innerCtx.effect(
      () => () => {
        disposeShelf?.()
        disposeShelf = undefined
      },
      'fundus: ivoryShell shelf',
    )
    // expose refresh via closure for HTTP mutate hook by assigning on ctx
    ;(innerCtx as { __fundusRefreshShelf?: () => void }).__fundusRefreshShelf = localRefresh
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['ivoryShell'], run)
  } else if (ctx.ivoryShell) {
    run(ctx)
  }

  return refreshShelfBadge
}

function attachHttp(ctx: Context, vault: FundusVault, onMutate: () => void): void {
  const run = (innerCtx: Context) => {
    const webServer = innerCtx.webServer as
      | {
          register: (route: {
            kind: 'exact'
            path: string
            handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void | Promise<void>
          }) => () => void
        }
      | undefined
    if (!webServer?.register) return
    const unregister = attachFundusRoutes(webServer.register.bind(webServer), vault, {
      onMutate: () => {
        const refresh =
          (innerCtx as { __fundusRefreshShelf?: () => void }).__fundusRefreshShelf || onMutate
        refresh()
      },
    })
    innerCtx.effect(() => unregister, 'fundus: /api/fundus/*')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], run)
  } else if (ctx.webServer) {
    run(ctx)
  }
}

export function apply(ctx: Context): void {
  try {
    const raw =
      (ctx.config && typeof ctx.config === 'object' && (ctx.config as { fundus?: unknown }).fundus) ||
      {}
    const config = resolveFundusConfig(
      (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>,
    )
    if (!config.enabled) return

    const vault = openFundusVault(config)
    const service = createFundusService(vault)

    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('fundus', service)
      if (typeof withdraw === 'function') ctx.effect(() => withdraw, 'fundus: service')
    } else {
      ;(ctx as { fundus?: FundusServiceLike }).fundus = service
    }

    // Unit-test / headless fallback: tools present directly on ctx
    if (ctx.tools?.register) {
      registerPrimeTools(ctx, vault)
    } else if (typeof ctx.inject === 'function') {
      ctx.inject(['tools'], (inner) => registerPrimeTools(inner, vault))
    }

    const refreshShelf = attachIvoryShell(ctx, vault)
    attachGalley(ctx, vault)
    attachHttp(ctx, vault, refreshShelf)

    ctx.effect(
      () => () => {
        try {
          vault.close()
        } catch {
          /* ignore */
        }
      },
      'fundus: vault close',
    )

    try {
      ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted vault=%s', PLUGIN, VERSION, vault.vaultDir)
    } catch {
      /* never throw from apply */
    }
  } catch (err) {
    try {
      ctx.logger?.(PLUGIN)?.error?.('fundus apply failed: %s', err instanceof Error ? err.message : err)
    } catch {
      /* ignore */
    }
  }
}
