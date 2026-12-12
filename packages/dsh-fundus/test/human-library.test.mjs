import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  cleanDisplaySnippet,
  classifySourceType,
  formatHealthSummary,
  formatTagLabel,
  groupSearchRowsBySource,
  matchesTagFilter,
  matchesTypeFilter,
  openFundusVault,
  orderTagFacets,
  resolveFundusConfig,
  sortLibraryItems,
} from '../lib/core.mjs'
import { apply } from '../lib/index.js'

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

describe('Human Library — pure view-model helpers', () => {
  it('groups multiple passage hits under their parent sourceId preserving best BM25 rank', () => {
    const grouped = groupSearchRowsBySource(
      [
        {
          entryId: 'pas-111111111111',
          entryKind: 'passage',
          sourceId: 'src-aaaaaaaaaaaa',
          locator: '§1 ¶1',
          bodyOrSnippet: 'First match about [Rheinstrecke](/wiki/Rheinstrecke) in 1838.',
          rank: -4.2,
        },
        {
          entryId: 'pas-222222222222',
          entryKind: 'passage',
          sourceId: 'src-aaaaaaaaaaaa',
          locator: '§2 ¶4',
          bodyOrSnippet: 'Second match in the same article.',
          rank: -1.5,
        },
        {
          entryId: 'pas-111111111111',
          entryKind: 'passage',
          sourceId: 'src-aaaaaaaaaaaa',
          locator: '§1 ¶1',
          bodyOrSnippet: 'Duplicate passage id should not double-count.',
          rank: -4.2,
        },
        {
          entryId: 'pas-333333333333',
          entryKind: 'passage',
          sourceId: 'src-bbbbbbbbbbbb',
          locator: '§1 ¶2',
          bodyOrSnippet: 'Po und Rhein pamphlet.',
          rank: -2.0,
        },
      ],
      5,
    )

    assert.equal(grouped.size, 2)
    const srcA = grouped.get('src-aaaaaaaaaaaa')
    assert.ok(srcA)
    assert.equal(srcA.matchCount, 2)
    assert.equal(srcA.bestRank, -4.2)
    assert.equal(srcA.matchedPassages.length, 2)
    assert.equal(srcA.topSnippet, 'First match about Rheinstrecke in 1838.')
  })

  it('cleans markdown/wiki links and truncates at word boundaries', () => {
    const raw =
      '[img](/wiki/Datei:Badische_IX.jpg) Die [Rheinische Eisenbahn](/wiki/Rhein) und [[Nationalismus|deutscher Nationalismus]] waren prägend für die Industrialisierung im 19. Jahrhundert.'
    const cleaned = cleanDisplaySnippet(raw, 72)
    assert.ok(!cleaned.includes('/wiki/'))
    assert.ok(!cleaned.includes('[['))
    assert.ok(cleaned.includes('Rheinische Eisenbahn'))
    assert.ok(cleaned.includes('deutscher Nationalismus'))
    assert.ok(cleaned.endsWith('…'))
    assert.ok(cleaned.length <= 74)
  })

  it('filters tags with AND (default) and OR modes', () => {
    const tags = ['history', 'industrialization', 'rail']
    assert.equal(matchesTagFilter(tags, [], 'and'), true)
    assert.equal(matchesTagFilter(tags, ['history'], 'and'), true)
    assert.equal(matchesTagFilter(tags, ['history', 'rail'], 'and'), true)
    assert.equal(matchesTagFilter(tags, ['history', 'missing'], 'and'), false)
    assert.equal(matchesTagFilter(tags, ['history', 'missing'], 'or'), true)
    assert.equal(matchesTagFilter(tags, ['nope', 'missing'], 'or'), false)
  })

  it('classifies types and sorts by newest, title, type, and length', () => {
    assert.equal(classifySourceType('pdf'), 'documents')
    assert.equal(classifySourceType('docx'), 'documents')
    assert.equal(classifySourceType('web-mission'), 'web')
    assert.equal(classifySourceType('media'), 'images')
    assert.equal(matchesTypeFilter('web-mission', 'web'), true)
    assert.equal(matchesTypeFilter('pdf', 'web'), false)

    const items = [
      {
        kind: 'source',
        id: 'src-1',
        sourceId: 'src-1',
        sourceKind: 'web-mission',
        title: 'Zebra Web',
        citation: '',
        author: '',
        publishedDate: '',
        license: '',
        originUrl: '',
        tags: [],
        passageCount: 2,
        byteLength: 500,
        updatedAt: '2026-01-01T00:00:00Z',
        snippet: '',
      },
      {
        kind: 'source',
        id: 'src-2',
        sourceId: 'src-2',
        sourceKind: 'pdf',
        title: 'Alpha PDF',
        citation: '',
        author: '',
        publishedDate: '',
        license: '',
        originUrl: '',
        tags: [],
        passageCount: 15,
        byteLength: 12000,
        updatedAt: '2026-03-01T00:00:00Z',
        snippet: '',
      },
      {
        kind: 'media',
        id: 'src-3',
        sourceId: 'src-3',
        sourceKind: 'media',
        title: 'Middle Image',
        citation: '',
        author: '',
        publishedDate: '',
        license: '',
        originUrl: '',
        tags: [],
        passageCount: 0,
        byteLength: 40000,
        updatedAt: '2026-02-01T00:00:00Z',
        snippet: '',
      },
    ]

    assert.deepEqual(
      sortLibraryItems(items, 'newest').map((i) => i.sourceId),
      ['src-2', 'src-3', 'src-1'],
    )
    assert.deepEqual(
      sortLibraryItems(items, 'title').map((i) => i.sourceId),
      ['src-2', 'src-3', 'src-1'],
    )
    assert.deepEqual(
      sortLibraryItems(items, 'type').map((i) => i.sourceId),
      ['src-3', 'src-2', 'src-1'],
    )
    assert.deepEqual(
      sortLibraryItems(items, 'length').map((i) => i.sourceId),
      ['src-2', 'src-1', 'src-3'],
    )
  })

  it('orders tag facets pinning workspace tag first, hiding chat-attachment, and strips course: prefix for display', () => {
    const facets = orderTagFacets(
      [
        { tag: 'chat-attachment', count: 99 },
        { tag: 'general', count: 20 },
        { tag: 'course:geschichte-9b', count: 3 },
        { tag: 'rail', count: 10 },
      ],
      { activeWorkspaceTag: 'geschichte-9b', selectedTags: ['rail'] },
    )
    assert.deepEqual(
      facets.map((f) => f.tag),
      ['course:geschichte-9b', 'rail', 'general'],
    )
    assert.equal(formatTagLabel('course:geschichte-9b'), 'geschichte-9b')
    assert.equal(formatTagLabel('matter:smith-v-jones'), 'matter:smith-v-jones')
    assert.equal(formatHealthSummary({ sources: 162, media: 14 }), '162 sources · 14 images')
    assert.equal(formatHealthSummary({ sources: 1, media: 1 }), '1 source · 1 image')
  })
})

