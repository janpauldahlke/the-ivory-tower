import type { IncomingMessage, ServerResponse } from 'node:http'
import { sendJson } from 'the-ivory-tower/host-kit'
import {
  formatHealthSummary,
  type LibrarySortKey,
  type LibraryTagMode,
  type LibraryTypeFilter,
} from '../core/libraryViewModel.ts'
import type { FundusVault } from '../core/vault.ts'
import { VERSION, PLUGIN } from '../shared/types.ts'
import type { FundusVisionController } from './vision.ts'

function readBody(req: IncomingMessage, limit = 16 * 1024 * 1024): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > limit) {
        reject(new Error('BODY_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function parseQuery(url: string): URLSearchParams {
  const q = url.includes('?') ? url.slice(url.indexOf('?') + 1) : ''
  return new URLSearchParams(q)
}

export type ShelfBadgeRefresh = () => void

export function createFundusHttpHandler(
  vault: FundusVault,
  opts?: { onMutate?: ShelfBadgeRefresh; vision?: FundusVisionController },
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    try {
      const method = (req.method || 'GET').toUpperCase()
      const rawUrl = req.url || '/'
      const path = rawUrl.split('?')[0] || '/'

      if (method === 'GET' && path === '/api/fundus/health') {
        const stats = vault.getStats()
        sendJson(res, 200, {
          ok: true,
          plugin: PLUGIN,
          version: VERSION,
          vaultDir: vault.vaultDir,
          summary: formatHealthSummary(stats),
          stats,
        })
        return
      }

      if (method === 'GET' && path === '/api/fundus/library') {
        const q = parseQuery(rawUrl)
        const rawTags: string[] = []
        for (const t of q.getAll('tag')) {
          if (t.trim()) rawTags.push(t.trim())
        }
        const csvTags = q.get('tags')
        if (csvTags) {
          for (const part of csvTags.split(',')) {
            if (part.trim()) rawTags.push(part.trim())
          }
        }
        const rawType = q.get('type')
        const type: LibraryTypeFilter =
          rawType === 'documents' || rawType === 'web' || rawType === 'images' ? rawType : 'all'
        const rawTagMode = q.get('tagMode')
        const tagMode: LibraryTagMode = rawTagMode === 'or' ? 'or' : 'and'
        const rawSort = q.get('sort')
        const sort: LibrarySortKey | undefined =
          rawSort === 'newest' ||
          rawSort === 'relevance' ||
          rawSort === 'title' ||
          rawSort === 'type' ||
          rawSort === 'length'
            ? rawSort
            : undefined
        const limit = Math.min(200, Math.max(1, Number(q.get('limit') || 50) || 50))
        const offset = Math.max(0, Number(q.get('offset') || 0) || 0)
        const result = vault.browseLibrary({
          query: q.get('q') ?? '',
          type,
          tags: rawTags,
          tagMode,
          sort,
          limit,
          offset,
        })
        sendJson(res, 200, result)
        return
      }

      if (method === 'GET' && path === '/api/fundus/search') {
        const q = parseQuery(rawUrl)
        const result = vault.search({
          query: q.get('q') ?? '',
          kind: (q.get('kind') as 'all' | 'passage' | 'source' | 'media') || 'all',
          tag: q.get('tag') || undefined,
          language: q.get('lang') || undefined,
          limit: Math.min(50, Math.max(1, Number(q.get('limit') || 8) || 8)),
        })
        sendJson(res, 200, { ...result, stats: vault.getStats() })
        return
      }

      if (method === 'GET' && path === '/api/fundus/item') {
        const q = parseQuery(rawUrl)
        const id = q.get('id') || ''
        const includePassages = q.get('includePassages') === '1' || q.get('includePassages') === 'true'
        const result = vault.read({ id, includePassages })
        if (!result.ok && result.code === 'NOT_FOUND') {
          sendJson(res, 404, result)
          return
        }
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      if (method === 'GET' && path === '/api/fundus/unimported-missions') {
        const q = parseQuery(rawUrl)
        const cwd = q.get('cwd') || undefined
        const missionsDir = q.get('missionsDir') || undefined
        const missions = vault.listUnimportedWebMissions(cwd, missionsDir)
        sendJson(res, 200, { ok: true, missions, stats: vault.getStats() })
        return
      }

      if (method === 'GET' && path === '/api/fundus/blob') {
        const q = parseQuery(rawUrl)
        const sourceId = q.get('sourceId') || ''
        const item = vault.read({ id: sourceId })
        if (!item.ok || item.kind !== 'media') {
          sendJson(res, 404, { ok: false, code: 'NOT_FOUND', message: 'Media not found' })
          return
        }
        const rel = (
          vault.db
            .prepare('SELECT blob_rel_path FROM sources WHERE source_id = ?')
            .get(sourceId) as { blob_rel_path: string } | undefined
        )?.blob_rel_path
        if (!rel) {
          sendJson(res, 404, { ok: false, code: 'NOT_FOUND', message: 'Blob missing' })
          return
        }
        const bytes = vault.blobs.readBlob(rel)
        if (!bytes) {
          sendJson(res, 404, { ok: false, code: 'NOT_FOUND', message: 'Blob missing' })
          return
        }
        const mime = String(item.mimeType || 'application/octet-stream')
        const headers: Record<string, string> = {
          'content-type': mime,
          'content-length': String(bytes.length),
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        }
        if (mime === 'image/svg+xml') {
          headers['content-security-policy'] = 'sandbox'
        }
        res.writeHead(200, headers)
        res.end(bytes)
        return
      }

      if (method === 'POST' && path === '/api/fundus/ingest') {
        let body: Record<string, unknown>
        try {
          const raw = await readBody(req)
          body = JSON.parse(raw.toString('utf8') || '{}') as Record<string, unknown>
        } catch (err) {
          const msg =
            err instanceof Error && err.message === 'BODY_TOO_LARGE'
              ? 'Body exceeds 16 MiB'
              : 'Invalid JSON'
          sendJson(res, 400, { ok: false, code: 'BAD_REQUEST', message: msg })
          return
        }
        const op = String(body.op || 'ingest')
        const exec = {
          cwd: typeof body.cwd === 'string' && body.cwd.trim() ? body.cwd.trim() : undefined,
          sessionId:
            typeof body.sessionId === 'string' && body.sessionId.trim()
              ? body.sessionId.trim()
              : undefined,
        }
        let result: Record<string, unknown>
        if (
          (op === 'ingest' || op === 'tag_media') &&
          typeof body.fileBase64 === 'string' &&
          body.fileBase64.trim()
        ) {
          const stripped = body.fileBase64.trim().replace(/^data:[^;]+;base64,/, '')
          const bytes = Buffer.from(stripped, 'base64')
          const filename =
            typeof body.filename === 'string' && body.filename.trim()
              ? body.filename.trim()
              : 'upload.txt'
          result = vault.ingestBuffer({
            bytes,
            filename,
            meta: {
              title: typeof body.title === 'string' ? body.title : undefined,
              citation: typeof body.citation === 'string' ? body.citation : undefined,
              author: typeof body.author === 'string' ? body.author : undefined,
              publishedDate: typeof body.publishedDate === 'string' ? body.publishedDate : undefined,
              language: typeof body.language === 'string' ? body.language : undefined,
              license: typeof body.license === 'string' ? body.license : undefined,
              originUrl: typeof body.originUrl === 'string' ? body.originUrl : undefined,
              tags: Array.isArray(body.tags) ? (body.tags as string[]) : undefined,
            },
            caption: typeof body.caption === 'string' ? body.caption : undefined,
            attribution: typeof body.attribution === 'string' ? body.attribution : undefined,
            cwd: exec.cwd,
          })
        } else if (op === 'ingest') {
          result = await vault.executeTailTool('fundus_ingest', body, exec)
        } else if (op === 'import_mission') {
          result = await vault.executeTailTool('fundus_import_mission', body, exec)
        } else if (op === 'tag_media') {
          result = await vault.executeTailTool('fundus_tag_media', body, exec)
        } else if (op === 'stage_media') {
          result = await vault.stageMediaToGalley(
            {
              sourceId: typeof body.sourceId === 'string' ? body.sourceId : undefined,
              packetId: typeof body.packetId === 'string' ? body.packetId : undefined,
              slotMode:
                body.slotMode === 'media-right' ||
                body.slotMode === 'media-left' ||
                body.slotMode === 'media-below'
                  ? body.slotMode
                  : undefined,
              insertBlock: Boolean(body.insertBlock),
              sheetId: typeof body.sheetId === 'string' ? body.sheetId : undefined,
              beforeId: typeof body.beforeId === 'string' ? body.beforeId : undefined,
              afterId: typeof body.afterId === 'string' ? body.afterId : undefined,
              actor: body.actor === 'agent' ? 'agent' : 'human',
            },
            exec,
          )
        } else if (op === 'insert_passage') {
          result = await vault.insertPassageToGalley(
            {
              passageId: typeof body.passageId === 'string' ? body.passageId : undefined,
              packetId: typeof body.packetId === 'string' ? body.packetId : undefined,
              sheetId: typeof body.sheetId === 'string' ? body.sheetId : undefined,
              beforeId: typeof body.beforeId === 'string' ? body.beforeId : undefined,
              afterId: typeof body.afterId === 'string' ? body.afterId : undefined,
              actor: body.actor === 'agent' ? 'agent' : 'human',
            },
            exec,
          )
        } else if (op === 'delete') {
          result = await vault.executeTailTool('fundus_delete', body, exec)
        } else {
          result = { ok: false, code: 'UNKNOWN_OP', message: `Unknown op ${op}` }
        }
        if (result.ok && op !== 'stage_media' && op !== 'insert_passage') opts?.onMutate?.()
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      if (method === 'GET' && path === '/api/fundus/vision/status') {
        if (!opts?.vision) {
          sendJson(res, 200, {
            ok: true,
            tier: 'none',
            models: [],
            preferredLocal: null,
            preferredCloud: null,
            untaggedCount: vault.listUntaggedMedia().length,
            progress: { running: false, done: 0, total: 0, tagged: 0, failed: 0, model: '' },
          })
          return
        }
        const status = await opts.vision.getStatus()
        sendJson(res, 200, status)
        return
      }

      if (method === 'POST' && path === '/api/fundus/media/auto-tag') {
        let body: Record<string, unknown>
        try {
          const raw = await readBody(req)
          body = JSON.parse(raw.toString('utf8') || '{}') as Record<string, unknown>
        } catch {
          sendJson(res, 400, { ok: false, code: 'BAD_REQUEST', message: 'Invalid JSON' })
          return
        }
        if (!opts?.vision) {
          sendJson(res, 400, {
            ok: false,
            code: 'NO_VISION_MODEL',
            message: 'No vision controller mounted',
          })
          return
        }
        if (body.cancel === true) {
          sendJson(res, 200, opts.vision.cancel())
          return
        }
        const result = await opts.vision.runBatch({
          provider: typeof body.provider === 'string' ? body.provider.trim() : undefined,
          model: typeof body.model === 'string' ? body.model.trim() : undefined,
          sourceIds: Array.isArray(body.sourceIds)
            ? (body.sourceIds as unknown[]).map((s) => String(s))
            : undefined,
          force: Boolean(body.force),
        })
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      if (method === 'POST' && path === '/api/fundus/media/update') {
        let body: Record<string, unknown>
        try {
          const raw = await readBody(req)
          body = JSON.parse(raw.toString('utf8') || '{}') as Record<string, unknown>
        } catch {
          sendJson(res, 400, { ok: false, code: 'BAD_REQUEST', message: 'Invalid JSON' })
          return
        }
        const sourceId = typeof body.sourceId === 'string' ? body.sourceId.trim() : ''
        const title = typeof body.title === 'string' ? body.title.trim() : ''
        const caption = typeof body.caption === 'string' ? body.caption.trim() : ''
        if (!sourceId || !title) {
          sendJson(res, 400, {
            ok: false,
            code: 'MISSING_FIELDS',
            message: 'sourceId and title are required',
          })
          return
        }
        const tags = Array.isArray(body.tags)
          ? (body.tags as unknown[]).map((x) => String(x).trim()).filter(Boolean)
          : undefined
        const result = vault.tagMedia({
          sourceId,
          title,
          caption,
          tags,
        })
        if (result.ok) opts?.onMutate?.()
        sendJson(res, result.ok ? 200 : 400, result)
        return
      }

      sendJson(res, 404, { ok: false, code: 'NOT_FOUND', message: `No route ${method} ${path}` })
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        code: 'INTERNAL',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  }
}

/** Multiplex exact /api/fundus/* paths through one Node http handler (tests / standalone). */
export function attachFundusRoutes(
  register: (route: {
    kind: 'exact'
    path: string
    handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
  }) => () => void,
  vault: FundusVault,
  opts?: { onMutate?: ShelfBadgeRefresh; vision?: FundusVisionController },
): () => void {
  const handler = createFundusHttpHandler(vault, opts)
  const paths = [
    '/api/fundus/health',
    '/api/fundus/library',
    '/api/fundus/search',
    '/api/fundus/item',
    '/api/fundus/blob',
    '/api/fundus/unimported-missions',
    '/api/fundus/ingest',
    '/api/fundus/vision/status',
    '/api/fundus/media/auto-tag',
    '/api/fundus/media/update',
  ]
  const disposers = paths.map((path) =>
    register({
      kind: 'exact',
      path,
      handler: (req, res) => {
        void handler(req, res)
      },
    }),
  )
  return () => {
    for (const d of disposers) d()
  }
}
