/**
 * Discovery config (companion's own knobs — the mission core carries NO
 * engine config; V5 encapsulation check).
 *
 * Source order (per cwd, resolved at tool-call time like the core):
 *   1. defaults below;
 *   2. `<cwd>/.dsh/web-discovery/config.json` — OPTIONAL file; every field
 *      optional, merges over defaults; corrupt → fail loud (same discipline
 *      as the core's config); unknown keys ignored;
 *   3. env overrides: SEARXNG_ENDPOINT, BROWSER39_BIN, RECEIPT_CHAR_BUDGET,
 *      SERPER_ENDPOINT, …
 *
 * Serper API key (P_08): **profile/process `SERPER_API_KEY` first**
 * (`~/.dsh/.env` via DSH loadLayeredEnv — shared by all plugins). Optional
 * cwd `config.serperApiKey` only as override. Never log or echo the key.
 *
 * A knob set to the EMPTY STRING disables that engine (the tool layer then
 * reports it as absent → no_engine).
 *
 * browser39 binary (DECISIONS §8 #10): this package depends on
 * `@aquintanar/browser39@2.0.0` itself (same pin as missions — dual install
 * OK). Default `"browser39"` means auto: npm package bin.js → PATH name.
 * Explicit `BROWSER39_BIN` / config path wins. Empty string disables.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { DEFAULT_SERPER_ENDPOINT } from './engines/serper.ts'
import type { DiscoveryEngineKind } from './discovery-port.ts'

export interface DiscoveryConfig {
  /**
   * Optional Serper.dev API key override (P_08). Prefer profile/process
   * `SERPER_API_KEY` (`~/.dsh/.env`). Never log.
   */
  serperApiKey: string
  /** Serper POST URL (proxies / mirrors). Default google.serper.dev/search. */
  serperEndpoint: string
  /** SearXNG instance base incl. path prefix. NOT :8080 — that port is llama. */
  searxngEndpoint: string
  /** browser39 binary (path or PATH name). Empty = engine disabled. */
  browser39Bin: string
  /**
   * Soft char budget for the v1 receipt table (~tokens ≈ chars/4).
   * Default 6000 (~1.5k tokens, DECISIONS §2). Override via config.json or
   * `RECEIPT_CHAR_BUDGET`.
   */
  receiptCharBudget: number
  /** OpenAI-compatible base URL; empty = LLM categorizer off (P_04). */
  categorizerEndpoint: string
  categorizerModel: string
  /** Name of env var holding the API key (never store the key in config). */
  categorizerApiKeyEnv: string
  categorizerTimeoutMs: number
  /**
   * When true, also register the DSH-shaped `web_search` alias (P_07).
   * Default false — avoid colliding with stock dsh web-search until opted in.
   */
  aliasWebSearch: boolean
}

export const CONFIG_DIR = 'web-discovery'
export const CONFIG_FILENAME = 'config.json'

/** Plan default: self-hosted instance on this box (operator hand-sets in ENV.md). */
export const DEFAULT_SEARXNG_ENDPOINT = 'http://127.0.0.1:8888/searxng'
/**
 * Sentinel for auto-resolve (npm `@aquintanar/browser39` then PATH).
 * Override with an absolute path / custom name via config or `BROWSER39_BIN`.
 */
export const DEFAULT_BROWSER39_BIN = 'browser39'
/** Default receipt size guard (~1.5k tokens). Also exported as RECEIPT_CHAR_BUDGET. */
export const DEFAULT_RECEIPT_CHAR_BUDGET = 6000
export const DEFAULT_CATEGORIZER_ENDPOINT = ''
export const DEFAULT_CATEGORIZER_MODEL = 'local-categorizer'
export const DEFAULT_CATEGORIZER_API_KEY_ENV = ''
export const DEFAULT_CATEGORIZER_TIMEOUT_MS = 5000
export { DEFAULT_SERPER_ENDPOINT }

export const DEFAULT_CONFIG: DiscoveryConfig = {
  serperApiKey: '',
  serperEndpoint: DEFAULT_SERPER_ENDPOINT,
  searxngEndpoint: DEFAULT_SEARXNG_ENDPOINT,
  browser39Bin: DEFAULT_BROWSER39_BIN,
  receiptCharBudget: DEFAULT_RECEIPT_CHAR_BUDGET,
  categorizerEndpoint: DEFAULT_CATEGORIZER_ENDPOINT,
  categorizerModel: DEFAULT_CATEGORIZER_MODEL,
  categorizerApiKeyEnv: DEFAULT_CATEGORIZER_API_KEY_ENV,
  categorizerTimeoutMs: DEFAULT_CATEGORIZER_TIMEOUT_MS,
  aliasWebSearch: false,
}

