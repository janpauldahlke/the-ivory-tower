/**
 * dsh-fundus — Cordis host face.
 */
import type { Context } from '@deepseek-ai/cordis'
import { safeGet, withOptionalService } from 'the-ivory-tower/host-kit'
import { resolveFundusConfig, openFundusVault, type FundusVault } from '../core/index.ts'
import { PLUGIN, VERSION, probeHealth } from '../core/index.ts'
import type {
  FundusAttachmentAdmissionInput,
  FundusServiceLike,
  FundusVisionAdapter,
  GalleyPacketLike,
  GalleyServiceLike,
  GalleyStagedMediaReceiptLike,
  IvoryShellServiceLike,
  SourceProvenanceLike,
  StudioTailToolExecContext,
} from '../shared/types.ts'
import { attachFundusRoutes } from './httpDispatch.ts'
import {
  createFundusVisionController,
  type AttachmentsServiceLike,
  type LlmServiceLike,
} from './vision.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth }

type ToolsServiceLike = {
  register(tool: Record<string, unknown>): () => void
}

type WebServerServiceLike = {
  register(route: {
    kind: 'exact'
    path: string
    handler: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse,
    ) => void | Promise<void>
  }): () => void
}

function renderJson(_args: unknown, value: unknown) {
  return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }]
}

function createFundusService(vault: FundusVault, onMutate: () => void): FundusServiceLike {
  return {
    getVaultDir: () => vault.vaultDir,
    getStats: () => vault.getStats(),
    search: (input) => vault.search(input),
    read: (input) => vault.read(input),
    verifyQuote: (input: { text: string; provenance: SourceProvenanceLike }) =>
      vault.verifyQuote(input),
    admitAttachment: (input: FundusAttachmentAdmissionInput) => {
      const res = vault.admitAttachment(input)
      if (res.ok && !res.deduplicated) onMutate()
      return res
    },
    listTailTools: () => vault.listTailTools(),
    executeTailTool: async (toolName, args, exec?: StudioTailToolExecContext) => {
      const res = await vault.executeTailTool(toolName, args, exec)
      if (res.ok) onMutate()
      return res
    },
    registerVisionAdapter: (adapter: FundusVisionAdapter) => vault.registerVisionAdapter(adapter),
  }
}

function registerPrimeTools(innerCtx: Context, tools: ToolsServiceLike, vault: FundusVault): void {
  if (!tools.register) return

  const disposeSearch = tools.register({
    name: 'fundus_search',
    description:
      'Search indexed documents, verbatim source passages, and tagged media in the local Fundus archive (FTS5/BM25, zero vision tokens).',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Keywords or phrase; use "*" to list recent entries' },
        kind: {
          type: 'string',
          enum: ['all', 'passage', 'source', 'media'],
          description: 'Filter by entry kind (default all)',
        },
        tag: { type: 'string', description: 'Exact tag filter (case-insensitive)' },
        language: { type: 'string', description: 'ISO language code filter' },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 25,
          description: 'Max hits 1..25 (default 8)',
        },
      },
      required: ['query'],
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
  innerCtx.effect(() => disposeSearch, 'fundus: tool fundus_search')

  const disposeRead = tools.register({
    name: 'fundus_read',
    description:
      'Read a verbatim SourcePassage (pas-*) or source/media metadata (src-*) with ready-to-paste provenance.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: {
          type: 'string',
          description: 'Passage id pas-<12hex> or source/media id src-<12hex>',
        },
        includePassages: {
          type: 'boolean',
          description: 'When reading src-*, include up to 50 passages',
        },
      },
      required: ['id'],
    },
    output: { schema: { type: 'object' }, render: renderJson },
    async execute(args: Record<string, unknown>) {
      return vault.read({
        id: String(args.id ?? ''),
        includePassages: Boolean(args.includePassages),
      })
    },
  })
  innerCtx.effect(() => disposeRead, 'fundus: tool fundus_read')
}

function attachGalley(ctx: Context, vault: FundusVault): void {
  withOptionalService<GalleyServiceLike>(ctx, 'galley', (innerCtx, galley) => {
    vault.setGalleyAdapter(galley)
    const disposePreflight = galley.registerPreflight
      ? galley.registerPreflight(
          'fundus-quotes',
          (packet: GalleyPacketLike, cwd: string) => {
            let annotations:
              | ReturnType<NonNullable<ReturnType<GalleyServiceLike['getStore']>['listAnnotations']>>
              | undefined
            try {
              annotations = galley.getStore?.(cwd)?.listAnnotations?.(packet.id)
            } catch {
              annotations = undefined
            }
            return vault.checkQuotes(packet, cwd, annotations)
          },
        )
      : undefined
    const disposeResolver =
      typeof galley.registerAssetResolver === 'function'
        ? galley.registerAssetResolver('src-', async (assetOrRefId, rCtx) => {
            const staged = await vault.stageMediaToGalley(
              {
                sourceId: assetOrRefId,
                packetId: rCtx.packetId,
                insertBlock: false,
              },
              { cwd: rCtx.cwd, sessionId: rCtx.sessionId },
            )
            if (!staged.ok) return null
            return staged as unknown as GalleyStagedMediaReceiptLike
          })
        : undefined
    const disposePassageResolver =
      typeof galley.registerPassageResolver === 'function'
        ? galley.registerPassageResolver('pas-', (passageId) =>
            vault.resolvePassageForGalley(passageId),
          )
        : undefined
    innerCtx.effect(
      () => () => {
        disposePassageResolver?.()
        disposeResolver?.()
        disposePreflight?.()
        vault.setGalleyAdapter(null)
      },
      'fundus: galley quote preflight, passage hydration & stageMedia',
    )
  })
}

