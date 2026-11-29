import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as http from 'node:http'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import { apply, API_ROUTES } from '../lib/index.js'
import { MAX_COMPASS_CHARS as COMPASS_CAP } from '../lib/core.mjs'

function createMockCordis(extraServices = {}) {
  const effects = []
  const registeredTools = new Map()
  const guards = []
  const routes = new Map()
  const events = new Map()
  const provided = new Map()

  const tools = {
    register(def) {
      registeredTools.set(def.name, def)
      return () => {
        registeredTools.delete(def.name)
      }
    },
    guard(fn) {
      guards.push(fn)
      return () => {
        const idx = guards.indexOf(fn)
        if (idx >= 0) guards.splice(idx, 1)
      }
    },
  }

  const webServer = {
    register(route) {
      if (routes.has(route.path)) {
        throw new Error(`Duplicate route ${route.path}`)
      }
      routes.set(route.path, route)
      return () => {
        routes.delete(route.path)
      }
    },
  }

  const services = {
    tools,
    webServer,
    ...extraServices,
  }

  const ctx = {
    config: { unrelatedRootKey: true, enabled: true },
    logger: { debug() {}, info() {}, warn() {}, error() {} },
    effect(fn, label) {
      const teardown = fn()
      if (typeof teardown === 'function') {
        effects.push({ teardown, label })
      }
    },
    provide(name, value) {
      provided.set(name, value)
      services[name] = value
      return () => {
        provided.delete(name)
        delete services[name]
      }
    },
    get(name) {
      return services[name]
    },
    inject(names, callback) {
      if (names.every((n) => services[n] !== undefined)) {
        callback(ctx)
      }
    },
    on(event, listener, options) {
      if (!events.has(event)) events.set(event, [])
      const entry = { listener, options }
      events.get(event).push(entry)
      return () => {
        const list = events.get(event) ?? []
        const idx = list.indexOf(entry)
        if (idx >= 0) list.splice(idx, 1)
      }
    },
  }

  return {
    ctx,
    registeredTools,
    guards,
    routes,
    events,
    provided,
    async unload() {
      for (const { teardown } of [...effects].reverse()) {
        await teardown()
      }
      effects.length = 0
    },
  }
}

