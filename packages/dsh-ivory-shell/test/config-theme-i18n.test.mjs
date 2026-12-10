import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {
  DEFAULT_BRAND_TITLE,
  resolveIvoryShellConfig,
  IVORY_PALETTE,
  IVORY_THEME_TOKENS,
  buildIvoryStylesheet,
  EN_MESSAGES,
  DE_MESSAGES,
  normalizeLocale,
  formatMessage,
  translate,
  pickLocalized,
} from '../lib/core.mjs'

describe('M1 — IvoryShellConfig strict validation', () => {
  it('resolves defaults against provided homeDir when config and env are empty', () => {
    const cfg = resolveIvoryShellConfig(undefined, {}, '/home/alice')
    assert.equal(cfg.enabled, true)
    assert.equal(cfg.autoSeedGeneralCourse, true)
    assert.equal(cfg.compactTranscriptDefault, true)
    assert.equal(cfg.brandTitle, DEFAULT_BRAND_TITLE)
    assert.equal(cfg.coursesRoot, path.resolve('/home/alice/IvoryTower/Courses'))
  })

  it('expands leading ~/ in coursesRoot and honors IVORY_COURSES_ROOT fallback', () => {
    const fromTilde = resolveIvoryShellConfig(
      { coursesRoot: '~/Studio/MyCourses', brandTitle: '  ATELIER NORD  ' },
      { IVORY_COURSES_ROOT: '/ignored/when/explicit' },
      '/Users/editor',
    )
    assert.equal(fromTilde.coursesRoot, path.resolve('/Users/editor/Studio/MyCourses'))
    assert.equal(fromTilde.brandTitle, 'ATELIER NORD')

    const fromEnv = resolveIvoryShellConfig(
      { autoSeedGeneralCourse: false },
      { IVORY_COURSES_ROOT: '~/EnvCourses' },
      '/Users/editor',
    )
    assert.equal(fromEnv.coursesRoot, path.resolve('/Users/editor/EnvCourses'))
    assert.equal(fromEnv.autoSeedGeneralCourse, false)
  })

  it('rejects unknown top-level keys, relative coursesRoot, and invalid brandTitle', () => {
    assert.throws(
      () => resolveIvoryShellConfig({ bogusKey: 123 }, {}, '/home/alice'),
      /IvoryShellConfig: unknown key "bogusKey"/,
    )
    assert.throws(
      () => resolveIvoryShellConfig([], {}, '/home/alice'),
      /plain object/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ coursesRoot: 'relative/courses' }, {}, '/home/alice'),
      /non-empty absolute path/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ coursesRoot: '   ' }, {}, '/home/alice'),
      /non-empty absolute path/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({}, { IVORY_COURSES_ROOT: './rel' }, '/home/alice'),
      /non-empty absolute path/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ brandTitle: '   ' }, {}, '/home/alice'),
      /brandTitle/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ brandTitle: 'Line 1\nLine 2' }, {}, '/home/alice'),
      /brandTitle/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ brandTitle: 'X'.repeat(41) }, {}, '/home/alice'),
      /brandTitle/,
    )
    assert.throws(
      () => resolveIvoryShellConfig({ enabled: 'yes' }, {}, '/home/alice'),
      /"enabled" must be a boolean/,
    )
  })
})

