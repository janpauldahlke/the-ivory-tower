import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  EchoVault,
  checkZeroPiiAndSecrets,
  computeNormalizedBm25,
  extractAnchors,
  foldReceipts,
  isNegativeErrorScar,
  renderTransientTip,
} from '../lib/core.mjs'
import { apply as applyHost, createEchoService } from '../lib/index.js'

function makeTempVaultDir() {
  return mkdtempSync(join(tmpdir(), 'dsh-echo-real-'))
}

test('extractAnchors preserves German umlauts, splits compounds, drops Studio-chrome stopwords', () => {
  const anchors = extractAnchors(
    'Bitte erstelle ein Arbeitsblatt für die Klasse 7a zum Hell-Dunkel-Kontrast mit Wärmepumpe und src-ab12cd34.',
  )
  assert.ok(anchors.includes('hell-dunkel-kontrast'))
  assert.ok(anchors.includes('kontrast'))
  assert.ok(anchors.includes('wärmepumpe'))
  assert.ok(anchors.includes('src-ab12cd34'))
  // Studio-chrome stopwords must NOT pollute anchors
  assert.ok(!anchors.includes('arbeitsblatt'))
  assert.ok(!anchors.includes('bitte'))
  assert.ok(!anchors.includes('erstelle'))
})

test('Zero-PII and Rule #1 negative-scar guards reject sensitive or error content before disk write', () => {
  const dir = makeTempVaultDir()
  const vault = new EchoVault({ vaultDir: dir, mode: 'course-only' })
  try {
    assert.equal(checkZeroPiiAndSecrets('Kontakt: max.muster@schule.de').ok, false)
    assert.equal(checkZeroPiiAndSecrets('Nutze sk-proj-1234567890abcdef1234').ok, false)
    assert.equal(checkZeroPiiAndSecrets('Tel +49 170 9876543').ok, false)
    assert.equal(checkZeroPiiAndSecrets('Schüler Max Mustermann: Note 2').ok, false)

    const r1 = vault.remember({ rule: 'Mail an lehrer@schule.de schicken', course: 'kunst-7a', sessionId: 's1' })
    const r2 = vault.remember({ rule: 'TypeError: Cannot read properties of undefined', course: 'kunst-7a', sessionId: 's1' })
    assert.equal(r1.ok, false)
    assert.equal(r1.code, 'REJECTED_PII')
    assert.equal(r2.ok, false)
    assert.equal(r2.code, 'REJECTED_NEGATIVE_SCAR')
    assert.equal(vault.list().length, 0)
    assert.equal(existsSync(join(dir, 'traces.jsonl')), false)
  } finally {
    vault.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Real node:sqlite FTS5 vault: 4/4 standing course preferences wake up, 0% bleed to rpg, full SQLite delete+rebuild parity', () => {
  const dir = makeTempVaultDir()
  const v1 = new EchoVault({ vaultDir: dir, mode: 'course-only' })
  try {
    // Session 1 calibration (kunst-7a)
    const prefs = [
      'Klasse 7a hat immer 45-Minuten-Stunden und arbeitet nur mit Buntstiften.',
      'Einleitungstext maximal 3 Sätze lang halten.',
      'Musterlösung immer als kompakte Tabelle formatieren.',
      'Immer genau einen Merksatz-Hinweis (hint callout) pro Arbeitsblatt einbauen.',
    ]
    for (const rule of prefs) {
      const res = v1.remember({ rule, course: 'kunst-7a', sessionId: 'sess-cal-1' })
      assert.equal(res.ok, true)
      assert.equal(res.code, 'RECORDED')
    }

    // Duplicate remember strengthens instead of duplicating
    const dup = v1.remember({ rule: prefs[0], course: 'kunst-7a', sessionId: 'sess-cal-1' })
    assert.equal(dup.ok, true)
    assert.equal(dup.code, 'DUPLICATE_STRENGTHENED')
    assert.equal(dup.strength, 2)
    assert.equal(v1.list({ course: 'kunst-7a' }).length, 4)

    // Session 2: cold blank session in kunst-7a with ZERO hints in prompt
    const s2 = v1.evaluateTurn({
      sessionId: 'sess-cold-2',
      course: 'kunst-7a',
      queryText: 'Mach mir für Donnerstag bitte das nächste Arbeitsblatt zum Hell-Dunkel-Kontrast mit Lösungen.',
      turn: 1,
    })
    assert.equal(s2.hotTraces.length, 4)
    assert.equal(s2.tipChanged, true)
    assert.ok(s2.estimatedTokens <= 400)
    assert.match(s2.tipText, /45-Minuten-Stunden/)
    assert.match(s2.tipText, /kompakte Tabelle/)

    // Steady-state Turn 2 in same session: tipChanged MUST be false (0 KV-cache invalidation!)
    const s2t2 = v1.evaluateTurn({
      sessionId: 'sess-cold-2',
      course: 'kunst-7a',
      queryText: 'Änder kurz das Datum oben rechts.',
      turn: 2,
    })
    assert.equal(s2t2.tipChanged, false)
    assert.equal(s2t2.hotTraces.length, 4)

    // Session 3: Negative control in rpg — MUST have 0% cross-course bleed!
    const s3 = v1.evaluateTurn({
      sessionId: 'sess-rpg-3',
      course: 'rpg',
      queryText: 'Mach mir ein kurzes 1-seitiges Handout zum alten Leuchtturm.',
      turn: 1,
    })
    assert.equal(s3.hotTraces.length, 0)
    assert.equal(s3.tipText, '')

    // Delete echo.sqlite completely and prove 100% deterministic rebuild from JSONL
    const beforeSeats = v1.getSessionHotSeats('sess-cold-2')
    v1.close()
    unlinkSync(join(dir, 'echo.sqlite'))
    assert.equal(existsSync(join(dir, 'echo.sqlite')), false)

    const v2 = new EchoVault({ vaultDir: dir, mode: 'course-only' })
    try {
      assert.equal(existsSync(join(dir, 'echo.sqlite')), true)
      assert.equal(v2.list({ course: 'kunst-7a' }).length, 4)
      assert.deepEqual(v2.getSessionHotSeats('sess-cold-2'), beforeSeats)

      // FORGET tombstone immediately removes trace from list & HOT
      const targetId = v2.list({ course: 'kunst-7a' })[0].id
      const fg = v2.forget(targetId, { sessionId: 'sess-cold-2', course: 'kunst-7a', turn: 3 })
      assert.equal(fg.ok, true)
      assert.equal(v2.list({ course: 'kunst-7a' }).length, 3)
      assert.ok(!v2.getSessionHotSeats('sess-cold-2').some((s) => s.traceId === targetId))
    } finally {
      v2.close()
    }
  } finally {
    v1.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Pin 4 sticky hysteresis (3-turn miss survival -> EVICT) and Pin 2 cross-course settled_canon fence', () => {
  const dir = makeTempVaultDir()
  const vault = new EchoVault({ vaultDir: dir, mode: 'full' })
  try {
    // Topical approved_principle in physik (needs >= 2 anchors to wake up)
    vault.remember({
      rule: 'Bei Wärmepumpe immer Leistungszahl und Kältekreislauf sauber gegenüberstellen.',
      course: 'physik',
      sessionId: 's1',
      act: 'approved_principle',
    })
    // settled_canon in physik MUST NEVER bridge to another course even in mode='full'
    vault.remember({
      rule: 'Wärmepumpe Kältekreislauf Leistungszahl Verdampfer Drosselventil',
      course: 'physik',
      sessionId: 's1',
      act: 'settled_canon',
      packetId: 'pkt-heat-1',
    })

    // Turn 1 in physik: topical hit wakes up both traces
    const t1 = vault.evaluateTurn({
      sessionId: 'sess-sticky',
      course: 'physik',
      queryText: 'Erkläre Wärmepumpe, Kältekreislauf und Leistungszahl für Klasse 10.',
      turn: 1,
    })
    assert.equal(t1.hotTraces.length, 2)

    // Turns 2 & 3: off-topic quick edits -> sticky survival (missStreak 1, then 2)
    const t2 = vault.evaluateTurn({
      sessionId: 'sess-sticky',
      course: 'physik',
      queryText: 'Änder kurz die Überschrift auf Dezember.',
      turn: 2,
    })
    assert.equal(t2.hotTraces.length, 2)
    const t3 = vault.evaluateTurn({
      sessionId: 'sess-sticky',
      course: 'physik',
      queryText: 'Mach die Schrift etwas größer.',
      turn: 3,
    })
    assert.equal(t3.hotTraces.length, 2)

    // Turn 4: 3rd consecutive miss -> EVICT
    const t4 = vault.evaluateTurn({
      sessionId: 'sess-sticky',
      course: 'physik',
      queryText: 'Speichern und fertig.',
      turn: 4,
    })
    assert.equal(t4.hotTraces.length, 0)
    assert.ok(t4.receipts.some((r) => r.transition === 'EVICT'))

    // Cross-course bridge in mode='full' from chemie with 3 shared anchors:
    // approved_principle CAN bridge, settled_canon MUST NOT bridge!
    const bridge = vault.evaluateTurn({
      sessionId: 'sess-chemie',
      course: 'chemie',
      queryText: 'Vergleich Wärmepumpe, Kältekreislauf und Leistungszahl im Labor.',
      turn: 1,
    })
    assert.equal(bridge.hotTraces.length, 1)
    assert.equal(bridge.hotTraces[0].act, 'approved_principle')
  } finally {
    vault.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Cordis host face: regisseur tail tools, KV-safe agent/pre-step, passive observers & stethoscope isolation', async () => {
  const dir = makeTempVaultDir()
  const listeners = new Map()
  const disposers = []
  let registeredTail = null

  const ctx = {
    provide: () => () => {},
    inject: (deps, cb) => {
      if (deps.includes('regisseur')) {
        cb({
          regisseur: {
            registerTailProvider(id, provider) {
              registeredTail = { id, tools: provider.getStudioTailTools() }
              return () => {}
            },
          },
          effect: (fn) => {
            const d = fn()
            if (typeof d === 'function') disposers.push(d)
          },
        })
      }
    },
    effect: (fn) => {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
    },
    on: (ev, fn) => {
      const arr = listeners.get(ev) ?? []
      arr.push(fn)
      listeners.set(ev, arr)
      return () => {}
    },
  }

  applyHost(ctx, { vaultDir: dir, mode: 'course-only' })

  try {
    assert.ok(registeredTail)
    assert.equal(registeredTail.id, 'echo')
    assert.deepEqual(
      registeredTail.tools.map((t) => t.name),
      ['echo_remember', 'echo_list', 'echo_forget'],
    )

    const rememberTool = registeredTail.tools.find((t) => t.name === 'echo_remember')
    const listTool = registeredTail.tools.find((t) => t.name === 'echo_list')

    // Remember via tail tool
    const remRes = await rememberTool.execute(
      { rule: 'Immer eine kompakte Vergleichstabelle auf Seite 1.' },
      { cwd: '/tmp/IvoryTower/Courses/politik-10', sessionId: 's-host-1' },
    )
    assert.equal(remRes.ok, true)

    // Pre-step Turn 1: injects 1 compact [dsh-echo] message
    const preStep = listeners.get('agent/pre-step')[0]
    const d1 = await preStep(
      {
        agent: { sessionId: 's-host-2', session: { header: { cwd: '/tmp/IvoryTower/Courses/politik-10' } } },
        messages: [{ role: 'user', content: 'Erstelle mir ein Arbeitsblatt zu Art. 1 GG.' }],
        turn: 1,
      },
      async () => ({ kind: 'enter', messages: [] }),
    )
    assert.equal(d1.messages.length, 1)
    assert.equal(d1.messages[0].source.kind, 'dsh-echo')

    // Pre-step Step 2..5 (same turn, even with synthetic dsh-galley delta): splices 0 messages & never ticks missStreak!
    for (let step = 2; step <= 5; step++) {
      const dNext = await preStep(
        {
          agent: { sessionId: 's-host-2', session: { header: { cwd: '/tmp/IvoryTower/Courses/politik-10' } } },
          messages: [
            { role: 'user', content: 'Erstelle mir ein Arbeitsblatt zu Art. 1 GG.' },
            { role: 'user', content: '[dsh-galley · rev 3]', source: { kind: 'dsh-galley' } },
          ],
          turn: 1,
          step,
        },
        async () => ({ kind: 'enter', messages: [] }),
      )
      assert.equal(dNext.messages.length, 0)
    }

    // Passive observer: proposal-rejected (kebab-case DSH event) MUST go to stethoscope.jsonl, NEVER traces.jsonl
    const galleyAction = listeners.get('ivory:galley-action')[0]
    galleyAction({
      action: 'proposal-rejected',
      cwd: '/tmp/IvoryTower/Courses/politik-10',
      packetId: 'pkt-1',
      reason: 'Too verbose',
    })
    assert.equal(existsSync(join(dir, 'stethoscope.jsonl')), true)
    assert.match(readFileSync(join(dir, 'stethoscope.jsonl'), 'utf8'), /proposal_reject/)

    // Passive observer: galley_export (real DSH `{ value: { ok, packetId, title } }` shape) captures max 1 settled_canon per packetId
    const toolsResult = listeners.get('tools/result')[0]
    const exportExec = {
      name: 'galley_export',
      arguments: { format: 'pdf', packetId: 'pkt-art1' },
      agent: { sessionId: 's-host-2', session: { header: { cwd: '/tmp/IvoryTower/Courses/politik-10' } } },
    }
    toolsResult(exportExec, { value: { ok: true, packetId: 'pkt-art1', title: 'Art. 1 GG' }, isError: false })
    toolsResult(exportExec, { value: { ok: true, packetId: 'pkt-art1', title: 'Art. 1 GG' }, isError: false })

    const listed = await listTool.execute({}, { cwd: '/tmp/IvoryTower/Courses/politik-10' })
    assert.equal(listed.count, 2) // 1 explicit_preference + 1 deduplicated settled_canon
    const canon = listed.traces.find((t) => t.act === 'settled_canon')
    assert.equal(canon.strength, 2)
  } finally {
    for (const d of disposers) d()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('computeNormalizedBm25 stays bounded in [0, 1] and renderTransientTip enforces token ceiling', () => {
  const stats = {
    totalDocs: 10,
    avgDocLen: 5,
    docFreq: new Map([
      ['wärmepumpe', 2],
      ['leistungszahl', 1],
    ]),
  }
  const r = computeNormalizedBm25(['wärmepumpe', 'leistungszahl'], ['wärmepumpe', 'leistungszahl'], stats)
  assert.ok(r > 0 && r <= 1)

  const hugeTraces = Array.from({ length: 10 }, (_, i) => ({
    id: `echo-00000000000${i}`,
    createdAt: '2026-12-06T00:00:00Z',
    createdAtMs: 1,
    act: 'explicit_preference',
    actor: 'human',
    locus: { course: 'test', sessionId: 's1' },
    anchors: ['test'],
    verbatim: 'A'.repeat(300),
    initialStrength: 1,
    strength: 1,
    forgotten: false,
  }))
  const rendered = renderTransientTip(hugeTraces, 200)
  assert.ok(rendered.estimatedTokens <= 200)
})

test('HTTP routes (/api/echo/{health,mode,forget}) use host-kit and expose observerErrors + enabled', async () => {
  const dir = makeTempVaultDir()
  const routes = new Map()
  const listeners = new Map()
  const disposers = []
  const warnings = []

  const ctx = {
    logger: () => ({
      debug() {},
      info() {},
      warn(msg) {
        warnings.push(String(msg))
      },
      error() {},
    }),
    provide: () => () => {},
    inject: (deps, cb) => {
      if (deps.includes('webServer')) {
        cb({
          webServer: {
            register(route) {
              routes.set(route.path, route.handler)
              return () => {}
            },
          },
          effect: (fn) => {
            const d = fn()
            if (typeof d === 'function') disposers.push(d)
          },
        })
      }
    },
    effect: (fn) => {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
    },
    on: (ev, fn) => {
      const arr = listeners.get(ev) ?? []
      arr.push(fn)
      listeners.set(ev, arr)
      return () => {}
    },
  }

  applyHost(ctx, { vaultDir: dir, mode: 'course-only' })

  const callRoute = async (path, { method = 'GET', body } = {}) => {
    const handler = routes.get(path)
    assert.ok(handler, `missing route ${path}`)
    let statusCode = 0
    let headers = {}
    let rawBody = ''
    const req = {
      method,
      url: path,
      async *[Symbol.asyncIterator]() {
        if (body !== undefined) {
          yield Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8')
        }
      },
    }
    const res = {
      writeHead(code, h = {}) {
        statusCode = code
        headers = h
      },
      end(chunk = '') {
        rawBody = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      },
    }
    await handler(req, res)
    return { statusCode, headers, json: rawBody ? JSON.parse(rawBody) : null }
  }

  try {
    // 1. Initial health check: enabled=true, observerErrors=0, lastObserverError=null
    const h1 = await callRoute('/api/echo/health')
    assert.equal(h1.statusCode, 200)
    assert.equal(h1.json.ok, true)
    assert.equal(h1.json.mode, 'course-only')
    assert.equal(h1.json.enabled, true)
    assert.equal(h1.json.observerErrors, 0)
    assert.equal(h1.json.lastObserverError, null)

    // 2. Toggle mode -> off via POST /api/echo/mode
    const mOff = await callRoute('/api/echo/mode', { method: 'POST', body: { mode: 'off' } })
    assert.equal(mOff.statusCode, 200)
    assert.equal(mOff.json.mode, 'off')
    assert.equal(mOff.json.enabled, false)

    const h2 = await callRoute('/api/echo/health')
    assert.equal(h2.json.enabled, false)

    // 3. Malformed JSON returns 400 INVALID_JSON via host-kit readJsonBody
    const bad = await callRoute('/api/echo/mode', { method: 'POST', body: '{not-json' })
    assert.equal(bad.statusCode, 400)
    assert.equal(bad.json.code, 'INVALID_JSON')

    // 4. Re-enable and trigger a passive observer error -> tracked on /api/echo/health (fail-open, never fail-silent)
    await callRoute('/api/echo/mode', { method: 'POST', body: { mode: 'course-only' } })
    const preStep = listeners.get('agent/pre-step')[0]
    const throwingAgent = {
      get sessionId() {
        throw new Error('simulated agent proxy failure')
      },
    }
    const decision = await preStep(
      { agent: throwingAgent, messages: [], turn: 1 },
      async () => ({ kind: 'enter', messages: [] }),
    )
    assert.equal(decision.kind, 'enter')
    assert.equal(decision.messages.length, 0)

    const h3 = await callRoute('/api/echo/health')
    assert.equal(h3.json.observerErrors, 1)
    assert.equal(h3.json.lastObserverError?.site, 'agent/pre-step')
    assert.match(h3.json.lastObserverError?.message ?? '', /simulated agent proxy failure/)
    assert.ok(warnings.some((w) => w.includes('agent/pre-step')))
  } finally {
    for (const d of disposers) d()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Review regressions: re-remember after FORGET rebuild parity, global standing prefs, PII/anti-scar edge cases, and no-op setMode', () => {
  // 1. PII & Anti-Scar edge cases
  assert.equal(checkZeroPiiAndSecrets('Schüler erhalten 2 Punkte pro Teilaufgabe.').ok, true)
  assert.equal(checkZeroPiiAndSecrets('Max Mustermann: Note 2').ok, false)
  assert.equal(checkZeroPiiAndSecrets('Lisa Weber hat 14 Punkte').ok, false)
  assert.equal(checkZeroPiiAndSecrets('Kontakt: müller@schule.de').ok, false)
  assert.equal(checkZeroPiiAndSecrets('Telefon 0170 9876543').ok, false)
  assert.equal(checkZeroPiiAndSecrets('Auth bearer abcdefghijklmnop1234').ok, false)
  assert.equal(isNegativeErrorScar('ERR_INVALID_ARG_TYPE: expected string'), true)
  assert.equal(isNegativeErrorScar('    at handleRequest (server.ts:42:9)'), true)

  const dir = makeTempVaultDir()
  const v1 = new EchoVault({ vaultDir: dir, mode: 'full' })
  try {
    // 2. Re-remembering a forgotten trace survives delete + foldReceipts() rebuild
    const rec = v1.remember({
      rule: 'Immer eine kompakte Quellenbox rechts oben.',
      course: 'geschichte-9',
      sessionId: 's1',
    })
    assert.equal(rec.ok, true)
    const id = rec.trace.id
    assert.equal(v1.forget(id, { sessionId: 's1', course: 'geschichte-9', turn: 1 }).ok, true)
    assert.equal(v1.list({ course: 'geschichte-9' }).length, 0)

    const reRec = v1.remember({
      rule: 'Immer eine kompakte Quellenbox rechts oben.',
      course: 'geschichte-9',
      sessionId: 's2',
    })
    assert.equal(reRec.ok, true)
    assert.equal(reRec.code, 'RECORDED')
    assert.equal(v1.list({ course: 'geschichte-9' }).length, 1)

    // 3. Global standing preference wakes up on Turn 1 in mode='full' and survives off-topic turns
    const gRec = v1.remember({
      rule: 'Alle Arbeitsblätter nutzen konsistente Du-Ansprache.',
      course: 'geschichte-9',
      sessionId: 's2',
      scope: 'global',
    })
    assert.equal(gRec.ok, true)
    const t1 = v1.evaluateTurn({
      sessionId: 'sess-global',
      course: 'biologie-8',
      queryText: 'Erstelle eine kurze Einleitung zur Fotosynthese.',
      turn: 1,
    })
    assert.equal(t1.hotTraces.length, 1)
    assert.match(t1.tipText, /Du-Ansprache/)

    // No-op setMode('full') MUST NOT clear lastTipBySession
    v1.setMode('full')
    const t2 = v1.evaluateTurn({
      sessionId: 'sess-global',
      course: 'biologie-8',
      queryText: 'Mach das Datum oben kleiner.',
      turn: 2,
    })
    assert.equal(t2.tipChanged, false)
    assert.equal(t2.hotTraces.length, 1)

    // Rebuild from JSONL after deleting echo.sqlite: re-remembered trace stays active!
    v1.close()
    unlinkSync(join(dir, 'echo.sqlite'))
    const v2 = new EchoVault({ vaultDir: dir, mode: 'full' })
    try {
      const rebuilt = v2.list({ course: 'geschichte-9' })
      assert.equal(rebuilt.length, 2) // 1 re-remembered course trace + 1 global preference
      const restored = rebuilt.find((t) => t.id === id)
      assert.ok(restored)
      assert.equal(restored.forgotten, false)
    } finally {
      v2.close()
    }
  } finally {
    v1.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Audit regression: id/timestamp on injected tips, packetId traversal guard, turn-less pre-step, mode persistence & resume dedupe', async () => {
  const dir = makeTempVaultDir()
  const listeners = new Map()
  const disposers = []
  let providedEcho = null

  const ctx = {
    provide: (key, svc) => {
      if (key === 'echo') providedEcho = svc
      return () => {}
    },
    inject: () => {},
    effect: (fn) => {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
    },
    on: (ev, fn) => {
      const arr = listeners.get(ev) ?? []
      arr.push(fn)
      listeners.set(ev, arr)
      return () => {}
    },
    logger: () => ({ debug() {}, info() {}, warn() {}, error() {} }),
  }

  try {
    applyHost(ctx, { vaultDir: dir, mode: 'course-only' })
    assert.ok(providedEcho)

    providedEcho.remember({
      rule: 'Immer eine kurze Checkliste am Ende des Arbeitsblatts einbauen.',
      course: 'biologie-9',
      sessionId: 's-init',
    })

    const preStep = listeners.get('agent/pre-step')[0]
    // Turn 1 WITHOUT explicit turn number: must inject tip with UUID id + numeric timestamp
    const res1 = await preStep(
      {
        agent: { sessionId: 'sess-noturn', session: { header: { cwd: '/courses/biologie-9' } } },
        messages: [{ id: 'u1', role: 'user', content: 'Erstelle ein Arbeitsblatt zur Zellteilung.' }],
      },
      async () => ({ kind: 'enter', messages: [{ id: 'u1', role: 'user', content: 'Erstelle ein Arbeitsblatt zur Zellteilung.' }] }),
    )
    assert.equal(res1.messages.length, 2)
    const tipMsg = res1.messages[1]
    assert.equal(typeof tipMsg.id, 'string')
    assert.ok(tipMsg.id.length >= 16, 'injected tip must carry a UUID id')
    assert.equal(typeof tipMsg.timestamp, 'number')
    assert.ok(tipMsg.timestamp > 0, 'injected tip must carry a numeric timestamp')
    assert.equal(Object.isFrozen(tipMsg), true)

    // Turn 2 WITHOUT explicit turn number + new topical preference added -> MUST NOT stall on turn=1
    providedEcho.remember({
      rule: 'Bei Genetik und Mitose immer ein beschriftetes Phasenschema verlangen.',
      course: 'biologie-9',
      sessionId: 's-init',
      act: 'approved_principle',
    })
    const res2 = await preStep(
      {
        agent: { sessionId: 'sess-noturn', session: { header: { cwd: '/courses/biologie-9' } } },
        messages: [
          { id: 'u1', role: 'user', content: 'Erstelle ein Arbeitsblatt zur Zellteilung.' },
          { id: 'u2', role: 'user', content: 'Vertiefe jetzt Genetik und Mitose mit Phasenschema.' },
        ],
      },
      async () => ({ kind: 'enter', messages: [] }),
    )
    assert.equal(res2.messages.length, 1, 'turn-less pre-step must still evaluate new user prompts')
    assert.match(res2.messages[0].content[0].text, /Phasenschema/)

    // Path traversal in packetId on ivory:galley-action must be silently ignored (no file escape)
    const galleyAction = listeners.get('ivory:galley-action')[0]
    galleyAction({
      kind: 'annotation-approved',
      cwd: dir,
      packetId: '../../etc',
      annotationId: 'a1',
    })
    assert.equal(providedEcho.list({ course: 'biologie-9' }).length, 2)

    // Mode persistence across restart + resume dedupe (tipChanged === false on unchanged HOT desk)
    providedEcho.setMode('full')
    for (const d of disposers.reverse()) d()

    const vRestarted = new EchoVault({ vaultDir: dir, mode: 'course-only' })
    try {
      assert.equal(vRestarted.getMode(), 'full', 'persisted mode.json must survive restart')
      const resumed = vRestarted.evaluateTurn({
        sessionId: 'sess-noturn',
        course: 'biologie-9',
        queryText: 'Vertiefe Genetik und Mitose mit Phasenschema weiter.',
        turn: 3,
      })
      assert.equal(resumed.tipChanged, false, 'resumed session with unchanged HOT desk must not re-inject duplicate tip')
    } finally {
      vRestarted.close()
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
