/**
 * dsh-plates — shared constants & public type authority.
 * Mirror of studio contracts (never import from agent/).
 */

export const PLUGIN = 'dsh-plates'
export const VERSION = '0.1.6'

export interface HealthProbe {
  ok: true
  plugin: typeof PLUGIN
  version: string
}

// ── Error codes ────────────────────────────────────────────────────────────

export type PlateErrorCode =
  | 'PLATES_INVALID_ID'
  | 'PLATES_INVALID_EVENT'
  | 'PLATES_INVALID_NUMBER'
  | 'PLATES_SERIES_LENGTH_MISMATCH'
  | 'PLATES_DUPLICATE_NODE'
  | 'PLATES_UNKNOWN_NODE'
  | 'PLATES_FLOW_CYCLE'
  | 'PLATES_INVALID_SPEC'
  | 'PLATES_NOT_FOUND'
  | 'PLATES_PACKET_NOT_FOUND'
  | 'PLATES_GALLEY_ASSET_LIMIT'
  | 'PLATES_EXPORT_PATH'
  | 'PLATES_RESERVED_HEX'
  | 'PLATES_UNKNOWN_TOOL'

export class PlateCompileError extends Error {
  readonly code: PlateErrorCode
  constructor(code: PlateErrorCode, message: string) {
    super(message)
    this.name = 'PlateCompileError'
    this.code = code
  }
}

// ── StudioTailToolProvider (mirrored) ──────────────────────────────────────

export type StudioToolCategory =
  | 'archive-intake'
  | 'archive-admin'
  | 'planning'
  | 'plates'
  | 'review'

export interface StudioTailToolPropertySchema {
  readonly type: 'string' | 'number' | 'integer' | 'boolean' | 'array'
  readonly description: string
  readonly enum?: readonly string[]
  readonly items?: {
    readonly type: 'string' | 'number' | 'integer' | 'boolean'
    readonly enum?: readonly string[]
  }
  readonly minimum?: number
  readonly maximum?: number
}

export interface StudioTailToolSchema {
  readonly type: 'object'
  readonly properties: Readonly<Record<string, StudioTailToolPropertySchema>>
  readonly required: readonly string[]
  readonly additionalProperties: false
}

export interface StudioTailToolExecContext {
  readonly cwd?: string
  readonly sessionId?: string
  readonly signal?: AbortSignal
}

