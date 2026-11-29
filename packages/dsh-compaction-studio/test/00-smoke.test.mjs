import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PLUGIN, VERSION, probeHealth } from '../lib/core.mjs'

describe('dsh-compaction-studio — M0 dual-face skeleton smoke', () => {
  it('exports deterministic identity and health probe from hermetic core', () => {
    const res = probeHealth()
    assert.equal(res.ok, true)
    assert.equal(res.plugin, 'dsh-compaction-studio')
    assert.equal(PLUGIN, 'dsh-compaction-studio')
    assert.equal(VERSION, '0.1.1')
  })
})
