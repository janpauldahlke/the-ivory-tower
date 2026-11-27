import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  compilePlate,
  renderTimeline,
  renderChart,
  renderFlow,
  renderExercise,
  seededShuffle,
  PlateError,
  assertSafeSvgMarkup,
} from '../lib/core.mjs'

function assertSvg(compiled) {
  assert.ok(compiled.widthPx >= 80)
  assert.ok(compiled.heightPx >= 80)
  assert.match(
    compiled.svg,
    new RegExp(
      `^<svg xmlns="http://www\\.w3\\.org/2000/svg" width="${compiled.widthPx}" height="${compiled.heightPx}" viewBox="0 0 ${compiled.widthPx} ${compiled.heightPx}"`,
    ),
  )
  assertSafeSvgMarkup(compiled.svg)
  assert.equal(compiled.svg.includes('<script'), false)
}

describe('timeline renderer', () => {
  it('renders horizontal with 4 events and non-overlapping card X bounds', () => {
    const compiled = renderTimeline({
      kind: 'timeline',
      title: 'German Unification',
      orientation: 'horizontal',
      events: [
        '1815 | Congress of Vienna | Restored monarchies',
        '1848 | Revolutions | Liberal uprisings | accent',
        '1866 | Königgrätz | Prussia defeats Austria | verified',
        '1871 | Empire | Versailles proclamation | info',
      ],
    })
    assertSvg(compiled)
    assert.equal(compiled.widthPx, 680)
    // extract card rect x positions roughly via regex
    const xs = [...compiled.svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="5"/g)]
    assert.ok(xs.length >= 4)
    const intervals = xs.slice(0, 4).map((m) => {
      const x = Number(m[1])
      const w = Number(m[3])
      return [x, x + w]
    })
    // top-row cards (0,2) and bottom-row (1,3) should not overlap within row
    for (const row of [
      [0, 2],
      [1, 3],
    ]) {
      const [a, b] = row
      if (!intervals[a] || !intervals[b]) continue
      const A = intervals[a]
      const B = intervals[b]
      assert.ok(A[1] <= B[0] + 0.5 || B[1] <= A[0] + 0.5, `overlap ${A} ${B}`)
    }
  })

  it('auto-switches to vertical at 8 events; side forces vertical', () => {
    const events = Array.from({ length: 8 }, (_, i) => `${1800 + i} | Event ${i} | detail`)
    const auto = renderTimeline({ kind: 'timeline', title: 'Long', events })
    assertSvg(auto)
    assert.match(auto.svg, /circle cx=/) // vertical spine markers

    const side = renderTimeline({
      kind: 'timeline',
      title: 'Side',
      size: 'side',
      events: events.slice(0, 3),
    })
    assertSvg(side)
    assert.equal(side.widthPx, 260)
  })
})

describe('chart renderer', () => {
  const labels = ['1871', '1880', '1890', '1900']
  it('renders bar, horizontal-bar, stacked-bar, line', () => {
    for (const chartType of ['bar', 'horizontal-bar', 'stacked-bar', 'line']) {
      const compiled = renderChart({
        kind: 'chart',
        title: `Coal ${chartType}`,
        chartType,
        xLabels: labels,
        series: ['Exports: 10, 20, 15, 30', 'Imports: 5, 8, 12, 9'],
        goalValue: 18,
        goalLabel: 'Target',
      })
      assertSvg(compiled)
    }
  })

  it('handles negatives, all-zeros, and series length mismatch', () => {
    const neg = renderChart({
      kind: 'chart',
      title: 'Delta',
      chartType: 'bar',
      xLabels: ['A', 'B'],
      series: ['S: -3, 4'],
    })
    assertSvg(neg)

    const zeros = renderChart({
      kind: 'chart',
      title: 'Zeros',
      chartType: 'line',
      xLabels: ['A', 'B'],
      series: ['S: 0, 0'],
    })
    assertSvg(zeros)

    assert.throws(
      () =>
        renderChart({
          kind: 'chart',
          title: 'Bad',
          chartType: 'bar',
          xLabels: ['A', 'B', 'C', 'D'],
          series: ['Exports: 1, 2, 3'],
        }),
      (e) => e?.code === 'PLATES_SERIES_LENGTH_MISMATCH',
    )
  })
})

