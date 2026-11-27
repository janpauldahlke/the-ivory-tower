import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = path.join(root, 'lib', 'client.js')

/** Allowed ModuleLoader / platform require ids (no arbitrary npm). */
const PLATFORM_EXTERNALS = new Set([
  'react',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  '@deepseek-ai/dsh-client-ui-sidebar-right',
  '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/cordis',
])

describe('client bundle', () => {
  it('is ModuleLoader-wrapped CJS with no css sidecar and only platform requires', () => {
    assert.equal(fs.existsSync(clientPath), true)
    const src = fs.readFileSync(clientPath, 'utf8')
    assert.match(src, /^window\.__ModuleLoader__\.load\(\{\s*id:\s*"dsh-plates"/)
    assert.equal(fs.existsSync(path.join(root, 'lib', 'client.css')), false)

    const requires = [...src.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1])
    for (const id of requires) {
      assert.ok(
        PLATFORM_EXTERNALS.has(id) || id.startsWith('@deepseek-ai/'),
        `unexpected require("${id}")`,
      )
    }
  })
})
