/**
 * dsh-fundus — Slice D.2: 1-click Passage -> Galley insertion seam gate.
 *
 * Verifies:
 *  1. POST /api/fundus/ingest with `op: "insert_passage"` resolves `pas-*`, forwards
 *     `title`, verbatim `body`, `quoteSha256`, `citation`, `locator`, and `actor: "human"`
 *     to `galley.insertBlock`.
 *  2. The resulting `source_text` block passes `vault.checkQuotes(...)` with zero drift warnings.
 *  3. `NO_ACTIVE_PACKET` from `galley.insertBlock` propagates cleanly as HTTP 400.
 *  4. EN/DE i18n key parity holds and client bundle includes `insert_passage`.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openFundusVault, resolveFundusConfig } from '../lib/core.mjs'
import { apply } from '../lib/index.js'

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

async function withServer(routes, fn) {
  const server = createServer((req, res) => {
    const path = (req.url || '/').split('?')[0]
    const route = routes.get(path)
    if (!route) {
      res.writeHead(404)
      res.end('missing')
      return
    }
    void Promise.resolve(route.handler(req, res))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const { port } = server.address()
  try {
    await fn(port)
  } finally {
    await new Promise((r) => server.close(r))
  }
}

describe('1-click Passage -> Galley insertion seam (Slice D.2)', () => {
  it('POST /api/fundus/ingest op=insert_passage forwards verbatim provenance + actor=human and passes checkQuotes with zero drift', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-insert-pas-'))
    const vaultDir = join(tmp, 'vault')
    const routes = new Map()
    const effects = []
    const insertCalls = []
    let nextInsertResponse = null

    const fakeGalley = {
      registerPreflight: () => () => {},
      registerAssetResolver: () => () => {},
      registerPassageResolver: () => () => {},
      getStore: () => ({}),
      insertBlock(input) {
        insertCalls.push(input)
        if (nextInsertResponse) return nextInsertResponse
        return {
          ok: true,
          packetId: 'p-doc01',
          sheetId: 's1',
          blockId: 'b7',
          rev: 4,
        }
      },
    }

    const fakeCtx = {
      galley: fakeGalley,
      webServer: {
        register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        },
      },
      provide: () => () => {},
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') effects.push(d)
      },
      logger: () => ({ debug() {}, error() {} }),
    }

    apply(fakeCtx, { vaultDir })
    try {
      // Seed a source in the same vault via a short-lived handle, then verify via HTTP
      const seedVault = openFundusVault(resolveFundusConfig({ vaultDir }))
      let pasId
      try {
        const ing = seedVault.ingestText(
          'The court held that fundamental rights constitute an objective order of values applicable across all areas of law.',
          {
            title: 'Landmark Constitutional Ruling',
            citation: 'Constitutional Court, Vol. 7, p. 198',
          },
        )
        assert.equal(ing.ok, true)
        const hits = seedVault.search({ query: 'objective order of values', kind: 'passage' })
        assert.ok(hits.hits.length >= 1)
        pasId = hits.hits[0].id
      } finally {
        seedVault.close()
      }

      await withServer(routes, async (port) => {
        const res = await fetch(`http://127.0.0.1:${port}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'insert_passage',
            passageId: pasId,
            cwd: tmp,
            sessionId: 'sess-lib-1',
          }),
        })
        assert.equal(res.status, 200)
        const json = await res.json()
        assert.equal(json.ok, true)
        assert.equal(json.passageId, pasId)
        assert.equal(json.packetId, 'p-doc01')
        assert.equal(json.sheetId, 's1')
        assert.equal(json.blockId, 'b7')
        assert.equal(json.rev, 4)

        assert.equal(insertCalls.length, 1)
        const call = insertCalls[0]
        assert.equal(call.cwd, tmp)
        assert.equal(call.sessionId, 'sess-lib-1')
        assert.equal(call.actor, 'human')
        assert.equal(call.block.type, 'source_text')
        assert.equal(call.block.title, 'Landmark Constitutional Ruling')
        assert.ok(Array.isArray(call.block.body), 'source_text body must be literal Inline[]')
        assert.ok(
          call.block.body.every((n) => n.t === 'text' || n.t === 'newline'),
          'verbatim source_text inlines must stay literal text/newline (no cloze/math misparse)',
        )
        const flatText = call.block.body
          .map((n) => (n.t === 'newline' ? '\n' : n.v))
          .join('')
        assert.match(flatText, /objective order of values/)
        assert.equal(call.block.provenance.sourceId, pasId)
        assert.match(call.block.provenance.quoteSha256, /^[0-9a-f]{64}$/)
        assert.equal(call.block.provenance.citation, 'Constitutional Court, Vol. 7, p. 198')
        assert.ok(call.block.provenance.locator)

        // Verify checkQuotes returns ZERO warnings for the inserted literal Inline[] block
        const checkVault = openFundusVault(resolveFundusConfig({ vaultDir }))
        try {
          const fakePacket = {
            id: 'p-doc01',
            sheetOrder: ['s1'],
            sheets: {
              s1: {
                id: 's1',
                title: 'Document',
                blocks: [
                  {
                    id: 'b7',
                    type: 'source_text',
                    body: call.block.body,
                    provenance: call.block.provenance,
                  },
                ],
              },
            },
          }
          const warnings = checkVault.checkQuotes(fakePacket, tmp)
          assert.deepEqual(warnings, [])
        } finally {
          checkVault.close()
        }

        // Regression: verbatim passage with literal `$10 ... $20`, `{{braces}}`, and newlines
        // must stay literal text/newline nodes (never parsed as math/cloze) and pass checkQuotes.
        const specialVault = openFundusVault(resolveFundusConfig({ vaultDir }))
        let specialPasId
        try {
          specialVault.ingestText(
            'Line one cites fees from $10 to $20 under {{clause_4}}.\nLine two keeps \\*literal\\* stars intact.',
            { title: 'Tariff Schedule 1894', citation: 'Archive Box 12' },
          )
          const sh = specialVault.search({ query: 'Tariff Schedule 1894', kind: 'passage' })
          specialPasId = sh.hits[0].id
        } finally {
          specialVault.close()
        }
        const spRes = await fetch(`http://127.0.0.1:${port}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'insert_passage',
            passageId: specialPasId,
            cwd: tmp,
            sessionId: 'sess-lib-1',
          }),
        })
        assert.equal(spRes.status, 200)
        const spCall = insertCalls[insertCalls.length - 1]
        assert.ok(Array.isArray(spCall.block.body))
        assert.ok(spCall.block.body.every((n) => n.t === 'text' || n.t === 'newline'))
        assert.ok(spCall.block.body.some((n) => n.t === 'newline'))
        const verifySpecial = openFundusVault(resolveFundusConfig({ vaultDir }))
        try {
          const w = verifySpecial.checkQuotes(
            {
              id: 'p-doc01',
              sheetOrder: ['s1'],
              sheets: {
                s1: {
                  id: 's1',
                  title: 'Document',
                  blocks: [
                    {
                      id: 'b8',
                      type: 'source_text',
                      body: spCall.block.body,
                      provenance: spCall.block.provenance,
                    },
                  ],
                },
              },
            },
            tmp,
          )
          assert.deepEqual(w, [])
        } finally {
          verifySpecial.close()
        }

        // Verify NO_ACTIVE_PACKET propagates cleanly as HTTP 400
        nextInsertResponse = {
          ok: false,
          code: 'NO_ACTIVE_PACKET',
          message: 'no active Galley packet for this session',
        }
        const noDocRes = await fetch(`http://127.0.0.1:${port}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'insert_passage',
            passageId: pasId,
            cwd: tmp,
            sessionId: 'sess-empty',
          }),
        })
        assert.equal(noDocRes.status, 400)
        const noDocJson = await noDocRes.json()
        assert.equal(noDocJson.ok, false)
        assert.equal(noDocJson.code, 'NO_ACTIVE_PACKET')
      })
    } finally {
      for (const d of effects) {
        try {
          d()
        } catch {
          /* ignore */
        }
      }
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('maintains 100% EN/DE i18n key parity and ships insert_passage in client bundle', () => {
    const src = readFileSync(join(pkgRoot, 'src', 'shared', 'i18n.ts'), 'utf8')
    const enBlock = src.match(/en:\s*\{([\s\S]*?)\},\s*de:/)?.[1] ?? ''
    const deBlock = src.match(/de:\s*\{([\s\S]*?)\},\s*\}\s*as const/)?.[1] ?? ''
    const extractKeys = (block) =>
      [...block.matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]).sort()

    const enKeys = extractKeys(enBlock)
    const deKeys = extractKeys(deBlock)
    assert.deepEqual(enKeys, deKeys)
    assert.ok(enKeys.includes('insertedQuoteNotice'))
    assert.ok(deKeys.includes('insertedQuoteNotice'))
    assert.ok(enKeys.includes('noActiveDocNotice'))
    assert.ok(deKeys.includes('noActiveDocNotice'))

    const bundle = readFileSync(join(pkgRoot, 'lib', 'client.js'), 'utf8')
    assert.ok(bundle.includes('insert_passage'), 'client bundle must wire op: insert_passage')
    assert.ok(
      bundle.includes('fundus-insert-passage-'),
      'client bundle must render + Insert passage buttons',
    )
  })
})
