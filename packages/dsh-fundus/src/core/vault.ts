import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type {
  FundusAttachmentAdmissionInput,
  FundusAttachmentAdmissionReceipt,
  FundusQuoteVerification,
  FundusSearchKind,
  FundusSourceKind,
  FundusVisionAdapter,
  GalleyInlineLike,
  GalleyPacketLike,
  GalleyPreflightWarningLike,
  GalleyServiceLike,
  SourceProvenanceLike,
  StudioTailToolDescriptor,
  StudioTailToolExecContext,
} from '../shared/types.ts'
import { PLUGIN } from '../shared/types.ts'
import { BlobStore, sha256Hex } from './blobs.ts'
import { chunkTextIntoPassages, preprocessWikiText } from './chunker.ts'
import type { ResolvedFundusConfig } from './config.ts'
import { sniffMedia } from './media.ts'
import {
  isAttachmentStorePath,
  listMissionIds,
  listUnimportedMissions,
  loadMissionPages,
  resolveMissionsRoot,
  resolveUserPath,
  shouldIngestPage,
  type UnimportedMissionSummary,
} from './missions.ts'

const MAX_ATTACHMENT_BYTES = 32 * 1024 * 1024
const ATTACHMENT_HASH_ID_RE = /^(?:sha256:)?([0-9a-f]{64})$/i
import {
  extractOfficeOrPdfText,
  FundusPdfNoTextLayerError,
  FundusZipGuardError,
  type OfficeKind,
} from './officePdfExtract.ts'
import { canonicalizeQuote, computeQuoteSha256, galleyInlinesToText, verifyQuote } from './quotes.ts'
import {
  isBrowseQuery,
  likeContainsPattern,
  sanitizeFts5Query,
  substringFallbackTokens,
} from './search.ts'
import {
  cleanDisplaySnippet,
  groupSearchRowsBySource,
  sortLibraryItems,
  type LibraryItem,
  type LibrarySortKey,
  type LibraryTagMode,
  type LibraryTypeFilter,
  type RawSearchHitForGrouping,
  type TagFacet,
} from './libraryViewModel.ts'

const ID_RE = /^(?:pas|src)-[0-9a-f]{12}$/

function textToLiteralGalleyInlines(raw: string): GalleyInlineLike[] {
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  const out: GalleyInlineLike[] = []
  for (let i = 0; i < lines.length; i += 1) {
    if (i > 0) out.push({ t: 'newline' })
    const line = lines[i]!
    if (line.length > 0) out.push({ t: 'text', v: line })
  }
  return out
}

function nowIso(): string {
  return new Date().toISOString()
}

function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  const set = new Set<string>()
  for (const t of tags) {
    const s = String(t ?? '')
      .trim()
      .toLowerCase()
    if (s) set.add(s)
  }
  return [...set].sort()
}

function mergeTags(a: string[], b: string[]): string[] {
  return normalizeTags([...a, ...b])
}

function sourceIdFor(kind: FundusSourceKind, blobSha256: string, normalizedUrl?: string): string {
  const key =
    kind === 'web-mission' && normalizedUrl
      ? `web-mission:${normalizedUrl}:${blobSha256}`
      : `${kind}:${blobSha256}`
  return `src-${sha256Hex(key).slice(0, 12)}`
}

function passageIdFor(sourceId: string, ordinal: number, quoteSha256: string): string {
  return `pas-${sha256Hex(`${sourceId}:${ordinal}:${quoteSha256}`).slice(0, 12)}`
}

function extOf(filePath: string): string {
  return extname(filePath).replace(/^\./, '').toLowerCase()
}

function kindFromExt(ext: string): FundusSourceKind | 'media-file' | null {
  if (ext === 'md') return 'markdown'
  if (ext === 'txt' || ext === 'wiki' || ext === 'csv') return 'text'
  if (ext === 'json') return 'json-pack'
  if (ext === 'docx') return 'docx'
  if (ext === 'odt') return 'odt'
  if (ext === 'pdf') return 'pdf'
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return 'media-file'
  return null
}

