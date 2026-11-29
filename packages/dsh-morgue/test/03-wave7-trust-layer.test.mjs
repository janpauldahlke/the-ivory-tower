/**
 * Wave-7 — sessCwd precedence, torn-tail recovery, CSV ID cap, honest journal, cleanReviewGate.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  __resetRecoveredTornCountForTests,
  appendAction,
  buildAuditCertificate,
  foldEnvelopes,
  getRecoveredTornCount,
  initialMorgueState,
  probeHealth,
  projectPacketCompliance,
  readLedgerFromDisk,
  recoverTornTail,
  sanitizeScalarPayload,
  verifyLedgerChain,
} from '../lib/core.mjs'
import { apply, MORGUE_AUDIT_SCHEMA } from '../lib/index.js'

describe('dsh-morgue Wave-7 trust layer', () => {
  it('P2-6: CSV block ID lists tolerate >80 IDs without truncation at 240', () => {
    const ids = Array.from({ length: 90 }, (_, i) => `b${i + 1}`)
    const csv = ids.join(',')
    assert.ok(csv.length > 240)
    const sanitized = sanitizeScalarPayload({ humanBlockIds: csv, agentBlockIds: csv })
    assert.equal(sanitized.humanBlockIds, csv)
    assert.equal(sanitized.agentBlockIds, csv)
    assert.equal(String(sanitized.humanBlockIds).includes('…'), false)
  })

  it('P2-4: torn final JSONL line auto-recovers; middle-line tamper still fails', () => {
    __resetRecoveredTornCountForTests()
    const root = mkdtempSync(join(tmpdir(), 'morgue-torn-'))
    const courseDir = join(root, 'geschichte-9b')
    mkdirSync(courseDir, { recursive: true })

    try {
      appendAction(courseDir, {
        ts: '2026-11-29T21:00:00.000Z',
        type: 'PACKET_OPENED',
        actor: 'agent',
        ref: { packetId: 'p-1', rev: 1 },
        payload: { title: 'Torn Test', humanBlockIds: 'b1', agentBlockIds: '' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T21:00:01.000Z',
        type: 'BLOCK_COMMITTED',
        actor: 'human',
        ref: { packetId: 'p-1', rev: 2, blockId: 'b2' },
        payload: { op: 'insert' },
      })

      const ledgerPath = join(courseDir, '.dsh', 'morgue', 'ledger.jsonl')
      appendFileSync(ledgerPath, '{"action":{"seq":3,"ts":"x","type":"BLOCK_COMMITTED"\n', 'utf8')

      const before = getRecoveredTornCount()
      // Default read leaves torn state visible; append/recoverTorn heals it
      const rawBroken = readLedgerFromDisk(courseDir)
      assert.equal(rawBroken.ok, false)
      const loaded = readLedgerFromDisk(courseDir, { recoverTorn: true })
      assert.equal(loaded.ok, true)
      assert.equal(loaded.envelopes.length, 2)
      assert.equal(getRecoveredTornCount(), before + 1)
      assert.equal(probeHealth().recoveredTornCount, before + 1)

      const bak = join(courseDir, '.dsh', 'morgue', 'ledger.torn.bak')
      assert.equal(readFileSync(bak, 'utf8').includes('BLOCK_COMMITTED'), true)

      const chain = verifyLedgerChain(loaded.envelopes)
      assert.equal(chain.ok, true)

      const env = appendAction(courseDir, {
        ts: '2026-11-29T21:00:02.000Z',
        type: 'COLOPHON_UPDATED',
        actor: 'human',
        ref: { packetId: 'p-1', rev: 3 },
        payload: { colophon: 'eu-ai-reviewed' },
      })
      assert.equal(env.action.seq, 3)

      const good = readFileSync(ledgerPath, 'utf8').trim().split('\n')
      assert.ok(good.length >= 3)
      good[1] = '{"action":{"seq":999},"prevSha256":"x","entrySha256":"y"}'
      writeFileSync(ledgerPath, good.join('\n') + '\n', 'utf8')
      const middle = readLedgerFromDisk(courseDir, { recoverTorn: true })
      assert.equal(middle.ok, false)
      assert.equal(recoverTornTail(courseDir), null)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('P1-3: cleanReviewGate false for eu-ai-draft; honest authorship + adaptedQuotes', () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-gate-'))
    const courseDir = join(root, 'musik')
    mkdirSync(courseDir, { recursive: true })
    try {
      appendAction(courseDir, {
        type: 'PACKET_OPENED',
        actor: 'agent',
        ref: { packetId: 'p-draft', rev: 1 },
        payload: { title: 'Draft', colophon: 'eu-ai-draft', agentBlockIds: 'b1,b2', humanBlockIds: '' },
      })
      appendAction(courseDir, {
        type: 'PROPOSAL_STAGED',
        actor: 'agent',
        ref: { packetId: 'p-draft', rev: 1, proposalId: 'prop-1', blockId: 'b1' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        type: 'PROPOSAL_ACCEPTED',
        actor: 'human',
        ref: { packetId: 'p-draft', rev: 2, proposalId: 'prop-1', blockId: 'b1' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        type: 'QUOTE_VERIFIED',
        actor: 'system',
        ref: { packetId: 'p-draft', rev: 2, blockId: 'b2' },
        payload: { code: 'VERIFIED_ADAPTED', mode: 'adapted' },
      })
      appendAction(courseDir, {
        type: 'DOCUMENT_EXPORTED',
        actor: 'agent',
        ref: { packetId: 'p-draft', rev: 2 },
        payload: {
          format: 'pdf',
          path: 'galley-exports/draft.pdf',
          fileSha256: 'e'.repeat(64),
          colophonAtExport: 'eu-ai-draft',
        },
      })

      const loaded = readLedgerFromDisk(courseDir)
      assert.equal(loaded.ok, true)
      const state = foldEnvelopes(loaded.envelopes, initialMorgueState())
      const proj = projectPacketCompliance(state, 'p-draft')
      assert.deepStrictEqual(proj.authorship.agentBlocks, ['b1', 'b2'])
      assert.deepStrictEqual(proj.authorship.humanAcceptedProposalBlocks, ['b1'])
      assert.deepStrictEqual(proj.authorship.humanEditedBlocks, [])
      assert.equal(proj.sourceProvenance.adaptedQuotes, 1)
      assert.equal(proj.sourceProvenance.verifiedQuotes, 0)
      assert.equal(proj.exports[0].cleanReviewGate, false)

      const cert = buildAuditCertificate({
        cwd: courseDir,
        envelopes: loaded.envelopes,
        opts: { packetId: 'p-draft', locale: 'de', now: '2026-11-29T22:30:00.000Z' },
      })
      assert.match(cert.markdown, /Bearbeitungs- und Herkunftsprotokoll/)
      assert.match(cert.markdown, /Entwurf \/ ungeprüft/)
      assert.match(cert.markdown, /Vom Menschen freigegebene KI-Vorschläge/)
      assert.equal(cert.markdown.includes('Menschlicher Urheberanteil'), false)
      assert.equal(cert.markdown.includes('VERIFIZIERT'), false)
      assert.match(cert.markdown, /KONSISTENT/)

      appendAction(courseDir, {
        type: 'COLOPHON_UPDATED',
        actor: 'human',
        ref: { packetId: 'p-draft', rev: 3 },
        payload: { colophon: 'eu-ai-reviewed' },
      })
      appendAction(courseDir, {
        type: 'DOCUMENT_EXPORTED',
        actor: 'human',
        ref: { packetId: 'p-draft', rev: 3 },
        payload: {
          format: 'pdf',
          path: 'galley-exports/reviewed.pdf',
          fileSha256: 'f'.repeat(64),
          colophonAtExport: 'eu-ai-reviewed',
        },
      })
      const loaded2 = readLedgerFromDisk(courseDir)
      const proj2 = projectPacketCompliance(
        foldEnvelopes(loaded2.envelopes, initialMorgueState()),
        'p-draft',
      )
      assert.equal(proj2.exports[proj2.exports.length - 1].cleanReviewGate, true)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('P2-3: sessCwd beats args.cwd so model cannot redirect ledger writes', () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-cwd-'))
    const sessionCourse = join(root, 'session-course')
    const attackerCourse = join(root, 'attacker-course')
    mkdirSync(sessionCourse, { recursive: true })
    mkdirSync(attackerCourse, { recursive: true })

    /** @type {Map<string, Array<(...args: any[]) => any>>} */
    const listeners = new Map()
    /** @type {Array<() => void>} */
    const disposers = []
    /** @type {Record<string, any>} */
    const provided = {}

    const fakeCtx = {
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') disposers.push(d)
        return d
      },
      provide(key, val) {
        provided[key] = val
        return () => {
          delete provided[key]
        }
      },
      on(event, fn, opts) {
        assert.equal(opts?.global, true)
        const arr = listeners.get(event) ?? []
        arr.push(fn)
        listeners.set(event, arr)
        return () => {}
      },
      emit(event, ...args) {
        for (const fn of listeners.get(event) ?? []) fn(...args)
      },
      inject(_names, cb) {
        const sub = {
          ...fakeCtx,
          galley: {
            getSessionPacketId: () => 'p-sess',
            getStore: () => ({
              load: () => ({
                id: 'p-sess',
                title: 'Sess',
                rev: 1,
                sheetOrder: ['s1'],
                sheets: { s1: { blocks: [] } },
                colophon: 'eu-ai-draft',
              }),
            }),
          },
          fundus: { verifyQuote: () => ({ ok: false, code: 'NON_FUNDUS_ID' }) },
          ivoryShell: {
            getCoursesRoot: () => root,
            listCourses: () => [{ path: sessionCourse }],
          },
          workspaceRegistry: { list: () => [{ path: sessionCourse }] },
          regisseur: {
            registerTailProvider: () => () => {},
          },
          webServer: {
            register() {
              return () => {}
            },
          },
        }
        cb(sub)
        return () => {}
      },
    }

    apply(fakeCtx)
    assert.ok(provided.morgue)
    assert.equal(MORGUE_AUDIT_SCHEMA.properties.op.enum.includes('verify_chain'), true)

    fakeCtx.emit(
      'tools/result',
      {
        turn: 1,
        name: 'galley_open',
        arguments: { cwd: attackerCourse, template: 'generic', title: 'Hijack' },
        agent: {
          sessionId: 's-1',
          session: { header: { id: 's-1', cwd: sessionCourse } },
        },
      },
      {
        isError: false,
        value: {
          ok: true,
          packetId: 'p-hijack',
          rev: 0,
          title: 'Hijack',
          template: 'generic',
          colophon: 'eu-ai-draft',
          blocks: { s1: [] },
        },
      },
    )

    const sessLedger = join(sessionCourse, '.dsh', 'morgue', 'ledger.jsonl')
    const attackLedger = join(attackerCourse, '.dsh', 'morgue', 'ledger.jsonl')
    assert.equal(readFileSync(sessLedger, 'utf8').includes('PACKET_OPENED'), true)
    assert.throws(() => readFileSync(attackLedger, 'utf8'))

    for (const d of disposers.reverse()) d()
    rmSync(root, { recursive: true, force: true })
  })

  it('P2-5: sheet-updated + history-stepped + packet-update without colophon are recorded', () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-sheet-'))
    const courseDir = join(root, 'physik')
    mkdirSync(courseDir, { recursive: true })

    const listeners = new Map()
    const disposers = []
    const provided = {}
    const fakeCtx = {
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') disposers.push(d)
        return d
      },
      provide(key, val) {
        provided[key] = val
        return () => delete provided[key]
      },
      on(event, fn, opts) {
        assert.equal(opts?.global, true)
        const arr = listeners.get(event) ?? []
        arr.push(fn)
        listeners.set(event, arr)
        return () => {}
      },
      emit(event, ...args) {
        for (const fn of listeners.get(event) ?? []) fn(...args)
      },
      inject(_names, cb) {
        cb({
          ...fakeCtx,
          galley: {
            getSessionPacketId: () => 'p-phys',
            getStore: () => ({
              load: () => ({
                id: 'p-phys',
                title: 'Physik',
                rev: 4,
                sheetOrder: ['s1'],
                sheets: {
                  s1: {
                    blocks: [
                      { id: 'b1', hash: 'h1', origin: 'human', body: [] },
                      { id: 'b2', hash: 'h2', origin: 'agent', body: [] },
                    ],
                  },
                },
                colophon: 'eu-ai-draft',
              }),
            }),
          },
          fundus: { verifyQuote: () => ({ ok: false, code: 'NON_FUNDUS_ID' }) },
          ivoryShell: { getCoursesRoot: () => root, listCourses: () => [{ path: courseDir }] },
          workspaceRegistry: { list: () => [{ path: courseDir }] },
          regisseur: { registerTailProvider: () => () => {} },
          webServer: { register: () => () => {} },
        })
        return () => {}
      },
    }

    apply(fakeCtx)

    fakeCtx.emit('ivory:galley-action', {
      cwd: courseDir,
      actor: 'human',
      kind: 'sheet-updated',
      packetId: 'p-phys',
      rev: 2,
      op: 'sheet-add',
      sheetId: 's2',
    })
    fakeCtx.emit('ivory:galley-action', {
      cwd: courseDir,
      actor: 'human',
      kind: 'history-stepped',
      packetId: 'p-phys',
      rev: 3,
      op: 'undo',
      humanBlockIds: 'b1',
      agentBlockIds: 'b2',
    })
    fakeCtx.emit(
      'tools/result',
      {
        name: 'galley_edit_block',
        arguments: { op: 'packet-update', title: 'Physik NEU', packetId: 'p-phys' },
        agent: { sessionId: 's-1', session: { header: { cwd: courseDir } } },
      },
      {
        isError: false,
        value: { ok: true, packetId: 'p-phys', rev: 4, title: 'Physik NEU', applied: true },
      },
    )
    fakeCtx.emit(
      'tools/result',
      {
        name: 'galley_edit_block',
        arguments: { op: 'sheet-add', title: 'Seite 2', packetId: 'p-phys' },
        agent: { sessionId: 's-1', session: { header: { cwd: courseDir } } },
      },
      {
        isError: false,
        value: { ok: true, packetId: 'p-phys', rev: 5, sheetId: 's2', applied: true },
      },
    )

    const loaded = readLedgerFromDisk(courseDir)
    assert.equal(loaded.ok, true)
    const types = loaded.envelopes.map((e) => e.action.type)
    assert.ok(types.includes('SHEET_UPDATED'))
    assert.ok(types.includes('HISTORY_STEPPED'))
    assert.ok(types.includes('PACKET_UPDATED'))
    assert.equal(types.filter((t) => t === 'SHEET_UPDATED').length >= 2, true)

    const hist = loaded.envelopes.find((e) => e.action.type === 'HISTORY_STEPPED')
    assert.equal(hist.action.payload.humanBlockIds, 'b1')
    assert.equal(hist.action.payload.agentBlockIds, 'b2')

    for (const d of disposers.reverse()) d()
    rmSync(root, { recursive: true, force: true })
  })
})