/** Spawn shape for the search CLI (mirrors missions `resolveBrowser39Bin`). */
export interface Browser39Invocation {
  cmd: string
  /** Args inserted before `search …` (e.g. path to npm `bin.js` under node). */
  prefixArgs: string[]
}

/**
 * Resolve how to spawn browser39 search.
 *   1. empty configured → disabled (`null`)
 *   2. non-default configured / env path → use as cmd
 *   3. default sentinel → this package's `@aquintanar/browser39` bin.js via node
 *   4. else PATH `browser39` (legacy cargo installs — prefer npm)
 */
export function resolveBrowser39Bin(configured: string): Browser39Invocation | null {
  const trimmed = configured.trim()
  if (trimmed === '') return null

  if (trimmed !== DEFAULT_BROWSER39_BIN) {
    return { cmd: trimmed, prefixArgs: [] }
  }

  try {
    const require = createRequire(import.meta.url)
    const pkgJson = require.resolve('@aquintanar/browser39/package.json')
    const binJs = join(dirname(pkgJson), 'bin.js')
    if (existsSync(binJs)) {
      return { cmd: process.execPath, prefixArgs: [binJs] }
    }
  } catch {
    // not resolvable from this package — fall through to PATH
  }

  for (const dir of (process.env.PATH ?? '').split(':')) {
    if (dir === '') continue
    const candidate = join(dir, 'browser39')
    try {
      if (statSync(candidate).mode & 0o111) {
        return { cmd: candidate, prefixArgs: [] }
      }
    } catch {
      // missing — keep looking
    }
  }

  // Last resort: let execFile search PATH (may hit cargo 1.7.1).
  return { cmd: 'browser39', prefixArgs: [] }
}

export class DiscoveryConfigError extends Error {
  constructor(
    readonly code: 'config_corrupt',
    message: string,
  ) {
    super(message)
    this.name = 'DiscoveryConfigError'
  }
}

type FieldSpec =
  | { key: 'serperApiKey'; kind: 'string' }
  | { key: 'serperEndpoint'; kind: 'string' }
  | { key: 'searxngEndpoint'; kind: 'string' }
  | { key: 'browser39Bin'; kind: 'string' }
  | { key: 'categorizerEndpoint'; kind: 'string' }
  | { key: 'categorizerModel'; kind: 'string' }
  | { key: 'categorizerApiKeyEnv'; kind: 'string' }
  | { key: 'receiptCharBudget'; kind: 'number' }
  | { key: 'categorizerTimeoutMs'; kind: 'number' }
  | { key: 'aliasWebSearch'; kind: 'boolean' }

const FIELDS: readonly FieldSpec[] = [
  { key: 'serperApiKey', kind: 'string' },
  { key: 'serperEndpoint', kind: 'string' },
  { key: 'searxngEndpoint', kind: 'string' },
  { key: 'browser39Bin', kind: 'string' },
  { key: 'categorizerEndpoint', kind: 'string' },
  { key: 'categorizerModel', kind: 'string' },
  { key: 'categorizerApiKeyEnv', kind: 'string' },
  { key: 'receiptCharBudget', kind: 'number' },
  { key: 'categorizerTimeoutMs', kind: 'number' },
  { key: 'aliasWebSearch', kind: 'boolean' },
]

export function configPath(cwd: string): string {
  return join(cwd, '.dsh', CONFIG_DIR, CONFIG_FILENAME)
}

function clampReceiptBudget(n: number): number {
  return Math.min(100_000, Math.max(500, Math.round(n)))
}

function clampTimeoutMs(n: number): number {
  return Math.min(60_000, Math.max(500, Math.round(n)))
}