function isOfficeOrPdfKind(kind: FundusSourceKind | 'media-file'): kind is OfficeKind {
  return kind === 'docx' || kind === 'odt' || kind === 'pdf'
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'])

function extFromMediaType(mediaType: string | undefined): string | null {
  if (!mediaType) return null
  const mt = mediaType.trim().toLowerCase().split(';')[0]!.trim()
  if (mt === 'image/png') return 'png'
  if (mt === 'image/jpeg' || mt === 'image/jpg') return 'jpg'
  if (mt === 'image/webp') return 'webp'
  if (mt === 'image/gif') return 'gif'
  if (mt === 'image/svg+xml') return 'svg'
  return null
}

/**
 * Ensure chat-attachment image filenames carry a real extension so ingestBuffer
 * archives them as `src-*` media (dsh-attachment-local stores normalized objects
 * at `objects/<aa>/<sha256>` without an extension).
 */
function ensureImageFilename(
  filename: string,
  mediaType: string | undefined,
  bytes: Buffer,
): string {
  const clean = basename(filename || 'attachment')
  const ext = extOf(clean)
  if (IMAGE_EXTS.has(ext)) return clean
  const inferred = extFromMediaType(mediaType) ?? (() => {
    const sniff = sniffMedia(bytes)
    return sniff.ok ? sniff.ext : null
  })()
  if (!inferred) return clean
  if (!ext) return `${clean}.${inferred}`
  return `${clean}.${inferred}`
}

const SKIPPED_DIR_NAMES = new Set(['node_modules', 'galley-exports', 'almanac', 'dist', 'out'])
const SKIPPED_FILE_NAMES = new Set([
  'agents.md',
  'status.md',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'cordis.patch.yml',
])

function shouldSkipEntryName(name: string, isDir: boolean): boolean {
  if (!name || name.startsWith('.') || name.startsWith('~$')) return true
  const lower = name.toLowerCase()
  if (isDir) return SKIPPED_DIR_NAMES.has(lower)
  if (lower.endsWith('.tmp') || lower.endsWith('.swp')) return true
  return SKIPPED_FILE_NAMES.has(lower)
}

function slugifyTagPart(raw: string): string {
  return raw
    .replace(/ä/gi, 'ae')
    .replace(/ö/gi, 'oe')
    .replace(/ü/gi, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

function deriveFolderTags(segment: string): string[] {
  const parts = segment.split(/\s+[-–—]\s+/).map(slugifyTagPart).filter((s) => s.length >= 2 && !/^\d+$/.test(s))
  const full = slugifyTagPart(segment)
  const out = new Set<string>(parts)
  if (full.length >= 2 && !/^\d+$/.test(full)) out.add(full)
  return [...out]
}

function detectCourseTag(startDir: string): string | null {
  let cur = startDir
  for (let depth = 0; depth < 4; depth += 1) {
    const marker = join(cur, '.ivory-course.json')
    if (existsSync(marker)) {
      try {
        const parsed = JSON.parse(readFileSync(marker, 'utf8')) as { slug?: unknown }
        if (typeof parsed?.slug === 'string' && parsed.slug.trim()) {
          return `course:${parsed.slug.trim().toLowerCase()}`
        }
      } catch {
        /* ignore malformed course marker */
      }
    }
    const parent = dirname(cur)
    if (parent === cur) break
    cur = parent
  }
  return null
}

function unquoteYamlScalar(raw: string): string {
  const t = raw.trim()
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim()
  }
  return t
}

function parseYamlFrontmatter(rawText: string): IngestMeta {
  if (!rawText.startsWith('---\n') && !rawText.startsWith('---\r\n')) return {}
  const end = rawText.indexOf('\n---', 4)
  if (end < 0) return {}
  const block = rawText.slice(4, end).replace(/\r\n/g, '\n')
  const meta: IngestMeta = {}
  const tags: string[] = []
  let inTagsList = false

  for (const line of block.split('\n')) {
    if (inTagsList) {
      const itemMatch = /^\s*-\s+(.+)$/.exec(line)
      if (itemMatch) {
        const v = unquoteYamlScalar(itemMatch[1]!)
        if (v) tags.push(v)
        continue
      }
      if (/^\S/.test(line)) inTagsList = false
    }
    const kv = /^([A-Za-z0-9_]+)\s*:\s*(.*)$/.exec(line)
    if (!kv) continue
    const key = kv[1]!.toLowerCase()
    const rawVal = kv[2]!.trim()
    if (key === 'tags') {
      if (!rawVal) {
        inTagsList = true
      } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
        for (const p of rawVal.slice(1, -1).split(',')) {
          const v = unquoteYamlScalar(p)
          if (v) tags.push(v)
        }
      } else {
        const v = unquoteYamlScalar(rawVal)
        if (v) tags.push(v)
      }
      continue
    }
    const val = unquoteYamlScalar(rawVal)
    if (!val) continue
    if (key === 'title') meta.title = val
    else if (key === 'author') meta.author = val
    else if (key === 'citation') meta.citation = val
    else if (key === 'publisheddate' || key === 'published_date' || key === 'date') meta.publishedDate = val
    else if (key === 'language' || key === 'lang') meta.language = val
    else if (key === 'license') meta.license = val
    else if (key === 'originurl' || key === 'origin_url' || key === 'url') meta.originUrl = val
  }
  if (tags.length > 0) meta.tags = normalizeTags(tags)
  return meta
}

export interface IngestMeta {
  title?: string
  citation?: string
  author?: string
  publishedDate?: string
  language?: string
  license?: string
  originUrl?: string
  originPath?: string
  tags?: string[]
  missionId?: string
  artifactId?: string
}

export class FundusVault {
  readonly db: DatabaseSync
  readonly blobs: BlobStore
  readonly vaultDir: string
  readonly maxPassageChars: number
  private visionAdapters = new Map<string, FundusVisionAdapter>()
  private galleyAdapter: GalleyServiceLike | null = null

  constructor(config: ResolvedFundusConfig) {
    this.vaultDir = config.vaultDir
    this.maxPassageChars = config.maxPassageChars
    mkdirSync(this.vaultDir, { recursive: true })
    this.blobs = new BlobStore(this.vaultDir)
    this.db = new DatabaseSync(join(this.vaultDir, 'fundus.sqlite'))
    this.db.exec('PRAGMA journal_mode = WAL;')
    this.db.exec('PRAGMA synchronous = NORMAL;')
    this.db.exec('PRAGMA foreign_keys = ON;')
    this.db.exec('PRAGMA busy_timeout = 3000;')
    this.migrate()
  }

  close(): void {
    this.db.close()
  }

  private migrate(): void {
    this.db.exec(`
CREATE TABLE IF NOT EXISTS sources (
  source_id        TEXT PRIMARY KEY,
  source_kind      TEXT NOT NULL,
  title            TEXT NOT NULL,
  citation         TEXT NOT NULL DEFAULT '',
  author           TEXT NOT NULL DEFAULT '',
  published_date   TEXT NOT NULL DEFAULT '',
  language         TEXT NOT NULL DEFAULT 'en',
  license          TEXT NOT NULL DEFAULT '',
  origin_url       TEXT NOT NULL DEFAULT '',
  origin_path      TEXT NOT NULL DEFAULT '',
  mission_id       TEXT NOT NULL DEFAULT '',
  artifact_id      TEXT NOT NULL DEFAULT '',
  tags_json        TEXT NOT NULL DEFAULT '[]',
  blob_sha256      TEXT NOT NULL,
  blob_rel_path    TEXT NOT NULL,
  byte_length      INTEGER NOT NULL,
  passage_count    INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS passages (
  passage_id       TEXT PRIMARY KEY,
  source_id        TEXT NOT NULL REFERENCES sources(source_id) ON DELETE CASCADE,
  ordinal          INTEGER NOT NULL,
  section_heading  TEXT NOT NULL DEFAULT '',
  locator          TEXT NOT NULL,
  body             TEXT NOT NULL,
  canonical_body   TEXT NOT NULL,
  quote_sha256     TEXT NOT NULL,
  char_count       INTEGER NOT NULL,
  UNIQUE(source_id, ordinal)
);

CREATE INDEX IF NOT EXISTS idx_passages_source ON passages(source_id, ordinal);
CREATE INDEX IF NOT EXISTS idx_passages_quote_hash ON passages(quote_sha256);

CREATE TABLE IF NOT EXISTS media_meta (
  source_id          TEXT PRIMARY KEY REFERENCES sources(source_id) ON DELETE CASCADE,
  mime_type          TEXT NOT NULL,
  width_px           INTEGER,
  height_px          INTEGER,
  caption            TEXT NOT NULL DEFAULT '',
  attribution        TEXT NOT NULL DEFAULT '',
  vision_status      TEXT NOT NULL DEFAULT 'none',
  vision_description TEXT NOT NULL DEFAULT '',
  ocr_text           TEXT NOT NULL DEFAULT '',
  vision_model       TEXT NOT NULL DEFAULT ''
);

CREATE VIRTUAL TABLE IF NOT EXISTS fundus_fts USING fts5(
  entry_id UNINDEXED,
  entry_kind UNINDEXED,
  source_id UNINDEXED,
  title,
  tags_text,
  caption_or_heading,
  body,
  tokenize = 'unicode61 remove_diacritics 2'
);
`)
  }

  getStats(): { sources: number; passages: number; media: number; blobs: number } {
    const sources = (
      this.db.prepare('SELECT COUNT(*) AS c FROM sources').get() as { c: number }
    ).c
    const passages = (
      this.db.prepare('SELECT COUNT(*) AS c FROM passages').get() as { c: number }
    ).c
    const media = (
      this.db.prepare('SELECT COUNT(*) AS c FROM media_meta').get() as { c: number }
    ).c
    const blobs = (
      this.db.prepare('SELECT COUNT(DISTINCT blob_sha256) AS c FROM sources').get() as {
        c: number
      }
    ).c
    return { sources, passages, media, blobs }
  }

  registerVisionAdapter(adapter: FundusVisionAdapter): () => void {
    this.visionAdapters.set(adapter.id, adapter)
    return () => {
      this.visionAdapters.delete(adapter.id)
    }
  }

  listUntaggedMedia(opts?: {
    force?: boolean
    sourceIds?: readonly string[]
  }): Array<{
    sourceId: string
    title: string
    mimeType: string
    blobRelPath: string
    tags: string[]
    caption: string
    visionStatus: string
  }> {
    const force = Boolean(opts?.force)
    const idFilter =
      Array.isArray(opts?.sourceIds) && opts.sourceIds.length > 0
        ? new Set(opts.sourceIds.map((s) => String(s).trim()).filter(Boolean))
        : null
    const rows = this.db
      .prepare(
        `SELECT s.source_id, s.title, s.blob_rel_path, s.tags_json,
                m.mime_type, m.caption, m.vision_status
         FROM sources s
         INNER JOIN media_meta m ON m.source_id = s.source_id
         WHERE m.mime_type != 'image/svg+xml'
         ORDER BY s.created_at DESC`,
      )
      .all() as Array<{
      source_id: string
      title: string
      blob_rel_path: string
      tags_json: string
      mime_type: string
      caption: string
      vision_status: string
    }>

    const out: Array<{
      sourceId: string
      title: string
      mimeType: string
      blobRelPath: string
      tags: string[]
      caption: string
      visionStatus: string
    }> = []

    for (const r of rows) {
      if (idFilter && !idFilter.has(r.source_id)) continue
      const caption = String(r.caption || '').trim()
      const title = String(r.title || '').trim()
      const vStatus = String(r.vision_status || 'none')
      const alreadyTagged =
        vStatus === 'done' || (caption.length > 0 && caption.toLowerCase() !== title.toLowerCase())
      if (!force && alreadyTagged) continue
      let tags: string[] = []
      try {
        const parsed = JSON.parse(r.tags_json || '[]')
        if (Array.isArray(parsed)) tags = parsed.map((t) => String(t))
      } catch {
        tags = []
      }
      out.push({
        sourceId: r.source_id,
        title,
        mimeType: r.mime_type,
        blobRelPath: r.blob_rel_path,
        tags,
        caption,
        visionStatus: vStatus,
      })
    }
    return out
  }

  applyVisionResult(input: {
    sourceId: string
    title?: string
    caption?: string
    description: string
    ocrText?: string
    suggestedTags?: readonly string[]
    model: string
  }): Record<string, unknown> {
    const existing = this.db
      .prepare('SELECT * FROM sources WHERE source_id = ?')
      .get(input.sourceId) as Record<string, unknown> | undefined
    if (!existing) {
      return { ok: false, code: 'NOT_FOUND', message: `Unknown source ${input.sourceId}` }
    }
    const media = this.db
      .prepare('SELECT * FROM media_meta WHERE source_id = ?')
      .get(input.sourceId) as Record<string, unknown> | undefined
    if (!media) {
      return { ok: false, code: 'NOT_MEDIA', message: `Source ${input.sourceId} is not media` }
    }

    let existingTags: string[] = []
    try {
      const parsed = JSON.parse(String(existing.tags_json || '[]'))
      if (Array.isArray(parsed)) existingTags = parsed.map((x) => String(x))
    } catch {
      existingTags = []
    }
    const mergedTags = normalizeTags([...existingTags, ...(input.suggestedTags ?? [])])
    const description = String(input.description || '').trim()
    const caption = String(input.caption || description).trim()
    const ocrText = String(input.ocrText || '').trim()
    const model = String(input.model || '').trim()
    const existingTitle = String(existing.title || '').trim()
    const nextTitle =
      typeof input.title === 'string' && input.title.trim().length > 0
        ? input.title.trim()
        : existingTitle || 'Image'
    const now = nowIso()

    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db
        .prepare(
          `UPDATE sources
           SET title = ?, tags_json = ?, updated_at = ?
           WHERE source_id = ?`,
        )
        .run(nextTitle, JSON.stringify(mergedTags), now, input.sourceId)

      this.db
        .prepare(
          `UPDATE media_meta
           SET caption = ?, vision_status = 'done', vision_description = ?, ocr_text = ?, vision_model = ?
           WHERE source_id = ?`,
        )
        .run(caption, description, ocrText, model, input.sourceId)

      this.db.prepare('DELETE FROM fundus_fts WHERE source_id = ?').run(input.sourceId)
      const ftsBody = [description, ocrText, String(media.attribution || '')]
        .filter(Boolean)
        .join('\n')
      this.db
        .prepare(
          `INSERT INTO fundus_fts (entry_id, entry_kind, source_id, title, tags_text, caption_or_heading, body)
           VALUES (?, 'media', ?, ?, ?, ?, ?)`,
        )
        .run(input.sourceId, input.sourceId, nextTitle, mergedTags.join(' '), caption, ftsBody)

      this.db.exec('COMMIT')
    } catch (err) {
      try {
        this.db.exec('ROLLBACK')
      } catch {
        /* ignore */
      }
      throw err
    }

    return {
      ok: true,
      sourceId: input.sourceId,
      title: nextTitle,
      caption,
      tags: mergedTags,
      visionModel: model,
    }
  }

  async autoTagMediaBatch(opts?: {
    adapter?: FundusVisionAdapter
    sourceIds?: readonly string[]
    force?: boolean
    signal?: AbortSignal
    onProgress?: (progress: {
      done: number
      total: number
      tagged: number
      failed: number
      currentSourceId?: string
    }) => void
  }): Promise<{
    ok: boolean
    code?: string
    message?: string
    total: number
    tagged: number
    failed: number
    cancelled: boolean
    model: string
    errors: Array<{ sourceId: string; message: string }>
  }> {
    const adapter = opts?.adapter ?? Array.from(this.visionAdapters.values())[0]
    if (!adapter) {
      return {
        ok: false,
        code: 'NO_VISION_ADAPTER',
        message: 'No vision adapter available',
        total: 0,
        tagged: 0,
        failed: 0,
        cancelled: false,
        model: '',
        errors: [],
      }
    }

    const items = this.listUntaggedMedia({
      force: opts?.force,
      sourceIds: opts?.sourceIds,
    })
    const total = items.length
    let done = 0
    let tagged = 0
    let failed = 0
    let cancelled = false
    let model = ''
    const errors: Array<{ sourceId: string; message: string }> = []

    for (const item of items) {
      if (opts?.signal?.aborted) {
        cancelled = true
        break
      }
      opts?.onProgress?.({ done, total, tagged, failed, currentSourceId: item.sourceId })
      try {
        const bytes = this.blobs.readBlob(item.blobRelPath)
        if (!bytes) {
          throw new Error('Blob missing on disk')
        }
        const res = await adapter.describeMedia({
          bytes,
          mimeType: item.mimeType,
          filename: item.title,
          hintTitle: item.title,
          signal: opts?.signal,
        })
        model = res.model || model
        const desc = String(res.description || '').trim()
        if (!desc) {
          throw new Error('Vision model returned empty description')
        }
        // Derive a concise title if current title looks like a raw filename (e.g. IMG_1234.jpg)
        const looksGeneric =
          /^(img|dsc|pxl|photo|image|screenshot|wa|pic|file|upload)[-_ \d.]*(\.[a-z0-9]{2,5})?$/i.test(
            item.title,
          ) || /\.(png|jpe?g|webp|gif)$/i.test(item.title)
        const derivedTitle = looksGeneric
          ? desc.split(/[.!?\n]/)[0].trim().slice(0, 72) || item.title
          : item.title
        this.applyVisionResult({
          sourceId: item.sourceId,
          title: derivedTitle,
          caption: desc,
          description: desc,
          ocrText: res.ocrText,
          suggestedTags: res.suggestedTags,
          model: res.model,
        })
        tagged += 1
      } catch (err) {
        if (opts?.signal?.aborted) {
          cancelled = true
          break
        }
        failed += 1
        const message = err instanceof Error ? err.message : String(err)
        errors.push({ sourceId: item.sourceId, message })
        try {
          this.db
            .prepare("UPDATE media_meta SET vision_status = 'failed' WHERE source_id = ?")
            .run(item.sourceId)
        } catch {
          /* ignore */
        }
      }
      done += 1
      opts?.onProgress?.({ done, total, tagged, failed })
    }

    return {
      ok: true,
      total,
      tagged,
      failed,
      cancelled,
      model,
      errors,
    }
  }

  setGalleyAdapter(galley: GalleyServiceLike | null): void {
    this.galleyAdapter = galley
  }

  private isMediaSource(sourceId: string): boolean {
    const row = this.db
      .prepare('SELECT 1 AS ok FROM media_meta WHERE source_id = ?')
      .get(sourceId) as { ok?: number } | undefined
    return Boolean(row?.ok)
  }

  private lookupPassage(passageId: string): {
    source_id: string
    canonical_body: string
    quote_sha256: string
  } | null {
    const row = this.db
      .prepare('SELECT source_id, canonical_body, quote_sha256 FROM passages WHERE passage_id = ?')
      .get(passageId) as { source_id: string; canonical_body: string; quote_sha256: string } | undefined
    return row ?? null
  }

  private lookupSourceBodies(sourceId: string): string | null {
    const src = this.db
      .prepare('SELECT source_id FROM sources WHERE source_id = ?')
      .get(sourceId)
    if (!src) return null
    const rows = this.db
      .prepare(
        'SELECT canonical_body FROM passages WHERE source_id = ? ORDER BY ordinal ASC',
      )
      .all(sourceId) as Array<{ canonical_body: string }>
    return rows.map((r) => r.canonical_body).join(' ')
  }

  verifyQuote(input: {
    text: string
    provenance: SourceProvenanceLike
  }): FundusQuoteVerification {
    return verifyQuote(input, {
      lookupPassage: (id) => this.lookupPassage(id),
      lookupSourceBodies: (id) => this.lookupSourceBodies(id),
    })
  }

  checkQuotes(
    packet: GalleyPacketLike,
    _cwd: string,
    annotations?: ReadonlyArray<{
      readonly id: string
      readonly blockId: string
      readonly body: readonly GalleyInlineLike[]
      readonly provenance?: SourceProvenanceLike
      readonly resolved: boolean
    }>,
  ): GalleyPreflightWarningLike[] {
    const warnings: GalleyPreflightWarningLike[] = []
    const blockSheetMap = new Map<string, string>()
    for (const sheetId of packet.sheetOrder) {
      const sheet = packet.sheets[sheetId]
      if (!sheet) continue
      for (const block of sheet.blocks) {
        blockSheetMap.set(block.id, sheetId)
        if (!block.provenance) {
          if (block.type === 'source_text') {
            warnings.push({
              code: 'FUNDUS_UNSOURCED_QUOTE_BLOCK',
              severity: 'warn',
              sheetId,
              blockId: block.id,
              message: `Block ${block.id} (source_text) has no provenance metadata attached.`,
            })
          }
          continue
        }
        const provSourceId = String(block.provenance.sourceId ?? '').trim()
        if (
          provSourceId.startsWith('src-') &&
          block.type !== 'source_text' &&
          this.isMediaSource(provSourceId)
        ) {
          // Verified archive media provenance on a figure/prose/task block has no text passages to match.
          continue
        }
        const text = galleyInlinesToText(block.body)
        const res = this.verifyQuote({ text, provenance: block.provenance })
        if (!res.ok) {
          warnings.push({
            code: res.code,
            severity: 'error',
            sheetId,
            blockId: block.id,
            message: `Block ${block.id} provenance ${block.provenance.sourceId}: ${res.message ?? res.code}`,
          })
        } else if (res.code === 'NON_FUNDUS_ID') {
          warnings.push({
            code: 'FUNDUS_UNVERIFIED_EXTERNAL_ID',
            severity: 'warn',
            sheetId,
            blockId: block.id,
            message: `Block ${block.id} provenance "${res.sourceId}" is an unverified external reference (not a Fundus pas-*/src-* ID).`,
          })
        }
      }
    }
    if (annotations?.length) {
      for (const ann of annotations) {
        if (ann.resolved || !ann.provenance) continue
        const text = galleyInlinesToText(ann.body)
        const res = this.verifyQuote({ text, provenance: ann.provenance })
        if (!res.ok) {
          warnings.push({
            code: res.code,
            severity: 'error',
            sheetId: blockSheetMap.get(ann.blockId),
            blockId: ann.blockId,
            message: `Annotation ${ann.id} (block ${ann.blockId}) provenance ${ann.provenance.sourceId}: ${res.message ?? res.code}`,
          })
        } else if (res.code === 'NON_FUNDUS_ID') {
          warnings.push({
            code: 'FUNDUS_UNVERIFIED_EXTERNAL_ID',
            severity: 'warn',
            sheetId: blockSheetMap.get(ann.blockId),
            blockId: ann.blockId,
            message: `Annotation ${ann.id} (block ${ann.blockId}) provenance "${res.sourceId}" is an unverified external reference (not a Fundus pas-*/src-* ID).`,
          })
        }
      }
    }
    return warnings
  }

  private upsertSourcePassages(opts: {
    sourceId: string
    kind: FundusSourceKind
    title: string
    meta: IngestMeta
    blob: { sha256: string; relPath: string; sizeBytes: number }
    tags: string[]
    passages: Array<{ sectionHeading: string; locator: string; body: string }>
    media?: {
      mimeType: string
      widthPx: number | null
      heightPx: number | null
      caption: string
      attribution: string
    }
  }): { created: boolean; passageCount: number; passageIds: string[] } {
    const ts = nowIso()
    const existing = this.db
      .prepare('SELECT * FROM sources WHERE source_id = ?')
      .get(opts.sourceId) as Record<string, unknown> | undefined

    this.db.exec('BEGIN IMMEDIATE')
    try {
      const prevTags = existing ? normalizeTags(JSON.parse(String(existing.tags_json || '[]'))) : []
      const tags = mergeTags(prevTags, opts.tags)
      const title =
        opts.title ||
        (existing ? String(existing.title) : '') ||
        'Untitled'
      const citation =
        (opts.meta.citation?.trim() || (existing ? String(existing.citation) : '')) ?? ''
      const author =
        (opts.meta.author?.trim() || (existing ? String(existing.author) : '')) ?? ''
      const publishedDate =
        (opts.meta.publishedDate?.trim() ||
          (existing ? String(existing.published_date) : '')) ??
        ''
      const language =
        (opts.meta.language?.trim() || (existing ? String(existing.language) : 'en')) || 'en'
      const license =
        (opts.meta.license?.trim() || (existing ? String(existing.license) : '')) ?? ''
      const originUrl =
        (opts.meta.originUrl?.trim() || (existing ? String(existing.origin_url) : '')) ?? ''
      const originPath =
        (opts.meta.originPath?.trim() || (existing ? String(existing.origin_path) : '')) ?? ''
      const missionId =
        (opts.meta.missionId?.trim() || (existing ? String(existing.mission_id) : '')) ?? ''
      const artifactId =
        (opts.meta.artifactId?.trim() || (existing ? String(existing.artifact_id) : '')) ?? ''

      this.db.prepare('DELETE FROM fundus_fts WHERE source_id = ?').run(opts.sourceId)
      this.db.prepare('DELETE FROM passages WHERE source_id = ?').run(opts.sourceId)
      this.db.prepare('DELETE FROM media_meta WHERE source_id = ?').run(opts.sourceId)

      if (existing) {
        this.db
          .prepare(
            `UPDATE sources SET source_kind=?, title=?, citation=?, author=?, published_date=?,
             language=?, license=?, origin_url=?, origin_path=?, mission_id=?, artifact_id=?,
             tags_json=?, blob_sha256=?, blob_rel_path=?, byte_length=?, passage_count=?, updated_at=?
             WHERE source_id=?`,
          )
          .run(
            opts.kind,
            title,
            citation,
            author,
            publishedDate,
            language,
            license,
            originUrl,
            originPath,
            missionId,
            artifactId,
            JSON.stringify(tags),
            opts.blob.sha256,
            opts.blob.relPath,
            opts.blob.sizeBytes,
            opts.passages.length,
            ts,
            opts.sourceId,
          )
      } else {
        this.db
          .prepare(
            `INSERT INTO sources (
              source_id, source_kind, title, citation, author, published_date, language, license,
              origin_url, origin_path, mission_id, artifact_id, tags_json, blob_sha256, blob_rel_path,
              byte_length, passage_count, created_at, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          )
          .run(
            opts.sourceId,
            opts.kind,
            title,
            citation,
            author,
            publishedDate,
            language,
            license,
            originUrl,
            originPath,
            missionId,
            artifactId,
            JSON.stringify(tags),
            opts.blob.sha256,
            opts.blob.relPath,
            opts.blob.sizeBytes,
            opts.passages.length,
            ts,
            ts,
          )
      }

      const tagsText = [...tags, license, author, publishedDate].filter(Boolean).join(' ')
      const insertPas = this.db.prepare(
        `INSERT INTO passages (
          passage_id, source_id, ordinal, section_heading, locator, body, canonical_body, quote_sha256, char_count
        ) VALUES (?,?,?,?,?,?,?,?,?)`,
      )
      const insertFts = this.db.prepare(
        `INSERT INTO fundus_fts (
          entry_id, entry_kind, source_id, title, tags_text, caption_or_heading, body
        ) VALUES (?,?,?,?,?,?,?)`,
      )

      const passageIds: string[] = []
      opts.passages.forEach((p, ordinal) => {
        const canonical = canonicalizeQuote(p.body)
        const qsha = computeQuoteSha256(p.body)
        const pid = passageIdFor(opts.sourceId, ordinal, qsha)
        passageIds.push(pid)
        insertPas.run(
          pid,
          opts.sourceId,
          ordinal,
          p.sectionHeading,
          p.locator,
          p.body,
          canonical,
          qsha,
          p.body.length,
        )
        insertFts.run(pid, 'passage', opts.sourceId, title, tagsText, p.sectionHeading, p.body)
      })

      if (opts.media) {
        this.db
          .prepare(
            `INSERT INTO media_meta (
              source_id, mime_type, width_px, height_px, caption, attribution,
              vision_status, vision_description, ocr_text, vision_model
            ) VALUES (?,?,?,?,?,?, 'none', '', '', '')`,
          )
          .run(
            opts.sourceId,
            opts.media.mimeType,
            opts.media.widthPx,
            opts.media.heightPx,
            opts.media.caption,
            opts.media.attribution,
          )
        insertFts.run(
          opts.sourceId,
          'media',
          opts.sourceId,
          title,
          tagsText,
          `${opts.media.caption} ${opts.media.attribution}`.trim(),
          '',
        )
      } else if (opts.passages.length === 0) {
        insertFts.run(opts.sourceId, 'passage', opts.sourceId, title, tagsText, '', '')
      }

      this.db.exec('COMMIT')
      return { created: !existing, passageCount: opts.passages.length, passageIds }
    } catch (err) {
      try {
        this.db.exec('ROLLBACK')
      } catch {
        /* ignore */
      }
      throw err
    }
  }

  ingestText(
    content: string,
    meta: IngestMeta & { title: string },
    kind: FundusSourceKind = 'text',
  ): Record<string, unknown> {
    const bytes = Buffer.from(content, 'utf8')
    const ext = kind === 'markdown' ? 'md' : kind === 'json-pack' ? 'json' : 'txt'
    const blob = this.blobs.putBlob(bytes, ext)
    const sourceId = sourceIdFor(kind, blob.sha256, meta.originUrl)
    const chunks = chunkTextIntoPassages(content, {
      maxPassageChars: this.maxPassageChars,
      locatorPrefix: meta.artifactId || undefined,
    })
    const result = this.upsertSourcePassages({
      sourceId,
      kind,
      title: meta.title,
      meta,
      blob,
      tags: normalizeTags(meta.tags),
      passages: chunks.map((c) => ({
        sectionHeading: c.sectionHeading,
        locator: c.locator,
        body: c.body,
      })),
    })
    return {
      ok: true,
      sourceId,
      passageCount: result.passageCount,
      deduplicated: blob.deduplicated,
      sha256: blob.sha256,
    }
  }

  /**
   * Ingest .docx / .odt / text-layer .pdf bytes: store original blob, index extracted Markdown/text.
   */
  ingestOfficeOrPdf(
    bytes: Buffer,
    kind: OfficeKind,
    meta: IngestMeta & { title: string },
  ): Record<string, unknown> {
    let extracted: string
    try {
      extracted = extractOfficeOrPdfText(kind, new Uint8Array(bytes))
    } catch (err) {
      if (err instanceof FundusPdfNoTextLayerError) {
        return {
          ok: false,
          code: err.code,
          message: err.message,
        }
      }
      if (err instanceof FundusZipGuardError) {
        return {
          ok: false,
          code: err.code,
          message: err.message,
        }
      }
      return {
        ok: false,
        code: 'EXTRACT_FAILED',
        message: err instanceof Error ? err.message : String(err),
      }
    }
    if (!extracted.trim()) {
      return {
        ok: false,
        code: 'EMPTY_CONTENT',
        message: `No extractable text from ${kind} file`,
      }
    }
    const blob = this.blobs.putBlob(bytes, kind)
    const sourceId = sourceIdFor(kind, blob.sha256, meta.originUrl)
    const chunks = chunkTextIntoPassages(extracted, {
      maxPassageChars: this.maxPassageChars,
      locatorPrefix: meta.artifactId || undefined,
    })
    const result = this.upsertSourcePassages({
      sourceId,
      kind,
      title: meta.title,
      meta,
      blob,
      tags: normalizeTags(meta.tags),
      passages: chunks.map((c) => ({
        sectionHeading: c.sectionHeading,
        locator: c.locator,
        body: c.body,
      })),
    })
    return {
      ok: true,
      sourceId,
      kind,
      passageCount: result.passageCount,
      deduplicated: blob.deduplicated,
      sha256: blob.sha256,
    }
  }

  listUnimportedWebMissions(cwd?: string, missionsDir?: string): UnimportedMissionSummary[] {
    const root = resolveMissionsRoot(cwd, missionsDir)
    return listUnimportedMissions(root, (artifactId) => {
      const row = this.db
        .prepare('SELECT 1 AS ok FROM sources WHERE artifact_id = ? LIMIT 1')
        .get(artifactId) as { ok?: number } | undefined
      return Boolean(row?.ok)
    })
  }

  ingestJsonPack(raw: string, meta: IngestMeta = {}): Record<string, unknown> {
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { ok: false, code: 'INVALID_JSON', message: 'Source pack is not valid JSON' }
    }
    let items: Array<Record<string, unknown>> = []
    if (Array.isArray(parsed)) items = parsed as Array<Record<string, unknown>>
    else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { sources?: unknown }).sources)) {
      items = (parsed as { sources: Array<Record<string, unknown>> }).sources
    } else {
      return {
        ok: false,
        code: 'INVALID_SOURCE_PACK',
        message: 'Expected { sources: [...] } or a top-level array',
      }
    }

    const sourceIds: string[] = []
    let totalPassages = 0
    let deduplicatedBlobs = 0
    for (const item of items) {
      const content = String(item.content ?? '')
      if (!content.trim()) continue
      const title = String(item.title ?? meta.title ?? 'Untitled')
      const res = this.ingestText(
        content,
        {
          title,
          citation: String(item.citation ?? meta.citation ?? ''),
          author: String(item.author ?? meta.author ?? ''),
          publishedDate: String(item.publishedDate ?? meta.publishedDate ?? ''),
          language: String(item.language ?? meta.language ?? 'en'),
          license: String(item.license ?? meta.license ?? ''),
          originUrl: String(item.originUrl ?? meta.originUrl ?? ''),
          tags: normalizeTags([...(meta.tags ?? []), ...((item.tags as string[]) ?? [])]),
        },
        'json-pack',
      )
      if (res.ok) {
        sourceIds.push(String(res.sourceId))
        totalPassages += Number(res.passageCount ?? 0)
        if (res.deduplicated) deduplicatedBlobs += 1
      }
    }
    return {
      ok: true,
      ingestedSources: sourceIds.length,
      totalPassages,
      deduplicatedBlobs,
      sourceIds,
    }
  }

  ingestFile(filePath: string, meta: IngestMeta = {}, cwd?: string): Record<string, unknown> {
    const abs = resolveUserPath(filePath, cwd)
    if (!existsSync(abs)) {
      return { ok: false, code: 'FILE_NOT_FOUND', message: `File not found: ${filePath}` }
    }
    const st = statSync(abs)
    if (st.isDirectory()) {
      return this.ingestDirectory(abs, meta)
    }
    const courseTag = detectCourseTag(dirname(abs))
    const baseTags = courseTag ? mergeTags(meta.tags ?? [], [courseTag]) : normalizeTags(meta.tags)
    const effectiveMeta: IngestMeta = { ...meta, tags: baseTags }

    const ext = extOf(abs)
    const kind = kindFromExt(ext)
    if (!kind) {
      return {
        ok: false,
        code: 'UNSUPPORTED_FILE',
        message: `Unsupported extension .${ext}`,
      }
    }
    if (kind === 'media-file') {
      return this.tagMedia({
        filePath: abs,
        title: effectiveMeta.title || basename(abs),
        caption: effectiveMeta.citation || effectiveMeta.title || basename(abs),
        tags: effectiveMeta.tags,
        license: effectiveMeta.license,
        originUrl: effectiveMeta.originUrl,
        language: effectiveMeta.language,
      })
    }
    if (isOfficeOrPdfKind(kind)) {
      const bytes = readFileSync(abs)
      if (!bytes.length) {
        return {
          ok: false,
          code: 'EMPTY_CONTENT',
          message: `File is empty: ${basename(abs)}`,
        }
      }
      return this.ingestOfficeOrPdf(bytes, kind, {
        ...effectiveMeta,
        title: effectiveMeta.title || basename(abs, extname(abs)),
        originPath: abs,
      })
    }
    const raw = readFileSync(abs, 'utf8')
    if (!raw.trim()) {
      return {
        ok: false,
        code: 'EMPTY_CONTENT',
        message: `File is empty: ${basename(abs)}`,
      }
    }
    if (kind === 'json-pack') {
      return this.ingestJsonPack(raw, { ...effectiveMeta, originPath: abs })
    }
    const fm = kind === 'markdown' ? parseYamlFrontmatter(raw) : {}
    const textContent = ext === 'wiki' ? preprocessWikiText(raw) : raw
    const mergedTags = mergeTags(effectiveMeta.tags ?? [], fm.tags ?? [])
    return this.ingestText(
      textContent,
      {
        title: effectiveMeta.title || fm.title || basename(abs, extname(abs)),
        citation: effectiveMeta.citation || fm.citation,
        author: effectiveMeta.author || fm.author,
        publishedDate: effectiveMeta.publishedDate || fm.publishedDate,
        language: effectiveMeta.language || fm.language,
        license: effectiveMeta.license || fm.license,
        originUrl: effectiveMeta.originUrl || fm.originUrl,
        originPath: abs,
        tags: mergedTags,
      },
      kind,
    )
  }

  ingestBuffer(input: {
    bytes: Buffer
    filename: string
    meta?: IngestMeta
    caption?: string
    attribution?: string
    cwd?: string
  }): Record<string, unknown> {
    if (!Buffer.isBuffer(input.bytes) || input.bytes.length === 0) {
      return { ok: false, code: 'EMPTY_CONTENT', message: 'Uploaded file is empty' }
    }
    const cleanName = basename(input.filename || 'upload.txt')
    const ext = extOf(cleanName)
    const kind = kindFromExt(ext)
    const courseTag = input.cwd ? detectCourseTag(input.cwd) : null
    const baseTags = courseTag
      ? mergeTags(input.meta?.tags ?? [], [courseTag])
      : normalizeTags(input.meta?.tags)
    const effectiveMeta: IngestMeta = { ...(input.meta ?? {}), tags: baseTags }

    const mediaSniff = sniffMedia(input.bytes)
    if (kind === 'media-file' || (!kind && mediaSniff.ok)) {
      if (!mediaSniff.ok) return mediaSniff as unknown as Record<string, unknown>
      const blob = this.blobs.putBlob(input.bytes, mediaSniff.ext)
      const sourceId = sourceIdFor('media', blob.sha256)
      const title = effectiveMeta.title || basename(cleanName, extname(cleanName)) || cleanName
      const caption = (input.caption ?? effectiveMeta.citation ?? title).trim()
      this.upsertSourcePassages({
        sourceId,
        kind: 'media',
        title,
        meta: {
          ...effectiveMeta,
          originPath: cleanName,
        },
        blob,
        tags: baseTags,
        passages: [],
        media: {
          mimeType: mediaSniff.mimeType,
          widthPx: mediaSniff.widthPx,
          heightPx: mediaSniff.heightPx,
          caption,
          attribution: input.attribution ?? '',
        },
      })
      return {
        ok: true,
        kind: 'media',
        sourceId,
        sha256: blob.sha256,
        mimeType: mediaSniff.mimeType,
        widthPx: mediaSniff.widthPx,
        heightPx: mediaSniff.heightPx,
        deduplicated: blob.deduplicated,
      }
    }

    if (!kind) {
      return {
        ok: false,
        code: 'UNSUPPORTED_FILE',
        message: `Unsupported extension .${ext || '?'}`,
      }
    }

    if (isOfficeOrPdfKind(kind)) {
      return this.ingestOfficeOrPdf(input.bytes, kind, {
        ...effectiveMeta,
        title: effectiveMeta.title || basename(cleanName, extname(cleanName)) || cleanName,
        originPath: cleanName,
      })
    }

    const raw = input.bytes.toString('utf8')
    if (!raw.trim()) {
      return { ok: false, code: 'EMPTY_CONTENT', message: `File is empty: ${cleanName}` }
    }
    if (kind === 'json-pack') {
      return this.ingestJsonPack(raw, { ...effectiveMeta, originPath: cleanName })
    }
    const fm = kind === 'markdown' ? parseYamlFrontmatter(raw) : {}
    const textContent = ext === 'wiki' ? preprocessWikiText(raw) : raw
    const mergedTags = mergeTags(baseTags, fm.tags ?? [])
    return this.ingestText(
      textContent,
      {
        title: effectiveMeta.title || fm.title || basename(cleanName, extname(cleanName)) || cleanName,
        citation: effectiveMeta.citation || fm.citation,
        author: effectiveMeta.author || fm.author,
        publishedDate: effectiveMeta.publishedDate || fm.publishedDate,
        language: effectiveMeta.language || fm.language,
        license: effectiveMeta.license || fm.license,
        originUrl: effectiveMeta.originUrl || fm.originUrl,
        originPath: cleanName,
        tags: mergedTags,
      },
      kind,
    )
  }

  /**
   * First-class chat attachment admission: read a host-side verbatim copy and
   * ingest with human-origin provenance (`dsh-attachment://…` + `chat-attachment` tag).
   * Never throws — office/PDF extract failures become `{ ok: false, code }`.
   */
  admitAttachment(input: FundusAttachmentAdmissionInput): FundusAttachmentAdmissionReceipt {
    const attachmentId =
      typeof input?.attachmentId === 'string' && input.attachmentId.trim()
        ? input.attachmentId.trim()
        : ''
    const filename =
      typeof input?.filename === 'string' && input.filename.trim()
        ? input.filename.trim()
        : 'attachment'
    if (!attachmentId) {
      return {
        ok: false,
        code: 'INVALID_ATTACHMENT',
        message: 'attachmentId is required',
        attachmentId: '',
        filename,
      }
    }
    if (typeof input?.hostPath !== 'string' || !input.hostPath.trim()) {
      return {
        ok: false,
        code: 'INVALID_ATTACHMENT',
        message: 'hostPath is required',
        attachmentId,
        filename,
      }
    }

    try {
      const abs = resolveUserPath(input.hostPath, input.cwd)
      if (!existsSync(abs)) {
        return {
          ok: false,
          code: 'FILE_NOT_FOUND',
          message: `Attachment file not found: ${input.hostPath}`,
          attachmentId,
          filename,
        }
      }
      // Symlinks are resolved via realpathSync; the real target must sit under
      // a known attachments/v1 root unless allowWorkspacePath is set.
      let realPath = abs
      try {
        const lst = lstatSync(abs)
        if (lst.isSymbolicLink()) {
          try {
            realPath = realpathSync(abs)
          } catch {
            return {
              ok: false,
              code: 'FUNDUS_ATTACHMENT_PATH_DENIED',
              message: `Attachment symlink could not be resolved: ${input.hostPath}`,
              attachmentId,
              filename,
            }
          }
        } else {
          try {
            realPath = realpathSync(abs)
          } catch {
            realPath = abs
          }
        }
      } catch {
        return {
          ok: false,
          code: 'FILE_NOT_FOUND',
          message: `Attachment file not found: ${input.hostPath}`,
          attachmentId,
          filename,
        }
      }
      if (input.allowWorkspacePath !== true && !isAttachmentStorePath(realPath)) {
        return {
          ok: false,
          code: 'FUNDUS_ATTACHMENT_PATH_DENIED',
          message: `Attachment path outside store: ${input.hostPath}`,
          attachmentId,
          filename,
        }
      }
      const st = statSync(realPath)
      if (!st.isFile()) {
        return {
          ok: false,
          code: 'NOT_A_FILE',
          message: `Attachment path is not a regular file: ${input.hostPath}`,
          attachmentId,
          filename,
        }
      }
      if (st.size > MAX_ATTACHMENT_BYTES) {
        return {
          ok: false,
          code: 'FUNDUS_ATTACHMENT_TOO_LARGE',
          message: `Attachment exceeds ${MAX_ATTACHMENT_BYTES} bytes: ${filename}`,
          attachmentId,
          filename,
        }
      }

      const bytes = readFileSync(realPath)
      if (!bytes.length) {
        return {
          ok: false,
          code: 'EMPTY_CONTENT',
          message: `Attachment is empty: ${filename}`,
          attachmentId,
          filename,
        }
      }

      const hashMatch = ATTACHMENT_HASH_ID_RE.exec(attachmentId)
      if (hashMatch) {
        const digest = sha256Hex(bytes)
        if (digest.toLowerCase() !== hashMatch[1]!.toLowerCase()) {
          return {
            ok: false,
            code: 'FUNDUS_ATTACHMENT_HASH_MISMATCH',
            message: `Attachment sha256 does not match attachmentId`,
            attachmentId,
            filename,
          }
        }
      }

      const kind = input.kind === 'image' ? 'image' : 'file'
      const cleanFilename =
        kind === 'image'
          ? ensureImageFilename(filename, input.mediaType, bytes)
          : basename(filename)

      const originUrl = `dsh-attachment://${attachmentId}/${encodeURIComponent(cleanFilename)}`
      const res = this.ingestBuffer({
        bytes,
        filename: cleanFilename,
        cwd: input.cwd,
        meta: {
          title: basename(cleanFilename, extname(cleanFilename)) || cleanFilename,
          originUrl,
          originPath: realPath,
          tags: ['chat-attachment'],
        },
      })

      if (!res.ok) {
        return {
          ok: false,
          code: typeof res.code === 'string' ? res.code : 'INGEST_FAILED',
          message: typeof res.message === 'string' ? res.message : 'Fundus ingest failed',
          attachmentId,
          filename,
        }
      }

      const sourceKind =
        typeof res.kind === 'string' ? (res.kind as FundusSourceKind) : undefined
      return {
        ok: true,
        attachmentId,
        filename,
        sourceId: typeof res.sourceId === 'string' ? res.sourceId : undefined,
        sourceKind,
        sha256: typeof res.sha256 === 'string' ? res.sha256 : undefined,
        passageCount:
          typeof res.passageCount === 'number' && Number.isFinite(res.passageCount)
            ? res.passageCount
            : sourceKind === 'media'
              ? 0
              : undefined,
        deduplicated: Boolean(res.deduplicated),
      }
    } catch (err) {
      if (err instanceof FundusPdfNoTextLayerError || err instanceof FundusZipGuardError) {
        return {
          ok: false,
          code: err.code,
          message: err.message,
          attachmentId,
          filename,
        }
      }
      return {
        ok: false,
        code: 'ADMIT_FAILED',
        message: err instanceof Error ? err.message : String(err),
        attachmentId,
        filename,
      }
    }
  }

  ingestDirectory(dirPath: string, meta: IngestMeta = {}): Record<string, unknown> {
    const sourceIds: string[] = []
    const byKind = { documents: 0, media: 0 }
    let totalPassages = 0
    let deduplicatedBlobs = 0
    let ingestedSources = 0
    let skippedFiles = 0
    const rootCourseTag = detectCourseTag(dirPath)
    const rootTags = rootCourseTag ? mergeTags(meta.tags ?? [], [rootCourseTag]) : normalizeTags(meta.tags)

    const walk = (dir: string, folderTags: string[]) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const name = entry.name
        const isDir = entry.isDirectory()
        if (shouldSkipEntryName(name, isDir)) {
          if (!isDir) skippedFiles += 1
          continue
        }
        const p = join(dir, name)
        if (isDir) {
          walk(p, mergeTags(folderTags, deriveFolderTags(name)))
          continue
        }
        if (!entry.isFile()) continue
        const kind = kindFromExt(extOf(p))
        if (!kind) {
          skippedFiles += 1
          continue
        }
        const res = this.ingestFile(p, {
          ...meta,
          // Never reuse a single-file title across every file in a directory walk
          title: undefined,
          tags: folderTags,
        })
        if (res.ok) {
          if (Array.isArray(res.sourceIds)) {
            const count = Number(res.ingestedSources ?? res.sourceIds.length)
            sourceIds.push(...(res.sourceIds as string[]))
            ingestedSources += count
            byKind.documents += count
            totalPassages += Number(res.totalPassages ?? 0)
            deduplicatedBlobs += Number(res.deduplicatedBlobs ?? 0)
          } else if (res.sourceId) {
            sourceIds.push(String(res.sourceId))
            ingestedSources += 1
            if (kind === 'media-file') byKind.media += 1
            else byKind.documents += 1
            totalPassages += Number(res.passageCount ?? 0)
            if (res.deduplicated) deduplicatedBlobs += 1
          }
        } else {
          skippedFiles += 1
        }
      }
    }
    walk(dirPath, rootTags)
    return {
      ok: true,
      ingestedSources,
      byKind,
      totalPassages,
      deduplicatedBlobs,
      skippedFiles,
      sourceIds,
      vaultStats: this.getStats(),
    }
  }

  importMission(args: {
    missionId?: string
    missionsDir?: string
    tags?: string[]
    license?: string
    includeThin?: boolean
    cwd?: string
    importAll?: boolean
  }): Record<string, unknown> {
    const root = resolveMissionsRoot(args.cwd, args.missionsDir)
    const ids = listMissionIds(root, args.missionId, args.importAll ?? !args.missionId)
    const sourceIds: string[] = []
    const importedMap: Array<{
      artifactId: string
      missionId: string
      sourceId: string
      title: string
      passageIds: string[]
    }> = []
    let importedSources = 0
    let importedPassages = 0
    let skippedNonFull = 0
    const importedMissions = new Set<string>()

    for (const mid of ids) {
      const pages = loadMissionPages(root, mid)
      for (const art of pages) {
        const gate = shouldIngestPage(art.page, Boolean(args.includeThin))
        if (!gate.ingest) {
          skippedNonFull += 1
          continue
        }
        const content = art.page.content
        const bytes = Buffer.from(content, 'utf8')
        const blob = this.blobs.putBlob(bytes, 'md')
        const normalizedUrl = art.page.normalized_url || art.page.finalUrl || art.page.url
        const sourceId = sourceIdFor('web-mission', blob.sha256, normalizedUrl)
        const chunks = chunkTextIntoPassages(content, {
          maxPassageChars: this.maxPassageChars,
          locatorPrefix: art.page.artifact_id,
        })
        const result = this.upsertSourcePassages({
          sourceId,
          kind: 'web-mission',
          title: art.page.title || art.page.artifact_id,
          meta: {
            originUrl: art.page.finalUrl || art.page.url,
            missionId: art.missionId,
            artifactId: art.page.artifact_id,
            license: args.license,
            tags: args.tags,
            publishedDate: art.page.fetchedAt?.slice(0, 10),
            citation: art.page.finalUrl || art.page.url,
          },
          blob,
          tags: normalizeTags(args.tags),
          passages: chunks.map((c) => ({
            sectionHeading: c.sectionHeading,
            locator: c.locator,
            body: c.body,
          })),
        })
        sourceIds.push(sourceId)
        importedMap.push({
          artifactId: art.page.artifact_id,
          missionId: art.missionId,
          sourceId,
          title: art.page.title || art.page.artifact_id,
          passageIds: result.passageIds,
        })
        importedSources += 1
        importedPassages += result.passageCount
        importedMissions.add(art.missionId)
      }
    }

    return {
      ok: true,
      importedMissions: importedMissions.size,
      importedSources,
      importedPassages,
      skippedNonFull,
      sourceIds,
      importedMap,
    }
  }

  resolvePassageForGalley(passageId: string): {
    passageId: string
    sourceId: string
    body: string
    quoteSha256: string
    citation?: string
    locator?: string
    title?: string
  } | null {
    const cleanId = passageId.trim()
    if (!cleanId.startsWith('pas-')) return null
    const row = this.db
      .prepare(
        `SELECT p.passage_id, p.source_id, p.body, p.quote_sha256, p.locator,
                s.citation, s.title
         FROM passages p
         JOIN sources s ON s.source_id = p.source_id
         WHERE p.passage_id = ?`,
      )
      .get(cleanId) as
      | {
          passage_id: string
          source_id: string
          body: string
          quote_sha256: string
          locator: string | null
          citation: string | null
          title: string | null
        }
      | undefined
    if (!row || !row.body) return null
    const citation = (row.citation || row.title || '').trim() || undefined
    const locator = (row.locator || '').trim() || undefined
    const title = (row.title || '').trim() || undefined
    return {
      passageId: row.passage_id,
      sourceId: row.source_id,
      body: row.body,
      quoteSha256: row.quote_sha256,
      ...(citation ? { citation } : {}),
      ...(locator ? { locator } : {}),
      ...(title ? { title } : {}),
    }
  }

  tagMedia(args: {
    filePath?: string
    sourceId?: string
    title: string
    caption: string
    tags?: string[]
    license?: string
    attribution?: string
    originUrl?: string
    language?: string
    cwd?: string
  }): Record<string, unknown> {
    if (args.sourceId) {
      const existing = this.db
        .prepare('SELECT * FROM sources WHERE source_id = ?')
        .get(args.sourceId) as Record<string, unknown> | undefined
      if (!existing) {
        return { ok: false, code: 'NOT_FOUND', message: `Unknown source ${args.sourceId}` }
      }
      const media = this.db
        .prepare('SELECT * FROM media_meta WHERE source_id = ?')
        .get(args.sourceId) as Record<string, unknown> | undefined
      if (!media) {
        return { ok: false, code: 'NOT_MEDIA', message: `Source ${args.sourceId} is not media` }
      }
      const blobRel = String(existing.blob_rel_path)
      const bytes = this.blobs.readBlob(blobRel)
      if (!bytes) {
        return { ok: false, code: 'BLOB_MISSING', message: 'Blob missing on disk' }
      }
      const sniff = sniffMedia(bytes)
      if (!sniff.ok) return sniff as unknown as Record<string, unknown>
      const result = this.upsertSourcePassages({
        sourceId: args.sourceId,
        kind: 'media',
        title: args.title,
        meta: {
          license: args.license,
          originUrl: args.originUrl,
          language: args.language,
          tags: args.tags,
        },
        blob: {
          sha256: String(existing.blob_sha256),
          relPath: blobRel,
          sizeBytes: Number(existing.byte_length),
        },
        tags: normalizeTags(args.tags),
        passages: [],
        media: {
          mimeType: sniff.mimeType,
          widthPx: sniff.widthPx,
          heightPx: sniff.heightPx,
          caption: args.caption,
          attribution: args.attribution ?? '',
        },
      })
      return {
        ok: true,
        sourceId: args.sourceId,
        sha256: String(existing.blob_sha256),
        mimeType: sniff.mimeType,
        widthPx: sniff.widthPx,
        heightPx: sniff.heightPx,
        deduplicated: true,
        updated: true,
        passageCount: result.passageCount,
      }
    }

    if (!args.filePath) {
      return {
        ok: false,
        code: 'MISSING_FILE',
        message: 'filePath is required unless updating sourceId',
      }
    }
    const abs = resolveUserPath(args.filePath, args.cwd)
    if (!existsSync(abs)) {
      return { ok: false, code: 'FILE_NOT_FOUND', message: `File not found: ${args.filePath}` }
    }
    const bytes = readFileSync(abs)
    const sniff = sniffMedia(bytes)
    if (!sniff.ok) return sniff as unknown as Record<string, unknown>
    const blob = this.blobs.putBlob(bytes, sniff.ext)
    const sourceId = sourceIdFor('media', blob.sha256)
    this.upsertSourcePassages({
      sourceId,
      kind: 'media',
      title: args.title,
      meta: {
        license: args.license,
        originUrl: args.originUrl,
        originPath: abs,
        language: args.language,
        tags: args.tags,
      },
      blob,
      tags: normalizeTags(args.tags),
      passages: [],
      media: {
        mimeType: sniff.mimeType,
        widthPx: sniff.widthPx,
        heightPx: sniff.heightPx,
        caption: args.caption,
        attribution: args.attribution ?? '',
      },
    })
    return {
      ok: true,
      sourceId,
      sha256: blob.sha256,
      mimeType: sniff.mimeType,
      widthPx: sniff.widthPx,
      heightPx: sniff.heightPx,
      deduplicated: blob.deduplicated,
    }
  }

  deleteSource(sourceId: string): Record<string, unknown> {
    const row = this.db
      .prepare('SELECT blob_sha256, blob_rel_path FROM sources WHERE source_id = ?')
      .get(sourceId) as { blob_sha256: string; blob_rel_path: string } | undefined
    if (!row) {
      return { ok: false, code: 'NOT_FOUND', message: `Unknown source ${sourceId}` }
    }
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.db.prepare('DELETE FROM fundus_fts WHERE source_id = ?').run(sourceId)
      this.db.prepare('DELETE FROM sources WHERE source_id = ?').run(sourceId)
      const remaining = (
        this.db
          .prepare('SELECT COUNT(*) AS c FROM sources WHERE blob_sha256 = ?')
          .get(row.blob_sha256) as { c: number }
      ).c
      this.db.exec('COMMIT')
      if (remaining === 0) {
        this.blobs.deleteBlob(row.blob_rel_path)
      }
      return { ok: true, sourceId, blobDeleted: remaining === 0 }
    } catch (err) {
      try {
        this.db.exec('ROLLBACK')
      } catch {
        /* ignore */
      }
      throw err
    }
  }

  search(input: {
    query: string
    kind?: FundusSearchKind
    tag?: string
    language?: string
    limit?: number
  }): Record<string, unknown> {
    const limit = Math.min(25, Math.max(1, Number(input.limit ?? 8) || 8))
    const kind = input.kind ?? 'all'
    const tag = input.tag?.trim().toLowerCase()
    const language = input.language?.trim()

    const filters: string[] = []
    const params: Array<string | number | null> = []

    if (kind === 'passage') {
      filters.push(`f.entry_kind = 'passage'`)
    } else if (kind === 'source') {
      filters.push(`s.source_kind != 'media'`)
    } else if (kind === 'media') {
      filters.push(`f.entry_kind = 'media'`)
    }

    if (tag) {
      filters.push(`EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`)
      params.push(tag)
    }
    if (language) {
      filters.push(`s.language = ?`)
      params.push(language)
    }

    const filterSql = filters.length ? `AND ${filters.join(' AND ')}` : ''

    type HitRow = {
      entry_id: string
      entry_kind: string
      source_id: string
      title: string
      citation: string
      license: string
      tags_json: string
      passage_count?: number
      locator?: string
      quote_sha256?: string
      snippet?: string
      mime_type?: string
      width_px?: number | null
      height_px?: number | null
      caption?: string
      updated_at?: string
      rank?: number
    }

    const mapHits = (rows: HitRow[]) => {
      const hits: Record<string, unknown>[] = []
      for (const r of rows) {
        const tags = normalizeTags(JSON.parse(r.tags_json || '[]'))
        if (r.entry_kind === 'media') {
          hits.push({
            kind: 'media',
            id: r.source_id,
            sourceId: r.source_id,
            title: r.title,
            mimeType: r.mime_type ?? 'application/octet-stream',
            widthPx: r.width_px ?? null,
            heightPx: r.height_px ?? null,
            caption: r.caption ?? '',
            license: r.license,
            tags,
            ...(r.updated_at ? { updatedAt: r.updated_at } : {}),
          })
        } else if (r.entry_kind === 'source') {
          hits.push({
            kind: 'source',
            id: r.source_id,
            sourceId: r.source_id,
            title: r.title,
            citation: r.citation,
            passageCount: r.passage_count ?? 0,
            license: r.license,
            tags,
            snippet: (r.snippet ?? '').slice(0, 240),
            ...(r.updated_at ? { updatedAt: r.updated_at } : {}),
          })
        } else {
          hits.push({
            kind: 'passage',
            id: r.entry_id,
            sourceId: r.source_id,
            title: r.title,
            citation: r.citation,
            locator: r.locator ?? '',
            quoteSha256: r.quote_sha256 ?? '',
            license: r.license,
            tags,
            snippet: (r.snippet ?? '').slice(0, 240),
            ...(r.updated_at ? { updatedAt: r.updated_at } : {}),
          })
        }
      }
      return hits
    }

    const vaultStats = this.getStats()
    const buildSearchReceipt = (
      rawRows: HitRow[],
      exactTotal?: number,
    ): Record<string, unknown> => {
      const hasMore = rawRows.length > limit
      const pageRows = rawRows.slice(0, limit)
      const returnedCount = pageRows.length
      const totalMatches =
        exactTotal !== undefined
          ? Math.max(exactTotal, returnedCount)
          : hasMore
            ? returnedCount + 1
            : returnedCount
      return {
        ok: true,
        query: input.query,
        totalMatches,
        returnedCount,
        hasMore,
        vaultStats,
        hits: mapHits(pageRows),
      }
    }

    if (kind === 'source') {
      if (isBrowseQuery(input.query)) {
        const totalSql = `SELECT COUNT(*) AS c FROM sources s WHERE 1=1 ${filterSql}`
        const exactTotal = (this.db.prepare(totalSql).get(...params) as { c: number }).c
        const sql = `
          SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                 s.license, s.tags_json, s.passage_count, s.updated_at,
                 (SELECT substr(p.body, 1, 240) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS snippet
          FROM sources s
          WHERE 1=1 ${filterSql}
          ORDER BY s.updated_at DESC, s.source_id ASC
          LIMIT ?
        `
        const rows = this.db.prepare(sql).all(...params, limit + 1) as HitRow[]
        return buildSearchReceipt(rows, exactTotal)
      }
      const { andExpr, orExpr, tokens } = sanitizeFts5Query(input.query)
      if (!tokens.length) {
        return buildSearchReceipt([], 0)
      }
      const queryCap = limit + 1
      const countSourceMatch = (expr: string): number => {
        const cSql = `
          SELECT COUNT(DISTINCT s.source_id) AS c
          FROM fundus_fts f
          JOIN sources s ON s.source_id = f.source_id
          WHERE fundus_fts MATCH ? ${filterSql}
        `
        return (this.db.prepare(cSql).get(expr, ...params) as { c: number }).c
      }
      const runSourceMatch = (expr: string) => {
        const sql = `
          SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                 s.license, s.tags_json, s.passage_count,
                 substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
                 bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
          FROM fundus_fts f
          JOIN sources s ON s.source_id = f.source_id
          LEFT JOIN passages p ON p.passage_id = f.entry_id
          WHERE fundus_fts MATCH ? ${filterSql}
          ORDER BY rank ASC, s.source_id ASC
          LIMIT ?
        `
        const rawRows = this.db.prepare(sql).all(expr, ...params, queryCap * 8) as HitRow[]
        const seen = new Set<string>()
        const deduped: HitRow[] = []
        for (const r of rawRows) {
          if (seen.has(r.source_id)) continue
          seen.add(r.source_id)
          deduped.push(r)
          if (deduped.length >= queryCap) break
        }
        return deduped
      }
      let activeExpr = andExpr
      let rows = runSourceMatch(andExpr)
      if (rows.length === 0 && tokens.length > 1) {
        activeExpr = orExpr
        rows = runSourceMatch(orExpr)
      }
      const ftsTotal = rows.length > 0 ? countSourceMatch(activeExpr) : 0
      if (rows.length < queryCap) {
        const subToks = substringFallbackTokens(tokens)
        if (subToks.length) {
          const seen = new Set(rows.map((r) => r.source_id))
          const likePatterns = subToks.map(likeContainsPattern)
          const likeClauses = likePatterns
            .map(
              () =>
                `(lower(s.title) LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM passages p2 WHERE p2.source_id = s.source_id AND lower(p2.body) LIKE ? ESCAPE '\\'))`,
            )
            .join(' OR ')
          const likeParams: Array<string | number | null> = []
          for (const pat of likePatterns) {
            likeParams.push(pat, pat)
          }
          const sql = `
            SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                   s.license, s.tags_json, s.passage_count,
                   (SELECT substr(p.body, 1, 240) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS snippet
            FROM sources s
            WHERE 1=1 ${filterSql}
              AND (${likeClauses})
            ORDER BY s.source_id ASC
            LIMIT ?
          `
          const extra = this.db
            .prepare(sql)
            .all(...params, ...likeParams, queryCap * 4) as HitRow[]
          for (const r of extra) {
            if (seen.has(r.source_id)) continue
            seen.add(r.source_id)
            rows.push(r)
            if (rows.length >= queryCap) break
          }
        }
      }
      return buildSearchReceipt(rows, Math.max(ftsTotal, rows.length))
    }

    if (isBrowseQuery(input.query)) {
      const totalSql = `
        SELECT COUNT(*) AS c
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        WHERE 1=1 ${filterSql}
      `
      const exactTotal = (this.db.prepare(totalSql).get(...params) as { c: number }).c
      const sql = `
        SELECT f.entry_id, f.entry_kind, f.source_id, s.title, s.citation, s.license, s.tags_json,
               p.locator, p.quote_sha256, substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
               m.mime_type, m.width_px, m.height_px, m.caption, s.updated_at
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        LEFT JOIN passages p ON p.passage_id = f.entry_id
        LEFT JOIN media_meta m ON m.source_id = f.source_id
        WHERE 1=1 ${filterSql}
        ORDER BY s.updated_at DESC, f.entry_id ASC
        LIMIT ?
      `
      const rows = this.db.prepare(sql).all(...params, limit + 1) as HitRow[]
      return buildSearchReceipt(rows, exactTotal)
    }

    const { andExpr, orExpr, tokens } = sanitizeFts5Query(input.query)
    if (!tokens.length) {
      return buildSearchReceipt([], 0)
    }

    const queryCap = limit + 1
    const countMatch = (expr: string): number => {
      const cSql = `
        SELECT COUNT(*) AS c
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        WHERE fundus_fts MATCH ? ${filterSql}
      `
      return (this.db.prepare(cSql).get(expr, ...params) as { c: number }).c
    }
    const runMatch = (expr: string) => {
      const sql = `
        SELECT f.entry_id, f.entry_kind, f.source_id, s.title, s.citation, s.license, s.tags_json,
               p.locator, p.quote_sha256, substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
               m.mime_type, m.width_px, m.height_px, m.caption,
               bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        LEFT JOIN passages p ON p.passage_id = f.entry_id
        LEFT JOIN media_meta m ON m.source_id = f.source_id
        WHERE fundus_fts MATCH ? ${filterSql}
        ORDER BY rank ASC, f.entry_id ASC
        LIMIT ?
      `
      return this.db.prepare(sql).all(expr, ...params, queryCap) as HitRow[]
    }

    let activeExpr = andExpr
    let rows = runMatch(andExpr)
    if (rows.length === 0 && tokens.length > 1) {
      activeExpr = orExpr
      rows = runMatch(orExpr)
    }
    const ftsTotal = rows.length > 0 ? countMatch(activeExpr) : 0
    if (rows.length < queryCap) {
      const subToks = substringFallbackTokens(tokens)
      if (subToks.length) {
        const seen = new Set(rows.map((r) => r.entry_id))
        const likePatterns = subToks.map(likeContainsPattern)
        const need = queryCap - rows.length

        const tagLangFilters: string[] = []
        const tagLangParams: Array<string | number | null> = []
        if (tag) {
          tagLangFilters.push(
            `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`,
          )
          tagLangParams.push(tag)
        }
        if (language) {
          tagLangFilters.push(`s.language = ?`)
          tagLangParams.push(language)
        }
        const tagLangSql = tagLangFilters.length ? `AND ${tagLangFilters.join(' AND ')}` : ''

        const appendExtra = (extra: HitRow[]) => {
          for (const r of extra) {
            if (seen.has(r.entry_id)) continue
            seen.add(r.entry_id)
            rows.push(r)
            if (rows.length >= queryCap) return true
          }
          return false
        }

        if (kind === 'all' || kind === 'passage') {
          const bodyClauses = likePatterns
            .map(() => `(lower(p.body) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`)
            .join(' OR ')
          const bodyParams: string[] = []
          for (const pat of likePatterns) bodyParams.push(pat, pat)
          const sql = `
            SELECT p.passage_id AS entry_id, 'passage' AS entry_kind, p.source_id, s.title, s.citation,
                   s.license, s.tags_json, p.locator, p.quote_sha256, substr(p.body, 1, 240) AS snippet
            FROM passages p
            JOIN sources s ON s.source_id = p.source_id
            WHERE (${bodyClauses}) ${tagLangSql}
            ORDER BY p.passage_id ASC
            LIMIT ?
          `
          const extra = this.db
            .prepare(sql)
            .all(...bodyParams, ...tagLangParams, need * 4) as HitRow[]
          if (appendExtra(extra)) {
            return buildSearchReceipt(rows, Math.max(ftsTotal, rows.length))
          }
        }

        if (kind === 'all' || kind === 'media') {
          const mediaClauses = likePatterns
            .map(
              () =>
                `(lower(COALESCE(m.caption, '')) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`,
            )
            .join(' OR ')
          const mediaParams: string[] = []
          for (const pat of likePatterns) mediaParams.push(pat, pat)
          const sql = `
            SELECT s.source_id AS entry_id, 'media' AS entry_kind, s.source_id, s.title, s.citation,
                   s.license, s.tags_json, m.mime_type, m.width_px, m.height_px, m.caption,
                   substr(COALESCE(m.caption, s.title), 1, 240) AS snippet
            FROM media_meta m
            JOIN sources s ON s.source_id = m.source_id
            WHERE (${mediaClauses}) ${tagLangSql}
            ORDER BY s.source_id ASC
            LIMIT ?
          `
          const extra = this.db
            .prepare(sql)
            .all(...mediaParams, ...tagLangParams, need * 4) as HitRow[]
          appendExtra(extra)
        }
      }
    }
    return buildSearchReceipt(rows, Math.max(ftsTotal, rows.length))
  }

  listTagFacets(limit = 60): TagFacet[] {
    const cap = Math.min(200, Math.max(1, Number(limit) || 60))
    const rows = this.db
      .prepare(
        `SELECT lower(trim(je.value)) AS tag, COUNT(DISTINCT s.source_id) AS c
         FROM sources s, json_each(s.tags_json) AS je
         WHERE trim(je.value) != ''
         GROUP BY lower(trim(je.value))
         ORDER BY c DESC, tag ASC
         LIMIT ?`,
      )
      .all(cap) as Array<{ tag: string; c: number }>
    return rows.map((r) => ({ tag: r.tag, count: Number(r.c) || 0 }))
  }

  /**
   * Human Library browse & grouped search endpoint.
   * Zero SQLite schema changes; never alters agent fundus_search semantics.
   */
  browseLibrary(input: {
    query?: string
    type?: LibraryTypeFilter
    tags?: readonly string[]
    tagMode?: LibraryTagMode
    sort?: LibrarySortKey
    limit?: number
    offset?: number
  }): Record<string, unknown> {
    const rawQuery = String(input.query ?? '').trim()
    const isSearch = !isBrowseQuery(rawQuery)
    const type: LibraryTypeFilter =
      input.type === 'documents' || input.type === 'web' || input.type === 'images'
        ? input.type
        : 'all'
    const tagMode: LibraryTagMode = input.tagMode === 'or' ? 'or' : 'and'
    const cleanTags = normalizeTags(input.tags ?? []).slice(0, 32)
    const limit = Math.min(200, Math.max(1, Number(input.limit ?? 50) || 50))
    const offset = Math.max(0, Number(input.offset ?? 0) || 0)

    const requestedSort = input.sort
    const effectiveSort: LibrarySortKey =
      requestedSort === 'newest' ||
      requestedSort === 'relevance' ||
      requestedSort === 'title' ||
      requestedSort === 'type' ||
      requestedSort === 'length'
        ? requestedSort === 'relevance' && !isSearch
          ? 'newest'
          : requestedSort
        : isSearch
          ? 'relevance'
          : 'newest'

    const filters: string[] = []
    const params: Array<string | number | null> = []

    if (type === 'images') {
      filters.push(`s.source_kind = 'media'`)
    } else if (type === 'web') {
      filters.push(`s.source_kind = 'web-mission'`)
    } else if (type === 'documents') {
      filters.push(`s.source_kind NOT IN ('media', 'web-mission')`)
    }

    if (cleanTags.length > 0) {
      if (tagMode === 'or') {
        const placeholders = cleanTags.map(() => '?').join(', ')
        filters.push(
          `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) IN (${placeholders}))`,
        )
        params.push(...cleanTags)
      } else {
        for (const tg of cleanTags) {
          filters.push(
            `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`,
          )
          params.push(tg)
        }
      }
    }

    const filterSql = filters.length ? `AND ${filters.join(' AND ')}` : ''
    const stats = this.getStats()
    const tagFacets = this.listTagFacets(60)

    type SourceJoinRow = {
      source_id: string
      source_kind: string
      title: string
      citation: string
      author: string
      published_date: string
      license: string
      origin_url: string
      tags_json: string
      byte_length: number
      passage_count: number
      updated_at: string
      first_snippet?: string | null
      mime_type?: string | null
      width_px?: number | null
      height_px?: number | null
      caption?: string | null
      attribution?: string | null
    }

    const toLibraryItem = (
      r: SourceJoinRow,
      matchInfo?: {
        matchCount: number
        topSnippet: string
        matchedPassages: LibraryItem['matchedPassages']
      },
    ): LibraryItem => {
      const isMedia = r.source_kind === 'media' || Boolean(r.mime_type)
      const tags = normalizeTags(JSON.parse(r.tags_json || '[]'))
      const fallbackSnippet = isMedia
        ? cleanDisplaySnippet(r.caption ?? '', 200)
        : cleanDisplaySnippet(r.first_snippet ?? '', 200)
      return {
        kind: isMedia ? 'media' : 'source',
        id: r.source_id,
        sourceId: r.source_id,
        sourceKind: (r.source_kind || 'text') as FundusSourceKind,
        title: r.title,
        citation: r.citation ?? '',
        author: r.author ?? '',
        publishedDate: r.published_date ?? '',
        license: r.license ?? '',
        originUrl: r.origin_url ?? '',
        tags,
        passageCount: Number(r.passage_count ?? 0),
        byteLength: Number(r.byte_length ?? 0),
        updatedAt: r.updated_at ?? '',
        snippet: matchInfo?.topSnippet || fallbackSnippet,
        ...(matchInfo && matchInfo.matchCount > 0
          ? {
              matchCount: matchInfo.matchCount,
              matchedPassages: matchInfo.matchedPassages,
            }
          : {}),
        ...(isMedia
          ? {
              mimeType: r.mime_type ?? 'application/octet-stream',
              widthPx: r.width_px ?? null,
              heightPx: r.height_px ?? null,
              caption: r.caption ?? '',
              attribution: r.attribution ?? '',
            }
          : {}),
      }
    }

    if (!isSearch) {
      const exactTotal = (
        this.db
          .prepare(`SELECT COUNT(*) AS c FROM sources s WHERE 1=1 ${filterSql}`)
          .get(...params) as { c: number }
      ).c

      const orderSql =
        effectiveSort === 'title'
          ? `lower(s.title) ASC, s.source_id ASC`
          : effectiveSort === 'type'
            ? `s.source_kind ASC, lower(s.title) ASC, s.source_id ASC`
            : effectiveSort === 'length'
              ? `s.passage_count DESC, s.byte_length DESC, s.source_id ASC`
              : `s.updated_at DESC, s.source_id ASC`

      const rows = this.db
        .prepare(
          `SELECT s.source_id, s.source_kind, s.title, s.citation, s.author, s.published_date,
                  s.license, s.origin_url, s.tags_json, s.byte_length, s.passage_count, s.updated_at,
                  (SELECT substr(p.body, 1, 320) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS first_snippet,
                  m.mime_type, m.width_px, m.height_px, m.caption, m.attribution
           FROM sources s
           LEFT JOIN media_meta m ON m.source_id = s.source_id
           WHERE 1=1 ${filterSql}
           ORDER BY ${orderSql}
           LIMIT ? OFFSET ?`,
        )
        .all(...params, limit + 1, offset) as SourceJoinRow[]

      const hasMore = rows.length > limit
      const pageRows = rows.slice(0, limit)
      const items = pageRows.map((r) => toLibraryItem(r))

      return {
        ok: true,
        query: rawQuery,
        isSearch: false,
        sort: effectiveSort,
        totalMatches: exactTotal,
        returnedCount: items.length,
        hasMore,
        items,
        tagFacets,
        stats,
      }
    }

    // Search mode: FTS5 + substring fallback grouped cleanly under parent source_id
    const { andExpr, orExpr, tokens } = sanitizeFts5Query(rawQuery)
    if (!tokens.length) {
      return {
        ok: true,
        query: rawQuery,
        isSearch: true,
        sort: effectiveSort,
        totalMatches: 0,
        returnedCount: 0,
        hasMore: false,
        items: [],
        tagFacets,
        stats,
      }
    }

    type FtsMatchRow = {
      entry_id: string
      entry_kind: string
      source_id: string
      locator: string | null
      section_heading: string | null
      quote_sha256: string | null
      body_text: string | null
      rank: number
    }

    const runFts = (expr: string): FtsMatchRow[] =>
      this.db
        .prepare(
          `SELECT f.entry_id, f.entry_kind, f.source_id,
                  p.locator, p.section_heading, p.quote_sha256,
                  substr(COALESCE(p.body, m.caption, f.body, s.title), 1, 360) AS body_text,
                  bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
           FROM fundus_fts f
           JOIN sources s ON s.source_id = f.source_id
           LEFT JOIN passages p ON p.passage_id = f.entry_id
           LEFT JOIN media_meta m ON m.source_id = f.source_id
           WHERE fundus_fts MATCH ? ${filterSql}
           ORDER BY rank ASC, f.entry_id ASC
           LIMIT 400`,
        )
        .all(expr, ...params) as FtsMatchRow[]

    let ftsRows = runFts(andExpr)
    if (ftsRows.length === 0 && tokens.length > 1) {
      ftsRows = runFts(orExpr)
    }

    const rawForGrouping: RawSearchHitForGrouping[] = ftsRows.map((r) => ({
      entryId: r.entry_id,
      entryKind: r.entry_kind,
      sourceId: r.source_id,
      locator: r.locator ?? '',
      sectionHeading: r.section_heading ?? '',
      quoteSha256: r.quote_sha256 ?? '',
      bodyOrSnippet: r.body_text ?? '',
      rank: r.rank,
    }))

    // Substring fallback for compound words (e.g. German compounds)
    const subToks = substringFallbackTokens(tokens)
    if (subToks.length > 0 && rawForGrouping.length < 200) {
      const seenEntries = new Set(rawForGrouping.map((r) => r.entryId))
      const likePatterns = subToks.map(likeContainsPattern)

      if (type !== 'images') {
        const bodyClauses = likePatterns
          .map(() => `(lower(p.body) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`)
          .join(' OR ')
        const bodyParams: string[] = []
        for (const pat of likePatterns) bodyParams.push(pat, pat)
        const extraPassages = this.db
          .prepare(
            `SELECT p.passage_id AS entry_id, 'passage' AS entry_kind, p.source_id,
                    p.locator, p.section_heading, p.quote_sha256,
                    substr(p.body, 1, 360) AS body_text
             FROM passages p
             JOIN sources s ON s.source_id = p.source_id
             WHERE (${bodyClauses}) ${filterSql}
             ORDER BY p.source_id ASC, p.ordinal ASC
             LIMIT 160`,
          )
          .all(...bodyParams, ...params) as Array<Omit<FtsMatchRow, 'rank'>>
        for (const r of extraPassages) {
          if (seenEntries.has(r.entry_id)) continue
          seenEntries.add(r.entry_id)
          rawForGrouping.push({
            entryId: r.entry_id,
            entryKind: 'passage',
            sourceId: r.source_id,
            locator: r.locator ?? '',
            sectionHeading: r.section_heading ?? '',
            quoteSha256: r.quote_sha256 ?? '',
            bodyOrSnippet: r.body_text ?? '',
            rank: 1000,
          })
        }
      }

      if (type === 'all' || type === 'images') {
        const mediaClauses = likePatterns
          .map(
            () =>
              `(lower(COALESCE(m.caption, '')) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`,
          )
          .join(' OR ')
        const mediaParams: string[] = []
        for (const pat of likePatterns) mediaParams.push(pat, pat)
        const extraMedia = this.db
          .prepare(
            `SELECT s.source_id AS entry_id, 'media' AS entry_kind, s.source_id,
                    '' AS locator, '' AS section_heading, '' AS quote_sha256,
                    substr(COALESCE(m.caption, s.title), 1, 360) AS body_text
             FROM media_meta m
             JOIN sources s ON s.source_id = m.source_id
             WHERE (${mediaClauses}) ${filterSql}
             ORDER BY s.source_id ASC
             LIMIT 80`,
          )
          .all(...mediaParams, ...params) as Array<Omit<FtsMatchRow, 'rank'>>
        for (const r of extraMedia) {
          if (seenEntries.has(r.entry_id)) continue
          seenEntries.add(r.entry_id)
          rawForGrouping.push({
            entryId: r.entry_id,
            entryKind: 'media',
            sourceId: r.source_id,
            bodyOrSnippet: r.body_text ?? '',
            rank: 1000,
          })
        }
      }
    }

    const grouped = groupSearchRowsBySource(rawForGrouping, 5)
    if (grouped.size === 0) {
      return {
        ok: true,
        query: rawQuery,
        isSearch: true,
        sort: effectiveSort,
        totalMatches: 0,
        returnedCount: 0,
        hasMore: false,
        items: [],
        tagFacets,
        stats,
      }
    }

    const orderedSourceIds = [...grouped.values()]
      .sort((a, b) => a.bestRank - b.bestRank || a.sourceId.localeCompare(b.sourceId))
      .map((g) => g.sourceId)

    const idPlaceholders = orderedSourceIds.map(() => '?').join(', ')
    const sourceRows = this.db
      .prepare(
        `SELECT s.source_id, s.source_kind, s.title, s.citation, s.author, s.published_date,
                s.license, s.origin_url, s.tags_json, s.byte_length, s.passage_count, s.updated_at,
                NULL AS first_snippet,
                m.mime_type, m.width_px, m.height_px, m.caption, m.attribution
         FROM sources s
         LEFT JOIN media_meta m ON m.source_id = s.source_id
         WHERE s.source_id IN (${idPlaceholders})`,
      )
      .all(...orderedSourceIds) as SourceJoinRow[]

    const rowById = new Map(sourceRows.map((r) => [r.source_id, r]))
    const relevanceOrdered: LibraryItem[] = []
    for (const sid of orderedSourceIds) {
      const row = rowById.get(sid)
      const g = grouped.get(sid)
      if (!row || !g) continue
      relevanceOrdered.push(
        toLibraryItem(row, {
          matchCount: g.matchCount,
          topSnippet: g.topSnippet,
          matchedPassages: g.matchedPassages,
        }),
      )
    }

    const sortedAll = sortLibraryItems(relevanceOrdered, effectiveSort)
    const totalMatches = sortedAll.length
    const pageItems = sortedAll.slice(offset, offset + limit)
    const hasMore = offset + limit < totalMatches

    return {
      ok: true,
      query: rawQuery,
      isSearch: true,
      sort: effectiveSort,
      totalMatches,
      returnedCount: pageItems.length,
      hasMore,
      items: pageItems,
      tagFacets,
      stats,
    }
  }

  read(input: { id: string; includePassages?: boolean }): Record<string, unknown> {
    const id = String(input.id ?? '').trim()
    if (!ID_RE.test(id)) {
      return { ok: false, code: 'INVALID_ID', message: `Invalid id ${id}` }
    }

    if (id.startsWith('pas-')) {
      const row = this.db
        .prepare(
          `SELECT p.*, s.title, s.author, s.published_date, s.language, s.license, s.origin_url, s.citation
           FROM passages p JOIN sources s ON s.source_id = p.source_id
           WHERE p.passage_id = ?`,
        )
        .get(id) as Record<string, unknown> | undefined
      if (!row) return { ok: false, code: 'NOT_FOUND', message: `Passage ${id} not found` }
      return {
        ok: true,
        kind: 'passage',
        id,
        sourceId: row.source_id,
        title: row.title,
        author: row.author,
        publishedDate: row.published_date,
        language: row.language,
        license: row.license,
        originUrl: row.origin_url,
        locator: row.locator,
        text: row.body,
        quoteSha256: row.quote_sha256,
        provenance: {
          sourceId: id,
          quoteSha256: row.quote_sha256,
          citation: row.citation,
          locator: row.locator,
        },
      }
    }

    const src = this.db
      .prepare('SELECT * FROM sources WHERE source_id = ?')
      .get(id) as Record<string, unknown> | undefined
    if (!src) return { ok: false, code: 'NOT_FOUND', message: `Source ${id} not found` }
    const media = this.db
      .prepare('SELECT * FROM media_meta WHERE source_id = ?')
      .get(id) as Record<string, unknown> | undefined
    const blobPath = this.blobs.absolutePath(String(src.blob_rel_path))
    const base: Record<string, unknown> = {
      ok: true,
      kind: media ? 'media' : 'source',
      id,
      sourceId: id,
      sourceKind: src.source_kind,
      title: src.title,
      author: src.author,
      publishedDate: src.published_date,
      language: src.language,
      license: src.license,
      originUrl: src.origin_url,
      citation: src.citation,
      tags: normalizeTags(JSON.parse(String(src.tags_json || '[]'))),
      blobPath,
      passageCount: src.passage_count,
      sha256: src.blob_sha256,
      blobSha256: src.blob_sha256,
    }
    if (media) {
      Object.assign(base, {
        mimeType: media.mime_type,
        widthPx: media.width_px,
        heightPx: media.height_px,
        caption: media.caption,
        attribution: media.attribution,
        visionStatus: media.vision_status,
        visionDescription: media.vision_description,
        ocrText: media.ocr_text,
      })
    }
    if (input.includePassages) {
      const passages = this.db
        .prepare(
          `SELECT passage_id, ordinal, section_heading, locator, body, quote_sha256
           FROM passages WHERE source_id = ? ORDER BY ordinal ASC LIMIT 50`,
        )
        .all(id) as Array<Record<string, unknown>>
      base.passages = passages.map((p) => ({
        id: p.passage_id,
        ordinal: p.ordinal,
        sectionHeading: p.section_heading,
        locator: p.locator,
        text: p.body,
        quoteSha256: p.quote_sha256,
      }))
    }
    return base
  }

  async insertPassageToGalley(
    args: {
      passageId?: string
      packetId?: string
      sheetId?: string
      beforeId?: string
      afterId?: string
      actor?: 'agent' | 'human'
    },
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> {
    const passageId = String(args.passageId ?? '').trim()
    if (!/^pas-[0-9a-f]{12}$/.test(passageId)) {
      return {
        ok: false,
        code: 'INVALID_ID',
        message: 'passageId (pas-<12hex>) is required',
      }
    }
    const resolved = this.resolvePassageForGalley(passageId)
    if (!resolved) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: `Unknown Fundus passage ${passageId}`,
      }
    }
    if (!this.galleyAdapter || typeof this.galleyAdapter.insertBlock !== 'function') {
      return {
        ok: false,
        code: 'GALLEY_UNAVAILABLE',
        message: 'Galley service is not mounted in this profile',
      }
    }

    const sourceTitle = resolved.title || resolved.citation || undefined
    const provenance: SourceProvenanceLike = {
      sourceId: resolved.passageId,
      quoteSha256: resolved.quoteSha256,
      ...(resolved.citation ? { citation: resolved.citation } : {}),
      ...(resolved.locator ? { locator: resolved.locator } : {}),
    }
    const block: Record<string, unknown> & { type: 'source_text' } = {
      type: 'source_text',
      ...(sourceTitle ? { title: sourceTitle } : {}),
      body: textToLiteralGalleyInlines(resolved.body),
      provenance,
    }
    const explicitPacketId =
      typeof args.packetId === 'string' && args.packetId.trim() ? args.packetId.trim() : undefined
    const sheetId =
      typeof args.sheetId === 'string' && args.sheetId.trim() ? args.sheetId.trim() : undefined
    const beforeId =
      typeof args.beforeId === 'string' && args.beforeId.trim() ? args.beforeId.trim() : undefined
    const afterId =
      typeof args.afterId === 'string' && args.afterId.trim() ? args.afterId.trim() : undefined

    try {
      const receipt = await this.galleyAdapter.insertBlock({
        cwd: exec?.cwd,
        sessionId: exec?.sessionId,
        packetId: explicitPacketId,
        sheetId,
        ...(beforeId ? { beforeId } : {}),
        ...(afterId ? { afterId } : {}),
        actor: args.actor === 'agent' ? 'agent' : 'human',
        block,
      })
      if (!receipt.ok) {
        return {
          ok: false,
          code: receipt.code || 'INSERT_FAILED',
          message: receipt.message || 'Failed to insert passage into document',
        }
      }
      return {
        ok: true,
        passageId: resolved.passageId,
        sourceId: resolved.sourceId,
        packetId: receipt.packetId,
        sheetId: receipt.sheetId,
        blockId: receipt.blockId,
        rev: receipt.rev,
      }
    } catch (err) {
      const errCode = (err as { code?: string })?.code
      const msg = err instanceof Error ? err.message : String(err)
      return {
        ok: false,
        code: errCode === 'no_active_packet' ? 'NO_ACTIVE_PACKET' : 'INSERT_FAILED',
        message: msg,
      }
    }
  }

  async stageMediaToGalley(
    args: {
      sourceId?: string
      packetId?: string
      slotMode?: 'media-below' | 'media-right' | 'media-left'
      insertBlock?: boolean
      sheetId?: string
      beforeId?: string
      afterId?: string
      actor?: 'agent' | 'human'
    },
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> {
    const sourceId = String(args.sourceId ?? '').trim()
    if (!/^src-[0-9a-f]{12}$/.test(sourceId)) {
      return {
        ok: false,
        code: 'INVALID_ID',
        message: 'sourceId (src-<12hex>) is required',
      }
    }
    const src = this.db
      .prepare('SELECT * FROM sources WHERE source_id = ?')
      .get(sourceId) as Record<string, unknown> | undefined
    if (!src) {
      return { ok: false, code: 'NOT_FOUND', message: `Unknown Fundus source ${sourceId}` }
    }
    const media = this.db
      .prepare('SELECT * FROM media_meta WHERE source_id = ?')
      .get(sourceId) as Record<string, unknown> | undefined
    if (!media) {
      return {
        ok: false,
        code: 'NOT_MEDIA',
        message: `Source ${sourceId} is a text source, not media (use fundus_read for text passages)`,
      }
    }
    const bytes = this.blobs.readBlob(String(src.blob_rel_path))
    if (!bytes || bytes.length === 0) {
      return { ok: false, code: 'BLOB_MISSING', message: `Media blob missing on disk for ${sourceId}` }
    }
    if (!this.galleyAdapter) {
      return {
        ok: false,
        code: 'GALLEY_UNAVAILABLE',
        message: 'Galley service is not mounted in this profile',
      }
    }

    const title = String(src.title || sourceId)
    const rawCaption = String(media.caption || title).trim()
    const attribution = String(media.attribution || src.citation || src.license || '').trim()
    const captionWithAttribution =
      attribution && !rawCaption.includes(attribution)
        ? `${rawCaption} (${attribution})`
        : rawCaption
    const slotMode: 'media-below' | 'media-right' | 'media-left' =
      args.slotMode === 'media-right' || args.slotMode === 'media-left'
        ? args.slotMode
        : 'media-below'
    const provenance: SourceProvenanceLike = {
      sourceId,
      ...(attribution || title ? { citation: attribution || title } : {}),
    }
    const explicitPacketId =
      typeof args.packetId === 'string' && args.packetId.trim() ? args.packetId.trim() : undefined
    const sheetId =
      typeof args.sheetId === 'string' && args.sheetId.trim() ? args.sheetId.trim() : undefined
    const beforeId =
      typeof args.beforeId === 'string' && args.beforeId.trim() ? args.beforeId.trim() : undefined
    const afterId =
      typeof args.afterId === 'string' && args.afterId.trim() ? args.afterId.trim() : undefined
    const insertBlock = Boolean(args.insertBlock)

    if (typeof this.galleyAdapter.stageMedia === 'function') {
      try {
        const receipt = await this.galleyAdapter.stageMedia({
          cwd: exec?.cwd,
          sessionId: exec?.sessionId,
          packetId: explicitPacketId,
          bytes,
          mimeType: String(media.mime_type || 'image/png'),
          title,
          caption: captionWithAttribution,
          slotMode,
          provenance,
          insertBlock,
          sheetId,
          ...(beforeId ? { beforeId } : {}),
          ...(afterId ? { afterId } : {}),
          ...(args.actor ? { actor: args.actor } : {}),
        })
        return {
          ok: true,
          sourceId,
          packetId: receipt.packetId,
          assetId: receipt.assetId,
          path: receipt.path,
          mimeType: receipt.mimeType,
          widthPx: receipt.widthPx,
          heightPx: receipt.heightPx,
          insertedBlockId: receipt.insertedBlockId ?? null,
          recommendedSlot: receipt.recommendedSlot,
          recommendedBlock: receipt.recommendedBlock,
        }
      } catch (err) {
        const errCode = (err as { code?: string })?.code
        const msg = err instanceof Error ? err.message : String(err)
        return {
          ok: false,
          code: errCode === 'no_active_packet' ? 'NO_ACTIVE_PACKET' : 'STAGE_FAILED',
          message: msg,
        }
      }
    }

    // Fallback when peer Galley lacks `stageMedia` (standalone / older Galley)
    try {
      const store = this.galleyAdapter.getStore(exec?.cwd)
      const sessionPid =
        !explicitPacketId && exec?.sessionId && typeof this.galleyAdapter.getSessionPacketId === 'function'
          ? this.galleyAdapter.getSessionPacketId(exec.cwd, exec.sessionId)
          : null
      const pid = explicitPacketId ?? sessionPid ?? store.getActivePacket?.() ?? null
      if (!pid) {
        return {
          ok: false,
          code: 'NO_ACTIVE_PACKET',
          message: 'No active Galley packet for this session (call galley_open first)',
        }
      }
      const pkt = store.load?.(pid)
      if (!pkt || typeof store.addAsset !== 'function') {
        return { ok: false, code: 'PACKET_NOT_FOUND', message: `Packet ${pid} not found` }
      }
      const existingAssets = pkt.assets ?? {}
      let n = pkt.nextAssetSeq ?? Object.keys(existingAssets).length + 1
      while (`a${n}` in existingAssets) n++
      const assetId = `a${n}`
      const mimeType = String(media.mime_type || 'image/png')
      const ext =
        mimeType === 'image/jpeg'
          ? 'jpg'
          : mimeType === 'image/gif'
            ? 'gif'
            : mimeType === 'image/svg+xml'
              ? 'svg'
              : mimeType === 'image/webp'
                ? 'webp'
                : 'png'
      const relPath = `assets/${assetId}.${ext}`
      const widthPx = typeof media.width_px === 'number' ? media.width_px : 800
      const heightPx = typeof media.height_px === 'number' ? media.height_px : 600
      store.addAsset(
        pid,
        {
          id: assetId,
          path: relPath,
          bytesSha256: String(src.blob_sha256),
          mimeType,
          widthPx,
          heightPx,
        },
        bytes,
      )
      const recommendedSlot = {
        mode: slotMode,
        asset: { id: assetId, path: relPath, alt: title },
      } as const
      const recommendedBlock = {
        type: 'prose' as const,
        body: captionWithAttribution,
        slot: recommendedSlot,
        provenance,
      }
      return {
        ok: true,
        sourceId,
        packetId: pid,
        assetId,
        path: relPath,
        mimeType,
        widthPx,
        heightPx,
        insertedBlockId: null,
        recommendedSlot,
        recommendedBlock,
      }
    } catch (err) {
      return {
        ok: false,
        code: 'STAGE_FAILED',
        message: err instanceof Error ? err.message : String(err),
      }
    }
  }

  listTailTools(): readonly StudioTailToolDescriptor[] {
    const self = this
    return [
      {
        name: 'fundus_ingest',
        owner: PLUGIN,
        category: 'archive-intake',
        description:
          'Ingest a local file, directory, JSON source pack, office/PDF document (.docx/.odt/.pdf), or inline text into Fundus.',
        searchTerms: ['ingest', 'import', 'archive', 'markdown', 'docx', 'odt', 'pdf', 'source pack'],
        parametersSchema: {
          type: 'object',
          additionalProperties: false,
          required: [],
          properties: {
            filePath: {
              type: 'string',
              description: 'Local .md/.txt/.json/.docx/.odt/.pdf/media path or directory',
            },
            content: { type: 'string', description: 'Inline text content' },
            title: { type: 'string', description: 'Title for inline content' },
            citation: { type: 'string', description: 'Bibliographic citation' },
            author: { type: 'string', description: 'Author' },
            publishedDate: { type: 'string', description: 'Published date' },
            language: { type: 'string', description: 'ISO language code' },
            license: { type: 'string', description: 'License label' },
            originUrl: { type: 'string', description: 'Origin URL' },
            tags: {
              type: 'array',
              description: 'Tags',
              items: { type: 'string' },
            },
          },
        },
        execute(args, exec) {
          return self.executeTailTool('fundus_ingest', args, exec)
        },
      },
      {
        name: 'fundus_import_mission',
        owner: PLUGIN,
        category: 'archive-intake',
        description: 'Import quality=full dsh-web-missions page artifacts into Fundus.',
        searchTerms: ['web-missions', 'mission', 'research', 'import'],
        parametersSchema: {
          type: 'object',
          additionalProperties: false,
          required: [],
          properties: {
            missionId: { type: 'string', description: 'Mission id m-<8hex>' },
            mission_id: {
              type: 'string',
              description: 'Alias for missionId (from dsh-web-missions receipts).',
            },
            missionsDir: { type: 'string', description: 'Custom missions root' },
            tags: { type: 'array', description: 'Tags', items: { type: 'string' } },
            license: { type: 'string', description: 'License' },
            includeThin: { type: 'boolean', description: 'Also import thin/blocked pages' },
            importAll: { type: 'boolean', description: 'Import all missions when no missionId' },
          },
        },
        execute(args, exec) {
          return self.executeTailTool('fundus_import_mission', args, exec)
        },
      },
      {
        name: 'fundus_tag_media',
        owner: PLUGIN,
        category: 'archive-intake',
        description:
          'Ingest or retag media (PNG/JPEG/GIF/WebP/SVG) in the Fundus archive. GUARDRAIL: Never call read_image on more than 4 images inside a long authoring session — for bulk tagging (>4 images), use the Fundus Auto-tag action or a fresh zero-history subagent.',
        searchTerms: ['media', 'image', 'caption', 'tag'],
        parametersSchema: {
          type: 'object',
          additionalProperties: false,
          required: ['title', 'caption'],
          properties: {
            filePath: { type: 'string', description: 'Media file path' },
            sourceId: { type: 'string', description: 'Existing media source id' },
            title: { type: 'string', description: 'Title' },
            caption: { type: 'string', description: 'Caption' },
            tags: { type: 'array', description: 'Tags', items: { type: 'string' } },
            license: { type: 'string', description: 'License' },
            attribution: { type: 'string', description: 'Attribution' },
            originUrl: { type: 'string', description: 'Origin URL' },
            language: { type: 'string', description: 'Language' },
          },
        },
        execute(args, exec) {
          return self.executeTailTool('fundus_tag_media', args, exec)
        },
      },
      {
        name: 'fundus_stage_media',
        owner: PLUGIN,
        category: 'archive-intake',
        description:
          'Stage a verified Fundus media item (src-*) into the active Galley packet (converting WebP to PNG) and return a ready-to-insert block. Requires an open Galley packet in this session (call galley_open first, then fundus_stage_media).',
        searchTerms: ['media', 'image', 'photo', 'map', 'stage', 'galley', 'insert', 'bild', 'foto', 'karte'],
        parametersSchema: {
          type: 'object',
          additionalProperties: false,
          required: ['sourceId'],
          properties: {
            sourceId: { type: 'string', description: 'Fundus media source id (src-<12hex>)' },
            packetId: { type: 'string', description: 'Optional target Galley packet id (defaults to active session packet)' },
            slotMode: {
              type: 'string',
              enum: ['media-below', 'media-right', 'media-left'],
              description: 'Layout slot mode (default media-below)',
            },
            insertBlock: {
              type: 'boolean',
              description: 'When true, also append a prose+media block directly onto the sheet',
            },
            sheetId: { type: 'string', description: 'Optional target sheet id when insertBlock is true' },
          },
        },
        execute(args, exec) {
          return self.executeTailTool('fundus_stage_media', args, exec)
        },
      },
      {
        name: 'fundus_delete',
        owner: PLUGIN,
        category: 'archive-admin',
        description: 'Delete a source and GC its blob when unreferenced.',
        searchTerms: ['delete', 'remove', 'gc'],
        parametersSchema: {
          type: 'object',
          additionalProperties: false,
          required: ['sourceId'],
          properties: {
            sourceId: { type: 'string', description: 'src-<12hex>' },
          },
        },
        execute(args, exec) {
          return self.executeTailTool('fundus_delete', args, exec)
        },
      },
    ]
  }

  async executeTailTool(
    name: string,
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> {
    switch (name) {
      case 'fundus_ingest': {
        if (typeof args.filePath === 'string' && args.filePath) {
          return this.ingestFile(
            args.filePath,
            {
              title: typeof args.title === 'string' ? args.title : undefined,
              citation: typeof args.citation === 'string' ? args.citation : undefined,
              author: typeof args.author === 'string' ? args.author : undefined,
              publishedDate: typeof args.publishedDate === 'string' ? args.publishedDate : undefined,
              language: typeof args.language === 'string' ? args.language : undefined,
              license: typeof args.license === 'string' ? args.license : undefined,
              originUrl: typeof args.originUrl === 'string' ? args.originUrl : undefined,
              tags: Array.isArray(args.tags) ? (args.tags as string[]) : undefined,
            },
            exec?.cwd,
          )
        }
        if (typeof args.content === 'string') {
          const title = typeof args.title === 'string' && args.title ? args.title : 'Untitled'
          return this.ingestText(args.content, {
            title,
            citation: typeof args.citation === 'string' ? args.citation : undefined,
            author: typeof args.author === 'string' ? args.author : undefined,
            publishedDate: typeof args.publishedDate === 'string' ? args.publishedDate : undefined,
            language: typeof args.language === 'string' ? args.language : undefined,
            license: typeof args.license === 'string' ? args.license : undefined,
            originUrl: typeof args.originUrl === 'string' ? args.originUrl : undefined,
            tags: Array.isArray(args.tags) ? (args.tags as string[]) : undefined,
          }, 'text')
        }
        return {
          ok: false,
          code: 'MISSING_INPUT',
          message: 'Provide filePath or content (+ title)',
        }
      }
      case 'fundus_import_mission': {
        const effectiveMissionId =
          typeof args.missionId === 'string' && args.missionId.trim()
            ? args.missionId.trim()
            : typeof args.mission_id === 'string' && args.mission_id.trim()
              ? args.mission_id.trim()
              : undefined
        return this.importMission({
          missionId: effectiveMissionId,
          missionsDir: typeof args.missionsDir === 'string' ? args.missionsDir : undefined,
          tags: Array.isArray(args.tags) ? (args.tags as string[]) : undefined,
          license: typeof args.license === 'string' ? args.license : undefined,
          includeThin: Boolean(args.includeThin),
          importAll: args.importAll === undefined ? undefined : Boolean(args.importAll),
          cwd: exec?.cwd,
        })
      }
      case 'fundus_tag_media': {
        if (typeof args.title !== 'string' || typeof args.caption !== 'string') {
          return {
            ok: false,
            code: 'MISSING_FIELDS',
            message: 'title and caption are required',
          }
        }
        return this.tagMedia({
          filePath: typeof args.filePath === 'string' ? args.filePath : undefined,
          sourceId: typeof args.sourceId === 'string' ? args.sourceId : undefined,
          title: args.title,
          caption: args.caption,
          tags: Array.isArray(args.tags) ? (args.tags as string[]) : undefined,
          license: typeof args.license === 'string' ? args.license : undefined,
          attribution: typeof args.attribution === 'string' ? args.attribution : undefined,
          originUrl: typeof args.originUrl === 'string' ? args.originUrl : undefined,
          language: typeof args.language === 'string' ? args.language : undefined,
          cwd: exec?.cwd,
        })
      }
      case 'fundus_stage_media':
        return this.stageMediaToGalley(
          {
            sourceId: typeof args.sourceId === 'string' ? args.sourceId : undefined,
            packetId: typeof args.packetId === 'string' ? args.packetId : undefined,
            slotMode:
              args.slotMode === 'media-right' ||
              args.slotMode === 'media-left' ||
              args.slotMode === 'media-below'
                ? args.slotMode
                : undefined,
            insertBlock: Boolean(args.insertBlock),
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : undefined,
          },
          exec,
        )
      case 'fundus_delete': {
        if (typeof args.sourceId !== 'string') {
          return { ok: false, code: 'MISSING_FIELDS', message: 'sourceId is required' }
        }
        return this.deleteSource(args.sourceId)
      }
      default:
        return { ok: false, code: 'UNKNOWN_TOOL', message: `Unknown tail tool ${name}` }
    }
  }
}

export function openFundusVault(config: ResolvedFundusConfig): FundusVault {
  return new FundusVault(config)
}
