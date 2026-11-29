import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import {
  createPlateStore,
  compilePlate,
  PlateError,
} from '../lib/core.mjs'

function makeTempCwd() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-plates-'))
}

function mockGalley(packet) {
  const packets = new Map([[packet.id, structuredClone(packet)]])
  return {
    getSessionPacketId: () => packet.id,
    getStore: () => ({
      load(id) {
        return packets.get(id) ?? null
      },
      addAsset(packetId, meta, bytes, _opts) {
        const pkt = packets.get(packetId)
        if (!pkt) throw new Error('missing')
        pkt.assets = { ...pkt.assets, [meta.id]: { ...meta } }
        // pretend write
        void bytes
        packets.set(packetId, pkt)
        return meta
      },
      removeAsset(packetId, assetId) {
        const pkt = packets.get(packetId)
        if (!pkt?.assets?.[assetId]) return false
        const next = { ...pkt.assets }
        delete next[assetId]
        pkt.assets = next
        packets.set(packetId, pkt)
        return true
      },
      readAsset() {
        return null
      },
    }),
    _packets: packets,
  }
}

describe('PlateStore upsert & Galley in-place overwrite', () => {
  let cwd
  before(() => {
    cwd = makeTempCwd()
  })
  after(() => {
    fs.rmSync(cwd, { recursive: true, force: true })
  })

  it('creates plate, stages to a1, updates in-place without leaking a2', () => {
    const packet = {
      id: 'p-test0001',
      title: 'Unit',
      rev: 1,
      sheetOrder: ['s1'],
      sheets: {
        s1: { id: 's1', title: 'Sheet', blocks: [] },
      },
      assets: {},
      nextAssetSeq: 1,
    }
    const galley = mockGalley(packet)
    const store = createPlateStore(cwd, { unmountedTtlHours: 24, maxUnmountedDrafts: 24 })

    const r1 = store.upsertPlate({
      spec: {
        kind: 'timeline',
        title: 'First',
        events: ['1 | A', '2 | B'],
      },
      stageToGalley: true,
      sessionId: 'sess',
      galley,
    })
    assert.ok(r1.record.id.startsWith('plt-'))
    assert.equal(r1.staged?.assetId, 'a1')
    assert.ok(galley._packets.get(packet.id).assets.a1)

    const r2 = store.upsertPlate({
      spec: {
        kind: 'timeline',
        title: 'First Updated',
        events: ['1 | A', '2 | B', '3 | C'],
      },
      plateId: r1.record.id,
      stageToGalley: true,
      sessionId: 'sess',
      galley,
    })
    assert.equal(r2.record.id, r1.record.id)
    assert.equal(r2.staged?.assetId, 'a1')
    const assets = Object.keys(galley._packets.get(packet.id).assets)
    assert.deepEqual(assets, ['a1'])
    assert.equal(r2.record.title, 'First Updated')
  })

  it('update of mounted plate only addAsset once for staged packet (no double rev bump)', () => {
    const cwd = makeTempCwd()
    try {
      let addCalls = 0
      const packet = {
        id: 'p-rev0001',
        title: 'Unit',
        rev: 1,
        sheetOrder: ['s1'],
        sheets: { s1: { id: 's1', title: 'S', blocks: [] } },
        assets: {},
        nextAssetSeq: 1,
      }
      const packets = new Map([[packet.id, structuredClone(packet)]])
      const galley = {
        getSessionPacketId: () => packet.id,
        getStore: () => ({
          load(id) {
            return packets.get(id) ?? null
          },
          addAsset(packetId, meta, bytes) {
            addCalls++
            const pkt = packets.get(packetId)
            pkt.assets = { ...pkt.assets, [meta.id]: { ...meta } }
            pkt.rev = (pkt.rev ?? 1) + 1
            packets.set(packetId, pkt)
            void bytes
            return meta
          },
        }),
      }
      const store = createPlateStore(cwd)
      const r1 = store.upsertPlate({
        spec: { kind: 'timeline', title: 'R', events: ['1 | A', '2 | B'] },
        stageToGalley: true,
        sessionId: 's',
        galley,
      })
      const callsAfterCreate = addCalls
      store.upsertPlate({
        spec: { kind: 'timeline', title: 'R2', events: ['1 | A', '2 | B', '3 | C'] },
        plateId: r1.record.id,
        stageToGalley: true,
        sessionId: 's',
        galley,
      })
      // Exactly one additional addAsset for the staged packet (not doubled by remount loop)
      assert.equal(addCalls - callsAfterCreate, 1)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })
})

describe('PlateStore GC TTL/cap & safe delete', () => {
  it('TTL sweeps expired unmounted drafts but keeps mounted', () => {
    const cwd = makeTempCwd()
    try {
      const store = createPlateStore(cwd, { unmountedTtlHours: 1, maxUnmountedDrafts: 24 })
      const draft = store.upsertPlate({
        spec: {
          kind: 'chart',
          title: 'Draft',
          chartType: 'bar',
          xLabels: ['A'],
          series: ['1'],
        },
        stageToGalley: false,
      })

      const packet = {
        id: 'p-mount01',
        title: 'Unit',
        rev: 1,
        sheetOrder: ['s1'],
        sheets: { s1: { id: 's1', title: 'S', blocks: [] } },
        assets: {},
      }
      const galley = mockGalley(packet)
      const mounted = store.upsertPlate({
        spec: {
          kind: 'chart',
          title: 'Mounted',
          chartType: 'bar',
          xLabels: ['A'],
          series: ['2'],
        },
        stageToGalley: true,
        packetId: packet.id,
        galley,
      })
      assert.ok(mounted.staged)

      // age the draft
      const indexPath = path.join(cwd, '.dsh', 'plates', 'index.json')
      const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      index.plates[draft.record.id].updatedAt = new Date(Date.now() - 3_600_000 * 2).toISOString()
      fs.writeFileSync(indexPath, JSON.stringify(index, null, 2))

      const gc = store.runHousekeeping({ nowMs: Date.now(), galley })
      assert.ok(gc.removedPlates.includes(draft.record.id))
      assert.ok(store.get(mounted.record.id))
      assert.equal(store.get(draft.record.id), null)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('cap eviction removes oldest unmounted extras', () => {
    const cwd = makeTempCwd()
    try {
      const store = createPlateStore(cwd, { unmountedTtlHours: 720, maxUnmountedDrafts: 4 })
      const ids = []
      for (let i = 0; i < 6; i++) {
        const r = store.upsertPlate({
          spec: {
            kind: 'flow',
            title: `F${i}`,
            layout: 'linear',
            nodes: ['a | A', 'b | B'],
          },
          stageToGalley: false,
        })
        ids.push(r.record.id)
      }
      const remaining = store.list().filter((p) => p.mountedIn.length === 0)
      assert.ok(remaining.length <= 4)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('deletePlate calls removeAsset only when unreferenced by blocks', () => {
    const cwd = makeTempCwd()
    try {
      const packet = {
        id: 'p-del0001',
        title: 'Unit',
        rev: 1,
        sheetOrder: ['s1'],
        sheets: {
          s1: {
            id: 's1',
            title: 'S',
            blocks: [
              {
                id: 'b1',
                type: 'paragraph',
                slot: {
                  mode: 'media-below',
                  asset: { id: 'a1', path: 'assets/a1.svg', alt: 'x' },
                },
              },
            ],
          },
        },
        assets: {
          a1: {
            id: 'a1',
            path: 'assets/a1.svg',
            bytesSha256: 'abc',
            mimeType: 'image/svg+xml',
            widthPx: 680,
            heightPx: 200,
          },
        },
      }
      const galley = mockGalley(packet)
      const store = createPlateStore(cwd)

      // Manually insert a mounted plate record pointing at a1
      const compiled = compilePlate({
        kind: 'timeline',
        title: 'Keep',
        events: ['1 | A', '2 | B'],
      })
      const up = store.upsertPlate({
        spec: {
          kind: 'timeline',
          title: 'Keep',
          events: ['1 | A', '2 | B'],
        },
        stageToGalley: false,
      })
      // Force mount link
      const indexPath = path.join(cwd, '.dsh', 'plates', 'index.json')
      const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      index.plates[up.record.id].mountedIn = [
        {
          packetId: packet.id,
          assetId: 'a1',
          path: 'assets/a1.svg',
          mountedAt: new Date().toISOString(),
        },
      ]
      fs.writeFileSync(indexPath, JSON.stringify(index, null, 2))

      const del = store.deletePlate(up.record.id, { galley })
      assert.equal(del.keptReferencedAssets, 1)
      assert.ok(galley._packets.get(packet.id).assets.a1)

      // Unreferenced asset should be removed
      const packet2 = {
        id: 'p-del0002',
        title: 'Unit',
        rev: 1,
        sheetOrder: ['s1'],
        sheets: { s1: { id: 's1', title: 'S', blocks: [] } },
        assets: {},
      }
      const galley2 = mockGalley(packet2)
      const up2 = store.upsertPlate({
        spec: {
          kind: 'timeline',
          title: 'Gone',
          events: ['1 | A', '2 | B'],
        },
        stageToGalley: true,
        packetId: packet2.id,
        galley: galley2,
      })
      assert.equal(up2.staged?.assetId, 'a1')
      const del2 = store.deletePlate(up2.record.id, { galley: galley2 })
      assert.equal(del2.keptReferencedAssets, 0)
      assert.equal(galley2._packets.get(packet2.id).assets.a1, undefined)
      void compiled
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('rejects invalid plate ids (path traversal)', () => {
    const cwd = makeTempCwd()
    try {
      const store = createPlateStore(cwd)
      assert.throws(
        () => store.get('../etc/passwd'),
        (e) => e instanceof PlateError || e?.code === 'PLATES_INVALID_ID',
      )
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('dryRun previews TTL + orphan cleanup without mutating disk', () => {
    const cwd = makeTempCwd()
    try {
      const store = createPlateStore(cwd, { unmountedTtlHours: 1, maxUnmountedDrafts: 24 })
      const kept = store.upsertPlate({
        spec: {
          kind: 'chart',
          title: 'Keep',
          chartType: 'bar',
          xLabels: ['A'],
          series: ['1'],
        },
        stageToGalley: false,
      })
      const expired = []
      for (let i = 0; i < 3; i++) {
        const r = store.upsertPlate({
          spec: {
            kind: 'chart',
            title: `Expired${i}`,
            chartType: 'bar',
            xLabels: ['A'],
            series: [String(i)],
          },
          stageToGalley: false,
        })
        expired.push(r.record.id)
      }

      const indexPath = path.join(cwd, '.dsh', 'plates', 'index.json')
      const svgDir = path.join(cwd, '.dsh', 'plates', 'svg')
      const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      const oldIso = new Date(Date.now() - 3_600_000 * 3).toISOString()
      for (const id of expired) {
        index.plates[id].updatedAt = oldIso
      }
      fs.writeFileSync(indexPath, JSON.stringify(index, null, 2))

      const orphanPath = path.join(svgDir, 'plt-orphan1.svg')
      fs.writeFileSync(orphanPath, '<svg xmlns="http://www.w3.org/2000/svg"/>')

      const snapshotFiles = () => {
        const names = fs.readdirSync(svgDir).filter((n) => n.endsWith('.svg')).sort()
        return {
          index: fs.readFileSync(indexPath, 'utf8'),
          svgs: Object.fromEntries(
            names.map((n) => [n, fs.readFileSync(path.join(svgDir, n), 'utf8')]),
          ),
        }
      }
      const before = snapshotFiles()
      const futureMs = Date.now() + 60_000

      const preview = store.runHousekeeping({ nowMs: futureMs, dryRun: true })
      assert.equal(preview.dryRun, true)
      assert.ok(preview.removedPlates.length > 0)
      assert.equal(preview.removedOrphanFiles, 1)
      assert.deepEqual(snapshotFiles(), before)

      const applied = store.runHousekeeping({ nowMs: futureMs })
      assert.equal(applied.dryRun, undefined)
      assert.deepEqual(applied.removedPlates, preview.removedPlates)
      assert.equal(applied.removedOrphanFiles, preview.removedOrphanFiles)
      assert.equal(applied.prunedMountLinks, preview.prunedMountLinks)
      assert.equal(fs.existsSync(orphanPath), false)
      for (const id of preview.removedPlates) {
        assert.equal(store.get(id), null)
        assert.equal(fs.existsSync(path.join(svgDir, `${id}.svg`)), false)
      }
      assert.ok(store.get(kept.record.id))
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })

  it('dryRun on empty cwd does not create .dsh/plates', () => {
    const cwd = makeTempCwd()
    try {
      const store = createPlateStore(cwd)
      const res = store.runHousekeeping({ dryRun: true })
      assert.deepEqual(res, {
        removedPlates: [],
        removedOrphanFiles: 0,
        prunedMountLinks: 0,
        dryRun: true,
      })
      assert.equal(fs.existsSync(path.join(cwd, '.dsh', 'plates')), false)
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true })
    }
  })
})