describe('M2 — Host Tool JSON Schemas, Gateway Dispatch & Guard', () => {
  it('registers studio_find_tool, studio_call_tool, and studio_brief with valid root JSON Schemas and clean output.schema', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-host-'))
    const platesProvider = {
      listTailTools: () => [
        {
          name: 'plates_timeline',
          owner: 'dsh-plates',
          category: 'plates',
          description: 'Render SVG timeline.',
          searchTerms: ['timeline', 'zeitleiste'],
          parametersSchema: {
            type: 'object',
            additionalProperties: false,
            required: ['title'],
            properties: {
              title: { type: 'string', description: 'Title' },
            },
          },
          execute: async (args, exec) => ({ ok: true, rendered: args.title, cwd: exec?.cwd }),
        },
      ],
      executeTailTool: async (_name, args, exec) => ({
        ok: true,
        rendered: args.title,
        cwd: exec?.cwd,
        sessionId: exec?.sessionId,
      }),
      getStore: () => ({
        cwd: dir,
        list: () => [],
        runHousekeeping: (opts) => ({
          removedPlates: [],
          removedOrphanFiles: 0,
          prunedMountLinks: 0,
          dryRun: Boolean(opts?.dryRun),
        }),
      }),
      checkPlatesLayout: () => [],
    }

    const h = createMockCordis({ plates: platesProvider })
    try {
      apply(h.ctx)
      assert.equal(h.registeredTools.size, 3)

      for (const name of ['studio_find_tool', 'studio_call_tool', 'studio_brief']) {
        const tool = h.registeredTools.get(name)
        assert.ok(tool, `Missing tool ${name}`)
        assert.equal(tool.parameters.type, 'object')
        assert.equal(tool.parameters.additionalProperties, false)
        assert.ok(Array.isArray(tool.parameters.required))
        assert.ok(tool.parameters.properties && typeof tool.parameters.properties === 'object')

        // Critical dsh output.schema contract: plain { type: 'object' }, zero minimum/maximum
        assert.deepEqual(tool.output.schema, { type: 'object' })
        const rendered = tool.output.render({}, { ok: true })
        assert.equal(rendered[0].type, 'text')
      }

      // All 4 root listeners pass { global: true } for isolated preset-studio scope
      for (const ev of ['agent/pre-step', 'tools/execute', 'tools/result', 'agent/turn-stopping']) {
        const list = h.events.get(ev) ?? []
        assert.equal(list.length, 1, `Expected 1 listener on ${ev}`)
        assert.equal(list[0].options?.global, true, `Expected { global: true } on ${ev}`)
      }

      const agent = { session: { id: 'sess-a', header: { id: 'sess-a', cwd: dir } } }
      const findTool = h.registeredTools.get('studio_find_tool')
      const callTool = h.registeredTools.get('studio_call_tool')
      const briefTool = h.registeredTools.get('studio_brief')

      const found = await findTool.execute({ query: 'zeitleiste' }, { agent })
      assert.equal(found.ok, true)
      assert.equal(found.hits[0].name, 'plates_timeline')

      // Direct object args (zero double-escaping!)
      const called = await callTool.execute(
        { name: 'plates_timeline', args: { title: 'Eisenbahn 1835' } },
        { agent },
      )
      assert.equal(called.ok, true)
      assert.equal(called.rendered, 'Eisenbahn 1835')
      assert.equal(called.cwd, dir)
      assert.equal(called.sessionId, 'sess-a')

      // Agent self-shift to Plan mode blocks plates_timeline & galley_edit_block
      const shifted = await briefTool.execute(
        { op: 'update', mode: 'plan', goal: 'Brainstorm 1923' },
        { agent },
      )
      assert.equal(shifted.ok, true)
      assert.equal(shifted.session.mode, 'plan')
      assert.equal(shifted.session.lockedBy, 'auto')

      const blockedTail = await callTool.execute(
        { name: 'plates_timeline', args: { title: 'Blocked in Plan' } },
        { agent },
      )
      assert.equal(blockedTail.ok, false)
      assert.equal(blockedTail.code, 'REGISSEUR_MODE_DENIED')

      // Direct tools.guard reads exec.arguments (NOT exec.args!) and returns structured { reason, info }
      assert.equal(h.guards.length, 1)
      const guardEdit = h.guards[0]({
        name: 'galley_edit_block',
        arguments: { op: 'patch', blockId: 'b1' },
        agent,
      })
      assert.equal(typeof guardEdit, 'object')
      assert.match(guardEdit.reason, /\[REGISSEUR_PLAN_MODE_DENIED\].*Plan mode/)
      assert.deepEqual(guardEdit.info, {
        name: 'RegisseurGuardError',
        code: 'REGISSEUR_PLAN_MODE_DENIED',
      })

      const guardFs = h.guards[0]({
        name: 'write',
        arguments: { file_path: path.join(dir, '.dsh/galley/p-1/packet.json') },
        agent,
      })
      assert.equal(typeof guardFs, 'object')
      assert.match(guardFs.reason, /\[REGISSEUR_PROTECTED_DSH_PATH\].*\.dsh\/\{galley,plates,regisseur,morgue\}/)
      assert.deepEqual(guardFs.info, {
        name: 'RegisseurGuardError',
        code: 'REGISSEUR_PROTECTED_DSH_PATH',
      })

      // Clean disposal on unload
      await h.unload()
      assert.equal(h.registeredTools.size, 0)
      assert.equal(h.guards.length, 0)
      assert.equal(h.routes.size, 0)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('M2 — KV-Cache agent/pre-step & Bounded agent/turn-stopping Gate', () => {
  it('injects 1 Desk Card on Turn 1, 0 messages when unchanged, 1 delta on brief update, and 0 duplicates on resume', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-prestep-'))
    const h = createMockCordis()
    try {
      apply(h.ctx)
      const preStep = h.events.get('agent/pre-step')[0].listener
      const briefTool = h.registeredTools.get('studio_brief')

      const sessionObj = { id: 'sess-kv', header: { id: 'sess-kv', cwd: dir } }
      const agent = { session: sessionObj }
      const userPrompt = { id: 'u1', role: 'user', content: [{ type: 'text', text: 'Hi' }] }

      // Turn 1, Step 1 -> injects 1 Desk Card (<= 560 chars)
      const d1 = await preStep(
        { agent, messages: [userPrompt], turn: 1, step: 1 },
        async () => ({ kind: 'enter', messages: [userPrompt] }),
      )
      assert.equal(d1.messages.length, 2)
      const cardMsg = d1.messages[1]
      assert.equal(Object.isFrozen(cardMsg), true)
      assert.equal(cardMsg.source.kind, 'dsh-regisseur')
      assert.equal(cardMsg.source.form, 'compass')
      assert.ok(cardMsg.content[0].text.length <= COMPASS_CAP)

      // Steps 2 & 3 with unchanged (mode, briefRev) -> 0 messages spliced!
      const d2 = await preStep(
        { agent, messages: [], turn: 1, step: 2 },
        async () => ({ kind: 'enter', messages: [] }),
      )
      assert.equal(d2.messages.length, 0)

      const d3 = await preStep(
        { agent, messages: [userPrompt], turn: 2, step: 1 },
        async () => ({ kind: 'enter', messages: [userPrompt] }),
      )
      assert.equal(d3.messages.length, 1)

      // Updating studio_brief -> splices 1 compact delta on next step, then 0 again
      await briefTool.execute({ op: 'update', goal: 'Solarzelle EF' }, { agent })
      const d4 = await preStep(
        { agent, messages: [], turn: 2, step: 2 },
        async () => ({ kind: 'enter', messages: [] }),
      )
      assert.equal(d4.messages.length, 1)
      assert.match(d4.messages[0].content[0].text, /Brief rev 1/)
      assert.match(d4.messages[0].content[0].text, /Solarzelle EF/)

      const d5 = await preStep(
        { agent, messages: [], turn: 2, step: 3 },
        async () => ({ kind: 'enter', messages: [] }),
      )
      assert.equal(d5.messages.length, 0)

      // Resumed session reconstructed from durable `session.surface.nodes` + `eventAt` -> 0 duplicate messages!
      const resumedEvents = new Map([
        [
          1,
          {
            type: 'user/message',
            data: d4.messages[0],
          },
        ],
      ])
      const resumedAgent = {
        session: {
          id: 'sess-kv',
          header: { id: 'sess-kv', cwd: dir },
          surface: { nodes: [1] },
          eventAt: (seq) => resumedEvents.get(seq),
        },
      }
      const dResume = await preStep(
        { agent: resumedAgent, messages: [userPrompt], turn: 3, step: 1 },
        async () => ({ kind: 'enter', messages: [userPrompt] }),
      )
      assert.equal(dResume.messages.length, 1, 'Expected 0 spliced messages on unchanged resume')
    } finally {
      await h.unload()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('enforces touchedInTurn (0 steers on Q&A) and maxRepairsPerTurn = 1 -> setReviewMode("review", "agent")', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-stop-'))
    let packetReviewMode = 'auto'
    const packet = {
      id: 'p-overflow1',
      template: 'worksheet',
      title: 'Test Packet',
      rev: 2,
      reviewMode: 'auto',
      sheetOrder: ['s1'],
      sheets: {
        s1: {
          id: 's1',
          title: 'Arbeitsblatt',
          geometry: { paper: 'a4', targetPages: 1 },
          blocks: [],
        },
      },
      assets: {},
    }

    const reviewHoldCalls = []
    const galleyMock = {
      listTemplates: () => [],
      registerPreflight: () => () => {},
      runPreflight: () => [],
      getSessionPacketId: (_cwd, sid) => (sid === 'sess-edit' ? 'p-overflow1' : null),
      setSessionPacketId: () => {},
      getStore: () => ({
        list: () => [],
        load: (id) => (id === 'p-overflow1' ? packet : null),
        setReviewMode: (id, mode, actor) => {
          packetReviewMode = mode
          reviewHoldCalls.push({ id, mode, actor })
          return { ...packet, reviewMode: mode }
        },
      }),
    }

    const h = createMockCordis({ galley: galleyMock })
    try {
      apply(h.ctx)
      const onToolResult = h.events.get('tools/result')[0].listener
      const onTurnStopping = h.events.get('agent/turn-stopping')[0].listener

      const steered = []
      const agent = {
        session: { id: 'sess-edit', header: { id: 'sess-edit', cwd: dir } },
        steer: (msg) => steered.push(msg),
      }

      // Seed status receipt showing existing overflow, WITHOUT any galley_open/galley_edit_block in Turn 1
      onToolResult(
        { name: 'galley_status', arguments: {}, agent },
        {
          isError: false,
          value: {
            ok: true,
            packetId: 'p-overflow1',
            rev: 2,
            proofs: { s1: { overflowLinesOnLastPage: 3 } },
          },
        },
      )

      // Turn 1: Pure Q&A turn -> MUST NOT steer even though packet has overflow!
      await onTurnStopping({ agent, turn: 1 })
      assert.equal(steered.length, 0)
      assert.equal(reviewHoldCalls.length, 0)

      // Turn 2: Agent mutates packet via single-op galley_edit_block (returning singular `proof` + `sheetId`)
      onToolResult(
        { name: 'galley_edit_block', arguments: { op: 'patch', blockId: 'b1' }, agent },
        {
          isError: false,
          value: {
            ok: true,
            applied: true,
            packetId: 'p-overflow1',
            sheetId: 's1',
            rev: 2,
            proof: { overflowLinesOnLastPage: 3 },
          },
        },
      )

      // 1st turn-stopping in Turn 2 -> steers ONCE!
      await onTurnStopping({ agent, turn: 2 })
      assert.equal(steered.length, 1)
      assert.equal(steered[0].source.form, 'repair-steer')
      assert.match(steered[0].content[0].text, /GALLEY_PAGE_OVERFLOW/)
      assert.equal(reviewHoldCalls.length, 0)

      // 2nd turn-stopping in Turn 2 (still overflowing, even if model didn't call edit again!) -> NO 2nd steer; holds in Review!
      await onTurnStopping({ agent, turn: 2 })
      assert.equal(steered.length, 1, 'Must never steer more than once per turn')
      assert.equal(reviewHoldCalls.length, 1)
      assert.deepEqual(reviewHoldCalls[0], {
        id: 'p-overflow1',
        mode: 'review',
        actor: 'agent',
      })
      assert.equal(packetReviewMode, 'review')
    } finally {
      await h.unload()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('M2 — Real Ephemeral node:http Server Routes', () => {
  it('serves /api/regisseur/{health,state,mode,sweep,metrics} on port 0 with proper headers and error codes', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-http-'))
    const h = createMockCordis()
    apply(h.ctx)

    const server = http.createServer((req, res) => {
      const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
      const route = h.routes.get(pathname)
      if (!route) {
        res.writeHead(404).end()
        return
      }
      route.handler(req, res)
    })

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    const base = `http://127.0.0.1:${port}`

    try {
      // 1. GET /health
      const healthRes = await fetch(`${base}${API_ROUTES.HEALTH}`)
      assert.equal(healthRes.status, 200)
      assert.match(healthRes.headers.get('content-type') ?? '', /application\/json/)
      assert.equal(healthRes.headers.get('cache-control'), 'no-store')
      const health = await healthRes.json()
      assert.equal(health.ok, true)
      assert.equal(health.plugin, 'dsh-regisseur')
      assert.equal(health.version, '0.1.3')

      // 2. GET /state (missing sessionId -> 400; with sessionId -> 200)
      const badState = await fetch(`${base}${API_ROUTES.STATE}`)
      assert.equal(badState.status, 400)

      const stateRes = await fetch(
        `${base}${API_ROUTES.STATE}?cwd=${encodeURIComponent(dir)}&sessionId=sess-http`,
      )
      assert.equal(stateRes.status, 200)
      const state = await stateRes.json()
      assert.equal(state.ok, true)
      assert.equal(state.session.mode, 'build')
      assert.equal(state.session.lockedBy, 'auto')

      // 3. POST /mode -> pins Review ('human'), then unlock Auto
      const modeRes = await fetch(`${base}${API_ROUTES.MODE}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cwd: dir, sessionId: 'sess-http', mode: 'review' }),
      })
      assert.equal(modeRes.status, 200)
      const modeJson = await modeRes.json()
      assert.equal(modeJson.session.mode, 'review')
      assert.equal(modeJson.session.lockedBy, 'human')

      // 4. POST /sweep (dryRun: true)
      const sweepRes = await fetch(`${base}${API_ROUTES.SWEEP}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cwd: dir, dryRun: true }),
      })
      assert.equal(sweepRes.status, 200)
      const sweepJson = await sweepRes.json()
      assert.equal(sweepJson.ok, true)
      assert.equal(sweepJson.results.regisseur.dryRun, true)

      // 5. GET /metrics
      const metricsRes = await fetch(`${base}${API_ROUTES.METRICS}`)
      assert.equal(metricsRes.status, 200)
      const metrics = await metricsRes.json()
      assert.equal(metrics.ok, true)
      assert.equal(typeof metrics.findCalls, 'number')
      assert.equal(typeof metrics.avgFindMs, 'number')
    } finally {
      await new Promise((resolve) => server.close(resolve))
      await h.unload()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
