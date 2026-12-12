/**
 * dsh-fundus — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import { PLUGIN, VERSION, type HealthProbe } from '../shared/types.ts'
import { resolveFundusConfig } from './config.ts'
import { openFundusVault, FundusVault } from './vault.ts'

export { PLUGIN, VERSION }
export type { HealthProbe }
export { resolveFundusConfig } from './config.ts'
export { BlobStore, sha256Hex } from './blobs.ts'
export {
  canonicalizeQuote,
  computeQuoteSha256,
  galleyInlinesToText,
  verifyQuote,
} from './quotes.ts'
export { chunkTextIntoPassages, preprocessWikiText } from './chunker.ts'
export { sniffMedia } from './media.ts'
export {
  sanitizeFts5Query,
  isBrowseQuery,
  substringFallbackTokens,
  escapeLikePattern,
  likeContainsPattern,
  MIN_SUBSTRING_TOKEN_LEN,
} from './search.ts'
export {
  attachmentStoreRoots,
  defaultDshHome,
  isAttachmentStorePath,
  listMissionIds,
  listUnimportedMissions,
  loadMissionPages,
  resolveDshHome,
  resolveMissionsRoot,
  resolveUserPath,
  shouldIngestPage,
} from './missions.ts'
export {
  decodeXmlEntities,
  extractDocxMarkdown,
  extractOdtMarkdown,
  extractOfficeOrPdfText,
  extractPdfText,
  FundusPdfNoTextLayerError,
  FundusZipGuardError,
  parseZipEntries,
  inflateZipEntry,
} from './officePdfExtract.ts'
export { FundusVault, openFundusVault } from './vault.ts'
export {
  classifySourceType,
  matchesTypeFilter,
  formatKindBadge,
  cleanDisplaySnippet,
  formatHumanSize,
  formatTagLabel,
  isWorkspaceMatchingTag,
  matchesTagFilter,
  groupSearchRowsBySource,
  sortLibraryItems,
  orderTagFacets,
  formatHealthSummary,
} from './libraryViewModel.ts'
export type {
  LibraryTypeFilter,
  LibrarySortKey,
  LibraryTagMode,
  LibraryMatchedPassage,
  LibraryItem,
  TagFacet,
  RawSearchHitForGrouping,
  GroupedSourceMatches,
} from './libraryViewModel.ts'

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}

export function createVaultFromEnv(
  rawConfig?: Record<string, unknown>,
  env: NodeJS.ProcessEnv = process.env,
): FundusVault {
  return openFundusVault(resolveFundusConfig(rawConfig, env))
}
