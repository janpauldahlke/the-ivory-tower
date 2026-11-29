/**
 * Standalone entry (lib/discovery.mjs): the discovery core without cordis —
 * port + engines + tool logic + discovery store. Rebuilt as its own bundle
 * so the smoke can unit-test everything without the @deepseek-ai/* externals
 * (endpoint-health latch/metrics pattern).
 */
export {
  DEFAULT_LIMIT,
  DISCOVERY_ENGINES,
  DiscoveryEngineError,
  MAX_BROWSER39_MS,
  MAX_DISCOVERY_MS,
  MAX_LIMIT,
} from './discovery-port.ts'
export type {
  DiscoveryEngine,
  DiscoveryEngineKind,
  DiscoveryHit,
  DiscoveryPort,
  SearchOptions,
} from './discovery-port.ts'

export { createSearxngEngine, mapSearxngRow } from './engines/searxng.ts'
export type { SearxngEngineOptions } from './engines/searxng.ts'

export {
  createSerperEngine,
  mapSerperOrganic,
  DEFAULT_SERPER_ENDPOINT,
} from './engines/serper.ts'
export type { SerperEngineOptions } from './engines/serper.ts'

export {
  createHeuristicCategorizer,
  fitReceiptChars,
  RECEIPT_CHAR_BUDGET,
} from './categorizer.ts'
export type { CategorizeResult, CategorizedRow, Categorizer, DiscoveryFlag, DiscoveryLabel } from './categorizer.ts'

export { categorizeWithOptionalLlm, modeForEndpoint } from './llm-categorizer.ts'
export type { CategorizerMode, LlmCategorizerConfig } from './llm-categorizer.ts'

export {
  createBrowser39Engine,
  defaultRunner,
  mapSerpPage,
  unwrapSerpHref,
} from './engines/browser39.ts'
export type { Browser39CliResult, Browser39EngineOptions, Browser39Runner } from './engines/browser39.ts'

export {
  clampLimit,
  createDiscoveryPort,
  enginesFromConfig,
  runDiscoverySearch,
} from './discovery-tool.ts'
export type { BuildEnginesOptions, DiscoveryToolDeps, DiscoveryToolResult } from './discovery-tool.ts'

export {
  DISCOVERY_FILENAME,
  DiscoveryStoreError,
  discoveryPath,
  readDiscoveryFile,
  recordDiscovery,
} from './discovery-store.ts'
export type { DiscoveryFile, DiscoveryProvenance, DiscoveryUrlEntry } from './discovery-store.ts'

export {
  CONFIG_DIR,
  CONFIG_FILENAME,
  DEFAULT_BROWSER39_BIN,
  DEFAULT_CONFIG,
  DEFAULT_CATEGORIZER_ENDPOINT,
  DEFAULT_CATEGORIZER_MODEL,
  DEFAULT_CATEGORIZER_TIMEOUT_MS,
  DEFAULT_RECEIPT_CHAR_BUDGET,
  DEFAULT_SEARXNG_ENDPOINT,
  DiscoveryConfigError,
  configPath,
  enginesForConfig,
  llmConfigFrom,
  readDiscoveryConfig,
  resolveBrowser39Bin,
  resolveSerperApiKey,
} from './config.ts'
export type { Browser39Invocation, DiscoveryConfig, EnginePresence } from './config.ts'
