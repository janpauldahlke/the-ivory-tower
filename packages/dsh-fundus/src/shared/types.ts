/**
 * dsh-fundus — shared constants & public type authority.
 * Mirror of agent/STUDIO_CONTRACTS.d.ts seams needed by this brick (never import agent/).
 */

export const PLUGIN = 'dsh-fundus'
export const VERSION = '0.2.0'

export interface HealthProbe {
  ok: true
  plugin: typeof PLUGIN
  version: string
}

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

export interface SourceProvenanceLike {
  readonly sourceId: string
  readonly quoteSha256?: string
  readonly citation?: string
  readonly locator?: string
  readonly mode?: 'verbatim' | 'adapted'
}

export type GalleyInlineLike =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'strong'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'emph'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'code'; readonly v: string }
  | { readonly t: 'cloze'; readonly hint?: string }
  | { readonly t: 'math'; readonly v: string }
  | { readonly t: 'newline' }

export interface GalleyBlockLike {
  readonly id: string
  readonly type: string
  readonly body?: readonly GalleyInlineLike[]
  readonly provenance?: SourceProvenanceLike
  readonly [key: string]: unknown
}

export interface GalleyPacketLike {
  readonly id: string
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<
    Record<
      string,
      {
        readonly id: string
        readonly title: string
        readonly blocks: readonly GalleyBlockLike[]
      }
    >
  >
  readonly [key: string]: unknown
}

export interface GalleyPreflightWarningLike {
  readonly code: string
  readonly severity: 'info' | 'warn' | 'error'
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export interface GalleyAssetMetaLike {
  readonly id: string
  readonly path: string
  readonly bytesSha256: string
  readonly mimeType: string
  readonly widthPx?: number
  readonly heightPx?: number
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
  readonly provenance?: SourceProvenanceLike
  readonly insertBlock?: boolean
  readonly sheetId?: string
  readonly beforeId?: string
  readonly afterId?: string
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
    readonly provenance?: SourceProvenanceLike
  }
}

export interface GalleyResolvedPassageLike {
  readonly passageId: string
  readonly sourceId: string
  readonly body: string
  readonly quoteSha256: string
  readonly citation?: string
  readonly locator?: string
  readonly title?: string
}

export interface GalleyInsertBlockInputLike {
  readonly cwd?: string
  readonly sessionId?: string
  readonly packetId?: string
  readonly sheetId?: string
  readonly beforeId?: string
  readonly afterId?: string
  readonly actor?: 'agent' | 'human'
  readonly block: Readonly<Record<string, unknown>> & { readonly type: string }
}

export type GalleyInsertBlockReceiptLike =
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

export interface GalleyServiceLike {
  registerPreflight(
    id: string,
    check: (packet: GalleyPacketLike, cwd: string) => GalleyPreflightWarningLike[],
  ): () => void
  stageMedia?(
    input: GalleyStageMediaInputLike,
  ): Promise<GalleyStagedMediaReceiptLike> | GalleyStagedMediaReceiptLike
  insertBlock?(
    input: GalleyInsertBlockInputLike,
  ): Promise<GalleyInsertBlockReceiptLike> | GalleyInsertBlockReceiptLike
  registerAssetResolver?(
    prefix: string,
    fn: (
      assetOrRefId: string,
      ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
    ) => Promise<GalleyStagedMediaReceiptLike | null> | GalleyStagedMediaReceiptLike | null,
  ): () => void
  registerPassageResolver?(
    prefix: string,
    fn: (
      passageId: string,
      ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
    ) => Promise<GalleyResolvedPassageLike | null> | GalleyResolvedPassageLike | null,
  ): () => void
  getSessionPacketId?(cwd: string | undefined, sessionId: string): string | null
  getStore(cwd?: string): {
    getActivePacket?(): string | null
    load?(packetId: string): (GalleyPacketLike & {
      readonly assets?: Readonly<Record<string, GalleyAssetMetaLike>>
      readonly nextAssetSeq?: number
    }) | null
    addAsset?(
      packetId: string,
      meta: GalleyAssetMetaLike,
      bytes: Buffer,
      opts?: { bumpRev?: boolean },
    ): GalleyAssetMetaLike
    listAnnotations?(packetId: string): ReadonlyArray<{
      readonly id: string
      readonly blockId: string
      readonly body: readonly GalleyInlineLike[]
      readonly provenance?: SourceProvenanceLike
      readonly resolved: boolean
    }>
  }
}