export interface StudioTailToolDescriptor {
  readonly name: string
  readonly owner: string
  readonly category: StudioToolCategory
  readonly description: string
  readonly searchTerms: readonly string[]
  readonly parametersSchema: StudioTailToolSchema
  execute(
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> | Record<string, unknown>
}

export interface StudioTailToolProvider {
  listTailTools(): readonly StudioTailToolDescriptor[]
  executeTailTool(
    name: string,
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>>
}

// ── Galley / IvoryShell duck types ─────────────────────────────────────────

export interface GalleyAssetMetaLike {
  readonly id: string
  readonly path: string
  readonly bytesSha256: string
  readonly mimeType: string
  readonly widthPx?: number
  readonly heightPx?: number
}

export interface GalleyBlockSlotLike {
  readonly mode: string
  readonly asset?: { readonly id: string; readonly path: string; readonly alt: string; readonly widthCm?: number }
}

export interface GalleyBlockLike {
  readonly id: string
  readonly type: string
  readonly slot?: GalleyBlockSlotLike
}

export interface GalleyPacketLike {
  readonly id: string
  readonly title: string
  readonly rev: number
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, {
    readonly id: string
    readonly title: string
    readonly blocks: readonly GalleyBlockLike[]
  }>>
  readonly assets: Readonly<Record<string, GalleyAssetMetaLike>>
  readonly nextAssetSeq?: number
}

export interface GalleyPreflightWarningLike {
  readonly code: string
  readonly severity: 'info' | 'warn' | 'error'
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export interface GalleyStoreLike {
  load(packetId: string): GalleyPacketLike | null
  addAsset?(packetId: string, meta: GalleyAssetMetaLike, bytes: Buffer, opts?: { bumpRev?: boolean }): GalleyAssetMetaLike
  readAsset?(packetId: string, assetId: string): Buffer | null
  removeAsset?(packetId: string, assetId: string, opts?: { bumpRev?: boolean }): boolean
}

export interface GalleyStageMediaInputLike {
  readonly cwd?: string
  readonly sessionId?: string
  readonly packetId?: string
  readonly assetId?: string
  readonly bytes: Buffer
  readonly mimeType: string
  readonly title: string
  readonly caption?: string
  readonly slotMode?: 'media-below' | 'media-right' | 'media-left'
  readonly insertBlock?: boolean
  readonly sheetId?: string
  readonly actor?: 'agent' | 'human'
}

export interface GalleyStagedMediaReceiptLike {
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
    readonly asset: { readonly id: string; readonly path: string; readonly alt: string }
  }
  readonly recommendedBlock: {
    readonly type: 'prose'
    readonly body: string
    readonly slot: {
      readonly mode: 'media-below' | 'media-right' | 'media-left'
      readonly asset: { readonly id: string; readonly path: string; readonly alt: string }
    }
  }
}

export interface GalleyServiceLike {
  registerPreflight(id: string, check: (packet: GalleyPacketLike, cwd: string) => GalleyPreflightWarningLike[]): () => void
  stageMedia?(
    input: GalleyStageMediaInputLike,
  ): Promise<GalleyStagedMediaReceiptLike> | GalleyStagedMediaReceiptLike
  registerAssetResolver?(
    prefix: string,
    fn: (
      assetOrRefId: string,
      ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
    ) => Promise<GalleyStagedMediaReceiptLike | null> | GalleyStagedMediaReceiptLike | null,
  ): () => void
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
  getSessionExportFolder?(cwd: string | undefined, sessionId: string): string | null
}

export interface IvoryShellServiceLike {
  registerShelfItem(item: {
    readonly id: string
    readonly section: 'sources' | 'unit-plan' | 'custom'
    readonly label: { readonly en: string; readonly de?: string }
    readonly badge?: string | number
    readonly rightTabKind?: string
  }): () => void
}

// ── Plate domain ───────────────────────────────────────────────────────────

export type PlateSize = 'full' | 'side'
export type PlateTone = 'default' | 'accent' | 'verified' | 'info' | 'muted'
export type PlateKind = 'timeline' | 'chart' | 'flow' | 'exercise'

export type TimelineOrientation = 'auto' | 'horizontal' | 'vertical'
export type ChartType = 'bar' | 'horizontal-bar' | 'stacked-bar' | 'line'
export type FlowLayout = 'linear' | 'layered' | 'cause-effect' | 'cycle' | 'matrix-2x2'
export type FlowDirection = 'LR' | 'TB'
export type ExerciseVariant = 'matching' | 'sequence-boxes' | 'venn-2' | 'word-bank'

export interface PlateHeaderFields {
  readonly title: string
  readonly subtitle?: string
  readonly caption?: string
  readonly size?: PlateSize
}

export interface TimelineSpec extends PlateHeaderFields {
  readonly kind: 'timeline'
  readonly events: readonly string[]
  readonly orientation?: TimelineOrientation
  readonly eraBands?: readonly string[]
}

export interface ChartSpec extends PlateHeaderFields {
  readonly kind: 'chart'
  readonly chartType: ChartType
  readonly xLabels: readonly string[]
  readonly series: readonly string[]
  readonly yLabel?: string
  readonly unit?: string
  readonly yMin?: number
  readonly yMax?: number
  readonly goalValue?: number
  readonly goalLabel?: string
  readonly showValues?: boolean
}

export interface FlowSpec extends PlateHeaderFields {
  readonly kind: 'flow'
  readonly layout: FlowLayout
  readonly direction?: FlowDirection
  readonly nodes: readonly string[]
  readonly edges?: readonly string[]
  readonly axisLabels?: readonly string[]
}

export interface ExerciseSpec extends PlateHeaderFields {
  readonly kind: 'exercise'
  readonly variant: ExerciseVariant
  readonly instruction?: string
  readonly items?: readonly string[]
  readonly columnTitles?: readonly string[]
  readonly writeLines?: number
  readonly density?: 'normal' | 'compact'
  readonly shuffle?: boolean
  readonly showSolution?: boolean
  readonly seedKey?: string
}

export type PlateSpec = TimelineSpec | ChartSpec | FlowSpec | ExerciseSpec

export interface PlateMountLink {
  readonly packetId: string
  readonly assetId: string
  readonly path: string
  readonly mountedAt: string
}

export interface PlateRecord {
  readonly id: string
  readonly kind: PlateKind
  readonly title: string
  readonly size: PlateSize
  readonly widthPx: number
  readonly heightPx: number
  readonly bytesSha256: string
  readonly spec: PlateSpec
  readonly createdAt: string
  readonly updatedAt: string
  readonly mountedIn: readonly PlateMountLink[]
}

export interface CompiledPlate {
  readonly svg: string
  readonly widthPx: number
  readonly heightPx: number
  readonly title: string
  readonly size: PlateSize
  readonly kind: PlateKind
}

export interface PlateStagedReceipt {
  readonly packetId: string
  readonly assetId: string
  readonly path: string
}

export interface PlateRenderReceipt {
  readonly ok: true
  readonly plateId: string
  readonly kind: PlateKind
  readonly title: string
  readonly size: PlateSize
  readonly widthPx: number
  readonly heightPx: number
  readonly bytesSha256: string
  readonly staged: PlateStagedReceipt | null
  readonly recommendedSlot: {
    readonly mode: 'media-below' | 'media-right'
    readonly asset: { readonly id: string; readonly path: string; readonly alt: string }
  } | null
  readonly recommendedBlock: {
    readonly type: 'prose'
    readonly body: string
    readonly slot: {
      readonly mode: 'media-below' | 'media-right'
      readonly asset: { readonly id: string; readonly path: string; readonly alt: string }
    }
  } | null
}

export interface PlateErrorReceipt {
  readonly ok: false
  readonly code: PlateErrorCode | string
  readonly message: string
}

export type PlateReceipt = PlateRenderReceipt | PlateErrorReceipt

export const PLATE_ID_RE = /^plt-[0-9a-f]{8}$/
export const WIDTH_FULL = 680
export const WIDTH_SIDE = 260
export const MIN_SVG_DIM = 80
