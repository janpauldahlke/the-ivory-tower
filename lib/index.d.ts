/**
 * The Ivory Tower — Canonical Cross-Module Cordis Seam Contracts & Studio Manifest (`v0.3.0`).
 */

export declare const NAME = 'the-ivory-tower'
export declare const VERSION = '0.3.0'

export type StudioOrganLayer = 'shell' | 'control' | 'craft' | 'knowledge' | 'compliance'

export interface StudioOrganDescriptor {
  readonly name: string
  readonly version: string
  readonly layer: StudioOrganLayer
  readonly serviceKey: string | null
  readonly description: string
}

export interface StudioExternalPluginDescriptor {
  readonly name: string
  readonly spec: string
  readonly layer: StudioOrganLayer
  readonly license: string
  readonly defaultConfig: Readonly<Record<string, unknown>>
  readonly description: string
}

export interface StudioUmbrellaProbe {
  readonly ok: true
  readonly name: typeof NAME
  readonly version: typeof VERSION
  readonly organCount: number
  readonly organs: readonly string[]
}

export declare const STUDIO_TOOL_CATEGORIES: readonly StudioToolCategory[]
export declare const STUDIO_MODES: readonly RegisseurMode[]
export declare const STUDIO_ORGANS: readonly StudioOrganDescriptor[]
export declare const STUDIO_EXTERNAL_PLUGINS: readonly StudioExternalPluginDescriptor[]

export declare function getStudioOrgan(packageName: string): StudioOrganDescriptor | null
export declare function isValidStudioTailToolSchema(schema: unknown): schema is StudioTailToolSchema
export declare function probeStudioUmbrella(): StudioUmbrellaProbe

// ═══════════════════════════════════════════════════════════════════════════
// 1. Universal Long-Tail Tool Seam (Consumed Inward by `dsh-regisseur`)
// ═══════════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════════
// 2. `ctx.galley` Seam (`dsh-galley@0.2.7+`)
// ═══════════════════════════════════════════════════════════════════════════

export interface SourceProvenanceLike {
  readonly sourceId: string
  readonly passageId?: string
  readonly quoteSha256?: string
  readonly citation?: string
  readonly locator?: string
  readonly mode?: 'verbatim' | 'adapted'
}

export interface GalleyResolvedPassageLike {
  readonly passageId: string
  readonly sourceId: string
  readonly body: string
  readonly quoteSha256: string
  readonly citation?: string
  readonly locator?: string
}

export type GalleyInlineLike =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'strong'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'emph'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'code'; readonly v: string }
  | { readonly t: 'cloze'; readonly hint?: string }
  | { readonly t: 'math'; readonly v: string }
  | { readonly t: 'newline' }

export interface GalleyBlockSlotLike {
  readonly mode: 'full' | 'media-right' | 'media-left' | 'media-below' | 'two-column' | 'card-grid'
  readonly asset?: {
    readonly id: string
    readonly path: string
    readonly alt: string
    readonly widthCm?: number
  }
  readonly columns?: 2 | 3 | 4
  readonly cardHeightCm?: number
}

export interface GalleyBlockLike {
  readonly id: string
  readonly type: 'header' | 'heading' | 'prose' | 'source_text' | 'task' | 'table' | 'callout' | 'answer'
  readonly hash: string
  readonly origin: 'human' | 'agent'
  readonly body?: readonly GalleyInlineLike[]
  readonly title?: string
  readonly pageBreakBefore?: boolean
  readonly slot?: GalleyBlockSlotLike
  readonly provenance?: SourceProvenanceLike
  readonly stale?: { readonly state: string; readonly origin: string; readonly sinceHash: string } | null
}

export interface GalleyAnnotationLike {
  readonly id: string
  readonly blockId: string
  readonly author: 'human' | 'agent'
  readonly body: readonly GalleyInlineLike[]
  readonly provenance?: SourceProvenanceLike
  readonly resolved: boolean
  readonly createdAtRev: number
}

export interface GalleyAssetMetaLike {
  readonly id: string
  readonly path: string
  readonly bytesSha256: string
  readonly mimeType: string
  readonly widthPx?: number
  readonly heightPx?: number
}

