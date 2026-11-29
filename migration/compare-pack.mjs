#!/usr/bin/env node
/**
 * migration/compare-pack.mjs — Hermetic Wave-1 Tarball & Manifest Verifier.
 *
 * Compares `pnpm pack --dry-run --json` + `package.json` inside `packages/<brick>`
 * against the Phase-0 standalone baseline (`migration/baseline/<brick>.*`).
 *
 * Usage:
 *   node migration/compare-pack.mjs                       # verify all imported bricks under packages/*
 *   node migration/compare-pack.mjs --require-all-10      # also fail if fewer than 10 bricks imported
 *   node migration/compare-pack.mjs --brick dsh-galley    # verify one specific brick
 */
import { execSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const WAVE1_BRICKS = Object.freeze([
  'dsh-build-tools',
  'dsh-galley',
  'dsh-fundus',
  'dsh-plates',
  'dsh-compaction-studio',
  'dsh-galley-templates',
  'dsh-ivory-shell',
  'dsh-regisseur',
  'dsh-web-missions',
  'dsh-web-discovery',
])

/**
 * Strip leading `prepare` build log lines (e.g. `[dsh-galley] built ...`) and parse
 * either `npm pack --json` (`[obj]`) or `pnpm pack --json` (`obj`).
 * @param {string} rawStdout
 */
export function parsePackJsonOutput(rawStdout) {
  if (typeof rawStdout !== 'string' || rawStdout.trim().length === 0) {
    throw new Error('Empty pack JSON output')
  }
  const match = rawStdout.match(/^[\[{]\s*$/m)
  const jsonSlice = match ? rawStdout.slice(match.index) : rawStdout.trim()
  const parsed = JSON.parse(jsonSlice)
  const entry = Array.isArray(parsed) ? parsed[0] : parsed
  if (!entry || typeof entry !== 'object' || !Array.isArray(entry.files)) {
    throw new Error('Invalid pack JSON payload: missing files[] array')
  }
  return entry
}

/**
 * Deterministic deep canonicalizer for JSON-serializable manifest fields.
 * @param {unknown} value
 * @returns {string}
 */
function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const entries = Object.keys(/** @type {Record<string, unknown>} */ (value))
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(/** @type {Record<string, unknown>} */ (value)[k])}`)
  return `{${entries.join(',')}}`
}

/**
 * Pure comparison helper (unit-tested against mutated fixtures).
 *
 * @param {{
 *   brick: string
 *   baselineManifest: Record<string, any>
 *   baselinePackRaw: string
 *   currentManifest: Record<string, any>
 *   currentPackRaw: string
 *   allowedExtraDevDeps?: Readonly<Record<string, string>>
 * }} input
 */
export function compareBrickPack(input) {
  const {
    brick,
    baselineManifest,
    baselinePackRaw,
    currentManifest,
    currentPackRaw,
    allowedExtraDevDeps = {},
  } = input

  /** @type {string[]} */
  const errors = []

  const basePack = parsePackJsonOutput(baselinePackRaw)
  const currPack = parsePackJsonOutput(currentPackRaw)

  const baseFiles = basePack.files.map((/** @type {{ path: string }} */ f) => f.path).sort()
  const currFiles = currPack.files.map((/** @type {{ path: string }} */ f) => f.path).sort()

  const missingFiles = baseFiles.filter((/** @type {string} */ f) => !currFiles.includes(f))
  // Note: pnpm pack inside a workspace automatically inherits root LICENSE when a subpackage
  // lacked its own LICENSE file on disk (e.g. dsh-build-tools); all other extra files fail loud.
  const extraFiles = currFiles.filter(
    (/** @type {string} */ f) => !baseFiles.includes(f) && f !== 'LICENSE',
  )
  if (missingFiles.length > 0) {
    errors.push(`${brick}: missing files in packed tarball: ${missingFiles.join(', ')}`)
  }
  if (extraFiles.length > 0) {
    errors.push(`${brick}: unexpected extra files in packed tarball: ${extraFiles.join(', ')}`)
  }

  const frozenFields = [
    ['name', baselineManifest.name, currentManifest.name],
    ['version', baselineManifest.version, currentManifest.version],
    ['exports', baselineManifest.exports ?? null, currentManifest.exports ?? null],
    ['files', baselineManifest.files ?? null, currentManifest.files ?? null],
    ['bin', baselineManifest.bin ?? null, currentManifest.bin ?? null],
    ['dependencies', baselineManifest.dependencies ?? {}, currentManifest.dependencies ?? {}],
    ['peerDependencies', baselineManifest.peerDependencies ?? {}, currentManifest.peerDependencies ?? {}],
  ]

  for (const [field, expected, actual] of frozenFields) {
    if (canonicalJson(expected) !== canonicalJson(actual)) {
      errors.push(
        `${brick}: package.json#${field} drifted — expected ${canonicalJson(expected)}, got ${canonicalJson(actual)}`,
      )
    }
  }

  const baseDev = /** @type {Record<string, string>} */ (baselineManifest.devDependencies ?? {})
  const currDev = /** @type {Record<string, string>} */ (currentManifest.devDependencies ?? {})

  for (const [dep, baseRange] of Object.entries(baseDev)) {
    if (!(dep in currDev)) {
      errors.push(`${brick}: baseline devDependency "${dep}" was removed`)
      continue
    }
    const currRange = currDev[dep]
    if (currRange === baseRange) continue
    if (dep === 'dsh-build-tools' && currRange === 'workspace:*') continue
    if ((dep === 'esbuild' || dep === 'typescript') && /^\d+\.\d+\.\d+$/.test(currRange)) continue
    if (/^\d+\.\d+\.\d+$/.test(currRange) && baseRange.replace(/^[\^~]/, '') === currRange) continue
    errors.push(
      `${brick}: disallowed devDependency delta on "${dep}": "${baseRange}" -> "${currRange}"`,
    )
  }

  for (const [dep, currRange] of Object.entries(currDev)) {
    if (dep in baseDev) continue
    if (dep in allowedExtraDevDeps && allowedExtraDevDeps[dep] === currRange) continue
    errors.push(
      `${brick}: undeclared new devDependency "${dep}": "${currRange}" (not in baseline or allowlist)`,
    )
  }

  return {
    ok: errors.length === 0,
    brick,
    version: currentManifest.version,
    fileCount: currFiles.length,
    errors,
  }
}

