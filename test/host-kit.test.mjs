import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import {
  JsonBodyError,
  createObserverErrorTracker,
  readJsonBody,
  safeGet,
  sendJson,
  withOptionalService,
} from '../lib/host-kit.js'

test('safeGet prefers ctx.get and never trips Cordis proxy traps', () => {
  const svc = { ok: true }
  const cordisLike = {
    inject() {},
    get(key) {
      return key === 'galley' ? svc : undefined
    },
    get forbidden() {
      throw new Error('cordis proxy trap')
    },
  }
  assert.equal(safeGet(cordisLike, 'galley'), svc)
  assert.equal(safeGet(cordisLike, 'forbidden'), undefined)

  const plainMock = { plates: svc }
  assert.equal(safeGet(plainMock, 'plates'), svc)
  assert.equal(safeGet(plainMock, 'missing'), undefined)
})

test('withOptionalService works under both Cordis ctx.inject and plain mocks', () => {
  const svc = { ping: () => 'pong' }
  const seen = []

  const cordisCtx = {
    inject(deps, cb) {
      assert.deepEqual(deps, ['fundus'])
      cb({ fundus: svc, get: () => svc })
    },
  }
  withOptionalService(cordisCtx, 'fundus', (_ctx, s) => seen.push(s.ping()))

  const plainCtx = { fundus: svc }
  withOptionalService(plainCtx, 'fundus', (_ctx, s) => seen.push(s.ping()))

  assert.deepEqual(seen, ['pong', 'pong'])
})

test('sendJson writes UTF-8 JSON with no-store and exact byte length', () => {
  let status = 0
  let headers = {}
  let body = ''
  const res = {
    writeHead(code, hdrs) {
      status = code
      headers = hdrs
    },
    end(chunk) {
      body = String(chunk)
    },
  }
  sendJson(res, 201, { greeting: 'Grüß Gott' })
  assert.equal(status, 201)
  assert.equal(headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(headers['cache-control'], 'no-store')
  assert.equal(headers['content-length'], Buffer.byteLength(body, 'utf8'))
  assert.deepEqual(JSON.parse(body), { greeting: 'Grüß Gott' })
})

test('readJsonBody parses valid objects, respects allowEmpty, and rejects bad payloads', async () => {
  const ok = await readJsonBody(Readable.from(['{"a":1,"b":"ü"}']))
  assert.deepEqual(ok, { a: 1, b: 'ü' })

  const emptyAllowed = await readJsonBody(Readable.from(['   ']), { allowEmpty: true })
  assert.deepEqual(emptyAllowed, {})

  await assert.rejects(
    () => readJsonBody(Readable.from([''])),
    (err) => err instanceof JsonBodyError && err.statusCode === 400 && err.code === 'EMPTY_BODY',
  )

  await assert.rejects(
    () => readJsonBody(Readable.from(['{bad json'])),
    (err) => err instanceof JsonBodyError && err.statusCode === 400 && err.code === 'INVALID_JSON',
  )

  await assert.rejects(
    () => readJsonBody(Readable.from(['[1,2,3]'])),
    (err) => err instanceof JsonBodyError && err.statusCode === 400 && err.code === 'NOT_AN_OBJECT',
  )

  await assert.rejects(
    () => readJsonBody(Readable.from(['{"x":"1234567890"}']), { maxBytes: 8 }),
    (err) => err instanceof JsonBodyError && err.statusCode === 413 && err.code === 'PAYLOAD_TOO_LARGE',
  )
})

test('createObserverErrorTracker counts errors, throttles warn logs, and isolates throwing loggers', () => {
  const warnings = []
  const ctx = {
    logger: (scope) => ({
      warn: (msg) => warnings.push({ scope, msg }),
    }),
  }
  const tracker = createObserverErrorTracker(ctx, 'dsh-morgue', {
    maxBurstLogs: 2,
    throttleMs: 60_000,
  })
  assert.deepEqual(tracker.snapshot(), { observerErrors: 0, lastObserverError: null })

  tracker.record('tools/result', new Error('disk full'))
  tracker.record('tools/result', new Error('disk full 2'))
  tracker.record('tools/result', new Error('disk full 3'))
  tracker.record('ivory:galley-action', 'bad envelope')

  const snap = tracker.snapshot()
  assert.equal(snap.observerErrors, 4)
  assert.equal(snap.lastObserverError?.site, 'ivory:galley-action')
  assert.equal(snap.lastObserverError?.message, 'bad envelope')
  // 2 burst logs for tools/result + 1 for ivory:galley-action (3rd tools/result throttled)
  assert.equal(warnings.length, 3)

  // Throwing logger must never break fail-open
  const badTracker = createObserverErrorTracker(
    {
      logger: () => {
        throw new Error('logger broken')
      },
    },
    'dsh-regisseur',
  )
  assert.doesNotThrow(() => badTracker.record('preflight', new Error('boom')))
  assert.equal(badTracker.snapshot().observerErrors, 1)
})