export interface GalleySheetLike {
  readonly id: string
  readonly title: string
  readonly geometry: {
    readonly paper: 'a4' | 'letter'
    readonly orientation?: 'portrait' | 'landscape'
    readonly targetPages?: number
  }
  readonly blocks: readonly GalleyBlockLike[]
}

export interface GalleyPacketLike {
  readonly id: string
  readonly template: string
  readonly title: string
  readonly locale?: 'en' | 'de'
  readonly colophon?: boolean | string
  readonly reviewMode?: 'auto' | 'review'
  readonly rev: number
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, GalleySheetLike>>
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

export type GalleyPreflightCheckFn = (
  packet: GalleyPacketLike,
  cwd: string,
) => GalleyPreflightWarningLike[]

export interface GalleyStoreLike {
  list(): ReadonlyArray<{ readonly id: string; readonly title: string; readonly rev: number; readonly updatedAt: string }>
  load(packetId: string): GalleyPacketLike | null
  listAnnotations?(packetId: string, blockId?: string): readonly GalleyAnnotationLike[]
  listProposals?(packetId: string): ReadonlyArray<{ readonly id: string; readonly status: string }>
  addAsset?(packetId: string, meta: GalleyAssetMetaLike, bytes: Uint8Array, opts?: { bumpRev?: boolean }): GalleyAssetMetaLike
  readAsset?(packetId: string, assetId: string): Uint8Array | null
  removeAsset?(packetId: string, assetId: string, opts?: { bumpRev?: boolean }): boolean
  setReviewMode?(packetId: string, mode: 'auto' | 'review', actor?: 'human' | 'agent'): GalleyPacketLike
}

export interface GalleyStageMediaInputLike {
  readonly cwd?: string
  readonly sessionId?: string
  readonly packetId?: string
  readonly assetId?: string
  readonly bytes: Uint8Array
  readonly mimeType: string
  readonly title: string
  readonly caption?: string
  readonly slotMode?: 'media-below' | 'media-right' | 'media-left'
  readonly provenance?: SourceProvenanceLike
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
    readonly provenance?: SourceProvenanceLike
  }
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
  listTemplates(cwd?: string): ReadonlyArray<{
    readonly id: string
    readonly title: string
    readonly description?: string
    readonly locale?: 'en' | 'de'
    readonly source?: 'builtin' | 'plugin' | 'workspace'
  }>
  registerPreflight(id: string, check: GalleyPreflightCheckFn): () => void
  runPreflight?(
    packet: GalleyPacketLike,
    proofs?: Readonly<Record<string, { readonly overflowLinesOnLastPage?: number } | null>>,
    cwd?: string,
  ): GalleyPreflightWarningLike[]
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
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
  getPacketSessionId?(cwd: string | undefined, packetId: string): string | null
  setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: string): void
  getSessionExportFolder?(cwd: string | undefined, sessionId: string): string | null
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. `ctx.ivoryShell` Seam (`dsh-ivory-shell@0.1.2+`)
// ═══════════════════════════════════════════════════════════════════════════

export interface CompanionShelfItemLike {
  readonly id: string
  readonly section: 'sources' | 'unit-plan' | 'custom'
  readonly label: { readonly en: string; readonly de?: string }
  readonly badge?: string | number
  readonly rightTabKind?: string
  readonly starterPrompt?: string
}

export interface StarterTaskCardLike {
  readonly id: string
  readonly title: { readonly en: string; readonly de?: string }
  readonly description: { readonly en: string; readonly de?: string }
  readonly prompt: { readonly en: string; readonly de?: string }
  readonly templateId?: string
  readonly order?: number
}

export interface StudioLeafControlLike {
  readonly kind: 'select' | 'toggle'
  readonly endpoint: string
  readonly field: string
  readonly valueKey: string
  readonly options: ReadonlyArray<{
    readonly value: string | boolean
    readonly label?: { readonly en: string; readonly de?: string }
    readonly labelKey?: string
  }>
}

export interface StudioLeafDescriptorLike {
  readonly id: string
  readonly group: 'spine' | 'leaf'
  readonly label?: { readonly en: string; readonly de?: string }
  readonly labelKey?: string
  readonly description?: { readonly en: string; readonly de?: string }
  readonly descriptionKey?: string
  readonly healthEndpoint: string
  readonly tabKind?: string | null
  readonly backgroundOnly?: boolean
  readonly control?: StudioLeafControlLike | null
  readonly summaryFields?: readonly string[]
}

