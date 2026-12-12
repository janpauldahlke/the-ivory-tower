/**
 * Hermetic Cordis service registry & structural preflight engine (`ctx.galley`, Spec 02 §8).
 *
 * Allows sibling leaf bundles (domain template packs, `dsh-fundus`, RAG/citation
 * verifiers) to register reusable templates and preflight checks with clean
 * disposers while keeping `dsh-galley` strictly within its typesetting bounded context.
 */
import { createHash } from 'node:crypto'
import type {
  Block,
  BlockId,
  BlockType,
  GalleyPacket,
  GalleyPreflightWarning,
  GalleyTemplateBlueprint,
  Inline,
  LayoutSlot,
  PacketId,
  SheetId,
  SourceProvenance,
} from '../shared/types.ts'
import { getGalleyStrings } from '../shared/i18n.ts'
import { parseInlines } from '../shared/inlineMarkup.ts'
import { normalizeWebpAsset, probeImageDimensions } from './docx.ts'
import { StoreError, allocateBlockId, hashBlock, validateProvenance, type GalleyStore } from './store.ts'
import {
  getPacketActiveSession,
  getSessionActivePacket,
  getStoreForCwd,
  setSessionActivePacket,
} from './workspace.ts'

export const BUILTIN_TEMPLATES: GalleyTemplateBlueprint[] = [
  {
    id: 'worksheet',
    title: 'Problem Sheet + Answer Key',
    description: 'Two linked sheets: Problem Sheet (A4, target 1 page) + Answer Key with stale-tracking dependencies',
    source: 'builtin',
    sheets: [
      {
        id: 's1',
        title: 'Problem Sheet',
        geometry: {
          paper: 'a4',
          orientation: 'portrait',
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
          targetPages: 1,
        },
        starterBlocks: [
          { type: 'header', fields: { titel: 'Problem Sheet', fach: '', klasse: '', datum: '', name: '' } },
          { type: 'task', body: 'First task' },
        ],
      },
      {
        id: 's2',
        title: 'Answer Key',
        geometry: {
          paper: 'a4',
          orientation: 'portrait',
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
        },
        starterBlocks: [
          { type: 'heading', level: 1, body: 'Answer Key' },
          { type: 'answer', body: 'Expected answer', dependsOn: ['b2'] },
        ],
      },
    ],
  },
  {
    id: 'rfc',
    title: 'Engineering RFC',
    description: 'Single A4 sheet for technical architecture, design proposals, and specifications',
    source: 'builtin',
    sheets: [
      {
        id: 's1',
        title: 'Document',
        geometry: {
          paper: 'a4',
          orientation: 'portrait',
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
        },
        starterBlocks: [],
      },
    ],
  },
  {
    id: 'generic',
    title: 'Blank Document',
    description: 'Single blank A4 sheet with unbounded page count',
    source: 'builtin',
    sheets: [
      {
        id: 's1',
        title: 'Document',
        geometry: {
          paper: 'a4',
          orientation: 'portrait',
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
        },
        starterBlocks: [],
      },
    ],
  },
]

export type GalleyPreflightCheckFn = (packet: GalleyPacket, cwd: string) => GalleyPreflightWarning[]

export type PreflightProofInput = {
  overflowLinesOnLastPage?: number
  compileError?: string | { message: string; blockId?: BlockId | null } | null
}

export interface GalleyStageMediaInput {
  readonly cwd?: string
  readonly sessionId?: string
  readonly packetId?: string
  readonly assetId?: string
  readonly bytes: Buffer
  readonly mimeType: string
  readonly title: string
  readonly caption?: string
  readonly slotMode?: 'media-below' | 'media-right' | 'media-left'
  readonly widthCm?: number
  readonly provenance?: SourceProvenance
  readonly insertBlock?: boolean
  readonly sheetId?: string
  readonly beforeId?: BlockId
  readonly afterId?: BlockId
  /** Ownership actor when `insertBlock: true` (`'agent'` default for tools; `'human'` for UI routes). */
  readonly actor?: 'agent' | 'human'
}

/**
 * Paper-budget guard for `source_text` blocks: prevents dumping an entire multi-page
 * PDF/DOCX into a single worksheet block (whether from Fundus, paste, or an agent turn),
 * while still allowing legitimate 1–2 page historical primary sources.
 */
export const SOURCE_TEXT_MAX_CHARS = 8000
export const SOURCE_TEXT_MAX_LINES = 150

export function measureInlinesPlainSize(inlines: readonly Inline[]): { chars: number; lines: number } {
  const parts: string[] = []
  const walk = (nodes: readonly Inline[]): void => {
    for (const node of nodes) {
      if (node.t === 'text' || node.t === 'code' || node.t === 'math') {
        parts.push(node.v)
      } else if (node.t === 'newline') {
        parts.push('\n')
      } else if (node.t === 'cloze') {
        parts.push(node.hint ?? '___')
      } else if (node.t === 'strong' || node.t === 'emph') {
        walk(node.c)
      }
    }
  }
  walk(inlines)
  const text = parts.join('')
  const trimmed = text.trim()
  if (!trimmed) return { chars: 0, lines: 0 }
  return {
    chars: trimmed.length,
    lines: trimmed.split(/\r?\n/).length,
  }
}

