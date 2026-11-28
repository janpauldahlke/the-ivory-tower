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

  it('recalls compound-word substrings when FTS tokenization misses mid-token hits', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-compound-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      vault.ingestText(
        'Der Industriestrompreis stieg im Vergleich zum Vorjahr deutlich an.',
        { title: 'Strommarkt', tags: ['energy'], language: 'de' },
      )
      vault.ingestText(
        'Das Eisenbahnnetz verband die Industrieregionen mit den Häfen.',
        { title: 'Verkehr', tags: ['rail'], language: 'de' },
      )
      const strom = vault.search({ query: 'Strompreis', limit: 5 })
      assert.equal(strom.ok, true)
      assert.ok(
        strom.hits.some((h) => String(h.snippet ?? h.title ?? '').includes('Industriestrompreis')),
        'Strompreis should find Industriestrompreis via substring fallback',
      )
      const rail = vault.search({ query: 'Eisenbahn', limit: 5 })
      assert.equal(rail.ok, true)
      assert.ok(
        rail.hits.some((h) => String(h.snippet ?? h.title ?? '').includes('Eisenbahnnetz')),
        'Eisenbahn should find Eisenbahnnetz via substring fallback',
      )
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

  it('skips .dsh/junk in messy directories, resolves exec.cwd, parses frontmatter, auto-tags folders/courses, and deduplicates kind=source', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-messy-'))
    const courseDir = join(dir, 'course-g9b')
    const subDir = join(courseDir, 'Geschichte 9b - Industrialisierung & Soziale Frage')
    const hiddenMissionChunkDir = join(courseDir, '.dsh', 'web-missions', 'm-12345678', 'pages', 'p-11112222', 'chunks')
    mkdirSync(subDir, { recursive: true })
    mkdirSync(hiddenMissionChunkDir, { recursive: true })

    writeFileSync(
      join(courseDir, '.ivory-course.json'),
      JSON.stringify({ version: 1, slug: 'geschichte-9b', title: 'Geschichte 9b' }),
    )
    writeFileSync(join(courseDir, 'AGENTS.md'), '# internal rules — must be skipped\n')
    writeFileSync(join(courseDir, 'STATUS.md'), '# status — must be skipped\n')
    writeFileSync(join(courseDir, '~$Entwurf.docx.tmp'), 'lock stub')
    writeFileSync(join(courseDir, 'leer.txt'), '   \n  ')
    writeFileSync(join(hiddenMissionChunkDir, '032.md'), 'Internal mission chunk that must NOT leak via directory walk!')

    const longSource = [
      '---',
      'title: "Preußisches Regulativ (1839)"',
      'author: "Friedrich Wilhelm III."',
      'license: "PD"',
      'tags: [kinderarbeit, preussen]',
      '---',
      '# § 1 Altersgrenze',
      'Vor zurückgelegtem neunten Lebensjahre darf niemand in einer Fabrik oder bei Berg-, Hütten- und Pochwerken zu einer regelmäßigen Beschäftigung angenommen werden.',
      '',
      '# § 2 Schulpflicht und Arbeitszeit',
      'Junge Leute, welche das sechzehnte Lebensjahr noch nicht zurückgelegt haben, dürfen in diesen Anstalten nicht über zehn Stunden täglich beschäftigt werden.',
    ].join('\n')
    writeFileSync(join(subDir, 'regulativ_1839.md'), `${longSource}\n${longSource}\n${longSource}`)

    const vault = openFundusVault({ enabled: true, vaultDir: join(dir, 'vault'), maxPassageChars: 260 })
    try {
      // Relative filePath "." resolved against exec.cwd = courseDir!
      const ingestRes = await vault.executeTailTool(
        'fundus_ingest',
        { filePath: '.' },
        { cwd: courseDir },
      )
      assert.equal(ingestRes.ok, true)
      assert.equal(ingestRes.ingestedSources, 1)
      assert.ok(ingestRes.totalPassages >= 2)
      assert.ok(ingestRes.skippedFiles >= 4)

      // Hidden .dsh chunk and AGENTS.md never leaked into vault
      const leakCheck = vault.search({ query: 'Internal mission chunk', limit: 5 })
      assert.equal(leakCheck.hits.length, 0)

      // Frontmatter title + course tag + subfolder tag applied automatically
      const byCourseTag = vault.search({ query: 'Fabrik Beschäftigung', tag: 'course:geschichte-9b', limit: 10 })
      assert.ok(byCourseTag.hits.length >= 2)
      assert.equal(byCourseTag.hits[0].title, 'Preußisches Regulativ (1839)')
      assert.equal(byCourseTag.hits[0].license, 'PD')
      assert.ok(byCourseTag.hits[0].tags.includes('kinderarbeit'))
      assert.ok(byCourseTag.hits[0].tags.includes('geschichte-9b'))

      // kind: 'source' deduplicates multi-passage document into 1 source hit
      const sourceHits = vault.search({ query: 'Fabrik Beschäftigung', kind: 'source', limit: 10 })
      assert.equal(sourceHits.hits.length, 1)
      assert.equal(sourceHits.hits[0].kind, 'source')
      assert.ok(sourceHits.hits[0].passageCount >= 2)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