export function readDiscoveryConfig(cwd: string, env: NodeJS.ProcessEnv = process.env): DiscoveryConfig {
  let file: Record<string, unknown> = {}
  const path = configPath(cwd)
  try {
    const raw = readFileSync(path, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new DiscoveryConfigError('config_corrupt', `${path} must be a JSON object`)
    }
    file = parsed as Record<string, unknown>
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      // absent file = all defaults
    } else if (error instanceof DiscoveryConfigError) {
      throw error
    } else {
      throw new DiscoveryConfigError(
        'config_corrupt',
        `${path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  const config: DiscoveryConfig = { ...DEFAULT_CONFIG }
  for (const spec of FIELDS) {
    if (!(spec.key in file)) continue
    const value = file[spec.key]
    if (spec.kind === 'string') {
      if (typeof value !== 'string') {
        throw new DiscoveryConfigError('config_corrupt', `${path}: ${spec.key} must be a string`)
      }
      ;(config as unknown as Record<string, string | number | boolean>)[spec.key] = value
    } else if (spec.kind === 'boolean') {
      if (typeof value !== 'boolean') {
        throw new DiscoveryConfigError('config_corrupt', `${path}: ${spec.key} must be a boolean`)
      }
      config.aliasWebSearch = value
    } else {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new DiscoveryConfigError('config_corrupt', `${path}: ${spec.key} must be a finite number`)
      }
      if (spec.key === 'categorizerTimeoutMs') config.categorizerTimeoutMs = clampTimeoutMs(value)
      else config.receiptCharBudget = clampReceiptBudget(value)
    }
  }
  // env overrides win over the file for non-secret knobs (operator can redirect
  // without touching disk). Serper *key*: env/profile first — see resolveSerperApiKey.
  const serperEndpoint = env.SERPER_ENDPOINT
  if (serperEndpoint !== undefined) config.serperEndpoint = serperEndpoint
  const endpoint = env.SEARXNG_ENDPOINT
  if (endpoint !== undefined) config.searxngEndpoint = endpoint
  const bin = env.BROWSER39_BIN
  if (bin !== undefined) config.browser39Bin = bin
  const budgetEnv = env.RECEIPT_CHAR_BUDGET
  if (budgetEnv !== undefined && budgetEnv.trim() !== '') {
    const n = Number(budgetEnv)
    if (!Number.isFinite(n)) {
      throw new DiscoveryConfigError('config_corrupt', `RECEIPT_CHAR_BUDGET must be a finite number (got ${JSON.stringify(budgetEnv)})`)
    }
    config.receiptCharBudget = clampReceiptBudget(n)
  }
  if (env.CATEGORIZER_ENDPOINT !== undefined) config.categorizerEndpoint = env.CATEGORIZER_ENDPOINT
  if (env.CATEGORIZER_MODEL !== undefined) config.categorizerModel = env.CATEGORIZER_MODEL
  if (env.CATEGORIZER_API_KEY_ENV !== undefined) config.categorizerApiKeyEnv = env.CATEGORIZER_API_KEY_ENV
  if (env.CATEGORIZER_TIMEOUT_MS !== undefined && env.CATEGORIZER_TIMEOUT_MS.trim() !== '') {
    const n = Number(env.CATEGORIZER_TIMEOUT_MS)
    if (!Number.isFinite(n)) {
      throw new DiscoveryConfigError('config_corrupt', `CATEGORIZER_TIMEOUT_MS must be a finite number`)
    }
    config.categorizerTimeoutMs = clampTimeoutMs(n)
  }
  if (env.ALIAS_WEB_SEARCH !== undefined) {
    const v = env.ALIAS_WEB_SEARCH.trim().toLowerCase()
    config.aliasWebSearch = v === '1' || v === 'true' || v === 'yes' || v === 'on'
  }
  return config
}

/**
 * Serper key resolve (P_08): non-empty `SERPER_API_KEY` (profile/process,
 * typically `~/.dsh/.env`) → else optional cwd `config.serperApiKey` → else
 * absent. Never log the return value.
 */
export function resolveSerperApiKey(
  config: DiscoveryConfig,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const fromEnv = (env.SERPER_API_KEY ?? '').trim()
  if (fromEnv) return fromEnv
  return config.serperApiKey.trim()
}

export function llmConfigFrom(config: DiscoveryConfig): {
  endpoint: string
  model: string
  apiKeyEnv: string
  timeoutMs: number
} | null {
  if (!config.categorizerEndpoint.trim()) return null
  return {
    endpoint: config.categorizerEndpoint.trim(),
    model: config.categorizerModel.trim() || DEFAULT_CATEGORIZER_MODEL,
    apiKeyEnv: config.categorizerApiKeyEnv.trim(),
    timeoutMs: config.categorizerTimeoutMs,
  }
}

export interface EnginePresence {
  serper: boolean
  searxng: boolean
  browser39: boolean
}

/** Which engines exist per config / env (empty key or endpoint = disabled). */
export function enginesForConfig(
  config: DiscoveryConfig,
  env: NodeJS.ProcessEnv = process.env,
): EnginePresence {
  return {
    serper: resolveSerperApiKey(config, env) !== '',
    searxng: config.searxngEndpoint.trim() !== '',
    browser39: config.browser39Bin.trim() !== '',
  }
}

export type { DiscoveryEngineKind }
