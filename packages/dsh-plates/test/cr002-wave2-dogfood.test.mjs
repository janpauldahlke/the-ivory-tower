import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as http from 'node:http'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import * as vm from 'node:vm'
import { createPlatesService, renderExercise, VERSION } from '../lib/core.mjs'
import { createPlatesHttpHandler } from '../lib/index.js'

describe('CR-002 Wave-2 dogfood polish (dsh-plates@0.1.2)', () => {
  it('returns PlateReceipt.recommendedBlock when staged and clarifies stageToGalley + columnTitles', async () => {
    assert.equal(VERSION, '0.1.4')
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-cr002-rcpt-'))
    try {
      const mockPacket = {
        id: 'p-pkt1',
        title: 'Doc',
        rev: 1,
        sheetOrder: ['s1'],
        sheets: { s1: { id: 's1', title: 'S1', blocks: [] } },
        assets: {},
        nextAssetSeq: 1,
      }
      const mockGalley = {
        registerPreflight: () => () => {},
        getSessionPacketId: () => 'p-pkt1',
        getStore: () => ({
          load: () => mockPacket,
          addAsset(_pid, meta) {
            mockPacket.assets[meta.id] = meta
            return meta
          },
        }),
      }
      const plates = createPlatesService({ defaultCwd: cwd, getGalley: () => mockGalley })
      const exTool = plates.listTailTools().find((t) => t.name === 'plates_exercise')
      assert.match(exTool.parametersSchema.properties.columnTitles.description, /\[leftCircle, rightCircle, intersection\]/)
      assert.match(exTool.parametersSchema.properties.stageToGalley.description, /standalone SVG/)
      assert.deepEqual(exTool.parametersSchema.properties.density.enum, ['normal', 'compact'])

      const stagedRes = await plates.executeTailTool(
        'plates_timeline',
        {
          title: 'Revolutions 1848',
          caption: 'Abb. 1: Chronologie 1848',
          events: ['Feb 1848 | Paris', 'März 1848 | Berlin & Wien'],
        },
        { cwd, sessionId: 'sess-1' },
      )
      assert.equal(stagedRes.ok, true)
      assert.ok(stagedRes.staged)
      assert.deepEqual(stagedRes.recommendedBlock, {
        type: 'prose',
        body: 'Abb. 1: Chronologie 1848',
        slot: stagedRes.recommendedSlot,
      })

      const unstageRes = await plates.executeTailTool(
        'plates_timeline',
        {
          title: 'Standalone',
          events: ['1918 | Armistice', '1919 | Weimar'],
          stageToGalley: false,
        },
        { cwd, sessionId: 'sess-1' },
      )
      assert.equal(unstageRes.ok, true)
      assert.equal(unstageRes.staged, null)
      assert.equal(unstageRes.recommendedBlock, null)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('widens full venn-2 to rx=165 ry=112 ellipses (~145px outer / ~104px inner baselines) and reduces height on density=compact', () => {
    const vennNormal = renderExercise({
      kind: 'exercise',
      title: 'Monarchie vs. Republik',
      variant: 'venn-2',
      columnTitles: ['Monarchie', 'Republik', 'Gemeinsamkeiten'],
    })
    assert.match(vennNormal.svg, /<ellipse cx="235" cy="\d+(?:\.\d+)?" rx="165" ry="112"/)
    assert.match(vennNormal.svg, /<ellipse cx="445" cy="\d+(?:\.\d+)?" rx="165" ry="112"/)
    assert.match(vennNormal.svg, /<line x1="95" y1="\d+(?:\.\d+)?" x2="240"/)
    assert.match(vennNormal.svg, /<line x1="288" y1="\d+(?:\.\d+)?" x2="392"/)

    const vennCompact = renderExercise({
      kind: 'exercise',
      title: 'Monarchie vs. Republik',
      variant: 'venn-2',
      density: 'compact',
      columnTitles: ['Monarchie', 'Republik', 'Gemeinsamkeiten'],
    })
    assert.ok(
      vennCompact.heightPx < vennNormal.heightPx - 30,
      `compact height (${vennCompact.heightPx}) must be significantly shorter than normal (${vennNormal.heightPx})`,
    )

    const seqNormal = renderExercise({
      kind: 'exercise',
      title: 'Phasen',
      variant: 'sequence-boxes',
      items: ['Schritt 1', 'Schritt 2', 'Schritt 3', 'Schritt 4'],
      writeLines: 2,
    })
    const seqCompact = renderExercise({
      kind: 'exercise',
      title: 'Phasen',
      variant: 'sequence-boxes',
      density: 'compact',
      items: ['Schritt 1', 'Schritt 2', 'Schritt 3', 'Schritt 4'],
      writeLines: 2,
    })
    assert.ok(seqCompact.heightPx < seqNormal.heightPx)
  })

  it('supports HTTP POST /api/plates/action op="insert" via ctx.galley.stageMedia (and stagePlate fallback)', async () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plates-cr002-http-'))
    const stageMediaCalls = []
    let mockGalley = {
      registerPreflight: () => () => {},
      getSessionPacketId: () => 'p-doc99',
      stageMedia(input) {
        stageMediaCalls.push(input)
        return {
          ok: true,
          packetId: 'p-doc99',
          assetId: 'a1',
          path: 'assets/a1.svg',
          mimeType: 'image/svg+xml',
          widthPx: 680,
          heightPx: 260,
          insertedBlockId: 'b4',
          recommendedSlot: {
            mode: 'media-below',
            asset: { id: 'a1', path: 'assets/a1.svg', alt: input.title },
          },
          recommendedBlock: {
            type: 'prose',
            body: input.caption ?? input.title,
            slot: {
              mode: 'media-below',
              asset: { id: 'a1', path: 'assets/a1.svg', alt: input.title },
            },
          },
        }
      },
      getStore: () => ({ load: () => null }),
    }

    const plates = createPlatesService({ defaultCwd: cwd, getGalley: () => mockGalley })
    const created = await plates.executeTailTool(
      'plates_chart',
      {
        title: 'Wahlbeteiligung',
        chartType: 'bar',
        xLabels: ['1919', '1920'],
        series: ['Prozent: 83, 79'],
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
      const insRes = await (
        await fetch(`${baseUrl}/api/plates/action`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'insert',
            cwd,
            sessionId: 'sess-live',
            plateId: created.plateId,
          }),
        })
      ).json()
      assert.equal(insRes.ok, true)
      assert.equal(insRes.insertedBlockId, 'b4')
      assert.deepEqual(insRes.staged, {
        packetId: 'p-doc99',
        assetId: 'a1',
        path: 'assets/a1.svg',
      })
      assert.equal(stageMediaCalls.length, 1)
      assert.equal(stageMediaCalls[0].insertBlock, true)

      // Verify mountedIn persisted on list
      const listRes = await (
        await fetch(`${baseUrl}/api/plates/list?cwd=${encodeURIComponent(cwd)}&sessionId=sess-live`)
      ).json()
      assert.equal(listRes.activePacketId, 'p-doc99')
      assert.equal(listRes.plates[0].mountedIn[0].packetId, 'p-doc99')
    } finally {
      await new Promise((r) => srv.close(r))
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('evaluates lib/client.js in VM with DE locale, 2-section grouping, dialog lightbox, and 💬 chat-ref', () => {
    const clientPath = new URL('../lib/client.js', import.meta.url)
    const src = fs.readFileSync(clientPath, 'utf8')
    assert.match(src, /dsh-plates-dialog/)
    assert.match(src, /\[Plate /)
    assert.match(src, /In Mappe einf(?:ü|\\xFC|\\u00fc)gen/i)

    let captured = null
    const sandbox = {
      URLSearchParams,
      window: {
        __ModuleLoader__: {
          load(entry) {
            captured = entry
          },
        },
      },
    }
    vm.runInNewContext(src, sandbox)
    const clientMod = captured.factory((id) => {
      if (id === 'react') {
        return {
          useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
          useEffect: () => {},
          useCallback: (fn) => fn,
          useRef: (init) => ({ current: init }),
        }
      }
      if (id === 'react/jsx-runtime') {
        return {
          jsx: (type, props) => ({ type, props }),
          jsxs: (type, props) => ({ type, props }),
          Fragment: Symbol.for('react.fragment'),
        }
      }
      return {}
    })

    assert.equal(clientMod.resolvePlatesLocale({ get: () => ({ current: 'de-DE' }) }), 'de')
    assert.equal(clientMod.resolvePlatesLocale({ get: () => ({ current: 'en-US' }) }), 'en')

    const grouped = clientMod.partitionPlatesByDocument(
      [
        { id: 'plt-00000001', title: 'Mounted', mountedIn: [{ packetId: 'p-cur', assetId: 'a1' }] },
        { id: 'plt-00000002', title: 'Other Doc', mountedIn: [{ packetId: 'p-old', assetId: 'a1' }] },
        { id: 'plt-00000003', title: 'Draft', mountedIn: [] },
      ],
      'p-cur',
    )
    assert.equal(grouped.inDoc.length, 1)
    assert.equal(grouped.library.length, 2)
    assert.equal(grouped.defaultLibraryOpen, false, 'library collapsed by default when inDoc.length > 0')

    const noDoc = clientMod.partitionPlatesByDocument(grouped.library, null)
    assert.equal(noDoc.inDoc.length, 0)
    assert.equal(noDoc.defaultLibraryOpen, true, 'library expanded when activePacketId is null')
  })
})
