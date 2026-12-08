#!/usr/bin/env node
// scripts/verify-conformance.mjs — Studio Monorepo Plugin Conformance Gate.
//
// Mechanically enforces the Six Ivory Tower Seam Laws across every runtime
// packages/dsh-* bundle on both local CLI (pnpm run verify:conformance)
// and GitHub Actions CI:
// 1. Manifest & Bundle Metadata (main, exports, files hygiene, dsh.bundle, dsh.client).
// 2. Client Bundle Isolation (window.__ModuleLoader__.load CJS wrapper, zero .css sidecars,
//    only allowed PLATFORM_EXTERNALS / @deepseek-ai/ requires).
// 3. Host ctx.effect Disposer Law (every ctx.effect(fn) returns a teardown function).
// 4. Raw Wire JSON Schema Law (every ctx.tools.register uses closed root
//    { type: 'object', additionalProperties: false, properties, required } and
//    output: { schema: { type: 'object' }, render }).
// 5. Around-Dispatch Waterfall Law (every 'tools/execute' and 'agent/pre-step' listener
//    delegates cleanly to next() without swallowing or aborting the chain).
// 6. Tracked lib/ Sync Gate (git status --porcelain -- packages/*/lib).
import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'
import { STUDIO_ORGANS } from '../lib/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '..')
const packagesDir = join(repoRoot, 'packages')

const ALLOWED_CLIENT_REQUIRES = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
])

function isAllowedClientRequire(specifier) {
  return ALLOWED_CLIENT_REQUIRES.has(specifier) || specifier.startsWith('@deepseek-ai/')
}

