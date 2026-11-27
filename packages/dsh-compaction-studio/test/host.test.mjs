import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as hostPlugin from '../lib/index.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function makeCoderCompactionMessage() {
  return Object.freeze({
    role: 'user',
    content: Object.freeze([
      Object.freeze({
        type: 'text',
        text: 'Summarize code changes.\n## Files and Code\nMerge any <compacted-summary> block.',
      }),
    ]),
  })
}

async function collectChunks(iterable) {
  const chunks = []
  for await (const chunk of iterable) {
    chunks.push(chunk)
  }
  return chunks
}

/**
 * Builds a realistic mock Cordis `Context` + `LlmRuntime` matching `@deepseek-ai/dsh-llm`
 * where `runtime.stream(options)` dispatches a waterfall whose terminal `next()` closes over `options`.
 */
function createMockCordisHost(adapterStreamFn) {
  const listeners = []
  const effects = []
  const warnLogs = []

  const llmRuntime = {
    stream(options) {
      const terminal = () => adapterStreamFn(options)
      const active = listeners.filter((entry) => entry.event === 'llm/stream')

      // Execute registered waterfall listeners in order, binding `this = llmRuntime`
      let index = -1
      const dispatch = (i) => {
        if (i <= index) {
          throw new Error('next() called multiple times')
        }
        index = i
        if (i >= active.length) {
          return terminal()
        }
        return active[i].listener.call(llmRuntime, options, () => dispatch(i + 1))
      }
      return dispatch(0)
    },
  }

  const ctx = {
    llm: llmRuntime,
    on(event, listener, options) {
      const record = { event, listener, options, disposed: false }
      listeners.push(record)
      return () => {
        record.disposed = true
        const idx = listeners.indexOf(record)
        if (idx !== -1) listeners.splice(idx, 1)
      }
    },
    effect(fn, label) {
      // Cordis semantics: execute `fn()` immediately on mount; its return value is the teardown disposer!
      const teardown = fn()
      effects.push({ label, teardown })
    },
    logger() {
      return {
        debug() {},
        info() {},
        warn(...args) {
          warnLogs.push(args)
        },
        error() {},
      }
    },
  }

  return { ctx, llmRuntime, listeners, effects, warnLogs }
}