describe('Human Library — SQLite browseLibrary + HTTP /api/fundus/library & /health', () => {
  it('browses sources-first (zero pas-* spam), groups search matches, filters Type + AND/OR tags, and serves health summary', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-lib-'))
    const vault = openFundusVault(resolveFundusConfig({ vaultDir: dir }))
    try {
      // Multi-passage document (3 distinct paragraphs)
      const longDoc = [
        '# Chapter 1\n\nDie Rheinische Eisenbahn eröffnete 1838 ihre erste Strecke am Rhein.',
        '# Chapter 2\n\nSpäter wurde der Rhein zu einer zentralen Verkehrsachse für Kohle und Stahl.',
        '# Chapter 3\n\nAuch im 20. Jahrhundert blieb die Rheinstrecke bedeutend.',
      ].join('\n\n')
      vault.ingestText(
        longDoc,
        {
          title: 'Geschichte der Eisenbahn',
          tags: ['history', 'rail'],
          author: 'Archive',
        },
        'markdown',
      )

      // Web source
      vault.ingestText(
        'Responsible Scaling Policy overview for frontier model evaluations.',
        {
          title: 'Responsible Scaling Policy',
          tags: ['ai-act', 'history'],
          originUrl: 'https://example.org/rsp',
        },
        'web-mission',
      )

      // Image media
      const svgPath = join(dir, 'diagram.svg')
      writeFileSync(
        svgPath,
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80"/></svg>',
      )
      vault.tagMedia({
        filePath: svgPath,
        title: 'Railway Map',
        caption: 'Map of the Rhein railway line',
        tags: ['rail'],
      })

      // 1. Default browse: 3 sources/media only (zero pas-* rows)
      const browse = vault.browseLibrary({})
      assert.equal(browse.ok, true)
      assert.equal(browse.isSearch, false)
      assert.equal(browse.items.length, 3)
      assert.ok(browse.items.every((it) => it.id.startsWith('src-')))
      assert.ok(Array.isArray(browse.tagFacets) && browse.tagFacets.length >= 3)

      // 2. Type filters
      assert.equal(vault.browseLibrary({ type: 'documents' }).items.length, 1)
      assert.equal(vault.browseLibrary({ type: 'web' }).items.length, 1)
      assert.equal(vault.browseLibrary({ type: 'images' }).items.length, 1)

      // 3. Multi-tag AND vs OR
      const andRes = vault.browseLibrary({ tags: ['history', 'rail'], tagMode: 'and' })
      assert.equal(andRes.items.length, 1)
      assert.equal(andRes.items[0].title, 'Geschichte der Eisenbahn')

      const orRes = vault.browseLibrary({ tags: ['ai-act', 'rail'], tagMode: 'or' })
      assert.equal(orRes.items.length, 3)

      // 4. Grouped search: "rhein" hits multiple passages of Geschichte der Eisenbahn -> grouped into 1 card!
      const searchRes = vault.browseLibrary({ query: 'rhein' })
      assert.equal(searchRes.ok, true)
      assert.equal(searchRes.isSearch, true)
      const railDoc = searchRes.items.find((it) => it.title === 'Geschichte der Eisenbahn')
      assert.ok(railDoc, 'expected parent document card')
      assert.ok(railDoc.matchCount >= 2, `expected >= 2 grouped matches, got ${railDoc.matchCount}`)
      assert.ok(Array.isArray(railDoc.matchedPassages) && railDoc.matchedPassages.length >= 2)
      assert.equal(
        searchRes.items.filter((it) => it.title === 'Geschichte der Eisenbahn').length,
        1,
        'parent source must appear only once in grouped search results',
      )

      // 5. HTTP routes: /api/fundus/health summary + /api/fundus/library
      const routes = new Map()
      const mockCtx = {
        config: { fundus: { vaultDir: dir, enabled: true } },
        provide() {
          return () => {}
        },
        inject(names, fn) {
          if (names.includes('webServer')) {
            fn({
              webServer: {
                register(route) {
                  routes.set(route.path, route)
                  return () => routes.delete(route.path)
                },
              },
              effect() {},
            })
          }
        },
        effect() {},
        logger() {
          return { debug() {}, error() {} }
        },
      }
      apply(mockCtx)
      assert.ok(routes.has('/api/fundus/library'))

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
        const hRes = await fetch(`http://127.0.0.1:${port}/api/fundus/health`)
        const hJson = await hRes.json()
        assert.equal(hJson.ok, true)
        assert.equal(hJson.summary, '3 sources · 1 image')

        const lRes = await fetch(
          `http://127.0.0.1:${port}/api/fundus/library?type=documents&tags=history,rail&tagMode=and&sort=title`,
        )
        const lJson = await lRes.json()
        assert.equal(lJson.ok, true)
        assert.equal(lJson.items.length, 1)
        assert.equal(lJson.items[0].title, 'Geschichte der Eisenbahn')
      } finally {
        await new Promise((r) => server.close(r))
      }
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('Human Library — EN/DE i18n parity & domain-neutrality', () => {
  it('keeps 100% EN/DE key parity with zero hardcoded teacher/course chrome strings', () => {
    const src = readFileSync(join(pkgRoot, 'src', 'shared', 'i18n.ts'), 'utf8')
    const enBlock = src.match(/en:\s*\{([\s\S]*?)\},\s*de:/)?.[1] ?? ''
    const deBlock = src.match(/de:\s*\{([\s\S]*?)\},\s*\}\s*as const/)?.[1] ?? ''
    const extractKeys = (block) =>
      [...block.matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]).sort()

    const enKeys = extractKeys(enBlock)
    const deKeys = extractKeys(deBlock)
    assert.ok(enKeys.length >= 25)
    assert.deepEqual(enKeys, deKeys, 'EN and DE i18n keys must match 100%')
    assert.equal(/\bcourse\b|\bkurs\b/i.test(enBlock), false, 'EN chrome must stay domain-neutral')
    assert.equal(/\bcourse\b|\bkurs\b/i.test(deBlock), false, 'DE chrome must stay domain-neutral')
  })

  it('client bundle uses getSnapshot().active locale contract and /api/fundus/library', () => {
    const clientSrc = readFileSync(join(pkgRoot, 'lib', 'client.js'), 'utf8')
    assert.match(clientSrc, /getSnapshot/)
    assert.match(clientSrc, /\/api\/fundus\/library/)
    assert.match(clientSrc, /fundus-media-grid/)
    assert.match(clientSrc, /fundus-tag-mode-toggle/)
  })
})
