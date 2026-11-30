/**
 * Pure Node HTTP dispatch for /api/plates/{health,list,svg,action}.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  PLUGIN,
  VERSION,
  PLATE_ID_RE,
  PlateCompileError,
  type GalleyServiceLike,
} from '../shared/types.ts'
import type { PlatesService } from '../core/tailTools.ts'

const MAX_BODY = 128 * 1024

export interface PlatesHttpDeps {
  readonly plates: PlatesService
  readonly getGalley: () => GalleyServiceLike | undefined
  readonly onBadgeRefresh?: (cwd: string) => void
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  })
  res.end(payload)
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function parseUrl(req: IncomingMessage): URL {
  return new URL(req.url ?? '/', 'http://localhost')
}

export function createPlatesHttpHandler(deps: PlatesHttpDeps) {
  return async function platesHttpHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
    try {
      const url = parseUrl(req)
      const path = url.pathname
      const method = (req.method ?? 'GET').toUpperCase()

      if (method === 'GET' && path === '/api/plates/health') {
        sendJson(res, 200, {
          ok: true,
          plugin: PLUGIN,
          version: VERSION,
          galleyMounted: Boolean(deps.getGalley()),
        })
        return
      }

      if (method === 'GET' && path === '/api/plates/list') {
        const cwd = url.searchParams.get('cwd') || process.cwd()
        const sessionId = url.searchParams.get('sessionId') || undefined
        const store = deps.plates.getStore(cwd)
        const galley = deps.getGalley()
        const activePacketId =
          sessionId && galley ? galley.getSessionPacketId(cwd, sessionId) : null
        sendJson(res, 200, {
          ok: true,
          cwd: store.cwd,
          activePacketId,
          plates: store.list(),
        })
        return
      }

      if (method === 'GET' && path === '/api/plates/svg') {
        const cwd = url.searchParams.get('cwd') || process.cwd()
        const id = url.searchParams.get('id') || ''
        if (!PLATE_ID_RE.test(id)) {
          sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_ID', message: `Invalid plateId "${id}".` })
          return
        }
        const store = deps.plates.getStore(cwd)
        const svg = store.readSvg(id)
        if (!svg) {
          sendJson(res, 404, { ok: false, code: 'PLATES_NOT_FOUND', message: `Plate "${id}" not found.` })
          return
        }
        const buf = Buffer.from(svg, 'utf8')
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Length': buf.length,
        })
        res.end(buf)
        return
      }

      if (method === 'POST' && (path === '/api/plates/action' || path === '/api/plates/mutate')) {
        const raw = await readBody(req)
        let body: Record<string, unknown>
        try {
          body = JSON.parse(raw || '{}') as Record<string, unknown>
        } catch {
          sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_SPEC', message: 'Invalid JSON body.' })
          return
        }
        const cwd = typeof body.cwd === 'string' ? body.cwd : process.cwd()
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : undefined
        const plateId = typeof body.plateId === 'string' ? body.plateId : undefined
        const packetId = typeof body.packetId === 'string' ? body.packetId : undefined
        const filename = typeof body.filename === 'string' ? body.filename : undefined
        const op = String(body.op ?? '')
        const store = deps.plates.getStore(cwd)
        const galley = deps.getGalley()

        let result: Record<string, unknown>
        if (op === 'stage') {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            return
          }
          const staged = store.stagePlate(plateId, { packetId, sessionId, galley })
          result = { ok: true, plateId, staged }
        } else if (op === 'insert') {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            return
          }
          const sheetId = typeof body.sheetId === 'string' ? body.sheetId : undefined
          const actor: 'agent' | 'human' = body.actor === 'agent' ? 'agent' : 'human'
          const { staged, insertedBlockId } = await store.insertPlateIntoPacket(plateId, {
            packetId,
            sessionId,
            galley,
            sheetId,
            actor,
          })
          result = { ok: true, plateId, staged, insertedBlockId }
        } else if (op === 'export') {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            return
          }
          const sessionTitle = typeof body.sessionTitle === 'string' ? body.sessionTitle.trim() : ''
          let exportSubdir =
            sessionId && galley?.getSessionExportFolder
              ? galley.getSessionExportFolder(cwd, sessionId) ?? undefined
              : undefined
          if (!exportSubdir && sessionTitle) {
            const slug = sessionTitle
              .replace(/ä/g, 'ae')
              .replace(/ö/g, 'oe')
              .replace(/ü/g, 'ue')
              .replace(/Ä/g, 'Ae')
              .replace(/Ö/g, 'Oe')
              .replace(/Ü/g, 'Ue')
              .replace(/ß/g, 'ss')
              .normalize('NFKD')
              .replace(/[^\w\s-]/g, '')
              .trim()
              .replace(/[\s_]+/g, '-')
              .toLowerCase()
              .replace(/^-+|-+$/g, '')
              .slice(0, 64)
              .replace(/-+$/g, '')
            if (slug) exportSubdir = slug
          }
          result = store.exportPlate(plateId, filename, { exportSubdir }) as unknown as Record<string, unknown>
        } else if (op === 'delete') {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            return
          }
          result = store.deletePlate(plateId, { galley }) as unknown as Record<string, unknown>
        } else if (op === 'gc') {
          const dryRun = typeof body.dryRun === 'boolean' ? body.dryRun : undefined
          result = { ok: true, ...store.runHousekeeping({ galley, dryRun }) }
        } else {
          sendJson(res, 400, { ok: false, code: 'PLATES_INVALID_SPEC', message: `Unknown op "${op}".` })
          return
        }
        deps.onBadgeRefresh?.(cwd)
        sendJson(res, 200, result)
        return
      }

      sendJson(res, 404, { ok: false, code: 'PLATES_NOT_FOUND', message: 'Not found.' })
    } catch (err) {
      if (err instanceof PlateCompileError) {
        sendJson(res, err.code === 'PLATES_INVALID_ID' ? 400 : 400, {
          ok: false,
          code: err.code,
          message: err.message,
        })
        return
      }
      sendJson(res, 500, {
        ok: false,
        code: 'PLATES_INVALID_SPEC',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  }
}

/** Match exact /api/plates/* routes for Cordis webServer.register. */
export const PLATES_HTTP_ROUTES = [
  '/api/plates/health',
  '/api/plates/list',
  '/api/plates/svg',
  '/api/plates/action',
  '/api/plates/mutate',
] as const