async function verifyBundle(pkgName, pkgDir, errors) {
  const pkgJsonPath = join(pkgDir, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))

  // 1. Manifest & files hygiene
  if (pkg.main !== 'lib/index.js' && pkg.main !== './lib/index.js') {
    errors.push(`${pkgName}: package.json#main must be "lib/index.js" (got ${JSON.stringify(pkg.main)})`)
  }
  if (!pkg.exports?.['.'] || !pkg.exports?.['./client'] || !pkg.exports?.['./package.json']) {
    errors.push(`${pkgName}: package.json#exports must include ".", "./client", and "./package.json"`)
  }
  if (!pkg.dsh?.bundle?.patch || pkg.dsh?.client?.platform !== 'web') {
    errors.push(`${pkgName}: package.json#dsh must declare both dsh.bundle.patch and dsh.client.platform="web"`)
  }
  const filesList = Array.isArray(pkg.files) ? pkg.files : []
  for (const forbidden of ['src', 'src/', 'agent', 'agent/', '.dsh', 'operator']) {
    if (filesList.includes(forbidden)) {
      errors.push(`${pkgName}: package.json#files must never include "${forbidden}"`)
    }
  }
  const patchRel = String(pkg.dsh?.bundle?.patch ?? '').replace(/^\.\//, '')
  if (!patchRel || !existsSync(join(pkgDir, patchRel))) {
    errors.push(`${pkgName}: missing cordis patch file "${patchRel}"`)
  }

  // 2. Client bundle wrapper + external require audit in isolated VM
  const clientPath = join(pkgDir, 'lib', 'client.js')
  if (!existsSync(clientPath)) {
    errors.push(`${pkgName}: missing built client bundle lib/client.js`)
  } else {
    const clientCode = readFileSync(clientPath, 'utf8')
    if (!clientCode.startsWith('window.__ModuleLoader__.load(')) {
      errors.push(`${pkgName}: lib/client.js does not start with window.__ModuleLoader__.load(`)
    }
    const strippedFooter = clientCode.replace(/\n\/\/# sourceMappingURL=[^\n]+\s*$/, '').trimEnd()
    if (!strippedFooter.endsWith('return module.exports; } });')) {
      errors.push(`${pkgName}: lib/client.js does not end with standard ModuleLoader footer`)
    }

    /** @type { { id: string, factory: (req: (id: string) => any) => any } | null } */
    let loaded = null
    const sandbox = {
      window: {
        __ModuleLoader__: {
          load(entry) {
            loaded = entry
          },
        },
      },
      console,
    }
    vm.runInNewContext(clientCode, sandbox, { filename: clientPath })
    if (!loaded || loaded.id !== pkg.name || typeof loaded.factory !== 'function') {
      errors.push(`${pkgName}: lib/client.js registered invalid ModuleLoader id (${loaded?.id})`)
    } else {
      /** @type {string[]} */
      const requiredIds = []
      const stubRequire = (/** @type {string} */ id) => {
        requiredIds.push(id)
        if (id.endsWith('.css')) {
          errors.push(`${pkgName}: lib/client.js requires forbidden CSS sidecar "${id}"`)
        }
        if (!isAllowedClientRequire(id)) {
          errors.push(`${pkgName}: lib/client.js requires non-platform module "${id}"`)
        }
        return new Proxy(
          function () {
            return null
          },
          {
            get(_t, prop) {
              if (prop === '__esModule') return true
              return () => null
            },
          },
        )
      }
      const clientExports = loaded.factory(stubRequire)
      if (typeof clientExports?.apply !== 'function') {
        errors.push(`${pkgName}: lib/client.js must export an apply(ctx) function`)
      }
    }
  }

  // 3. Host face: Cordis probe, ctx.effect disposers, JSON Schemas & Waterfalls
  const hostPath = join(pkgDir, 'lib', 'index.js')
  if (!existsSync(hostPath)) {
    errors.push(`${pkgName}: missing built host bundle lib/index.js`)
    return { tools: 0, routes: 0 }
  }

  const hostMod = await import(pathToFileURL(hostPath).href)
  const applyFn = hostMod.apply ?? hostMod.default?.apply
  if (typeof applyFn !== 'function') {
    errors.push(`${pkgName}: lib/index.js must export apply(ctx)`)
    return { tools: 0, routes: 0 }
  }

  /** @type {Array<() => void>} */
  const disposers = []
  /** @type {Array<{ event: string, fn: (...args: any[]) => any }>} */
  const listeners = []
  let toolCount = 0
  let routeCount = 0

  const makeProbeCtx = () => {
    const ctx = {
      config: {},
      logger: () => ({ debug() {}, info() {}, warn() {}, error() {} }),
      effect(fn, label) {
        const d = fn()
        if (typeof d !== 'function') {
          errors.push(`${pkgName}: ctx.effect(${label ?? 'unnamed'}) did not return a teardown function`)
        } else {
          disposers.push(d)
        }
        return d
      },
      provide(_serviceName, _impl) {
        return () => {}
      },
      inject(_deps, cb) {
        cb(makeProbeCtx())
        return () => {}
      },
      on(event, fn) {
        listeners.push({ event, fn })
        return () => {}
      },
      llm: {
        async *stream() {},
      },
      workspaceRegistry: {
        list: () => [],
        ensure: async () => ({ workspaceId: 'ws-probe' }),
      },
      webServer: {
        register(route) {
          routeCount += 1
          if (typeof route?.handler !== 'function') {
            errors.push(`${pkgName}: webServer.register(${route?.path}) must use Node (req, res) handler`)
          }
          return () => {}
        },
      },
      tools: {
        guard(_fn) {
          return () => {}
        },
        register(def) {
          toolCount += 1
          const p = def?.parameters
          if (!p || p.type !== 'object' || p.additionalProperties !== false) {
            errors.push(
              `${pkgName}: tool "${def?.name}" parameters must have root { type: "object", additionalProperties: false }`,
            )
          }
          if (!p?.properties || typeof p.properties !== 'object' || Array.isArray(p.properties)) {
            errors.push(`${pkgName}: tool "${def?.name}" parameters must declare properties{}`)
          }
          if (
            p?.required !== undefined &&
            (!Array.isArray(p.required) || !p.required.every((k) => typeof k === 'string' && k in p.properties))
          ) {
            errors.push(`${pkgName}: tool "${def?.name}" required[] must be an array of declared property keys`)
          }
          if (def?.output?.schema?.type !== 'object' || typeof def?.output?.render !== 'function') {
            errors.push(
              `${pkgName}: tool "${def?.name}" output must declare { schema: { type: "object" }, render(args, value) }`,
            )
          }
          return () => {}
        },
      },
    }
    return ctx
  }

  applyFn(makeProbeCtx())

  // 4. Verify around-dispatch waterfalls delegate to next()
  for (const { event, fn } of listeners) {
    if (event === 'tools/execute') {
      const sentinel = { content: [{ type: 'text', text: 'ok' }], isError: false }
      let nextCalled = false
      const res = await fn({ name: 'probe_tool', arguments: {}, agent: { sessionId: 's-probe' } }, async () => {
        nextCalled = true
        return sentinel
      })
      if (!nextCalled || res !== sentinel) {
        errors.push(`${pkgName}: 'tools/execute' waterfall listener failed to delegate and return next()!`)
      }
    } else if (event === 'agent/pre-step') {
      const enterDecision = { kind: 'skip' }
      let nextCalled = false
      const res = await fn(
        { agent: { sessionId: 's-probe', session: { header: { id: 's-probe' }, surface: { nodes: [] } } }, messages: [], turn: 1, step: 1 },
        async () => {
          nextCalled = true
          return enterDecision
        },
      )
      if (!nextCalled || res !== enterDecision) {
        errors.push(`${pkgName}: 'agent/pre-step' waterfall listener failed to delegate to next()!`)
      }
    }
  }

  // 5. Cleanly invoke all teardown disposers
  for (const dispose of disposers.reverse()) {
    await dispose()
  }

  return { tools: toolCount, routes: routeCount }
}

async function main() {
  const tmp = mkdtempSync(join(tmpdir(), 'ivory-conformance-'))
  process.env.IVORY_COURSES_ROOT = join(tmp, 'courses')
  process.env.IVORY_FUNDUS_DIR = join(tmp, 'fundus')

  /** @type {string[]} */
  const errors = []
  try {
    const entries = readdirSync(packagesDir, { withFileTypes: true })
      .filter(
        (e) =>
          e.isDirectory() &&
          e.name.startsWith('dsh-') &&
          e.name !== 'dsh-build-tools' &&
          existsSync(join(packagesDir, e.name, 'package.json')),
      )
      .map((e) => e.name)
      .sort()

    const expectedOrgans = STUDIO_ORGANS.map((o) => o.name).sort()
    const missingFromDisk = expectedOrgans.filter((name) => !entries.includes(name))
    const missingFromManifest = entries.filter((name) => !expectedOrgans.includes(name))
    if (missingFromDisk.length > 0 || missingFromManifest.length > 0) {
      errors.push(
        `STUDIO_ORGANS drift between lib/index.js and packages/: missingFromDisk=[${missingFromDisk.join(', ')}] missingFromManifest=[${missingFromManifest.join(', ')}]`,
      )
    }

    for (const pkgName of entries) {
      const beforeErrs = errors.length
      const stats = await verifyBundle(pkgName, join(packagesDir, pkgName), errors)
      if (errors.length === beforeErrs) {
        console.log(
          `✓ ${pkgName.padEnd(24)} conformance OK (primeTools=${stats.tools}, httpRoutes=${stats.routes})`,
        )
      }
    }

    // 6. Ensure built lib/ artifacts match git working tree (zero stale-bundle commits)
    const libDiff = execSync('git status --porcelain -- "packages/*/lib"', {
      cwd: repoRoot,
      encoding: 'utf8',
    }).trim()
    if (libDiff.length > 0) {
      errors.push(`Uncommitted or drifted files under packages/*/lib:\n${libDiff}`)
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }

  if (errors.length > 0) {
    console.error(`\nCONFORMANCE FAILED (${errors.length} violation(s)):`)
    for (const err of errors) console.error(`  ✗ ${err}`)
    process.exit(1)
  }

  console.log('\nALL STUDIO BUNDLES PASSED CONFORMANCE GATES.')
}

await main()
