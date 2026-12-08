/**
 * Pure Node HTTP dispatcher for `/api/regisseur/{health,state,mode,sweep,metrics}`.
 * Enforces `application/json; charset=utf-8`, `cache-control: no-store`, and `64 KiB` body cap.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  JsonBodyError,
  readJsonBody as readSharedJsonBody,
  sendJson,
  type ObserverErrorSnapshot,
} from 'the-ivory-tower/host-kit'
import {
  API_ROUTES,
  PLUGIN,
  VERSION,
  type ApiErrorPayload,
  type HealthPayload,
  type ModeUpdatePayload,
  type RegisseurLock,
  type RegisseurMode,
  type RegisseurService,
  type StatePayload,
  type SweepPayload,
} from '../core/index.ts'

export const MAX_JSON_BODY_BYTES = 64 * 1024

class HttpBodyError extends Error {
  readonly statusCode: number
  readonly code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

export { sendJson }

export function sendApiError(
  res: ServerResponse,
  statusCode: number,
  code: string,
  message: string,
): void {
  const payload: ApiErrorPayload = { ok: false, code, message }
  sendJson(res, statusCode, payload)
}

export async function readJsonBody(
  req: IncomingMessage,
  opts?: { allowEmpty?: boolean },
): Promise<Record<string, unknown>> {
  try {
    return await readSharedJsonBody(req, {
      maxBytes: MAX_JSON_BODY_BYTES,
      allowEmpty: opts?.allowEmpty,
    })
  } catch (err) {
    if (err instanceof JsonBodyError) {
      throw new HttpBodyError(
        err.statusCode,
        err.code === 'PAYLOAD_TOO_LARGE' ? 'REGISSEUR_PAYLOAD_TOO_LARGE' : 'REGISSEUR_INVALID_JSON',
        err.message,
      )
    }
    throw err
  }
}

export interface RegisseurHttpDeps {
  readonly service: RegisseurService
  readonly getTailToolCount: () => number
  readonly getProviders: () => readonly string[]
  readonly defaultCwd?: string
  readonly getObserverHealth?: () => ObserverErrorSnapshot
}

export interface RegisseurRouteHandlers {
  readonly handleHealth: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleState: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleMode: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleSweep: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleMetrics: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly dispatch: (req: IncomingMessage, res: ServerResponse) => Promise<void>
}

export const REGISSEUR_HTTP_ROUTES = Object.freeze([
  API_ROUTES.HEALTH,
  API_ROUTES.STATE,
  API_ROUTES.MODE,
  API_ROUTES.SWEEP,
  API_ROUTES.METRICS,
])

function isValidMode(v: unknown): v is RegisseurMode {
  return v === 'plan' || v === 'build' || v === 'review'
}

function isValidLock(v: unknown): v is RegisseurLock {
  return v === 'auto' || v === 'human'
}

export function createRegisseurHttpHandlers(deps: RegisseurHttpDeps): RegisseurRouteHandlers {
  const handleHealth = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'GET') {
      sendApiError(res, 405, 'REGISSEUR_METHOD_NOT_ALLOWED', 'Only GET is supported on /health')
      return
    }
    const obs = deps.getObserverHealth?.() ?? { observerErrors: 0, lastObserverError: null }
    const payload: HealthPayload = {
      ok: true,
      plugin: PLUGIN,
      version: VERSION,
      tailToolCount: deps.getTailToolCount(),
      providers: deps.getProviders(),
      ...obs,
    }
    sendJson(res, 200, payload)
  }

  const handleState = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'GET') {
      sendApiError(res, 405, 'REGISSEUR_METHOD_NOT_ALLOWED', 'Only GET is supported on /state')
      return
    }
    try {
      const parsedUrl = new URL(req.url ?? API_ROUTES.STATE, 'http://127.0.0.1')
      const rawCwd = parsedUrl.searchParams.get('cwd')
      const cwd = rawCwd && rawCwd.trim() ? rawCwd.trim() : undefined
      const rawSessionId = parsedUrl.searchParams.get('sessionId')
      const sessionId = rawSessionId ? rawSessionId.trim() : ''
      if (!sessionId) {
        sendApiError(
          res,
          400,
          'REGISSEUR_INVALID_SESSION_ID',
          'Query parameter "sessionId" is required',
        )
        return
      }

      const session = deps.service.getSessionState(cwd, sessionId)
      const payload: StatePayload = {
        ok: true,
        cwd: cwd ?? null,
        session,
        tailToolCount: deps.getTailToolCount(),
        liveActivity: deps.service.getLiveActivity(sessionId),
      }
      sendJson(res, 200, payload)
    } catch (err) {
      sendApiError(
        res,
        500,
        'REGISSEUR_INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected /state failure',
      )
    }
  }

  const handleMode = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'POST') {
      sendApiError(res, 405, 'REGISSEUR_METHOD_NOT_ALLOWED', 'Only POST is supported on /mode')
      return
    }
    try {
      const body = await readJsonBody(req)
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (!sessionId) {
        sendApiError(
          res,
          400,
          'REGISSEUR_INVALID_SESSION_ID',
          'Field "sessionId" (non-empty string) is required',
        )
        return
      }
      if (!isValidMode(body.mode)) {
        sendApiError(
          res,
          400,
          'REGISSEUR_INVALID_MODE',
          'Field "mode" must be "plan", "build", or "review"',
        )
        return
      }
      if (body.lockedBy !== undefined && !isValidLock(body.lockedBy)) {
        sendApiError(
          res,
          400,
          'REGISSEUR_INVALID_MODE',
          'Field "lockedBy" must be "auto" or "human" when provided',
        )
        return
      }
      if (body.cwd !== undefined && typeof body.cwd !== 'string') {
        sendApiError(res, 400, 'REGISSEUR_INVALID_JSON', 'Field "cwd" must be a string when provided')
        return
      }

      const cwd = typeof body.cwd === 'string' && body.cwd.trim() ? body.cwd.trim() : undefined
      const session = deps.service.setSessionMode(cwd, sessionId, body.mode, body.lockedBy)
      const payload: ModeUpdatePayload = {
        ok: true,
        session,
      }
      sendJson(res, 200, payload)
    } catch (err) {
      if (err instanceof HttpBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'REGISSEUR_INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected /mode failure',
      )
    }
  }

  const handleSweep = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'POST') {
      sendApiError(res, 405, 'REGISSEUR_METHOD_NOT_ALLOWED', 'Only POST is supported on /sweep')
      return
    }
    try {
      const body = await readJsonBody(req, { allowEmpty: true })
      if (body.cwd !== undefined && typeof body.cwd !== 'string') {
        sendApiError(res, 400, 'REGISSEUR_INVALID_JSON', 'Field "cwd" must be a string when provided')
        return
      }
      if (body.dryRun !== undefined && typeof body.dryRun !== 'boolean') {
        sendApiError(
          res,
          400,
          'REGISSEUR_INVALID_JSON',
          'Field "dryRun" must be a boolean when provided',
        )
        return
      }

      const cwd =
        typeof body.cwd === 'string' && body.cwd.trim()
          ? body.cwd.trim()
          : (deps.defaultCwd ?? process.cwd())
      const dryRun = body.dryRun === true
      const swept = await deps.service.sweep(cwd, { dryRun })
      const payload: SweepPayload = {
        ok: true,
        results: swept.results,
      }
      sendJson(res, 200, payload)
    } catch (err) {
      if (err instanceof HttpBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'REGISSEUR_INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected /sweep failure',
      )
    }
  }

  const handleMetrics = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method !== 'GET') {
      sendApiError(res, 405, 'REGISSEUR_METHOD_NOT_ALLOWED', 'Only GET is supported on /metrics')
      return
    }
    sendJson(res, 200, { ok: true, ...deps.service.getMetrics() })
  }

  const dispatch = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    switch (pathname) {
      case API_ROUTES.HEALTH:
        await handleHealth(req, res)
        return
      case API_ROUTES.STATE:
        await handleState(req, res)
        return
      case API_ROUTES.MODE:
        await handleMode(req, res)
        return
      case API_ROUTES.SWEEP:
        await handleSweep(req, res)
        return
      case API_ROUTES.METRICS:
        await handleMetrics(req, res)
        return
      default:
        sendApiError(res, 404, 'NOT_FOUND', `Unknown route "${pathname}"`)
    }
  }

  return {
    handleHealth,
    handleState,
    handleMode,
    handleSweep,
    handleMetrics,
    dispatch,
  }
}
