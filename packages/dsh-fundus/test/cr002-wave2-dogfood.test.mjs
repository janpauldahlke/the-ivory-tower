import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import vm from 'node:vm'
import { openFundusVault, resolveFundusConfig } from '../lib/core.mjs'
import { apply } from '../lib/index.js'

const TINY_WEBP_B64 = 'UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
const TINY_WEBP_BUF = Buffer.from(TINY_WEBP_B64, 'base64')

describe('CR-002 Wave-2 dogfood polish (dsh-fundus@0.1.4)', () => {
  it('ingests .wiki and .csv plain-text files and returns byKind + vaultStats on ingestDirectory', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr002-dir-'))
    const vaultDir = join(tmp, 'vault')
    const srcDir = join(tmp, 'teacher-folder')
    mkdirSync(srcDir, { recursive: true })
    writeFileSync(join(srcDir, 'Paulskirche_1848.wiki'), '== Verfassung ==\nDie Grundrechte des deutschen Volkes wurden im Dezember 1848 verkündet.')
    writeFileSync(join(srcDir, 'Wahlergebnisse.csv'), 'Partei,Stimmen\nSPD,37.9\nZentrum,19.7\nDDP,18.5')
    writeFileSync(join(srcDir, 'karte.webp'), TINY_WEBP_BUF)

    const vault = openFundusVault(resolveFundusConfig({ vaultDir }))
    try {
      const receipt = vault.ingestDirectory(srcDir)
      assert.equal(receipt.ok, true)
      assert.equal(receipt.ingestedSources, 3)
      assert.equal(receipt.skippedFiles, 0)
      assert.deepEqual(receipt.byKind, { documents: 2, media: 1 })
      assert.deepEqual(receipt.vaultStats, {
        sources: 3,
        passages: 2,
        media: 1,
        blobs: 3,
      })
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('returns accurate totalMatches, returnedCount, hasMore, and vaultStats when > 25 media exist', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr002-search-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      for (let i = 1; i <= 30; i++) {
        const svg = Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${10 + i}" height="20"><text>${i}</text></svg>`,
          'utf8',
        )
        const r = vault.ingestBuffer({
          bytes: svg,
          filename: `diagram-${i}.svg`,
          caption: `Historical diagram number ${i}`,
        })
        assert.equal(r.ok, true)
      }
      const res = vault.search({ query: '*', kind: 'media', limit: 25 })
      assert.equal(res.ok, true)
      assert.equal(res.returnedCount, 25)
      assert.equal(res.hasMore, true)
      assert.equal(res.totalMatches, 30)
      assert.equal(res.vaultStats.media, 30)
      assert.equal(res.hits.length, 25)
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('includes computedQuoteSha256 on FUNDUS_HASH_MISMATCH, tolerates outer "..." excerpt quotes, and exposes blobSha256 on read(src-*)', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr002-quotes-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      const ing = vault.ingestText(
        'Die Würde des Menschen ist unantastbar. Sie zu achten und zu schützen ist Verpflichtung aller staatlichen Gewalt.',
        { title: 'Art. 1 GG', citation: 'GG Art. 1 Abs. 1' },
      )
      assert.equal(ing.ok, true)
      const srcRead = vault.read({ id: ing.sourceId, includePassages: true })
      assert.equal(srcRead.ok, true)
      assert.equal(srcRead.blobSha256, srcRead.sha256)
      const pasId = srcRead.passages[0].id

      // Outer German/ASCII quote wrapper on excerpt succeeds without quoteSha256
      const wrapped = vault.verifyQuote({
        text: '„Die Würde des Menschen ist unantastbar.“',
        provenance: { sourceId: pasId },
      })
      assert.equal(wrapped.ok, true)
      assert.equal(wrapped.code, 'VERIFIED_EXCERPT')

      // Wrong quoteSha256 surfaces computedQuoteSha256 for self-healing
      const mismatch = vault.verifyQuote({
        text: 'Die Würde des Menschen ist unantastbar.',
        provenance: { sourceId: pasId, quoteSha256: '0000000000000000000000000000000000000000000000000000000000000000' },
      })
      assert.equal(mismatch.ok, false)
      assert.equal(mismatch.code, 'FUNDUS_HASH_MISMATCH')
      assert.match(mismatch.message, /computedQuoteSha256="[0-9a-f]{64}"/)
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('stages media via fundus_stage_media (primary stageMedia + addAsset fallback) and supports base64 HTTP upload', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr002-stage-'))
    const vaultDir = join(tmp, 'vault')
    const routes = new Map()
    let providedFundus = null
    let preflightFn = null
    const stageCalls = []

    const mockGalley = {
      registerPreflight(_id, fn) {
        preflightFn = fn
        return () => {}
      },
      stageMedia(input) {
        stageCalls.push(input)
        const recommendedSlot = {
          mode: input.slotMode ?? 'media-below',
          asset: { id: 'a1', path: 'assets/a1.png', alt: input.title },
        }
        return {
          ok: true,
          packetId: 'p-testpkt1',
          assetId: 'a1',
          path: 'assets/a1.png',
          mimeType: 'image/png',
          widthPx: 1,
          heightPx: 1,
          insertedBlockId: input.insertBlock ? 'b3' : null,
          recommendedSlot,
          recommendedBlock: {
            type: 'prose',
            body: input.caption ?? input.title,
            slot: recommendedSlot,
            provenance: input.provenance,
          },
        }
      },
      getStore() {
        return { listAnnotations: () => [] }
      },
    }

    const effects = []
    const ctx = {
      config: { fundus: { vaultDir, enabled: true } },
      provide(_name, svc) {
        providedFundus = svc
        return () => {}
      },
      inject(names, fn) {
        const inner = {
          effect(cb) {
            effects.push(cb())
          },
          galley: names.includes('galley') ? mockGalley : undefined,
          webServer: names.includes('webServer')
            ? {
                register(r) {
                  routes.set(r.path, r)
                  return () => routes.delete(r.path)
                },
              }
            : undefined,
        }
        if (names.every((n) => inner[n])) fn(inner)
      },
      effect(cb) {
        effects.push(cb())
      },
    }

    apply(ctx)
    assert.ok(providedFundus)

    const srv = createServer((req, res) => {
      const p = (req.url || '/').split('?')[0]
      const r = routes.get(p)
      if (!r) {
        res.writeHead(404)
        res.end()
        return
      }
      void Promise.resolve(r.handler(req, res))
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', r))
    const baseUrl = `http://127.0.0.1:${srv.address().port}`

    try {
      // 1. Browser base64 upload of WebP + .wiki via POST /api/fundus/ingest
      const upMedia = await (
        await fetch(`${baseUrl}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'ingest',
            filename: 'karikatur-1848.webp',
            fileBase64: `data:image/webp;base64,${TINY_WEBP_B64}`,
            caption: 'Zeitgenössische Karikatur 1848',
            attribution: 'Historisches Museum Frankfurt',
          }),
        })
      ).json()
      assert.equal(upMedia.ok, true)
      assert.equal(upMedia.kind, 'media')
      assert.match(upMedia.sourceId, /^src-[0-9a-f]{12}$/)

      const upWiki = await (
        await fetch(`${baseUrl}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'ingest',
            filename: 'Märzrevolution.wiki',
            fileBase64: Buffer.from('Die Märzrevolution 1848 erfasste den Deutschen Bund.', 'utf8').toString('base64'),
          }),
        })
      ).json()
      assert.equal(upWiki.ok, true)
      assert.equal(upWiki.passageCount, 1)

      // 2. HTTP op === 'stage_media' forwards cwd/sessionId & insertBlock to ctx.galley.stageMedia
      const stagedRes = await (
        await fetch(`${baseUrl}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'stage_media',
            sourceId: upMedia.sourceId,
            cwd: tmp,
            sessionId: 'sess-99',
            slotMode: 'media-right',
            insertBlock: true,
          }),
        })
      ).json()
      assert.equal(stagedRes.ok, true)
      assert.equal(stagedRes.packetId, 'p-testpkt1')
      assert.equal(stagedRes.assetId, 'a1')
      assert.equal(stagedRes.insertedBlockId, 'b3')
      assert.equal(stagedRes.recommendedSlot.mode, 'media-right')
      assert.equal(stageCalls.length, 1)
      assert.equal(stageCalls[0].cwd, tmp)
      assert.equal(stageCalls[0].sessionId, 'sess-99')
      assert.equal(stageCalls[0].insertBlock, true)

      // 3. Verify preflight checkQuotes allows staged media provenance on prose block (0 false quote-drift errors!)
      assert.ok(preflightFn)
      const pfWarnings = preflightFn(
        {
          id: 'p-testpkt1',
          sheetOrder: ['s1'],
          sheets: {
            s1: {
              id: 's1',
              title: 'Sheet',
              blocks: [
                {
                  id: 'b3',
                  type: 'prose',
                  body: [{ t: 'text', v: stagedRes.recommendedBlock.body }],
                  provenance: stagedRes.recommendedBlock.provenance,
                },
              ],
            },
          },
        },
        tmp,
      )
      assert.deepEqual(pfWarnings, [])

      // 4. Test addAsset fallback when stageMedia is absent
      delete mockGalley.stageMedia
      const addedAssets = []
      mockGalley.getStore = () => ({
        getActivePacket: () => 'p-fallback1',
        load: () => ({ id: 'p-fallback1', sheetOrder: ['s1'], sheets: {}, assets: {}, nextAssetSeq: 2 }),
        addAsset(pid, meta, bytes) {
          addedAssets.push({ pid, meta, len: bytes.length })
          return meta
        },
      })
      const fbRes = await providedFundus.executeTailTool('fundus_stage_media', {
        sourceId: upMedia.sourceId,
      })
      assert.equal(fbRes.ok, true)
      assert.equal(fbRes.packetId, 'p-fallback1')
      assert.equal(fbRes.assetId, 'a2')
      assert.equal(addedAssets.length, 1)
    } finally {
      await new Promise((r) => srv.close(r))
      for (const d of effects.reverse()) if (typeof d === 'function') d()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('executes lib/client.js cleanly in a VM sandbox and registers FundusPane with import, dialog lightbox, and chat ref', () => {
    const src = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
    assert.match(src, /fundus-import-toggle/)
    assert.match(src, /dsh-fundus-dialog/)
    assert.match(src, /stage_media/)
    assert.match(src, /\[Source /)

    let loaded = null
    const sandbox = {
      window: {
        __ModuleLoader__: {
          load(def) {
            loaded = def
          },
        },
      },
      globalThis: {},
    }
    sandbox.globalThis = sandbox.window
    vm.runInNewContext(src, sandbox)
    assert.ok(loaded && loaded.id === 'dsh-fundus' && typeof loaded.factory === 'function')
  })
})
