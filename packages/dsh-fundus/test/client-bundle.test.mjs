import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = join(root, 'lib', 'client.js')

/** Known ModuleLoader platform externals for dsh web client bundles. */
const PLATFORM_EXTERNALS = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-ui-sidebar-right',
  '@deepseek-ai/dsh-client-locale',
])

describe('client bundle', () => {
  it('emits ModuleLoader CJS with no css sidecar and only platform requires', () => {
    assert.equal(existsSync(clientPath), true)
    assert.equal(existsSync(join(root, 'lib', 'client.css')), false)
    const src = readFileSync(clientPath, 'utf8')
    assert.ok(
      src.startsWith('window.__ModuleLoader__.load({ id: "dsh-fundus"') ||
        src.startsWith("window.__ModuleLoader__.load({ id: 'dsh-fundus'"),
      'client.js must start with ModuleLoader.load for dsh-fundus',
    )
    assert.match(src, /data-dsh-fundus/)
    const reqs = [...src.matchAll(/require\((["'])([^"']+)\1\)/g)].map((m) => m[2])
    for (const r of reqs) {
      assert.ok(PLATFORM_EXTERNALS.has(r), `unexpected require(${r})`)
    }
    assert.equal(
      /from\s+["']node:|require\(["']node:/.test(src),
      false,
      'client.js must not import node:* modules',
    )
    assert.match(src, /\.docx/)
    assert.match(src, /unimported-missions|importFromWebMission|Aus Web-Mission/)
  })
})
