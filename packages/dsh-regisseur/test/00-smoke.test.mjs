import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PLUGIN, VERSION, probeHealth } from '../lib/core.mjs'

describe('dsh-regisseur — M0 dual-face skeleton smoke', () => {
  it('exports deterministic identity and health probe from hermetic core', () => {
    const res = probeHealth()
    assert.equal(res.ok, true)
    assert.equal(res.plugin, 'dsh-regisseur')
    assert.equal(PLUGIN, 'dsh-regisseur')
    assert.equal(VERSION, '0.0.1')
  })
})
