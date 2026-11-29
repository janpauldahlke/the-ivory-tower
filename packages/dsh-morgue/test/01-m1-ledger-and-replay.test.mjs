import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  GENESIS_HASH,
  appendAction,
  buildAuditCertificate,
  canonicalJson,
  foldEnvelopes,
  initialMorgueState,
  projectPacketCompliance,
  readLedgerFromDisk,
  replayLedger,
  resolveSafeMorgueCwd,
  sanitizeScalarPayload,
  verifyCourseLedger,
  verifyLedgerChain,
} from '../lib/core.mjs'

describe('dsh-morgue M1 — canonicalJson, SHA-256 chain & pure Redux replay', () => {
  it('serializes canonicalJson deterministically without undefined/prototype/newline hazards', () => {
    const a = { z: 1, a: 'hello', skip: undefined, negZero: -0, badNum: Number.NaN }
    const b = { badNum: Number.POSITIVE_INFINITY, negZero: 0, a: 'hello', z: 1 }
    assert.equal(canonicalJson(a), canonicalJson(b))
    assert.equal(canonicalJson(a), '{"a":"hello","badNum":null,"negZero":0,"z":1}')

    const lineSep = canonicalJson({ sep: 'x\u2028y\u2029z' })
    assert.equal(lineSep.includes('\u2028'), false)
    assert.equal(lineSep.includes('\u2029'), false)

    const sanitized = sanitizeScalarPayload({
      note: 'Auth failed with Bearer eyJhbGciOiJIUzI1NiJ9.secret and sk-1234567890abcdef1234',
      ok: true,
      count: 3,
    })
    assert.equal(String(sanitized.note).includes('sk-12345'), false)
    assert.equal(String(sanitized.note).includes('eyJhbGci'), false)
    assert.equal(String(sanitized.note).includes('[REDACTED]'), true)
  })

  it('chains GENESIS -> seq N and detects edits, deletions, reordering, corruption, and symlinks', () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-chain-'))
    const courseDir = join(root, 'geschichte-10a')
    try {
      const e1 = appendAction(courseDir, {
        ts: '2026-11-29T20:00:00.000Z',
        type: 'PACKET_OPENED',
        actor: 'agent',
        ref: { packetId: 'p-10a', rev: 1 },
        payload: { title: 'Weimarer Republik', colophon: 'eu-ai-reviewed', agentBlockIds: 'b1,b2' },
      })
      const e2 = appendAction(courseDir, {
        ts: '2026-11-29T20:01:00.000Z',
        type: 'BLOCK_COMMITTED',
        actor: 'human',
        ref: { packetId: 'p-10a', rev: 2, blockId: 'b1' },
        payload: { op: 'patch' },
      })
      const e3 = appendAction(courseDir, {
        ts: '2026-11-29T20:02:00.000Z',
        type: 'DOCUMENT_EXPORTED',
        actor: 'human',
        ref: { packetId: 'p-10a', rev: 2 },
        payload: { format: 'pdf', path: 'galley-exports/weimarer-republik.pdf', fileSha256: 'a'.repeat(64) },
      })

      assert.equal(e1.prevSha256, GENESIS_HASH)
      assert.equal(e2.prevSha256, e1.entrySha256)
      assert.equal(e3.prevSha256, e2.entrySha256)

      const valid = verifyCourseLedger(courseDir)
      assert.deepStrictEqual(valid, {
        ok: true,
        entryCount: 3,
        headSha256: e3.entrySha256,
      })

      // 1. Payload modification detection
      const edited = [
        e1,
        {
          ...e2,
          action: { ...e2.action, actor: 'agent' },
        },
        e3,
      ]
      const resEdited = verifyLedgerChain(edited)
      assert.equal(resEdited.ok, false)
      if (!resEdited.ok) assert.equal(resEdited.brokenAtSeq, 2)

      // 2. Middle deletion detection
      const resDeletedMiddle = verifyLedgerChain([e1, e3])
      assert.equal(resDeletedMiddle.ok, false)
      if (!resDeletedMiddle.ok) assert.equal(resDeletedMiddle.brokenAtSeq, 2)

      // 3. Head (GENESIS) deletion detection
      const resDeletedHead = verifyLedgerChain([e2, e3])
      assert.equal(resDeletedHead.ok, false)
      if (!resDeletedHead.ok) assert.equal(resDeletedHead.brokenAtSeq, 1)

      // 4. Reorder detection
      const resReordered = verifyLedgerChain([e1, e3, e2])
      assert.equal(resReordered.ok, false)
      if (!resReordered.ok) assert.equal(resReordered.brokenAtSeq, 2)

      // 5. Raw file corruption detection (torn tail visible to verify; healable via recoverTornTail)
      const ledgerFile = join(courseDir, '.dsh', 'morgue', 'ledger.jsonl')
      const origContent = readFileSync(ledgerFile, 'utf8')
      writeFileSync(ledgerFile, `${origContent}{not-json}\n`, 'utf8')
      const diskBroken = verifyCourseLedger(courseDir)
      assert.equal(diskBroken.ok, false)
      if (!diskBroken.ok) assert.equal(diskBroken.brokenAtSeq, 4)
      writeFileSync(ledgerFile, origContent, 'utf8')

      // 6. Path safety & symlink rejection
      assert.equal(resolveSafeMorgueCwd('/').ok, false)
      assert.equal(resolveSafeMorgueCwd('/etc/passwd').ok, false)
      assert.equal(resolveSafeMorgueCwd('bad\0path').ok, false)

      const symlinkCourse = join(root, 'symlink-course')
      symlinkSync(courseDir, symlinkCourse)
      assert.equal(resolveSafeMorgueCwd(symlinkCourse).ok, false)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('proves Redux associativity across all 15 action types and supports point-in-time replay + certificate', () => {
    const root = mkdtempSync(join(tmpdir(), 'morgue-redux-'))
    // Simulate OS path containing user real name to verify PII-free course slug
    const courseDir = join(root, 'Users', 'pauline-mustermann', 'Courses', 'musik-8b')
    try {
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:00.000Z',
        type: 'ATTACHMENT_ADMITTED',
        actor: 'human',
        ref: { sessionId: 's-1', sourceId: 'src-beethoven01' },
        payload: {
          attachmentId: 'sha256:' + '1'.repeat(64),
          filename: '/Users/pauline-mustermann/Desktop/beethoven-brief.pdf',
          kind: 'file',
          ok: true,
          sha256: '1'.repeat(64),
        },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:05.000Z',
        type: 'MISSION_VERIFIED',
        actor: 'agent',
        ref: { sessionId: 's-1', missionId: 'm-musik-01' },
        payload: { citations: 4, numbers: 2 },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:10.000Z',
        type: 'GUARD_BLOCKED',
        actor: 'system',
        ref: { sessionId: 's-1' },
        payload: { code: 'REGISSEUR_PROTECTED_DSH_PATH', tool: 'write' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:15.000Z',
        type: 'PACKET_OPENED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 1 },
        payload: {
          title: 'Hörprotokoll Sinfonie Nr. 5',
          colophon: 'eu-ai-draft',
          humanBlockIds: 'b1',
          agentBlockIds: 'b2,b3',
        },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:20.000Z',
        type: 'BLOCK_COMMITTED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 2, blockId: 'b4' },
        payload: { op: 'insert' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:22.000Z',
        type: 'QUOTE_DRIFT_FLAGGED',
        actor: 'system',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 2, blockId: 'b4', sourceId: 'src-beethoven01' },
        payload: { code: 'FUNDUS_QUOTE_DRIFT' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:28.000Z',
        type: 'BLOCK_COMMITTED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 3, blockId: 'b4' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:29.000Z',
        type: 'QUOTE_VERIFIED',
        actor: 'system',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 3, blockId: 'b4', sourceId: 'src-beethoven01' },
        payload: { code: 'VERIFIED_EXACT', quoteSha256: '2'.repeat(64) },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:35.000Z',
        type: 'PROPOSAL_STAGED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 3, proposalId: 'prop-1', blockId: 'b1' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:36.000Z',
        type: 'PROPOSAL_STAGED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 3, proposalId: 'prop-2', blockId: 'b2' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:40.000Z',
        type: 'PROPOSAL_REJECTED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 3, proposalId: 'prop-1', blockId: 'b1' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:45.000Z',
        type: 'PROPOSAL_ACCEPTED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 4, proposalId: 'prop-2', blockId: 'b2' },
        payload: { op: 'patch' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:50.000Z',
        type: 'ANNOTATION_ADDED',
        actor: 'agent',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 4, annotationId: 'ann-1', blockId: 'b3' },
        payload: {},
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:55.000Z',
        type: 'ANNOTATION_APPROVED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 4, annotationId: 'ann-1', blockId: 'b3' },
        payload: {},
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:57.000Z',
        type: 'ANNOTATION_REOPENED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 4, annotationId: 'ann-1', blockId: 'b3' },
        payload: {},
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:10:59.000Z',
        type: 'ANNOTATION_APPROVED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 5, annotationId: 'ann-1', blockId: 'b3' },
        payload: {},
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:11:05.000Z',
        type: 'COLOPHON_UPDATED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 6 },
        payload: { colophon: 'eu-ai-reviewed' },
      })
      appendAction(courseDir, {
        ts: '2026-11-29T20:11:10.000Z',
        type: 'DOCUMENT_EXPORTED',
        actor: 'human',
        ref: { sessionId: 's-1', packetId: 'p-musik', rev: 6 },
        payload: {
          format: 'pdf',
          path: 'galley-exports/hoerprotokoll-sinfonie-nr-5.pdf',
          fileSha256: 'f'.repeat(64),
        },
      })

      const loaded = readLedgerFromDisk(courseDir)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      const envelopes = loaded.envelopes
      assert.equal(envelopes.length, 18)

      // Kill Criterion #1: Exact Redux Associativity across EVERY split point k = 0..N
      const fullState = foldEnvelopes(envelopes, initialMorgueState())
      const fullProjection = projectPacketCompliance(fullState, 'p-musik')
      for (let k = 0; k <= envelopes.length; k += 1) {
        const head = envelopes.slice(0, k)
        const tail = envelopes.slice(k)
        const resumedState = foldEnvelopes(tail, foldEnvelopes(head, initialMorgueState()))
        assert.deepStrictEqual(resumedState, fullState, `associativity broke at split k=${k}`)
        assert.deepStrictEqual(
          projectPacketCompliance(resumedState, 'p-musik'),
          fullProjection,
        )
      }

      // Verify final projection values
      // Blocks: b1 (human-edited), b2 (agent + human-accepted proposal, NOT flipped), b3/b4 (agent) => 1/4 = 0.25
      assert.deepStrictEqual(fullProjection.authorship, {
        humanBlocks: ['b1'],
        humanEditedBlocks: ['b1'],
        humanAcceptedProposalBlocks: ['b2'],
        agentBlocks: ['b2', 'b3', 'b4'],
        humanAuthoredRatio: 0.25,
      })
      assert.deepStrictEqual(fullProjection.proposalGate, {
        staged: 2,
        acceptedByHuman: 1,
        rejectedByHuman: 1,
        pending: 0,
      })
      assert.deepStrictEqual(fullProjection.editorialReview, {
        added: 1,
        approvedByHuman: 1,
        open: 0,
      })
      assert.equal(fullProjection.colophonPolicy, 'eu-ai-reviewed')
      assert.equal(fullProjection.sourceProvenance.verifiedQuotes, 1)
      assert.equal(fullProjection.sourceProvenance.driftFlags, 1)
      assert.deepStrictEqual(fullProjection.sourceProvenance.verifiedMissions, ['m-musik-01'])
      assert.equal(fullProjection.sourceProvenance.admittedAttachments.length, 1)
      assert.deepStrictEqual(fullProjection.safetyShield, {
        guardDenials: 1,
        codes: ['REGISSEUR_PROTECTED_DSH_PATH'],
      })
      assert.equal(fullProjection.exports.length, 1)
      assert.equal(fullProjection.exports[0].cleanReviewGate, true)
      assert.equal(fullProjection.exports[0].fileSha256, 'f'.repeat(64))

      // Point-in-time replay at rev 2 (when b4 had unresolved quote drift and colophon was eu-ai-draft)
      const atRev2 = replayLedger(envelopes, { packetId: 'p-musik', upToRev: 2 })
      assert.equal(atRev2.latestRev, 2)
      assert.equal(atRev2.colophonPolicy, 'eu-ai-draft')
      assert.equal(atRev2.sourceProvenance.driftFlags, 1)
      assert.equal(atRev2.sourceProvenance.verifiedQuotes, 0)

      // EU AI Act Certificate (DE) — verify zero OS path PII leak
      const certDe = buildAuditCertificate({
        cwd: courseDir,
        envelopes,
        opts: { packetId: 'p-musik', locale: 'de', now: '2026-11-29T20:15:00.000Z' },
      })
      assert.equal(certDe.course, 'musik-8b')
      assert.equal(certDe.markdown.includes('pauline-mustermann'), false)
      assert.equal(certDe.markdown.includes('Bearbeitungs- und Herkunftsprotokoll'), true)
      assert.equal(certDe.markdown.includes('Prüfsummenkette (lokal)'), true)
      assert.equal(certDe.markdown.includes('KONSISTENT'), true)
      assert.equal(certDe.markdown.includes('Zuletzt menschlich bearbeitete Blöcke'), true)
      assert.equal(certDe.markdown.includes('Vom Menschen freigegebene KI-Vorschläge'), true)
      assert.equal(certDe.markdown.includes('Menschlicher Urheberanteil'), false)
      assert.equal(certDe.markdown.includes('f'.repeat(64)), true)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