describe('flow renderer', () => {
  it('renders linear, layered, cause-effect, cycle, matrix-2x2', () => {
    assertSvg(
      renderFlow({
        kind: 'flow',
        title: 'Linear',
        layout: 'linear',
        nodes: ['a | Start', 'b | Middle', 'c | End | verified'],
      }),
    )

    assertSvg(
      renderFlow({
        kind: 'flow',
        title: 'Layered',
        layout: 'layered',
        nodes: ['a | A', 'b | B', 'c | C', 'd | D'],
        edges: ['a -> b', 'a -> c', 'b -> d', 'c -> d | merge'],
      }),
    )

    assertSvg(
      renderFlow({
        kind: 'flow',
        title: 'Cause',
        layout: 'cause-effect',
        nodes: ['c | Focus', 'a | Cause1', 'b | Cause2', 'd | Effect1', 'e | Effect2'],
        edges: ['a -> c', 'b -> c', 'c -> d', 'c -> e'],
      }),
    )

    assertSvg(
      renderFlow({
        kind: 'flow',
        title: 'Cycle',
        layout: 'cycle',
        nodes: ['a | Plan', 'b | Do', 'c | Check', 'd | Act'],
      }),
    )

    assertSvg(
      renderFlow({
        kind: 'flow',
        title: 'Matrix',
        layout: 'matrix-2x2',
        nodes: ['a | Urgent Important', 'b | Not urgent Important', 'c | Urgent Not', 'd | Neither'],
        axisLabels: ['Urgent', 'Not urgent', 'Important', 'Not'],
      }),
    )
  })

  it('rejects cycles in layered layout', () => {
    assert.throws(
      () =>
        renderFlow({
          kind: 'flow',
          title: 'Loop',
          layout: 'layered',
          nodes: ['a | A', 'b | B', 'c | C'],
          edges: ['a -> b', 'b -> c', 'c -> a'],
        }),
      (e) => e?.code === 'PLATES_FLOW_CYCLE',
    )
  })
})

describe('exercise renderer', () => {
  it('matching is deterministically shuffled (non-identity) with solution connectors', () => {
    const items = [
      'Berlin <=> Capital of Germany',
      'Paris <=> Capital of France',
      'Rome <=> Capital of Italy',
      'Madrid <=> Capital of Spain',
    ]
    const a = renderExercise({
      kind: 'exercise',
      title: 'Capitals',
      variant: 'matching',
      items,
      seedKey: 'cap-seed',
    })
    const b = renderExercise({
      kind: 'exercise',
      title: 'Capitals',
      variant: 'matching',
      items,
      seedKey: 'cap-seed',
    })
    assert.equal(a.svg, b.svg)
    assertSvg(a)

    const sol = renderExercise({
      kind: 'exercise',
      title: 'Capitals',
      variant: 'matching',
      items,
      seedKey: 'cap-seed',
      showSolution: true,
    })
    assertSvg(sol)
    assert.match(sol.svg, /stroke="#3D6B4F"/)

    // shuffle helper itself non-identity
    const sh = seededShuffle(['a', 'b', 'c'], 'x')
    assert.notDeepEqual(sh, ['a', 'b', 'c'])
  })

  it('renders sequence-boxes, venn-2, word-bank', () => {
    assertSvg(
      renderExercise({
        kind: 'exercise',
        title: 'Steps',
        variant: 'sequence-boxes',
        items: ['Gather sources | quotes', 'Outline | thesis', 'Draft | body'],
        writeLines: 2,
        showSolution: true,
      }),
    )
    assertSvg(
      renderExercise({
        kind: 'exercise',
        title: 'Venn',
        variant: 'venn-2',
        columnTitles: ['Monarchy', 'Republic', 'Both'],
        items: ['left | Crown', 'right | Elections', 'both | Constitution'],
        showSolution: true,
      }),
    )
    assertSvg(
      renderExercise({
        kind: 'exercise',
        title: 'Bank',
        variant: 'word-bank',
        items: ['Absolutism', 'Constitution', 'Parliament', 'Revolution'],
      }),
    )
  })
})

