/**
 * `dsh-echo` — HTTP Routes (`/api/echo/{health,state,mode,forget}`) on `ctx.webServer`.
 */
import type { HttpRequestLike, HttpResponseLike } from '@deepseek-ai/cordis'
import {
  PLUGIN,
  VERSION,
  sanitizeCourseSlug,
  type EchoOperatingMode,
  type EchoServiceLike,
} from '../core/index.ts'

function sendJson(res: HttpResponseLike, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function readJsonBody(req: HttpRequestLike): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    if (typeof req.on !== 'function') {
      resolve({})
      return
    }
    const chunks: Buffer[] = []
    let total = 0
    req.on('data', (chunk: unknown) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk))
      total += buf.length
      if (total <= 65536) chunks.push(buf)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim()
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}

export function createEchoHttpHandlers(service: EchoServiceLike) {
  return {
    health: (_req: HttpRequestLike, res: HttpResponseLike) => {
      sendJson(res, 200, {
        ok: true,
        plugin: PLUGIN,
        version: VERSION,
        mode: service.getMode(),
        vaultDir: service.getVaultDir(),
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
      const body = await readJsonBody(req)
      const nextMode = body.mode as EchoOperatingMode
      if (nextMode !== 'off' && nextMode !== 'course-only' && nextMode !== 'full') {
        sendJson(res, 400, { ok: false, error: 'mode must be off | course-only | full' })
        return
      }
      const mode = service.setMode(nextMode)
      sendJson(res, 200, { ok: true, mode })
    },

    forget: async (req: HttpRequestLike, res: HttpResponseLike) => {
      if ((req.method ?? 'GET').toUpperCase() !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' })
        return
      }
      const body = await readJsonBody(req)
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