export function validateSourceTextSize(
  inlines: readonly Inline[],
): { ok: true; chars: number; lines: number } | { ok: false; chars: number; lines: number; message: string } {
  const { chars, lines } = measureInlinesPlainSize(inlines)
  if (chars > SOURCE_TEXT_MAX_CHARS || lines > SOURCE_TEXT_MAX_LINES) {
    return {
      ok: false,
      chars,
      lines,
      message:
        `source_text block exceeds worksheet size budget (${chars} chars, ${lines} lines; max ${SOURCE_TEXT_MAX_CHARS} chars / ${SOURCE_TEXT_MAX_LINES} lines). ` +
        'Select a specific Fundus pas-* passage or excerpt/adapt the text instead of inserting a full document.',
    }
  }
  return { ok: true, chars, lines }
}

const VALID_SLOT_MODES = new Set([
  'full',
  'two-column',
  'card-grid',
  'media-right',
  'media-left',
  'media-below',
])

function isValidInlineNode(node: unknown, depth = 0): node is Inline {
  if (depth > 8 || !node || typeof node !== 'object' || Array.isArray(node)) return false
  const n = node as Record<string, unknown>
  switch (n.t) {
    case 'text':
    case 'code':
    case 'math':
      return typeof n.v === 'string'
    case 'newline':
      return true
    case 'cloze':
      return (
        (n.hint === undefined || typeof n.hint === 'string') &&
        (n.widthMm === undefined || (typeof n.widthMm === 'number' && Number.isFinite(n.widthMm)))
      )
    case 'strong':
    case 'emph':
      return Array.isArray(n.c) && n.c.every((child) => isValidInlineNode(child, depth + 1))
    default:
      return false
  }
}

function validateLayoutSlotInput(rawSlot: unknown): LayoutSlot | null {
  if (!rawSlot || typeof rawSlot !== 'object' || Array.isArray(rawSlot)) return null
  const s = rawSlot as Record<string, unknown>
  if (typeof s.mode !== 'string' || !VALID_SLOT_MODES.has(s.mode)) return null
  const mode = s.mode as LayoutSlot['mode']
  if (s.asset !== undefined) {
    if (!s.asset || typeof s.asset !== 'object' || Array.isArray(s.asset)) return null
    const a = s.asset as Record<string, unknown>
    if (typeof a.id !== 'string' || !a.id.trim() || typeof a.path !== 'string' || !a.path.trim()) {
      return null
    }
    const widthCm =
      typeof a.widthCm === 'number' && Number.isFinite(a.widthCm) && a.widthCm > 0
        ? a.widthCm
        : undefined
    return {
      mode,
      asset: {
        id: a.id.trim(),
        path: a.path.trim(),
        alt: typeof a.alt === 'string' ? a.alt : a.id.trim(),
        ...(widthCm !== undefined ? { widthCm } : {}),
      },
    }
  }
  return { mode }
}

function insertBlockAtPosition(
  blocks: Block[],
  block: Block,
  beforeId?: BlockId,
  afterId?: BlockId,
): void {
  if (beforeId) {
    const idx = blocks.findIndex((b) => b.id === beforeId)
    if (idx >= 0) {
      blocks.splice(idx, 0, block)
      return
    }
  }
  if (afterId) {
    const idx = blocks.findIndex((b) => b.id === afterId)
    if (idx >= 0) {
      blocks.splice(idx + 1, 0, block)
      return
    }
  }
  blocks.push(block)
}

/**
 * Aspect-aware default print width (`cm`) for dropped/staged raster images in `media-below`.
 * Portrait photos (e.g. portraits, book pages) default to 6.5 cm instead of 100% A4 width;
 * square images default to 8.5 cm; moderate landscapes to 11.5 cm; wide landscapes & SVGs
 * stay full-width (`undefined` -> `100%`). Side slots (`media-left`/`media-right`) keep
 * their 35% column width + 9.5 cm vertical clamp (`undefined`).
 */
export function computeDefaultImageWidthCm(
  widthPx: number | undefined,
  heightPx: number | undefined,
  mimeType: string | undefined,
  slotMode: 'media-below' | 'media-right' | 'media-left' = 'media-below',
): number | undefined {
  if (slotMode !== 'media-below') return undefined
  if (mimeType === 'image/svg+xml') return undefined
  if (
    typeof widthPx !== 'number' ||
    typeof heightPx !== 'number' ||
    !Number.isFinite(widthPx) ||
    !Number.isFinite(heightPx) ||
    widthPx <= 0 ||
    heightPx <= 0
  ) {
    return undefined
  }
  const aspect = widthPx / heightPx
  if (aspect < 0.85) return 6.5
  if (aspect < 1.25) return 8.5
  if (aspect < 1.65) return 11.5
  return undefined
}

export type GalleyAssetResolverFn = (
  assetOrRefId: string,
  ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
) => Promise<GalleyStagedMediaReceipt | null> | GalleyStagedMediaReceipt | null

