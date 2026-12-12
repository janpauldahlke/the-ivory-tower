/**
 * `dsh-ivory-shell` — hermetic core barrel (`./core` -> `lib/core.mjs`).
 * Zero `@deepseek-ai/*` runtime or type imports; directly testable via `node --test`.
 */
import { PLUGIN, VERSION, API_ROUTES, type HealthProbe } from '../shared/types.ts'

export { PLUGIN, VERSION, API_ROUTES }
export type {
  HealthProbe,
  ThemeTokenPair,
  IvoryShellConfig,
  ResolvedIvoryShellConfig,
  CourseMetadataFile,
  CourseRecord,
  DocumentStatusDot,
  LocalizedText,
  CompanionShelfItem,
  StarterTaskCard,
  DeskDocumentSummary,
  DeskSnapshotPayload,
  StatusPayload,
  CoursesListPayload,
  CourseCreatePayload,
  SelectPacketPayload,
  RevealFolderPayload,
  ReportIssuePayload,
  LeavesListPayload,
  LiveStageOrgan,
  LiveStageActivity,
  ApiErrorPayload,
  GalleyTemplateBlueprintLike,
  GalleyPacketSummaryLike,
  GalleyLoadedPacketLike,
  GalleyProposalLike,
  GalleyStoreLike,
  GalleyServiceLike,
  WorkspaceEntityLike,
  WorkspaceRegistryLike,
  IvoryShellService,
} from '../shared/types.ts'

export {
  EN_MESSAGES,
  DE_MESSAGES,
  IVORY_MESSAGES,
  STATUS_DOT_GLYPHS,
  normalizeLocale,
  formatMessage,
  translate,
  pickLocalized,
  type IvoryLocale,
  type IvoryMessageKey,
  type IvoryDictionary,
} from '../shared/i18n.ts'

export { DEFAULT_BRAND_TITLE, resolveIvoryShellConfig } from './config.ts'

export {
  COURSE_METADATA_FILENAME,
  MAX_COURSE_SLUG_LENGTH,
  CourseStoreError,
  slugifyCourseTitle,
  validateCourseSlug,
  CourseStore,
  type CourseStoreErrorCode,
} from './courses.ts'

export {
  BUILTIN_STARTER_CARDS,
  summarizeGalleyPacket,
  resolveStarterCards,
  buildDeskSnapshot,
  type BuildDeskSnapshotParams,
} from './desk.ts'

export { IVORY_PALETTE, IVORY_THEME_TOKENS, buildIvoryStylesheet } from './theme.ts'

export {
  DIAGNOSTICS_DIRNAME,
  MAX_PNG_BYTES,
  PNG_MAGIC,
  MAX_TRAJECTORY_EVENTS,
  DiagnosticError,
  redactSecrets,
  isValidPngBase64,
  sanitizeTrajectoryTail,
  collectTrajectoryTail,
  writeIssueReport,
  type DiagnosticErrorCode,
  type TrajectoryTailEvent,
  type WriteIssueReportInput,
  type WriteIssueReportResult,
} from './diagnostics.ts'

export {
  SUPPORT_EMAIL,
  GITHUB_NEW_ISSUE_URL,
  MAX_REPORT_LINK_CHARS,
  scrubReportText,
  buildGithubIssueUrl,
  buildSupportMailtoUrl,
  buildPlainReportText,
  type ReportLinkInput,
} from './reportLinks.ts'

export {
  CREATE_COURSE_SCHEMA,
  REPORT_ISSUE_SCHEMA,
  CREATE_COURSE_SEARCH_TERMS,
  REPORT_ISSUE_SEARCH_TERMS,
  NEXT_STEP_DE,
  NEXT_STEP_EN,
  createIvoryTailToolProvider,
  type IvoryTailToolDeps,
  type StudioTailToolProvider,
  type StudioTailToolDescriptor,
  type StudioTailToolSchema,
  type RegisseurServiceLike,
} from './tailTools.ts'

export { COURSE_SELECT_REFRESH_THROTTLE_MS, createThrottledFn } from './reactivity.ts'

export {
  DEFAULT_STUDIO_LEAVES,
  BOTANICAL_LEAF_PATH,
  BOTANICAL_VEIN_PATH,
  MINI_SPRIG_LEAF_PATH,
  MINI_SPRIG_VEIN_PATH,
  isSafeRelativeApiEndpoint,
  mergeStudioLeaves,
  resolveLeafLabel,
  parseObserverError,
  deriveLeafStatus,
  buildLeafSnapshot,
  summarizeLeaves,
  computeLeafBranchLayout,
  buildBotanicalTreeLayout,
  buildMiniSprigLayout,
  type StudioLeafControlOption,
  type StudioLeafControl,
  type StudioLeafDescriptor,
  type StudioLeafHealthStatus,
  type StudioLeafObserverError,
  type LeafProbeResult,
  type StudioLeafSnapshot,
  type StudioLeavesSummary,
  type LeafNodeLayout,
  type LeafBranchLayout,
  type BotanicalLeaflet,
  type BotanicalSpineNodeLayout,
  type BotanicalLeafNodeLayout,
  type BotanicalTreeLayout,
  type MiniSprigLeafLayout,
  type MiniSprigLayout,
} from './leaves.ts'

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
