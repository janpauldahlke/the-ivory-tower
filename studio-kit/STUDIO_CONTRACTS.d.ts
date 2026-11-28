/**
 * The Ivory Tower — Canonical Cross-Organ Cordis Seam Contracts (`v0.1.0`)
 *
 * Symlinked into every brick at `agent/STUDIO_CONTRACTS.d.ts` from
 * `the-ivory-tower/studio-kit/STUDIO_CONTRACTS.d.ts` so Lanes 1–3 never grep `../`.
 *
 * PACKAGING / GIT RULE (READ FIRST):
 * Because `agent/` is gitignored and excluded from npm tarballs, NEVER `import`
 * from `../../agent/STUDIO_CONTRACTS.d.ts` inside `src/`. Instead, copy/mirror
 * the exact duck-typed `...Like` interfaces your brick provides or consumes into
 * your tracked `src/shared/types.ts` or `src/types.d.ts` (zero runtime imports).
 * Post-Wave-2 monorepo hygiene promotes this file to `@ivory-tower/contracts`.
 */

// ═══════════════════════════════════════════════════════════════════════════
// 1. Universal Long-Tail Tool Seam (Consumed Inward by `dsh-regisseur`)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Capability categories declared by foundation/craft/planning organs.
 * Organs NEVER reference Functional Gears (`sprechstunde | recherche | werkstatt | lektorat`);
 * `dsh-regisseur` maps `StudioToolCategory -> allowedGears` centrally.
 */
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

/**
 * Strict closed JSON Schema (`additionalProperties: false`, explicit `required`)
 * compatible with OpenRouter/OpenAI `strict: true` and `llama-server` GBNF.
 */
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
  /** Globally unique snake_case tool name (e.g. 'fundus_ingest', 'almanac_plan_unit', 'plates_render'). */
  readonly name: string
  /** Owning npm package name (e.g. 'dsh-fundus'). */
  readonly owner: string
  /** Gear-decoupled capability bucket. */
  readonly category: StudioToolCategory
  /** Concise English description surfaced by `studio_find_tool`. */
  readonly description: string
  /** Additional BM25 keywords/synonyms for `0 ms` discovery in `studio_find_tool`. */
  readonly searchTerms: readonly string[]
  /** Closed parameter schema validated before execution. */
  readonly parametersSchema: StudioTailToolSchema
  /** Deterministic handler; returns `{ ok: true, ... }` or `{ ok: false, code, message }` (never throws). */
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
// 2. `ctx.galley` Seam (`dsh-galley@0.2.1+`)
// ═══════════════════════════════════════════════════════════════════════════

export interface SourceProvenanceLike {
  readonly sourceId: string
  readonly quoteSha256?: string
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

/**
 * CRITICAL: `GalleyService.registerPreflight` invokes `check` SYNCHRONOUSLY
 * (`Array.isArray(check(packet, cwd))`). Never pass an `async` function!
 */
export type GalleyPreflightCheckFn = (
  packet: GalleyPacketLike,
  cwd: string,
) => GalleyPreflightWarningLike[]

export interface GalleyStoreLike {
  list(): ReadonlyArray<{ readonly id: string; readonly title: string; readonly rev: number; readonly updatedAt: string }>
  load(packetId: string): GalleyPacketLike | null
  listAnnotations?(packetId: string, blockId?: string): readonly GalleyAnnotationLike[]
  listProposals?(packetId: string): ReadonlyArray<{ readonly id: string; readonly status: string }>
  addAsset?(packetId: string, meta: GalleyAssetMetaLike, bytes: Buffer, opts?: { bumpRev?: boolean }): GalleyAssetMetaLike
  readAsset?(packetId: string, assetId: string): Buffer | null
  removeAsset?(packetId: string, assetId: string, opts?: { bumpRev?: boolean }): boolean
  setReviewMode?(packetId: string, mode: 'auto' | 'review', actor?: 'human' | 'agent'): GalleyPacketLike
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
  /** Ownership actor when `insertBlock: true` (`'agent'` default for tools; `'human'` for UI routes). */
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
  /**
   * Optional inward asset auto-staging seam (e.g. `'plt-'` from `dsh-plates`, `'src-'` from `dsh-fundus`)
   * so referencing an unmounted ID in `slot.asset.id` stages cleanly without breaking acyclic dependencies.
   */
  registerAssetResolver?(
    prefix: string,
    fn: (
      assetOrRefId: string,
      ctx: { readonly cwd: string; readonly packetId: string; readonly sessionId?: string },
    ) => Promise<GalleyStagedMediaReceiptLike | null> | GalleyStagedMediaReceiptLike | null,
  ): () => void
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
  setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: string): void
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. `ctx.ivoryShell` Seam (`dsh-ivory-shell@0.1.0+`)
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
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. `ctx.fundus` Seam (`dsh-fundus@0.1.0+`)
// ═══════════════════════════════════════════════════════════════════════════

export type FundusSearchKind = 'all' | 'passage' | 'source' | 'media'
export type FundusSourceKind = 'markdown' | 'text' | 'json-pack' | 'web-mission' | 'media'
export type FundusVisionStatus = 'none' | 'pending' | 'done' | 'failed'

export interface FundusQuoteVerification {
  readonly ok: boolean
  readonly code:
    | 'VERIFIED_EXACT'
    | 'VERIFIED_EXCERPT'
    | 'NON_FUNDUS_ID'
    | 'FUNDUS_UNKNOWN_SOURCE'
    | 'FUNDUS_QUOTE_DRIFT'
    | 'FUNDUS_HASH_MISMATCH'
  readonly sourceId: string
  readonly canonicalSha256: string
  readonly expectedSha256?: string
  readonly message?: string
}

/**
 * TODO(v0.2-vision): Optional VLM / OCR enricher seam for uploaded images,
 * historical scans, maps, and charts. `v0.1.0` persists the SQLite + FTS5
 * columns (`vision_status`, `vision_description`, `ocr_text`, `vision_model`)
 * with zero runtime VLM dependency.
 */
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
  /** TODO(v0.2-vision): Register an optional VLM media caption/OCR adapter. */
  registerVisionAdapter?(adapter: FundusVisionAdapter): () => void
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. `ctx.plates` Seam (`dsh-plates@0.1.0+`)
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
// 6. `ctx.regisseur` Seam (`dsh-regisseur@0.1.0+`)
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