export interface GalleyStagedMediaReceipt {
  readonly ok: true
  readonly packetId: string
  readonly assetId: string
  readonly path: string
  readonly mimeType: string
  readonly widthPx: number
  readonly heightPx: number
  readonly insertedBlockId?: string | null
  readonly recommendedSlot: {
    readonly mode: 'media-below' | 'media-right' | 'media-left'
    readonly asset: {
      readonly id: string
      readonly path: string
      readonly alt: string
      readonly widthCm?: number
    }
  }
  readonly recommendedBlock: {
    readonly type: 'prose'
    readonly body: string
    readonly slot: {
      readonly mode: 'media-below' | 'media-right' | 'media-left'
      readonly asset: { readonly id: string; readonly path: string; readonly alt: string }
    }
    readonly provenance?: SourceProvenance
  }
}

export interface GalleyInsertBlockInput {
  readonly cwd?: string
  readonly sessionId?: string
  readonly packetId?: string
  readonly sheetId?: string
  readonly beforeId?: BlockId
  readonly afterId?: BlockId
  /** Ownership actor (`'agent'` default; `'human'` for UI routes). */
  readonly actor?: 'agent' | 'human'
  readonly block: Readonly<Record<string, unknown>> & { readonly type: string }
}

export type GalleyInsertBlockReceipt =
  | {
      readonly ok: true
      readonly packetId: string
      readonly sheetId: string
      readonly blockId: string
      readonly rev: number
    }
  | {
      readonly ok: false
      readonly code: string
      readonly message: string
    }

export type GalleyActionListener = (event: Record<string, unknown>) => void

export interface GalleyHousekeepingReceipt {
  readonly removedPackets: string[]
  readonly count: number
  readonly dryRun: boolean
}

function extForStageMime(mimeType: string): string {
  switch (mimeType.toLowerCase()) {
    case 'image/png':
      return 'png'
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg'
    case 'image/gif':
      return 'gif'
    case 'image/svg+xml':
      return 'svg'
    case 'image/webp':
      return 'webp'
    default:
      return 'png'
  }
}

export interface GalleyResolvedPassage {
  readonly passageId: string
  readonly sourceId: string
  readonly body: string
  readonly quoteSha256: string
  readonly citation?: string
  readonly locator?: string
}

export type GalleyPassageResolverFn = (
  passageId: string,
  ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
) => Promise<GalleyResolvedPassage | null> | GalleyResolvedPassage | null

export interface GalleyService {
  registerTemplate(blueprint: GalleyTemplateBlueprint): () => void
  listTemplates(cwd?: string): GalleyTemplateBlueprint[]
  registerPreflight(id: string, check: GalleyPreflightCheckFn): () => void
  runPreflight(
    packet: GalleyPacket,
    proofs?: Record<SheetId, PreflightProofInput | null>,
    cwd?: string,
  ): GalleyPreflightWarning[]
  stageMedia(input: GalleyStageMediaInput): GalleyStagedMediaReceipt
  insertBlock(input: GalleyInsertBlockInput): GalleyInsertBlockReceipt
  registerAssetResolver(prefix: string, fn: GalleyAssetResolverFn): () => void
  registerPassageResolver(prefix: string, fn: GalleyPassageResolverFn): () => void
  runHousekeeping(
    cwd?: string,
    opts?: { dryRun?: boolean; nowMs?: number; maxEmptyAgeMs?: number },
  ): GalleyHousekeepingReceipt
  getStore(cwd?: string): GalleyStore
  getSessionPacketId(cwd: string | undefined, sessionId: string): PacketId | null
  getPacketSessionId(cwd: string | undefined, packetId: PacketId): string | null
  setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: PacketId): void
  getSessionExportFolder(cwd: string | undefined, sessionId: string): string | null
}

export class GalleyServiceRegistry {
  private readonly pluginTemplates = new Map<string, GalleyTemplateBlueprint>()
  private readonly preflightChecks = new Map<string, GalleyPreflightCheckFn>()
  private readonly assetResolvers = new Map<string, GalleyAssetResolverFn>()
  private readonly passageResolvers = new Map<string, GalleyPassageResolverFn>()

  registerAssetResolver(prefix: string, fn: GalleyAssetResolverFn): () => void {
    const key = prefix.trim()
    if (!key) throw new Error('asset resolver requires a non-empty prefix')
    this.assetResolvers.set(key, fn)
    return () => {
      if (this.assetResolvers.get(key) === fn) {
        this.assetResolvers.delete(key)
      }
    }
  }

  registerPassageResolver(prefix: string, fn: GalleyPassageResolverFn): () => void {
    const key = prefix.trim()
    if (!key) throw new Error('passage resolver requires a non-empty prefix')
    this.passageResolvers.set(key, fn)
    return () => {
      if (this.passageResolvers.get(key) === fn) {
        this.passageResolvers.delete(key)
      }
    }
  }

