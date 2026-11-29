import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  VERSION,
  canonicalizeQuote,
  galleyInlinesToText,
  openFundusVault,
  preprocessWikiText,
  resolveFundusConfig,
  sha256Hex,
} from '../lib/core.mjs'
import { apply } from '../lib/index.js'

const TINY_WEBP_B64 = 'UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='

describe('CR-003 Wave-3 dogfood fixes (dsh-fundus@0.1.5)', () => {
  it('1. preprocessWikiText converts MediaWiki headings/indents/links/bold and verifies clean German quotes', () => {
    assert.equal(VERSION, '0.2.0')
    const wikiRaw = [
      "=== Erster Abschnitt: '''Die Einzelperson''' ===",
      '==== Artikel 109 ====',
      ':Alle Deutschen sind vor dem Gesetze gleich.',
      ':[[Mann|Männer]] und Frauen haben grundsätzlich dieselben staatsbürgerlichen Rechte.',
    ].join('\n')

    const pre = preprocessWikiText(wikiRaw)
    assert.match(pre, /^## Erster Abschnitt: Die Einzelperson$/m)
    assert.match(pre, /^### Artikel 109$/m)
    assert.doesNotMatch(pre, /:Alle|:Männer|'''/)

    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr003-wiki-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      const wikiPath = join(tmp, 'WRV_1919.wiki')
      writeFileSync(wikiPath, wikiRaw, 'utf8')
      const ing = vault.ingestFile(wikiPath, { language: 'de', citation: 'WRV Art. 109 (1919)' })
      assert.equal(ing.ok, true)

      const readSrc = vault.read({ id: ing.sourceId, includePassages: true })
      assert.equal(readSrc.passages[0].sectionHeading, 'Artikel 109')

      const pasId = readSrc.passages[0].id
      const cleanQuote =
        'Alle Deutschen sind vor dem Gesetze gleich. Männer und Frauen haben grundsätzlich dieselben staatsbürgerlichen Rechte.'
      const ver = vault.verifyQuote({
        text: cleanQuote,
        provenance: { sourceId: pasId },
      })
      assert.equal(ver.ok, true)
      assert.equal(ver.code, 'VERIFIED_EXACT')
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('2. backwards-compatible verifyQuote verifies legacy SQLite canonical_body rows containing :Männer, ===, and **Was und wo?**', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr003-legacy-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      // Ingest two normal passages, then mutate SQLite `canonical_body` + `quote_sha256` directly
      // to simulate pre-0.1.5 legacy `.wiki` and Web-Mission `**bold**` rows in `~/.ivory-tower/fundus/fundus.sqlite`!
      const ingWiki = vault.ingestText('placeholder wiki', { title: 'Legacy Wiki' })
      const pasWiki = vault.read({ id: ingWiki.sourceId, includePassages: true }).passages[0].id
      const legacyWikiCanon =
        "=== Erster Abschnitt: '''Die Einzelperson''' === ==== Artikel 109 ==== :Alle Deutschen sind vor dem Gesetze gleich. :Männer und Frauen haben grundsätzlich dieselben staatsbürgerlichen Rechte."
      const legacyWikiSha = sha256Hex(Buffer.from(legacyWikiCanon, 'utf8'))
      vault.db
        .prepare('UPDATE passages SET canonical_body = ?, quote_sha256 = ? WHERE passage_id = ?')
        .run(legacyWikiCanon, legacyWikiSha, pasWiki)

      const vWiki = vault.verifyQuote({
        text: 'Alle Deutschen sind vor dem Gesetze gleich. Männer und Frauen haben grundsätzlich dieselben staatsbürgerlichen Rechte.',
        provenance: { sourceId: pasWiki },
      })
      assert.equal(vWiki.ok, true)
      assert.equal(vWiki.code, 'VERIFIED_EXCERPT')

      const ingMission = vault.ingestText('placeholder mission', { title: 'PIK Kipppunkte' })
      const pasMission = vault.read({ id: ingMission.sourceId, includePassages: true }).passages[0].id
      const legacyMissionBody =
        '**Was und wo?** Das arktische Sommermeereis schrumpft um rund 13 Prozent pro Jahrzehnt.'
      const legacyMissionSha = sha256Hex(Buffer.from(legacyMissionBody, 'utf8'))
      vault.db
        .prepare('UPDATE passages SET body = ?, canonical_body = ?, quote_sha256 = ? WHERE passage_id = ?')
        .run(legacyMissionBody, legacyMissionBody, legacyMissionSha, pasMission)

      // Simulate `dsh-galley` parsing `**Was und wo?**` into `strong` AST nodes and `galleyInlinesToText()` stripping `**`
      const galleyParsedText = galleyInlinesToText([
        { t: 'strong', c: [{ t: 'text', v: 'Was und wo?' }] },
        { t: 'text', v: ' Das arktische Sommermeereis schrumpft um rund 13 Prozent pro Jahrzehnt.' },
      ])
      assert.equal(
        canonicalizeQuote(galleyParsedText),
        canonicalizeQuote(legacyMissionBody),
        'canonicalizeQuote must be symmetrical with galleyInlinesToText()',
      )

      const vMissionWithLegacyHash = vault.verifyQuote({
        text: galleyParsedText,
        provenance: { sourceId: pasMission, quoteSha256: legacyMissionSha },
      })
      assert.equal(vMissionWithLegacyHash.ok, true)
      assert.equal(vMissionWithLegacyHash.code, 'VERIFIED_EXACT')
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('3. multi-passage concatenation (¶1 + ¶2) referencing pas-1 resolves cleanly via parent src-* fallback', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr003-multipas-'))
    // Use maxPassageChars: 220 so ¶1 and ¶2 split into two distinct consecutive passages
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault'), maxPassageChars: 220 }))
    try {
      const p1 =
        'When in the Course of human events, it becomes necessary for one people to dissolve the political bands which have connected them with another, a decent respect to the opinions of mankind requires that they should declare the causes which impel them to the separation.'
      const p2 =
        'We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.'
      const ing = vault.ingestText(`${p1}\n\n${p2}`, {
        title: 'Declaration of Independence (1776)',
        citation: 'US Declaration of Independence, July 4, 1776',
      })
      const srcRead = vault.read({ id: ing.sourceId, includePassages: true })
      assert.equal(srcRead.passages.length, 2)
      const pas1 = srcRead.passages[0]

      // Quoting across BOTH ¶1 and ¶2 while referencing `pas1.id` (even with `pas1.quoteSha256`!) verifies via parent `src-*` fallback!
      const combined = vault.verifyQuote({
        text: `${p1}\n\n${p2}`,
        provenance: { sourceId: pas1.id, quoteSha256: pas1.quoteSha256 },
      })
      assert.equal(combined.ok, true)
      assert.equal(combined.code, 'VERIFIED_EXCERPT')

      // Real wording fabrication across ¶1 + ¶2 STILL fails with FUNDUS_QUOTE_DRIFT + helpful src-* tip!
      const fabricated = vault.verifyQuote({
        text: `${p1}\n\nWe hold these truths to be questionable and revocable by royal decree.`,
        provenance: { sourceId: pas1.id },
      })
      assert.equal(fabricated.ok, false)
      assert.equal(fabricated.code, 'FUNDUS_QUOTE_DRIFT')
      assert.match(fabricated.message, /parent src-\.\.\. ID/)
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('4. fundus_import_mission accepts both camelCase missionId and snake_case mission_id', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr003-mission-'))
    const missionsDir = join(tmp, 'missions')
    const pageDir = join(missionsDir, 'm-9f7f6fbe', 'pages', 'p-11111111')
    mkdirSync(pageDir, { recursive: true })
    writeFileSync(
      join(pageDir, 'page.json'),
      JSON.stringify({
        artifact_id: 'p-11111111',
        mission_id: 'm-9f7f6fbe',
        url: 'https://www.pik-potsdam.de/de/kippelemente',
        finalUrl: 'https://www.pik-potsdam.de/de/kippelemente',
        normalized_url: 'https://www.pik-potsdam.de/de/kippelemente',
        status: 200,
        contentType: 'text/html',
        title: 'PIK Kippelemente im Erdsystem',
        content: '**Was und wo?** Kippelemente reagieren ab kritischen Schwellenwerten nichtlinear.',
        fetchedAt: '2026-11-28T20:00:00Z',
        quality: 'full',
      }),
      'utf8',
    )

    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      const toolDesc = vault.listTailTools().find((t) => t.name === 'fundus_import_mission')
      assert.ok(toolDesc.parametersSchema.properties.mission_id, 'schema must expose snake_case mission_id')

      const stageDesc = vault.listTailTools().find((t) => t.name === 'fundus_stage_media')
      assert.match(stageDesc.description, /call galley_open first/)

      const resSnake = await vault.executeTailTool('fundus_import_mission', {
        mission_id: 'm-9f7f6fbe',
        missionsDir,
      })
      assert.equal(resSnake.ok, true)
      assert.equal(resSnake.importedMissions, 1)
      assert.equal(resSnake.importedSources, 1)

      const resCamel = await vault.executeTailTool('fundus_import_mission', {
        missionId: 'm-9f7f6fbe',
        missionsDir,
      })
      assert.equal(resCamel.ok, true)
      assert.equal(resCamel.importedMissions, 1)
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('5. HTTP op="stage_media" forwards actor="human" and host registers "src-" asset resolver on ctx.galley', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-cr003-human-stage-'))
    const vaultDir = join(tmp, 'vault')
    const routes = new Map()
    const stageCalls = []
    const resolvers = new Map()
    let providedFundus = null

    const mockGalley = {
      registerPreflight() {
        return () => {}
      },
      registerAssetResolver(prefix, fn) {
        resolvers.set(prefix, fn)
        return () => resolvers.delete(prefix)
      },
      stageMedia(input) {
        stageCalls.push(input)
        const recommendedSlot = {
          mode: input.slotMode ?? 'media-below',
          asset: { id: 'a1', path: 'assets/a1.png', alt: input.title },
        }
        return {
          ok: true,
          packetId: input.packetId ?? 'p-pkt00001',
          assetId: 'a1',
          path: 'assets/a1.png',
          mimeType: 'image/png',
          widthPx: 1,
          heightPx: 1,
          insertedBlockId: input.insertBlock ? 'b5' : null,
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
    apply({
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
    })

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
      const uploaded = await (
        await fetch(`${baseUrl}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'ingest',
            filename: 'scan.webp',
            fileBase64: TINY_WEBP_B64,
            caption: 'Scan 1787',
          }),
        })
      ).json()
      assert.equal(uploaded.ok, true)

      // Browser HTTP `stage_media` -> forwards `actor: 'human'`
      const uiStage = await (
        await fetch(`${baseUrl}/api/fundus/ingest`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'stage_media',
            sourceId: uploaded.sourceId,
            cwd: tmp,
            sessionId: 'sess-ui',
            insertBlock: true,
          }),
        })
      ).json()
      assert.equal(uiStage.ok, true)
      assert.equal(stageCalls.at(-1).actor, 'human')

      // LLM tail tool `fundus_stage_media` -> omits `'human'` (defaults to `'agent'`)
      await providedFundus.executeTailTool(
        'fundus_stage_media',
        { sourceId: uploaded.sourceId, insertBlock: true },
        { cwd: tmp, sessionId: 'sess-llm' },
      )
      assert.notEqual(stageCalls.at(-1).actor, 'human')

      // Registered `'src-'` asset resolver stages media cleanly without inserting a block!
      assert.equal(resolvers.has('src-'), true)
      const resolvedReceipt = await resolvers.get('src-')(uploaded.sourceId, {
        cwd: tmp,
        packetId: 'p-res00001',
        sessionId: 'sess-llm',
      })
      assert.equal(resolvedReceipt.ok, true)
      assert.equal(resolvedReceipt.packetId, 'p-res00001')
      assert.equal(stageCalls.at(-1).insertBlock, false)
    } finally {
      await new Promise((r) => srv.close(r))
      for (const d of effects.reverse()) if (typeof d === 'function') d()
      assert.equal(resolvers.has('src-'), false, 'resolver disposed cleanly on unload')
      rmSync(tmp, { recursive: true, force: true })
    }
  })
})
