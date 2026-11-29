import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_STUDIO_CONFIG,
  MAX_EXTRA_PRESERVE_RULES,
  MAX_EXTRA_RULE_LENGTH,
  MAX_EXTRA_RULES_TOTAL_LENGTH,
  VALID_LANGUAGE_POLICIES,
  resolveStudioConfig,
} from '../lib/core.mjs'

describe('resolveStudioConfig', () => {
  it('returns frozen defaults when config is undefined or empty object', () => {
    const fromUndefined = resolveStudioConfig(undefined)
    assert.equal(fromUndefined, DEFAULT_STUDIO_CONFIG)
    assert.equal(fromUndefined.enabled, true)
    assert.equal(fromUndefined.languagePolicy, 'preserve-conversation')
    assert.deepEqual(fromUndefined.extraPreserveRules, [])
    assert.equal(Object.isFrozen(fromUndefined), true)
    assert.equal(Object.isFrozen(fromUndefined.extraPreserveRules), true)

    const fromEmpty = resolveStudioConfig({})
    assert.deepEqual(fromEmpty, DEFAULT_STUDIO_CONFIG)
    assert.equal(Object.isFrozen(fromEmpty), true)
  })

  it('accepts all valid languagePolicy variants and enabled booleans', () => {
    assert.deepEqual(VALID_LANGUAGE_POLICIES, ['preserve-conversation', 'en', 'de'])

    for (const policy of VALID_LANGUAGE_POLICIES) {
      const cfg = resolveStudioConfig({ enabled: false, languagePolicy: policy })
      assert.equal(cfg.enabled, false)
      assert.equal(cfg.languagePolicy, policy)
    }
  })

  it('trims valid extraPreserveRules and freezes the normalized list', () => {
    const cfg = resolveStudioConfig({
      extraPreserveRules: [
        '  Keep exact AFB I-III operator annotations verbatim.  ',
        '\tPreserve CEFR level tags (A2-C1).\t',
      ],
    })
    assert.deepEqual(cfg.extraPreserveRules, [
      'Keep exact AFB I-III operator annotations verbatim.',
      'Preserve CEFR level tags (A2-C1).',
    ])
    assert.equal(Object.isFrozen(cfg.extraPreserveRules), true)
  })

  it('accepts exact boundary caps (5 items, 200 chars per item, 600 total chars)', () => {
    const threeBy200 = [
      'a'.repeat(MAX_EXTRA_RULE_LENGTH),
      'b'.repeat(MAX_EXTRA_RULE_LENGTH),
      'c'.repeat(MAX_EXTRA_RULE_LENGTH),
    ]
    const cfg600 = resolveStudioConfig({ extraPreserveRules: threeBy200 })
    assert.equal(cfg600.extraPreserveRules.join('').length, MAX_EXTRA_RULES_TOTAL_LENGTH)

    const fiveShort = Array.from({ length: MAX_EXTRA_PRESERVE_RULES }, (_, i) => `Rule #${i + 1}`)
    const cfg5 = resolveStudioConfig({ extraPreserveRules: fiveShort })
    assert.equal(cfg5.extraPreserveRules.length, 5)
  })

  it('rejects unknown top-level keys with exact StudioCompactionConfig prefix', () => {
    assert.throws(
      () => resolveStudioConfig({ unknownOption: true }),
      /StudioCompactionConfig: unknown key "unknownOption"/,
    )
  })

  it('rejects non-object config inputs', () => {
    for (const bad of [null, [], 'en', 42, false]) {
      assert.throws(() => resolveStudioConfig(bad), /StudioCompactionConfig:/)
    }
  })

  it('rejects invalid enabled or languagePolicy values', () => {
    assert.throws(() => resolveStudioConfig({ enabled: 'yes' }), /"enabled" must be a boolean/)
    assert.throws(
      () => resolveStudioConfig({ languagePolicy: 'fr' }),
      /invalid "languagePolicy" "fr"/,
    )
    assert.throws(() => resolveStudioConfig({ languagePolicy: 123 }), /invalid "languagePolicy"/)
  })

  it('rejects invalid extraPreserveRules (type, count, empty, multi-line, per-item & total caps)', () => {
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: 'not-an-array' }),
      /"extraPreserveRules" must be an array/,
    )
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: [42] }),
      /"extraPreserveRules\[0\]" must be a string/,
    )
    assert.throws(
      () =>
        resolveStudioConfig({
          extraPreserveRules: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'],
        }),
      /exceeds max 5 items/,
    )
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: ['   '] }),
      /"extraPreserveRules\[0\]" must not be empty/,
    )
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: ['line one\nline two'] }),
      /must be single-line/,
    )
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: ['line one\rline two'] }),
      /must be single-line/,
    )
    assert.throws(
      () => resolveStudioConfig({ extraPreserveRules: ['x'.repeat(MAX_EXTRA_RULE_LENGTH + 1)] }),
      /exceeds max 200 chars/,
    )
    assert.throws(
      () =>
        resolveStudioConfig({
          extraPreserveRules: [
            'a'.repeat(200),
            'b'.repeat(200),
            'c'.repeat(200),
            'd',
          ],
        }),
      /total length exceeds max 600 chars/,
    )
  })
})