  async tryResolvePassage(
    passageId: string,
    ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
  ): Promise<GalleyResolvedPassage | null> {
    const id = passageId.trim()
    if (!id || this.passageResolvers.size === 0) return null
    const matches = [...this.passageResolvers.entries()]
      .filter(([prefix]) => id.startsWith(prefix))
      .sort(([a], [b]) => b.length - a.length)
    for (const [, fn] of matches) {
      try {
        const res = await fn(id, ctx)
        if (res && typeof res.body === 'string' && res.body.length > 0 && typeof res.quoteSha256 === 'string') {
          return res
        }
      } catch {
        // Resolver failure falls through cleanly
      }
    }
    return null
  }

  hasAssetResolverFor(assetOrRefId: string): boolean {
    const id = assetOrRefId.trim()
    if (!id) return false
    for (const prefix of this.assetResolvers.keys()) {
      if (id.startsWith(prefix)) return true
    }
    return false
  }

  async tryResolveAsset(
    assetOrRefId: string,
    ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
  ): Promise<GalleyStagedMediaReceipt | null> {
    const id = assetOrRefId.trim()
    if (!id || this.assetResolvers.size === 0) return null
    const matches = [...this.assetResolvers.entries()]
      .filter(([prefix]) => id.startsWith(prefix))
      .sort(([a], [b]) => b.length - a.length)
    for (const [, fn] of matches) {
      try {
        const res = await fn(id, ctx)
        if (res && res.ok) return res
      } catch {
        // Resolver failure falls through cleanly to GALLEY_ASSET_NOT_FOUND
      }
    }
    return null
  }

  registerTemplate(blueprint: GalleyTemplateBlueprint): () => void {
    const id = blueprint.id.trim()
    if (!id) throw new Error('template blueprint requires a non-empty id')
    const normalized: GalleyTemplateBlueprint = {
      ...blueprint,
      id,
      source: blueprint.source ?? 'plugin',
    }
    this.pluginTemplates.set(id, normalized)
    return () => {
      if (this.pluginTemplates.get(id) === normalized) {
        this.pluginTemplates.delete(id)
      }
    }
  }

  registerPreflight(id: string, check: GalleyPreflightCheckFn): () => void {
    const key = id.trim()
    if (!key) throw new Error('preflight check requires a non-empty id')
    this.preflightChecks.set(key, check)
    return () => {
      if (this.preflightChecks.get(key) === check) {
        this.preflightChecks.delete(key)
      }
    }
  }

  listTemplates(store?: GalleyStore): GalleyTemplateBlueprint[] {
    const byId = new Map<string, GalleyTemplateBlueprint>()
    for (const t of BUILTIN_TEMPLATES) byId.set(t.id, t)
    for (const [id, t] of this.pluginTemplates) byId.set(id, t)
    if (store) {
      for (const t of store.listSavedTemplates()) {
        byId.set(t.id, { ...t, source: 'workspace' })
      }
    }
    return [...byId.values()]
  }

  getTemplate(id: string, store?: GalleyStore): GalleyTemplateBlueprint | null {
    const all = this.listTemplates(store)
    return all.find((t) => t.id === id) ?? null
  }

