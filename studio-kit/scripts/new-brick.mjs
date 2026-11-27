#!/usr/bin/env node
/**
 * Deterministic scaffolder for Ivory Tower out-of-tree `dsh-*` bricks.
 *
 * Usage:
 *   node studio-kit/scripts/new-brick.mjs <pkg-name> --desc "..." --keywords "k1,k2" [--organ "..."]
 *
 * Creates `/home/hagbard/dev/<pkg-name>` (refuses if non-empty), writes the
 * standard dual-face skeleton (`dsh-build-tools`), and symlinks gitignored
 * `agent/` house rules & `:3090` launcher back to `the-ivory-tower/studio-kit/`.
 */
import { chmodSync, existsSync, mkdirSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ivoryRoot = resolve(__dirname, '..', '..')
const devRoot = resolve(ivoryRoot, '..')

function parseArgs(argv) {
  const pos = []
  const flags = {}
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const k = a.slice(2)
      flags[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true'
    } else {
      pos.push(a)
    }
  }
  return { pos, flags }
}

const { pos, flags } = parseArgs(process.argv)
const pkgName = pos[0]
if (!pkgName || !/^dsh-[a-z0-9-]+$/.test(pkgName)) {
  console.error('Usage: new-brick.mjs <dsh-pkg-name> --desc "..." [--keywords "a,b"] [--organ "..."]')
  process.exit(1)
}

const description = flags.desc || `Out-of-tree DeepSeek Harness Studio plugin (${pkgName}).`
const organSummary = flags.organ || description
const extraKeywords = (flags.keywords || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const targetDir = join(devRoot, pkgName)
if (existsSync(targetDir) && readdirSync(targetDir).length > 0) {
  console.error(`Refusing to overwrite non-empty directory: ${targetDir}`)
  process.exit(1)
}

mkdirSync(join(targetDir, 'src', 'shared'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'core'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'host'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'client'), { recursive: true })
mkdirSync(join(targetDir, 'test'), { recursive: true })
mkdirSync(join(targetDir, 'agent', 'scripts'), { recursive: true })
mkdirSync(join(targetDir, 'agent', 'tasks'), { recursive: true })

const pkgJson = {
  name: pkgName,
  version: '0.0.1',
  description,
  type: 'module',
  main: 'lib/index.js',
  exports: {
    '.': './lib/index.js',
    './core': './lib/core.mjs',
    './client': './lib/client.js',
    './package.json': './package.json',
  },
  files: ['lib', 'cordis.patch.yml', 'README.md', 'LICENSE'],
  repository: {
    type: 'git',
    url: `git+https://github.com/janpauldahlke/${pkgName}.git`,
  },
  homepage: `https://github.com/janpauldahlke/${pkgName}#readme`,
  bugs: {
    url: `https://github.com/janpauldahlke/${pkgName}/issues`,
  },
  publishConfig: {
    access: 'public',
  },
  scripts: {
    build: 'node build.mjs && tsc --noEmit',
    prepare: 'node build.mjs',
    prepublishOnly: 'npm run build && npm test',
    test: 'node build.mjs && node --test "test/**/*.test.mjs"',
  },
  keywords: [
    'dsh-plugin',
    'deepseek-harness',
    'deepseek-harness-plugin',
    'dsh',
    'cordis',
    'cordis-plugin',
    'ivory-tower',
    ...extraKeywords,
  ],
  dsh: {
    bundle: {
      patch: './cordis.patch.yml',
    },
    client: {
      platform: 'web',
      inject: [],
    },
  },
  devDependencies: {
    '@types/node': '^22.0.0',
    'dsh-build-tools': '^0.2.0',
    esbuild: '^0.25.0',
    typescript: '^5.6.0',
  },
  author: {
    name: 'Jan (HagbardCeline)',
    email: 'janpauldahlke@gmail.com',
  },
  license: 'MIT',
  engines: {
    node: '>=20',
  },
}

writeFileSync(join(targetDir, 'package.json'), JSON.stringify(pkgJson, null, 2) + '\n', 'utf8')

writeFileSync(
  join(targetDir, 'LICENSE'),
  `MIT License

Copyright (c) 2026 Jan (HagbardCeline) / janpauldahlke

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,
  'utf8',
)

writeFileSync(
  join(targetDir, '.gitignore'),
  `# Secrets / machine pins (never publish)
ENV.md
.env
.env.*
!.env.local.example
*.key
*.tgz

# Build / deps (note: lib/ IS tracked in git)
node_modules/
dist/
out/
.probe/
*.log
.DS_Store
.idea/

# Session leftovers / long-horizon inject
**/.dsh-session
.dsh/
STATUS.md

# Local agent working set & specs (never published)
AGENTS.md
agent/
agents/
.agents/
plan/
operator/
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'cordis.patch.yml'),
  `- insert:
  - id: ${pkgName}
    name: ${pkgName}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'build.mjs'),
  `/**
 * ${pkgName} build — via shared dsh-build-tools.
 *
 * Emits:
 * - lib/index.js   (ESM, node) — Cordis host face (@deepseek-ai/* external)
 * - lib/client.js  (CJS, browser) — ModuleLoader-wrapped web client face
 * - lib/core.mjs   (ESM, node) — hermetic core logic (zero @deepseek-ai/* externals)
 */
import { buildDshPlugin } from 'dsh-build-tools'

await buildDshPlugin({
  modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }],
})
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        target: 'es2024',
        module: 'esnext',
        moduleResolution: 'bundler',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        allowImportingTsExtensions: true,
        types: ['node'],
      },
      include: ['src'],
    },
    null,
    2,
  ) + '\n',
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'types.d.ts'),
  `/**
 * Minimal ambient declarations for DeepSeek Harness host types.
 * Never value-import @deepseek-ai/* in out-of-tree bundles unless guaranteed by profile resolution.
 */
declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
  }
  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    on?(event: string, listener: (...args: any[]) => unknown): () => void
    logger?: (plugin: string) => Logger
    [key: string]: unknown
  }
}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'shared', 'types.ts'),
  `/**
 * ${pkgName} — shared constants & public type authority.
 */