describe('dsh-compaction-studio — M2 Cordis host face & bundle metadata', () => {
  it('exports name, inject=["llm"], apply, and zero runtime @deepseek-ai/* imports', () => {
    assert.equal(hostPlugin.name, 'dsh-compaction-studio')
    assert.deepEqual(hostPlugin.inject, ['llm'])
    assert.equal(typeof hostPlugin.apply, 'function')

    const builtHostJs = readFileSync(resolve(ROOT, 'lib/index.js'), 'utf8')
    assert.doesNotMatch(builtHostJs, /@deepseek-ai\//)
  })

  it('registers llm/stream with global=true option, preserves active listener on mount, and unregisters cleanly on teardown', async () => {
    const adapterReceived = []
    const { ctx, llmRuntime, listeners, effects } = createMockCordisHost(async function* (opts) {
      adapterReceived.push(opts)
      yield { type: 'text-delta', text: '## Editorial & Authoring Goal\n- Unit 3 plan\n' }
      yield { type: 'finish', finishReason: 'stop' }
    })

    hostPlugin.apply(ctx, {
      languagePolicy: 'de',
      extraPreserveRules: ['Keep exact fundusId citations.'],
    })

    // 1. Registered with `{ global: true }`
    assert.equal(listeners.length, 1)
    assert.equal(listeners[0].event, 'llm/stream')
    assert.deepEqual(listeners[0].options, { global: true })

    // 2. `ctx.effect` captured a teardown disposer function and did NOT dispose on mount!
    assert.equal(effects.length, 1)
    assert.equal(effects[0].label, 'dsh-compaction-studio: llm/stream')
    assert.equal(typeof effects[0].teardown, 'function')
    assert.equal(listeners[0].disposed, false)

    // 3. Streaming `purpose: 'compaction'` delivers Studio prompt to adapter and yields all chunks
    const prefixTurn = { role: 'user', content: [{ type: 'text', text: 'Plane Reihe zu Faust.' }] }
    const compactionOpts = Object.freeze({
      provider: 'llama-local',
      model: 'qwen3.8-27b',
      purpose: 'compaction',
      messages: Object.freeze([prefixTurn, makeCoderCompactionMessage()]),
    })

    const compactionChunks = await collectChunks(llmRuntime.stream(compactionOpts))
    assert.equal(compactionChunks.length, 2)
    assert.equal(adapterReceived.length, 1)
    assert.equal(adapterReceived[0].messages[0], prefixTurn)
    assert.match(
      adapterReceived[0].messages[1].content[0].text,
      /## Editorial & Authoring Goal/,
    )
    assert.match(
      adapterReceived[0].messages[1].content[0].text,
      /präzise Stichpunkte auf Deutsch/,
    )
    assert.match(
      adapterReceived[0].messages[1].content[0].text,
      /- Keep exact fundusId citations\./,
    )

    // 4. Normal conversation call (`purpose: undefined`) hits `next()` directly without re-entering `llmRuntime.stream`
    let streamSpyCalls = 0
    const origStream = llmRuntime.stream.bind(llmRuntime)
    llmRuntime.stream = (opts) => {
      streamSpyCalls++
      return origStream(opts)
    }

    const normalOpts = Object.freeze({
      provider: 'llama-local',
      model: 'qwen3.8-27b',
      purpose: undefined,
      messages: Object.freeze([prefixTurn]),
    })
    await collectChunks(llmRuntime.stream(normalOpts))
    // Exactly 1 outer call (no recursive re-dispatch!) and original options delivered untouched.
    assert.equal(streamSpyCalls, 1)
    assert.equal(adapterReceived.length, 2)
    assert.equal(adapterReceived[1], normalOpts)

    // 5. Invoking teardown unregisters the listener cleanly so subsequent compaction falls back untouched
    effects[0].teardown()
    assert.equal(listeners.length, 0)

    await collectChunks(llmRuntime.stream(compactionOpts))
    assert.equal(adapterReceived.length, 3)
    assert.equal(adapterReceived[2], compactionOpts)
  })

  it('rejects invalid StudioCompactionConfig at plugin load time', () => {
    const { ctx } = createMockCordisHost(async function* () {})
    assert.throws(
      () => hostPlugin.apply(ctx, { bogusKey: true }),
      /StudioCompactionConfig: unknown key "bogusKey"/,
    )
  })

  it('ships valid bundle metadata (package.json 0.1.0 exports/files, locale en/de, icon.svg <= 8 KiB)', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
    assert.equal(pkg.version, '0.1.0')
    assert.equal(pkg.exports['.'], './lib/index.js')
    assert.equal(pkg.exports['./core'], './lib/core.mjs')
    assert.equal(pkg.exports['./client'], './lib/client.js')
    assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
    assert.equal(pkg.exports['./icon'], './icon.svg')
    assert.equal(pkg.exports['./package.json'], './package.json')
    assert.deepEqual(pkg.files, [
      'lib',
      'cordis.patch.yml',
      'locale/*.json',
      'icon.svg',
      'README.md',
      'LICENSE',
    ])

    const en = JSON.parse(readFileSync(resolve(ROOT, 'locale/en.json'), 'utf8'))
    assert.equal(en.meta.title, 'Studio compaction')
    assert.equal(typeof en.meta.description, 'string')
    assert.ok(en.meta.description.length > 10)

    const de = JSON.parse(readFileSync(resolve(ROOT, 'locale/de.json'), 'utf8'))
    assert.equal(de.meta.title, 'Studio-Kompaktierung')
    assert.equal(typeof de.meta.description, 'string')
    assert.ok(de.meta.description.length > 10)

    const iconPath = resolve(ROOT, 'icon.svg')
    const iconStat = statSync(iconPath)
    assert.ok(iconStat.size > 0 && iconStat.size <= 8192)
    const iconSvg = readFileSync(iconPath, 'utf8')
    assert.match(iconSvg, /<svg[\s>]/)
  })
})
