/**
 * dsh-compaction-studio — Cordis host face.
 *
 * Mounts alongside `@deepseek-ai/dsh-compaction-basic` and intercepts `llm/stream`
 * globally (`{ global: true }`) strictly when `options.purpose === 'compaction'`.
 */
import type { Context } from '@deepseek-ai/cordis'
import {
  COMPACTION_SUMMARY_MARKER,
  DEFAULT_STUDIO_CONFIG,
  LANGUAGE_RULE_LINES,
  PLUGIN,
  SECTION_HEADINGS,
  VERSION,
  buildFrozenCompactionUserMessage,
  buildStudioCompactionInstruction,
  createCompactionStreamHandler,
  isCompactionInstructionMessage,
  probeHealth,
  resolveStudioConfig,
  rewriteCompactionOptions,
  type CompactionStreamHandlerInit,
  type CompactionStreamListener,
  type CompactionUserMessage,
  type GenerateOptionsLike,
  type HealthProbe,
  type LanguagePolicy,
  type LlmRuntimeLike,
  type RequestMessageLike,
  type ResolvedStudioCompactionConfig,
  type StudioCompactionConfig,
} from '../core/index.ts'

export const name = PLUGIN
export const inject: string[] = ['llm']

export {
  COMPACTION_SUMMARY_MARKER,
  DEFAULT_STUDIO_CONFIG,
  LANGUAGE_RULE_LINES,
  PLUGIN,
  SECTION_HEADINGS,
  VERSION,
  buildFrozenCompactionUserMessage,
  buildStudioCompactionInstruction,
  createCompactionStreamHandler,
  isCompactionInstructionMessage,
  probeHealth,
  resolveStudioConfig,
  rewriteCompactionOptions,
}

export type {
  CompactionStreamHandlerInit,
  CompactionStreamListener,
  CompactionUserMessage,
  GenerateOptionsLike,
  HealthProbe,
  LanguagePolicy,
  LlmRuntimeLike,
  RequestMessageLike,
  ResolvedStudioCompactionConfig,
  StudioCompactionConfig,
}

export function apply(ctx: Context, rawConfig?: StudioCompactionConfig): void {
  const config = resolveStudioConfig(rawConfig)

  const handler = createCompactionStreamHandler({
    config,
    getRuntime: () =>
      ctx.llm && typeof ctx.llm.stream === 'function'
        ? (ctx.llm as LlmRuntimeLike)
        : undefined,
    onWarn: (message: string) => {
      try {
        ctx.logger?.(PLUGIN)?.warn?.('[%s] %s', PLUGIN, message)
      } catch {
        /* logging must never throw */
      }
    },
  })

  const dispose = ctx.on('llm/stream', handler, { global: true })
  ctx.effect(() => dispose, 'dsh-compaction-studio: llm/stream')

  try {
    ctx.logger?.(PLUGIN)?.debug?.(
      '%s@%s mounted (enabled=%s, languagePolicy=%s, extraRules=%d)',
      PLUGIN,
      VERSION,
      config.enabled,
      config.languagePolicy,
      config.extraPreserveRules.length,
    )
  } catch {
    /* never throw from logger */
  }
}
