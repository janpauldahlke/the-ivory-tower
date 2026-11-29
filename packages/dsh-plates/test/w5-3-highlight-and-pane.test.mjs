/**
 * Wave-5 slice W5-3 — highlighted timeline stations (#E7) & pane reactivity (#E10).
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  parseTimelineEvent,
  isHighlightToken,
  renderTimeline,
  assertSafeSvgMarkup,
} from '../lib/core.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))

describe('#E7 highlighted timeline stations', () => {
  it('accepts highlight|hint|accent|focus|true|* as 4th pipe segment', () => {
    for (const token of ['highlight', 'hint', 'accent', 'focus', 'true', '*']) {
      assert.equal(isHighlightToken(token), true, token)
      const ev = parseTimelineEvent(`1848 | Revolutions | Liberal uprisings | ${token}`, 0)
      assert.equal(ev.highlight, true, token)
      assert.equal(ev.date, '1848')
      assert.equal(ev.title, 'Revolutions')
      assert.equal(ev.detail, 'Liberal uprisings')
    }
  })

  it('still accepts tone tokens on the 4th segment without forcing highlight', () => {
    const ev = parseTimelineEvent('1866 | Königgrätz | Prussia wins | verified', 0)
    assert.equal(ev.highlight, undefined)
    assert.equal(ev.tone, 'verified')
  })

  it('renders sage accent border, header tint, and larger filled node for | highlight / | hint', () => {
    const compiled = renderTimeline({
      kind: 'timeline',
      title: 'Highlighted Stations',
      orientation: 'horizontal',
      events: [
        '1815 | Vienna | Restored monarchies',
        '1848 | Revolutions | Liberal uprisings | highlight',
        '1871 | Empire | Versailles | hint',
      ],
    })
    assertSafeSvgMarkup(compiled.svg)
    assert.match(compiled.svg, /stroke="#3D6B4F"/)
    assert.match(compiled.svg, /stroke-width="1\.75"/)
    assert.match(compiled.svg, /fill="#EFF6F1"/)
    assert.match(compiled.svg, /r="7\.5"[^>]*fill="#3D6B4F"/)
  })
})

describe('#E10 PlatesPane reactivity', () => {
  it('client bundle wires focus, visibilitychange, and turn-complete refresh listeners', () => {
    const clientPath = join(__dirname, '../lib/client.js')
    const code = readFileSync(clientPath, 'utf8')
    assert.match(code, /visibilitychange/)
    assert.match(code, /addEventListener\(["']focus["']/)
    assert.match(code, /dsh:turn-complete|agent:turn-complete/)
  })
})
