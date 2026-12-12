import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { apply, name, inject, VERSION } from '../lib/index.js'

const tempDirs = []
const activeServers = []

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ivory-host-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  while (activeServers.length > 0) {
    const srv = activeServers.pop()
    await new Promise((resolve) => srv.close(() => resolve()))
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
})

/**
 * Ephemeral HTTP server + realistic Cordis `Context` harness.
 * Crucial: `ctx.effect(fn)` runs `fn()` IMMEDIATELY on mount and saves its return value as teardown!
 */
async function createHostHarness({ withGalley = true } = {}) {
  const routes = new Map()
  const teardownDisposers = []
  const providedServices = new Map()
  const workspaces = []
  let wsSeq = 1

  const workspaceRegistry = {
    list() {
      return [...workspaces]
    },
    async resolveByPath(targetPath) {
      const norm = path.resolve(targetPath)
      return workspaces.find((w) => path.resolve(w.path) === norm)
    },
    async create(targetPath, title) {
      const norm = path.resolve(targetPath)
      const existing = workspaces.find((w) => path.resolve(w.path) === norm)
      if (existing) return existing
      const entity = {
        id: `ws-${wsSeq++}`,
        path: norm,
        title: title ?? path.basename(norm),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sessionIds: [],
        async setTitle(nextTitle) {
          entity.title = nextTitle
        },
      }
      workspaces.push(entity)
      return entity
    },
  }

  const sessionPackets = new Map()
  const galley = withGalley
    ? {
        listTemplates() {
          return [
            { id: 'generic', title: 'Generic', source: 'builtin' },
            {
              id: 'seminar-plan',
              title: 'Seminar Blueprint',
              description: 'Structured seminar template',
              source: 'workspace',
            },
          ]
        },
        getStore() {
          return {
            list() {
              return [
                {
                  id: 'pkt-1',
                  title: 'Industrial Revolution Handout',
                  rev: 2,
                  updatedAt: '2026-11-27T11:30:00.000Z',
                },
              ]
            },
            load(id) {
              if (id !== 'pkt-1') return null
              return {
                id: 'pkt-1',
                title: 'Industrial Revolution Handout',
                template: 'seminar-plan',
                rev: 2,
                reviewMode: 'review',
                sheetOrder: ['s1'],
                sheets: {
                  s1: {
                    id: 's1',
                    title: 'Sheet 1',
                    geometry: { targetPages: 2 },
                    blocks: [{ id: 'b1', stale: null }],
                  },
                },
              }
            },
            listProposals(id) {
              return id === 'pkt-1' ? [{ id: 'pr-1', status: 'pending' }] : []
            },
          }
        },
        getSessionPacketId(cwd, sessionId) {
          return sessionPackets.get(`${cwd ?? ''}::${sessionId}`) ?? null
        },
        setSessionPacketId(cwd, sessionId, packetId) {
          sessionPackets.set(`${cwd ?? ''}::${sessionId}`, packetId)
        },
      }
    : undefined

  const webServer = {
    register(route) {
      assert.equal(route.kind, 'exact')
      routes.set(route.path, route.handler)
      return () => {
        if (routes.get(route.path) === route.handler) {
          routes.delete(route.path)
        }
      }
    },
  }

  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    const handler = routes.get(pathname)
    if (!handler) {
      res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, code: 'NOT_FOUND', message: 'Route not registered' }))
      return
    }
    await handler(req, res)
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
  activeServers.push(server)
  const address = server.address()
  const baseUrl = `http://127.0.0.1:${address.port}`

  const ctx = {
    webServer,
    workspaceRegistry,
    ...(galley ? { galley } : {}),
    effect(fn) {
      // Exact Cordis contract: runs immediately; return value is teardown disposer!
      const disposer = fn()
      if (typeof disposer === 'function') {
        teardownDisposers.push(disposer)
      }
    },
    inject(names, callback) {
      const allPresent = names.every((n) => ctx[n] !== undefined)
      if (allPresent) {
        callback(ctx)
      }
    },
    provide(serviceName, value) {
      providedServices.set(serviceName, value)
      ctx[serviceName] = value
      return () => {
        providedServices.delete(serviceName)
        delete ctx[serviceName]
      }
    },
  }

  return {
    ctx,
    baseUrl,
    routes,
    workspaces,
    sessionPackets,
    providedServices,
    disposeAll() {
      while (teardownDisposers.length > 0) {
        const fn = teardownDisposers.pop()
        fn()
      }
    },
  }
}

