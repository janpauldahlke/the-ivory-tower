import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DE_MESSAGES,
  EN_MESSAGES,
  MAX_COMPASS_CHARS,
  STEP_LANGUAGE_LOCK_LINE,
  formatRepairSteerPrompt,
  formatStudioCompass,
  normalizeLocale,
  translate,
} from '../lib/core.mjs'

describe('W5-4 #E3b — Step-Language Lock', () => {
  it('embeds LANGUAGE LOCK on Turn-1 and Compass Update with 0 CJK / English-drift instruction', () => {
    assert.match(STEP_LANGUAGE_LOCK_LINE, /LANGUAGE LOCK/)
    assert.match(STEP_LANGUAGE_LOCK_LINE, /0 English status drift/)
    assert.match(STEP_LANGUAGE_LOCK_LINE, /0 CJK/)
    assert.match(STEP_LANGUAGE_LOCK_LINE, /du\/Sie/)
    assert.doesNotMatch(STEP_LANGUAGE_LOCK_LINE, /[\u4e00-\u9fff]/)

    const baseRecord = {
      sessionId: 's1',
      mode: 'build',
      lockedBy: 'auto',
      briefRev: 0,
      brief: {
        goal: '',
        audience: '',
        constraints: [],
        decisions: [],
        pinnedRefs: [],
        openQuestions: [],
      },
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T00:00:00.000Z',
    }

    const turn1 = formatStudioCompass({
      record: baseRecord,
      cwd: '/courses/geschichte-9b',
      fundusSources: 0,
      platesCount: 0,
      tailToolCount: 2,
      isInitialRitual: true,
    })
    assert.match(turn1, /LANGUAGE LOCK/)
    assert.ok(turn1.length <= MAX_COMPASS_CHARS)
    assert.doesNotMatch(turn1, /[\u4e00-\u9fff]/)

    const update = formatStudioCompass({
      record: { ...baseRecord, mode: 'plan', briefRev: 2 },
      cwd: '/courses/geschichte-9b',
      fundusSources: 0,
      platesCount: 0,
      tailToolCount: 2,
      isInitialRitual: false,
    })
    assert.match(update, /LANGUAGE LOCK/)
    assert.match(update, /Studio Compass Update/)
    assert.ok(update.length <= MAX_COMPASS_CHARS)

    const repair = formatRepairSteerPrompt({
      packetId: 'p-1',
      rev: 1,
      issues: [{ kind: 'overflow', code: 'GALLEY_PAGE_OVERFLOW', message: 'overflow' }],
    })
    assert.match(repair, /LANGUAGE LOCK/)
  })
})

describe('W5-4 #E8 — German Mode-Pill polish', () => {
  it('exposes Planen · Schreiben · Prüfen (Lektorat) with crisp DE tooltips', () => {
    assert.deepEqual(Object.keys(EN_MESSAGES).sort(), Object.keys(DE_MESSAGES).sort())
    assert.equal(normalizeLocale('de-DE'), 'de')
    assert.equal(translate('de', 'modePlan'), 'Planen')
    assert.equal(translate('de', 'modeBuild'), 'Schreiben')
    assert.equal(translate('de', 'modeReview'), 'Prüfen (Lektorat)')
    assert.match(translate('de', 'modeReviewHint'), /Lektorat/)
    assert.equal(translate('en', 'modeBuild'), 'Write')
    assert.match(translate('en', 'modeReview'), /Review/)
  })
})