describe('M1 — Paper-first theme token pairs & stylesheet', () => {
  it('enforces { light, dark } color pairs on every --dsw-* token (zero bare strings)', () => {
    const entries = Object.entries(IVORY_THEME_TOKENS)
    assert.ok(entries.length >= 25, 'expected complete --dsw-* token override map')
    for (const [tokenName, pair] of entries) {
      assert.ok(tokenName.startsWith('--dsw-'), `token ${tokenName} must start with --dsw-`)
      assert.equal(typeof pair, 'object', `${tokenName} must be an object, not bare string`)
      assert.notEqual(pair, null)
      assert.match(pair.light, /^#[0-9A-Fa-f]{6}$/, `${tokenName}.light must be 6-digit hex`)
      assert.match(pair.dark, /^#[0-9A-Fa-f]{6}$/, `${tokenName}.dark must be 6-digit hex`)
    }
    assert.equal(IVORY_PALETTE.paper.light, '#FAF7F2')
    assert.equal(IVORY_PALETTE.desk.light, '#EFE9DF')
    assert.equal(IVORY_PALETTE.ink.light, '#1C1917')
    assert.equal(IVORY_PALETTE.line.light, '#E3DCD0')
    assert.equal(IVORY_PALETTE.correction.light, '#B3402A')
    assert.equal(IVORY_PALETTE.verified.light, '#3D6B4F')
  })

  it('publishes --ivory-* CSS custom properties and hero headline suppression', () => {
    const css = buildIvoryStylesheet()
    assert.match(css, /--ivory-paper:\s*#FAF7F2/)
    assert.match(css, /--ivory-paper-translucent:\s*rgba\(250, 247, 242, 0\.94\)/)
    assert.match(css, /--ivory-desk:\s*#EFE9DF/)
    assert.match(css, /body\[data-ds-dark-theme\]/)
    assert.match(css, /--ivory-paper-translucent:\s*rgba\(35, 32, 29, 0\.94\)/)
    assert.match(css, /--ivory-font-serif:/)
    assert.match(css, /\[data-ivory-hero="true"\]\s+\[class\*="headline"\]\s*\{\s*display:\s*none\s*!important;/)
    assert.match(css, /max-width:\s*720px/)
    assert.match(css, /clamp\(216px, 17vw, 268px\) minmax\(380px, 1fr\) clamp\(296px, 27vw, 430px\)/)
  })
})

describe('M1 — Bilingual EN/DE dictionary parity & interpolation', () => {
  it('maintains 100% identical keys and placeholder variables across EN and DE', () => {
    const enKeys = Object.keys(EN_MESSAGES).sort()
    const deKeys = Object.keys(DE_MESSAGES).sort()
    assert.deepEqual(enKeys, deKeys)

    const placeholderRegex = /\{([a-zA-Z0-9_]+)\}/g
    for (const key of enKeys) {
      const enVal = EN_MESSAGES[key]
      const deVal = DE_MESSAGES[key]
      assert.ok(typeof enVal === 'string' && enVal.trim().length > 0, `EN ${key} non-empty`)
      assert.ok(typeof deVal === 'string' && deVal.trim().length > 0, `DE ${key} non-empty`)

      const enVars = [...enVal.matchAll(placeholderRegex)].map((m) => m[1]).sort()
      const deVars = [...deVal.matchAll(placeholderRegex)].map((m) => m[1]).sort()
      assert.deepEqual(enVars, deVars, `Placeholder mismatch for key "${key}"`)
    }
  })

  it('normalizes locale tags and interpolates templates cleanly', () => {
    assert.equal(normalizeLocale('de-DE'), 'de')
    assert.equal(normalizeLocale('DE'), 'de')
    assert.equal(normalizeLocale('en-US'), 'en')
    assert.equal(normalizeLocale('zh-CN'), 'en')
    assert.equal(normalizeLocale(undefined), 'en')

    assert.equal(
      translate('en', 'stagedBannerPlural', { count: 3 }),
      'Nothing was overwritten. 3 drafts await your hand.',
    )
    assert.equal(
      translate('de', 'stagedBannerPlural', { count: 3 }),
      'Nichts wurde überschrieben. 3 Entwürfe warten auf deine Prüfung.',
    )
    assert.equal(formatMessage('Hello {name} ({unknown})', { name: 'Studio' }), 'Hello Studio ({unknown})')
    assert.equal(pickLocalized({ en: 'English', de: 'Deutsch' }, 'de'), 'Deutsch')
    assert.equal(pickLocalized({ en: 'English' }, 'de'), 'English')
  })
})
