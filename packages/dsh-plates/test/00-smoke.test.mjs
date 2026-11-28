import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PLUGIN, VERSION, probeHealth } from '../lib/core.mjs'

describe('dsh-plates — identity smoke', () => {
  it('exports deterministic identity and health probe from hermetic core', () => {
    const res = probeHealth()
    assert.equal(res.ok, true)
    assert.equal(res.plugin, 'dsh-plates')
    assert.equal(PLUGIN, 'dsh-plates')
    assert.equal(VERSION, '0.1.1')
  })
})
