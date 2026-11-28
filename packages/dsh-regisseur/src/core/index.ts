/**
 * dsh-regisseur — Hermetic Core Barrel (`lib/core.mjs`).
 * Strictly zero `@deepseek-ai/*` runtime imports; runnable directly under `node --test`.
 */
import {
  API_ROUTES,
  PLUGIN,
  VERSION,
  type AlmanacServiceLike,
  type ApiErrorPayload,
  type FundusQuoteVerification,
  type FundusServiceLike,
  type GalleyAnnotationLike,
  type GalleyAssetMetaLike,
  type GalleyBlockLike,
  type GalleyBlockSlotLike,
  type GalleyInlineLike,
  type GalleyPacketLike,
  type GalleyPreflightCheckFn,
  type GalleyPreflightWarningLike,
  type GalleyServiceLike,
  type GalleySheetLike,
  type GalleyStoreLike,
  type HealthPayload,
  type HealthProbe,
  type ModeUpdatePayload,
  type PlateRecordLike,
  type PlatesServiceLike,
  type RegisseurConfig,
  type RegisseurErrorCode,
  type RegisseurHousekeeperFn,
  type RegisseurLock,
  type RegisseurMetrics,
  type RegisseurMode,
  type RegisseurService,
  type ResolvedRegisseurConfig,
  type SessionRegisseurRecord,
  type SourceProvenanceLike,
  type StatePayload,
  type StudioBrief,
  type StudioTailToolDescriptor,
  type StudioTailToolExecContext,
  type StudioTailToolPropertySchema,
  type StudioTailToolProvider,
  type StudioTailToolSchema,
  type StudioToolCategory,
  type SweepPayload,
} from '../shared/types.ts'

export {
  DE_MESSAGES,
  EN_MESSAGES,
  normalizeLocale,
  translate,
  type RegisseurLocale,
  type RegisseurMessageKey,
} from '../shared/i18n.ts'

export { resolveRegisseurConfig } from './config.ts'

export {
  BM25_B,
  BM25_K1,
  Bm25ToolCatalog,
  expandQueryTokens,
  tokenizeBm25,
  type FindTailToolsOptions,
  type FindTailToolsResult,
  type StudioTailToolHit,
} from './bm25.ts'

export { validateTailToolArgs, type TailToolValidationResult } from './validator.ts'

export {
  FSHIELD_DENIAL_MESSAGE,
  MAX_COMPASS_CHARS,
  PLAN_DENIAL_MESSAGE,
  REVIEW_DENIAL_MESSAGE,
  checkFilesystemGuard,
  checkModeGuard,
  checkTailCategoryGuard,
  flattenGalleyInlines,
  formatRepairSteerPrompt,
  formatStudioCompass,
  isBriefEmpty,
  type FormatCompassInput,
  type RepairIssue,
} from './policy.ts'

export {
  EMPTY_BRIEF,
  HousekeeperRegistry,
  RegisseurStore,
  type BriefPatchInput,
  type SetModeResult,
} from './store.ts'

export { API_ROUTES, PLUGIN, VERSION }

export type {
  AlmanacServiceLike,
  ApiErrorPayload,
  FundusQuoteVerification,
  FundusServiceLike,
  GalleyAnnotationLike,
  GalleyAssetMetaLike,
  GalleyBlockLike,
  GalleyBlockSlotLike,
  GalleyInlineLike,
  GalleyPacketLike,
  GalleyPreflightCheckFn,
  GalleyPreflightWarningLike,
  GalleyServiceLike,
  GalleySheetLike,
  GalleyStoreLike,
  HealthPayload,
  HealthProbe,
  ModeUpdatePayload,
  PlateRecordLike,
  PlatesServiceLike,
  RegisseurConfig,
  RegisseurErrorCode,
  RegisseurHousekeeperFn,
  RegisseurLock,
  RegisseurMetrics,
  RegisseurMode,
  RegisseurService,
  ResolvedRegisseurConfig,
  SessionRegisseurRecord,
  SourceProvenanceLike,
  StatePayload,
  StudioBrief,
  StudioTailToolDescriptor,
  StudioTailToolExecContext,
  StudioTailToolPropertySchema,
  StudioTailToolProvider,
  StudioTailToolSchema,
  StudioToolCategory,
  SweepPayload,
}

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
