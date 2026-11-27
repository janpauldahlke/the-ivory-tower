import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  escapeXml,
  measureTextPx,
  wrapTextLines,
  isReservedTypstAnchorHex,
  assertSafeSvgMarkup,
  seededShuffle,
  fnv1a32,
  FONT_SANS,
  FONT_SERIF,
  compilePlate,
  PlateError,
} from '../lib/core.mjs'

describe('xml escape & fonts', () => {
  it('escapes adversarial XML and strips illegal controls', () => {
    const raw = `<script>&"'` + '\x00\x08'
    const out = escapeXml(raw)
    assert.equal(out.includes('<'), false)
    assert.equal(out.includes('&lt;script&gt;'), true)
    assert.equal(out.includes('&amp;'), true)
    assert.equal(out.includes('&quot;'), true)
    assert.equal(out.includes('&apos;'), true)
    assert.equal(out.includes('\x00'), false)
  })

  it('exposes Liberation font stacks (serif never bolded by convention)', () => {
    assert.match(FONT_SANS, /Liberation Sans/)
    assert.match(FONT_SERIF, /Liberation Serif/)
  })
})

describe('metrics & German compounds', () => {
  it('measures text deterministically', () => {
    const a = measureTextPx('Hello', 12, false)
    const b = measureTextPx('Hello', 12, true)
    assert.ok(a > 0)
    assert.ok(b > a)
  })

  it('wraps and hyphenates long German compounds', () => {
    const word = 'Donaudampfschifffahrtsgesellschaftskapitän'
    const lines = wrapTextLines(word, 80, 12, { maxLines: 6 })
    assert.ok(lines.length >= 2)
    for (const line of lines) {
      assert.ok(measureTextPx(line, 12) <= 80 + 1e-6 || line.endsWith('-') || line.endsWith('…'))
    }
  })

  it('truncates with ellipsis when maxLines exceeded', () => {
    const lines = wrapTextLines('one two three four five six seven eight', 40, 12, {
      maxLines: 2,
    })
    assert.equal(lines.length, 2)
    assert.ok(lines[1].includes('…') || measureTextPx(lines[1], 12) <= 40 + 1)
  })
})

describe('Typst reserved hex guard', () => {
  it('detects #010000..#ff0000 and 3-digit equivalents', () => {
    assert.equal(isReservedTypstAnchorHex('#010000'), true)
    assert.equal(isReservedTypstAnchorHex('#ff0000'), true)
    assert.equal(isReservedTypstAnchorHex('#000000'), false)
    assert.equal(isReservedTypstAnchorHex('#1C1917'), false)
    assert.equal(isReservedTypstAnchorHex('#f00'), true)
    assert.equal(isReservedTypstAnchorHex('#000'), false)
  })

  it('assertSafeSvgMarkup throws on reserved fill/stroke', () => {
    assert.throws(
      () => assertSafeSvgMarkup('<rect fill="#010000"/>'),
      (e) => e instanceof PlateError || e?.code === 'PLATES_RESERVED_HEX',
    )
  })
})

describe('seededShuffle', () => {
  it('is deterministic and never identity for n>=2', () => {
    const items = ['a', 'b', 'c', 'd']
    const a = seededShuffle(items, 'seed-1')
    const b = seededShuffle(items, 'seed-1')
    assert.deepEqual(a, b)
    assert.notDeepEqual(a, items)
    assert.equal(fnv1a32('seed-1'), fnv1a32('seed-1'))
  })
})

describe('adversarial compile escape', () => {
  it('escapes script payloads in timeline titles/events', () => {
    const compiled = compilePlate({
      kind: 'timeline',
      title: `Attack <script>&"'`,
      events: [
        `1871 | Reichsgründung <b>&x | detail "quote" | accent`,
        `1914 | War & Peace | note`,
      ],
    })
    assert.match(compiled.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+" viewBox="/)
    assert.equal(compiled.svg.includes('<script>'), false)
    assert.ok(compiled.svg.includes('&lt;') || compiled.svg.includes('&amp;'))
    assert.match(compiled.svg, /Liberation Sans/)
    assert.equal(compiled.svg.includes('font-weight="700"') && compiled.svg.includes('Liberation Serif') && /Liberation Serif[^<]*font-weight="700"/.test(compiled.svg), false)
    assertSafeSvgMarkup(compiled.svg)
  })

  it('fully escapeXmls chart yLabel and rotated xLabels (>, quotes, amp)', () => {
    const compiled = compilePlate({
      kind: 'chart',
      title: 'Esc',
      chartType: 'bar',
      yLabel: `A&B<"'>`,
      xLabels: ['LongLabel_AAAAAAAA', 'B&C<"'],
      series: ['S: 1, 2'],
    })
    assert.equal(compiled.svg.includes('A&B'), false)
    assert.ok(compiled.svg.includes('&amp;') || compiled.svg.includes('&lt;') || compiled.svg.includes('&gt;') || compiled.svg.includes('&quot;'))
    assert.equal(/yLabel|A&B<"/.test(compiled.svg.replace(/&(?:amp|lt|gt|quot|apos);/g, '')), false)
    assertSafeSvgMarkup(compiled.svg)
  })
})

describe('resolvePlatesConfig', () => {
  it('rejects non-objects and non-boolean enabled', async () => {
    const { resolvePlatesConfig } = await import('../lib/core.mjs')
    assert.throws(() => resolvePlatesConfig('bad'), /plain object/)
    assert.throws(() => resolvePlatesConfig(['x']), /plain object/)
    assert.throws(() => resolvePlatesConfig({ enabled: 'false' }), /boolean/)
    assert.equal(resolvePlatesConfig({ enabled: false }).enabled, false)
  })
})
