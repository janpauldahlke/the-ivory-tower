import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openFundusVault, resolveFundusConfig } from '../lib/core.mjs'
import { apply } from '../lib/index.js'

describe('Sprint 2 Mac Provenance Bridge (S1 + S2 + S4)', () => {
  it('S2: FUNDUS_HASH_MISMATCH removes self-certification hint and suggests passageId hydration', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-s2-s2-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: join(tmp, 'vault') }))
    try {
      const ing = vault.ingestText(
        'We delivered strong double-digit growth in Q2 2025 across all regions and categories.',
        { title: 'adidas Q2 2025 PR', citation: 'adidas AG (2025)' },
      )
      assert.equal(ing.ok, true)
      const hit = vault.search({ query: 'double-digit', kind: 'passage' })
      assert.ok(hit.hits.length >= 1)
      const pasId = hit.hits[0].id

      const bad = vault.verifyQuote({
        text: 'We delivered strong double-digit growth in Q2 2025 across all regions and categories.',
        provenance: {
          sourceId: pasId,
          quoteSha256: '0000000000000000000000000000000000000000000000000000000000000000',
        },
      })
      assert.equal(bad.ok, false)
      assert.equal(bad.code, 'FUNDUS_HASH_MISMATCH')
      assert.doesNotMatch(bad.message, /set provenance\.quoteSha256 to/i)
      assert.match(bad.message, /passageId/i)
      assert.match(bad.message, /computedQuoteSha256="[0-9a-f]{64}"/)
    } finally {
      vault.close()
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('S4 + S1: importMission returns importedMap (p-... -> src-*/pas-*) and host registers pas- passage resolver on ctx.galley', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fundus-s2-s4-'))
    const missionsDir = join(tmp, '.dsh', 'web-missions')
    const pageDir = join(missionsDir, 'm-test01', 'pages', 'p-a0af8aef')
    mkdirSync(pageDir, { recursive: true })
    writeFileSync(
      join(pageDir, 'page.json'),
      JSON.stringify({
        artifact_id: 'p-a0af8aef',
        mission_id: 'm-test01',
        url: 'https://company.adidas.com/pr-q2-2025',
        finalUrl: 'https://company.adidas.com/pr-q2-2025',
        normalized_url: 'https://company.adidas.com/pr-q2-2025',
        status: 200,
        contentType: 'text/html',
        title: 'adidas Q2 2025 Results',
        fetchedAt: '2025-07-30T08:00:00Z',
        quality: 'full',
        content: 'Currency-neutral revenues grew 12 percent in Q2 2025, driven by strong brand momentum.',
      }),
      'utf8',
    )

    const registeredPassageResolvers = []
    const fakeGalley = {
      registerPreflight: () => () => {},
      registerAssetResolver: () => () => {},
      registerPassageResolver: (prefix, fn) => {
        registeredPassageResolvers.push({ prefix, fn })
        return () => {}
      },
      getStore: () => ({}),
    }

    const effects = []
    let providedFundus = null
    const fakeCtx = {
      galley: fakeGalley,
      provide(key, val) {
        if (key === 'fundus') providedFundus = val
        return () => {}
      },
      effect(fn) {
        effects.push(fn)
      },
    }

    apply(fakeCtx, { vaultDir: join(tmp, 'vault') })
    try {
      assert.ok(providedFundus, 'fundus service must be provided')
      assert.equal(registeredPassageResolvers.length, 1)
      assert.equal(registeredPassageResolvers[0].prefix, 'pas-')

      const imported = await providedFundus.executeTailTool('fundus_import_mission', {
        missionId: 'm-test01',
        missionsDir,
      })
      assert.equal(imported.ok, true)
      assert.ok(Array.isArray(imported.importedMap))
      assert.equal(imported.importedMap.length, 1)
      assert.equal(imported.importedMap[0].artifactId, 'p-a0af8aef')
      assert.equal(imported.importedMap[0].missionId, 'm-test01')
      assert.match(imported.importedMap[0].sourceId, /^src-/)
      assert.ok(imported.importedMap[0].passageIds.length >= 1)

      const pasId = imported.importedMap[0].passageIds[0]
      const resolved = await registeredPassageResolvers[0].fn(pasId, { cwd: tmp, packetId: 'p-1' })
      assert.ok(resolved)
      assert.equal(resolved.passageId, pasId)
      assert.equal(resolved.sourceId, imported.importedMap[0].sourceId)
      assert.match(resolved.body, /Currency-neutral revenues grew 12 percent/)
      assert.match(resolved.quoteSha256, /^[0-9a-f]{64}$/)
    } finally {
      for (const ef of effects) {
        try {
          const cleanup = ef()
          if (typeof cleanup === 'function') cleanup()
        } catch {
          /* ignore */
        }
      }
      rmSync(tmp, { recursive: true, force: true })
    }
  })
})
