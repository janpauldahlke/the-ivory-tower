/**
 * dsh-compaction-studio — zero-fork `llm/stream` compaction prompt interceptor.
 */
import type {
  CompactionStreamHandlerInit,
  CompactionStreamListener,
  CompactionUserMessage,
  ContentPartLike,
  GenerateOptionsLike,
  LlmRuntimeLike,
  RequestMessageLike,
  ResolvedStudioCompactionConfig,
  StreamChunkLike,
  StreamNextFn,
  StudioCompactionConfig,
  TextContentPartLike,
} from '../shared/types.ts'
import { resolveStudioConfig } from './config.ts'
import { buildStudioCompactionInstruction } from './prompt.ts'

export const COMPACTION_SUMMARY_MARKER = '<compacted-summary>'

/**
 * Create a deep-frozen replacement trailing `UserMessage` carrying the Studio compaction prompt.
 * Only freezes the message itself, its single-element `content` tuple, and its `{ type: 'text', text }` block.
 */
export function buildFrozenCompactionUserMessage(instructionText: string): CompactionUserMessage {
  const textPart: TextContentPartLike = Object.freeze({
    type: 'text',
    text: instructionText,
  })
  const content = Object.freeze([textPart] as const)
  return Object.freeze({
    role: 'user',
    content,
  })
}

/**
 * Verify that `message` matches `compaction-basic`'s trailing instruction `UserMessage`
 * (`role === 'user'`, `Array.isArray(content)`, concatenated text blocks contain `<compacted-summary>`).
 */
export function isCompactionInstructionMessage(message: unknown): message is RequestMessageLike {
  if (!message || typeof message !== 'object') {
    return false
  }
  const msg = message as RequestMessageLike
  if (msg.role !== 'user' || !Array.isArray(msg.content)) {
    return false
  }

  let concatenatedText = ''
  for (const part of msg.content) {
    if (
      part &&
      typeof part === 'object' &&
      (part as ContentPartLike).type === 'text' &&
      typeof (part as ContentPartLike).text === 'string'
    ) {
      concatenatedText += (part as ContentPartLike).text as string
    }
  }

  return concatenatedText.includes(COMPACTION_SUMMARY_MARKER)
}

function isFrozenCompactionMessage(value: unknown): value is CompactionUserMessage {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    (value as RequestMessageLike).role === 'user' &&
    Array.isArray((value as RequestMessageLike).content)
  )
}

/**
 * Construct a detached `GenerateOptionsLike` replacing ONLY `messages[messages.length - 1]`
 * with a deep-frozen Studio compaction `UserMessage`.
 *
 * Invariants:
 * - Returns `null` (fail-open) if `options.messages` is empty or the trailing message fails `isCompactionInstructionMessage`.
 * - Never mutates `options` or `options.messages`.
 * - Preserves `messages.slice(0, -1)` element references (`===`) and all top-level keys (`tools`, `signal`, etc.).
 * - Never recursively freezes `AbortSignal` or prefix messages (only shallow-freezes `rewrittenOptions` and `rewrittenOptions.messages`, plus deep-freezes the new trailing `UserMessage`).
 */
export function rewriteCompactionOptions(
  options: GenerateOptionsLike,
  replacement?:
    | string
    | CompactionUserMessage
    | StudioCompactionConfig
    | ResolvedStudioCompactionConfig,
): GenerateOptionsLike | null {
  if (!options || typeof options !== 'object' || !Array.isArray(options.messages)) {
    return null
  }
  const len = options.messages.length
  if (len < 1) {
    return null
  }

  const lastMessage = options.messages[len - 1]
  if (!isCompactionInstructionMessage(lastMessage)) {
    return null
  }

  let trailingMessage: CompactionUserMessage
  if (typeof replacement === 'string') {
    trailingMessage = buildFrozenCompactionUserMessage(replacement)
  } else if (isFrozenCompactionMessage(replacement)) {
    trailingMessage = replacement
  } else {
    trailingMessage = buildFrozenCompactionUserMessage(
      buildStudioCompactionInstruction(replacement),
    )
  }

  const nextMessages = Object.freeze([...options.messages.slice(0, -1), trailingMessage])
  return Object.freeze({
    ...options,
    messages: nextMessages,
  })
}

function safeWarn(onWarn: ((message: string) => void) | undefined, message: string): void {
  if (!onWarn) return
  try {
    onWarn(message)
  } catch {
    /* logging must never throw or abort an LLM stream */
  }
}

/**
 * Create a `llm/stream` Cordis waterfall listener that intercepts strictly `options.purpose === 'compaction'`,
 * guards against infinite recursion with a `WeakSet<object>`, fails open on unexpected shapes,
 * and re-dispatches `runtime.stream(rewrittenOptions)`.
 */
export function createCompactionStreamHandler(
  init: CompactionStreamHandlerInit = {},
): CompactionStreamListener {
  const resolvedConfig = resolveStudioConfig(init.config)
  const instructionText = buildStudioCompactionInstruction(resolvedConfig)
  const frozenTrailingMessage = buildFrozenCompactionUserMessage(instructionText)
  const rewritten = new WeakSet<object>()

  return function compactionStreamListener(
    this: unknown,
    options: GenerateOptionsLike,
    next: StreamNextFn,
  ): AsyncIterable<StreamChunkLike> {
    // Fast path: 0 allocations for disabled overlay, non-compaction traffic, or WeakSet re-entry.
    if (
      !resolvedConfig.enabled ||
      !options ||
      typeof options !== 'object' ||
      options.purpose !== 'compaction' ||
      rewritten.has(options)
    ) {
      return next()
    }

    // Fail-open shape check on compaction-basic's trailing instruction message.
    const rewrittenOptions = rewriteCompactionOptions(options, frozenTrailingMessage)
    if (!rewrittenOptions) {
      safeWarn(
        init.onWarn,
        'purpose="compaction" stream did not match expected trailing <compacted-summary> user instruction; failing open without rewrite',
      )
      return next()
    }

    const selfRuntime =
      this && typeof (this as LlmRuntimeLike).stream === 'function'
        ? (this as LlmRuntimeLike)
        : undefined
    const runtime = selfRuntime ?? init.getRuntime?.()
    if (!runtime || typeof runtime.stream !== 'function') {
      safeWarn(
        init.onWarn,
        'purpose="compaction" stream lacked an active LlmRuntime.stream receiver; failing open without rewrite',
      )
      return next()
    }

    rewritten.add(rewrittenOptions)
    return runtime.stream(rewrittenOptions)
  }
}
