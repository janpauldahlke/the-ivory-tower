import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  SECTION_HEADINGS,
  buildStudioCompactionInstruction,
  createCompactionStreamHandler,
  isCompactionInstructionMessage,
  rewriteCompactionOptions,
} from '../lib/core.mjs'

function makeCoderCompactionTrailingMessage() {
  return Object.freeze({
    role: 'user',
    content: Object.freeze([
      Object.freeze({
        type: 'text',
        text: [
          'Summarize the engineering session above.',
          '## Files and Code',
          '## Errors and Fixes',
          'Write concise English engineering prose.',
          'If a prior <compacted-summary> exists, merge it.',
        ].join('\n'),
      }),
    ]),
  })
}

function makeSampleCompactionOptions(overrides = {}) {
  const msg0 = { role: 'user', content: [{ type: 'text', text: 'Bitte erstelle Arbeitsblatt p1.' }] }
  const msg1 = {
    role: 'assistant',
    content: [{ type: 'text', text: 'Galley packet pkt-42 (block q1) geöffnet.' }],
  }
  const trailing = makeCoderCompactionTrailingMessage()
  const tools = [{ name: 'galley_edit_block' }]

  return Object.freeze({
    provider: 'openrouter',
    model: 'deepseek/deepseek-chat',
    messages: Object.freeze([msg0, msg1, trailing]),
    tools,
    toolHistory: { count: 2 },
    maxTokens: 2048,
    sessionId: 'sess-ivory-1',
    purpose: 'compaction',
    customMeta: { traceId: 'tr-99' },
    ...overrides,
  })
}

/**
 * Mirrors `@deepseek-ai/dsh-llm` LlmRuntime.stream(options):
 * terminal `next()` closes over the outer `options` parameter!
 */
function createWaterfallHarness(listener, adapterFn) {
  const runtime = {
    stream(options) {
      return listener.call(runtime, options, () => adapterFn(options))
    },
  }
  return runtime
}

async function collectChunks(iterable) {
  const out = []
  for await (const chunk of iterable) {
    out.push(chunk)
  }
  return out
}

describe('isCompactionInstructionMessage', () => {
  it('recognizes compaction-basic trailing user instructions containing <compacted-summary>', () => {
    assert.equal(isCompactionInstructionMessage(makeCoderCompactionTrailingMessage()), true)
    assert.equal(
      isCompactionInstructionMessage({
        role: 'user',
        content: [
          { type: 'text', text: 'Header part ' },
          { type: 'image', data: 'ignored' },
          { type: 'text', text: 'with <compacted-summary> marker' },
        ],
      }),
      true,
    )
  })

  it('rejects non-user messages, non-array content, and user messages without marker', () => {
    assert.equal(isCompactionInstructionMessage(null), false)
    assert.equal(isCompactionInstructionMessage('hello'), false)
    assert.equal(
      isCompactionInstructionMessage({
        role: 'assistant',
        content: [{ type: 'text', text: '<compacted-summary>' }],
      }),
      false,
    )
    assert.equal(
      isCompactionInstructionMessage({
        role: 'user',
        content: '<compacted-summary>',
      }),
      false,
    )
    assert.equal(
      isCompactionInstructionMessage({
        role: 'user',
        content: [{ type: 'text', text: 'Normal user turn without marker' }],
      }),
      false,
    )
  })
})

