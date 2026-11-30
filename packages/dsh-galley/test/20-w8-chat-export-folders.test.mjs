/**
 * Wave-8 (#W8-EXPORTS-1): Per-Chat Export Subfolders & Read-Back Integrity.
 *
 * Verifies:
 *   1. Agent `galley_export` extracts the real `session/title` event from `exec.agent.session`
 *      (preferring provider/user title over Turn-1 fallback), writing deliverables into
 *      `<cwd>/galley-exports/<chat-folder>/<slug>.<ext>`.
 *   2. Once locked to a real chat title, later chat renames keep exporting to the same folder
 *      (never splitting one chat's deliverables across two folders).
 *   3. Two distinct chats in the same course with identical titles ("Klausur") never collide:
 *      the second chat gets a deterministic `-<shortId>` folder suffix.
 *   4. UI `POST /api/galley/export` (`sessionTitle`), `GET /api/galley/download`, `read` on disk,
 *      `onGalleyAction` (Morgue `document-exported`), and `ctx.galley.getSessionExportFolder`
 *      all read/verify the nested `galley-exports/<chat-folder>/...` path cleanly.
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
  getStoreForCwd,
} from '../lib/galley-core.mjs'
import { registerGalleyTools } from '../lib/index.js'

function makeSessionExec({ id, cwd, events }) {
  return {
    agent: {
      session: {
        id,
        header: { id, cwd },
        surface: { nodes: [0, 8] },
        eventAt(seq) {
          return events[seq]
        },
      },
    },
  }
}

test('#W8-EXPORTS-1: agent & UI exports isolate deliverables per chat title while keeping download, read & Morgue green', async () => {
  const ws = mkdtempSync(join(tmpdir(), 'galley-w8-exports-'))
  try {
    _resetGalleyWorkspaceForTests()
    const registered = new Map()
    const ctx = {
      tools: {
        register(def) {
          registered.set(def.name, def)
          return () => registered.delete(def.name)
        },
      },
    }
    registerGalleyTools(ctx)

    // Chat 1: Turn-1 fallback title at seq 14, upgraded LLM title at seq 16 (exact dsh@0.2.2-rc.5 wire shape)
    const chat1Events = []
    chat1Events[14] = {
      seq: 14,
      type: 'session/title',
      data: { title: 'hey, ich bin nicht so', source: { kind: 'fallback' } },
    }
    chat1Events[16] = {
      seq: 16,
      type: 'session/title',
      data: {
        title: 'Deutsch 13 — Todesfuge Klausur',
        source: { kind: 'provider', provider: 'session-title-first-prompt-llm' },
      },
    }
    const exec1 = makeSessionExec({
      id: 'session-69d8eed7-282b-4f71',
      cwd: ws,
      events: chat1Events,
    })

    const opened1 = await registered.get('galley_open').execute(
      { template: 'generic', title: 'Todesfuge Klausurvorbereitung', locale: 'de' },
      exec1,
    )
    assert.equal(opened1.ok, true)

    const exp1 = await registered.get('galley_export').execute({ format: 'pdf' }, exec1)
    assert.equal(exp1.ok, true)
    assert.equal(
      exp1.files[0].path,
      'galley-exports/deutsch-13-todesfuge-klausur/todesfuge-klausurvorbereitung.pdf',
    )
    const pdfOnDisk = readFileSync(join(ws, exp1.files[0].path))
    assert.equal(pdfOnDisk.subarray(0, 5).toString('utf8'), '%PDF-')

    // Later rename on Chat 1 must NOT split subsequent exports into a second folder
    chat1Events[25] = {
      seq: 25,
      type: 'session/title',
      data: { title: 'Umbenannter Chat Titel', source: { kind: 'user' } },
    }
    const exp1Docx = await registered.get('galley_export').execute({ format: 'docx' }, exec1)
    assert.equal(exp1Docx.ok, true)
    assert.equal(
      exp1Docx.files[0].path,
      'galley-exports/deutsch-13-todesfuge-klausur/todesfuge-klausurvorbereitung.docx',
    )
    assert.ok(existsSync(join(ws, exp1Docx.files[0].path)))

    // Chat 2 & Chat 3 with identical title ("Klausur") in the same course -> deterministic disambiguation
    const makeSimpleTitleEvents = (title) => {
      const ev = []
      ev[2] = { seq: 2, type: 'session/title', data: { title, source: { kind: 'provider' } } }
      return ev
    }
    const exec2 = makeSessionExec({
      id: 'session-aaa111-first',
      cwd: ws,
      events: makeSimpleTitleEvents('Klausur'),
    })
    const exec3 = makeSessionExec({
      id: 'session-bbb222-second',
      cwd: ws,
      events: makeSimpleTitleEvents('Klausur'),
    })

    await registered.get('galley_open').execute({ template: 'generic', title: 'Bogen A' }, exec2)
    await registered.get('galley_open').execute({ template: 'generic', title: 'Bogen B' }, exec3)

    const exp2 = await registered.get('galley_export').execute({ format: 'md' }, exec2)
    const exp3 = await registered.get('galley_export').execute({ format: 'md' }, exec3)
    assert.equal(exp2.files[0].path, 'galley-exports/klausur/bogen-a.md')
    assert.equal(exp3.files[0].path, 'galley-exports/klausur-bbb222/bogen-b.md')

    // Verify ctx.galley.getSessionExportFolder + HTTP UI export + GET /api/galley/download + Morgue seam
    const cordisGalley = defaultGalleyRegistry.toCordisService()
    assert.equal(
      cordisGalley.getSessionExportFolder(ws, 'session-69d8eed7-282b-4f71'),
      'deutsch-13-todesfuge-klausur',
    )

    const morgueEvents = []
    const dispatch = createGalleyHttpDispatcher({
      registry: defaultGalleyRegistry,
      onGalleyAction: (ev) => morgueEvents.push(ev),
      getDepsForCwd: async (c) => {
        const { store, root, cwd } = getStoreForCwd(c ?? ws)
        return { root, cwd, deps: { store, cwd, registry: defaultGalleyRegistry } }
      },
    })

    const srv = http.createServer(async (req, res) => {
      if (!(await dispatch(req, res))) {
        res.writeHead(404)
        res.end()
      }
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', r))
    const { port } = srv.address()
    try {
      // Download nested PDF written by Chat 1
      const dlRes = await fetch(
        `http://127.0.0.1:${port}/api/galley/download?cwd=${encodeURIComponent(ws)}&path=${encodeURIComponent(exp1.files[0].path)}`,
      )
      assert.equal(dlRes.status, 200)
      const dlBytes = Buffer.from(await dlRes.arrayBuffer())
      assert.equal(dlBytes.length, pdfOnDisk.length)

      // UI export on a fresh chat session passing sessionTitle
      const uiSid = 'session-ui-999'
      cordisGalley.setSessionPacketId(ws, uiSid, opened1.packetId)
      const uiExpRes = await fetch(`http://127.0.0.1:${port}/api/galley/export`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          cwd: ws,
          sessionId: uiSid,
          sessionTitle: 'Lyrik Einheit — Übungsblatt',
          format: 'md',
        }),
      })
      assert.equal(uiExpRes.status, 200)
      const uiExpJson = await uiExpRes.json()
      assert.equal(
        uiExpJson.files[0].path,
        'galley-exports/lyrik-einheit-uebungsblatt/todesfuge-klausurvorbereitung.md',
      )
      assert.equal(morgueEvents.length, 1)
      assert.equal(morgueEvents[0].kind, 'document-exported')
      assert.equal(
        morgueEvents[0].files[0].path,
        'galley-exports/lyrik-einheit-uebungsblatt/todesfuge-klausurvorbereitung.md',
      )
    } finally {
      await new Promise((r) => srv.close(r))
    }
  } finally {
    rmSync(ws, { recursive: true, force: true })
  }
})
