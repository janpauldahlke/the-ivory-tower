/**
 * the-ivory-tower/host-kit — Shared Zero-Dependency Cordis & HTTP Host Helpers.
 *
 * Designed to be referenced as a `devDependency` (`"the-ivory-tower": "workspace:*"`)
 * by `packages/dsh-*` organs and inlined into each organ's `lib/index.js` at build time
 * by `esbuild` — preserving zero runtime dependencies on standalone npm tarballs and
 * zero cross-layer coupling (Law #7).
 */

export const DEFAULT_MAX_JSON_BODY_BYTES = 256 * 1024

/**
 * Cordis-5-safe optional service getter.
 *
 * Uses `ctx.get(key)` first so uninjected services never trip Cordis Proxy traps.
 * Falls back to direct property access only on plain test/mock contexts lacking `ctx.inject`.
 */
export function safeGet(ctx, key) {
  if (!ctx || typeof ctx !== 'object') return undefined
  try {
    if (typeof ctx.get === 'function') {
      const viaGet = ctx.get(key)
      if (viaGet !== undefined) return viaGet
    }
  } catch {
    /* ignore Cordis proxy trap */
  }
  if (typeof ctx.inject !== 'function') {
    try {
      return ctx[key]
    } catch {
      return undefined
    }
  }
  return undefined
}

/**
 * Attach to an optional peer Cordis service without declaring a hard `inject` dependency.
 * Works identically under live Cordis (`ctx.inject([name], cb)`) and lightweight unit-test mocks.
 */
export function withOptionalService(ctx, serviceName, fn) {
  if (!ctx || typeof ctx !== 'object') return
  if (typeof ctx.inject === 'function') {
    ctx.inject([serviceName], (innerCtx) => {
      let svc
      try {
        svc = innerCtx[serviceName] ?? safeGet(innerCtx, serviceName)
      } catch {
        svc = safeGet(innerCtx, serviceName)
      }
      if (svc) fn(innerCtx, svc)
    })
  } else {
    const svc = safeGet(ctx, serviceName)
    if (svc) fn(ctx, svc)
  }
}

/**
 * Write a UTF-8 JSON HTTP response with `cache-control: no-store` and exact `content-length`.
 */
export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body, 'utf8'),
  })
  res.end(body)
}

/**
 * Typed error thrown by `readJsonBody()` on oversized, empty, malformed, or non-object payloads.
 */
export class JsonBodyError extends Error {
  constructor(statusCode, code, message) {
    super(message)
    this.name = 'JsonBodyError'
    this.statusCode = statusCode
    this.code = code
  }
}

/**
 * Read and parse a UTF-8 JSON object body from an HTTP `IncomingMessage` with a hard byte limit.
 */
export async function readJsonBody(req, opts = {}) {
  const maxBytes =
    typeof opts.maxBytes === 'number' && Number.isFinite(opts.maxBytes) && opts.maxBytes > 0
      ? opts.maxBytes
      : DEFAULT_MAX_JSON_BODY_BYTES
  const allowEmpty = opts.allowEmpty === true

  const chunks = []
  let totalBytes = 0

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8')
    totalBytes += buf.length
    if (totalBytes > maxBytes) {
      throw new JsonBodyError(
        413,
        'PAYLOAD_TOO_LARGE',
        `Request body exceeds ${maxBytes} bytes`,
      )
    }
    chunks.push(buf)
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (raw.length === 0) {
    if (allowEmpty) return {}
    throw new JsonBodyError(400, 'EMPTY_BODY', 'Request body must not be empty')
  }

  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new JsonBodyError(400, 'INVALID_JSON', 'Malformed JSON body')
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new JsonBodyError(400, 'NOT_AN_OBJECT', 'JSON body must be a plain object')
  }

  return parsed
}

/**
 * Fail-open, never-fail-silent error tracker for passive Cordis observers & peer hooks.
 *
 * Counts swallowed errors, retains the latest `{ at, site, message }` snapshot for `/health`,
 * and emits throttled `ctx.logger.warn(...)` diagnostics so silent regressions surface loudly
 * without ever disrupting user turns or flooding logs.
 */
export function createObserverErrorTracker(ctx, scope, opts = {}) {
  const maxBurstLogs =
    typeof opts.maxBurstLogs === 'number' && Number.isFinite(opts.maxBurstLogs) && opts.maxBurstLogs > 0
      ? opts.maxBurstLogs
      : 5
  const throttleMs =
    typeof opts.throttleMs === 'number' && Number.isFinite(opts.throttleMs) && opts.throttleMs >= 0
      ? opts.throttleMs
      : 30_000

  let count = 0
  let last = null
  const siteState = new Map()

  const emitWarn = (site, message) => {
    try {
      const logger = typeof ctx?.logger === 'function' ? ctx.logger(scope) : ctx?.logger
      if (logger && typeof logger.warn === 'function') {
        logger.warn(`[${scope}] observer error at ${site}: ${message}`)
      }
    } catch {
      /* logger throw must never break fail-open isolation */
    }
  }

  return {
    record(site, err) {
      count += 1
      const siteKey = String(site || 'unknown')
      const message = err instanceof Error ? err.message : String(err)
      last = { at: new Date().toISOString(), site: siteKey, message }
      const now = Date.now()
      const state = siteState.get(siteKey) ?? { logged: 0, lastWarnAt: 0 }
      if (state.logged < maxBurstLogs || now - state.lastWarnAt >= throttleMs) {
        state.logged += 1
        state.lastWarnAt = now
        siteState.set(siteKey, state)
        emitWarn(siteKey, message)
      }
    },
    snapshot() {
      return {
        observerErrors: count,
        lastObserverError: last ? { ...last } : null,
      }
    },
    reset() {
      count = 0
      last = null
      siteState.clear()
    },
  }
}
