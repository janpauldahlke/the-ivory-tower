import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  LANGUAGE_RULE_LINES,
  SECTION_HEADINGS,
  buildStudioCompactionInstruction,
} from '../lib/core.mjs'

describe('buildStudioCompactionInstruction', () => {
  it('emits all 7 studio Markdown section headings verbatim and in exact order', () => {
    const prompt = buildStudioCompactionInstruction()
    assert.equal(SECTION_HEADINGS.length, 7)
    assert.deepEqual(SECTION_HEADINGS, [
      '## Editorial & Authoring Goal',
      '## Active Workbenches & Unit Spine',
      '## Vetted Sources, Quotes & Media',
      '## Craft, Didactic & House-Style Constraints',
      '## Open Reviews & Diagnostics',
      '## Pending Work',
      '## Next Step',
    ])

    const headingsInPrompt = prompt.match(/^## .+$/gm)
    assert.deepEqual(headingsInPrompt, [...SECTION_HEADINGS])
  })

  it('includes the <compacted-summary> prior-checkpoint rule and provenance invariants', () => {
    const prompt = buildStudioCompactionInstruction()
    assert.match(prompt, /<compacted-summary>/)
    assert.match(prompt, /PRIOR checkpoint: do not copy it verbatim/)
    assert.match(prompt, /`packetId`s/)
    assert.match(prompt, /`blockId`s/)
    assert.match(prompt, /`fundusId`s/)
    assert.match(prompt, /`quoteSha256` hashes/)
    assert.match(prompt, /`mission_id`s/)
    assert.match(prompt, /Write `\(none\)` for any empty section/)
    assert.match(prompt, /do NOT call any tools, do NOT emit images/)
  })

  it('cites canonical studio ID shapes and never teaches fake h1/q1/t1 block prefixes', () => {
    const prompt = buildStudioCompactionInstruction()
    assert.match(prompt, /blockIds \(e\.g\. b1, b2\)/)
    assert.match(prompt, /packetIds \(e\.g\. p-…\)/)
    assert.match(prompt, /sheetIds \(e\.g\. s1\)/)
    assert.match(prompt, /fundusIds \(e\.g\. pas-…, src-…\)/)
    assert.match(prompt, /media asset IDs \(e\.g\. a1\)/)
    assert.match(prompt, /plateIds \(e\.g\. plt-…\)/)
    assert.doesNotMatch(prompt, /\bh1\b/)
    assert.doesNotMatch(prompt, /\bq1\b/)
    assert.doesNotMatch(prompt, /\bt1\b/)
  })

  it('switches the language rule line per languagePolicy while keeping English headings fixed', () => {
    for (const policy of ['preserve-conversation', 'en', 'de']) {
      const prompt = buildStudioCompactionInstruction({ languagePolicy: policy })
      assert.equal(prompt.includes(`- ${LANGUAGE_RULE_LINES[policy]}`), true)
      assert.deepEqual(prompt.match(/^## .+$/gm), [...SECTION_HEADINGS])
    }
  })

  it('appends trimmed extraPreserveRules at the end of the Rules block', () => {
    const prompt = buildStudioCompactionInstruction({
      languagePolicy: 'de',
      extraPreserveRules: [
        '  Keep KMK operator verbs (AFB I/II/III) untouched.  ',
        'Preserve regional holiday cutoffs from almanac.',
      ],
    })
    const tailLines = prompt.split('\n').slice(-2)
    assert.deepEqual(tailLines, [
      '- Keep KMK operator verbs (AFB I/II/III) untouched.',
      '- Preserve regional holiday cutoffs from almanac.',
    ])
  })
})