export interface CompanionShelfItemLike {
  readonly id: string
  readonly section: 'sources' | 'unit-plan' | 'custom'
  readonly label: { readonly en: string; readonly de?: string }
  readonly badge?: string | number
  readonly rightTabKind?: string
  readonly starterPrompt?: string
}

export interface IvoryShellServiceLike {
  registerShelfItem(item: CompanionShelfItemLike): () => void
}

export type FundusSearchKind = 'all' | 'passage' | 'source' | 'media'
export type FundusSourceKind =
  | 'markdown'
  | 'text'
  | 'json-pack'
  | 'web-mission'
  | 'media'
  | 'docx'
  | 'odt'
  | 'pdf'
export type FundusVisionStatus = 'none' | 'pending' | 'done' | 'failed'

export interface FundusQuoteVerification {
  readonly ok: boolean
  readonly code:
    | 'VERIFIED_EXACT'
    | 'VERIFIED_EXCERPT'
    | 'VERIFIED_ADAPTED'
    | 'NON_FUNDUS_ID'
    | 'FUNDUS_UNKNOWN_SOURCE'
    | 'FUNDUS_QUOTE_DRIFT'
    | 'FUNDUS_HASH_MISMATCH'
  readonly sourceId: string
  readonly canonicalSha256: string
  readonly expectedSha256?: string
  readonly message?: string
}

export interface FundusVisionAdapter {
  readonly id: string
  describeMedia(input: {
    readonly bytes: Buffer
    readonly mimeType: string
    readonly filename?: string
    readonly hintTitle?: string
    readonly signal?: AbortSignal
  }): Promise<{
    readonly description: string
    readonly ocrText?: string
    readonly suggestedTags?: readonly string[]
    readonly model: string
  }>
}

export interface FundusAttachmentAdmissionInput {
  readonly cwd?: string
  readonly sessionId?: string
  readonly attachmentId: string
  readonly kind: 'file' | 'image'
  readonly filename: string
  readonly hostPath: string
  readonly mediaType?: string
  readonly bytes?: number
  /**
   * When true, allow hostPath outside the attachment store (workspace drops /
   * unit-test fixtures). Default false — only `$DSH_HOME/attachments/v1/…`
   * (and known Studio store roots) are admitted.
   */
  readonly allowWorkspacePath?: boolean
}

export interface FundusAttachmentAdmissionReceipt {
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly attachmentId: string
  readonly filename: string
  readonly sourceId?: string
  readonly sourceKind?: FundusSourceKind
  readonly sha256?: string
  readonly passageCount?: number
  readonly deduplicated?: boolean
}

export interface IvoryAttachmentAdmittedEvent {
  readonly timestamp: string
  readonly cwd: string
  readonly sessionId?: string
  readonly actor: 'human'
  readonly attachmentId: string
  readonly filename: string
  readonly kind: 'file' | 'image'
  readonly ok: boolean
  readonly sourceId?: string
  readonly sourceKind?: FundusSourceKind
  readonly sha256?: string
  readonly passageCount?: number
  readonly deduplicated?: boolean
  readonly errorCode?: string
  readonly errorMessage?: string
}

export interface FundusConfig {
  readonly enabled?: boolean
  readonly vaultDir?: string
  readonly maxPassageChars?: number
}

export interface FundusServiceLike extends StudioTailToolProvider {
  getVaultDir(): string
  getStats(): {
    readonly sources: number
    readonly passages: number
    readonly media: number
    readonly blobs: number
  }
  search(input: {
    readonly query: string
    readonly kind?: FundusSearchKind
    readonly tag?: string
    readonly language?: string
    readonly limit?: number
  }): Record<string, unknown>
  read(input: {
    readonly id: string
    readonly includePassages?: boolean
  }): Record<string, unknown>
  verifyQuote(input: {
    readonly text: string
    readonly provenance: SourceProvenanceLike
  }): FundusQuoteVerification
  admitAttachment?(input: FundusAttachmentAdmissionInput): FundusAttachmentAdmissionReceipt
  registerVisionAdapter?(adapter: FundusVisionAdapter): () => void
}

export interface WebMissionPageJson {
  readonly artifact_id: string
  readonly mission_id: string
  readonly url: string
  readonly finalUrl: string
  readonly normalized_url: string
  readonly status: number
  readonly contentType: string
  readonly title: string
  readonly content: string
  readonly fetchedAt: string
  readonly stored_at?: string
  readonly quality: 'full' | 'thin' | 'blocked'
  readonly qualitySignals?: readonly string[]
}
