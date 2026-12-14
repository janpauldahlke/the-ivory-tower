import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  NAME,
  STUDIO_EXTERNAL_PLUGINS,
  STUDIO_MODES,
  STUDIO_ORGANS,
  STUDIO_TOOL_CATEGORIES,
  VERSION,
  getStudioOrgan,
  isValidStudioTailToolSchema,
  probeStudioUmbrella,
} from '../lib/index.js'

describe('the-ivory-tower umbrella package', () => {
  it('exports frozen 11-module Studio manifest and health probe', () => {
    assert.equal(NAME, 'the-ivory-tower')
    assert.equal(VERSION, '0.3.0')
    assert.equal(STUDIO_ORGANS.length, 11)
    assert.equal(Object.isFrozen(STUDIO_ORGANS), true)
    assert.deepEqual(STUDIO_MODES, ['plan', 'build', 'review'])
    assert.deepEqual(STUDIO_TOOL_CATEGORIES, [
      'archive-intake',
      'archive-admin',
      'planning',
      'plates',
      'review',
    ])

    const galley = getStudioOrgan('dsh-galley')
    assert.equal(galley?.version, '0.2.11')
    assert.equal(galley?.serviceKey, 'galley')
    const echo = getStudioOrgan('dsh-echo')
    assert.equal(echo?.version, '0.1.0')
    assert.equal(echo?.serviceKey, 'echo')
    assert.equal(echo?.layer, 'knowledge')
    const morgue = getStudioOrgan('dsh-morgue')
    assert.equal(morgue?.version, '0.1.0')
    assert.equal(morgue?.serviceKey, 'morgue')
    assert.equal(morgue?.layer, 'compliance')
    assert.equal(getStudioOrgan('nonexistent-pkg'), null)

    const probe = probeStudioUmbrella()
    assert.equal(probe.ok, true)
    assert.equal(probe.organCount, 11)

    assert.equal(Object.isFrozen(STUDIO_EXTERNAL_PLUGINS), true)
    const cachePilot = STUDIO_EXTERNAL_PLUGINS.find((p) => p.name === 'dsh-cache-pilot')
    assert.ok(cachePilot, 'STUDIO_EXTERNAL_PLUGINS must include dsh-cache-pilot')
    assert.equal(cachePilot.spec, 'dsh-cache-pilot@0.2.0')
    assert.equal(cachePilot.license, 'MIT')
    assert.equal(cachePilot.defaultConfig.uiMode, 'headless')
  })

  it('validates closed StudioTailToolSchema objects deterministically', () => {
    assert.equal(
      isValidStudioTailToolSchema({
        type: 'object',
        additionalProperties: false,
        required: ['query'],
        properties: {
          query: { type: 'string', description: 'Search query' },
          tags: { type: 'array', description: 'Optional tags', items: { type: 'string' } },
        },
      }),
      true,
    )

    assert.equal(
      isValidStudioTailToolSchema({
        type: 'object',
        additionalProperties: true,
        required: [],
        properties: {},
      }),
      false,
    )
    assert.equal(
      isValidStudioTailToolSchema({
        type: 'object',
        additionalProperties: false,
        required: ['missingProp'],
        properties: {},
      }),
      false,
    )
  })

  it('whitelists only public code & README in package.json files (hiding internal operator/packages/scripts)', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    assert.equal(pkg.name, 'the-ivory-tower')
    assert.equal(pkg.version, '0.3.0')
    assert.deepEqual(pkg.files, ['lib', 'README.md', 'LICENSE'])
    for (const internal of ['operator', 'techtalk', 'ARCHITECTURE.md', 'BACKLOG.md', 'packages', 'scripts', 'docs']) {
      assert.equal(pkg.files.includes(internal), false, `${internal} must not ship in root npm tarball`)
    }
  })
})
