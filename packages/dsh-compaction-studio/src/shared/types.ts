/**
 * dsh-compaction-studio — shared type definitions (zero runtime dependencies).
 */

export const PLUGIN = 'dsh-compaction-studio' as const
export const VERSION = '0.1.0' as const

export interface HealthProbe {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
}

export type LanguagePolicy = 'preserve-conversation' | 'en' | 'de'

export interface StudioCompactionConfig {
  /** Enable the studio compaction prompt overlay. Defaults to `true`. */
  readonly enabled?: boolean
  /**
   * Output language policy for checkpoint bullet text (headings always remain fixed English Markdown).
   * - `'preserve-conversation'` (default): match the dominant human language of the conversation (e.g. German -> German, English -> English).
   * - `'en'`: write checkpoint bullet content in English.
   * - `'de'`: write checkpoint bullet content in German.
   */
  readonly languagePolicy?: LanguagePolicy
  /**
   * Optional extra 1-line preservation bullets appended to the Rules list (e.g. from a domain profile).
   * Max 5 items; each item trimmed, non-empty, single-line (no `\r`/`\n`), max 200 chars each (total ≤ 600 chars).
   */
  readonly extraPreserveRules?: readonly string[]
}

export interface ResolvedStudioCompactionConfig {
  readonly enabled: boolean
  readonly languagePolicy: LanguagePolicy
  readonly extraPreserveRules: readonly string[]
}

export interface TextContentPartLike {
  readonly type: 'text'
  readonly text: string
  readonly [key: string]: unknown
}

export interface ContentPartLike {
  readonly type: string
  readonly text?: unknown
  readonly [key: string]: unknown
}

export interface RequestMessageLike {
  readonly role: string
  readonly content?: unknown
  readonly [key: string]: unknown
}

export interface CompactionUserMessage extends RequestMessageLike {
  readonly role: 'user'
  readonly content: readonly [TextContentPartLike]
}

export interface GenerateOptionsLike {
  readonly provider: string
  readonly model: string
  readonly messages: readonly RequestMessageLike[]
  readonly tools?: readonly unknown[]
  readonly toolHistory?: unknown
  readonly maxTokens?: number
  readonly sessionId?: string
  readonly purpose?: string
  readonly signal?: AbortSignal
  readonly [key: string]: unknown
}

export type StreamChunkLike = unknown

export interface LlmRuntimeLike {
  stream(options: GenerateOptionsLike): AsyncIterable<StreamChunkLike>
}

export type StreamNextFn = () => AsyncIterable<StreamChunkLike>

export type CompactionStreamListener = (
  this: unknown,
  options: GenerateOptionsLike,
  next: StreamNextFn,
) => AsyncIterable<StreamChunkLike>

export interface CompactionStreamHandlerInit {
  /** Studio compaction config (raw or already resolved). */
  readonly config?: StudioCompactionConfig | ResolvedStudioCompactionConfig
  /** Fallback LlmRuntime accessor when `this` does not directly expose `.stream()`. */
  readonly getRuntime?: () => LlmRuntimeLike | undefined
  /** Optional warning sink invoked on fail-open conditions; guarded so logging never throws. */
  readonly onWarn?: (message: string) => void
}
