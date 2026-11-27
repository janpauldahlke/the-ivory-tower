/**
 * dsh-compaction-studio — strict configuration validation & normalization.
 */
import type {
  LanguagePolicy,
  ResolvedStudioCompactionConfig,
  StudioCompactionConfig,
} from '../shared/types.ts'

export const VALID_LANGUAGE_POLICIES: readonly LanguagePolicy[] = Object.freeze([
  'preserve-conversation',
  'en',
  'de',
])

export const MAX_EXTRA_PRESERVE_RULES = 5
export const MAX_EXTRA_RULE_LENGTH = 200
export const MAX_EXTRA_RULES_TOTAL_LENGTH = 600

const ALLOWED_KEYS = new Set<string>(['enabled', 'languagePolicy', 'extraPreserveRules'])

const EMPTY_RULES: readonly string[] = Object.freeze([])

export const DEFAULT_STUDIO_CONFIG: ResolvedStudioCompactionConfig = Object.freeze({
  enabled: true,
  languagePolicy: 'preserve-conversation',
  extraPreserveRules: EMPTY_RULES,
})

/**
 * Validate and normalize `StudioCompactionConfig` into a frozen `ResolvedStudioCompactionConfig`.
 * Throws descriptive `Error` instances on unknown keys, invalid types/enums, or rule cap violations.
 */
export function resolveStudioConfig(rawConfig?: unknown): ResolvedStudioCompactionConfig {
  if (rawConfig === undefined) {
    return DEFAULT_STUDIO_CONFIG
  }
  if (rawConfig === null || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    throw new Error('StudioCompactionConfig: expected a configuration object')
  }

  const record = rawConfig as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new Error(`StudioCompactionConfig: unknown key "${key}"`)
    }
  }

  let enabled = true
  if (record.enabled !== undefined) {
    if (typeof record.enabled !== 'boolean') {
      throw new Error('StudioCompactionConfig: "enabled" must be a boolean')
    }
    enabled = record.enabled
  }

  let languagePolicy: LanguagePolicy = 'preserve-conversation'
  if (record.languagePolicy !== undefined) {
    if (
      typeof record.languagePolicy !== 'string' ||
      !VALID_LANGUAGE_POLICIES.includes(record.languagePolicy as LanguagePolicy)
    ) {
      throw new Error(
        `StudioCompactionConfig: invalid "languagePolicy" "${String(record.languagePolicy)}" (expected "preserve-conversation", "en", or "de")`,
      )
    }
    languagePolicy = record.languagePolicy as LanguagePolicy
  }

  let extraPreserveRules: readonly string[] = EMPTY_RULES
  if (record.extraPreserveRules !== undefined) {
    if (!Array.isArray(record.extraPreserveRules)) {
      throw new Error('StudioCompactionConfig: "extraPreserveRules" must be an array of strings')
    }
    if (record.extraPreserveRules.length > MAX_EXTRA_PRESERVE_RULES) {
      throw new Error(
        `StudioCompactionConfig: "extraPreserveRules" exceeds max ${MAX_EXTRA_PRESERVE_RULES} items (received ${record.extraPreserveRules.length})`,
      )
    }

    const normalized: string[] = []
    let totalChars = 0

    for (let i = 0; i < record.extraPreserveRules.length; i++) {
      const item = record.extraPreserveRules[i]
      if (typeof item !== 'string') {
        throw new Error(`StudioCompactionConfig: "extraPreserveRules[${i}]" must be a string`)
      }
      if (item.includes('\r') || item.includes('\n')) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" must be single-line (no CR/LF)`,
        )
      }
      const trimmed = item.trim()
      if (trimmed.length === 0) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" must not be empty`,
        )
      }
      if (trimmed.length > MAX_EXTRA_RULE_LENGTH) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" exceeds max ${MAX_EXTRA_RULE_LENGTH} chars (received ${trimmed.length})`,
        )
      }
      totalChars += trimmed.length
      if (totalChars > MAX_EXTRA_RULES_TOTAL_LENGTH) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules" total length exceeds max ${MAX_EXTRA_RULES_TOTAL_LENGTH} chars (received ${totalChars})`,
        )
      }
      normalized.push(trimmed)
    }

    extraPreserveRules = normalized.length === 0 ? EMPTY_RULES : Object.freeze(normalized)
  }

  return Object.freeze({
    enabled,
    languagePolicy,
    extraPreserveRules,
  })
}
