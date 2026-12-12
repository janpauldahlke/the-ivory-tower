/**
 * Pre-release RED-team regression gate: verifies the ACTUAL staged `dsh-cache-pilot`
 * bundle about to be packaged into Ivory Tower Desktop never breaks compaction on
 * non-reasoning models (`reasoningEfforts: false` / `reasoning: undefined`, e.g.,
 * `pauline-compact`, standard OpenRouter/Ollama chat models) or reasoning models
 * that do not declare `'low'`.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const STAGED_CACHE_PILOT = resolve(
  __dirname,
  '../.staged/studio-seed/profiles/web/node_modules/dsh-cache-pilot/lib/index.js',
)

function makeMockRes() {
  let statusCode = 0
  let body = ''
  return {
    writeHead(code) {
      statusCode = code
    },
    end(chunk) {
      body = chunk ? String(chunk) : ''
    },
    get result() {
      return { statusCode, json: body ? JSON.parse(body) : null }
    },
  }
}

function makeMockReq(method, url) {
  const req = Readable.from([])
  req.method = method
  req.url = url
  return req
}

describe('pre-release staged compaction contract (dsh-cache-pilot)', () => {
  it('never injects unsupported reasoningEffort on non-reasoning or custom-effort compaction models', async () => {
    assert.ok(
      existsSync(STAGED_CACHE_PILOT),
      `Staged dsh-cache-pilot bundle missing at ${STAGED_CACHE_PILOT} — run stage:runtime first`,
    )

    const { apply } = await import(pathToFileURL(STAGED_CACHE_PILOT).href)
    const tmp = mkdtempSync(join(tmpdir(), 'ivory-compaction-contract-'))
    const prevDir = process.env.DSH_CACHE_PILOT_DIR
    const prevNoSync = process.env.DSH_CACHE_PILOT_NO_AUTO_SYNC
    process.env.DSH_CACHE_PILOT_DIR = join(tmp, 'vault')
    process.env.DSH_CACHE_PILOT_NO_AUTO_SYNC = '1'

    try {
      const routes = new Map()
      const listeners = new Map()
      const disposers = []
      const executedCalls = []

      const catalog = {
        'pauline-compact:qwen3.6:27b': {
          provider: 'pauline-compact',
          id: 'qwen3.6:27b',
          name: 'Qwen 3.8 27B compact',
          context: { contextWindow: 116_072 },
          // reasoningEfforts: false -> reasoning is undefined
        },
        'pauline:qwen3.6:27b': {
          provider: 'pauline',
          id: 'qwen3.6:27b',
          name: 'Qwen 3.8 27B',
          context: { contextWindow: 131_072 },
          reasoning: {
            efforts: [
              { id: 'off', name: 'Off' },
              { id: 'low', name: 'Low' },
              { id: 'medium', name: 'Medium' },
              { id: 'high', name: 'High' },
            ],
            defaultEffort: 'medium',
          },
        },
        'openrouter:openai/gpt-4o': {
          provider: 'openrouter',
          id: 'openai/gpt-4o',
          name: 'GPT-4o (non-reasoning)',
          context: { contextWindow: 128_000 },
        },
        'openrouter:reasoning-no-low': {
          provider: 'openrouter',
          id: 'reasoning-no-low',
          name: 'Reasoning Without Low',
          context: { contextWindow: 200_000 },
          reasoning: {
            efforts: [
              { id: 'medium', name: 'Medium' },
              { id: 'high', name: 'High' },
            ],
            defaultEffort: 'high',
          },
        },
      }

      // Mirrors DSH packages/llm/llm/src/index.ts resolveCallWithInfo() validation
      function validateAgainstDshLlm(opts) {
        const info = catalog[`${opts.provider}:${opts.model}`]
        assert.ok(info, `unknown test model ${opts.provider}:${opts.model}`)
        if (info.reasoning === undefined) {
          if (opts.reasoningEffort !== undefined) {
            throw new Error(
              `UNSUPPORTED_REASONING_EFFORT: provider "${opts.provider}" model "${opts.model}" does not support reasoning effort "${opts.reasoningEffort}"`,
            )
          }
        } else if (opts.reasoningEffort !== undefined) {
          const ok = info.reasoning.efforts.some((e) => e.id === opts.reasoningEffort)
          if (!ok) {
            throw new Error(
              `UNSUPPORTED_REASONING_EFFORT: provider "${opts.provider}" model "${opts.model}" does not support reasoning effort "${opts.reasoningEffort}"`,
            )
          }
        }
      }

      const llmSvc = {
        listProviders: () => [
          { id: 'pauline', name: 'Pauline' },
          { id: 'pauline-compact', name: 'Pauline Compaction' },
          { id: 'openrouter', name: 'OpenRouter' },
        ],
        listModels: (provider) =>
          Object.values(catalog)
            .filter((m) => m.provider === provider)
            .map(({ provider: p, id, name }) => ({ provider: p, id, name })),
        resolveModelInfo: async (provider, model) => catalog[`${provider}:${model}`],
        stream(opts) {
          const fn = listeners.get('llm/stream')
          return fn.call(llmSvc, opts, () => {
            validateAgainstDshLlm(opts)
            executedCalls.push(opts)
            return (async function* () {
              yield { type: 'done' }
            })()
          })
        },
      }

      const webServerSvc = {
        register(route) {
          routes.set(route.path, route.handler)
          return () => routes.delete(route.path)
        },
      }

      const makeCtx = () => ({
        config: { uiMode: 'headless' },
        logger: () => ({ debug() {}, info() {}, warn() {}, error() {} }),
        get(key) {
          if (key === 'llm') return llmSvc
          if (key === 'webServer') return webServerSvc
          if (key === 'config') return this.config
          return undefined
        },
        effect(fn) {
          const d = fn()
          disposers.push(d)
          return d
        },
        inject(_deps, cb) {
          cb(makeCtx())
          return () => {}
        },
        on(event, fn) {
          listeners.set(event, fn)
          return () => listeners.delete(event)
        },
      })

      apply(makeCtx())

      // Trigger GET /state to ensure resolveModelInfo has populated all callable models
      const stateRes = makeMockRes()
      await routes.get('/api/cache-pilot/state')(
        makeMockReq('GET', '/api/cache-pilot/state'),
        stateRes,
      )
      assert.equal(stateRes.result.statusCode, 200)

      // 1. Non-reasoning pauline-compact (the exact v0.3.0 regression!)
      llmSvc.stream(
        Object.freeze({
          purpose: 'compaction',
          provider: 'pauline-compact',
          model: 'qwen3.6:27b',
          messages: Object.freeze([]),
        }),
      )
      assert.equal(executedCalls.at(-1)?.reasoningEffort, undefined)

      // 2. Non-reasoning OpenRouter model (e.g. gpt-4o)
      llmSvc.stream(
        Object.freeze({
          purpose: 'compaction',
          provider: 'openrouter',
          model: 'openai/gpt-4o',
          messages: Object.freeze([]),
        }),
      )
      assert.equal(executedCalls.at(-1)?.reasoningEffort, undefined)

      // 3. Reasoning model supporting 'off' -> pinned to 'off' (zero thinking!)
      llmSvc.stream(
        Object.freeze({
          purpose: 'compaction',
          provider: 'pauline',
          model: 'qwen3.6:27b',
          reasoningEffort: 'medium',
          messages: Object.freeze([]),
        }),
      )
      assert.equal(executedCalls.at(-1)?.reasoningEffort, 'off')

      // 4. Reasoning model without 'low' -> pinned to lowest supported ('medium')
      llmSvc.stream(
        Object.freeze({
          purpose: 'compaction',
          provider: 'openrouter',
          model: 'reasoning-no-low',
          reasoningEffort: 'high',
          messages: Object.freeze([]),
        }),
      )
      assert.equal(executedCalls.at(-1)?.reasoningEffort, 'medium')

      for (const d of disposers) d()
    } finally {
      if (prevDir === undefined) delete process.env.DSH_CACHE_PILOT_DIR
      else process.env.DSH_CACHE_PILOT_DIR = prevDir
      if (prevNoSync === undefined) delete process.env.DSH_CACHE_PILOT_NO_AUTO_SYNC
      else process.env.DSH_CACHE_PILOT_NO_AUTO_SYNC = prevNoSync
      rmSync(tmp, { recursive: true, force: true })
    }
  })
})