function attachIvoryShell(ctx: Context, vault: FundusVault): () => void {
  let activeShell: IvoryShellServiceLike | undefined
  let disposeShelf: (() => void) | undefined

  const refreshShelfBadge = () => {
    if (!activeShell?.registerShelfItem) return
    disposeShelf?.()
    const stats = vault.getStats()
    const badge = stats.sources
    disposeShelf = activeShell.registerShelfItem({
      id: 'fundus-sources',
      section: 'sources',
      label: { en: 'Sources & Media', de: 'Quellen & Medien' },
      rightTabKind: 'fundus',
      ...(badge > 0 ? { badge } : {}),
    })
  }

  withOptionalService<IvoryShellServiceLike>(ctx, 'ivoryShell', (innerCtx, shell) => {
    if (!shell.registerShelfItem) return
    activeShell = shell
    refreshShelfBadge()
    innerCtx.effect(
      () => () => {
        disposeShelf?.()
        disposeShelf = undefined
        activeShell = undefined
      },
      'fundus: ivoryShell shelf',
    )
  })

  return refreshShelfBadge
}

function attachHttp(ctx: Context, vault: FundusVault, onMutate: () => void): void {
  let llmSvc: LlmServiceLike | undefined = safeGet<LlmServiceLike>(ctx, 'llm')
  let attachmentsSvc: AttachmentsServiceLike | undefined = safeGet<AttachmentsServiceLike>(
    ctx,
    'attachments',
  )
  withOptionalService<LlmServiceLike>(ctx, 'llm', (_inner, svc) => {
    llmSvc = svc
  })
  withOptionalService<AttachmentsServiceLike>(ctx, 'attachments', (_inner, svc) => {
    attachmentsSvc = svc
  })

  const vision = createFundusVisionController(vault, () => ({
    llm: llmSvc ?? safeGet<LlmServiceLike>(ctx, 'llm'),
    attachments: attachmentsSvc ?? safeGet<AttachmentsServiceLike>(ctx, 'attachments'),
    onMutate,
  }))

  withOptionalService<WebServerServiceLike>(ctx, 'webServer', (innerCtx, webServer) => {
    if (!webServer.register) return
    const unregister = attachFundusRoutes(webServer.register.bind(webServer), vault, {
      onMutate,
      vision,
    })
    innerCtx.effect(() => unregister, 'fundus: /api/fundus/*')
  })
}

function getLogger(ctx: Context) {
  try {
    if (typeof ctx.logger === 'function') return ctx.logger(PLUGIN)
    if (ctx.logger && typeof ctx.logger === 'object') return ctx.logger as ReturnType<NonNullable<Context['logger']>>
  } catch {
    /* ignore */
  }
  return undefined
}

export function apply(ctx: Context, rawConfig?: Record<string, unknown>): void {
  try {
    let raw: unknown = rawConfig
    if (raw === undefined) {
      try {
        const cfg = (ctx as { config?: { fundus?: unknown } }).config
        raw = cfg && typeof cfg === 'object' ? cfg.fundus : undefined
      } catch {
        /* Cordis 5 throws on ctx.config without inject */
        raw = undefined
      }
    }
    const config = resolveFundusConfig(
      (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>,
    )
    if (!config.enabled) return

    const vault = openFundusVault(config)
    const refreshShelf = attachIvoryShell(ctx, vault)
    const service = createFundusService(vault, refreshShelf)

    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('fundus', service)
      if (typeof withdraw === 'function') ctx.effect(() => withdraw, 'fundus: service')
    } else {
      ;(ctx as { fundus?: FundusServiceLike }).fundus = service
    }

    withOptionalService<ToolsServiceLike>(ctx, 'tools', (inner, tools) => {
      registerPrimeTools(inner, tools, vault)
    })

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

    getLogger(ctx)?.debug?.('%s@%s mounted vault=%s', PLUGIN, VERSION, vault.vaultDir)
  } catch (err) {
    getLogger(ctx)?.error?.('fundus apply failed: %s', err instanceof Error ? err.message : err)
  }
}
