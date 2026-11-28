import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  resolveFundusConfig,
  canonicalizeQuote,
  computeQuoteSha256,
  galleyInlinesToText,
  chunkTextIntoPassages,
  openFundusVault,
  VERSION,
} from '../lib/core.mjs'

describe('config', () => {
  it('rejects unknown keys and validates maxPassageChars', () => {
    assert.throws(() => resolveFundusConfig({ nope: true }), /unknown key/)
    assert.throws(() => resolveFundusConfig({ maxPassageChars: 10 }), /200\.\.4000/)
    const cfg = resolveFundusConfig(
      { vaultDir: '/tmp/fundus-test-vault', maxPassageChars: 500 },
      {},
    )
    assert.equal(cfg.vaultDir, '/tmp/fundus-test-vault')
    assert.equal(cfg.maxPassageChars, 500)
    assert.equal(cfg.enabled, true)
  })

  it('expands ~/ vaultDir', () => {
    const cfg = resolveFundusConfig({ vaultDir: '~/ivory-fundus-x' }, {})
    assert.match(cfg.vaultDir, /ivory-fundus-x$/)
    assert.ok(cfg.vaultDir.startsWith('/'))
  })
})

describe('quote canonicalization & verification', () => {
  it('normalizes curly quotes, dashes, blockquotes, ellipsis', () => {
    const raw = '> “Kinder–Arbeit…”\n> more'
    const canon = canonicalizeQuote(raw)
    assert.equal(canon, '"Kinder-Arbeit..." more')
  })

  it('verifies exact, excerpt, cloze, drift, and non-fundus ids', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-q-'))
    const vault = openFundusVault({
      enabled: true,
      vaultDir: dir,
      maxPassageChars: 900,
    })
    try {
      const body =
        'The factory inspector reported that “children under nine years” worked twelve hours daily in the spinning rooms of Prussia.'
      const ingest = vault.ingestText(body, {
        title: 'Prussian Factory Report 1839',
        citation: 'Preußen 1839',
        tags: ['labor', 'prussia'],
      })
      assert.equal(ingest.ok, true)
      const pasId = vault.search({ query: 'factory inspector', limit: 1 }).hits[0].id
      const asciiBody =
        'The factory inspector reported that "children under nine years" worked twelve hours daily in the spinning rooms of Prussia.'
      const quoteSha = computeQuoteSha256(asciiBody)

      const exact = vault.verifyQuote({
        text: asciiBody,
        provenance: { sourceId: pasId, quoteSha256: quoteSha },
      })
      assert.equal(exact.code, 'VERIFIED_EXACT')
      assert.equal(exact.ok, true)

      const curly = vault.verifyQuote({
        text: body,
        provenance: { sourceId: pasId },
      })
      assert.equal(curly.ok, true)
      assert.equal(curly.code, 'VERIFIED_EXACT')

      const excerptText =
        'factory inspector reported that "children under nine years" [...] spinning rooms of Prussia.'
      const excerpt = vault.verifyQuote({
        text: excerptText,
        provenance: { sourceId: pasId },
      })
      assert.equal(excerpt.code, 'VERIFIED_EXCERPT')
      assert.equal(excerpt.ok, true)

      const cloze = galleyInlinesToText([
        { t: 'text', v: 'factory inspector reported that "children under nine years" ' },
        { t: 'cloze', hint: 'gap' },
        { t: 'text', v: ' spinning rooms of Prussia.' },
      ])
      const clozeRes = vault.verifyQuote({
        text: cloze,
        provenance: { sourceId: pasId },
      })
      assert.equal(clozeRes.ok, true)
      assert.equal(clozeRes.code, 'VERIFIED_EXCERPT')

      const drift = vault.verifyQuote({
        text: asciiBody.replace('twelve', 'twenty'),
        provenance: { sourceId: pasId },
      })
      assert.equal(drift.ok, false)
      assert.equal(drift.code, 'FUNDUS_QUOTE_DRIFT')

      const non = vault.verifyQuote({
        text: 'anything',
        provenance: { sourceId: 'textbook-p42' },
      })
      assert.equal(non.ok, true)
      assert.equal(non.code, 'NON_FUNDUS_ID')
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('chunker', () => {
  it('emits §/¶ locators and respects headings', () => {
    const md = `# Intro\n\nPara one is here.\n\nPara two is here.\n\n## Next\n\nMore prose for section two.`
    const chunks = chunkTextIntoPassages(md, { maxPassageChars: 900 })
    assert.ok(chunks.length >= 2)
    assert.match(chunks[0].locator, /^§1 ¶/)
    assert.equal(VERSION, '0.1.1')
  })
})