describe('rewriteCompactionOptions — prefix identity & AbortSignal safety', () => {
  it('preserves exact === prefix message references, tools, and unknown keys while replacing only the tail', () => {
    const original = makeSampleCompactionOptions()
    const rewritten = rewriteCompactionOptions(original, { languagePolicy: 'de' })

    assert.ok(rewritten)
    assert.notEqual(rewritten, original)
    assert.equal(rewritten.messages.length, original.messages.length)

    // Warm KV-cache invariant: prefix elements are strictly reference-identical (`===`).
    assert.equal(rewritten.messages[0], original.messages[0])
    assert.equal(rewritten.messages[1], original.messages[1])
    assert.notEqual(rewritten.messages[2], original.messages[2])

    // Top-level fields preserved verbatim.
    assert.equal(rewritten.tools, original.tools)
    assert.equal(rewritten.toolHistory, original.toolHistory)
    assert.equal(rewritten.provider, 'openrouter')
    assert.equal(rewritten.model, 'deepseek/deepseek-chat')
    assert.equal(rewritten.maxTokens, 2048)
    assert.equal(rewritten.sessionId, 'sess-ivory-1')
    assert.equal(rewritten.purpose, 'compaction')
    assert.equal(rewritten.customMeta, original.customMeta)

    // Replacement trailing UserMessage is deep-frozen and carries the Studio prompt.
    const tail = rewritten.messages[2]
    assert.equal(Object.isFrozen(tail), true)
    assert.equal(Object.isFrozen(tail.content), true)
    assert.equal(Object.isFrozen(tail.content[0]), true)
    assert.equal(tail.role, 'user')
    assert.equal(
      tail.content[0].text,
      buildStudioCompactionInstruction({ languagePolicy: 'de' }),
    )
  })

  it('never freezes AbortSignal so AbortController.abort() continues working natively in Node', () => {
    const controller = new AbortController()
    const original = makeSampleCompactionOptions({ signal: controller.signal })
    const rewritten = rewriteCompactionOptions(original)

    assert.ok(rewritten)
    assert.equal(rewritten.signal, controller.signal)
    assert.equal(Object.isFrozen(controller.signal), false)

    let abortFired = false
    rewritten.signal.addEventListener('abort', () => {
      abortFired = true
    })
    controller.abort(new Error('user-cancelled'))
    assert.equal(abortFired, true)
    assert.equal(rewritten.signal.aborted, true)
  })

  it('handles a single-element messages array ([trailingInstruction]) cleanly', () => {
    const onlyTail = makeSampleCompactionOptions({
      messages: Object.freeze([makeCoderCompactionTrailingMessage()]),
    })
    const rewritten = rewriteCompactionOptions(onlyTail)
    assert.ok(rewritten)
    assert.equal(rewritten.messages.length, 1)
    for (const heading of SECTION_HEADINGS) {
      assert.equal(rewritten.messages[0].content[0].text.includes(heading), true)
    }
  })
})

