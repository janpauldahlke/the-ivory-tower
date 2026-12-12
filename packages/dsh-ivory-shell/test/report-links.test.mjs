import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SUPPORT_EMAIL,
  GITHUB_NEW_ISSUE_URL,
  MAX_REPORT_LINK_CHARS,
  scrubReportText,
  buildGithubIssueUrl,
  buildPlainReportText,
  buildSupportMailtoUrl,
} from '../lib/core.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

describe('Track C Tier 1 — Pure browser-safe report link helpers', () => {
  it('exports expected constants', () => {
    assert.equal(SUPPORT_EMAIL, 'support@the-ivory-tower.app')
    assert.equal(
      GITHUB_NEW_ISSUE_URL,
      'https://github.com/janpauldahlke/the-ivory-tower/issues/new',
    )
    assert.equal(MAX_REPORT_LINK_CHARS, 1800)
  })

  it('scrubReportText redacts sk- keys, Bearer tokens, api_key, .env, .credentials.yaml, and JSON serperApiKey', () => {
    const raw = [
      'key=sk-proj-AbCdEf1234567890',
      'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
      'api_key=super_secret_token_99',
      'loaded .env and .credentials.yaml from home',
      '{"serperApiKey": "serper_live_987654321", "ok": true}',
      'OPENAI_API_KEY=sk_live_000011112222',
    ].join('\n')

    const scrubbed = scrubReportText(raw)
    assert.doesNotMatch(scrubbed, /sk-proj-AbCdEf1234567890/)
    assert.doesNotMatch(scrubbed, /eyJhbGciOiJIUzI1NiJ9/)
    assert.doesNotMatch(scrubbed, /super_secret_token_99/)
    assert.doesNotMatch(scrubbed, /\.env\b/)
    assert.doesNotMatch(scrubbed, /\.credentials\.yaml/)
    assert.doesNotMatch(scrubbed, /serper_live_987654321/)
    assert.doesNotMatch(scrubbed, /sk_live_000011112222/)
    assert.match(scrubbed, /"serperApiKey": "\[REDACTED\]"/)
    assert.match(scrubbed, /"ok": true/)
  })

  it('buildGithubIssueUrl produces a valid, scrubbed, pre-filled GitHub issue URL', () => {
    const urlStr = buildGithubIssueUrl({
      title: 'PDF export stalled with sk-secret12345678',
      summary: 'Clicked export with Bearer abcdef1234567890 and {"serperApiKey": "my-serper-key"}',
      stepsToReproduce: '1. Open course\n2. Click export',
      appVersion: '0.2.2',
      platform: 'darwin',
      arch: 'arm64',
      bundleName: 'issue-2026-12-12T10-00-00-000Z-pdf-export',
    })

    assert.ok(urlStr.startsWith(`${GITHUB_NEW_ISSUE_URL}?`))
    assert.ok(urlStr.length <= MAX_REPORT_LINK_CHARS)

    const parsed = new URL(urlStr)
    const title = parsed.searchParams.get('title') ?? ''
    const body = parsed.searchParams.get('body') ?? ''

    assert.match(title, /PDF export stalled with \[REDACTED\]/)
    assert.doesNotMatch(title, /sk-secret12345678/)
    assert.doesNotMatch(body, /abcdef1234567890/)
    assert.doesNotMatch(body, /my-serper-key/)
    assert.match(body, /Version: 0\.2\.2/)
    assert.match(body, /Platform: darwin \(arm64\)/)
    assert.match(body, /## Steps to reproduce/)
    assert.match(body, /_diagnostics\/issue-2026-12-12T10-00-00-000Z-pdf-export/)
  })

  it('buildSupportMailtoUrl produces a valid, scrubbed, properly encoded mailto URL', () => {
    const urlStr = buildSupportMailtoUrl({
      title: 'Crash on start',
      summary: 'Token Bearer topsecret987654321 leaked in log; {"serperApiKey": "xyz987654"}',
      appVersion: '0.2.2',
      platform: 'linux',
      arch: 'x64',
      bundleName: 'issue-2026-12-12-crash',
    })

    assert.ok(urlStr.startsWith(`mailto:${SUPPORT_EMAIL}?`))
    assert.ok(urlStr.length <= MAX_REPORT_LINK_CHARS)
    assert.doesNotMatch(urlStr, /\s/, 'mailto URL must contain no raw whitespace')

    const parsed = new URL(urlStr)
    assert.equal(parsed.protocol, 'mailto:')
    assert.equal(parsed.pathname, SUPPORT_EMAIL)
    const subject = parsed.searchParams.get('subject') ?? ''
    const body = parsed.searchParams.get('body') ?? ''

    assert.equal(subject, '[Ivory Tower] Crash on start')
    assert.doesNotMatch(body, /topsecret987654321/)
    assert.doesNotMatch(body, /xyz987654/)
    assert.match(body, /Platform: linux \(x64\)/)
    assert.match(body, /_diagnostics\/issue-2026-12-12-crash/)

    const plain = buildPlainReportText({
      title: 'Crash on start',
      summary: 'Token Bearer topsecret987654321 leaked',
      platform: 'linux',
      arch: 'x64',
      bundleName: 'issue-2026-12-12-crash',
    })
    assert.match(plain, /^To: support@the-ivory-tower\.app\nSubject: \[Ivory Tower\] Crash on start/)
    assert.doesNotMatch(plain, /topsecret987654321/)
  })

  it('strictly enforces <= 1800 char cap even on huge ASCII and multi-byte Unicode inputs', () => {
    const hugeAscii = 'A'.repeat(10_000)
    const hugeUnicode = 'ÄÖÜß — Prüfungsentwurf 📄 '.repeat(800)

    const ghAscii = buildGithubIssueUrl({
      title: 'T'.repeat(500),
      summary: hugeAscii,
      stepsToReproduce: hugeAscii,
      appVersion: '0.2.2',
      platform: 'win32',
      arch: 'x64',
      bundleName: 'issue-huge-ascii',
    })
    assert.ok(ghAscii.length <= MAX_REPORT_LINK_CHARS, `ghAscii length=${ghAscii.length}`)
    assert.doesNotThrow(() => new URL(ghAscii))

    const ghUnicode = buildGithubIssueUrl({
      title: 'Ü'.repeat(300),
      summary: hugeUnicode,
      stepsToReproduce: hugeUnicode,
    })
    assert.ok(ghUnicode.length <= MAX_REPORT_LINK_CHARS, `ghUnicode length=${ghUnicode.length}`)
    assert.doesNotThrow(() => new URL(ghUnicode))

    const mailAscii = buildSupportMailtoUrl({
      title: 'M'.repeat(500),
      summary: hugeAscii,
      stepsToReproduce: hugeAscii,
    })
    assert.ok(mailAscii.length <= MAX_REPORT_LINK_CHARS, `mailAscii length=${mailAscii.length}`)
    assert.doesNotThrow(() => new URL(mailAscii))

    const mailUnicode = buildSupportMailtoUrl({
      title: 'Ö'.repeat(300),
      summary: hugeUnicode,
      stepsToReproduce: hugeUnicode,
    })
    assert.ok(mailUnicode.length <= MAX_REPORT_LINK_CHARS, `mailUnicode length=${mailUnicode.length}`)
    assert.doesNotThrow(() => new URL(mailUnicode))

    // Surrogate-pair stress: pure emoji body where every odd UTF-16 index splits a surrogate pair
    const emojiMail = buildSupportMailtoUrl({
      title: '🏛'.repeat(100),
      summary: '🏛'.repeat(600),
    })
    assert.ok(emojiMail.length <= MAX_REPORT_LINK_CHARS, `emojiMail length=${emojiMail.length}`)
    assert.doesNotThrow(() => new URL(emojiMail))
  })

  it('keeps reportLinks.ts 100% browser-safe and compiled lib/client.js free of node:* or position: fixed', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'core', 'reportLinks.ts'), 'utf8')
    assert.doesNotMatch(src, /from\s+['"]node:/, 'reportLinks.ts must have zero node:* imports')

    const clientBundle = fs.readFileSync(path.join(ROOT, 'lib', 'client.js'), 'utf8')
    assert.doesNotMatch(
      clientBundle,
      /require\(["']node:/,
      'lib/client.js must contain zero Node built-in requires',
    )
    assert.doesNotMatch(
      clientBundle,
      /position:\s*['"]?fixed/i,
      'lib/client.js must contain zero position: fixed',
    )
  })
})
