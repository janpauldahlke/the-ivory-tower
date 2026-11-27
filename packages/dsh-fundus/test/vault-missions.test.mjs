import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openFundusVault } from '../lib/core.mjs'

function writeMissionStore(root) {
  const mid = 'm-deadbeef'
  const missionDir = join(root, mid, 'pages')
  mkdirSync(join(missionDir, 'p-11111111'), { recursive: true })
  mkdirSync(join(missionDir, 'p-22222222'), { recursive: true })
  mkdirSync(join(missionDir, 'p-33333333'), { recursive: true })
  writeFileSync(
    join(root, 'index.json'),
    JSON.stringify([{ mission_id: mid, status: 'completed' }]),
  )
  writeFileSync(
    join(missionDir, 'p-11111111', 'page.json'),
    JSON.stringify({
      artifact_id: 'p-11111111',
      mission_id: mid,
      url: 'https://example.org/full',
      finalUrl: 'https://example.org/full',
      normalized_url: 'https://example.org/full',
      status: 200,
      contentType: 'text/html',
      title: 'Full page on Kinderarbeit in Preußen 1839',
      content:
        'Preußen: Kinder-Arbeit (1839) wurde von Fabrikinspektoren dokumentiert. Lange Schichten prägten den Alltag der Kinder in Spinnereien.',
      fetchedAt: '2025-01-01T00:00:00Z',
      quality: 'full',
    }),
  )
  writeFileSync(
    join(missionDir, 'p-22222222', 'page.json'),
    JSON.stringify({
      artifact_id: 'p-22222222',
      mission_id: mid,
      url: 'https://example.org/thin',
      finalUrl: 'https://example.org/thin',
      normalized_url: 'https://example.org/thin',
      status: 200,
      contentType: 'text/html',
      title: 'Thin',
      content: 'short',
      fetchedAt: '2025-01-01T00:00:00Z',
      quality: 'thin',
    }),
  )
  writeFileSync(
    join(missionDir, 'p-33333333', 'page.json'),
    JSON.stringify({
      artifact_id: 'p-33333333',
      mission_id: mid,
      url: 'https://example.org/blocked',
      finalUrl: 'https://example.org/blocked',
      normalized_url: 'https://example.org/blocked',
      status: 403,
      contentType: 'text/html',
      title: 'Blocked',
      content: 'login wall content that looks long enough but is blocked quality',
      fetchedAt: '2025-01-01T00:00:00Z',
      quality: 'blocked',
    }),
  )
  return mid
}

describe('vault FTS5 + missions', () => {
  it('handles punctuated German queries and ranks relevant passage first', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-fts-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      vault.ingestText(
        'Preußen: Kinder-Arbeit (1839) wurde systematisch erfasst. Fabriken in Schlesien beschäftigten Kinder.',
        { title: 'Kinderarbeit 1839', tags: ['labor'], language: 'de' },
      )
      vault.ingestText('Unrelated gardening tips for balcony tomatoes in summer.', {
        title: 'Garden',
        tags: ['garden'],
      })
      const q = 'Preußen: Kinder-Arbeit (1839)?'
      const res = vault.search({ query: q, limit: 5 })
      assert.equal(res.ok, true)
      assert.ok(res.hits.length >= 1)
      assert.match(res.hits[0].title, /Kinderarbeit|Preußen|1839/i)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('imports only quality=full mission pages and reports skippedNonFull', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-mis-'))
    const missions = join(dir, 'missions')
    mkdirSync(missions, { recursive: true })
    writeMissionStore(missions)
    const vault = openFundusVault({ enabled: true, vaultDir: join(dir, 'vault'), maxPassageChars: 900 })
    try {
      const res = vault.importMission({
        missionId: 'm-deadbeef',
        missionsDir: missions,
      })
      assert.equal(res.ok, true)
      assert.equal(res.importedSources, 1)
      assert.equal(res.skippedNonFull, 2)
      assert.ok(res.importedPassages >= 1)

      const again = vault.importMission({
        missionId: 'm-deadbeef',
        missionsDir: missions,
      })
      assert.equal(again.importedSources, 1)
      assert.equal(vault.getStats().sources, 1)

      const del = vault.deleteSource(res.sourceIds[0])
      assert.equal(del.ok, true)
      assert.equal(del.blobDeleted, true)
      assert.equal(vault.getStats().sources, 0)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