  runPreflight(
    packet: GalleyPacket,
    proofs: Record<SheetId, PreflightProofInput | null> | undefined,
    cwd: string,
  ): GalleyPreflightWarning[] {
    const warnings: GalleyPreflightWarning[] = []
    const pf = getGalleyStrings('en').preflight

    // 0. Typst compile errors surfaced from sheet proof renders (CR-003 §2.1)
    if (proofs) {
      for (const sid of packet.sheetOrder) {
        const pr = proofs[sid]
        if (pr?.compileError) {
          const errMsg =
            typeof pr.compileError === 'string'
              ? pr.compileError
              : typeof pr.compileError.message === 'string'
                ? pr.compileError.message
                : 'Typst compile error'
          const errBlockId =
            typeof pr.compileError === 'object' && pr.compileError.blockId
              ? pr.compileError.blockId
              : undefined
          warnings.push({
            code: 'GALLEY_TYPST_COMPILE_ERROR',
            severity: 'error',
            sheetId: sid,
            ...(errBlockId ? { blockId: errBlockId } : {}),
            message: errMsg,
          })
        }
      }
    }

    // 1. Stale dependency edges
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid]
      if (!sh) continue
      for (const b of sh.blocks) {
        if (b.stale) {
          warnings.push({
            code: 'GALLEY_STALE_BLOCK',
            severity: 'warn',
            sheetId: sid,
            blockId: b.id,
            message:
              b.stale.state === 'stale_missing_origin'
                ? pf.staleMissingOrigin(b.id, b.stale.origin)
                : pf.staleChangedOrigin(b.id, b.stale.origin),
          })
        }
      }
    }

    // 2. Tasks without a linked answer/coverage on multi-sheet packets (e.g. Problem Sheet + Answer Key).
    // Coverage: any `answer` block, OR any `answer`/`table`/`prose`/`callout` whose `dependsOn`
    // includes the task id (solution tables may cover tasks without a dummy `(wie oben)` answer).
    if (packet.sheetOrder.length >= 2) {
      const answeredTaskIds = new Set<BlockId>()
      let hasAnyAnswerBlock = false
      const coveringTypes = new Set(['answer', 'table', 'prose', 'callout'])
      for (const sid of packet.sheetOrder) {
        for (const b of packet.sheets[sid]?.blocks ?? []) {
          if (b.type === 'answer') hasAnyAnswerBlock = true
          if (coveringTypes.has(b.type)) {
            for (const dep of b.dependsOn ?? []) answeredTaskIds.add(dep.id)
          }
        }
      }
      const sheetsToScan = hasAnyAnswerBlock || answeredTaskIds.size > 0
        ? packet.sheetOrder
        : [packet.sheetOrder[0]]
      for (const sid of sheetsToScan) {
        for (const b of packet.sheets[sid]?.blocks ?? []) {
          if (b.type === 'task' && !answeredTaskIds.has(b.id)) {
            warnings.push({
              code: 'GALLEY_UNANSWERED_TASK',
              severity: 'info',
              sheetId: sid,
              blockId: b.id,
              message: pf.unansweredTask(b.id),
            })
          }
        }
      }
    }

    // 2b. Empty header title & unsupported keys passed on `header.fields`
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid]?.blocks ?? []) {
        if (b.type === 'header') {
          if (!(b.fields?.titel ?? '').trim()) {
            warnings.push({
              code: 'GALLEY_EMPTY_HEADER_TITLE',
              severity: 'warn',
              sheetId: sid,
              blockId: b.id,
              message: pf.emptyHeaderTitle(b.id),
            })
          }
          if (Array.isArray(b.fields?._unknownKeys) && b.fields._unknownKeys.length > 0) {
            warnings.push({
              code: 'GALLEY_UNKNOWN_HEADER_FIELD',
              severity: 'warn',
              sheetId: sid,
              blockId: b.id,
              message: pf.unknownHeaderFields(b.id, b.fields._unknownKeys),
            })
          }
        }
      }
    }

    // 3. Page overflow against targetPages
    if (proofs) {
      for (const sid of packet.sheetOrder) {
        const pr = proofs[sid]
        const target = packet.sheets[sid]?.geometry?.targetPages
        if (pr && (pr.overflowLinesOnLastPage ?? 0) > 0) {
          warnings.push({
            code: 'GALLEY_PAGE_OVERFLOW',
            severity: 'warn',
            sheetId: sid,
            message: pf.pageOverflow(
              packet.sheets[sid]?.title ?? sid,
              target ?? '?',
              pr.overflowLinesOnLastPage ?? 0,
            ),
          })
        }
      }
    }

    // 4. Long hard-broken lines in numbered `source_text` blocks (wrap shifts gutter numbers)
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid]
      if (!sh) continue
      for (const b of sh.blocks) {
        if (b.type === 'source_text' && b.lineNumbers) {
          const flat = (b.body ?? [])
            .map((n) => (n.t === 'newline' ? '\n' : 'v' in n && typeof n.v === 'string' ? n.v : ''))
            .join('')
          const logicalLines = flat.split('\n')
          if (logicalLines.length > 1) {
            const overIdx = logicalLines.findIndex((l) => l.length > 92)
            if (overIdx >= 0) {
              warnings.push({
                code: 'GALLEY_SOURCE_LINE_WRAP',
                severity: 'info',
                sheetId: sid,
                blockId: b.id,
                message: pf.sourceLineWrap(b.id, overIdx + 1, logicalLines[overIdx].length),
              })
            }
          }
        }
      }
    }

    // 5. Companion leaf-plugin checks (isolated: throwing checkers surface GALLEY_PREFLIGHT_INTERNAL)
    for (const [id, fn] of this.preflightChecks) {
      try {
        const extra = fn(packet, cwd)
        if (Array.isArray(extra)) warnings.push(...extra)
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err)
        warnings.push({
          code: 'GALLEY_PREFLIGHT_INTERNAL',
          severity: 'warn',
          message: pf.preflightInternal(id, errMsg),
        })
      }
    }

    return warnings
  }

  stageMedia(
    input: GalleyStageMediaInput,
    onGalleyAction?: GalleyActionListener,
  ): GalleyStagedMediaReceipt {
    const { store, root, cwd: resolvedCwd } = getStoreForCwd(input.cwd)
    const explicitPid = input.packetId?.trim() || null
    const sid = input.sessionId?.trim() || null
    const targetPacketId = explicitPid ?? (sid ? getSessionActivePacket(root, sid) : store.getActivePacket())
    if (!targetPacketId) {
      throw new StoreError('no_active_packet', 'no active Galley packet for this session (call galley_open first)')
    }
    const packet = store.load(targetPacketId)
    if (!packet) {
      throw new StoreError('not_found', `packet ${targetPacketId} not found`)
    }
    if (!Buffer.isBuffer(input.bytes) || input.bytes.length === 0) {
      throw new StoreError('invalid_op', 'stageMedia requires non-empty image bytes')
    }

    let prov: SourceProvenance | undefined
    if (input.provenance !== undefined) {
      const provRes = validateProvenance(input.provenance)
      if (provRes.error || provRes.provenance === null) {
        throw new StoreError('invalid_op', 'invalid stageMedia provenance (sourceId required)')
      }
      prov = provRes.provenance
    }

    const normalized = normalizeWebpAsset(input.bytes, input.mimeType)
    const dims =
      normalized.widthPx && normalized.heightPx
        ? { widthPx: normalized.widthPx, heightPx: normalized.heightPx }
        : probeImageDimensions(normalized.bytes)
    const bytesSha256 = createHash('sha256').update(normalized.bytes).digest('hex')
    const ext = extForStageMime(normalized.mimeType)

    let assetId = input.assetId?.trim() || ''
    if (!assetId) {
      const existingSameBytes = Object.values(packet.assets ?? {}).find((m) => m.bytesSha256 === bytesSha256)
      if (existingSameBytes) {
        assetId = existingSameBytes.id
      } else {
        let n = packet.nextAssetSeq ?? Object.keys(packet.assets ?? {}).length + 1
        while (packet.assets && `a${n}` in packet.assets) n++
        assetId = `a${n}`
      }
    }

    const relPath = `assets/${assetId}.${ext}`
    store.addAsset(
      targetPacketId,
      {
        id: assetId,
        path: relPath,
        bytesSha256,
        mimeType: normalized.mimeType,
        widthPx: dims.widthPx,
        heightPx: dims.heightPx,
      },
      normalized.bytes,
      { bumpRev: !input.insertBlock },
    )

    const slotMode: 'media-below' | 'media-right' | 'media-left' =
      input.slotMode === 'media-right' || input.slotMode === 'media-left' ? input.slotMode : 'media-below'
    const alt = (input.title || assetId).trim() || assetId
    const bodyText = (input.caption ?? input.title ?? '').trim()
    const explicitWidthCm =
      typeof input.widthCm === 'number' && Number.isFinite(input.widthCm) && input.widthCm > 0
        ? input.widthCm
        : undefined
    const resolvedWidthCm =
      explicitWidthCm ??
      computeDefaultImageWidthCm(dims.widthPx, dims.heightPx, normalized.mimeType, slotMode)
    const assetRef =
      resolvedWidthCm !== undefined
        ? { id: assetId, path: relPath, alt, widthCm: resolvedWidthCm }
        : { id: assetId, path: relPath, alt }

    const recommendedSlot = {
      mode: slotMode,
      asset: assetRef,
    } as const
    const recommendedBlock = {
      type: 'prose' as const,
      body: bodyText,
      slot: recommendedSlot,
      ...(prov ? { provenance: prov } : {}),
    }

    const effectiveActor: 'agent' | 'human' = input.actor === 'human' ? 'human' : 'agent'
    let insertedBlockId: string | null = null
    if (input.insertBlock === true) {
      let committedSheetId: SheetId = ''
      const committed = store.commit(
        targetPacketId,
        null,
        (p) => {
          const targetSheetId =
            input.sheetId && p.sheets[input.sheetId] ? input.sheetId : p.sheetOrder[0]
          const sh = p.sheets[targetSheetId]
          if (!sh) throw new StoreError('invalid_op', `sheet ${targetSheetId} not found`)
          const id = allocateBlockId(p)
          const now = new Date().toISOString()
          const block: Block = {
            id,
            type: 'prose',
            hash: '',
            dependsOn: [],
            slot: {
              mode: slotMode,
              asset: { ...assetRef },
            },
            ...(prov ? { provenance: prov } : {}),
            origin: effectiveActor,
            updatedAt: now,
            stale: null,
            body: parseInlines(bodyText),
          }
          block.hash = hashBlock(block)
          insertBlockAtPosition(sh.blocks, block, input.beforeId, input.afterId)
          p.nextBlockSeq += 1
          insertedBlockId = id
          committedSheetId = targetSheetId
          return id
        },
        {
          actor: effectiveActor,
          note: () => `stageMedia insert ${insertedBlockId ?? '?'} (${assetId}) (${effectiveActor})`,
        },
      )
      try {
        onGalleyAction?.({
          cwd: resolvedCwd,
          ...(sid ? { sessionId: sid } : {}),
          actor: effectiveActor,
          kind: 'block-committed',
          packetId: targetPacketId,
          rev: committed.rev,
          sheetId: committedSheetId,
          blockId: insertedBlockId,
          op: 'insert',
        })
      } catch {
        /* compliance observer is best-effort */
      }
    }

    return {
      ok: true,
      packetId: targetPacketId,
      assetId,
      path: relPath,
      mimeType: normalized.mimeType,
      widthPx: dims.widthPx,
      heightPx: dims.heightPx,
      insertedBlockId,
      recommendedSlot,
      recommendedBlock,
    }
  }

  insertBlock(
    input: GalleyInsertBlockInput,
    onGalleyAction?: GalleyActionListener,
  ): GalleyInsertBlockReceipt {
    const raw = input?.block
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, code: 'INVALID_BLOCK', message: 'insertBlock requires a block object' }
    }
    const validTypes: readonly BlockType[] = [
      'header',
      'heading',
      'prose',
      'source_text',
      'task',
      'table',
      'callout',
      'answer',
    ]
    const type = String(raw.type ?? '') as BlockType
    if (!validTypes.includes(type)) {
      return {
        ok: false,
        code: 'INVALID_BLOCK',
        message: `Unknown block.type "${String(raw.type ?? '')}"`,
      }
    }

    const { store, root, cwd: resolvedCwd } = getStoreForCwd(input.cwd)
    const explicitPid = input.packetId?.trim() || null
    const sid = input.sessionId?.trim() || null

    let targetPacketId: PacketId | null = explicitPid
    if (!targetPacketId && sid) {
      const sessionPid = getSessionActivePacket(root, sid)
      if (sessionPid && store.load(sessionPid)) {
        targetPacketId = sessionPid
      }
    }
    if (!targetPacketId) {
      const activePid = store.getActivePacket()
      if (activePid && store.load(activePid)) {
        targetPacketId = activePid
      }
    }
    if (!targetPacketId) {
      return {
        ok: false,
        code: 'NO_ACTIVE_PACKET',
        message: 'no active Galley packet for this session (call galley_open first)',
      }
    }
    if (!store.load(targetPacketId)) {
      return {
        ok: false,
        code: 'PACKET_NOT_FOUND',
        message: `packet ${targetPacketId} not found`,
      }
    }

    let prov: SourceProvenance | undefined
    if (raw.provenance !== undefined && raw.provenance !== null) {
      const provRes = validateProvenance(raw.provenance)
      if (provRes.error || !provRes.provenance) {
        return {
          ok: false,
          code: 'INVALID_BLOCK',
          message: 'invalid block provenance (sourceId required)',
        }
      }
      prov = provRes.provenance
    }

    let bodyInlines: Inline[] = []
    if (typeof raw.body === 'string') {
      bodyInlines = parseInlines(raw.body)
    } else if (Array.isArray(raw.body)) {
      if (!raw.body.every((node) => isValidInlineNode(node))) {
        return {
          ok: false,
          code: 'INVALID_BLOCK',
          message: 'insertBlock received malformed Inline[] node(s) in block.body',
        }
      }
      bodyInlines = raw.body as Inline[]
    }

    if (type === 'source_text') {
      const sizeCheck = validateSourceTextSize(bodyInlines)
      if (!sizeCheck.ok) {
        return {
          ok: false,
          code: 'INVALID_BLOCK',
          message: sizeCheck.message,
        }
      }
    }

    let slot: LayoutSlot = { mode: 'full' }
    if (raw.slot !== undefined && raw.slot !== null) {
      const validatedSlot = validateLayoutSlotInput(raw.slot)
      if (!validatedSlot) {
        return {
          ok: false,
          code: 'INVALID_BLOCK',
          message: 'insertBlock received invalid block.slot',
        }
      }
      slot = validatedSlot
    }
    const effectiveActor: 'agent' | 'human' = input.actor === 'human' ? 'human' : 'agent'

    let insertedBlockId: BlockId = ''
    let committedSheetId: SheetId = ''
    const committed = store.commit(
      targetPacketId,
      null,
      (p) => {
        const targetSheetId =
          input.sheetId && p.sheets[input.sheetId] ? input.sheetId : p.sheetOrder[0]
        const sh = p.sheets[targetSheetId]
        if (!sh) throw new StoreError('invalid_op', `sheet ${targetSheetId} not found`)
        const id = allocateBlockId(p)
        const now = new Date().toISOString()
        const base: Record<string, unknown> = {
          id,
          type,
          hash: '',
          dependsOn: [],
          slot,
          ...(raw.pageBreakBefore === true ? { pageBreakBefore: true } : {}),
          ...(prov ? { provenance: prov } : {}),
          origin: effectiveActor,
          updatedAt: now,
          stale: null,
        }
        switch (type) {
          case 'source_text': {
            if (typeof raw.title === 'string' && raw.title.trim()) base.title = raw.title.trim()
            base.body = bodyInlines
            if (raw.lineNumbers && typeof raw.lineNumbers === 'object') {
              base.lineNumbers = raw.lineNumbers
            }
            break
          }
          case 'heading': {
            base.level = raw.level === 2 || raw.level === 3 ? raw.level : 1
            base.numbered = Boolean(raw.numbered)
            base.body = bodyInlines
            break
          }
          case 'callout': {
            base.tone = raw.tone === 'hint' || raw.tone === 'warning' ? raw.tone : 'info'
            if (typeof raw.title === 'string' && raw.title.trim()) base.title = raw.title.trim()
            base.body = bodyInlines
            break
          }
          case 'header': {
            const f = (raw.fields && typeof raw.fields === 'object' ? raw.fields : {}) as Record<
              string,
              unknown
            >
            base.fields = { ...f, titel: String(f.titel ?? f.title ?? '').trim() }
            break
          }
          case 'table': {
            base.headers = Array.isArray(raw.headers)
              ? raw.headers.map((h) => (typeof h === 'string' ? parseInlines(h) : h))
              : []
            base.rows = Array.isArray(raw.rows)
              ? raw.rows.map((r) =>
                  Array.isArray(r)
                    ? r.map((c) => (typeof c === 'string' ? parseInlines(c) : c))
                    : [],
                )
              : []
            if (Array.isArray(raw.colWidths)) base.colWidths = raw.colWidths
            break
          }
          default: {
            base.body = bodyInlines
            break
          }
        }
        const block = base as unknown as Block
        block.hash = hashBlock(block)
        insertBlockAtPosition(sh.blocks, block, input.beforeId, input.afterId)
        p.nextBlockSeq += 1
        insertedBlockId = id
        committedSheetId = targetSheetId
        return id
      },
      {
        actor: effectiveActor,
        note: () => `insertBlock ${insertedBlockId || '?'} (${type}) (${effectiveActor})`,
      },
    )

    try {
      onGalleyAction?.({
        cwd: resolvedCwd,
        ...(sid ? { sessionId: sid } : {}),
        actor: effectiveActor,
        kind: 'block-committed',
        packetId: targetPacketId,
        rev: committed.rev,
        sheetId: committedSheetId,
        blockId: insertedBlockId,
        op: 'insert',
      })
    } catch {
      /* compliance observer is best-effort */
    }

    return {
      ok: true,
      packetId: targetPacketId,
      sheetId: committedSheetId,
      blockId: insertedBlockId,
      rev: committed.rev,
    }
  }

  runHousekeeping(
    cwd?: string,
    opts?: { dryRun?: boolean; nowMs?: number; maxEmptyAgeMs?: number },
  ): GalleyHousekeepingReceipt {
    const { store } = getStoreForCwd(cwd)
    const nowMs = opts?.nowMs ?? Date.now()
    const maxAgeMs = opts?.maxEmptyAgeMs ?? 60 * 60 * 1000
    const dryRun = Boolean(opts?.dryRun)
    const pinned = store.getPinnedPacketIds()
    const removedPackets: string[] = []

    for (const summary of store.list()) {
      if (pinned.has(summary.id)) continue
      const packet = store.load(summary.id)
      if (!packet) continue
      const totalBlocks = packet.sheetOrder.reduce(
        (acc, sid) => acc + (packet.sheets[sid]?.blocks.length ?? 0),
        0,
      )
      if (totalBlocks > 0) continue
      const pendingProps = store.listProposals(packet.id).some((p) => p.status === 'pending')
      if (pendingProps) continue
      const ts = Date.parse(packet.updatedAt || packet.createdAt || '')
      if (!Number.isFinite(ts) || nowMs - ts < maxAgeMs) continue
      removedPackets.push(packet.id)
      if (!dryRun) {
        store.delete(packet.id)
      }
    }

    return { removedPackets, count: removedPackets.length, dryRun }
  }

  toCordisService(opts?: { onGalleyAction?: GalleyActionListener }): GalleyService {
    const onGalleyAction = opts?.onGalleyAction
    return {
      registerTemplate: (bp) => this.registerTemplate(bp),
      listTemplates: (cwd) => {
        const { store } = getStoreForCwd(cwd)
        return this.listTemplates(store)
      },
      registerPreflight: (id, check) => this.registerPreflight(id, check),
      runPreflight: (packet, proofs, cwd) => {
        const resolvedCwd = cwd ?? getStoreForCwd(undefined).cwd
        return this.runPreflight(packet, proofs, resolvedCwd)
      },
      stageMedia: (input) => this.stageMedia(input, onGalleyAction),
      insertBlock: (input) => this.insertBlock(input, onGalleyAction),
      registerAssetResolver: (prefix, fn) => this.registerAssetResolver(prefix, fn),
      registerPassageResolver: (prefix, fn) => this.registerPassageResolver(prefix, fn),
      runHousekeeping: (cwd, opts) => this.runHousekeeping(cwd, opts),
      getStore: (cwd) => getStoreForCwd(cwd).store,
      getSessionPacketId: (cwd, sessionId) => {
        const { root } = getStoreForCwd(cwd)
        return getSessionActivePacket(root, sessionId)
      },
      getPacketSessionId: (cwd, packetId) => {
        const { root } = getStoreForCwd(cwd)
        return getPacketActiveSession(root, packetId)
      },
      setSessionPacketId: (cwd, sessionId, packetId) => {
        const { store, root } = getStoreForCwd(cwd)
        if (!store.load(packetId)) {
          throw new StoreError('not_found', `packet ${packetId} not found`)
        }
        setSessionActivePacket(root, sessionId, packetId)
      },
      getSessionExportFolder: (cwd, sessionId) => {
        const { store } = getStoreForCwd(cwd)
        return store.getSessionExportFolder(sessionId)
      },
    }
  }

  _resetForTests(): void {
    this.pluginTemplates.clear()
    this.preflightChecks.clear()
    this.assetResolvers.clear()
    this.passageResolvers.clear()
  }
}

export const defaultGalleyRegistry = new GalleyServiceRegistry()
