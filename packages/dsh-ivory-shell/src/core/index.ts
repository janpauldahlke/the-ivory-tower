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

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
