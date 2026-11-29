#!/usr/bin/env node
// apps/ivory-desktop/scripts/stage-runtime.mjs — Zero-Fork Self-Contained Studio Runtime Stager.
//
// Materializes `apps/ivory-desktop/.staged/{dsh-cli,studio-seed}` for both `electron .` dev runs
// and `electron-builder` packaging (.AppImage / .dmg / .exe):
// 1. Generates `build/icon.png` (512x512) from `media/tower_2.jpeg` via `@resvg/resvg-js`.
// 2. Builds all 10 monorepo packages (`pnpm run build:packages`).
// 3. Installs `@deepseek-ai/dsh@0.2.2-rc.5` into `.staged/dsh-cli` (`node-linker=hoisted`,
//    `package-import-method=copy` — 100% flat, zero external store symlinks).
// 4. Packs all 9 Studio runtime bricks into `.staged/studio-seed/tarballs/*.tgz` via `pnpm pack`,
//    installs them into `.staged/studio-seed/profiles/web` using the staged `dsh` CLI, rewrites
//    manifest tarball paths to portable `file:../../tarballs/<pkg>.tgz`, strips ephemeral logs,
//    and writes `.studio-bundle-stamp` so upgrades refresh cleanly without touching user data.
import { execFileSync, execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const repoRoot = resolve(appRoot, '..', '..')
const stagedRoot = join(appRoot, '.staged')
const dshCliDir = join(stagedRoot, 'dsh-cli')
const seedDir = join(stagedRoot, 'studio-seed')

const DSH_VERSION = '0.2.2-rc.5'
const STUDIO_BRICKS = [
  'dsh-galley',
  'dsh-galley-templates',
  'dsh-web-missions',
  'dsh-web-discovery',
  'dsh-fundus',
  'dsh-plates',
  'dsh-compaction-studio',
  'dsh-ivory-shell',
  'dsh-regisseur',
]

console.log('[stage-runtime] 1/5 generating 512x512 desktop icon...')
execFileSync(process.execPath, [join(__dirname, 'generate-icon.mjs')], { stdio: 'inherit' })

console.log('[stage-runtime] 2/5 building monorepo Studio packages...')
execSync('pnpm run build:packages', { cwd: repoRoot, stdio: 'inherit' })

const dshBinPath = join(dshCliDir, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
if (!existsSync(dshBinPath)) {
  console.log(`[stage-runtime] 3/5 staging flat @deepseek-ai/dsh@${DSH_VERSION} runtime -> .staged/dsh-cli ...`)
  rmSync(dshCliDir, { recursive: true, force: true })
  mkdirSync(dshCliDir, { recursive: true })
  writeFileSync(
    join(dshCliDir, 'package.json'),
    JSON.stringify(
      {
        name: 'ivory-dsh-cli-runtime',
        private: true,
        dependencies: {
          '@deepseek-ai/dsh': DSH_VERSION,
        },
      },
      null,
      2,
    ) + '\n',
    'utf8',
  )
  writeFileSync(
    join(dshCliDir, 'pnpm-workspace.yaml'),
    [
      'packages:',
      '  - "."',
      'nodeLinker: hoisted',
      'packageImportMethod: copy',
      'enableGlobalVirtualStore: false',
      'allowBuilds:',
      '  "@deepseek-ai/dsh-subprocess-local": true',
      '  koffi: true',
      '  node-pty: true',
      '  protobufjs: true',
      '',
    ].join('\n'),
    'utf8',
  )
  execSync('pnpm install --prod --no-frozen-lockfile', { cwd: dshCliDir, stdio: 'inherit' })
  rmSync(join(dshCliDir, 'pnpm-lock.yaml'), { force: true })
} else {
  console.log(`[stage-runtime] 3/5 reusing already-staged @deepseek-ai/dsh@${DSH_VERSION} in .staged/dsh-cli`)
}

console.log('[stage-runtime] 4/5 packing & installing 9 Studio bricks into .staged/studio-seed ...')
rmSync(seedDir, { recursive: true, force: true })
const tarballsDir = join(seedDir, 'tarballs')
const webProfileDir = join(seedDir, 'profiles', 'web')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(webProfileDir, { recursive: true })

// Pre-seed hoisted .npmrc inside profiles/web so dsh's internal pnpm install produces a flat,
// symlink-free node_modules tree that copies cleanly across Linux/macOS/Windows installers.
writeFileSync(
  join(webProfileDir, '.npmrc'),
  'node-linker=hoisted\npackage-import-method=copy\nenable-global-virtual-store=false\n',
  'utf8',
)

// Seed clean, provider-neutral default home cordis.patch.yml (users configure keys via Settings -> Models)
writeFileSync(
  join(seedDir, 'cordis.patch.yml'),
  `- id: llm-pi-ai
  config:
    providers:
      openrouter:
        displayName: OpenRouter
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1
      ollama-local:
        displayName: Local Ollama (:11434)
        apiKeyEnv: OLLAMA_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:11434/v1
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
      llama-local:
        displayName: Local llama.cpp (:8080)
        apiKeyEnv: LLAMACPP_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:8080/v1
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
`,
  'utf8',
)

/** @type {string[]} */
const tgzPaths = []
const stampHash = createHash('sha256').update(`dsh:${DSH_VERSION}`)

for (const brick of STUDIO_BRICKS) {
  const pkgDir = join(repoRoot, 'packages', brick)
  const out = execSync(`pnpm pack --pack-destination "${tarballsDir}"`, {
    cwd: pkgDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const tgzPath = out.trim().split(/\r?\n/).pop()?.trim()
  if (!tgzPath || !existsSync(tgzPath)) {
    throw new Error(`Failed to pack ${brick}: missing output tarball (${tgzPath})`)
  }
  tgzPaths.push(tgzPath)
  stampHash.update(readFileSync(tgzPath))
}

const cleanEnv = { ...process.env }
for (const k of ['DSH_WEB_URL', 'DSH_SHELL', 'DSH_SESSION_ID', 'DSH_PROFILE', 'DSH_PROFILE_DIR']) {
  delete cleanEnv[k]
}

execFileSync(process.execPath, [dshBinPath, 'plugin', '--profile', 'web', 'add', ...tgzPaths], {
  cwd: webProfileDir,
  env: {
    ...cleanEnv,
    DSH_HOME: seedDir,
  },
  stdio: 'inherit',
})

console.log('[stage-runtime] 5/5 normalizing portable paths & cleaning ephemeral seed state...')
const webPkgPath = join(webProfileDir, 'package.json')
const webPkg = JSON.parse(readFileSync(webPkgPath, 'utf8'))
if (webPkg.dependencies && typeof webPkg.dependencies === 'object') {
  for (const [dep, spec] of Object.entries(webPkg.dependencies)) {
    if (typeof spec === 'string' && spec.startsWith('file:')) {
      const baseName = spec.split(/[/\\]/).pop()
      webPkg.dependencies[dep] = `file:../../tarballs/${baseName}`
    }
  }
}
writeFileSync(webPkgPath, JSON.stringify(webPkg, null, 2) + '\n', 'utf8')

// Remove machine-specific lockfiles, logs, and temp plugin-manager caches from the seed
for (const junk of [
  join(webProfileDir, 'pnpm-lock.yaml'),
  join(webProfileDir, '.plugin-manager'),
  join(seedDir, 'logs'),
  join(seedDir, 'sessions'),
  join(seedDir, 'storages'),
  join(seedDir, 'attachments'),
  join(seedDir, '.anonymous-user-id'),
]) {
  rmSync(junk, { recursive: true, force: true })
}

const stamp = stampHash.digest('hex').slice(0, 16)
writeFileSync(join(seedDir, '.studio-bundle-stamp'), `${stamp}\n`, 'utf8')

console.log(`[stage-runtime] READY: staged dsh@${DSH_VERSION} + ${readdirSync(tarballsDir).length} Studio tarballs (stamp=${stamp}).`)
