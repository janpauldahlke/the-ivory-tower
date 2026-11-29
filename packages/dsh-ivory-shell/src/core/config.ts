/**
 * Strict configuration resolution and validation for `dsh-ivory-shell`.
 */
import os from 'node:os'
import path from 'node:path'
import type { ResolvedIvoryShellConfig } from '../shared/types.ts'

export const DEFAULT_BRAND_TITLE = 'IVORY TOWER'

const ALLOWED_KEYS = new Set([
  'enabled',
  'coursesRoot',
  'autoSeedGeneralCourse',
  'brandTitle',
  'compactTranscriptDefault',
])

function expandHomePath(raw: string, homeDir: string): string {
  if (raw === '~') return homeDir
  if (raw.startsWith('~/') || raw.startsWith('~\\')) {
    return path.join(homeDir, raw.slice(2))
  }
  return raw
}

function validateCoursesRoot(value: unknown, sourceLabel: string, homeDir: string): string {
  if (typeof value !== 'string') {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`)
  }
  const trimmed = value.trim()
  if (trimmed.length === 0 || /[\0\r\n]/.test(trimmed)) {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`)
  }
  const expanded = expandHomePath(trimmed, homeDir)
  if (!path.isAbsolute(expanded)) {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`)
  }
  return path.resolve(expanded)
}

function validateBooleanField(value: unknown, key: string, fallback: boolean): boolean {
  if (value === undefined) return fallback
  if (typeof value !== 'boolean') {
    throw new Error(`IvoryShellConfig: "${key}" must be a boolean`)
  }
  return value
}

export function resolveIvoryShellConfig(
  rawConfig?: unknown,
  env: Readonly<Record<string, string | undefined>> = process.env,
  homeDir: string = os.homedir(),
): ResolvedIvoryShellConfig {
  let obj: Record<string, unknown> = {}

  if (rawConfig !== undefined && rawConfig !== null) {
    if (typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
      throw new Error('IvoryShellConfig: config must be a plain object')
    }
    obj = rawConfig as Record<string, unknown>
    for (const key of Object.keys(obj)) {
      if (!ALLOWED_KEYS.has(key)) {
        throw new Error(`IvoryShellConfig: unknown key "${key}"`)
      }
    }
  }

  const enabled = validateBooleanField(obj.enabled, 'enabled', true)
  const autoSeedGeneralCourse = validateBooleanField(
    obj.autoSeedGeneralCourse,
    'autoSeedGeneralCourse',
    true,
  )
  const compactTranscriptDefault = validateBooleanField(
    obj.compactTranscriptDefault,
    'compactTranscriptDefault',
    true,
  )

  let coursesRoot: string
  if (obj.coursesRoot !== undefined) {
    coursesRoot = validateCoursesRoot(obj.coursesRoot, 'coursesRoot', homeDir)
  } else if (env.IVORY_COURSES_ROOT !== undefined) {
    coursesRoot = validateCoursesRoot(env.IVORY_COURSES_ROOT, 'IVORY_COURSES_ROOT', homeDir)
  } else {
    coursesRoot = path.resolve(homeDir, 'IvoryTower', 'Courses')
  }

  let brandTitle = DEFAULT_BRAND_TITLE
  if (obj.brandTitle !== undefined) {
    if (typeof obj.brandTitle !== 'string' || /[\r\n]/.test(obj.brandTitle)) {
      throw new Error('IvoryShellConfig: "brandTitle" must be a non-empty single-line string <= 40 chars')
    }
    const trimmed = obj.brandTitle.trim()
    if (trimmed.length === 0 || trimmed.length > 40) {
      throw new Error('IvoryShellConfig: "brandTitle" must be a non-empty single-line string <= 40 chars')
    }
    brandTitle = trimmed
  }

  return Object.freeze({
    enabled,
    coursesRoot,
    autoSeedGeneralCourse,
    brandTitle,
    compactTranscriptDefault,
  })
}