export interface IvoryShellServiceLike {
  getCoursesRoot(): string
  listCourses(): ReadonlyArray<{
    readonly slug: string
    readonly title: string
    readonly path: string
    readonly createdAt: string
    readonly updatedAt: string
  }>
  ensureCourse(input: { title: string; slug?: string }): Promise<{
    readonly course: { readonly slug: string; readonly title: string; readonly path: string }
    readonly workspaceId?: string
    readonly created: boolean
  }>
  registerShelfItem(item: CompanionShelfItemLike): () => void
  registerTaskCard(card: StarterTaskCardLike): () => void
  registerLeaf(descriptor: StudioLeafDescriptorLike): () => void
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. `ctx.fundus` Seam (`dsh-fundus@0.1.5+`)
// ═══════════════════════════════════════════════════════════════════════════

export type FundusSearchKind = 'all' | 'passage' | 'source' | 'media'
export type FundusSourceKind = 'markdown' | 'text' | 'json-pack' | 'web-mission' | 'media' | 'docx' | 'odt' | 'pdf'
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
    readonly bytes: Uint8Array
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

// ═══════════════════════════════════════════════════════════════════════════
// 5. `ctx.plates` Seam (`dsh-plates@0.1.3+`)
// ═══════════════════════════════════════════════════════════════════════════

export type PlateKind = 'timeline' | 'chart' | 'flow' | 'exercise'
export type PlateSize = 'full' | 'side'

export interface CompiledPlateLike {
  readonly svg: string
  readonly widthPx: number
  readonly heightPx: number
  readonly title: string
  readonly size: PlateSize
  readonly kind: PlateKind
}

export interface PlateRecordLike {
  readonly id: string
  readonly kind: PlateKind
  readonly title: string
  readonly size: PlateSize
  readonly widthPx: number
  readonly heightPx: number
  readonly bytesSha256: string
  readonly createdAt: string
  readonly updatedAt: string
  readonly mountedIn: ReadonlyArray<{
    readonly packetId: string
    readonly assetId: string
    readonly path: string
    readonly mountedAt: string
  }>
}

export interface PlatesServiceLike extends StudioTailToolProvider {
  readonly category: 'plates'
  renderPlate(spec: Record<string, unknown>): CompiledPlateLike
  getStore(cwd?: string): {
    readonly cwd: string
    list(): readonly PlateRecordLike[]
    readSvg(plateId: string): string | null
    runHousekeeping(opts?: {
      nowMs?: number
      galley?: GalleyServiceLike
      protectId?: string
      dryRun?: boolean
    }): {
      readonly removedPlates: readonly string[]
      readonly removedOrphanFiles: number
      readonly prunedMountLinks: number
      readonly dryRun?: boolean
    }
  }
  checkPlatesLayout(packet: GalleyPacketLike, cwd: string): GalleyPreflightWarningLike[]
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. `ctx.regisseur` Seam (`dsh-regisseur@0.1.2+`)
// ═══════════════════════════════════════════════════════════════════════════

export type RegisseurMode = 'plan' | 'build' | 'review'
export type RegisseurLock = 'auto' | 'human'

export interface StudioBriefLike {
  readonly goal: string
  readonly audience: string
  readonly constraints: readonly string[]
  readonly decisions: readonly string[]
  readonly pinnedRefs: readonly string[]
  readonly openQuestions: readonly string[]
}

export interface SessionRegisseurRecordLike {
  readonly sessionId: string
  readonly mode: RegisseurMode
  readonly lockedBy: RegisseurLock
  readonly briefRev: number
  readonly brief: StudioBriefLike
  readonly createdAt: string
  readonly updatedAt: string
}

export interface RegisseurLiveActivityLike {
  readonly organ: 'web-missions' | 'fundus' | 'plates' | 'galley'
  readonly tool: string
  readonly label: string
  readonly targetId?: string
  readonly stepCount: number
  readonly updatedAt: string
}

export interface RegisseurServiceLike {
  registerTailProvider(id: string, provider: StudioTailToolProvider): () => void
  registerHousekeeper(
    id: string,
    fn: (
      cwd: string,
      opts?: { dryRun?: boolean },
    ) => Promise<Record<string, unknown>> | Record<string, unknown>,
  ): () => void
  getSessionState(cwd: string | undefined, sessionId: string): SessionRegisseurRecordLike
  getLiveActivity?(sessionId: string): RegisseurLiveActivityLike | null
  setSessionMode(
    cwd: string | undefined,
    sessionId: string,
    mode: RegisseurMode,
    lock?: RegisseurLock,
  ): SessionRegisseurRecordLike
  sweep(
    cwd: string,
    opts?: { dryRun?: boolean },
  ): Promise<{ readonly ok: true; readonly results: Record<string, unknown> }>
  getMetrics(): {
    readonly findCalls: number
    readonly callDispatches: number
    readonly schemaRejections: number
    readonly guardDenials: number
    readonly repairSteers: number
    readonly avgFindMs: number
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. `ctx.morgue` Seam (`dsh-morgue@0.1.0+` — Headless Compliance & Replay)
// ═══════════════════════════════════════════════════════════════════════════

export type MorgueActionType =
  | 'PACKET_OPENED'
  | 'PACKET_UPDATED'
  | 'BLOCK_COMMITTED'
  | 'PROPOSAL_STAGED'
  | 'PROPOSAL_ACCEPTED'
  | 'PROPOSAL_REJECTED'
  | 'ANNOTATION_ADDED'
  | 'ANNOTATION_EDITED'
  | 'ANNOTATION_REMOVED'
  | 'ANNOTATION_APPROVED'
  | 'ANNOTATION_REOPENED'
  | 'QUOTE_VERIFIED'
  | 'QUOTE_DRIFT_FLAGGED'
  | 'MISSION_VERIFIED'
  | 'GUARD_BLOCKED'
  | 'COLOPHON_UPDATED'
  | 'SHEET_UPDATED'
  | 'HISTORY_STEPPED'
  | 'ASSET_STAGED'
  | 'DOCUMENT_EXPORTED'
  | 'ATTACHMENT_ADMITTED'

export interface MorgueCausalRefLike {
  readonly course: string
  readonly sessionId?: string
  readonly turn?: number
  readonly packetId?: string
  readonly rev?: number
  readonly sheetId?: string
  readonly blockId?: string
  readonly proposalId?: string
  readonly annotationId?: string
  readonly sourceId?: string
  readonly missionId?: string
}

export interface MorgueActionDraftLike {
  readonly ts?: string
  readonly type: MorgueActionType
  readonly actor: 'human' | 'agent' | 'system'
  readonly ref?: Partial<MorgueCausalRefLike>
  readonly payload?: Readonly<Record<string, unknown>>
}

export interface MorgueEnvelopeLike {
  readonly action: {
    readonly seq: number
    readonly ts: string
    readonly type: MorgueActionType
    readonly actor: 'human' | 'agent' | 'system'
    readonly ref: MorgueCausalRefLike
    readonly payload: Readonly<Record<string, string | number | boolean | null>>
  }
  readonly prevSha256: string
  readonly entrySha256: string
}

export type MorgueChainVerificationLike =
  | { readonly ok: true; readonly entryCount: number; readonly headSha256: string }
  | { readonly ok: false; readonly entryCount: number; readonly brokenAtSeq: number; readonly reason: string }

export interface MorgueServiceLike extends StudioTailToolProvider {
  record(cwd: string, draft: MorgueActionDraftLike): MorgueEnvelopeLike | null
  verifyChain(cwd: string): MorgueChainVerificationLike
  replay(
    cwd: string,
    opts?: { readonly packetId?: string; readonly upToSeq?: number; readonly upToRev?: number },
  ): Record<string, unknown>
  issueCertificate(
    cwd: string,
    opts?: {
      readonly packetId?: string
      readonly upToSeq?: number
      readonly upToRev?: number
      readonly locale?: 'de' | 'en'
      readonly now?: string
    },
  ): {
    readonly schemaVersion: 'morgue-certificate/v1'
    readonly generatedAt: string
    readonly course: string
    readonly ledgerPath: string
    readonly chain: MorgueChainVerificationLike
    readonly projection: Record<string, unknown>
    readonly markdown: string
  }
}
