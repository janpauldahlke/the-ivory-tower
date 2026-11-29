import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { tmpdir } from 'node:os'
import {
  MAX_PNG_BYTES,
  PNG_MAGIC,
  redactSecrets,
  writeIssueReport,
} from '../lib/core.mjs'

function makeTempDir(prefix = 'ivory-w7-') {
  return fs.mkdtempSync(path.join(tmpdir(), prefix))
}

describe('Wave-7 — resilient diagnostics + JSON secret redaction (P2-14)', () => {
  it('scrubs JSON-quoted serperApiKey values', () => {
    const dirty = '{"serperApiKey": "secret123", "ok": true}'
    const clean = redactSecrets(dirty)
    assert.doesNotMatch(clean, /secret123/)
    assert.match(clean, /"serperApiKey"\s*:\s*"\[REDACTED\]"/)
  })

  it('writes ticket.md + trajectory-tail.json even when pngBase64 exceeds 8 MB', async () => {
    const coursesRoot = makeTempDir()
    // Oversized fake PNG: magic + padding beyond MAX_PNG_BYTES
    const huge = Buffer.concat([PNG_MAGIC, Buffer.alloc(MAX_PNG_BYTES)])
    assert.ok(huge.length > MAX_PNG_BYTES)

    const result = await writeIssueReport(coursesRoot, {
      title: 'Huge screenshot still reports',
      summary: 'Organ status leaked {"serperApiKey": "secret123"}',
      pngBase64: huge.toString('base64'),
      organStatus: { serperApiKey: 'secret123', galleyMounted: true },
      now: new Date('2026-11-29T22:00:00.000Z'),
    })

    assert.equal(result.ok, true)
    assert.equal(result.screenshotSaved, false)
    assert.ok(typeof result.screenshotWarning === 'string')
    assert.equal(result.windowPngPath, null)
    assert.ok(fs.existsSync(result.ticketPath))
    assert.ok(fs.existsSync(result.trajectoryPath))
    assert.equal(fs.existsSync(path.join(result.bundleDir, 'window.png')), false)

    const ticket = fs.readFileSync(result.ticketPath, 'utf8')
    assert.match(ticket, /Huge screenshot still reports/)
    assert.match(ticket, /\*\*Screenshot note:\*\* Skipped \(PNG_TOO_LARGE:/)
    assert.doesNotMatch(ticket, /secret123/)
    assert.match(ticket, /"serperApiKey"\s*:\s*"\[REDACTED\]"/)
  })
})