describe('createCompactionStreamHandler — waterfall, WeakSet guard & fail-open', () => {
  it('passes normal chat and non-compaction traffic straight through next() without touching runtime.stream', async () => {
    let runtimeStreamCalls = 0
    const warnings = []
    const handler = createCompactionStreamHandler({
      getRuntime: () => ({
        stream() {
          runtimeStreamCalls++
          throw new Error('should not be called')
        },
      }),
      onWarn: (msg) => warnings.push(msg),
    })

    for (const purpose of [undefined, 'chat', 'title-generation']) {
      let nextCalls = 0
      const chatOpts = {
        provider: 'local',
        model: 'qwen3',
        purpose,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'Hallo!' }] }],
      }
      const chunks = await collectChunks(
        handler(chatOpts, async function* () {
          nextCalls++
          yield { type: 'text-delta', text: 'ok' }
        }),
      )
      assert.equal(nextCalls, 1)
      assert.equal(runtimeStreamCalls, 0)
      assert.deepEqual(chunks, [{ type: 'text-delta', text: 'ok' }])
    }
    assert.equal(warnings.length, 0)
  })

  it('passes compaction traffic straight through next() when enabled === false', async () => {
    const adapterSeen = []
    const handler = createCompactionStreamHandler({ config: { enabled: false } })
    const runtime = createWaterfallHarness(handler, async function* (opts) {
      adapterSeen.push(opts)
      yield { type: 'text-delta', text: 'unchanged' }
    })

    const original = makeSampleCompactionOptions()
    const chunks = await collectChunks(runtime.stream(original))
    assert.equal(adapterSeen.length, 1)
    assert.equal(adapterSeen[0], original)
    assert.deepEqual(chunks, [{ type: 'text-delta', text: 'unchanged' }])
  })

  it('intercepts purpose="compaction", guards re-entry via WeakSet, and streams async chunks end-to-end', async () => {
    const adapterCalls = []
    const warnings = []
    const handler = createCompactionStreamHandler({
      config: {
        languagePolicy: 'preserve-conversation',
        extraPreserveRules: ['Keep exact rubric point totals.'],
      },
      onWarn: (m) => warnings.push(m),
    })

    const expectedChunks = [
      { type: 'text-delta', text: '## Editorial & Authoring Goal\n- Arbeitsblatt erstellen\n' },
      { type: 'text-delta', text: '\n## Next Step\n- Block q1 prüfen' },
      { type: 'finish', finishReason: 'stop' },
    ]

    const runtime = createWaterfallHarness(handler, async function* (dispatchedOptions) {
      adapterCalls.push(dispatchedOptions)
      for (const chunk of expectedChunks) {
        yield chunk
      }
    })

    const original = makeSampleCompactionOptions()
    const received = await collectChunks(runtime.stream(original))

    // Adapter is invoked ONCE with rewrittenOptions (never with originalOptions, and no infinite loop!).
    assert.equal(adapterCalls.length, 1)
    assert.notEqual(adapterCalls[0], original)
    assert.equal(adapterCalls[0].messages[0], original.messages[0])
    assert.equal(adapterCalls[0].messages[1], original.messages[1])
    assert.match(
      adapterCalls[0].messages[2].content[0].text,
      /- Keep exact rubric point totals\./,
    )
    assert.deepEqual(received, expectedChunks)
    assert.equal(warnings.length, 0)
  })

  it('uses fallback getRuntime() when listener `this` is undefined', async () => {
    const seen = []
    let runtimeRef
    const handler = createCompactionStreamHandler({
      getRuntime: () => runtimeRef,
    })
    runtimeRef = {
      stream(opts) {
        return handler.call(undefined, opts, async function* () {
          seen.push(opts)
          yield { type: 'text-delta', text: 'via-fallback-runtime' }
        })
      },
    }

    const original = makeSampleCompactionOptions()
    const chunks = await collectChunks(runtimeRef.stream(original))
    assert.equal(seen.length, 1)
    assert.notEqual(seen[0], original)
    assert.deepEqual(chunks, [{ type: 'text-delta', text: 'via-fallback-runtime' }])
  })

  it('fails open via next() and logs a guarded warning when purpose="compaction" has unexpected shape or throwing logger', async () => {
    const warnings = []
    const handler = createCompactionStreamHandler({
      onWarn: (msg) => {
        warnings.push(msg)
        throw new Error('broken logger must never break fail-open')
      },
    })

    const malformedCases = [
      makeSampleCompactionOptions({ messages: Object.freeze([]) }),
      makeSampleCompactionOptions({
        messages: Object.freeze([
          { role: 'user', content: [{ type: 'text', text: 'No compacted tag here!' }] },
        ]),
      }),
      makeSampleCompactionOptions({
        messages: Object.freeze([
          { role: 'assistant', content: [{ type: 'text', text: '<compacted-summary>' }] },
        ]),
      }),
    ]

    for (const badOpts of malformedCases) {
      const adapterSeen = []
      const runtime = createWaterfallHarness(handler, async function* (opts) {
        adapterSeen.push(opts)
        yield { type: 'text-delta', text: 'fallback-ok' }
      })
      const chunks = await collectChunks(runtime.stream(badOpts))
      assert.equal(adapterSeen.length, 1)
      assert.equal(adapterSeen[0], badOpts)
      assert.deepEqual(chunks, [{ type: 'text-delta', text: 'fallback-ok' }])
    }

    assert.equal(warnings.length, 3)
  })
})
