import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BUILTIN_STARTER_CARDS,
  CourseStore,
  buildDeskSnapshot,
} from '../lib/core.mjs'

const tempDirs = []
function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ivory-desk-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
})

function createMockGalley({ packets = [], proposalsByPacket = {}, templates = [], sessionBindings = {} } = {}) {
  const bindings = new Map(Object.entries(sessionBindings))
  return {
    listTemplates() {
      return templates
    },
    getStore() {
      return {
        list() {
          return packets.map((p) => ({
            id: p.id,
            title: p.title,
            rev: p.rev,
            updatedAt: p.updatedAt,
          }))
        },
        load(packetId) {
          return packets.find((p) => p.id === packetId) ?? null
        },
        listProposals(packetId) {
          return proposalsByPacket[packetId] ?? []
        },
      }
    },
    getSessionPacketId(cwd, sessionId) {
      return bindings.get(`${cwd ?? ''}::${sessionId}`) ?? null
    },
    setSessionPacketId(cwd, sessionId, packetId) {
      bindings.set(`${cwd ?? ''}::${sessionId}`, packetId)
    },
  }
}

describe('M1 — buildDeskSnapshot status-dot precedence & multi-session isolation', () => {
  it('enforces strict status-dot precedence: stale > staged > clean > draft', () => {
    const root = makeTempDir()
    const courseStore = new CourseStore(root)
    const { course } = courseStore.ensureCourse({ title: 'History 9b' })

    const galley = createMockGalley({
      packets: [
        {
          id: 'p-draft',
          title: 'Empty Draft',
          template: 'worksheet',
          rev: 1,
          reviewMode: 'auto',
          updatedAt: '2026-11-27T10:00:00.000Z',
          sheetOrder: ['s1'],
          sheets: {
            s1: { id: 's1', title: 'Sheet 1', blocks: [] },
          },
        },
        {
          id: 'p-clean',
          title: 'Clean Handout',
          template: 'worksheet',
          rev: 2,
          reviewMode: 'auto',
          updatedAt: '2026-11-27T10:05:00.000Z',
          sheetOrder: ['s1', 's2'],
          sheets: {
            s1: { id: 's1', title: 'S1', geometry: { targetPages: 2 }, blocks: [{ id: 'b1', stale: null }] },
            s2: { id: 's2', title: 'S2', geometry: { targetPages: 1 }, blocks: [{ id: 'b2' }] },
          },
        },
        {
          id: 'p-staged',
          title: 'Staged Worksheet',
          template: 'worksheet',
          rev: 3,
          reviewMode: 'review',
          updatedAt: '2026-11-27T10:10:00.000Z',
          sheetOrder: ['s1'],
          sheets: {
            s1: { id: 's1', title: 'S1', geometry: { targetPages: 2 }, blocks: [{ id: 'b1' }] },
          },
        },
        {
          id: 'p-stale-and-staged',
          title: 'Stale Wins Over Staged',
          template: 'worksheet',
          rev: 4,
          reviewMode: 'review',
          updatedAt: '2026-11-27T10:15:00.000Z',
          sheetOrder: ['s1'],
          sheets: {
            s1: {
              id: 's1',
              title: 'S1',
              blocks: [{ id: 'b1', stale: { dep: 'b0' } }, { id: 'b2', stale: null }],
            },
          },
        },
      ],
      proposalsByPacket: {
        'p-clean': [{ id: 'pr-old', status: 'accepted' }],
        'p-staged': [
          { id: 'pr-1', status: 'pending' },
          { id: 'pr-2', status: 'pending' },
          { id: 'pr-3', status: 'rejected' },
        ],
        'p-stale-and-staged': [{ id: 'pr-4', status: 'pending' }],
      },
    })

    const snap = buildDeskSnapshot({
      courseStore,
      cwd: course.path,
      galley,
    })

    assert.equal(snap.ok, true)
    assert.equal(snap.galleyMounted, true)
    assert.equal(snap.course?.slug, 'history-9b')

    const byId = Object.fromEntries(snap.documents.map((d) => [d.id, d]))
    assert.equal(byId['p-draft'].statusDot, 'draft')
    assert.equal(byId['p-draft'].targetPages, null)

    assert.equal(byId['p-clean'].statusDot, 'clean')
    assert.equal(byId['p-clean'].stagedCount, 0)
    assert.equal(byId['p-clean'].targetPages, 3)

    assert.equal(byId['p-staged'].statusDot, 'staged')
    assert.equal(byId['p-staged'].stagedCount, 2)
    assert.equal(byId['p-staged'].reviewMode, 'review')

    assert.equal(byId['p-stale-and-staged'].statusDot, 'stale')
    assert.equal(byId['p-stale-and-staged'].staleCount, 1)
    assert.equal(byId['p-stale-and-staged'].stagedCount, 1)
  })

  it('isolates activePacketId per sessionId within the same Course cwd', () => {
    const root = makeTempDir()
    const courseStore = new CourseStore(root)
    const { course } = courseStore.ensureCourse({ title: 'Physics 11' })

    const galley = createMockGalley({
      packets: [
        {
          id: 'p-1',
          title: 'Kinematics Lab',
          template: 'worksheet',
          rev: 2,
          reviewMode: 'review',
          updatedAt: '2026-11-27T11:00:00.000Z',
          sheetOrder: ['s1'],
          sheets: { s1: { id: 's1', title: 'S1', blocks: [{ id: 'b1' }] } },
        },
        {
          id: 'p-2',
          title: 'Optics Quiz',
          template: 'worksheet',
          rev: 1,
          reviewMode: 'auto',
          updatedAt: '2026-11-27T11:05:00.000Z',
          sheetOrder: ['s1'],
          sheets: { s1: { id: 's1', title: 'S1', blocks: [{ id: 'b1' }] } },
        },
      ],
      proposalsByPacket: {
        'p-1': [{ id: 'prop-a', status: 'pending' }],
        'p-2': [],
      },
      sessionBindings: {
        [`${course.path}::sess-a`]: 'p-1',
        [`${course.path}::sess-b`]: 'p-2',
      },
    })

    const snapA = buildDeskSnapshot({ courseStore, cwd: course.path, sessionId: 'sess-a', galley })
    const snapB = buildDeskSnapshot({ courseStore, cwd: course.path, sessionId: 'sess-b', galley })
    const snapBlank = buildDeskSnapshot({ courseStore, cwd: course.path, sessionId: 'sess-blank', galley })

    assert.equal(snapA.activePacketId, 'p-1')
    assert.equal(snapB.activePacketId, 'p-2')
    assert.equal(snapBlank.activePacketId, null)

    const activeDocA = snapA.documents.find((d) => d.id === snapA.activePacketId)
    const activeDocB = snapB.documents.find((d) => d.id === snapB.activePacketId)
    assert.equal(activeDocA?.stagedCount, 1)
    assert.equal(activeDocB?.stagedCount, 0)
  })

  it('resolves starterCards cleanly across registered cards, user workspace templates, and neutral fallbacks', () => {
    const root = makeTempDir()
    const courseStore = new CourseStore(root)
    const { course } = courseStore.ensureCourse({ title: 'General' })

    // 1. Without Galley -> 3 calm neutral fallback cards
    const fallbackSnap = buildDeskSnapshot({ courseStore, cwd: course.path })
    assert.equal(fallbackSnap.galleyMounted, false)
    assert.equal(fallbackSnap.starterCards.length, 3)
    assert.deepEqual(
      fallbackSnap.starterCards.map((c) => c.id),
      BUILTIN_STARTER_CARDS.map((c) => c.id),
    )

    // 2. Bundled plugin templates alone MUST NOT hijack the calm neutral Start Desk hero
    const galleyPluginOnly = createMockGalley({
      templates: [
        { id: 'generic', title: 'Generic', source: 'builtin' },
        { id: 'klausur-sek2', title: 'Klausur Sek II', description: 'Exam blueprint', source: 'plugin' },
      ],
    })
    const pluginOnlySnap = buildDeskSnapshot({
      courseStore,
      cwd: course.path,
      galley: galleyPluginOnly,
    })
    assert.deepEqual(
      pluginOnlySnap.starterCards.map((c) => c.id),
      BUILTIN_STARTER_CARDS.map((c) => c.id),
    )

    // 3. Explicit user-saved workspace templates ARE promoted onto the Start Desk
    const galleyWithWorkspaceTemplates = createMockGalley({
      templates: [
        { id: 'generic', title: 'Generic', source: 'builtin' },
        { id: 'klausur-sek2', title: 'Klausur Sek II', description: 'Exam blueprint', source: 'plugin' },
        { id: 'dossier-a4', title: 'Source Dossier A4', source: 'workspace' },
      ],
    })
    const tplSnap = buildDeskSnapshot({
      courseStore,
      cwd: course.path,
      galley: galleyWithWorkspaceTemplates,
    })
    assert.equal(tplSnap.starterCards.length, 1)
    assert.equal(tplSnap.starterCards[0].templateId, 'dossier-a4')
    assert.match(tplSnap.starterCards[0].prompt.en, /Source Dossier A4/)
    assert.match(tplSnap.starterCards[0].prompt.de, /Source Dossier A4/)

    // 4. Registered cards override workspace template fallback
    const customSnap = buildDeskSnapshot({
      courseStore,
      cwd: course.path,
      galley: galleyWithWorkspaceTemplates,
      registeredCards: [
        {
          id: 'custom-1',
          title: { en: 'Custom Action', de: 'Eigene Aktion' },
          description: { en: 'Desc', de: 'Beschr' },
          prompt: { en: 'Go', de: 'Los' },
        },
      ],
    })
    assert.equal(customSnap.starterCards.length, 1)
    assert.equal(customSnap.starterCards[0].id, 'custom-1')
  })
})
