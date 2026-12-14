import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { describe, it } from 'node:test'
import { openFundusVault, resolveFundusConfig } from '../lib/core.mjs'
import { apply } from '../lib/index.js'

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const TINY_PNG_2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

function makeMockReq(method, url, body) {
  const payload = body === undefined ? '' : JSON.stringify(body)
  const req = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : [])
  req.method = method
  req.url = url
  req.headers = { 'content-type': 'application/json' }
  return req
}

function makeMockRes() {
  const out = { statusCode: 200, headers: {}, body: '', json: null }
  let resolveDone
  const done = new Promise((r) => {
    resolveDone = r
  })
  return {
    out,
    done,
    writeHead(code, headers) {
      out.statusCode = code
      out.headers = headers ?? {}
    },
    end(chunk) {
      if (chunk) out.body += chunk.toString('utf8')
      try {
        out.json = JSON.parse(out.body)
      } catch {
        out.json = null
      }
      resolveDone()
    },
  }
}

describe('CR-IVT-01: Fundus zero-history local-first vision auto-tagger & no-vision fallback', () => {
  it('autoTagMediaBatch tags sequentially, indexes into FTS5, skips already tagged, and fails open per item', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-vision-core-'))
    try {
      const vault = openFundusVault(resolveFundusConfig({ vaultDir: dir }))
      const img1 = vault.ingestBuffer({ bytes: TINY_PNG, filename: 'IMG_0001.png' })
      const img2 = vault.ingestBuffer({ bytes: TINY_PNG_2, filename: 'IMG_0002.png' })
      assert.equal(img1.ok, true)
      assert.equal(img2.ok, true)
      assert.equal(vault.listUntaggedMedia().length, 2)

      let calls = 0
      const res = await vault.autoTagMediaBatch({
        adapter: {
          id: 'test-vision',
          async describeMedia(input) {
            calls += 1
            if (calls === 2) {
              throw new Error('simulated corrupt frame')
            }
            assert.ok(Buffer.isBuffer(input.bytes))
            return {
              description: 'Warm espresso cup on a wooden cafe table',
              ocrText: 'SMALL TALK CAFE',
              suggestedTags: ['cafe', 'coffee', 'table'],
              model: 'llama-local:qwen3.8-vl',
            }
          },
        },
      })

      assert.equal(res.ok, true)
      assert.equal(res.total, 2)
      assert.equal(res.tagged, 1)
      assert.equal(res.failed, 1)
      assert.equal(res.errors.length, 1)

      // Tagged image is immediately searchable via FTS5 with 0 vision tokens
      const hits = vault.search({ query: 'espresso', kind: 'media' })
      assert.equal(hits.hits.length, 1)
      assert.match(String(hits.hits[0].title), /Warm espresso cup/i)

      // Idempotent: already-tagged image is skipped on repeat
      assert.equal(vault.listUntaggedMedia().length, 1)
      vault.close()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('host wires local-first vision discovery, 0-history 1-image llm.stream calls, and Tier-3 manual update when no vision exists', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-vision-host-'))
    try {
      const routes = new Map()
      const disposers = []
      const streamCalls = []

      const llmWithLocalVision = {
        listProviders() {
          return [
            {
              id: 'openrouter',
              async listModels() {
                return [
                  {
                    provider: 'openrouter',
                    model: 'anthropic/claude-opus-5.5',
                    label: 'Opus',
                    inputModalities: ['text', 'image'],
                  },
                ]
              },
            },
            {
              id: 'llama-local',
              baseUrl: 'http://127.0.0.1:8080/v1',
              async listModels() {
                return [
                  {
                    provider: 'llama-local',
                    model: 'qwen3.8-27b-vl',
                    label: 'Qwen3.8 VL (Local)',
                    inputModalities: ['text', 'image'],
                  },
                ]
              },
            },
          ]
        },
        stream(opts) {
          streamCalls.push(opts)
          return (async function* () {
            yield {
              type: 'text-delta',
              delta: JSON.stringify({
                description: 'Sunny terrace at SmallTalkCafe with guests',
                ocrText: 'MENU',
                tags: ['terrace', 'cafe'],
              }),
            }
          })()
        },
      }

      const attachmentsSvc = {
        async saveImage(input) {
          return { attachmentId: 'sha256:test', mediaType: input.mediaType, width: 1, height: 1 }
        },
      }

      const webServer = {
        register(r) {
          routes.set(r.path, r.handler)
          return () => routes.delete(r.path)
        },
      }

      let currentLlm = llmWithLocalVision
      const makeCtx = () => ({
        get(key) {
          if (key === 'webServer') return webServer
          if (key === 'llm') return currentLlm
          if (key === 'attachments') return attachmentsSvc
          return undefined
        },
        inject(deps, cb) {
          const svc = deps[0] === 'webServer' ? webServer : deps[0] === 'llm' ? currentLlm : deps[0] === 'attachments' ? attachmentsSvc : undefined
          if (svc) cb({ ...makeCtx(), [deps[0]]: svc })
        },
        effect(fn) {
          const d = fn()
          if (typeof d === 'function') disposers.push(d)
        },
        provide() {
          return () => {}
        },
      })

      apply(makeCtx(), { vaultDir: dir })

      // Ingest 1 image via HTTP
      const resIng = makeMockRes()
      routes.get('/api/fundus/ingest')(
        makeMockReq('POST', '/api/fundus/ingest', {
          op: 'ingest',
          filename: 'IMG_9999.png',
          fileBase64: TINY_PNG.toString('base64'),
        }),
        resIng,
      )
      await resIng.done
      assert.equal(resIng.out.statusCode, 200)
      const sourceId = resIng.out.json.sourceId

      // 1. GET /api/fundus/vision/status detects Tier 1 (local) and prefers llama-local over openrouter
      const resStatus = makeMockRes()
      routes.get('/api/fundus/vision/status')(
        makeMockReq('GET', '/api/fundus/vision/status'),
        resStatus,
      )
      await resStatus.done
      assert.equal(resStatus.out.statusCode, 200)
      assert.equal(resStatus.out.json.tier, 'local')
      assert.equal(resStatus.out.json.preferredLocal.provider, 'llama-local')
      assert.equal(resStatus.out.json.untaggedCount, 1)

      // 2. POST /api/fundus/media/auto-tag invokes local Qwen with 0 history, 0 tools, 1 image
      const resTag = makeMockRes()
      routes.get('/api/fundus/media/auto-tag')(
        makeMockReq('POST', '/api/fundus/media/auto-tag', {}),
        resTag,
      )
      await resTag.done
      assert.equal(resTag.out.statusCode, 200)
      assert.equal(resTag.out.json.tagged, 1)
      assert.equal(streamCalls.length, 1)
      assert.equal(streamCalls[0].provider, 'llama-local')
      assert.equal(streamCalls[0].messages.length, 1)
      assert.equal(streamCalls[0].tools, undefined)

      // 3. Tier 3 (manual metadata update) works regardless of vision availability
      const resManual = makeMockRes()
      routes.get('/api/fundus/media/update')(
        makeMockReq('POST', '/api/fundus/media/update', {
          sourceId,
          title: 'SmallTalkCafe Terrace',
          caption: 'Manual human caption for the terrace photo',
          tags: ['terrace', 'manual-tag'],
        }),
        resManual,
      )
      await resManual.done
      assert.equal(resManual.out.statusCode, 200)
      assert.equal(resManual.out.json.ok, true)

      for (const d of disposers) d()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('gracefully reports tier="none" when no vision model is configured', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-no-vision-'))
    try {
      const routes = new Map()
      const disposers = []
      const textOnlyLlm = {
        async listModels() {
          return [{ provider: 'openrouter', model: 'deepseek/deepseek-r1', inputModalities: ['text'] }]
        },
      }
      const webServer = {
        register(r) {
          routes.set(r.path, r.handler)
          return () => routes.delete(r.path)
        },
      }
      const makeCtx = () => ({
        get(key) {
          if (key === 'webServer') return webServer
          if (key === 'llm') return textOnlyLlm
          return undefined
        },
        inject(deps, cb) {
          const svc = deps[0] === 'webServer' ? webServer : deps[0] === 'llm' ? textOnlyLlm : undefined
          if (svc) cb({ ...makeCtx(), [deps[0]]: svc })
        },
        effect(fn) {
          const d = fn()
          if (typeof d === 'function') disposers.push(d)
        },
        provide() {
          return () => {}
        },
      })

      apply(makeCtx(), { vaultDir: dir })

      const resStatus = makeMockRes()
      routes.get('/api/fundus/vision/status')(
        makeMockReq('GET', '/api/fundus/vision/status'),
        resStatus,
      )
      await resStatus.done
      assert.equal(resStatus.out.statusCode, 200)
      assert.equal(resStatus.out.json.tier, 'none')
      assert.deepEqual(resStatus.out.json.models, [])

      const resAuto = makeMockRes()
      routes.get('/api/fundus/media/auto-tag')(
        makeMockReq('POST', '/api/fundus/media/auto-tag', {}),
        resAuto,
      )
      await resAuto.done
      assert.equal(resAuto.out.statusCode, 400)
      assert.equal(resAuto.out.json.code, 'NO_VISION_MODEL')

      for (const d of disposers) d()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