describe('compilePlate dispatcher', () => {
  it('routes by kind', () => {
    const c = compilePlate({
      kind: 'chart',
      title: 'T',
      chartType: 'bar',
      xLabels: ['A'],
      series: ['1'],
    })
    assert.equal(c.kind, 'chart')
    assertSvg(c)
  })
})

describe('review regressions', () => {
  it('layered long-span bypass stays below header (topLaneH reserved)', () => {
    const compiled = renderFlow({
      kind: 'flow',
      title: 'Header Must Stay Clear',
      layout: 'layered',
      nodes: ['a | A', 'b | B', 'c | C', 'd | D'],
      edges: ['a -> b', 'b -> c', 'a -> d | skip'],
    })
    assertSvg(compiled)
    // bypass lane Y coordinates should be >= ~header region but node cards start after title
    const bypassYs = [...compiled.svg.matchAll(/C [\d.]+ ([\d.]+), [\d.]+ ([\d.]+)/g)].map((m) =>
      Number(m[1]),
    )
    for (const y of bypassYs) {
      assert.ok(y >= 20, `bypass y ${y} collided with title`)
    }
  })

  it('TB layered uses vertical control points; bidirectional gets marker-start', () => {
    const tb = renderFlow({
      kind: 'flow',
      title: 'TB',
      layout: 'layered',
      direction: 'TB',
      nodes: ['a | A', 'b | B'],
      edges: ['a -> b'],
    })
    assertSvg(tb)
    assert.match(tb.svg, /C [\d.]+ [\d.]+, [\d.]+ [\d.]+/)

    const bi = renderFlow({
      kind: 'flow',
      title: 'Bi',
      layout: 'linear',
      direction: 'TB',
      nodes: ['a | A', 'b | B'],
      edges: ['a <-> b | both'],
    })
    assertSvg(bi)
    assert.match(bi.svg, /marker-start="url\(#plt-arrow\)"/)
    assert.match(bi.svg, /both/)
  })

  it('LR linear preserves edge labels', () => {
    const compiled = renderFlow({
      kind: 'flow',
      title: 'LR Labels',
      layout: 'linear',
      direction: 'LR',
      nodes: ['a | A', 'b | B', 'c | C'],
      edges: ['a -> b | next', 'b -> c | then'],
    })
    assertSvg(compiled)
    assert.match(compiled.svg, /next/)
    assert.match(compiled.svg, /then/)
  })

  it('word-bank uses SVG checkbox rect (no U+2610) and clamps side width', () => {
    const compiled = renderExercise({
      kind: 'exercise',
      title: 'Bank',
      variant: 'word-bank',
      size: 'side',
      items: ['AbsolutismAndVeryLongCompoundWord', 'Constitution'],
    })
    assertSvg(compiled)
    assert.equal(compiled.svg.includes('\u2610'), false)
    assert.match(compiled.svg, /width="9" height="9"/)
  })

  it('venn-2 side renders items when showSolution true', () => {
    const compiled = renderExercise({
      kind: 'exercise',
      title: 'VennSide',
      variant: 'venn-2',
      size: 'side',
      showSolution: true,
      items: ['left | Crown', 'right | Vote', 'both | Law'],
    })
    assertSvg(compiled)
    assert.match(compiled.svg, /Crown/)
    assert.match(compiled.svg, /Vote/)
  })
})

void PlateError