describe('M2 — Host plugin, workspaceRegistry sync, HTTP API & cordis.patch.yml', () => {
  it('exposes zero-dependency host identity and valid cordis.patch.yml takeover', () => {
    assert.equal(name, 'dsh-ivory-shell')
    assert.deepEqual(inject, [])
    assert.equal(VERSION, '0.2.2')

    const patchYml = fs.readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
    assert.match(patchYml, /id:\s*preset-studio/)
    assert.match(patchYml, /default:\s*studio/)
    assert.match(patchYml, /openAt:\s*first-search/)
    for (const disabledId of [
      'ui-brand-official',
      'terminal-controller',
      'ui-sidebar-terminal',
      'ui-sidebar-files',
      'preset-standard',
      'preset-ptc',
      'preset-minimal',
      'preset-cordis',
    ]) {
      assert.match(
        patchYml,
        new RegExp(`- id:\\s*${disabledId}\\s*\\n\\s*disabled:\\s*true`),
        `Expected ${disabledId} to be disabled in cordis.patch.yml`,
      )
    }
  })

  it('auto-seeds general Course on cold start, serves /status, /courses, /desk, /select-packet, and disposes cleanly', async () => {
    const tmpDir = makeTempDir()
    const harness = await createHostHarness({ withGalley: true })

    apply(harness.ctx, { coursesRoot: tmpDir, brandTitle: 'IVORY TOWER' })

    // Routes must still be mounted (proving ctx.effect did NOT prematurely dispose on mount!)
    assert.equal(harness.routes.size, 7)
    assert.ok(harness.providedServices.has('ivoryShell'))

    // 1. GET /api/ivory-shell/status
    const statusRes = await fetch(`${harness.baseUrl}/api/ivory-shell/status`)
    assert.equal(statusRes.status, 200)
    assert.equal(statusRes.headers.get('cache-control'), 'no-store')
    const statusBody = await statusRes.json()
    assert.equal(statusBody.ok, true)
    assert.equal(statusBody.plugin, 'dsh-ivory-shell')
    assert.equal(statusBody.version, '0.2.2')
    assert.equal(statusBody.galleyMounted, true)

    // 2. Cold-start seed verified via GET /api/ivory-shell/courses + workspaceRegistry
    const initialCoursesRes = await fetch(`${harness.baseUrl}/api/ivory-shell/courses`)
    assert.equal(initialCoursesRes.status, 200)
    const initialCourses = await initialCoursesRes.json()
    assert.equal(initialCourses.courses.length, 1)
    assert.equal(initialCourses.courses[0].slug, 'general')
    assert.equal(initialCourses.courses[0].title, 'General')
    assert.equal(initialCourses.courses[0].workspaceId, 'ws-1')
    assert.equal(harness.workspaces.length, 1)

    // 3. POST /api/ivory-shell/courses creates Course + workspace
    const createRes = await fetch(`${harness.baseUrl}/api/ivory-shell/courses`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Geschichte 9b' }),
    })
    assert.equal(createRes.status, 201)
    const createdPayload = await createRes.json()
    assert.equal(createdPayload.ok, true)
    assert.equal(createdPayload.created, true)
    assert.equal(createdPayload.course.slug, 'geschichte-9b')
    assert.equal(createdPayload.workspaceId, 'ws-2')
    assert.equal(fs.existsSync(path.join(tmpDir, 'geschichte-9b', 'galley-exports')), true)
    assert.equal(fs.existsSync(path.join(tmpDir, 'geschichte-9b', 'almanac')), true)
    assert.equal(fs.existsSync(path.join(tmpDir, 'geschichte-9b', '.ivory-course.json')), true)

    // Invalid slug rejected with 400 structured error
    const badSlugRes = await fetch(`${harness.baseUrl}/api/ivory-shell/courses`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Escape', slug: '../escape' }),
    })
    assert.equal(badSlugRes.status, 400)
    const badSlugPayload = await badSlugRes.json()
    assert.equal(badSlugPayload.ok, false)
    assert.equal(badSlugPayload.code, 'INVALID_COURSE_SLUG')

    // Oversized > 64 KiB body rejected with 413
    const hugeRes = await fetch(`${harness.baseUrl}/api/ivory-shell/courses`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'X'.repeat(70_000) }),
    })
    assert.equal(hugeRes.status, 413)
    const hugePayload = await hugeRes.json()
    assert.equal(hugePayload.code, 'PAYLOAD_TOO_LARGE')

    // 4. Register companion shelf item via ctx.ivoryShell & select packet via POST /select-packet
    const unregisterShelf = harness.ctx.ivoryShell.registerShelfItem({
      id: 'fundus-archive',
      section: 'sources',
      label: { en: 'Primary Sources', de: 'Primärquellen' },
      badge: 12,
      rightTabKind: 'fundus',
    })

    const courseCwd = createdPayload.course.path
    const selectRes = await fetch(`${harness.baseUrl}/api/ivory-shell/select-packet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: courseCwd, sessionId: 'sess-42', packetId: 'pkt-1' }),
    })
    assert.equal(selectRes.status, 200)
    assert.deepEqual(await selectRes.json(), { ok: true, packetId: 'pkt-1' })

    // 5. GET /api/ivory-shell/desk reflects packet status, session binding, template card, and shelf item
    const deskUrl = new URL(`${harness.baseUrl}/api/ivory-shell/desk`)
    deskUrl.searchParams.set('cwd', courseCwd)
    deskUrl.searchParams.set('sessionId', 'sess-42')
    const deskRes = await fetch(deskUrl)
    assert.equal(deskRes.status, 200)
    const deskSnap = await deskRes.json()
    assert.equal(deskSnap.ok, true)
    assert.equal(deskSnap.course.slug, 'geschichte-9b')
    assert.equal(deskSnap.activePacketId, 'pkt-1')
    assert.equal(deskSnap.documents.length, 1)
    assert.equal(deskSnap.documents[0].statusDot, 'staged')
    assert.equal(deskSnap.documents[0].stagedCount, 1)
    assert.equal(deskSnap.documents[0].targetPages, 2)
    assert.equal(deskSnap.starterCards[0].templateId, 'seminar-plan')
    assert.equal(deskSnap.shelfItems.length, 1)
    assert.equal(deskSnap.shelfItems[0].id, 'fundus-archive')

    unregisterShelf()

    // 6. Teardown all ctx.effect disposers -> unregisters all 4 routes & withdraws service
    harness.disposeAll()
    assert.equal(harness.routes.size, 0)
    assert.equal(harness.providedServices.has('ivoryShell'), false)

    const afterDisposeRes = await fetch(`${harness.baseUrl}/api/ivory-shell/status`)
    assert.equal(afterDisposeRes.status, 404)
  })

  it('degrades cleanly when ctx.galley is absent', async () => {
    const tmpDir = makeTempDir()
    const harness = await createHostHarness({ withGalley: false })
    apply(harness.ctx, { coursesRoot: tmpDir })

    const deskRes = await fetch(
      `${harness.baseUrl}/api/ivory-shell/desk?cwd=${encodeURIComponent(path.join(tmpDir, 'general'))}`,
    )
    assert.equal(deskRes.status, 200)
    const snap = await deskRes.json()
    assert.equal(snap.ok, true)
    assert.equal(snap.galleyMounted, false)
    assert.deepEqual(snap.documents, [])
    assert.equal(snap.starterCards.length, 3)

    const selectRes = await fetch(`${harness.baseUrl}/api/ivory-shell/select-packet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: path.join(tmpDir, 'general'), sessionId: 's1', packetId: 'p1' }),
    })
    assert.equal(selectRes.status, 503)
    const selectErr = await selectRes.json()
    assert.equal(selectErr.ok, false)
    assert.equal(selectErr.code, 'GALLEY_UNAVAILABLE')
  })

  it('supports ctx.ivoryShell.registerLeaf (add, override, dispose) and GET /api/ivory-shell/leaves', async () => {
    const tmpDir = makeTempDir()
    const harness = await createHostHarness({ withGalley: false })
    apply(harness.ctx, { coursesRoot: tmpDir })

    // 1. Baseline GET /api/ivory-shell/leaves returns built-in 8 leaves
    const baseRes = await fetch(`${harness.baseUrl}/api/ivory-shell/leaves`)
    assert.equal(baseRes.status, 200)
    const basePayload = await baseRes.json()
    assert.equal(basePayload.ok, true)
    assert.equal(basePayload.leaves.length, 8)
    const originalEcho = basePayload.leaves.find((l) => l.id === 'dsh-echo')
    assert.equal(originalEcho.healthEndpoint, '/api/echo/health')

    // 2. Method guard: POST returns 405
    const postRes = await fetch(`${harness.baseUrl}/api/ivory-shell/leaves`, { method: 'POST' })
    assert.equal(postRes.status, 405)
    const postPayload = await postRes.json()
    assert.equal(postPayload.ok, false)
    assert.equal(postPayload.code, 'METHOD_NOT_ALLOWED')

    // 3. Add a brand-new dynamic leaf with EN/DE label
    const disposeAlmanac = harness.ctx.ivoryShell.registerLeaf({
      id: 'dsh-almanac',
      group: 'leaf',
      label: { en: 'Almanac', de: 'Almanach' },
      healthEndpoint: '/api/almanac/health',
      tabKind: 'almanac',
      control: null,
    })

    // 4. Override built-in dsh-echo leaf (first registration, then superseded by second)
    const disposeEchoV1 = harness.ctx.ivoryShell.registerLeaf({
      id: 'dsh-echo',
      group: 'leaf',
      label: { en: 'Echo v1', de: 'Echo v1' },
      healthEndpoint: '/api/echo/v1/health',
      control: null,
    })
    const disposeEchoV2 = harness.ctx.ivoryShell.registerLeaf({
      id: 'dsh-echo',
      group: 'leaf',
      label: { en: 'Echo v2', de: 'Echo v2' },
      healthEndpoint: '/api/echo/v2/health',
      control: null,
    })

    const addedRes = await fetch(`${harness.baseUrl}/api/ivory-shell/leaves`)
    assert.equal(addedRes.status, 200)
    const addedPayload = await addedRes.json()
    assert.equal(addedPayload.leaves.length, 9)
    assert.equal(addedPayload.leaves[8].id, 'dsh-almanac')
    assert.deepEqual(addedPayload.leaves[8].label, { en: 'Almanac', de: 'Almanach' })
    const echoNow = addedPayload.leaves.find((l) => l.id === 'dsh-echo')
    assert.equal(echoNow.healthEndpoint, '/api/echo/v2/health')

    // 5. Stale disposer (v1) must NOT clobber newer v2 registration
    disposeEchoV1()
    const afterStaleRes = await fetch(`${harness.baseUrl}/api/ivory-shell/leaves`)
    const afterStalePayload = await afterStaleRes.json()
    assert.equal(
      afterStalePayload.leaves.find((l) => l.id === 'dsh-echo').healthEndpoint,
      '/api/echo/v2/health',
    )

    // 6. Disposing active registrations removes dynamic leaf & restores built-in leaf
    disposeEchoV2()
    disposeAlmanac()
    const restoredRes = await fetch(`${harness.baseUrl}/api/ivory-shell/leaves`)
    const restoredPayload = await restoredRes.json()
    assert.equal(restoredPayload.leaves.length, 8)
    assert.equal(restoredPayload.leaves.find((l) => l.id === 'dsh-almanac'), undefined)
    assert.equal(
      restoredPayload.leaves.find((l) => l.id === 'dsh-echo').healthEndpoint,
      '/api/echo/health',
    )

    harness.disposeAll()
  })
})
