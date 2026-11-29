#!/usr/bin/env node
/**
 * Monorepo Scaffolder for New Ivory Tower `dsh-*` Studio Leaf Packages.
 *
 * Usage:
 *   pnpm run new-brick dsh-<name> --desc "..." [--keywords "k1,k2"] [--title "My Leaf"]
 *
 * Scaffolds `packages/dsh-<name>` directly inside the monorepo (zero `git init`,
 * zero `agent/` symlinks, `"dsh-build-tools": "workspace:*"`, exact toolchain pins,
 * monorepo `repository.directory` metadata, and path-scoped `.cursor/rules/dsh-<name>.mdc`).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '..')

function parseArgs(argv) {
  const pos = []
  const flags = {}
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') continue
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
  console.error('Usage: pnpm run new-brick <dsh-pkg-name> --desc "..." [--title "..."] [--keywords "a,b"]')
  process.exit(1)
}

const description = flags.desc || `Composable DeepSeek Harness Studio plugin (${pkgName}).`
const displayTitle =
  flags.title ||
  pkgName
    .replace(/^dsh-/, '')
    .replace(/-/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
const extraKeywords = (flags.keywords || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const targetDir = join(repoRoot, 'packages', pkgName)
if (existsSync(targetDir) && readdirSync(targetDir).length > 0) {
  console.error(`Refusing to overwrite non-empty package directory: ${targetDir}`)
  process.exit(1)
}

mkdirSync(join(targetDir, 'src', 'shared'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'core'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'host'), { recursive: true })
mkdirSync(join(targetDir, 'src', 'client'), { recursive: true })
mkdirSync(join(targetDir, 'locale'), { recursive: true })
mkdirSync(join(targetDir, 'test'), { recursive: true })

const pkgJson = {
  name: pkgName,
  version: '0.1.0',
  description,
  type: 'module',
  main: 'lib/index.js',
  exports: {
    '.': './lib/index.js',
    './core': './lib/core.mjs',
    './client': './lib/client.js',
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
    './package.json': './package.json',
  },
  files: ['lib', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'README.md', 'LICENSE'],
  repository: {
    type: 'git',
    url: 'git+https://github.com/janpauldahlke/the-ivory-tower.git',
    directory: `packages/${pkgName}`,
  },
  homepage: `https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/${pkgName}#readme`,
  bugs: {
    url: 'https://github.com/janpauldahlke/the-ivory-tower/issues',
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
    'dsh-build-tools': 'workspace:*',
    esbuild: '0.25.12',
    typescript: '5.9.3',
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
  readFileExistsOrFallback(join(repoRoot, 'LICENSE')),
  'utf8',
)

writeFileSync(
  join(targetDir, 'cordis.patch.yml'),
  `- insert:\n  - id: ${pkgName}\n    name: ${pkgName}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'locale', 'en.json'),
  JSON.stringify({ meta: { title: displayTitle, description } }, null, 2) + '\n',
  'utf8',
)
writeFileSync(
  join(targetDir, 'locale', 'de.json'),
  JSON.stringify({ meta: { title: displayTitle, description } }, null, 2) + '\n',
  'utf8',
)
writeFileSync(
  join(targetDir, 'icon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1C1917" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'build.mjs'),
  `import { buildDshPlugin } from 'dsh-build-tools'\n\nawait buildDshPlugin({\n  modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }],\n})\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'tsconfig.json'),
  JSON.stringify(
    {
      extends: '../../tsconfig.base.json',
      include: ['src'],
    },
    null,
    2,
  ) + '\n',
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'types.d.ts'),
  `declare module '@deepseek-ai/cordis' {\n  export interface Logger {\n    debug?: (...args: unknown[]) => void\n    info?: (...args: unknown[]) => void\n    warn?: (...args: unknown[]) => void\n    error?: (...args: unknown[]) => void\n  }\n  export interface Context {\n    effect(disposer: () => unknown, label?: string): void\n    inject(names: string[], fn: (ctx: Context) => void): void\n    provide?(name: string, value: unknown): () => void\n    on?(event: string, listener: (...args: any[]) => unknown, opts?: { global?: boolean }): () => void\n    logger?: (plugin: string) => Logger\n    [key: string]: unknown\n  }\n}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'shared', 'types.ts'),
  `export const PLUGIN = '${pkgName}'\nexport const VERSION = '0.1.0'\n\nexport interface HealthProbe {\n  ok: true\n  plugin: typeof PLUGIN\n  version: string\n}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'core', 'index.ts'),
  `import { PLUGIN, VERSION, type HealthProbe } from '../shared/types.ts'\n\nexport { PLUGIN, VERSION }\nexport type { HealthProbe }\n\nexport function probeHealth(): HealthProbe {\n  return { ok: true, plugin: PLUGIN, version: VERSION }\n}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'host', 'index.ts'),
  `import type { Context } from '@deepseek-ai/cordis'\nimport { PLUGIN, VERSION, probeHealth } from '../core/index.ts'\n\nexport const name = PLUGIN\nexport const inject: string[] = []\nexport { PLUGIN, VERSION, probeHealth }\n\nexport function apply(ctx: Context): void {\n  try {\n    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)\n  } catch {\n    /* never throw from apply */\n  }\n}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'src', 'client', 'index.ts'),
  `import { PLUGIN } from '../shared/types.ts'\n\nexport const name = PLUGIN\nexport const inject: string[] = []\n\nexport function apply(): void {}\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'test', '00-smoke.test.mjs'),
  `import { describe, it } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { PLUGIN, VERSION, probeHealth } from '../lib/core.mjs'\n\ndescribe('${pkgName} — smoke', () => {\n  it('exports deterministic identity and health probe from hermetic core', () => {\n    const res = probeHealth()\n    assert.equal(res.ok, true)\n    assert.equal(res.plugin, '${pkgName}')\n    assert.equal(PLUGIN, '${pkgName}')\n    assert.equal(VERSION, '0.1.0')\n  })\n})\n`,
  'utf8',
)

writeFileSync(
  join(targetDir, 'README.md'),
  `# ${pkgName}\n\n${description}\n\nPart of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio monorepo for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).\n\n## Development\n\n\`\`\`sh\npnpm --filter ${pkgName} run build\npnpm --filter ${pkgName} test\n\`\`\`\n\n## License\n\nMIT — see [\`LICENSE\`](./LICENSE).\n`,
  'utf8',
)

const cursorRulePath = join(repoRoot, '.cursor', 'rules', `${pkgName}.mdc`)
if (!existsSync(cursorRulePath)) {
  mkdirSync(dirname(cursorRulePath), { recursive: true })
  writeFileSync(
    cursorRulePath,
    `---\ndescription: Scoped rules for packages/${pkgName}\nglobs: ["packages/${pkgName}/**"]\nalwaysApply: false\n---\n\n# \`${pkgName}\` — Welder Scope\n\n- **Bounded Context:** ${description}\n- **Contracts:** Read \`docs/agent/DSH_PLUGIN_CONTRACT.md\` and \`lib/index.d.ts\` (never grep sibling \`packages/*\`).\n- **Inner Loop:** \`pnpm --filter ${pkgName} test\`\n`,
    'utf8',
  )
}

console.log(`[new-brick] scaffolded packages/${pkgName} + .cursor/rules/${pkgName}.mdc`)
console.log(`Next steps:\n  1. pnpm install\n  2. pnpm --filter ${pkgName} test`)

function readFileExistsOrFallback(p) {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return 'MIT License\n'
  }
}
