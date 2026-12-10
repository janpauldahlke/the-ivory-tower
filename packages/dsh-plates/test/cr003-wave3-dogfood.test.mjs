import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as http from 'node:http'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { VERSION, createPlatesService, renderExercise, renderFlow } from '../lib/core.mjs'
import { apply, createPlatesHttpHandler } from '../lib/index.js'

describe('CR-003 Wave-3 dogfood fixes (dsh-plates@0.1.3)', () => {
  it('1. HTTP POST /api/plates/mutate (and /api/plates/action) op="insert" passes actor="human" to galley.stageMedia', async () => {
    assert.equal(VERSION, '0.1.6')
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-cr003-human-'))
    const stageMediaCalls = []
    const mockGalley = {
      registerPreflight: () => () => {},
      getSessionPacketId: () => 'p-bio8b',
      stageMedia(input) {
        stageMediaCalls.push(input)
        return {
          ok: true,
          packetId: 'p-bio8b',
          assetId: 'a3',
          path: 'assets/a3.svg',
          mimeType: 'image/svg+xml',
          widthPx: 680,
          heightPx: 155,
          insertedBlockId: 'b8',
          recommendedSlot: {
            mode: 'media-below',
            asset: { id: 'a3', path: 'assets/a3.svg', alt: input.title },
          },
          recommendedBlock: {
            type: 'prose',
            body: input.caption ?? input.title,
            slot: {
              mode: 'media-below',
              asset: { id: 'a3', path: 'assets/a3.svg', alt: input.title },
            },
          },
        }
      },
      getStore: () => ({ load: () => null }),
    }

    const plates = createPlatesService({ defaultCwd: cwd, getGalley: () => mockGalley })
    const created = await plates.executeTailTool(
      'plates_exercise',
      {
        title: 'Wortkasten: Fachbegriffe der Zelle',
        variant: 'word-bank',
        items: ['Zellkern', 'Mitochondrium', 'Chloroplast'],
        density: 'compact',
        stageToGalley: false,
      },
      { cwd },
    )
    assert.equal(created.ok, true)

    const handler = createPlatesHttpHandler({ plates, getGalley: () => mockGalley })
    const srv = http.createServer((req, res) => {
      void handler(req, res)
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', r))
    const baseUrl = `http://127.0.0.1:${srv.address().port}`

    try {
      for (const route of ['/api/plates/mutate', '/api/plates/action']) {
        const ins = await (
          await fetch(`${baseUrl}${route}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              op: 'insert',
              cwd,
              sessionId: 'sess-bio',
              plateId: created.plateId,
            }),
          })
        ).json()
        assert.equal(ins.ok, true)
        assert.equal(ins.insertedBlockId, 'b8')
        assert.equal(stageMediaCalls.at(-1).actor, 'human', `${route} must pass actor: "human"`)
        assert.equal(stageMediaCalls.at(-1).insertBlock, true)
      }
    } finally {
      await new Promise((r) => srv.close(r))
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('2. plates_flow compiles nodes without explicit "id | " prefixes using "1 -> 2 | Verzug" AND "node1 -> node2" shorthands', () => {
    const flowNumeric = renderFlow({
      kind: 'flow',
      title: 'Schuldenfalle BNPL',
      layout: 'layered',
      nodes: ['Kauf auf Raten | 16-Jähriger', 'Mahngebühren | +15 €'],
      edges: ['1 -> 2 | Verzug'],
    })
    assert.match(flowNumeric.svg, /Kauf auf Raten/)
    assert.match(flowNumeric.svg, /16-Jähriger/)
    assert.match(flowNumeric.svg, /Mahngebühren/)
    assert.match(flowNumeric.svg, /\+15 €/)
    assert.match(flowNumeric.svg, /Verzug/)

    const flowNodePrefix = renderFlow({
      kind: 'flow',
      title: 'Schuldenfalle BNPL (node1..node2)',
      layout: 'layered',
      nodes: ['Kauf auf Raten | 16-Jähriger', 'Mahngebühren | +15 €'],
      edges: ['node1 -> node2 | Inkasso'],
    })
    assert.match(flowNodePrefix.svg, /Inkasso/)

    // Matching exercise also accepts pipe-delimited "LEFT | RIGHT" alongside "<=>"
    const matchPipe = renderExercise({
      kind: 'exercise',
      title: 'Zellorganellen',
      variant: 'matching',
      items: ['Zellkern | Steuerzentrale', 'Mitochondrium | Kraftwerk'],
    })
    assert.match(matchPipe.svg, /Zellkern/)
    assert.match(matchPipe.svg, /Kraftwerk/)
  })

  it('3. schema descriptions on plates_exercise, plates_flow, and plates_timeline expose crisp pipe-format examples', () => {
    const plates = createPlatesService()
    const tools = new Map(plates.listTailTools().map((t) => [t.name, t]))

    const exDesc = tools.get('plates_exercise').parametersSchema.properties.items.description
    assert.match(exDesc, /LEFT_PROMPT \| RIGHT_MATCH/)
    assert.match(exDesc, /left \| text/)
    assert.match(exDesc, /right \| text/)
    assert.match(exDesc, /both \| text/)

    const flowNodesDesc = tools.get('plates_flow').parametersSchema.properties.nodes.description
    const flowEdgesDesc = tools.get('plates_flow').parametersSchema.properties.edges.description
    assert.match(flowNodesDesc, /id \| Label \| Optional sublabel/)
    assert.match(flowEdgesDesc, /1 -> 2 \| Edge label/)
    assert.match(flowEdgesDesc, /id1 -> id2 \| Edge label/)

    const eraDesc = tools.get('plates_timeline').parametersSchema.properties.eraBands.description
    assert.match(eraDesc, /START \| END \| ERA_LABEL/)
    assert.match(eraDesc, /1618 \| 1623/)
  })

  it('4. registers optional "plt-" asset resolver on ctx.galley, stages unmounted plt-* cleanly, and disposes on unload', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-cr003-resolver-'))
    const resolvers = new Map()
    const effectDisposers = []
    const stageCalls = []

    const galley = {
      registerPreflight: () => () => {},
      registerAssetResolver(prefix, fn) {
        resolvers.set(prefix, fn)
        return () => resolvers.delete(prefix)
      },
      getSessionPacketId: () => 'p-boss10',
      stageMedia(input) {
        stageCalls.push(input)
        return {
          ok: true,
          packetId: input.packetId,
          assetId: 'a1',
          path: 'assets/a1.svg',
          mimeType: 'image/svg+xml',
          widthPx: 680,
          heightPx: 260,
          insertedBlockId: null,
          recommendedSlot: {
            mode: 'media-below',
            asset: { id: 'a1', path: 'assets/a1.svg', alt: input.title },
          },
          recommendedBlock: {
            type: 'prose',
            body: input.title,
            slot: {
              mode: 'media-below',
              asset: { id: 'a1', path: 'assets/a1.svg', alt: input.title },
            },
          },
        }
      },
      getStore: () => ({ load: () => null }),
    }

    let providedPlates = null
    apply({
      provide(_name, svc) {
        providedPlates = svc
        return () => {}
      },
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') effectDisposers.push(d)
      },
      inject(names, fn) {
        if (names.includes('galley')) {
          fn({
            galley,
            effect(cb) {
              const d = cb()
              if (typeof d === 'function') effectDisposers.push(d)
            },
          })
        }
      },
    })

    try {
      assert.equal(resolvers.has('plt-'), true)
      const draft = await providedPlates.executeTailTool(
        'plates_timeline',
        {
          title: 'Dreißigjähriger Krieg',
          events: ['1618 | Prager Fenstersturz', '1648 | Westfälischer Friede'],
          stageToGalley: false,
        },
        { cwd },
      )
      assert.equal(draft.ok, true)
      assert.equal(draft.staged, null)

      const resolved = await resolvers.get('plt-')(draft.plateId, {
        cwd,
        packetId: 'p-boss10',
        sessionId: 'sess-boss',
      })
      assert.equal(resolved.ok, true)
      assert.equal(resolved.packetId, 'p-boss10')
      assert.equal(resolved.assetId, 'a1')
      assert.equal(stageCalls.at(-1).insertBlock, false)

      // Unknown plate returns null cleanly
      const missing = await resolvers.get('plt-')('plt-deadbeef', { cwd, packetId: 'p-boss10' })
      assert.equal(missing, null)

      for (const d of effectDisposers.reverse()) d()
      assert.equal(resolvers.has('plt-'), false, 'plt- resolver disposed on unload')
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })
})
