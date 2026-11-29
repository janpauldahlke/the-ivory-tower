import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openFundusVault } from '../lib/core.mjs'

const TOPICS = [
  'industrial labor',
  'river navigation',
  'medieval charter',
  'energy prices',
  'cartography',
  'urban sanitation',
  'school reform',
  'textile mills',
  'canal building',
  'public health',
]

function makeCorpus(nSources, passagesPerSource) {
  const items = []
  for (let i = 0; i < nSources; i++) {
    const topic = TOPICS[i % TOPICS.length]
    const paras = []
    for (let p = 0; p < passagesPerSource; p++) {
      paras.push(
        `Source ${i} passage ${p} about ${topic}. ` +
          `Detailed archival note ${i}-${p}: inspectors recorded wages, hours, and schooling gaps across districts. ` +
          `Further context mentions seasonal flooding, tariff debates, and parish registers for cross-checking claims.`,
      )
    }
    items.push({
      title: `${topic} dossier ${i}`,
      content: paras.join('\n\n'),
      tags: [topic.split(' ')[0], `era-${i % 5}`],
      citation: `Corpus ${i}`,
      language: i % 2 === 0 ? 'en' : 'de',
    })
  }
  return { sources: items }
}

describe('scale + dedup', () => {
  it('ingests 60+ sources / 600+ passages with idempotent re-ingest and fast BM25', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-scale-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 400 })
    try {
      const pack = makeCorpus(60, 10)
      const first = vault.ingestJsonPack(JSON.stringify(pack))
      assert.equal(first.ok, true)
      assert.ok(first.ingestedSources >= 60)
      assert.ok(first.totalPassages >= 600)

      const stats1 = vault.getStats()
      assert.equal(stats1.sources, first.ingestedSources)
      assert.ok(stats1.passages >= 600)
      assert.equal(stats1.blobs, stats1.sources)

      const second = vault.ingestJsonPack(JSON.stringify(pack))
      assert.equal(second.ok, true)
      const stats2 = vault.getStats()
      assert.equal(stats2.sources, stats1.sources)
      assert.equal(stats2.passages, stats1.passages)
      assert.equal(stats2.blobs, stats1.blobs)
      assert.ok(second.deduplicatedBlobs >= 60)

      const t0 = performance.now()
      const res = vault.search({ query: 'textile mills inspectors wages', limit: 8 })
      const ms = performance.now() - t0
      assert.equal(res.ok, true)
      assert.ok(res.hits.length >= 1)
      assert.ok(ms < 25, `BM25 took ${ms.toFixed(2)}ms`)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
