import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import { apply, discoverChatAttachments, FILE_HANDLE_RE } from '../lib/index.js'
import { RegisseurStore } from '../lib/core.mjs'

function createMockCordis(extraServices = {}) {
  const effects = []
  const registeredTools = new Map()
  const guards = []
  const routes = new Map()
  const events = new Map()
  const emitted = []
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
      routes.set(route.path, route)
      return () => routes.delete(route.path)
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
    effect(fn) {
      const teardown = fn()
      if (typeof teardown === 'function') effects.push({ teardown })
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
    emit(name, payload) {
      emitted.push({ name, payload })
    },
  }

  return {
    ctx,
    events,
    emitted,
    async unload() {
      for (const { teardown } of [...effects].reverse()) {
        await teardown()
      }
      effects.length = 0
    },
  }
}

describe('W5-5 — Regisseur agent/pre-step chat attachment admission', () => {
  it('parses projected [File "..."] handles inside official attachment store', () => {
    const sha = 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899'
    const storeRoot = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-att-parse-'))
    const hostPath = path.join(storeRoot, 'attachments', 'v1', 'files', 'aa', sha, 'brief.docx')
    try {
      fs.mkdirSync(path.dirname(hostPath), { recursive: true })
      fs.writeFileSync(hostPath, 'docx-bytes')

      const text =
        `[File "brief.docx" (1200 bytes, sha256:${sha}): verbatim read-only copy saved at "${hostPath}".]`
      FILE_HANDLE_RE.lastIndex = 0
      const m = FILE_HANDLE_RE.exec(text)
      assert.ok(m)
      assert.equal(m[1], 'brief.docx')
      assert.equal(m[4], hostPath)

      const found = discoverChatAttachments({
        ctx: { get: () => undefined },
        messages: [{ role: 'user', content: [{ type: 'text', text }] }],
      })
      assert.equal(found.length, 1)
      assert.equal(found[0].filename, 'brief.docx')
      assert.equal(found[0].kind, 'file')
      assert.equal(found[0].attachmentId, sha)
    } finally {
      fs.rmSync(storeRoot, { recursive: true, force: true })
    }
  })

  it('admits file/image parts + File handles once per attachmentId, pins Brief, emits ivory:attachment-admitted, Compass line', async () => {
    const dir = fs.mkdtempSync(path.join(tmpdir(), 'regisseur-w5-5-'))
    const hostFile = path.join(dir, 'lesson.docx')
    const hostImg = path.join(dir, 'objects', 'ab', 'deadbeef')
    fs.mkdirSync(path.dirname(hostImg), { recursive: true })
    fs.writeFileSync(hostFile, 'not-parsed-here')
    fs.writeFileSync(hostImg, Buffer.from([0x89, 0x50, 0x4e, 0x47]))

    const admitCalls = []
    const fundus = {
      listTailTools: () => [],
      executeTailTool: async () => ({ ok: false }),
      getVaultDir: () => dir,
      getStats: () => ({ sources: 2, passages: 4, media: 1, blobs: 3 }),
      verifyQuote: () => ({
        ok: false,
        code: 'NON_FUNDUS_ID',
        sourceId: '',
        canonicalSha256: '',
      }),
      admitAttachment(input) {
        admitCalls.push(input)
        if (input.kind === 'image') {
          return {
            ok: true,
            attachmentId: input.attachmentId,
            filename: input.filename,
            sourceId: 'src-image000001',
            sourceKind: 'media',
            sha256: 'aa'.repeat(32),
            passageCount: 0,
            deduplicated: admitCalls.filter((c) => c.attachmentId === input.attachmentId).length > 1,
          }
        }
        if (input.filename.endsWith('.pdf') || input.attachmentId === 'scan-sha') {
          return {
            ok: false,
            code: 'FUNDUS_PDF_NO_TEXT_LAYER',
            message: 'PDF has no extractable text layer',
            attachmentId: input.attachmentId,
            filename: input.filename,
          }
        }
        return {
          ok: true,
          attachmentId: input.attachmentId,
          filename: input.filename,
          sourceId: 'src-docx00000001',
          sourceKind: 'docx',
          sha256: 'bb'.repeat(32),
          passageCount: 3,
          deduplicated: admitCalls.filter((c) => c.attachmentId === input.attachmentId).length > 1,
        }
      },
    }

    const attachments = {
      fileHostPath: (id) => (id === 'file-att-1' ? hostFile : null),
      imageHostPath: (id) => (id === 'img-att-1' ? hostImg : null),
    }

    const h = createMockCordis({ fundus, attachments })
    try {
      apply(h.ctx)
      const preStep = h.events.get('agent/pre-step')[0].listener

      const scanSha = 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc'
      const scanHost = path.join(
        dir,
        'attachments',
        'v1',
        'files',
        'cc',
        scanSha,
        'scan.pdf',
      )
      fs.mkdirSync(path.dirname(scanHost), { recursive: true })
      fs.writeFileSync(scanHost, '%PDF-no-text')
      const handleText =
        `[File "scan.pdf" (900 bytes, sha256:${scanSha}): verbatim read-only copy saved at "${scanHost}".]`

      const userMsg = {
        id: 'u-att',
        role: 'user',
        content: [
          { type: 'file', attachment: 'file-att-1', filename: 'lesson.docx' },
          {
            type: 'image',
            attachment: 'img-att-1',
            filename: 'diagram',
            mediaType: 'image/png',
          },
          { type: 'text', text: handleText },
        ],
      }

      const sessionObj = {
        id: 'sess-att',
        header: { id: 'sess-att', cwd: dir },
        surface: { nodes: [userMsg] },
      }
      const agent = { sessionId: 'sess-att', session: sessionObj }

      const d1 = await preStep(
        { agent, messages: [userMsg], turn: 1, step: 1 },
        async () => ({ kind: 'enter', messages: [userMsg] }),
      )

      assert.ok(admitCalls.length >= 3, `expected ≥3 admits, got ${admitCalls.length}`)
      assert.equal(
        admitCalls.filter((c) => c.attachmentId === 'file-att-1').length,
        1,
        'file part admitted once',
      )
      assert.equal(
        admitCalls.filter((c) => c.attachmentId === 'img-att-1').length,
        1,
        'image part admitted once',
      )
      assert.equal(
        admitCalls.filter(
          (c) =>
            c.attachmentId ===
            'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
        ).length,
        1,
        'File handle admitted once',
      )

      assert.equal(d1.messages.length, 2)
      const compass = d1.messages[1].content[0].text
      assert.match(compass, /Studio Compass/)
      assert.match(compass, /Human attached "lesson\.docx" → admitted to Fundus as src-docx00000001/)
      assert.match(compass, /Human attached image "diagram" → archived in Fundus as src-image000001/)
      assert.match(compass, /Fundus intake rejected \(FUNDUS_PDF_NO_TEXT_LAYER/)

      const admittedEvents = h.emitted.filter((e) => e.name === 'ivory:attachment-admitted')
      assert.ok(admittedEvents.length >= 3)
      for (const ev of admittedEvents) {
        assert.equal(ev.payload.actor, 'human')
        assert.equal(ev.payload.sessionId, 'sess-att')
        assert.ok(typeof ev.payload.timestamp === 'string')
      }
      assert.ok(admittedEvents.some((e) => e.payload.ok && e.payload.sourceId === 'src-docx00000001'))
      assert.ok(admittedEvents.some((e) => e.payload.ok && e.payload.sourceKind === 'media'))
      assert.ok(
        admittedEvents.some(
          (e) => !e.payload.ok && e.payload.errorCode === 'FUNDUS_PDF_NO_TEXT_LAYER',
        ),
      )

      const store = new RegisseurStore(dir)
      const brief = store.getSession('sess-att').brief
      assert.ok(brief.pinnedRefs.includes('src-docx00000001'))
      assert.ok(brief.pinnedRefs.includes('src-image000001'))

      // Second pre-step: same attachments must NOT re-admit
      const before = admitCalls.length
      const d2 = await preStep(
        { agent, messages: [userMsg], turn: 1, step: 2 },
        async () => ({ kind: 'enter', messages: [] }),
      )
      assert.equal(admitCalls.length, before, 'attachmentIds processed at most once')
      // Steady-state: no compass splice when brief/mode unchanged and no new admits
      assert.equal(d2.messages.length, 0)
    } finally {
      await h.unload()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
