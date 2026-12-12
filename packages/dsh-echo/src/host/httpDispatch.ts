/**
 * `dsh-echo` — HTTP Routes (`/api/echo/{health,state,mode,forget}`) on `ctx.webServer`.
 */
import type { HttpRequestLike, HttpResponseLike } from '@deepseek-ai/cordis'
import {
  JsonBodyError,
  readJsonBody,
  sendJson,
  type ObserverErrorTracker,
} from 'the-ivory-tower/host-kit'
import {
  PLUGIN,
  VERSION,
  sanitizeCourseSlug,
  type EchoOperatingMode,
  type EchoServiceLike,
} from '../core/index.ts'

const MAX_ECHO_JSON_BODY_BYTES = 64 * 1024

export function createEchoHttpHandlers(
  service: EchoServiceLike,
  observerErrors?: ObserverErrorTracker,
) {
  return {
    health: (_req: HttpRequestLike, res: HttpResponseLike) => {
      const mode = service.getMode()
      const errSnap = observerErrors?.snapshot() ?? {
        observerErrors: 0,
        lastObserverError: null,
      }
      sendJson(res, 200, {
        ok: true,
        plugin: PLUGIN,
        version: VERSION,
        mode,
        enabled: mode !== 'off',
        vaultDir: service.getVaultDir(),
        ...errSnap,
      })
    },

    state: (req: HttpRequestLike, res: HttpResponseLike) => {
      const parsed = new URL(req.url ?? '/api/echo/state', 'http://127.0.0.1')
      const courseParam = parsed.searchParams.get('course') ?? undefined
      const sessionId = parsed.searchParams.get('sessionId') ?? undefined
      const course = courseParam ? sanitizeCourseSlug(courseParam) : undefined
      const traces = service.list({ course })
      const hotSeats = sessionId ? service.getSessionHotSeats(sessionId) : []
      sendJson(res, 200, {
        ok: true,
        mode: service.getMode(),
        course: course ?? 'all',
        hotSeats,
        count: traces.length,
        traces,
      })
    },

    mode: async (req: HttpRequestLike, res: HttpResponseLike) => {
      if ((req.method ?? 'GET').toUpperCase() !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' })
        return
      }
      let body: Record<string, unknown>
      try {
        body = await readJsonBody(req, { maxBytes: MAX_ECHO_JSON_BODY_BYTES })
      } catch (err) {
        if (err instanceof JsonBodyError) {
          sendJson(res, err.statusCode, { ok: false, code: err.code, error: err.message })
          return
        }
        sendJson(res, 400, { ok: false, error: 'Invalid JSON body' })
        return
      }
      const nextMode = body.mode as EchoOperatingMode
      if (nextMode !== 'off' && nextMode !== 'course-only' && nextMode !== 'full') {
        sendJson(res, 400, { ok: false, error: 'mode must be off | course-only | full' })
        return
      }
      const mode = service.setMode(nextMode)
      sendJson(res, 200, { ok: true, mode, enabled: mode !== 'off' })
    },

    forget: async (req: HttpRequestLike, res: HttpResponseLike) => {
      if ((req.method ?? 'GET').toUpperCase() !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' })
        return
      }
      let body: Record<string, unknown>
      try {
        body = await readJsonBody(req, { maxBytes: MAX_ECHO_JSON_BODY_BYTES })
      } catch (err) {
        if (err instanceof JsonBodyError) {
          sendJson(res, err.statusCode, { ok: false, code: err.code, error: err.message })
          return
        }
        sendJson(res, 400, { ok: false, error: 'Invalid JSON body' })
        return
      }
      const traceId = typeof body.traceId === 'string' ? body.traceId.trim() : ''
      if (!traceId) {
        sendJson(res, 400, { ok: false, error: 'traceId is required' })
        return
      }
      const result = service.forget(traceId)
      sendJson(res, result.ok ? 200 : 404, result)
    },
  }
}
