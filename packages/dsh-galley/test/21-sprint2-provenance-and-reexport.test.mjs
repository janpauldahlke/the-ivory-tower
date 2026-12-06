/**
 * Sprint 2 (#S2-PROV + #W6-7):
 *   1. `registerPassageResolver` + `galley_edit_block` verbatim `source_text` hydration
 *      via `provenance: { passageId }` (zero LLM transcription, deterministic `quoteSha256`,
 *      and fail-loud error when an explicit `passageId` cannot be resolved).
 *   2. Zero-LLM 1-click `[✓ Accept & PDF]` & `[✓ Accept All & PDF]` (`reExport: true` on
 *      `POST /api/galley/proposals/:id/decide`): deterministically accepts proposal(s),
 *      exports PDF into the chat's export subfolder, and emits BOTH `proposal-accepted`
 *      and `document-exported` (`actor: 'human'`) to `onGalleyAction` (Morgue).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  _resetGalleyWorkspaceForTests,
  createGalleyHttpDispatcher,
  defaultGalleyRegistry,
  galleyEditBlock,
  galleyOpen,
  getStoreForCwd,
} from '../lib/galley-core.mjs'
import { NativeArm } from '../lib/index.js'

async function postJson(baseUrl, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { status: res.status, json: await res.json() }
}

test('Sprint 2 S1: registerPassageResolver deterministically hydrates source_text blocks from passageId', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'galley-s2-prov-'))
  _resetGalleyWorkspaceForTests()
  defaultGalleyRegistry._resetForTests()
  const { store } = getStoreForCwd(tmp)

  const dispose = defaultGalleyRegistry.registerPassageResolver('pas-', (passageId) => {
    if (passageId === 'pas-08f5d31c8117') {
      return {
        passageId: 'pas-08f5d31c8117',
        sourceId: 'src-d9635dc4347b',
        body: 'We delivered strong double-digit growth in Q2 2025 across all regions.',
        quoteSha256: '58975748000000000000000000000000000000000000000000000000004236ee',
        citation: 'adidas AG Q2/H1 2025 Press Release',
        locator: 'p-a0af8aef · ¶3',
      }
    }
    return null
  })

  try {
    const opened = await galleyOpen(
      { store, registry: defaultGalleyRegistry, cwd: tmp },
      { title: 'Emittentenanalyse', locale: 'de' },
    )
    assert.equal(opened.ok, true)

    // Insert source_text with ONLY provenance.passageId — zero manual body transcription
    const inserted = await galleyEditBlock(
      { store, registry: defaultGalleyRegistry, cwd: tmp },
      {
        packetId: opened.packetId,
        op: 'insert',
        sheetId: 's1',
        block: {
          type: 'source_text',
          title: 'CEO-Zitat Q2 2025',
          provenance: { passageId: 'pas-08f5d31c8117' },
        },
      },
    )
    assert.equal(inserted.ok, true)

    const loaded = store.load(opened.packetId)
    const srcBlock = loaded.sheets.s1.blocks.find((b) => b.type === 'source_text')
    assert.ok(srcBlock, 'source_text block must exist')
    assert.equal(
      srcBlock.body.map((n) => (n.t === 'text' ? n.v : '')).join(''),
      'We delivered strong double-digit growth in Q2 2025 across all regions.',
    )
    assert.equal(srcBlock.provenance.sourceId, 'pas-08f5d31c8117')
    assert.equal(
      srcBlock.provenance.quoteSha256,
      '58975748000000000000000000000000000000000000000000000000004236ee',
    )
    assert.equal(srcBlock.provenance.citation, 'adidas AG Q2/H1 2025 Press Release')
    assert.equal(srcBlock.provenance.locator, 'p-a0af8aef · ¶3')
    assert.equal('passageId' in srcBlock.provenance, false, 'transient passageId cleared after hydration')

    // Unknown explicit passageId fails loudly instead of silently committing an empty quote
    const missing = await galleyEditBlock(
      { store, registry: defaultGalleyRegistry, cwd: tmp },
      {
        packetId: opened.packetId,
        op: 'insert',
        sheetId: 's1',
        block: {
          type: 'source_text',
          provenance: { passageId: 'pas-doesnotexist' },
        },
      },
    )
    assert.equal(missing.ok, false)
    assert.match(missing.message, /could not be resolved/i)
  } finally {
    dispose()
    defaultGalleyRegistry._resetForTests()
    _resetGalleyWorkspaceForTests()
    rmSync(tmp, { recursive: true, force: true })
  }
})

test('Sprint 2 #W6-7: POST /api/galley/proposals/:id/decide with reExport=true exports PDF & logs human Morgue events', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'galley-w6-7-'))
  _resetGalleyWorkspaceForTests()
  defaultGalleyRegistry._resetForTests()

  const arm = new NativeArm()
  await arm.init()
  const render = (sheet, packet, assetBytes) => arm.render(sheet, packet, assetBytes)
  const actions = []
  const dispatcher = createGalleyHttpDispatcher({
    getDepsForCwd: async (explicitCwd) => {
      const { store, root, cwd } = getStoreForCwd(explicitCwd ?? tmp)
      return { deps: { store, registry: defaultGalleyRegistry, cwd, render }, root, cwd }
    },
    registry: defaultGalleyRegistry,
    onGalleyAction: (ev) => actions.push(ev),
  })

  const server = http.createServer(async (req, res) => {
    const handled = await dispatcher(req, res)
    if (!handled) {
      res.writeHead(404)
      res.end('not found')
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    const sessionId = 'session-w67-demo'
    const opened = await postJson(baseUrl, `/api/galley/edit?cwd=${encodeURIComponent(tmp)}&sessionId=${sessionId}`, {
      op: 'open',
      title: 'Fotosynthese Arbeitsblatt',
      locale: 'de',
      blocks: [
        { type: 'header', fields: { titel: 'Fotosynthese', klasse: '9b' } },
        { type: 'prose', body: 'Menschlicher Originalabsatz.' },
      ],
    })
    assert.equal(opened.status, 200)
    const packetId = opened.json.packetId
    const { store } = getStoreForCwd(tmp)
    const proseId = store.load(packetId).sheets.s1.blocks.find((b) => b.type === 'prose').id

    // Agent attempts to patch human-owned prose block -> stages a pending proposal
    const staged = await galleyEditBlock(
      { store, registry: defaultGalleyRegistry, cwd: tmp, sessionId },
      {
        packetId,
        op: 'patch',
        blockId: proseId,
        origin: 'agent',
        patch: { body: 'Überarbeiteter Vorschlag für die Lehrkraft.' },
      },
    )
    assert.equal(staged.ok, true)
    assert.equal(staged.applied, false)
    const propId = staged.proposal?.id ?? store.listProposals(packetId)[0]?.id
    assert.ok(propId, 'staged proposal id must exist')

    actions.length = 0
    // 1-click Accept & PDF via HTTP (zero LLM)
    const decided = await postJson(
      baseUrl,
      `/api/galley/proposal/${encodeURIComponent(propId)}/decide?cwd=${encodeURIComponent(tmp)}&sessionId=${sessionId}`,
      {
        action: 'accept',
        reExport: true,
        sessionTitle: 'Fotosynthese 9b',
      },
    )
    assert.equal(decided.status, 200)
    assert.equal(decided.json.ok, true)
    assert.equal(decided.json.exported?.ok, true, `exported failed: ${JSON.stringify(decided.json.exported)}`)
    assert.equal(decided.json.exported?.format, 'pdf')
    assert.ok(decided.json.exported.files.length >= 1)

    const exportedRel = decided.json.exported.files[0].path
    assert.match(exportedRel, /^galley-exports\/fotosynthese-9b\/.*\.pdf$/)
    const absPdf = join(tmp, exportedRel)
    assert.equal(existsSync(absPdf), true)
    assert.equal(readFileSync(absPdf).subarray(0, 4).toString('ascii'), '%PDF')

    // Verify Morgue received BOTH human-attributed actions
    const kinds = actions.map((a) => `${a.actor}:${a.kind}`)
    assert.ok(kinds.includes('human:proposal-accepted'), `expected human:proposal-accepted in ${kinds}`)
    assert.ok(kinds.includes('human:document-exported'), `expected human:document-exported in ${kinds}`)
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
    defaultGalleyRegistry._resetForTests()
    _resetGalleyWorkspaceForTests()
    rmSync(tmp, { recursive: true, force: true })
  }
})
