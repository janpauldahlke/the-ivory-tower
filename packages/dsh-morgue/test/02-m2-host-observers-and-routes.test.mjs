import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, MORGUE_AUDIT_SCHEMA } from '../lib/index.js'

describe('dsh-morgue M2 — Cordis host observers, morgue_audit tail tool & /api/morgue/* routes', () => {
  it('observes real agent receipts + human UI events + guard denials with 0 prompt hooks and serves /api/morgue/*', async () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-m2-'))
    const courseDir = join(root, 'biologie-9c')
    const outsideDir = join(root, 'unrelated-secret-dir')
    mkdirSync(courseDir, { recursive: true })
    mkdirSync(outsideDir, { recursive: true })

    /** @type {Map<string, Array<(...args: any[]) => any>>} */
    const listeners = new Map()
    /** @type {Map<string, (req: any, res: any) => any>} */
    const routes = new Map()
    /** @type {Array<() => void>} */
    const disposers = []
    /** @type {Record<string, any>} */
    const provided = {}
    let registeredTailProvider = null

    // Simulated Galley + Fundus peer state matching real wire contracts
    let packetState = {
      id: 'p-bio9c01',
      title: 'Zellatmung & Fotosynthese',
      locale: 'de',
      colophon: 'eu-ai-reviewed',
      rev: 1,
      sheetOrder: ['s1'],
      sheets: {
        s1: {
          blocks: [
            { id: 'b1', hash: 'h1', origin: 'human', body: [{ t: 'text', v: 'Titel' }] },
            {
              id: 'b2',
              hash: 'h2-exact',
              origin: 'agent',
              body: [{ t: 'text', v: 'Chloroplasten wandeln Lichtenergie um.' }],
              provenance: {
                sourceId: 'pas-bio000000001',
                quoteSha256: 'c'.repeat(64),
                mode: 'verbatim',
              },
            },
          ],
        },
      },
    }

    const fakeCtx = {
      effect(fn) {
        const d = fn()
        assert.equal(typeof d, 'function', 'ctx.effect must return disposer')
        disposers.push(d)
        return d
      },
      provide(key, val) {
        provided[key] = val
        return () => {
          delete provided[key]
        }
      },
      on(event, fn, opts) {
        assert.notEqual(event, 'agent/pre-step', 'dsh-morgue MUST NEVER hook agent/pre-step')
        assert.notEqual(event, 'llm/stream', 'dsh-morgue MUST NEVER hook llm/stream')
        assert.notEqual(event, 'tools/execute', 'dsh-morgue MUST NEVER wrap tools/execute')
        assert.equal(opts?.global, true, `listener for ${event} should pass { global: true }`)
        const arr = listeners.get(event) ?? []
        arr.push(fn)
        listeners.set(event, arr)
        return () => {}
      },
      emit(event, ...args) {
        for (const fn of listeners.get(event) ?? []) {
          fn(...args)
        }
      },
      inject(names, cb) {
        const sub = {
          ...fakeCtx,
          galley: {
            getSessionPacketId: (_cwd, sid) => (sid === 's-bio' ? 'p-bio9c01' : null),
            getStore: () => ({
              load: (pid) => (pid === 'p-bio9c01' ? packetState : null),
            }),
          },
          fundus: {
            verifyQuote: ({ text }) => ({
              ok: text.includes('Chloroplasten'),
              code: text.includes('Chloroplasten') ? 'VERIFIED_EXACT' : 'FUNDUS_QUOTE_DRIFT',
              sourceId: 'pas-bio000000001',
              canonicalSha256: 'c'.repeat(64),
            }),
          },
          ivoryShell: {
            getCoursesRoot: () => join(root, 'courses-root'),
            listCourses: () => [{ path: courseDir }],
          },
          workspaceRegistry: {
            list: () => [{ path: courseDir }],
          },
          regisseur: {
            registerTailProvider: (id, prov) => {
              assert.equal(id, 'morgue')
              registeredTailProvider = prov
              return () => {
                registeredTailProvider = null
              }
            },
          },
          webServer: {
            register(route) {
              routes.set(route.path, route.handler)
              return () => routes.delete(route.path)
            },
          },
        }
        cb(sub)
        return () => {}
      },
    }

    apply(fakeCtx)

    assert.ok(provided.morgue, 'ctx.morgue service provided')
    assert.ok(registeredTailProvider, 'morgue_audit tail provider registered on regisseur')
    assert.equal(MORGUE_AUDIT_SCHEMA.additionalProperties, false)

    const execBase = {
      turn: 1,
      agent: {
        sessionId: 's-bio',
        session: { header: { id: 's-bio', cwd: courseDir } },
      },
    }

    // 1. Human attachment admission via Cordis event
    fakeCtx.emit('ivory:attachment-admitted', {
      timestamp: '2026-11-29T20:20:00.000Z',
      cwd: courseDir,
      sessionId: 's-bio',
      actor: 'human',
      attachmentId: 'sha256:' + '9'.repeat(64),
      filename: 'lehrplan-biologie.docx',
      kind: 'file',
      ok: true,
      sourceId: 'src-lehrplan01',
      sourceKind: 'docx',
      sha256: '9'.repeat(64),
      passageCount: 6,
    })

    // 2. Agent mission_verify receipt
    fakeCtx.emit(
      'tools/result',
      { ...execBase, name: 'mission_verify', arguments: {} },
      {
        isError: false,
        value: {
          ok: true,
          mission_id: 'm-bio-01',
          citations: [{ id: 'p-1' }, { id: 'p-2' }],
          numbers: ['38'],
        },
      },
    )

    // 3. Agent galley_open receipt (real shape from dsh-galley/src/host/tools.ts)
    fakeCtx.emit(
      'tools/result',
      {
        ...execBase,
        name: 'galley_open',
        arguments: { template: 'worksheet', title: 'Zellatmung & Fotosynthese', locale: 'de' },
      },
      {
        isError: false,
        value: {
          ok: true,
          packetId: 'p-bio9c01',
          rev: 1,
          title: 'Zellatmung & Fotosynthese',
          template: 'worksheet',
          locale: 'de',
          colophon: 'eu-ai-reviewed',
          reviewMode: 'auto',
          sheetOrder: ['s1'],
          blocks: {
            s1: [
              { id: 'b1', type: 'header', hash: 'h1', origin: 'human' },
              { id: 'b2', type: 'source_text', hash: 'h2-exact', origin: 'agent' },
            ],
          },
          active: true,
          proofs: { s1: null },
        },
      },
    )

    // 4. Agent mixed batch galley_edit_block receipt (1 direct insert b3 + 1 staged proposal on human b1)
    packetState = {
      ...packetState,
      rev: 2,
    }
    fakeCtx.emit(
      'tools/result',
      {
        ...execBase,
        name: 'galley_edit_block',
        arguments: {
          op: 'batch',
          ops: [
            { op: 'insert', block: { type: 'task', body: 'Erkläre die Lichtreaktion.' } },
            { op: 'patch', blockId: 'b1', patch: { title: 'Neuer Titel' } },
          ],
        },
      },
      {
        isError: false,
        value: {
          ok: true,
          applied: false,
          appliedCount: 1,
          proposedCount: 1,
          packetId: 'p-bio9c01',
          sheetId: 's1',
          rev: 2,
          block: { id: 'b3', type: 'task', hash: 'h3', origin: 'agent' },
          blocks: [{ id: 'b3', type: 'task', hash: 'h3', origin: 'agent' }],
          proposal: { id: 'prop-1', op: 'patch', targetBlockId: 'b1', status: 'pending' },
          proposals: [{ id: 'prop-1', op: 'patch', targetBlockId: 'b1', status: 'pending' }],
          proof: null,
          proofs: { s1: null },
          staleDependents: [],
        },
      },
    )

    // 5. Human UI accepts proposal via `/api/galley/proposal/prop-1/decide` -> ivory:galley-action
    fakeCtx.emit('ivory:galley-action', {
      cwd: courseDir,
      sessionId: 's-bio',
      actor: 'human',
      kind: 'proposal-accepted',
      packetId: 'p-bio9c01',
      rev: 3,
      proposalId: 'prop-1',
      blockId: 'b1',
      op: 'patch',
    })

    // 6. Regisseur guard block via `ivory:guard-blocked`
    fakeCtx.emit('ivory:guard-blocked', {
      cwd: courseDir,
      sessionId: 's-bio',
      code: 'REGISSEUR_PROTECTED_DSH_PATH',
      tool: 'write',
      mode: 'build',
    })

    // 7. Human UI exports PDF via `/api/galley/export`
    fakeCtx.emit('ivory:galley-action', {
      cwd: courseDir,
      sessionId: 's-bio',
      actor: 'human',
      kind: 'document-exported',
      packetId: 'p-bio9c01',
      rev: 3,
      colophon: 'eu-ai-reviewed',
      format: 'pdf',
      files: [
        {
          sheetId: 's1',
          path: 'galley-exports/zellatmung-fotosynthese.pdf',
          format: 'pdf',
          pages: 1,
          sizeBytes: 18420,
          sha256: 'd'.repeat(64),
        },
      ],
      preflightWarnings: [],
      forced: false,
    })

    // Verify tail tool execution (`morgue_audit`)
    const verifyRes = await registeredTailProvider.executeTailTool(
      'morgue_audit',
      { op: 'verify_chain' },
      { cwd: courseDir, sessionId: 's-bio' },
    )
    assert.equal(verifyRes.ok, true)
    assert.equal(verifyRes.chain.ok, true)
    // Events: 1 attachment + 1 mission + 1 open + 1 quote_verified(b2) + 1 batch commit(b3) + 1 proposal_staged + 1 proposal_accepted + 1 guard_blocked + 1 export = 9!
    assert.equal(verifyRes.chain.entryCount, 9)

    // P1-2: morgue_audit is read-only — export_certificate must be rejected
    const certToolRes = await registeredTailProvider.executeTailTool(
      'morgue_audit',
      { op: 'export_certificate', locale: 'de', writeFile: true },
      { cwd: courseDir, sessionId: 's-bio' },
    )
    assert.equal(certToolRes.ok, false)
    assert.equal(certToolRes.code, 'MORGUE_INVALID_OP')
    assert.equal(MORGUE_AUDIT_SCHEMA.properties.op.enum.includes('export_certificate'), false)

    // Verify `/api/morgue/*` HTTP endpoints on real ephemeral `node:http` server
    const server = createServer((req, res) => {
      const u = new URL(req.url ?? '/', 'http://127.0.0.1')
      const h = routes.get(u.pathname)
      if (!h) {
        res.writeHead(404)
        res.end()
        return
      }
      h(req, res)
    })

    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const addr = server.address()
    const baseUrl = `http://127.0.0.1:${addr.port}`

    try {
      const healthResp = await fetch(`${baseUrl}/api/morgue/health`)
      assert.equal(healthResp.status, 200)
      const healthJson = await healthResp.json()
      assert.equal(healthJson.ok, true)
      assert.equal(healthJson.plugin, 'dsh-morgue')
      assert.equal(healthJson.version, '0.1.0')
      assert.equal(typeof healthJson.recoveredTornCount, 'number')

      const postResp = await fetch(`${baseUrl}/api/morgue/health`, { method: 'POST' })
      assert.equal(postResp.status, 405)

      // Path containment: outsideDir is NOT in allowed roots -> 403!
      const forbiddenResp = await fetch(
        `${baseUrl}/api/morgue/replay?cwd=${encodeURIComponent(outsideDir)}`,
      )
      assert.equal(forbiddenResp.status, 403)

      // Valid Course replay
      const replayResp = await fetch(
        `${baseUrl}/api/morgue/replay?cwd=${encodeURIComponent(courseDir)}&packetId=p-bio9c01`,
      )
      assert.equal(replayResp.status, 200)
      const replayJson = await replayResp.json()
      assert.equal(replayJson.ok, true)
      assert.deepStrictEqual(replayJson.projection.authorship.humanBlocks, ['b1'])
      assert.deepStrictEqual(replayJson.projection.authorship.humanEditedBlocks, ['b1'])
      assert.deepStrictEqual(replayJson.projection.authorship.agentBlocks, ['b2', 'b3'])
      assert.deepStrictEqual(replayJson.projection.authorship.humanAcceptedProposalBlocks, ['b1'])
      assert.equal(replayJson.projection.proposalGate.acceptedByHuman, 1)
      assert.equal(replayJson.projection.sourceProvenance.verifiedQuotes, 1)
      assert.equal(replayJson.projection.safetyShield.guardDenials, 1)

      // Markdown certificate download (human-triggered HTTP only)
      const certMdResp = await fetch(
        `${baseUrl}/api/morgue/certificate?cwd=${encodeURIComponent(courseDir)}&format=markdown&locale=en`,
      )
      assert.equal(certMdResp.status, 200)
      assert.match(certMdResp.headers.get('content-type') ?? '', /text\/markdown/)
      const certMdBody = await certMdResp.text()
      assert.equal(
        certMdBody.includes('# Editorial Activity & Provenance Log (Local Course Journal)'),
        true,
      )
      assert.equal(certMdBody.includes('Local Checksum Chain'), true)
      assert.equal(certMdBody.includes('Zellatmung & Fotosynthese'), true)
      assert.equal(certMdBody.includes('d'.repeat(64)), true)
    } finally {
      await new Promise((resolveClose) => server.close(resolveClose))
      for (const d of disposers.reverse()) d()
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('skips archive media src-* provenance blocks in verifyPacketQuotes (zero false QUOTE_DRIFT_FLAGGED)', () => {
    const root = mkdtempSync(join(tmpdir(), 'dsh-morgue-media-prov-'))
    const courseDir = join(root, 'deutsch-abi')
    mkdirSync(courseDir, { recursive: true })

    let verifyCalls = 0
    const mediaPacket = {
      id: 'p-media01',
      title: 'Arbeitsblatt mit Bild',
      locale: 'de',
      colophon: 'eu-ai-reviewed',
      rev: 1,
      sheetOrder: ['s1'],
      sheets: {
        s1: {
          blocks: [
            {
              id: 'b1',
              type: 'prose',
              hash: 'h-img-1',
              origin: 'human',
              body: [{ t: 'text', v: 'image' }],
              provenance: { sourceId: 'src-b1a06ec2f733', citation: 'image' },
            },
          ],
        },
      },
    }

    const listeners = new Map()
    const provided = {}
    const disposers = []
    const services = {
      galley: {
        getStore: () => ({ load: () => mediaPacket }),
      },
      fundus: {
        read: ({ id }) =>
          id === 'src-b1a06ec2f733' ? { ok: true, kind: 'media' } : { ok: false },
        verifyQuote: () => {
          verifyCalls += 1
          return {
            ok: false,
            code: 'FUNDUS_QUOTE_DRIFT',
            sourceId: 'src-b1a06ec2f733',
            canonicalSha256: '0'.repeat(64),
          }
        },
      },
    }
    const fakeCtx = {
      provide(key, val) {
        provided[key] = val
        return () => {
          delete provided[key]
        }
      },
      inject(keys, fn) {
        const inner = {
          ...fakeCtx,
          ...Object.fromEntries(keys.map((k) => [k, services[k]])),
        }
        if (keys.every((k) => services[k])) fn(inner)
      },
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') disposers.push(d)
      },
      on(event, fn) {
        const arr = listeners.get(event) ?? []
        arr.push(fn)
        listeners.set(event, arr)
        return () => {
          const i = arr.indexOf(fn)
          if (i >= 0) arr.splice(i, 1)
        }
      },
      emit(event, ...args) {
        for (const fn of listeners.get(event) ?? []) fn(...args)
      },
      logger: () => ({ debug() {}, info() {}, warn() {}, error() {} }),
    }

    try {
      apply(fakeCtx, { enabled: true })
      fakeCtx.emit('ivory:galley-action', {
        cwd: courseDir,
        sessionId: 's-media',
        actor: 'human',
        kind: 'block-committed',
        packetId: 'p-media01',
        rev: 1,
        sheetId: 's1',
        blockId: 'b1',
        op: 'insert',
      })
      assert.equal(verifyCalls, 0, 'verifyQuote must not run against Fundus media src-* blocks')
      const chain = provided.morgue.verifyChain(courseDir)
      assert.equal(chain.ok, true)
      assert.equal(chain.entryCount, 1)
      const projection = provided.morgue.replay(courseDir, { packetId: 'p-media01' })
      assert.equal(projection.sourceProvenance.driftFlags, 0)

      // Audit regression (HIGH-2): subsequent tools/result for the same (packetId, rev, blockId)
      // must NOT append a duplicate BLOCK_COMMITTED entry.
      fakeCtx.emit(
        'tools/result',
        {
          name: 'studio_call_tool',
          arguments: { name: 'fundus_stage_media', args: { sourceId: 'src-b1a06ec2f733' } },
          agent: { sessionId: 's-media', turn: 2, session: { header: { cwd: courseDir } } },
        },
        {
          isError: false,
          value: { ok: true, packetId: 'p-media01', insertedBlockId: 'b1' },
        },
      )
      const chainAfter = provided.morgue.verifyChain(courseDir)
      assert.equal(chainAfter.ok, true)
      assert.equal(chainAfter.entryCount, 1, 'duplicate BLOCK_COMMITTED from tools/result must be deduped')

      // Opt-out toggle: setEnabled(false) pauses recording cleanly without corrupting existing ledger
      assert.equal(provided.morgue.isEnabled(), true)
      assert.equal(provided.morgue.setEnabled(false), false)
      fakeCtx.emit('ivory:galley-action', {
        cwd: courseDir,
        sessionId: 's-media',
        actor: 'human',
        kind: 'block-committed',
        packetId: 'p-media01',
        rev: 2,
        sheetId: 's1',
        blockId: 'b2',
        op: 'insert',
      })
      const chainWhileOff = provided.morgue.verifyChain(courseDir)
      assert.equal(chainWhileOff.ok, true)
      assert.equal(chainWhileOff.entryCount, 1, 'disabled Morgue must not append new ledger rows')
      assert.equal(provided.morgue.setEnabled(true), true)
    } finally {
      for (const d of disposers.reverse()) d()
      rmSync(root, { recursive: true, force: true })
    }
  })
})