export const PLUGIN = '${pkgName}'
export const VERSION = '0.0.1'

export interface HealthProbe {
  ok: true
  plugin: typeof PLUGIN
  version: string
}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'core', 'index.ts'),
  `/**
 * ${pkgName} — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import { PLUGIN, VERSION, type HealthProbe } from '../shared/types.ts'

export { PLUGIN, VERSION }
export type { HealthProbe }

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'host', 'index.ts'),
  `/**
 * ${pkgName} — Cordis host face.
 */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION, probeHealth } from '../core/index.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth }

export function apply(ctx: Context): void {
  try {
    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch {
    /* never throw from apply */
  }
}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'client', 'index.ts'),
  `/**
 * ${pkgName} — browser client face (ModuleLoader CJS entry).
 */
import { PLUGIN } from '../shared/types.ts'

export const name = PLUGIN
export const inject: string[] = []

export function apply(): void {
  // Populated by client-facing milestones; no-op for host-only bricks.
}
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'test', '00-smoke.test.mjs'),
  `import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PLUGIN, VERSION, probeHealth } from '../lib/core.mjs'

describe('${pkgName} — M0 dual-face skeleton smoke', () => {
  it('exports deterministic identity and health probe from hermetic core', () => {
    const res = probeHealth()
    assert.equal(res.ok, true)
    assert.equal(res.plugin, '${pkgName}')
    assert.equal(PLUGIN, '${pkgName}')
    assert.equal(VERSION, '0.0.1')
  })
})
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'README.md'),
  `# ${pkgName}

> **Status:** \`0.0.1\` (M0 Dual-Face Skeleton — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))

${description}

## Bounded Context (*Fachlichkeit*)

${organSummary}

- **English-first, domain-neutral core:** All tool schemas, error codes, and UI chrome stay domain-neutral and provider-agnostic (\`llama.cpp\` local *and* OpenRouter / cloud).
- **Dual-face packaging:** Built with [\`dsh-build-tools\`](https://github.com/janpauldahlke/dsh-build-tools) (\`lib/index.js\` ESM host + \`lib/client.js\` CJS \`__ModuleLoader__\` client + \`lib/core.mjs\` hermetic core for \`node --test\`).

## Development

\`\`\`sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
\`\`\`

## License

MIT — see [\`LICENSE\`](./LICENSE).
`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'AGENTS.md'),
  `## Long horizon
Before coding, read \`.dsh/task-status-inject.md\` if present — it is binding current task state.
Use \`status_*\` tools to update Next (≤3), in-flight, done (with verify), and blocked.

## Ivory Tower Studio Rules (READ FIRST — NO SIBLING GREPPING)
1. **NEVER \`rg\`, \`grep\`, \`find\`, or \`read\` outside this repository (\`../\` is off-limits)** unless explicitly instructed by the operator.
2. Read \`agent/STUDIO-WORKFLOW.md\` and \`agent/DSH_PLUGIN_CONTRACT.md\` (symlinked from \`the-ivory-tower/studio-kit/\`) for all Cordis, tool, route, \`ctx.effect\`, and build contracts.
3. **Sacred ports:** NEVER touch \`:3080\`, \`:8080\`, or \`:11434\`; never run \`pkill dsh\` or \`pkill node\`. Use \`:3090\` (\`./agent/scripts/boot-3090.sh\`) only when requested.
4. Keep \`${pkgName}\` strictly English-first, domain-neutral, and provider-agnostic.
`,
  'utf8',
)

symlinkSync('../../the-ivory-tower/studio-kit/STUDIO-WORKFLOW.md', join(targetDir, 'agent', 'STUDIO-WORKFLOW.md'))
symlinkSync('../../the-ivory-tower/studio-kit/DSH_PLUGIN_CONTRACT.md', join(targetDir, 'agent', 'DSH_PLUGIN_CONTRACT.md'))
symlinkSync('../../the-ivory-tower/studio-kit/STUDIO_CONTRACTS.d.ts', join(targetDir, 'agent', 'STUDIO_CONTRACTS.d.ts'))
symlinkSync('../../../the-ivory-tower/studio-kit/scripts/boot-3090.sh', join(targetDir, 'agent', 'scripts', 'boot-3090.sh'))

console.log(`[new-brick] scaffolded ${targetDir}`)
