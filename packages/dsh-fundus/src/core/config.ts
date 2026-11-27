import { homedir } from 'node:os'
import { isAbsolute, resolve } from 'node:path'
import type { FundusConfig } from '../shared/types.ts'

export interface ResolvedFundusConfig {
  readonly enabled: boolean
  readonly vaultDir: string
  readonly maxPassageChars: number
}

const KNOWN_KEYS = new Set(['enabled', 'vaultDir', 'maxPassageChars'])

export function resolveFundusConfig(
  rawConfig: FundusConfig | Record<string, unknown> | undefined | null,
  env: NodeJS.ProcessEnv = process.env,
): ResolvedFundusConfig {
  const raw = (rawConfig ?? {}) as Record<string, unknown>
  for (const key of Object.keys(raw)) {
    if (!KNOWN_KEYS.has(key)) {
      throw new Error(`FundusConfig: unknown key "${key}"`)
    }
  }

  const enabled = raw.enabled === undefined ? true : Boolean(raw.enabled)

  let vaultDirRaw =
    typeof raw.vaultDir === 'string' && raw.vaultDir.trim()
      ? raw.vaultDir.trim()
      : env.IVORY_FUNDUS_DIR?.trim() || '~/.ivory-tower/fundus'

  if (vaultDirRaw.startsWith('~/')) {
    vaultDirRaw = resolve(homedir(), vaultDirRaw.slice(2))
  } else if (vaultDirRaw === '~') {
    vaultDirRaw = homedir()
  } else if (!isAbsolute(vaultDirRaw)) {
    vaultDirRaw = resolve(vaultDirRaw)
  }

  if (!vaultDirRaw || !isAbsolute(vaultDirRaw)) {
    throw new Error('FundusConfig: vaultDir must resolve to a non-empty absolute path')
  }

  let maxPassageChars = 900
  if (raw.maxPassageChars !== undefined) {
    const n = Number(raw.maxPassageChars)
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 200 || n > 4000) {
      throw new Error('FundusConfig: maxPassageChars must be an integer in 200..4000')
    }
    maxPassageChars = n
  }

  return { enabled, vaultDir: vaultDirRaw, maxPassageChars }
}
