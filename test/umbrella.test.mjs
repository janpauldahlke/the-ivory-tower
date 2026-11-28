import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  NAME,
  STUDIO_MODES,
  STUDIO_ORGANS,
  STUDIO_TOOL_CATEGORIES,
  VERSION,
  getStudioOrgan,
  isValidStudioTailToolSchema,
  probeStudioUmbrella,
} from '../lib/index.js'

describe('the-ivory-tower umbrella package', () => {
  it('exports frozen 9-organ Studio manifest and health probe', () => {
    assert.equal(NAME, 'the-ivory-tower')
    assert.equal(VERSION, '0.1.0')
    assert.equal(STUDIO_ORGANS.length, 9)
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
    assert.equal(galley?.version, '0.2.7')
    assert.equal(galley?.serviceKey, 'galley')
    assert.equal(getStudioOrgan('nonexistent-pkg'), null)

    const probe = probeStudioUmbrella()
    assert.equal(probe.ok, true)
    assert.equal(probe.organCount, 9)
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

  it('whitelists only public code & architecture docs in package.json files (hiding internal reviews/metrics/backlog)', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    assert.equal(pkg.name, 'the-ivory-tower')
    assert.equal(pkg.version, '0.1.0')
    assert.deepEqual(pkg.files, ['lib', 'README.md', 'ARCHITECTURE.md', 'LICENSE'])
    for (const internal of ['reviews', 'metrics', 'BACKLOG.md', 'MONOREPO_MIGRATION.md', 'studio-kit']) {
      assert.equal(pkg.files.includes(internal), false, `${internal} must not ship in npm tarball`)
    }
  })
})
