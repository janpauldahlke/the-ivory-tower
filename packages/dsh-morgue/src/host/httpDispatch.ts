/**
 * Pure Node HTTP handlers for `/api/morgue/{health,replay,certificate}`.
 *
 * Strictly read-only (`GET` only), zero directory/file creation on queries,
 * and path-contained to registered Studio workspaces / Course directories.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { URL } from 'node:url'
import {
  JsonBodyError,
  readJsonBody,
  sendJson,
  type ObserverErrorSnapshot,
} from 'the-ivory-tower/host-kit'
import {
  API_ROUTES,
  type MorgueServiceLike,
} from '../shared/types.ts'
import {
  probeHealth,
  readLedgerFromDisk,
  replayLedger,
  resolveSafeMorgueCwd,
  sanitizeCourseSlug,
  verifyLedgerChain,
  buildAuditCertificate,
} from '../core/index.ts'

export interface MorgueHttpDeps {
  readonly service: MorgueServiceLike
  readonly getAllowedRoots?: () => readonly string[]
  readonly getObserverHealth?: () => ObserverErrorSnapshot
}

function parseUrl(req: IncomingMessage): URL {
  const host = req.headers.host ?? '127.0.0.1'
  return new URL(req.url ?? '/', `http://${host}`)
}

function parseOptionalInt(raw: string | null, min: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  if (!Number.isInteger(n) || n < min) return undefined
  return n
}

function statusForPathCode(code: string): number {
  switch (code) {
    case 'MORGUE_CWD_NOT_FOUND':
      return 404
    case 'MORGUE_CWD_OUTSIDE_ALLOWED_ROOTS':
    case 'MORGUE_FORBIDDEN_CWD':
    case 'MORGUE_SYMLINK_REJECTED':
      return 403
    default:
      return 400
  }
}

export function createMorgueHttpHandlers(deps: MorgueHttpDeps) {
  function validateQueryCwd(url: URL) {
    const rawCwd = url.searchParams.get('cwd')
    const allowedRoots = deps.getAllowedRoots?.()
    return resolveSafeMorgueCwd(rawCwd, {
      mustExistDir: true,
      ...(allowedRoots && allowedRoots.length > 0 ? { allowedRoots } : {}),
    })
  }

  function handleHealth(req: IncomingMessage, res: ServerResponse): void {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, code: 'MORGUE_METHOD_NOT_ALLOWED', message: 'GET required' })
      return
    }
    const obs = deps.getObserverHealth?.() ?? { observerErrors: 0, lastObserverError: null }
    const enabled = deps.service.isEnabled?.() ?? true
    sendJson(res, 200, { ...probeHealth(), enabled, ...obs })
  }

  async function handleMode(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, code: 'MORGUE_METHOD_NOT_ALLOWED', message: 'POST required' })
      return
    }
    let body: Record<string, unknown>
    try {
      body = await readJsonBody(req, { maxBytes: 16 * 1024 })
    } catch (err) {
      if (err instanceof JsonBodyError) {
        sendJson(res, err.statusCode, { ok: false, code: err.code, message: err.message })
        return
      }
      sendJson(res, 400, { ok: false, code: 'MORGUE_INVALID_JSON', message: 'Invalid JSON body' })
      return
    }
    if (typeof body.enabled !== 'boolean') {
      sendJson(res, 400, {
        ok: false,
        code: 'MORGUE_INVALID_MODE',
        message: 'Field "enabled" (boolean) is required',
      })
      return
    }
    const enabled = deps.service.setEnabled ? deps.service.setEnabled(body.enabled) : body.enabled
    sendJson(res, 200, { ok: true, enabled })
  }

  function handleReplay(req: IncomingMessage, res: ServerResponse): void {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, code: 'MORGUE_METHOD_NOT_ALLOWED', message: 'GET required' })
      return
    }
    const url = parseUrl(req)
    const safe = validateQueryCwd(url)
    if (!safe.ok) {
      sendJson(res, statusForPathCode(safe.code), {
        ok: false,
        code: safe.code,
        message: safe.message,
      })
      return
    }

    const packetId = url.searchParams.get('packetId')?.trim() || undefined
    const upToSeq = parseOptionalInt(url.searchParams.get('upToSeq'), 1)
    const upToRev = parseOptionalInt(url.searchParams.get('upToRev'), 0)

    const loaded = readLedgerFromDisk(safe.cwd, { mustExistDir: true })
    if (!loaded.ok) {
      sendJson(res, 200, {
        ok: false,
        course: sanitizeCourseSlug(safe.cwd),
        chain: {
          ok: false,
          entryCount: loaded.entryCount,
          brokenAtSeq: loaded.brokenAtSeq,
          reason: loaded.reason,
        },
        projection: replayLedger([], { packetId, upToSeq, upToRev }),
      })
      return
    }

    const chain = verifyLedgerChain(loaded.envelopes)
    const projection = replayLedger(loaded.envelopes, { packetId, upToSeq, upToRev })
    sendJson(res, 200, {
      ok: chain.ok,
      course: sanitizeCourseSlug(safe.cwd),
      chain,
      projection,
    })
  }

  function handleCertificate(req: IncomingMessage, res: ServerResponse): void {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, code: 'MORGUE_METHOD_NOT_ALLOWED', message: 'GET required' })
      return
    }
    const url = parseUrl(req)
    const safe = validateQueryCwd(url)
    if (!safe.ok) {
      sendJson(res, statusForPathCode(safe.code), {
        ok: false,
        code: safe.code,
        message: safe.message,
      })
      return
    }

    const packetId = url.searchParams.get('packetId')?.trim() || undefined
    const upToSeq = parseOptionalInt(url.searchParams.get('upToSeq'), 1)
    const upToRev = parseOptionalInt(url.searchParams.get('upToRev'), 0)
    const localeParam = url.searchParams.get('locale')
    const locale: 'de' | 'en' = localeParam === 'en' ? 'en' : 'de'
    const format = url.searchParams.get('format')?.toLowerCase() ?? 'json'

    const loaded = readLedgerFromDisk(safe.cwd, { mustExistDir: true })
    const chain = loaded.ok
      ? verifyLedgerChain(loaded.envelopes)
      : {
          ok: false as const,
          entryCount: loaded.entryCount,
          brokenAtSeq: loaded.brokenAtSeq,
          reason: loaded.reason,
        }

    const certificate = buildAuditCertificate({
      cwd: safe.cwd,
      envelopes: loaded.ok ? loaded.envelopes : [],
      chainOverride: chain,
      opts: { packetId, upToSeq, upToRev, locale },
    })

    if (format === 'markdown' || format === 'md') {
      const safeFile = `${certificate.course.replace(/[^A-Za-z0-9._-]/g, '_')}-audit-certificate.md`
      res.writeHead(200, {
        'content-type': 'text/markdown; charset=utf-8',
        'content-disposition': `inline; filename="${safeFile}"`,
        'cache-control': 'no-store',
      })
      res.end(certificate.markdown)
      return
    }

    sendJson(res, 200, {
      ok: certificate.chain.ok,
      certificate,
    })
  }

  return Object.freeze({
    routes: API_ROUTES,
    handleHealth,
    handleMode,
    handleReplay,
    handleCertificate,
  })
}