async function main() {
  const here = dirname(fileURLToPath(import.meta.url))
  const repoRoot = resolve(here, '..')
  const baselineDir = join(here, 'baseline')
  const packagesDir = join(repoRoot, 'packages')

  const argv = process.argv.slice(2)
  const requireAll10 = argv.includes('--require-all-10')
  const brickFlagIdx = argv.indexOf('--brick')
  const singleBrick = brickFlagIdx >= 0 ? argv[brickFlagIdx + 1] : null

  /** @type {string[]} */
  let targets = []
  if (singleBrick) {
    targets = [singleBrick]
  } else if (existsSync(packagesDir)) {
    const present = new Set(readdirSync(packagesDir))
    targets = WAVE1_BRICKS.filter((b) => present.has(b))
  }

  if (requireAll10 && targets.length !== WAVE1_BRICKS.length) {
    const missing = WAVE1_BRICKS.filter((b) => !targets.includes(b))
    console.error(`FAIL: expected all 10 Wave-1 bricks in packages/, missing: ${missing.join(', ')}`)
    process.exit(1)
  }

  if (targets.length === 0) {
    console.error('FAIL: no target bricks found under packages/ to verify')
    process.exit(1)
  }

  let totalErrors = 0
  for (const brick of targets) {
    const pkgDir = join(packagesDir, brick)
    if (!existsSync(join(pkgDir, 'package.json'))) {
      console.error(`FAIL ${brick}: missing ${join(pkgDir, 'package.json')}`)
      totalErrors += 1
      continue
    }
    const baselineManifest = JSON.parse(readFileSync(join(baselineDir, `${brick}.manifest.json`), 'utf8'))
    const baselinePackRaw = readFileSync(join(baselineDir, `${brick}.pack.json`), 'utf8')
    const currentManifest = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
    const currentPackRaw = execSync('pnpm pack --dry-run --json', {
      cwd: pkgDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    })

    const res = compareBrickPack({
      brick,
      baselineManifest,
      baselinePackRaw,
      currentManifest,
      currentPackRaw,
    })

    if (res.ok) {
      console.log(`✓ ${res.brick}@${res.version}: tarball & manifest parity verified (${res.fileCount} files)`)
    } else {
      for (const err of res.errors) console.error(`✗ ${err}`)
      totalErrors += res.errors.length
    }
  }

  if (totalErrors > 0) {
    console.error(`\ncompare-pack FAILED with ${totalErrors} violation(s).`)
    process.exit(1)
  }
  console.log(`\nALL ${targets.length} CHECKED PACKAGE(S) MATCH PHASE-0 TARBALL BASELINE.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main()
}
