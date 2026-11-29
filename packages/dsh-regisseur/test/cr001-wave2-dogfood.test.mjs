import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as http from 'node:http'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import {
  MAX_COMPASS_CHARS,
  REGISSEUR_PLAN_MODE_DENIED,
  REGISSEUR_PROTECTED_DSH_PATH,
  REGISSEUR_REVIEW_MODE_DENIED,
  checkModeGuard,
  checkTailCategoryGuard,
  formatStudioCompass,
} from '../lib/core.mjs'
import { API_ROUTES, apply } from '../lib/index.js'

describe('CR-001 Wave-2 dogfood polish (dsh-regisseur@0.1.1)', () => {
  it('returns structured guard codes with lockedBy="human" vs "auto" hints and includes language-preservation cue in Turn-1 Compass', () => {
    const autoPlan = checkModeGuard('plan', 'galley_edit_block', { lockedBy: 'auto', briefRev: 1 })
    assert.match(autoPlan, /^\[REGISSEUR_PLAN_MODE_DENIED\]/)
    assert.match(autoPlan, /Call studio_brief\(\{ op: "set_mode", mode: "build" \}\)/)

    const humanPlan = checkModeGuard('plan', 'galley_edit_block', { lockedBy: 'human', briefRev: 1 })
    assert.match(humanPlan, /^\[REGISSEUR_PLAN_MODE_DENIED\]/)
    assert.match(humanPlan, /Mode is pinned by the user \(🔒 human\) — do NOT call set_mode/)

    const humanReview = checkModeGuard('review', 'galley_open', { lockedBy: 'human' })
    assert.match(humanReview, /^\[REGISSEUR_REVIEW_MODE_DENIED\]/)
    assert.match(humanReview, /Mode is pinned by the user \(🔒 human\) — do NOT call set_mode/)

    const tailHumanPlan = checkTailCategoryGuard('plan', 'plates', { lockedBy: 'human' })
    assert.match(tailHumanPlan, /^\[REGISSEUR_PLAN_MODE_DENIED\].*do NOT call set_mode/)

    const turn1Compass = formatStudioCompass({
      record: {
        sessionId: 's-lang',
        mode: 'build',
        lockedBy: 'auto',
        briefRev: 0,
        brief: {
          goal: '',
          audience: '',
          constraints: [],
          decisions: [],
          pinnedRefs: [],
          openQuestions: [],
        },
        createdAt: '2026-11-28T00:00:00Z',
        updatedAt: '2026-11-28T00:00:00Z',
      },
      cwd: '/courses/physik-ef',
      fundusSources: 4,
      platesCount: 1,
      tailToolCount: 10,
      isInitialRitual: true,
    })
    assert.ok(turn1Compass.length <= MAX_COMPASS_CHARS)
    assert.match(turn1Compass, /LANGUAGE LOCK/)
    assert.match(turn1Compass, /0 English status drift/)
    assert.match(turn1Compass, /0 CJK/)
    assert.match(turn1Compass, /du\/Sie/)

    assert.equal(REGISSEUR_PROTECTED_DSH_PATH, 'REGISSEUR_PROTECTED_DSH_PATH')
    assert.equal(REGISSEUR_PLAN_MODE_DENIED, 'REGISSEUR_PLAN_MODE_DENIED')
    assert.equal(REGISSEUR_REVIEW_MODE_DENIED, 'REGISSEUR_REVIEW_MODE_DENIED')
  })

  it('tracks liveActivity across web-missions, fundus, plates, and galley on /api/regisseur/state and clears on turn completion', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-live-'))
    const effects = []
    const registeredTools = new Map()
    const routes = new Map()
    const events = new Map()
    const services = {
      tools: {
        register(def) {
          registeredTools.set(def.name, def)
          return () => registeredTools.delete(def.name)
        },
        guard: () => () => {},
      },
      webServer: {
        register(r) {
          routes.set(r.path, r)
          return () => routes.delete(r.path)
        },
      },
      plates: {
        listTailTools: () => [
          {
            name: 'plates_timeline',
            owner: 'dsh-plates',
            category: 'plates',
            description: 'Timeline',
            searchTerms: ['timeline'],
            parametersSchema: {
              type: 'object',
              additionalProperties: false,
              required: ['title'],
              properties: { title: { type: 'string', description: 't' } },
            },
            execute: async (args) => ({ ok: true, plateId: 'plt-18480001', title: args.title }),
          },
        ],
        executeTailTool: async (_name, args) => ({
          ok: true,
          plateId: 'plt-18480001',
          title: args.title,
        }),
        getStore: () => ({ cwd: dir, list: () => [], runHousekeeping: () => ({ removedPlates: [], removedOrphanFiles: 0, prunedMountLinks: 0 }) }),
        checkPlatesLayout: () => [],
      },
    }

    const ctx = {
      logger: { debug() {}, info() {}, warn() {}, error() {} },
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') effects.push(d)
      },
      provide(name, val) {
        services[name] = val
        return () => delete services[name]
      },
      get: (n) => services[n],
      inject(names, cb) {
        if (names.every((n) => services[n])) cb(ctx)
      },
      on(ev, fn) {
        events.set(ev, fn)
        return () => events.delete(ev)
      },
    }

    apply(ctx)
    const regisseurSvc = services.regisseur
    assert.equal(typeof regisseurSvc.getLiveActivity, 'function')

    const srv = http.createServer((req, res) => {
      const p = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
      const route = routes.get(p)
      if (!route) return res.writeHead(404).end()
      route.handler(req, res)
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', r))
    const base = `http://127.0.0.1:${srv.address().port}`

    try {
      const agent = {
        session: { id: 'sess-stage', header: { id: 'sess-stage', cwd: dir } },
        steer() {},
      }
      const onExec = events.get('tools/execute')
      const onResult = events.get('tools/result')
      const onStop = events.get('agent/turn-stopping')
      const callTool = registeredTools.get('studio_call_tool')

      // Initially null
      const s0 = await (await fetch(`${base}${API_ROUTES.STATE}?sessionId=sess-stage`)).json()
      assert.equal(s0.liveActivity, null)

      // Step 1: Web Mission (exact tab kind 'web-missions'!) — MUST delegate around-dispatch waterfall `next()`!
      const expectedExecOut = { content: [{ type: 'text', text: 'ok' }], isError: false }
      const execOut1 = await onExec(
        { name: 'mission_start', arguments: { note: 'Paulskirche 1848' }, agent },
        async () => expectedExecOut,
      )
      assert.strictEqual(execOut1, expectedExecOut, 'tools/execute wrapper MUST return next() result untouched')
      assert.equal(execOut1.isError, false)
      // Non-organ tool (e.g. working_directory) MUST ALSO delegate `next()` untouched!
      const wdOut = await onExec(
        { name: 'working_directory', arguments: {}, agent },
        async () => expectedExecOut,
      )
      assert.strictEqual(wdOut, expectedExecOut)
      onResult(
        { name: 'mission_start', arguments: { note: 'Paulskirche 1848' }, agent },
        { isError: false, value: { ok: true, mission_id: 'm-1848abcd' } },
      )
      const s1 = await (await fetch(`${base}${API_ROUTES.STATE}?sessionId=sess-stage`)).json()
      assert.equal(s1.liveActivity.organ, 'web-missions')
      assert.equal(s1.liveActivity.tool, 'mission_start')
      assert.equal(s1.liveActivity.label, 'Paulskirche 1848')
      assert.equal(s1.liveActivity.targetId, 'm-1848abcd')
      assert.equal(s1.liveActivity.stepCount, 1)

      // Step 2: Fundus search
      onExec({ name: 'fundus_search', arguments: { query: 'Grundrechte' }, agent })
      onResult(
        { name: 'fundus_search', arguments: { query: 'Grundrechte' }, agent },
        { isError: false, value: { ok: true, hits: [] } },
      )
      assert.equal(regisseurSvc.getLiveActivity('sess-stage').organ, 'fundus')
      assert.equal(regisseurSvc.getLiveActivity('sess-stage').stepCount, 2)

      // Step 3: Plates via studio_call_tool
      onExec({
        name: 'studio_call_tool',
        arguments: { name: 'plates_timeline', args: { title: 'Verfassungsdebatte' } },
        agent,
      })
      await callTool.execute(
        { name: 'plates_timeline', args: { title: 'Verfassungsdebatte' } },
        { agent },
      )
      const s3 = regisseurSvc.getLiveActivity('sess-stage')
      assert.equal(s3.organ, 'plates')
      assert.equal(s3.targetId, 'plt-18480001')
      assert.equal(s3.label, 'Verfassungsdebatte')
      assert.equal(s3.stepCount, 3)

      // Step 4: Galley open
      onExec({ name: 'galley_open', arguments: { title: 'AB 1848' }, agent })
      onResult(
        { name: 'galley_open', arguments: { title: 'AB 1848' }, agent },
        { isError: false, value: { ok: true, packetId: 'p-ab184800', rev: 1, title: 'AB 1848' } },
      )
      const s4 = regisseurSvc.getLiveActivity('sess-stage')
      assert.equal(s4.organ, 'galley')
      assert.equal(s4.targetId, 'p-ab184800')
      assert.equal(s4.stepCount, 4)

      // Turn completion clears liveActivity back to null
      await onStop({ agent, turn: 1 })
      const sEnd = await (await fetch(`${base}${API_ROUTES.STATE}?sessionId=sess-stage`)).json()
      assert.equal(sEnd.liveActivity, null)
    } finally {
      await new Promise((r) => srv.close(r))
      for (const d of effects.reverse()) await d()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
