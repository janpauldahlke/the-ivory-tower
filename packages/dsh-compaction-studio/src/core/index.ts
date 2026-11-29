/**
 * dsh-compaction-studio — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import {
  PLUGIN,
  VERSION,
  type CompactionStreamHandlerInit,
  type CompactionStreamListener,
  type CompactionUserMessage,
  type ContentPartLike,
  type GenerateOptionsLike,
  type HealthProbe,
  type LanguagePolicy,
  type LlmRuntimeLike,
  type RequestMessageLike,
  type ResolvedStudioCompactionConfig,
  type StreamChunkLike,
  type StreamNextFn,
  type StudioCompactionConfig,
  type TextContentPartLike,
} from '../shared/types.ts'

export { PLUGIN, VERSION }
export type {
  CompactionStreamHandlerInit,
  CompactionStreamListener,
  CompactionUserMessage,
  ContentPartLike,
  GenerateOptionsLike,
  HealthProbe,
  LanguagePolicy,
  LlmRuntimeLike,
  RequestMessageLike,
  ResolvedStudioCompactionConfig,
  StreamChunkLike,
  StreamNextFn,
  StudioCompactionConfig,
  TextContentPartLike,
}

export {
  DEFAULT_STUDIO_CONFIG,
  MAX_EXTRA_PRESERVE_RULES,
  MAX_EXTRA_RULE_LENGTH,
  MAX_EXTRA_RULES_TOTAL_LENGTH,
  VALID_LANGUAGE_POLICIES,
  resolveStudioConfig,
} from './config.ts'

export {
  LANGUAGE_RULE_LINES,
  SECTION_HEADINGS,
  buildStudioCompactionInstruction,
} from './prompt.ts'

export {
  COMPACTION_SUMMARY_MARKER,
  buildFrozenCompactionUserMessage,
  createCompactionStreamHandler,
  isCompactionInstructionMessage,
  rewriteCompactionOptions,
} from './interceptor.ts'

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
