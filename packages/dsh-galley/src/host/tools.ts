/**
 * dsh-galley — tools face (HERMETIC; node: only + injected renderer).
 *
 * Implements the six tools of spec 02 §4 with their full contracts + the
 * typed error codes of spec 02 §3. Every mutation funnels through
 * `GalleyStore.commit` (the single commit path, spec 01 §4). The render arm is
 * injected (dependency), so this module has ZERO `@deepseek-ai/*` and ZERO
 * `@myriaddreamin/*` imports — the native/WASM/CLI arms live in
 * `src/host/arms/*` and the host face wires them in (guardrail 6).
 *
 * `render` is optional: without it, tools that return proofs omit them
 * (headless store-logic tests). With it, receipts are derived per sheet.
 */
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import type {
  GalleyPacket,
  GalleySheet,
  Block,
  Inline,
  BlockId,
  SheetId,
  LayoutSlot,
  SheetRender,
  SheetProofReceipt,
  GalleyProposal,
  GalleyAnnotation,
  GalleyJournalEntry,
  BlockOutline,
  ExportFileReceipt,
  GalleyPreflightWarning,
  ReviewMode,
  GalleyLocale,
  SourceProvenance,
} from '../shared/types.ts'
import {
  getGalleyStrings,
  GALLEY_I18N,
  DEFAULT_LOCALE,
  formatProvenanceCitation,
  normalizeColophonInput,
  resolveColophonText,
} from '../shared/i18n.ts'
import { validateSourceTextSize } from './service.ts'
import {
  GalleyStore,
  StoreError,
  findBlock,
  allocateBlockId,
  hashBlock,
  validateProvenance,
  isVerbatimProvenance,
} from './store.ts'
import {
  compileSheet,
  deriveHitBands,
  deriveReceipt,
  normalizeMathForTypst,
  parseSvgPages,
  splitSvgPages,
} from '../typst/index.ts'
import { serializeInlines, parseInlines } from '../shared/inlineMarkup.ts'
import { createGalleyHttpDispatcher, httpStatusForCode } from './httpDispatch.ts'
import {
  GalleyServiceRegistry,
  defaultGalleyRegistry,
  BUILTIN_TEMPLATES,
  type GalleyAssetResolverFn,
  type GalleyHousekeepingReceipt,
  type GalleyService,
  type GalleyStageMediaInput,
  type GalleyStagedMediaReceipt,
} from './service.ts'
import {
  getStoreForCwd,
  noteGalleyCwd,
  resolveGalleyCwd,
  resolveGalleyRoot,
  setSessionActivePacket,
  getSessionActivePacket,
  clearSessionActivePacket,
  _resetGalleyWorkspaceForTests,
} from './workspace.ts'
import {
  exportSheetDocx,
  isWebpBuffer,
  normalizeWebpAsset,
  probeImageDimensions,
  probeImageDimensionsOrNull,
  probeSvgDimensions,
  probeWebpDimensions,
  splitInlinesTwoColumn,
  unpackDocxEntries,
} from './docx.ts'

export {
  exportSheetDocx,
  unpackDocxEntries,
  isWebpBuffer,
  probeWebpDimensions,
  normalizeWebpAsset,
  probeImageDimensions,
  probeImageDimensionsOrNull,
  probeSvgDimensions,
  splitInlinesTwoColumn,
  deriveHitBands,
  deriveReceipt,
  normalizeMathForTypst,
  parseSvgPages,
  splitSvgPages,
  serializeInlines,
  parseInlines,
  createGalleyHttpDispatcher,
  httpStatusForCode,
  GalleyServiceRegistry,
  defaultGalleyRegistry,
  BUILTIN_TEMPLATES,
  getGalleyStrings,
  formatProvenanceCitation,
  normalizeColophonInput,
  resolveColophonText,
  GALLEY_I18N,
  DEFAULT_LOCALE,
  getStoreForCwd,
  noteGalleyCwd,
  resolveGalleyCwd,
  resolveGalleyRoot,
  setSessionActivePacket,
  getSessionActivePacket,
  clearSessionActivePacket,
  _resetGalleyWorkspaceForTests,
}
export type {
  GalleyAssetResolverFn,
  GalleyService,
  GalleyStageMediaInput,
  GalleyStagedMediaReceipt,
  GalleyHousekeepingReceipt,
}

// Re-export the store's public API so a single built artifact (`galley-core.mjs`)
// serves both the six tools and the hermetic store tests.
export {
  GalleyStore,
  StoreError,
  canonicalJson,
  hashContent,
  blockContentProjection,
  hashBlock,
  computeStale,
  recomputeStale,
  createsCycle,
  allocateBlockId,
  findBlock,
  makeDepEdge,
  UNDO_DEPTH,
  JOURNAL_KEEP,
  MAX_ASSETS_PER_PACKET,
  isVerbatimProvenance,
  validateProvenance,
} from './store.ts'

// ── Error codes (spec 02 §3 — the complete v1 set, verbatim GALLEY_* names) ──
export const Err = {
  NO_ACTIVE_PACKET: 'GALLEY_NO_ACTIVE_PACKET',
  PACKET_NOT_FOUND: 'GALLEY_PACKET_NOT_FOUND',
  SHEET_NOT_FOUND: 'GALLEY_SHEET_NOT_FOUND',
  BLOCK_NOT_FOUND: 'GALLEY_BLOCK_NOT_FOUND',
  BLOCK_TYPE_MISMATCH: 'GALLEY_BLOCK_TYPE_MISMATCH',
  DEPENDENCY_CYCLE: 'GALLEY_DEPENDENCY_CYCLE',
  ASSET_NOT_FOUND: 'GALLEY_ASSET_NOT_FOUND',
  ASSET_LIMIT_EXCEEDED: 'GALLEY_ASSET_LIMIT_EXCEEDED',
  PROPOSAL_NOT_FOUND: 'GALLEY_PROPOSAL_NOT_FOUND',
  PROPOSAL_CONFLICT: 'GALLEY_PROPOSAL_CONFLICT',
  ANNOTATION_NOT_FOUND: 'GALLEY_ANNOTATION_NOT_FOUND',
  TYPST_COMPILE_ERROR: 'GALLEY_TYPST_COMPILE_ERROR',
  EXPORT_FAILED: 'GALLEY_EXPORT_FAILED',
  EXPORT_BLOCKED_BY_PREFLIGHT: 'GALLEY_EXPORT_BLOCKED_BY_PREFLIGHT',
  INVALID_PARAMS: 'GALLEY_INVALID_PARAMS',
} as const

/**
 * A typed tool failure. `baseHash`/`currentHash` are attached to
 * GALLEY_PROPOSAL_CONFLICT (spec 02 §3); `diagnostics` to GALLEY_TYPST_COMPILE_ERROR;
 * `preflightWarnings` to GALLEY_EXPORT_BLOCKED_BY_PREFLIGHT.
 */
export type ToolFailure = {
  ok: false
  code: string
  message: string
  baseHash?: string
  currentHash?: string
  diagnostics?: string
  preflightWarnings?: GalleyPreflightWarning[]
}
export type Ok<T> = { ok: true } & T

function fail(code: string, message: string): ToolFailure {
  return { ok: false, code, message }
}
/**
 * Map a low-level store code to a spec GALLEY_* code. Store codes are entity-
 * agnostic; the tool layer pre-resolves packet/sheet lookups, so a store
 * `not_found` here is always a block vanishing inside the commit path.
 */
function toStoreCode(code: string): string {
  switch (code) {
    case 'conflict': return Err.PROPOSAL_CONFLICT
    case 'cycle': return Err.DEPENDENCY_CYCLE
    case 'no_undo':
    case 'no_redo': return Err.INVALID_PARAMS
    case 'asset_limit': return Err.ASSET_LIMIT_EXCEEDED
    case 'asset_not_found': return Err.ASSET_NOT_FOUND
    case 'proposal_not_found': return Err.PROPOSAL_NOT_FOUND
    case 'not_found': return Err.BLOCK_NOT_FOUND
    case 'invalid_op':
    case 'inline_limit':
    case 'invalid_slot': return Err.INVALID_PARAMS
    case 'invalid_block': return Err.BLOCK_TYPE_MISMATCH
    default: return code
  }
}

export function mapError(error: unknown): ToolFailure {
  if (error instanceof StoreError) {
    const t = fail(toStoreCode(error.code), error.message)
    if (t.code === Err.PROPOSAL_CONFLICT && /base hash mismatch/.test(error.message)) {
      // spec 02 §3: PROPOSAL_CONFLICT carries baseHash + currentHash.
      t.diagnostics = error.message
    }
    return t
  }
  if (error instanceof Error) {
    if (error.message.startsWith('COMPILE')) return fail(Err.TYPST_COMPILE_ERROR, error.message)
    return fail(Err.EXPORT_FAILED, error.message)
  }
  return fail(Err.EXPORT_FAILED, String(error))
}

// ── Compact receipts (M1.5 H4): never leak the full Inline[] body ──────────

/** Flatten an inline run to plain text (strong/emph recurse; others join). */
export function inlineText(inlines: Inline[] | undefined): string {
  if (!inlines) return ''
  if (!Array.isArray(inlines)) {
    return isInlineObject(inlines) ? inlineText([inlines]) : typeof inlines === 'string' ? inlines : ''
  }
  return inlines
    .map((i) => {
      switch (i.t) {
        case 'text': return i.v
        case 'strong': return inlineText(i.c)
        case 'emph': return inlineText(i.c)
        case 'code': return i.v
        case 'cloze': return i.hint ?? ''
        case 'math': return i.v
        case 'newline': return '\n'
        default: return ''
      }
    })
    .join('')
}

/** Render a block's meaningful content to text (for outline preview/words). */
export function blockText(block: Block): string {
  const b = block as unknown as Record<string, unknown>
  switch (block.type) {
    case 'header': {
      const f = block.fields ?? { titel: '' }
      return [f.titel, f.subtitle, f.fach, f.klasse, f.datum, f.name].filter(Boolean).join(' · ')
    }
    case 'table': {
      const cell = (c: Inline[]) => inlineText(c)
      const t = block as { headers?: Inline[][]; rows?: Inline[][][] }
      const head = (t.headers ?? []).map(cell).join(' | ')
      const body = (t.rows ?? []).map((r) => r.map(cell).join(' | ')).join('\n')
      return [head, body].filter(Boolean).join('\n')
    }
    case 'callout': {
      const bodyTxt = inlineText((b.body as Inline[] | undefined) ?? undefined)
      return block.title ? [block.title, bodyTxt].filter(Boolean).join(': ') : bodyTxt
    }
    default:
      return inlineText((b.body as Inline[] | undefined) ?? undefined)
  }
}

/** A compact per-block outline (identity + origin + ≤60-char preview). */
export function blockOutline(block: Block): BlockOutline {
  const text = blockText(block).replace(/\s+/g, ' ').trim()
  const words = text ? text.split(' ').length : 0
  return {
    id: block.id,
    type: block.type,
    hash: block.hash,
    origin: block.origin,
    words,
    preview: text.slice(0, 60),
    stale: block.stale != null,
  }
}

/** Block ids that are currently stale (StaleInfo != null) in a packet. */
export function staleBlockIds(packet: GalleyPacket): BlockId[] {
  const out: BlockId[] = []
  for (const sid of packet.sheetOrder) {
    for (const b of packet.sheets[sid].blocks) {
      if (b.stale != null) out.push(b.id)
    }
  }
  return out
}

/**
 * Resolve a packet id, falling back to the store's active packet (M1.5 H4).
 * Returns the packet id, or a ToolFailure (NO_ACTIVE_PACKET / PACKET_NOT_FOUND).
 */
export function resolvePacketId(deps: GalleyToolsDeps, packetId: string | undefined): string | ToolFailure {
  const pid = packetId ?? deps.store.getActivePacket()
  if (!pid) return fail(Err.NO_ACTIVE_PACKET, 'no active packet (packetId required)')
  if (!deps.store.load(pid)) return fail(Err.PACKET_NOT_FOUND, `packet ${pid} not found`)
  return pid
}

/** Map asset id → raw bytes for every asset the packet declares (M1.5 H2.2). */
export function assetBytesForPacket(deps: GalleyToolsDeps, packet: GalleyPacket): Record<string, Buffer> {
  const out: Record<string, Buffer> = {}
  for (const id of Object.keys(packet.assets ?? {})) {
    const bytes = deps.store.readAsset(packet.id, id)
    if (bytes && bytes.length > 0) out[id] = bytes
  }
  return out
}

/** Exported mapping from a low-level store code to a spec GALLEY_* code (tests). */
export function mapStoreCode(code: string): string {
  return toStoreCode(code)
}

// ── Validation (spec 01 §3.5 slot rules, §2 inline limits) ──────────────────

export const MAX_INLINE_NODES = 5000
export const MAX_INLINE_DEPTH = 3

function coerceWidthCm(rawAsset: Record<string, unknown>): number | undefined {
  const cand = rawAsset.widthCm ?? rawAsset.width
  if (typeof cand === 'number' && Number.isFinite(cand) && cand > 0) {
    return Math.min(18, Math.max(0.8, Math.round(cand * 100) / 100))
  }
  if (typeof cand === 'string') {
    const trimmed = cand.trim().toLowerCase()
    const cmMatch = /^(\d+(?:\.\d+)?)\s*(?:cm)?$/.exec(trimmed)
    if (cmMatch) {
      const v = Number(cmMatch[1])
      if (Number.isFinite(v) && v > 0) return Math.min(18, Math.max(0.8, Math.round(v * 100) / 100))
    }
    const mmMatch = /^(\d+(?:\.\d+)?)\s*mm$/.exec(trimmed)
    if (mmMatch) {
      const v = Number(mmMatch[1]) / 10
      if (Number.isFinite(v) && v > 0) return Math.min(18, Math.max(0.8, Math.round(v * 100) / 100))
    }
  }
  return undefined
}

export function normalizeSlotInput(rawSlot: LayoutSlot | null | undefined): LayoutSlot {
  if (!rawSlot || typeof rawSlot !== 'object') return { mode: 'full' }
  if (rawSlot.asset && typeof rawSlot.asset === 'object') {
    const coerced = coerceWidthCm(rawSlot.asset as unknown as Record<string, unknown>)
    if (coerced !== undefined) {
      return {
        ...rawSlot,
        asset: {
          id: rawSlot.asset.id,
          path: rawSlot.asset.path,
          alt: rawSlot.asset.alt ?? '',
          widthCm: coerced,
        },
      }
    }
  }
  return rawSlot
}

function isRawAbsoluteAssetPath(rawPath: unknown): boolean {
  if (typeof rawPath !== 'string') return false
  const p = rawPath.trim()
  if (!p) return false
  return (
    p.startsWith('/') ||
    p.startsWith('\\') ||
    /^[A-Za-z]:[\\/]/.test(p) ||
    /^\$(?:DSH_HOME|HOME)\b/.test(p) ||
    /^~[\\/]/.test(p)
  )
}

function rawAbsoluteAssetPathHint(rawPath: string): string {
  return `Raw host path "${rawPath}" cannot be referenced directly in slot.asset; stage the image first via studio_call_tool(name="fundus_stage_media", args={ sourceId: "src-...", insertBlock: true }) so Galley copies it into packet assets.`
}

export function validateSlot(slot: LayoutSlot): string | null {
  if (!slot || typeof slot !== 'object') return 'invalid_slot'
  if (slot.mode === 'full' && slot.asset) return 'invalid_slot'
  if ((slot.mode === 'media-right' || slot.mode === 'media-left' || slot.mode === 'media-below') && !slot.asset) {
    return 'invalid_slot'
  }
  if (slot.mode === 'card-grid' && slot.columns !== undefined && ![2, 3, 4].includes(slot.columns)) {
    return 'invalid_slot'
  }
  return null
}

export function validateInline(inlines: Inline[]): string | null {
  let count = 0
  const walk = (node: Inline, depth: number): string | null => {
    count++
    if (count > MAX_INLINE_NODES) return 'inline_limit'
    if (depth > MAX_INLINE_DEPTH) return 'inline_limit'
    if (node.t === 'strong' || node.t === 'emph') {
      for (const c of node.c) {
        const e = walk(c, depth + 1)
        if (e) return e
      }
    }
    return null
  }
  for (const i of inlines) {
    const e = walk(i, 1)
    if (e) return e
  }
  return null
}

/** Normalize a raw block body (mini-markup string or Inline[]) into Inline[]. */
function toInline(body: unknown): Inline[] {
  if (typeof body === 'string') return parseInlines(body)
  if (Array.isArray(body)) return body as Inline[]
  if (isInlineObject(body)) return [body]
  return parseInlines(body === undefined || body === null ? '' : String(body))
}

function isInlineObject(x: unknown): x is Inline {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false
  const t = (x as Record<string, unknown>).t
  return (
    t === 'text' ||
    t === 'strong' ||
    t === 'emph' ||
    t === 'code' ||
    t === 'cloze' ||
    t === 'math' ||
    t === 'newline'
  )
}

/**
 * Normalize a single table cell from any natural LLM/caller shape:
 * - `"plain text"` -> `[{ t: 'text', v: "plain text" }]`
 * - `{ t: 'text', v: '...' }` (single Inline node) -> `[node]`
 * - `Inline[]` (or mixed string/Inline array) -> validated `Inline[]`
 */
function normalizeTableCell(rawCell: unknown): { cell: Inline[]; error: string | null } {
  if (rawCell === null || rawCell === undefined) return { cell: [], error: null }
  if (typeof rawCell === 'string') {
    const parsed = parseInlines(rawCell)
    const e = validateInline(parsed)
    return e ? { cell: [], error: e } : { cell: parsed, error: null }
  }
  if (isInlineObject(rawCell)) {
    const e = validateInline([rawCell])
    return e ? { cell: [], error: e } : { cell: [rawCell], error: null }
  }
  if (Array.isArray(rawCell)) {
    const out: Inline[] = []
    for (const item of rawCell) {
      if (typeof item === 'string') out.push({ t: 'text', v: item })
      else if (isInlineObject(item)) out.push(item)
      else return { cell: [], error: 'invalid_block' }
    }
    if (out.length > 0) {
      const e = validateInline(out)
      if (e) return { cell: [], error: e }
    }
    return { cell: out, error: null }
  }
  return { cell: [], error: 'invalid_block' }
}

function normalizeTableHeaders(rawHeaders: unknown): { headers: Inline[][]; error: string | null } {
  if (rawHeaders === undefined || rawHeaders === null) return { headers: [], error: null }
  if (!Array.isArray(rawHeaders)) return { headers: [], error: 'invalid_block' }
  const headers: Inline[][] = []
  for (const c of rawHeaders) {
    const res = normalizeTableCell(c)
    if (res.error) return { headers: [], error: res.error }
    headers.push(res.cell)
  }
  return { headers, error: null }
}

function normalizeTableRows(rawRows: unknown): { rows: Inline[][][]; error: string | null } {
  if (rawRows === undefined || rawRows === null) return { rows: [], error: null }
  if (!Array.isArray(rawRows)) return { rows: [], error: 'invalid_block' }
  const rows: Inline[][][] = []
  for (const rawRow of rawRows) {
    if (!Array.isArray(rawRow)) return { rows: [], error: 'invalid_block' }
    const row: Inline[][] = []
    for (const c of rawRow) {
      const res = normalizeTableCell(c)
      if (res.error) return { rows: [], error: res.error }
      row.push(res.cell)
    }
    rows.push(row)
  }
  return { rows, error: null }
}

function normalizeTableColWidths(rawWidths: unknown): { colWidths: (string | number)[] | undefined; error: string | null } {
  if (rawWidths === undefined || rawWidths === null) return { colWidths: undefined, error: null }
  if (!Array.isArray(rawWidths)) return { colWidths: undefined, error: 'invalid_block' }
  const out: (string | number)[] = []
  for (const w of rawWidths) {
    if (typeof w === 'number' && Number.isFinite(w) && w > 0) {
      out.push(w)
    } else if (typeof w === 'string' && /^(\d+(\.\d+)?(%|fr|pt|cm|mm|em)|auto)$/.test(w.trim())) {
      out.push(w.trim())
    } else {
      return { colWidths: undefined, error: 'invalid_block' }
    }
  }
  return { colWidths: out.length > 0 ? out : undefined, error: null }
}

/**
 * Normalize `dependsOn` items (accepts string blockIds `["b2"]` OR `{ id, sinceHash?, at? }`
 * objects) so both `insert` and `patch` anchor `sinceHash` to the target block's current hash.
 */
function normalizeDependsOn(
  packet: GalleyPacket,
  rawDeps: unknown,
  now: string,
): { deps: Block['dependsOn']; error: string | null } {
  if (rawDeps === undefined || rawDeps === null) return { deps: [], error: null }
  if (!Array.isArray(rawDeps)) return { deps: [], error: 'invalid_op' }
  const deps: Block['dependsOn'] = []
  for (const item of rawDeps) {
    if (typeof item === 'string') {
      const target = findBlock(packet, item)
      deps.push({ id: item, sinceHash: target ? target.block.hash : '', at: now })
    } else if (item && typeof item === 'object' && typeof (item as Record<string, unknown>).id === 'string') {
      const d = item as { id: string; sinceHash?: string; at?: string }
      const target = findBlock(packet, d.id)
      const sinceHash =
        typeof d.sinceHash === 'string' && d.sinceHash.length > 0
          ? d.sinceHash
          : target
            ? target.block.hash
            : ''
      deps.push({ id: d.id, sinceHash, at: typeof d.at === 'string' ? d.at : now })
    } else {
      return { deps: [], error: 'invalid_op' }
    }
  }
  return { deps, error: null }
}

export type { SourceProvenance }

const KNOWN_HEADER_KEYS = new Set([
  'titel',
  'title',
  'subtitle',
  'untertitel',
  'fach',
  'subject',
  'klasse',
  'group',
  'meta',
  'datum',
  'date',
  'name',
  '_unknownKeys',
])

/** Normalize neutral English & German header keys (`title`, `subtitle`, `subject`/`fach`, `group`/`meta`/`klasse`, `date`/`datum`, `name`). */
export function normalizeHeaderFields(rawFields: unknown): Record<string, unknown> {
  if (!rawFields || typeof rawFields !== 'object' || Array.isArray(rawFields)) return { titel: '' }
  const f = rawFields as Record<string, unknown>
  const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)
  const out: Record<string, unknown> = {
    titel: str(f.titel) ?? str(f.title) ?? '',
  }
  const subtitle = str(f.subtitle) ?? str(f.untertitel)
  if (subtitle !== undefined && subtitle !== '') out.subtitle = subtitle
  const fach = str(f.fach) ?? str(f.subject)
  if (fach !== undefined) out.fach = fach
  const klasse = str(f.klasse) ?? str(f.group)
  if (klasse !== undefined) out.klasse = klasse
  const meta = str(f.meta)
  if (meta !== undefined && meta !== '') out.meta = meta
  const datum = str(f.datum) ?? str(f.date)
  if (datum !== undefined) out.datum = datum
  if ('name' in f && f.name !== undefined && f.name !== null) {
    out.name = String(f.name)
  }
  const unknown = Object.keys(f).filter(
    (k) => !KNOWN_HEADER_KEYS.has(k) && f[k] !== undefined && f[k] !== null && f[k] !== '',
  )
  if (unknown.length > 0) {
    out._unknownKeys = unknown.sort()
  }
  return out
}

/** Extract plain-text fallback title for `header` blocks when `fields.title` was omitted in favor of `title` or `body`. */
function extractHeaderTitleFallback(raw: Record<string, unknown>): string {
  if (typeof raw.titel === 'string' && raw.titel.trim()) return raw.titel.trim()
  if (typeof raw.title === 'string' && raw.title.trim()) return raw.title.trim()
  if (raw.body !== undefined && raw.body !== null) {
    const flat = inlineText(toInline(raw.body)).replace(/\s+/g, ' ').trim()
    if (flat) return flat
  }
  return ''
}

/** True when `body` is missing / blank (string, empty array, or whitespace-only). */
function isEmptyBlockBody(body: unknown): boolean {
  if (body === undefined || body === null || body === '') return true
  if (typeof body === 'string') return !body.trim()
  if (Array.isArray(body)) return body.length === 0
  return false
}

/**
 * `#W6-11b`: `{ type: 'heading', title: '…' }` → treat `title` as `body` when body is empty
 * (mirrors header title/body fallback so headings never render blank).
 */
export function coerceHeadingTitleToBody(raw: Record<string, unknown>): Record<string, unknown> {
  if (!isEmptyBlockBody(raw.body)) return raw
  if (typeof raw.title !== 'string' || !raw.title.trim()) return raw
  const { title: _drop, ...rest } = raw
  return { ...rest, body: raw.title.trim() }
}

/**
 * P1-1: agents may never self-certify `'eu-ai-reviewed'` — only human Setzerei sign-off can.
 * Coerce agent-requested reviewed colophon down to `'eu-ai-draft'`.
 */
export function coerceAgentColophonValue(
  value: boolean | string | null | undefined,
  origin: 'human' | 'agent' | undefined,
): boolean | string | null | undefined {
  if (origin !== 'agent') return value
  if (value === 'eu-ai-reviewed') return 'eu-ai-draft'
  return value
}

const HEADER_SHORTHAND_PATCH_KEYS = new Set([
  'titel',
  'title',
  'subtitle',
  'untertitel',
  'fach',
  'subject',
  'klasse',
  'group',
  'meta',
  'datum',
  'date',
  'name',
  'body',
])

/**
 * Normalize a `patch` payload targeting a `header` block:
 * - Accepts `patch.fields` OR top-level shorthands (`patch.title`, `patch.body`, `patch.subtitle`, …).
 * - Preserves existing `fields` keys when only shorthands are supplied, and falls back to
 *   `patch.title` / flattened `patch.body` if `fields.titel` would otherwise be blank.
 */
function resolveHeaderPatchFields(
  existingFields: Record<string, unknown> | undefined,
  patchInput: Record<string, unknown>,
): Record<string, unknown> | null {
  const prev = existingFields ?? { titel: '' }
  if ('fields' in patchInput && patchInput.fields && typeof patchInput.fields === 'object' && !Array.isArray(patchInput.fields)) {
    const rf = patchInput.fields as Record<string, unknown>
    const norm = normalizeHeaderFields(rf)
    if (!String(norm.titel ?? '').trim()) {
      const fb = extractHeaderTitleFallback(patchInput)
      const explicitEmptyTitle = 'titel' in rf || 'title' in rf
      if (fb) {
        norm.titel = fb
      } else if (!explicitEmptyTitle && typeof prev.titel === 'string' && prev.titel.trim()) {
        norm.titel = prev.titel
      }
    }
    return norm
  }
  const hasShorthand = Object.keys(patchInput).some((k) => HEADER_SHORTHAND_PATCH_KEYS.has(k))
  if (!hasShorthand) return null
  const mergedRaw: Record<string, unknown> = { ...prev }
  if ('title' in patchInput || 'titel' in patchInput) {
    delete mergedRaw.titel
    delete mergedRaw.title
  }
  if ('subtitle' in patchInput || 'untertitel' in patchInput) {
    delete mergedRaw.subtitle
    delete mergedRaw.untertitel
  }
  if ('subject' in patchInput || 'fach' in patchInput) {
    delete mergedRaw.fach
    delete mergedRaw.subject
  }
  if ('group' in patchInput || 'meta' in patchInput || 'klasse' in patchInput) {
    delete mergedRaw.klasse
    delete mergedRaw.group
    delete mergedRaw.meta
  }
  if ('date' in patchInput || 'datum' in patchInput) {
    delete mergedRaw.datum
    delete mergedRaw.date
  }
  for (const [k, v] of Object.entries(patchInput)) {
    if (k !== 'body' && HEADER_SHORTHAND_PATCH_KEYS.has(k)) {
      mergedRaw[k] = v
    }
  }
  if ('body' in patchInput && !('title' in patchInput) && !('titel' in patchInput)) {
    const bodyTitle = extractHeaderTitleFallback({ body: patchInput.body })
    if (bodyTitle) mergedRaw.titel = bodyTitle
  }
  const norm = normalizeHeaderFields(mergedRaw)
  if (!String(norm.titel ?? '').trim()) {
    const fb = extractHeaderTitleFallback(patchInput)
    if (fb) norm.titel = fb
  }
  return norm
}

const VALID_BLOCK_TYPES = [
  'header',
  'heading',
  'prose',
  'source_text',
  'task',
  'table',
  'callout',
  'answer',
] as const

const ALLOWED_INSERT_BLOCK_KEYS = new Set([
  'id',
  'type',
  'body',
  'caption',
  'title',
  'titel',
  'subtitle',
  'untertitel',
  'fach',
  'subject',
  'klasse',
  'group',
  'meta',
  'datum',
  'date',
  'name',
  'fields',
  'level',
  'numbered',
  'tone',
  'lineNumbers',
  'headers',
  'rows',
  'colWidths',
  'pageBreakBefore',
  'dependsOn',
  'provenance',
  'slot',
  'origin',
  'updatedAt',
  'hash',
  'stale',
])

const ALLOWED_BASE_PATCH_KEYS = new Set([
  'body',
  'title',
  'fields',
  'level',
  'numbered',
  'tone',
  'lineNumbers',
  'headers',
  'rows',
  'colWidths',
  'pageBreakBefore',
  'dependsOn',
  'provenance',
  'slot',
])

const ALLOWED_PATCH_KEYS_LIST = [
  'body',
  'title',
  'fields',
  'level',
  'numbered',
  'tone',
  'lineNumbers',
  'headers',
  'rows',
  'colWidths',
  'pageBreakBefore',
  'dependsOn',
  'provenance',
  'slot',
].join(', ')

function normalizeCalloutTone(
  rawTone: unknown,
): { tone: 'info' | 'hint' | 'warning'; error: string | null; message?: string } {
  if (rawTone === undefined || rawTone === null || rawTone === '') {
    return { tone: 'info', error: null }
  }
  const s = String(rawTone).trim().toLowerCase()
  if (s === 'info' || s === 'merksatz' || s === 'note') return { tone: 'info', error: null }
  if (s === 'hint' || s === 'tip') return { tone: 'hint', error: null }
  if (s === 'warning' || s === 'danger' || s === 'caution') return { tone: 'warning', error: null }
  return {
    tone: 'info',
    error: 'invalid_block',
    message: `Unknown callout.tone "${String(rawTone)}". Valid tones: info, hint, warning (aliases: tip, merksatz, danger).`,
  }
}

function normalizeSourceLineNumbers(
  rawLn: unknown,
): { lineNumbers: { every: number; start?: number } | undefined; error: string | null } {
  if (rawLn === undefined || rawLn === null || rawLn === false) {
    return { lineNumbers: undefined, error: null }
  }
  if (rawLn === true) {
    return { lineNumbers: { every: 5, start: 1 }, error: null }
  }
  if (typeof rawLn === 'object' && !Array.isArray(rawLn)) {
    const obj = rawLn as Record<string, unknown>
    const every = obj.every === undefined ? 5 : Number(obj.every)
    const start = obj.start === undefined ? undefined : Number(obj.start)
    if (!Number.isFinite(every) || every < 1) return { lineNumbers: undefined, error: 'invalid_block' }
    if (start !== undefined && (!Number.isFinite(start) || start < 1)) {
      return { lineNumbers: undefined, error: 'invalid_block' }
    }
    return {
      lineNumbers: {
        every: Math.floor(every),
        ...(start !== undefined ? { start: Math.floor(start) } : {}),
      },
      error: null,
    }
  }
  return { lineNumbers: undefined, error: 'invalid_block' }
}

function summarizeCompileError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  const firstLine = raw.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? raw.trim()
  return firstLine.length > 280 ? `${firstLine.slice(0, 277)}...` : firstLine || 'Typst compile failed'
}

/** Build a fully-formed Block from raw input (assigns id, defaults, hash). */
export function buildBlock(
  packet: GalleyPacket,
  raw: Record<string, unknown>,
  origin: 'human' | 'agent',
  opts?: { omitPacketIdInAssetError?: boolean },
): { block: Block; error: string | null; message?: string } {
  const unknownBlockKeys = Object.keys(raw).filter((k) => !ALLOWED_INSERT_BLOCK_KEYS.has(k))
  if (unknownBlockKeys.length > 0) {
    return {
      block: null as unknown as Block,
      error: 'invalid_op',
      message: `Unknown block field(s): ${unknownBlockKeys.join(', ')}. Allowed block fields: type, body, title, fields, level, numbered, tone, lineNumbers, headers, rows, colWidths, pageBreakBefore, dependsOn, provenance, slot.`,
    }
  }
  const rawTypeStr = String(raw.type ?? '')
  const type = rawTypeStr === 'figure' ? 'prose' : rawTypeStr
  const effectiveRawBody =
    rawTypeStr === 'figure' && raw.body === undefined ? (raw.caption ?? '') : raw.body

  if (!(VALID_BLOCK_TYPES as readonly string[]).includes(type)) {
    return {
      block: null as unknown as Block,
      error: 'invalid_block',
      message: `Unknown block.type "${rawTypeStr}". Valid types: ${VALID_BLOCK_TYPES.join(', ')}.`,
    }
  }
  if (
    raw.pageBreakBefore !== undefined &&
    raw.pageBreakBefore !== null &&
    typeof raw.pageBreakBefore !== 'boolean'
  ) {
    return {
      block: null as unknown as Block,
      error: 'invalid_op',
      message: 'pageBreakBefore must be boolean or null',
    }
  }
  const slot = normalizeSlotInput(raw.slot as LayoutSlot | null | undefined)
  const slotErr = validateSlot(slot)
  if (slotErr) return { block: null as unknown as Block, error: slotErr }
  // Spec 01 §3 + #W6-5: heading blocks are always { mode: 'full' }; header additionally allows mini crest/logo media-right / media-left.
  if (type === 'heading' && slot.mode !== 'full') {
    return {
      block: null as unknown as Block,
      error: 'invalid_block',
      message:
        'heading blocks only support slot.mode="full"; attach media slots to header (media-right/media-left), prose, task, callout, source_text, table, or answer.',
    }
  }
  if (type === 'header' && slot.mode !== 'full' && slot.mode !== 'media-right' && slot.mode !== 'media-left') {
    return {
      block: null as unknown as Block,
      error: 'invalid_block',
      message: 'header blocks only support slot.mode="full", "media-right", or "media-left".',
    }
  }
  // A media slot references an asset that must already exist in the packet
  // (spec 02 §3 GALLEY_ASSET_NOT_FOUND), and its path is always canonicalized to the staged asset path.
  if (slot.asset) {
    if (!(packet.assets && slot.asset.id in packet.assets)) {
      if (isRawAbsoluteAssetPath(slot.asset.path)) {
        return {
          block: null as unknown as Block,
          error: 'asset_not_found',
          message: rawAbsoluteAssetPathHint(slot.asset.path),
        }
      }
      return {
        block: null as unknown as Block,
        error: 'asset_not_found',
        message: opts?.omitPacketIdInAssetError
          ? `Asset "${slot.asset.id}" is not staged yet. Open packet first via galley_open({ title, locale, targetPages }) without media blocks, stage assets via fundus_stage_media / plates_*, then insert blocks.`
          : `Asset "${slot.asset.id}" is not staged in packet ${packet.id}; stage media first via fundus_stage_media or plates_render.`,
      }
    }
    slot.asset.path = packet.assets[slot.asset.id].path
  }

  // #W6-11b: heading.title → body when body is empty
  const headingRaw = type === 'heading' ? coerceHeadingTitleToBody({ ...raw, body: effectiveRawBody }) : null
  const bodyInlines = toInline(headingRaw ? headingRaw.body : effectiveRawBody)
  if (bodyInlines.length > 0) {
    const e = validateInline(bodyInlines)
    if (e) return { block: null as unknown as Block, error: e }
  }

  const now = new Date().toISOString()
  const normDeps = normalizeDependsOn(packet, raw.dependsOn, now)
  if (normDeps.error) return { block: null as unknown as Block, error: normDeps.error }

  const normProv = validateProvenance(raw.provenance)
  if (normProv.error) return { block: null as unknown as Block, error: normProv.error }

  const id = (raw.id as BlockId) || allocateBlockId(packet)
  const base: Record<string, unknown> = {
    id,
    type,
    hash: '',
    dependsOn: normDeps.deps,
    slot,
    ...(raw.pageBreakBefore === true ? { pageBreakBefore: true } : {}),
    ...(normProv.provenance ? { provenance: normProv.provenance } : {}),
    origin,
    updatedAt: now,
    stale: null,
  }
  switch (type) {
    case 'header': {
      const normFields = normalizeHeaderFields(raw.fields)
      if (!String(normFields.titel ?? '').trim()) {
        const fb = extractHeaderTitleFallback(raw)
        if (fb) normFields.titel = fb
      }
      base.fields = normFields
      break
    }
    case 'heading':
      base.level = (raw.level as 1 | 2 | 3) ?? 1
      base.numbered = raw.numbered ?? false
      base.body = bodyInlines
      break
    case 'prose':
    case 'task':
    case 'answer':
      base.body = bodyInlines
      break
    case 'source_text': {
      const sizeCheck = validateSourceTextSize(bodyInlines)
      if (!sizeCheck.ok) {
        return { block: null as unknown as Block, error: Err.INVALID_PARAMS, message: sizeCheck.message }
      }
      if (typeof raw.title === 'string' && raw.title.trim()) {
        base.title = raw.title.trim()
      }
      base.body = bodyInlines
      const lnRes = normalizeSourceLineNumbers(raw.lineNumbers)
      if (lnRes.error) return { block: null as unknown as Block, error: lnRes.error }
      if (lnRes.lineNumbers) base.lineNumbers = lnRes.lineNumbers
      break
    }
    case 'table': {
      const hRes = normalizeTableHeaders(raw.headers)
      if (hRes.error) return { block: null as unknown as Block, error: hRes.error }
      const rRes = normalizeTableRows(raw.rows)
      if (rRes.error) return { block: null as unknown as Block, error: rRes.error }
      const wRes = normalizeTableColWidths(raw.colWidths)
      if (wRes.error) return { block: null as unknown as Block, error: wRes.error }
      base.headers = hRes.headers
      base.rows = rRes.rows
      if (wRes.colWidths) base.colWidths = wRes.colWidths
      break
    }
    case 'callout': {
      const toneRes = normalizeCalloutTone(raw.tone)
      if (toneRes.error) {
        return { block: null as unknown as Block, error: toneRes.error, message: toneRes.message }
      }
      base.tone = toneRes.tone
      if (typeof raw.title === 'string' && raw.title.trim()) {
        base.title = raw.title.trim()
      }
      base.body = bodyInlines
      break
    }
  }
  const block = base as unknown as Block
  block.hash = hashBlock(block)
  return { block, error: null }
}

// ── Paper-Budget Guard for `source_text` & Image Width Defaults ─────────────
// Canonical implementations live in `./service.ts` so both `galley_edit_block`
// and `ctx.galley.insertBlock` enforce the exact same budget without circular imports.
export {
  SOURCE_TEXT_MAX_CHARS,
  SOURCE_TEXT_MAX_LINES,
  computeDefaultImageWidthCm,
  measureInlinesPlainSize,
  validateSourceTextSize,
} from './service.ts'

// ── Proofs ──────────────────────────────────────────────────────────────────

export interface SheetSummaryMeta {
  title: string
  orientation: 'portrait' | 'landscape'
  targetPages: number | null
}

function buildSheetsMeta(packet: GalleyPacket): Record<SheetId, SheetSummaryMeta> {
  const out: Record<SheetId, SheetSummaryMeta> = {}
  for (const sid of packet.sheetOrder) {
    const sh = packet.sheets[sid]
    if (!sh) continue
    out[sid] = {
      title: sh.title,
      orientation: sh.geometry.orientation ?? 'portrait',
      targetPages: sh.geometry.targetPages ?? null,
    }
  }
  return out
}

function toReceipt(sr: SheetRender, packet: GalleyPacket, sheet?: GalleySheet): SheetProofReceipt {
  const tp = sheet?.geometry?.targetPages
  return {
    ...(sheet?.id ? { sheetId: sheet.id } : {}),
    ...(sheet ? { title: sheet.title, orientation: sheet.geometry.orientation ?? 'portrait' } : {}),
    pages: sr.pages,
    perPage: sr.perPage,
    lastPageLineCount: sr.lastPageLineCount,
    overflowLinesOnLastPage: sr.overflowLinesOnLastPage,
    targetPages: tp ?? null,
    targetPagesMet: tp !== undefined ? sr.pages <= tp : null,
    compiledAtRev: packet.rev,
  }
}

/** Render all (or one) sheets into receipts. */
async function computeProofs(
  deps: GalleyToolsDeps,
  packet: GalleyPacket,
  sheetId?: SheetId,
): Promise<Record<SheetId, SheetProofReceipt | null>> {
  const { render } = deps
  const out: Record<SheetId, SheetProofReceipt | null> = {}
  const ids = sheetId ? [sheetId] : packet.sheetOrder
  const assetBytes = assetBytesForPacket(deps, packet)
  for (const sid of ids) {
    const sheet = packet.sheets[sid]
    if (!sheet) continue
    if (!render) {
      out[sid] = null
      continue
    }
    try {
      const sr = await render(sheet, packet, assetBytes)
      out[sid] = toReceipt(sr, packet, sheet)
    } catch (err) {
      const tp = sheet.geometry.targetPages
      out[sid] = {
        sheetId: sid,
        title: sheet.title,
        orientation: sheet.geometry.orientation ?? 'portrait',
        pages: 0,
        perPage: [],
        lastPageLineCount: 0,
        overflowLinesOnLastPage: 0,
        targetPages: tp ?? null,
        targetPagesMet: tp !== undefined ? false : null,
        compiledAtRev: packet.rev,
        compileError: summarizeCompileError(err),
      }
    }
  }
  return out
}

// ── Renderer port (spec 03 §2) ──────────────────────────────────────────────

export interface GalleyToolsDeps {
  store: GalleyStore
  /** Arm renderer (spec 03 §2). May be sync or async; the tools await it. */
  render?: (sheet: GalleySheet, packet: GalleyPacket, assetBytes?: Record<string, Buffer>) => SheetRender | Promise<SheetRender>
  registry?: GalleyServiceRegistry
  cwd?: string
  sessionId?: string
  now?: () => string
}

async function maybeResolveSlotAsset(
  deps: GalleyToolsDeps,
  packetId: string,
  rawSlot: unknown,
): Promise<boolean> {
  if (!rawSlot || typeof rawSlot !== 'object' || Array.isArray(rawSlot)) return false
  const assetObj = (rawSlot as { asset?: Record<string, unknown> }).asset
  if (!assetObj || typeof assetObj !== 'object' || typeof assetObj.id !== 'string') return false
  const assetId = assetObj.id.trim()
  if (!assetId) return false
  const current = deps.store.load(packetId)
  if (current?.assets && assetId in current.assets) {
    assetObj.path = current.assets[assetId].path
    return false
  }
  const registry = deps.registry ?? defaultGalleyRegistry
  const staged = await registry.tryResolveAsset(assetId, {
    cwd: deps.cwd ?? process.cwd(),
    packetId,
    ...(deps.sessionId ? { sessionId: deps.sessionId } : {}),
  })
  if (staged && staged.ok) {
    assetObj.id = staged.assetId
    assetObj.path = staged.path
    if (typeof assetObj.alt !== 'string' || !assetObj.alt.trim()) {
      assetObj.alt = staged.assetId
    }
    return true
  }
  return false
}

async function maybeHydratePassageSource(
  deps: GalleyToolsDeps,
  packetId: string,
  rawObj: Record<string, unknown> | undefined,
  isSourceTextContext = false,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return { ok: true }
  const prov = rawObj.provenance
  if (!prov || typeof prov !== 'object' || Array.isArray(prov)) return { ok: true }
  const provRec = prov as Record<string, unknown>
  if (provRec.mode === 'adapted') return { ok: true }

  const explicitPassageId =
    typeof provRec.passageId === 'string' && provRec.passageId.trim().length > 0
      ? provRec.passageId.trim()
      : null
  const isSourceText = rawObj.type === 'source_text' || isSourceTextContext
  const rawBodyEmpty =
    rawObj.body === undefined ||
    rawObj.body === null ||
    (typeof rawObj.body === 'string' && rawObj.body.trim().length === 0) ||
    (Array.isArray(rawObj.body) && rawObj.body.length === 0)
  const fallbackPassageId =
    !explicitPassageId &&
    isSourceText &&
    rawBodyEmpty &&
    typeof provRec.sourceId === 'string' &&
    provRec.sourceId.trim().startsWith('pas-')
      ? provRec.sourceId.trim()
      : null

  const targetPassageId = explicitPassageId ?? fallbackPassageId
  if (!targetPassageId) return { ok: true }

  const registry = deps.registry ?? defaultGalleyRegistry
  const resolved = await registry.tryResolvePassage(targetPassageId, {
    cwd: deps.cwd ?? process.cwd(),
    packetId,
    ...(deps.sessionId ? { sessionId: deps.sessionId } : {}),
  })
  if (!resolved) {
    if (explicitPassageId) {
      return {
        ok: false,
        message: `Passage "${targetPassageId}" could not be resolved from archive (ensure Fundus is mounted and the passage ID exists).`,
      }
    }
    return { ok: true }
  }

  rawObj.body = resolved.body
  provRec.sourceId = resolved.passageId
  provRec.quoteSha256 = resolved.quoteSha256
  if (
    (typeof provRec.citation !== 'string' || !provRec.citation.trim()) &&
    resolved.citation
  ) {
    provRec.citation = resolved.citation
  }
  if (
    (typeof provRec.locator !== 'string' || !provRec.locator.trim()) &&
    resolved.locator
  ) {
    provRec.locator = resolved.locator
  }
  delete provRec.passageId
  return { ok: true }
}

// ── Tool 1: galley_open ─────────────────────────────────────────────────────

export interface OpenArgs {
  /** Switch active packet to an existing packet id (exclusive with create fields except `colophon`). */
  id?: string
  template?: string
  title?: string
  locale?: GalleyLocale
  /** Opt-in footer colophon (`'eu-ai-reviewed'` | `'eu-ai-draft'` | `true` | `false` | `null` | custom string). */
  colophon?: boolean | string | null
  orientation?: 'portrait' | 'landscape'
  blocks?: Record<string, unknown>[]
  targetPages?: number
  /** Provenance for initial `blocks` (default 'human' for pane/hermetic seed; 'agent' from LLM tool). */
  origin?: 'human' | 'agent'
  assets?: { id: string; path: string; mimeType: string; size?: number }[]
}

function isPathInsideRoot(candidatePath: string, allowedRoot: string): boolean {
  const rel = resolve(candidatePath)
  const root = resolve(allowedRoot)
  return rel === root || rel.startsWith(root.endsWith(sep) ? root : root + sep)
}

function extFromOpenMime(mimeType: string): string {
  switch (mimeType.toLowerCase()) {
    case 'image/png':
      return 'png'
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg'
    case 'image/gif':
      return 'gif'
    case 'image/svg+xml':
      return 'svg'
    case 'image/webp':
      return 'webp'
    default:
      return 'png'
  }
}

function resolveOpenAssetPayload(
  deps: GalleyToolsDeps,
  a: { id: string; path: string; mimeType: string; size?: number },
): {
  meta: {
    id: string
    path: string
    bytesSha256: string
    mimeType: string
    widthPx?: number
    heightPx?: number
  }
  bytes: Buffer
} {
  const wsRoot = resolve(deps.cwd ?? process.cwd())
  const fundusBlobsRoot = resolve(
    process.env.IVORY_FUNDUS_DIR
      ? join(process.env.IVORY_FUNDUS_DIR, 'blobs')
      : join(homedir(), '.ivory-tower', 'fundus', 'blobs'),
  )
  const rawInputPath = String(a.path ?? '').trim()
  let diskBytes: Buffer | null = null
  if (rawInputPath) {
    const candidate = resolve(wsRoot, rawInputPath)
    if (
      (isPathInsideRoot(candidate, wsRoot) || isPathInsideRoot(candidate, fundusBlobsRoot)) &&
      existsSync(candidate)
    ) {
      try {
        const st = statSync(candidate)
        if (st.isFile() && st.size <= 12 * 1024 * 1024) {
          diskBytes = readFileSync(candidate)
        }
      } catch {
        diskBytes = null
      }
    }
  }

  if (diskBytes !== null && diskBytes.length > 0) {
    const normalized = normalizeWebpAsset(diskBytes, a.mimeType)
    const dims =
      normalized.widthPx && normalized.heightPx
        ? { widthPx: normalized.widthPx, heightPx: normalized.heightPx }
        : probeImageDimensionsOrNull(normalized.bytes)
    const ext = extFromOpenMime(normalized.mimeType)
    const storedPath =
      rawInputPath.startsWith('assets/') && !normalized.converted
        ? `assets/${basename(rawInputPath)}`
        : `assets/${a.id}.${ext}`
    return {
      bytes: normalized.bytes,
      meta: {
        id: a.id,
        path: storedPath,
        bytesSha256: createHash('sha256').update(normalized.bytes).digest('hex'),
        mimeType: normalized.mimeType,
        ...(dims ? { widthPx: dims.widthPx, heightPx: dims.heightPx } : {}),
      },
    }
  }

  if (isRawAbsoluteAssetPath(rawInputPath)) {
    return {
      error: rawAbsoluteAssetPathHint(rawInputPath),
    } as unknown as {
      meta: {
        id: string
        path: string
        bytesSha256: string
        mimeType: string
        widthPx?: number
        heightPx?: number
      }
      bytes: Buffer
      error?: string
    }
  }

  const fallbackBytes = Buffer.alloc(Math.max(0, a.size ?? 0))
  return {
    bytes: fallbackBytes,
    meta: {
      id: a.id,
      path: rawInputPath,
      bytesSha256: createHash('sha256').update(fallbackBytes).digest('hex'),
      mimeType: a.mimeType,
    },
  }
}

export async function galleyOpen(deps: GalleyToolsDeps, args: OpenArgs): Promise<Ok<{
  packetId: string
  rev: number
  title: string
  template: string
  locale?: GalleyLocale
  colophon?: boolean | string
  reviewMode: ReviewMode
  sheetOrder: SheetId[]
  sheets: Record<SheetId, SheetSummaryMeta>
  blocks: Record<SheetId, BlockOutline[]>
  active: true
  proofs: Record<SheetId, SheetProofReceipt | null>
}> | ToolFailure> {
  const { store } = deps
  if (args.id !== undefined) {
    if (
      args.template ||
      args.title ||
      args.orientation ||
      args.blocks ||
      args.targetPages !== undefined ||
      args.assets
    ) {
      return fail(Err.INVALID_PARAMS, 'id is exclusive with packet creation fields')
    }
    let existing = store.load(args.id)
    if (!existing) return fail(Err.PACKET_NOT_FOUND, `packet ${args.id} not found`)
    if (args.colophon !== undefined) {
      const colNorm = normalizeColophonInput(args.colophon)
      if (!colNorm.ok) {
        return fail(Err.INVALID_PARAMS, 'colophon must be a boolean, string, or null')
      }
      const switchOrigin = args.origin ?? 'agent'
      const coerced = coerceAgentColophonValue(
        colNorm.value === undefined ? false : colNorm.value,
        switchOrigin,
      )
      existing = store.updatePacket(
        existing.id,
        { colophon: coerced === undefined ? false : coerced },
        switchOrigin,
      )
    }
    store.setActivePacket(existing.id)
    const blocks: Record<SheetId, BlockOutline[]> = {}
    for (const sid of existing.sheetOrder) blocks[sid] = existing.sheets[sid].blocks.map(blockOutline)
    return {
      ok: true,
      packetId: existing.id,
      rev: existing.rev,
      title: existing.title,
      template: existing.template,
      ...(existing.locale ? { locale: existing.locale } : {}),
      ...(existing.colophon !== undefined ? { colophon: existing.colophon } : {}),
      reviewMode: existing.reviewMode ?? 'auto',
      sheetOrder: existing.sheetOrder,
      sheets: buildSheetsMeta(existing),
      blocks,
      active: true,
      proofs: await computeProofs(deps, existing),
    }
  }
  const template = args.template ?? 'generic'
  const seedOrigin = args.origin ?? 'human'
  const registry = deps.registry ?? defaultGalleyRegistry
  const isLegacyFastPath = template === 'rfc' || template === 'generic'
  const customBlueprint = !isLegacyFastPath ? registry.getTemplate(template, store) : null
  if (!isLegacyFastPath && !customBlueprint) {
    return fail(Err.INVALID_PARAMS, `unknown template '${template}'`)
  }
  const colophonCheck = normalizeColophonInput(args.colophon)
  if (!colophonCheck.ok) {
    return fail(Err.INVALID_PARAMS, 'colophon must be a boolean, string, or null')
  }

  let createdOnDisk = false
  let createdId = ''
  try {
    const id = 'p-' + base32(randomBytes(8), 8)
    createdId = id
    const packetLocale: GalleyLocale | undefined =
      (args as { locale?: GalleyLocale }).locale ?? customBlueprint?.locale
    const isDeWorksheet = customBlueprint?.id === 'worksheet' && customBlueprint?.source === 'builtin' && packetLocale === 'de'
    const packetTitle =
      args.title ??
      (isDeWorksheet ? 'Arbeitsblatt' : customBlueprint ? customBlueprint.title : 'Document')
    let normalizedColophon: boolean | string | undefined
    if (args.colophon !== undefined) {
      const rawCol =
        colophonCheck.value === false || colophonCheck.value === undefined ? undefined : colophonCheck.value
      const coerced = coerceAgentColophonValue(rawCol, args.origin)
      normalizedColophon = coerced === false || coerced === undefined || coerced === null ? undefined : coerced
    } else if (customBlueprint?.colophon !== undefined) {
      const bpNorm = normalizeColophonInput(customBlueprint.colophon)
      const bpVal = bpNorm.ok && bpNorm.value !== false ? bpNorm.value : undefined
      const coerced = coerceAgentColophonValue(bpVal, args.origin)
      normalizedColophon = coerced === false || coerced === undefined || coerced === null ? undefined : coerced
    } else if (args.origin === 'agent') {
      // EU AI Act transparency default on agent-initiated packets: draft until human Setzerei sign-off.
      normalizedColophon = 'eu-ai-draft'
    }

    const packet: GalleyPacket = {
      id,
      template,
      title: packetTitle,
      ...(packetLocale ? { locale: packetLocale } : {}),
      ...(normalizedColophon !== undefined ? { colophon: normalizedColophon } : {}),
      reviewMode: 'auto',
      rev: 0,
      createdAt: '',
      updatedAt: '',
      sheetOrder: [],
      sheets: {},
      nextBlockSeq: 1,
      nextProposalSeq: 1,
      nextAnnotationSeq: 1,
      nextAssetSeq: 1,
      assets: {},
    }

    const preparedAssets: Array<{
      meta: {
        id: string
        path: string
        bytesSha256: string
        mimeType: string
        widthPx?: number
        heightPx?: number
      }
      bytes: Buffer
    }> = []
    for (const a of args.assets ?? []) {
      const prepared = resolveOpenAssetPayload(deps, a) as ReturnType<typeof resolveOpenAssetPayload> & {
        error?: string
      }
      if (prepared.error) {
        return fail(Err.INVALID_PARAMS, prepared.error)
      }
      preparedAssets.push(prepared)
      if (Object.keys(packet.assets).length < 20 || a.id in packet.assets) {
        packet.assets[a.id] = prepared.meta
      }
    }

    if (customBlueprint) {
      const bpSheets = customBlueprint.sheets.length > 0
        ? customBlueprint.sheets
        : [{ id: 's1', title: packetTitle, geometry: { paper: 'a4' as const, margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 } }, starterBlocks: [] }]
      for (let idx = 0; idx < bpSheets.length; idx++) {
        const bs = bpSheets[idx]
        const sid: SheetId = bs.id || `s${idx + 1}`
        const localizedSheetTitle =
          isDeWorksheet && idx === 0
            ? 'Arbeitsblatt'
            : isDeWorksheet && idx === 1
              ? 'Musterlösung'
              : bs.title || `Sheet ${idx + 1}`
        packet.sheetOrder.push(sid)
        packet.sheets[sid] = {
          id: sid,
          title: (idx === 0 && args.title) ? args.title : localizedSheetTitle,
          geometry: {
            ...JSON.parse(JSON.stringify(bs.geometry)),
            ...(idx === 0 && args.orientation ? { orientation: args.orientation } : {}),
            ...(idx === 0 && args.targetPages !== undefined ? { targetPages: args.targetPages } : {}),
          },
          blocks: [],
        }
        for (const raw of bs.starterBlocks ?? []) {
          const clonedRaw = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
          if (clonedRaw.type === 'header' && clonedRaw.fields && typeof clonedRaw.fields === 'object') {
            if (args.title) {
              ;(clonedRaw.fields as Record<string, unknown>).titel = args.title
            } else if (isDeWorksheet) {
              ;(clonedRaw.fields as Record<string, unknown>).titel = 'Arbeitsblatt'
            }
          } else if (isDeWorksheet && clonedRaw.type === 'task' && clonedRaw.body === 'First task') {
            clonedRaw.body = 'Erste Aufgabe'
          } else if (isDeWorksheet && clonedRaw.type === 'heading' && clonedRaw.body === 'Answer Key') {
            clonedRaw.body = 'Musterlösung'
          } else if (isDeWorksheet && clonedRaw.type === 'answer' && clonedRaw.body === 'Expected answer') {
            clonedRaw.body = 'Erwartete Lösung'
          }
          // Starter blocks inside built-in/plugin multi-block templates default to agent-editable scaffold
          const blockOrigin =
            seedOrigin === 'human' && (customBlueprint.source === 'builtin' || customBlueprint.source === 'plugin')
              ? 'agent'
              : seedOrigin
          const { block, error, message } = buildBlock(packet, clonedRaw, blockOrigin)
          if (error) return fail(toStoreCode(error), message ?? `template starter block: ${error}`)
          packet.sheets[sid].blocks.push(block)
          packet.nextBlockSeq += 1
        }
      }
    } else {
      const sheetId: SheetId = 's1'
      const sheet: GalleySheet = {
        id: sheetId,
        title: packetTitle,
        geometry: {
          paper: 'a4',
          ...(args.orientation ? { orientation: args.orientation } : {}),
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
          ...(args.targetPages !== undefined ? { targetPages: args.targetPages } : {}),
        },
        blocks: [],
      }
      packet.sheetOrder = [sheetId]
      packet.sheets[sheetId] = sheet
    }

    // Check whether any initial block references an external asset prefix (`plt-*`, `src-*`) registered on `ctx.galley`
    const hasResolvableExternalAsset = (args.blocks ?? []).some((raw) => {
      const slot = raw?.slot as { asset?: { id?: string } } | undefined
      const aid = slot?.asset?.id
      return typeof aid === 'string' && !(aid in packet.assets) && registry.hasAssetResolverFor(aid)
    })

    if (hasResolvableExternalAsset) {
      packet.assets = {}
      store.create(packet)
      createdOnDisk = true
      for (const item of preparedAssets) {
        store.addAsset(id, item.meta, item.bytes, { bumpRev: false })
      }
      const normalizedBlocks: Record<string, unknown>[] = []
      for (const raw of args.blocks ?? []) {
        const cloned = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
        const hydrated = await maybeHydratePassageSource(deps, id, cloned)
        if (!hydrated.ok) {
          store.delete(id)
          createdOnDisk = false
          return fail(Err.INVALID_PARAMS, hydrated.message)
        }
        await maybeResolveSlotAsset(deps, id, cloned.slot)
        normalizedBlocks.push(cloned)
      }
      const withAssets = store.load(id)!
      const targetSheet = withAssets.sheets[withAssets.sheetOrder[0]]
      for (const normalizedRaw of normalizedBlocks) {
        const rawSlot = normalizedRaw.slot as { asset?: { id?: string; path?: string } } | undefined
        if (rawSlot?.asset?.id && withAssets.assets[rawSlot.asset.id]) {
          rawSlot.asset.path = withAssets.assets[rawSlot.asset.id].path
        }
        const { block, error, message } = buildBlock(withAssets, normalizedRaw, seedOrigin, {
          omitPacketIdInAssetError: true,
        })
        if (error) {
          store.delete(id)
          createdOnDisk = false
          return fail(toStoreCode(error), message ?? `block ${normalizedRaw.id ?? '?'}: ${error}`)
        }
        targetSheet.blocks.push(block)
        withAssets.nextBlockSeq += 1
      }
      // Persist initial blocks at rev 1 without extra rev bumps
      withAssets.rev = 1
      const now = new Date().toISOString()
      withAssets.updatedAt = now
      store.atomicWrite(join(store.root, id, 'packet.json'), JSON.stringify(withAssets, null, 2))
      store.atomicWrite(join(store.root, id, 'undo.json'), JSON.stringify([JSON.parse(JSON.stringify(withAssets))]))
    } else {
      const firstSheet = packet.sheets[packet.sheetOrder[0]]
      for (const raw of args.blocks ?? []) {
        const normalizedRaw = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
        const hydrated = await maybeHydratePassageSource(deps, id, normalizedRaw)
        if (!hydrated.ok) return fail(Err.INVALID_PARAMS, hydrated.message)
        const rawSlot = normalizedRaw.slot as { asset?: { id?: string; path?: string } } | undefined
        if (rawSlot?.asset?.id && packet.assets[rawSlot.asset.id]) {
          rawSlot.asset.path = packet.assets[rawSlot.asset.id].path
        }
        const { block, error, message } = buildBlock(packet, normalizedRaw, seedOrigin, {
          omitPacketIdInAssetError: true,
        })
        if (error) return fail(toStoreCode(error), message ?? `block ${raw.id ?? '?'}: ${error}`)
        firstSheet.blocks.push(block)
        packet.nextBlockSeq += 1
      }
      // Reset packet.assets before create() so addAsset() enforces MAX_ASSETS_PER_PACKET cleanly.
      packet.assets = {}
      store.create(packet)
      createdOnDisk = true
      for (const item of preparedAssets) {
        store.addAsset(id, item.meta, item.bytes, { bumpRev: false })
      }
    }
    const loaded = store.load(id)!
    store.setActivePacket(id)
    const blocks: Record<SheetId, BlockOutline[]> = {}
    for (const sid of loaded.sheetOrder) blocks[sid] = loaded.sheets[sid].blocks.map(blockOutline)
    return {
      ok: true,
      packetId: id,
      rev: loaded.rev,
      title: loaded.title,
      template: loaded.template,
      ...(loaded.locale ? { locale: loaded.locale } : {}),
      ...(loaded.colophon !== undefined ? { colophon: loaded.colophon } : {}),
      reviewMode: loaded.reviewMode ?? 'auto',
      sheetOrder: loaded.sheetOrder,
      sheets: buildSheetsMeta(loaded),
      blocks,
      active: true,
      proofs: await computeProofs(deps, loaded),
    }
  } catch (e) {
    if (createdOnDisk && createdId) {
      try {
        store.delete(createdId)
      } catch {
        /* ignore rollback cleanup error */
      }
    }
    return mapError(e)
  }
}

// ── Tool 2: galley_status ───────────────────────────────────────────────────

export interface StatusArgs { packetId?: string; sheetId?: SheetId }

export async function galleyStatus(deps: GalleyToolsDeps, args: StatusArgs): Promise<Ok<{
  packetId: string
  rev: number
  title: string
  template: string
  locale?: GalleyLocale
  colophon?: boolean | string
  reviewMode: ReviewMode
  sheetOrder: SheetId[]
  sheets: Record<SheetId, SheetSummaryMeta>
  blocks: Record<SheetId, BlockOutline[]>
  proposals: GalleyProposal[]
  annotations: GalleyAnnotation[]
  recentChanges: GalleyJournalEntry[]
  preflight: GalleyPreflightWarning[]
  proofs: Record<SheetId, SheetProofReceipt | null>
}> | ToolFailure> {
  const pid = resolvePacketId(deps, args.packetId)
  if (typeof pid !== 'string') return pid
  const packet = deps.store.load(pid)!
  if (args.sheetId && !packet.sheets[args.sheetId]) return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`)
  const blocks: Record<SheetId, BlockOutline[]> = {}
  for (const sid of packet.sheetOrder) blocks[sid] = packet.sheets[sid].blocks.map(blockOutline)
  const proofs = await computeProofs(deps, packet, args.sheetId)
  const preflight = (deps.registry ?? defaultGalleyRegistry).runPreflight(
    packet,
    proofs,
    deps.cwd ?? process.cwd(),
  )
  return {
    ok: true,
    packetId: pid,
    rev: packet.rev,
    title: packet.title,
    template: packet.template,
    ...(packet.locale ? { locale: packet.locale } : {}),
    ...(packet.colophon !== undefined ? { colophon: packet.colophon } : {}),
    reviewMode: packet.reviewMode ?? 'auto',
    sheetOrder: packet.sheetOrder,
    sheets: buildSheetsMeta(packet),
    blocks,
    proposals: deps.store.listProposals(pid).filter((p) => p.status === 'pending'),
    annotations: deps.store.listAnnotations(pid).filter((a) => !a.resolved),
    recentChanges: deps.store.listJournal(pid),
    preflight,
    proofs,
  }
}

// ── Tool 3: galley_read_block ───────────────────────────────────────────────

export interface ReadBlockArgs {
  packetId?: string
  sheetId?: SheetId
  blockId?: BlockId
  /** Batch: read several blocks in one call (M1.5 H4). */
  blockIds?: BlockId[]
}
export interface BlockRead {
  block: Block
  bodyText: string
  context: string
  dependencies: BlockId[]
  dependents: BlockId[]
  annotations: GalleyAnnotation[]
}

export async function galleyReadBlock(deps: GalleyToolsDeps, args: ReadBlockArgs): Promise<Ok<{
  packetId: string
  blocks: BlockRead[]
}> | ToolFailure> {
  const pid = resolvePacketId(deps, args.packetId)
  if (typeof pid !== 'string') return pid
  const packet = deps.store.load(pid)!
  const ids = args.blockIds ?? (args.blockId ? [args.blockId] : [])
  if (ids.length === 0) return fail(Err.INVALID_PARAMS, 'blockId or blockIds required')
  const blocks: BlockRead[] = []
  for (const id of ids) {
    const found = findBlock(packet, id)
    if (!found) return fail(Err.BLOCK_NOT_FOUND, `block ${id} not found`)
    const { sheet, index, block } = found
    const dependencies = block.dependsOn.map((d) => d.id)
    const dependents: BlockId[] = []
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid].blocks) {
        if (b.dependsOn.some((d) => d.id === block.id)) dependents.push(b.id)
      }
    }
    const annotations = deps.store.listAnnotations(pid, block.id)
    const context = sheet.blocks
      .slice(Math.max(0, index - 2), index + 3)
      .map((b) => (b.id === block.id ? `[${b.id}] ` : '') + summary(b))
      .join('\n')
    const rawBody = (block as { body?: Inline[] }).body
    const bodyText = Array.isArray(rawBody) ? serializeInlines(rawBody) : blockText(block)
    blocks.push({ block, bodyText, context, dependencies, dependents, annotations })
  }
  return { ok: true, packetId: pid, blocks }
}

function summary(b: Block): string {
  if (b.type === 'header') return `header: ${b.fields.titel ?? ''}`
  const body = (b as { body?: Inline[] }).body
  const text = body ? body.map((i) => (i.t === 'text' ? i.v : '')).join('') : ''
  return `${b.type}: ${text.slice(0, 60)}`
}

// ── Tool 4: galley_edit_block ───────────────────────────────────────────────

export const MAX_BATCH_OPS = 25

export interface BatchBlockOp {
  op: 'insert' | 'patch' | 'move' | 'remove'
  sheetId?: SheetId
  beforeId?: BlockId
  afterId?: BlockId
  afterBlockId?: BlockId
  block?: Record<string, unknown>
  blockId?: BlockId
  baseHash?: string
  patch?: Record<string, unknown>
  toSheetId?: SheetId
  toBeforeId?: BlockId
  toAfterId?: BlockId
}

export interface EditBlockArgs {
  packetId?: string
  /**
   * Target sheet id (`s1`, `s2`, …).
   * - `patch`/`move`/`remove`: auto-resolved from `blockId`'s owning sheet when omitted.
   * - `insert`: auto-resolved from `beforeId`/`afterId` anchor or `s1` on single-sheet packets;
   *   REQUIRED on multi-sheet packets when no `beforeId`/`afterId` anchor is supplied.
   * - `batch`: optional default `sheetId` inherited by sub-ops that omit `sheetId`.
   * - `sheet-update`/`sheet-remove`: target sheet (defaults to `s1` on single-sheet `sheet-update`).
   */
  sheetId?: SheetId
  op:
    | 'insert'
    | 'patch'
    | 'move'
    | 'remove'
    | 'batch'
    | 'sheet-add'
    | 'sheet-update'
    | 'sheet-remove'
    | 'packet-update'
  origin: 'human' | 'agent'
  // batch (accepts array or JSON-serialized array string fallback):
  ops?: BatchBlockOp[] | string
  // insert:
  beforeId?: BlockId
  afterId?: BlockId
  afterBlockId?: BlockId
  block?: Record<string, unknown>
  // patch / move / remove:
  blockId?: BlockId
  baseHash?: string
  // patch:
  patch?: Record<string, unknown>
  // move:
  toSheetId?: SheetId
  toBeforeId?: BlockId
  toAfterId?: BlockId
  // sheet-add / sheet-update / packet-update:
  title?: string
  targetPages?: number | null
  orientation?: 'portrait' | 'landscape'
  paper?: 'a4' | 'letter'
  locale?: GalleyLocale
  colophon?: boolean | string | null
}

export interface ProposalSummary {
  id: string
  op: string
  targetBlockId: BlockId
  status: 'pending'
}

type PlannedBlockStep =
  | { kind: 'fail'; failure: ToolFailure }
  | {
      kind: 'propose'
      proposal: GalleyProposal
      sheetId: SheetId
    }
  | {
      kind: 'direct'
      sheetId: SheetId
      changedId: BlockId
      note: string
      applyTo: (p: GalleyPacket) => BlockId
    }

function extractAndValidatePatchInput(
  sub: BatchBlockOp,
  targetType: Block['type'],
): { patchInput: Record<string, unknown>; failure: ToolFailure | null } {
  let rawObj: Record<string, unknown> | null = null
  if (sub.patch !== undefined) {
    if (!sub.patch || typeof sub.patch !== 'object' || Array.isArray(sub.patch)) {
      return {
        patchInput: {},
        failure: fail(Err.INVALID_PARAMS, `patch requires a non-empty patch object (allowed keys: ${ALLOWED_PATCH_KEYS_LIST})`),
      }
    }
    rawObj = { ...sub.patch }
  } else if (sub.block && typeof sub.block === 'object' && !Array.isArray(sub.block)) {
    const { type: rawType, id: _dropId, caption, ...rest } = sub.block
    if (rawType !== undefined) {
      const normType = rawType === 'figure' ? 'prose' : String(rawType)
      if (normType !== targetType) {
        return {
          patchInput: {},
          failure: fail(
            Err.BLOCK_TYPE_MISMATCH,
            `patch cannot change block.type from "${targetType}" to "${String(rawType)}" (remove + insert instead)`,
          ),
        }
      }
    }
    if (caption !== undefined && rest.body === undefined) {
      rest.body = caption
    }
    rawObj = rest
  }

  if (!rawObj) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `patch requires a patch object with at least one allowed field (${ALLOWED_PATCH_KEYS_LIST})`,
      ),
    }
  }

  // #W6-11b: heading.title → body when body is empty on patch
  if (targetType === 'heading') {
    rawObj = coerceHeadingTitleToBody(rawObj)
  }

  const keys = Object.keys(rawObj)
  if (keys.length === 0) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `patch object is empty; supply at least one allowed field (${ALLOWED_PATCH_KEYS_LIST})`,
      ),
    }
  }

  if (targetType === 'source_text' && rawObj.body !== undefined) {
    const sizeCheck = validateSourceTextSize(toInline(rawObj.body))
    if (!sizeCheck.ok) {
      return {
        patchInput: {},
        failure: fail(Err.INVALID_PARAMS, sizeCheck.message),
      }
    }
  }

  const isHeader = targetType === 'header'
  const unknownKeys = keys.filter(
    (k) => !ALLOWED_BASE_PATCH_KEYS.has(k) && !(isHeader && HEADER_SHORTHAND_PATCH_KEYS.has(k)),
  )
  if (unknownKeys.length > 0) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `Unknown patch field(s): ${unknownKeys.join(', ')}. Allowed patch fields: ${ALLOWED_PATCH_KEYS_LIST}.`,
      ),
    }
  }

  return { patchInput: rawObj, failure: null }
}

function planAndSimulateBlockOp(
  working: GalleyPacket,
  sub: BatchBlockOp,
  ctx: {
    origin: 'human' | 'agent'
    inReviewMode: boolean
    createdAtRev: number
    propSeq: number
    now: string
  },
): PlannedBlockStep {
  if (!['insert', 'patch', 'move', 'remove'].includes(String(sub.op))) {
    return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, `unsupported block op '${String(sub.op)}'`) }
  }
  if (sub.sheetId !== undefined && !working.sheets[sub.sheetId]) {
    return { kind: 'fail', failure: fail(Err.SHEET_NOT_FOUND, `sheet ${sub.sheetId} not found`) }
  }

  const insertAfterId = sub.op === 'insert' ? (sub.afterId ?? sub.afterBlockId) : undefined
  const insertAnchorId = sub.op === 'insert' ? (sub.beforeId ?? insertAfterId) : undefined
  const locatedAnchor = insertAnchorId ? findBlock(working, insertAnchorId) : null
  if (insertAnchorId && !locatedAnchor) {
    return { kind: 'fail', failure: fail(Err.BLOCK_NOT_FOUND, `anchor block ${insertAnchorId} not found`) }
  }
  if (locatedAnchor && sub.sheetId !== undefined && sub.sheetId !== locatedAnchor.sheet.id) {
    return {
      kind: 'fail',
      failure: fail(
        Err.INVALID_PARAMS,
        `anchor block ${insertAnchorId} belongs to sheet ${locatedAnchor.sheet.id}, not ${sub.sheetId}`,
      ),
    }
  }

  let resolvedSheetId: SheetId
  if (sub.op === 'insert') {
    if (sub.sheetId !== undefined) {
      resolvedSheetId = sub.sheetId
    } else if (locatedAnchor) {
      resolvedSheetId = locatedAnchor.sheet.id
    } else if (working.sheetOrder.length === 1) {
      resolvedSheetId = working.sheetOrder[0]
    } else {
      return {
        kind: 'fail',
        failure: fail(
          Err.INVALID_PARAMS,
          `multi-sheet packet (${working.sheetOrder.join(', ')}): pass sheetId (or beforeId/afterId) on insert`,
        ),
      }
    }
  } else {
    const locatedPre = sub.blockId ? findBlock(working, sub.blockId) : null
    resolvedSheetId = sub.sheetId ?? (locatedPre ? locatedPre.sheet.id : working.sheetOrder[0])
  }

  const locatedPre = sub.blockId ? findBlock(working, sub.blockId) : null
  const sheet = working.sheets[resolvedSheetId]
  if (!sheet) {
    return { kind: 'fail', failure: fail(Err.SHEET_NOT_FOUND, `sheet ${resolvedSheetId} not found`) }
  }

  let effectiveBeforeId = sub.beforeId
  if (!effectiveBeforeId && insertAfterId) {
    const idx = sheet.blocks.findIndex((b) => b.id === insertAfterId)
    if (idx >= 0 && idx + 1 < sheet.blocks.length) {
      effectiveBeforeId = sheet.blocks[idx + 1].id
    }
  }

  // Finding 3: in `auto` mode, agent `patch`, `remove`, AND `move` on human-authored blocks stage proposals.
  const targetOrigin =
    sub.op === 'patch' || sub.op === 'remove' || sub.op === 'move' ? locatedPre?.block?.origin : undefined
  const shouldPropose = ctx.origin === 'agent' && (ctx.inReviewMode || targetOrigin === 'human')

  if (shouldPropose) {
    if (sub.op === 'insert') {
      if (!sub.block) return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, 'insert requires a block') }
      const { block: built, error, message } = buildBlock(working, sub.block, 'human')
      if (error) return { kind: 'fail', failure: fail(toStoreCode(error), message ?? `invalid block: ${error}`) }
      if (built.type === 'header' && !(built.fields?.titel ?? '').trim()) {
        return {
          kind: 'fail',
          failure: fail(Err.INVALID_PARAMS, 'header block requires fields.title (or title)'),
        }
      }
      working.nextBlockSeq += 1
      return {
        kind: 'propose',
        sheetId: resolvedSheetId,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: 'insert',
          sheetId: resolvedSheetId,
          targetBlockId: built.id,
          baseHash: '',
          proposedPatch: { block: built, beforeId: effectiveBeforeId },
          status: 'pending',
          createdAtRev: ctx.createdAtRev,
        },
      }
    }

    if (!sub.blockId) {
      return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, `${sub.op} requires blockId`) }
    }
    const target = locatedPre ?? findBlock(working, sub.blockId)
    if (!target) {
      return { kind: 'fail', failure: fail(Err.BLOCK_NOT_FOUND, `block ${sub.blockId} not found`) }
    }
    if (sub.baseHash && sub.baseHash !== target.block.hash) {
      const t = fail(Err.PROPOSAL_CONFLICT, `block ${sub.blockId} changed (base hash mismatch)`)
      t.baseHash = sub.baseHash
      t.currentHash = target.block.hash
      return { kind: 'fail', failure: t }
    }

    if (sub.op === 'patch') {
      const validated = extractAndValidatePatchInput(sub, target.block.type)
      if (validated.failure) return { kind: 'fail', failure: validated.failure }
      const rawPatch = validated.patchInput
      const proposedPatch: Record<string, unknown> = {}
      if (target.block.type === 'header') {
        const hdrFields = resolveHeaderPatchFields(
          target.block.fields as unknown as Record<string, unknown>,
          rawPatch,
        )
        if (hdrFields) proposedPatch.fields = hdrFields
        for (const [k, v] of Object.entries(rawPatch)) {
          if (k !== 'fields' && !HEADER_SHORTHAND_PATCH_KEYS.has(k)) {
            proposedPatch[k] = v
          }
        }
      } else {
        Object.assign(proposedPatch, rawPatch)
      }
      if ('tone' in proposedPatch) {
        const toneRes = normalizeCalloutTone(proposedPatch.tone)
        if (toneRes.error) {
          return { kind: 'fail', failure: fail(toStoreCode(toneRes.error), toneRes.message ?? 'invalid tone') }
        }
        proposedPatch.tone = toneRes.tone
      }
      if ('lineNumbers' in proposedPatch) {
        const lnRes = normalizeSourceLineNumbers(proposedPatch.lineNumbers)
        if (lnRes.error) {
          return { kind: 'fail', failure: fail(toStoreCode(lnRes.error), 'invalid lineNumbers') }
        }
        proposedPatch.lineNumbers = lnRes.lineNumbers
      }
      if ('provenance' in proposedPatch) {
        const pRes = validateProvenance(proposedPatch.provenance)
        if (pRes.error) return { kind: 'fail', failure: fail(toStoreCode(pRes.error), 'invalid provenance') }
        proposedPatch.provenance = pRes.provenance
      }
      if ('slot' in proposedPatch) {
        if (proposedPatch.slot === null) {
          proposedPatch.slot = { mode: 'full' }
        } else {
          const sErr = validateSlot(proposedPatch.slot as LayoutSlot)
          if (sErr) return { kind: 'fail', failure: fail(toStoreCode(sErr), 'invalid slot') }
          const pSlot = proposedPatch.slot as LayoutSlot
          if (pSlot.asset && !(working.assets && pSlot.asset.id in working.assets)) {
            if (isRawAbsoluteAssetPath(pSlot.asset.path)) {
              return {
                kind: 'fail',
                failure: fail(Err.ASSET_NOT_FOUND, rawAbsoluteAssetPathHint(pSlot.asset.path)),
              }
            }
          }
        }
      }
      if ('pageBreakBefore' in proposedPatch) {
        const pbb = proposedPatch.pageBreakBefore
        if (pbb !== null && pbb !== undefined && typeof pbb !== 'boolean') {
          return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, 'pageBreakBefore must be boolean or null') }
        }
        proposedPatch.pageBreakBefore = pbb === true ? true : null
      }
      const beforePatch: Record<string, unknown> = {}
      const rawBlock = target.block as unknown as Record<string, unknown>
      for (const k of Object.keys(proposedPatch)) {
        if (k in rawBlock) beforePatch[k] = JSON.parse(JSON.stringify(rawBlock[k]))
      }
      return {
        kind: 'propose',
        sheetId: target.sheet.id,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: 'patch',
          sheetId: target.sheet.id,
          targetBlockId: target.block.id,
          baseHash: target.block.hash,
          beforePatch,
          proposedPatch,
          status: 'pending',
          createdAtRev: ctx.createdAtRev,
        },
      }
    }

    if (sub.op === 'move') {
      const targetSheetId = sub.toSheetId ?? resolvedSheetId
      if (!working.sheets[targetSheetId]) {
        return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, 'target sheet not found') }
      }
      return {
        kind: 'propose',
        sheetId: target.sheet.id,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: 'move',
          sheetId: target.sheet.id,
          targetBlockId: target.block.id,
          baseHash: target.block.hash,
          beforePatch: { sheetId: target.sheet.id },
          proposedPatch: {
            toSheetId: targetSheetId,
            toBeforeId: sub.toBeforeId,
            toAfterId: sub.toAfterId,
          },
          status: 'pending',
          createdAtRev: ctx.createdAtRev,
        },
      }
    }

    // remove proposal
    return {
      kind: 'propose',
      sheetId: target.sheet.id,
      proposal: {
        id: `prop-${ctx.propSeq}`,
        op: 'remove',
        sheetId: target.sheet.id,
        targetBlockId: target.block.id,
        baseHash: target.block.hash,
        beforePatch: { type: target.block.type, preview: blockText(target.block).slice(0, 80) },
        proposedPatch: { remove: true },
        status: 'pending',
        createdAtRev: ctx.createdAtRev,
      },
    }
  }

  // Direct mutation path: validate, simulate on `working`, and emit deterministic replay closure for `store.commit`.
  if (sub.op === 'insert') {
    if (!sub.block) return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, 'insert requires a block') }
    const { block, error, message } = buildBlock(working, sub.block, ctx.origin)
    if (error) return { kind: 'fail', failure: fail(toStoreCode(error), message ?? `invalid block: ${error}`) }
    if (block.type === 'header' && !(block.fields?.titel ?? '').trim()) {
      return {
        kind: 'fail',
        failure: fail(Err.INVALID_PARAMS, 'header block requires fields.title (or title)'),
      }
    }
    const simIdx = effectiveBeforeId ? sheet.blocks.findIndex((b) => b.id === effectiveBeforeId) : sheet.blocks.length
    sheet.blocks.splice(simIdx < 0 ? sheet.blocks.length : simIdx, 0, JSON.parse(JSON.stringify(block)) as Block)
    working.nextBlockSeq += 1
    const seqAfterInsert = working.nextBlockSeq
    const beforeAnchor = effectiveBeforeId
    const targetSid = resolvedSheetId
    const note = `insert ${block.id} (${block.type}) on ${targetSid} (${ctx.origin})`
    return {
      kind: 'direct',
      sheetId: targetSid,
      changedId: block.id,
      note,
      applyTo: (p: GalleyPacket) => {
        const sh = p.sheets[targetSid]
        const copy = JSON.parse(JSON.stringify(block)) as Block
        if (Array.isArray(copy.dependsOn) && copy.dependsOn.length > 0) {
          copy.dependsOn = copy.dependsOn.map((d) => {
            const orig = findBlock(p, d.id)
            return orig ? { ...d, sinceHash: orig.block.hash } : d
          })
        }
        copy.hash = hashBlock(copy)
        const idx = beforeAnchor ? sh.blocks.findIndex((b) => b.id === beforeAnchor) : sh.blocks.length
        sh.blocks.splice(idx < 0 ? sh.blocks.length : idx, 0, copy)
        p.nextBlockSeq = Math.max(p.nextBlockSeq + 1, seqAfterInsert)
        return copy.id
      },
    }
  }

  if (!sub.blockId) {
    return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, `${sub.op} requires blockId`) }
  }
  const target = findBlock(working, sub.blockId)
  if (!target) {
    return { kind: 'fail', failure: fail(Err.BLOCK_NOT_FOUND, `block ${sub.blockId} not found`) }
  }
  if (sub.baseHash !== undefined && sub.baseHash !== target.block.hash) {
    const t = fail(Err.PROPOSAL_CONFLICT, `block ${sub.blockId} changed (base hash mismatch)`)
    t.baseHash = sub.baseHash
    t.currentHash = target.block.hash
    return { kind: 'fail', failure: t }
  }

  if (sub.op === 'patch') {
    const validated = extractAndValidatePatchInput(sub, target.block.type)
    if (validated.failure) return { kind: 'fail', failure: validated.failure }
    const patchInput = validated.patchInput
    const applyPatchOnPacket = (p: GalleyPacket): BlockId => {
      const found = findBlock(p, sub.blockId!)
      if (!found) throw new StoreError('not_found', `block ${sub.blockId} not found`)
      const b = found.block as unknown as Record<string, unknown>
      let contentTouched = false
      const isHeader = found.block.type === 'header'

      if (found.block.type === 'header') {
        const hdrFields = resolveHeaderPatchFields(
          found.block.fields as unknown as Record<string, unknown>,
          patchInput,
        )
        if (hdrFields) {
          b.fields = hdrFields
          contentTouched = true
        }
      }

      for (const [k, v] of Object.entries(patchInput)) {
        if (isHeader && (k === 'fields' || HEADER_SHORTHAND_PATCH_KEYS.has(k))) {
          continue
        }
        if (k === 'body') {
          const inlines = toInline(v)
          if (inlines.length > 0) {
            const e = validateInline(inlines)
            if (e) throw new StoreError(e, 'inline limit')
          }
          b.body = inlines
          contentTouched = true
        } else if (k === 'slot') {
          if (v === null) {
            b.slot = { mode: 'full' }
            contentTouched = true
          } else {
            const slotVal = normalizeSlotInput(v as LayoutSlot)
            const e = validateSlot(slotVal)
            if (e) throw new StoreError(e, 'slot')
            if (found.block.type === 'heading' && slotVal.mode !== 'full') {
              throw new StoreError(
                'invalid_block',
                'heading blocks only support slot.mode="full"; attach media slots to header (media-right/media-left), prose, task, callout, source_text, table, or answer.',
              )
            }
            if (
              found.block.type === 'header' &&
              slotVal.mode !== 'full' &&
              slotVal.mode !== 'media-right' &&
              slotVal.mode !== 'media-left'
            ) {
              throw new StoreError(
                'invalid_block',
                'header blocks only support slot.mode="full", "media-right", or "media-left".',
              )
            }
            if (slotVal.asset) {
              if (!(p.assets && slotVal.asset.id in p.assets)) {
                if (isRawAbsoluteAssetPath(slotVal.asset.path)) {
                  throw new StoreError('asset_not_found', rawAbsoluteAssetPathHint(slotVal.asset.path))
                }
                throw new StoreError(
                  'asset_not_found',
                  `Asset "${slotVal.asset.id}" is not staged in packet ${p.id}; stage media first via fundus_stage_media or plates_render.`,
                )
              }
              slotVal.asset.path = p.assets[slotVal.asset.id].path
            }
            b.slot = slotVal
            contentTouched = true
          }
        } else if (k === 'pageBreakBefore') {
          if (v !== null && v !== undefined && typeof v !== 'boolean') {
            throw new StoreError('invalid_op', 'pageBreakBefore must be boolean or null')
          }
          if (v === true) b.pageBreakBefore = true
          else delete b.pageBreakBefore
          contentTouched = true
        } else if (k === 'dependsOn') {
          const norm = normalizeDependsOn(p, v, ctx.now)
          if (norm.error) throw new StoreError(norm.error, 'dependsOn must be a valid array')
          b.dependsOn = norm.deps
        } else if (k === 'headers') {
          const hRes = normalizeTableHeaders(v)
          if (hRes.error) throw new StoreError(hRes.error, 'invalid table headers')
          b.headers = hRes.headers
          contentTouched = true
        } else if (k === 'rows') {
          const rRes = normalizeTableRows(v)
          if (rRes.error) throw new StoreError(rRes.error, 'invalid table rows')
          b.rows = rRes.rows
          contentTouched = true
        } else if (k === 'colWidths') {
          const wRes = normalizeTableColWidths(v)
          if (wRes.error) throw new StoreError(wRes.error, 'invalid table colWidths')
          if (wRes.colWidths) b.colWidths = wRes.colWidths
          else delete b.colWidths
          contentTouched = true
        } else if (k === 'fields') {
          b.fields = normalizeHeaderFields(v)
          contentTouched = true
        } else if (k === 'provenance') {
          const provRes = validateProvenance(v)
          if (provRes.error) throw new StoreError(provRes.error, 'invalid provenance')
          if (provRes.provenance === null) delete b.provenance
          else if (provRes.provenance !== undefined) b.provenance = provRes.provenance
          contentTouched = true
        } else if (k === 'tone') {
          const toneRes = normalizeCalloutTone(v)
          if (toneRes.error) throw new StoreError(toneRes.error, toneRes.message ?? 'invalid tone')
          b.tone = toneRes.tone
          contentTouched = true
        } else if (k === 'lineNumbers') {
          const lnRes = normalizeSourceLineNumbers(v)
          if (lnRes.error) throw new StoreError(lnRes.error, 'invalid lineNumbers')
          if (lnRes.lineNumbers) b.lineNumbers = lnRes.lineNumbers
          else delete b.lineNumbers
          contentTouched = true
        } else if (k === 'title') {
          // Heading titles are body text (#W6-11b); other types keep optional `title` field.
          if (found.block.type === 'heading') {
            const titleText =
              v === undefined || v === null
                ? ''
                : typeof v === 'string'
                  ? v.trim()
                  : String(v).trim()
            if (titleText && isEmptyBlockBody(b.body) && !('body' in patchInput)) {
              const inlines = toInline(titleText)
              if (inlines.length > 0) {
                const e = validateInline(inlines)
                if (e) throw new StoreError(e, 'inline limit')
              }
              b.body = inlines
              contentTouched = true
            }
          } else if (v === undefined || v === null || (typeof v === 'string' && !v.trim())) {
            delete b.title
            contentTouched = true
          } else {
            b.title = typeof v === 'string' ? v.trim() : String(v)
            contentTouched = true
          }
        } else if (['level', 'numbered'].includes(k)) {
          b[k] = v
          contentTouched = true
        }
      }

      if (contentTouched && !('dependsOn' in patchInput) && Array.isArray(b.dependsOn) && b.dependsOn.length > 0) {
        b.dependsOn = (b.dependsOn as Block['dependsOn']).map((d) => {
          const originBlk = findBlock(p, d.id)
          return originBlk ? { id: d.id, sinceHash: originBlk.block.hash, at: ctx.now } : d
        })
      }
      if (ctx.origin === 'human') b.origin = 'human'
      if (b.body) {
        const e = validateInline(b.body as Inline[])
        if (e) throw new StoreError(e, 'inline limit')
      }
      found.block.hash = hashBlock(found.block)
      return found.block.id
    }

    try {
      applyPatchOnPacket(working)
    } catch (e) {
      return { kind: 'fail', failure: mapError(e) }
    }
    const patchedKeys = Object.keys(patchInput).join(',') || 'noop'
    const touchedSid = target.sheet.id
    return {
      kind: 'direct',
      sheetId: touchedSid,
      changedId: target.block.id,
      note: `patch ${target.block.id} (${target.block.type}:${patchedKeys}) on ${touchedSid} (${ctx.origin})`,
      applyTo: applyPatchOnPacket,
    }
  }

  if (sub.op === 'move') {
    const targetSheetId = sub.toSheetId ?? resolvedSheetId
    if (!working.sheets[targetSheetId]) {
      return { kind: 'fail', failure: fail(Err.INVALID_PARAMS, 'target sheet not found') }
    }
    const fromSid = target.sheet.id
    const applyMoveOnPacket = (p: GalleyPacket): BlockId => {
      const from = findBlock(p, sub.blockId!)
      if (!from) throw new StoreError('not_found', `block ${sub.blockId} not found`)
      const dest = p.sheets[targetSheetId]
      if (!dest) throw new StoreError('invalid_op', 'target sheet not found')
      from.sheet.blocks.splice(from.index, 1)
      let to = dest.blocks.length
      if (sub.toBeforeId) to = dest.blocks.findIndex((b) => b.id === sub.toBeforeId)
      if (sub.toAfterId) {
        const i = dest.blocks.findIndex((b) => b.id === sub.toAfterId)
        to = i >= 0 ? i + 1 : dest.blocks.length
      }
      dest.blocks.splice(to < 0 ? dest.blocks.length : to, 0, from.block)
      return from.block.id
    }
    try {
      applyMoveOnPacket(working)
    } catch (e) {
      return { kind: 'fail', failure: mapError(e) }
    }
    return {
      kind: 'direct',
      sheetId: targetSheetId,
      changedId: sub.blockId,
      note:
        fromSid === targetSheetId
          ? `move ${sub.blockId} within ${targetSheetId} (${ctx.origin})`
          : `move ${sub.blockId} ${fromSid}→${targetSheetId} (${ctx.origin})`,
      applyTo: applyMoveOnPacket,
    }
  }

  // remove
  const applyRemoveOnPacket = (p: GalleyPacket): BlockId => {
    const found = findBlock(p, sub.blockId!)
    if (!found) throw new StoreError('not_found', `block ${sub.blockId} not found`)
    found.sheet.blocks.splice(found.index, 1)
    return found.block.id
  }
  const removedType = target.block.type
  const removedSid = target.sheet.id
  try {
    applyRemoveOnPacket(working)
  } catch (e) {
    return { kind: 'fail', failure: mapError(e) }
  }
  return {
    kind: 'direct',
    sheetId: removedSid,
    changedId: sub.blockId,
    note: `remove ${sub.blockId} (${removedType}) from ${removedSid} (${ctx.origin})`,
    applyTo: applyRemoveOnPacket,
  }
}

export async function galleyEditBlock(deps: GalleyToolsDeps, args: EditBlockArgs): Promise<Ok<{
  applied: boolean
  appliedCount?: number
  proposedCount?: number
  packetId: string
  sheetId: SheetId
  sheetOrder?: SheetId[]
  rev: number
  title?: string
  locale?: GalleyLocale
  colophon?: boolean | string
  /** The block that was written (compact outline), or null (proposal / sheet op path). */
  block: BlockOutline | null
  blocks?: BlockOutline[]
  /** The proposal recorded (when reviewMode==='review' or agent mutation on human block), if any. */
  proposal: ProposalSummary | null
  proposals?: ProposalSummary[]
  proof: SheetProofReceipt | null
  proofs?: Record<SheetId, SheetProofReceipt | null>
  /** Concise Typst compiler error summary when sheet compilation threw after commit. */
  compileError?: string
  /** Block ids now stale (StaleInfo != null) after this change. */
  staleDependents: BlockId[]
}> | ToolFailure> {
  const { store } = deps
  const pid = resolvePacketId(deps, args.packetId)
  if (typeof pid !== 'string') return pid
  let packet = store.load(pid)!
  const inReviewMode = (packet.reviewMode ?? 'auto') === 'review'

  // Packet-level metadata update (`op: 'packet-update'`, CR-004 §1.5)
  if (args.op === 'packet-update') {
    if (inReviewMode && args.origin === 'agent') {
      return fail(Err.INVALID_PARAMS, 'packet is locked in review mode; unlock auto mode before packet metadata edits')
    }
    if (args.title === undefined && args.locale === undefined && args.colophon === undefined) {
      return fail(Err.INVALID_PARAMS, 'packet-update requires at least one of colophon, title, or locale')
    }
    const colCheck = normalizeColophonInput(args.colophon)
    if (!colCheck.ok) {
      return fail(Err.INVALID_PARAMS, 'colophon must be boolean, string, or null')
    }
    try {
      const rawCol =
        args.colophon !== undefined
          ? colCheck.value === undefined
            ? false
            : colCheck.value
          : undefined
      const coercedCol =
        rawCol !== undefined ? coerceAgentColophonValue(rawCol, args.origin) : undefined
      const updated = store.updatePacket(
        pid,
        {
          ...(args.title !== undefined ? { title: args.title } : {}),
          ...(args.locale !== undefined ? { locale: args.locale } : {}),
          ...(args.colophon !== undefined
            ? { colophon: coercedCol === undefined || coercedCol === null ? false : coercedCol }
            : {}),
        },
        args.origin,
      )
      const targetSid = args.sheetId && updated.sheets[args.sheetId] ? args.sheetId : updated.sheetOrder[0]
      const sh = updated.sheets[targetSid]
      let pktCompileError: string | undefined
      const proof =
        deps.render && sh
          ? await (async () => {
              try {
                return toReceipt(
                  await deps.render!(sh, updated, assetBytesForPacket(deps, updated)),
                  updated,
                  sh,
                )
              } catch (err) {
                pktCompileError = summarizeCompileError(err)
                return null
              }
            })()
          : null
      return {
        ok: true,
        applied: true,
        packetId: pid,
        sheetId: targetSid,
        sheetOrder: updated.sheetOrder,
        rev: updated.rev,
        title: updated.title,
        locale: updated.locale ?? 'en',
        colophon: updated.colophon ?? false,
        block: null,
        proposal: null,
        proof,
        ...(pktCompileError ? { compileError: pktCompileError } : {}),
        staleDependents: staleBlockIds(updated),
      }
    } catch (e) {
      return mapError(e)
    }
  }

  // Sheet-level ops (`sheet-add` | `sheet-update` | `sheet-remove`) through the single writer
  if (args.op === 'sheet-add' || args.op === 'sheet-update' || args.op === 'sheet-remove') {
    if (inReviewMode && args.origin === 'agent') {
      return fail(Err.INVALID_PARAMS, 'packet is locked in review mode; unlock auto mode before sheet structure edits')
    }
    try {
      let targetSid: SheetId
      if (args.op === 'sheet-add') {
        if (args.targetPages !== undefined && args.targetPages !== null && (!Number.isFinite(args.targetPages) || args.targetPages < 0)) {
          return fail(Err.INVALID_PARAMS, 'targetPages must be >= 1 (or 0/null for unbounded)')
        }
        if (args.orientation !== undefined && args.orientation !== 'portrait' && args.orientation !== 'landscape') {
          return fail(Err.INVALID_PARAMS, `invalid orientation '${String(args.orientation)}'`)
        }
        if (args.paper !== undefined && args.paper !== 'a4' && args.paper !== 'letter') {
          return fail(Err.INVALID_PARAMS, `invalid paper '${String(args.paper)}'`)
        }
        const added = store.addSheet(pid, {
          title: args.title,
          orientation: args.orientation,
          targetPages: args.targetPages && args.targetPages > 0 ? args.targetPages : undefined,
          paper: args.paper,
          actor: args.origin,
        })
        targetSid = added.sheetId
      } else if (args.op === 'sheet-update') {
        const sid = args.sheetId ?? (packet.sheetOrder.length === 1 ? packet.sheetOrder[0] : undefined)
        if (!sid) {
          return fail(Err.INVALID_PARAMS, `multi-sheet packet (${packet.sheetOrder.join(', ')}): pass sheetId on sheet-update`)
        }
        if (!packet.sheets[sid]) return fail(Err.SHEET_NOT_FOUND, `sheet ${sid} not found`)
        if (
          args.title === undefined &&
          args.targetPages === undefined &&
          args.orientation === undefined &&
          args.paper === undefined
        ) {
          return fail(Err.INVALID_PARAMS, 'sheet-update requires at least one of title, targetPages, orientation, or paper')
        }
        store.updateSheet(
          pid,
          sid,
          {
            ...(args.title !== undefined ? { title: args.title } : {}),
            ...(args.targetPages !== undefined ? { targetPages: args.targetPages } : {}),
            ...(args.orientation !== undefined ? { orientation: args.orientation } : {}),
            ...(args.paper !== undefined ? { paper: args.paper } : {}),
          },
          args.origin,
        )
        targetSid = sid
      } else {
        // sheet-remove
        if (!args.sheetId) return fail(Err.INVALID_PARAMS, 'sheet-remove requires sheetId')
        if (!packet.sheets[args.sheetId]) return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`)
        const updated = store.removeSheet(pid, args.sheetId, args.origin)
        targetSid = updated.sheetOrder[0]
      }

      const loaded = store.load(pid)!
      const sh = loaded.sheets[targetSid]
      let sheetCompileError: string | undefined
      const proof =
        deps.render && sh
          ? await (async () => {
              try {
                return toReceipt(
                  await deps.render!(sh, loaded, assetBytesForPacket(deps, loaded)),
                  loaded,
                  sh,
                )
              } catch (err) {
                sheetCompileError = summarizeCompileError(err)
                return null
              }
            })()
          : null
      return {
        ok: true,
        applied: true,
        packetId: pid,
        sheetId: targetSid,
        sheetOrder: loaded.sheetOrder,
        rev: loaded.rev,
        block: null,
        proposal: null,
        proof,
        ...(sheetCompileError ? { compileError: sheetCompileError } : {}),
        staleDependents: staleBlockIds(loaded),
      }
    } catch (e) {
      return mapError(e)
    }
  }

  // Finding 5: `op: 'batch'` — 1..25 block operations in a single atomic commit + single proof pass.
  if (args.op === 'batch') {
    let rawOps: unknown = args.ops
    if (typeof rawOps === 'string') {
      try {
        rawOps = JSON.parse(rawOps)
      } catch {
        return fail(Err.INVALID_PARAMS, `batch ops string is not valid JSON; pass an array of 1..${MAX_BATCH_OPS} block operations`)
      }
    }
    if (!Array.isArray(rawOps) || rawOps.length === 0 || rawOps.length > MAX_BATCH_OPS) {
      return fail(Err.INVALID_PARAMS, `batch requires ops array of 1..${MAX_BATCH_OPS} block operations`)
    }
    const batchOps: BatchBlockOp[] = JSON.parse(JSON.stringify(rawOps)) as BatchBlockOp[]
    if (args.sheetId !== undefined && !packet.sheets[args.sheetId]) {
      return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`)
    }
    try {
      let stagedAnyAsset = false
      for (const item of batchOps) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const bh = await maybeHydratePassageSource(deps, pid, item.block)
          if (!bh.ok) return fail(Err.INVALID_PARAMS, bh.message)
          const existingBlockType = item.blockId ? findBlock(packet, item.blockId)?.block.type : undefined
          const ph = await maybeHydratePassageSource(deps, pid, item.patch, existingBlockType === 'source_text')
          if (!ph.ok) return fail(Err.INVALID_PARAMS, ph.message)
          if (await maybeResolveSlotAsset(deps, pid, item.block?.slot)) stagedAnyAsset = true
          if (await maybeResolveSlotAsset(deps, pid, item.patch?.slot)) stagedAnyAsset = true
        }
      }
      if (stagedAnyAsset) {
        packet = store.load(pid)!
      }
      const working = JSON.parse(JSON.stringify(packet)) as GalleyPacket
      const now = deps.now ? deps.now() : new Date().toISOString()
      let propSeq = store.listProposals(pid).length + 1
      const directSteps: Extract<PlannedBlockStep, { kind: 'direct' }>[] = []
      const stagedProposals: GalleyProposal[] = []
      const touchedSheetSet = new Set<SheetId>()
      let lastSheetId: SheetId = args.sheetId ?? packet.sheetOrder[0]

      for (let i = 0; i < batchOps.length; i++) {
        const rawSub = batchOps[i]
        if (!rawSub || typeof rawSub !== 'object' || Array.isArray(rawSub)) {
          return fail(Err.INVALID_PARAMS, `batch ops[${i}] must be an object`)
        }
        const rawSubRec = rawSub as unknown as Record<string, unknown>
        if (!rawSubRec.op && typeof rawSubRec.type === 'string') {
          return fail(
            Err.INVALID_PARAMS,
            `batch ops[${i}] missing "op": wrap as { op: "insert", sheetId, block: { ... } }`,
          )
        }
        const sub: BatchBlockOp = {
          ...rawSub,
          ...(rawSub.sheetId === undefined && args.sheetId !== undefined ? { sheetId: args.sheetId } : {}),
        }
        const planned = planAndSimulateBlockOp(working, sub, {
          origin: args.origin,
          inReviewMode,
          createdAtRev: packet.rev,
          propSeq,
          now,
        })
        if (planned.kind === 'fail') {
          return {
            ...planned.failure,
            message: `batch ops[${i}] (${String(sub?.op ?? '?')}): ${planned.failure.message}`,
          }
        }
        touchedSheetSet.add(planned.sheetId)
        lastSheetId = planned.sheetId
        if (planned.kind === 'propose') {
          stagedProposals.push(planned.proposal)
          propSeq += 1
        } else {
          directSteps.push(planned)
        }
      }

      if (directSteps.length > 0) {
        const summaryNote =
          directSteps.length <= 2
            ? directSteps.map((s) => s.note).join('; ')
            : `batch (${directSteps.length} ops on ${[...touchedSheetSet].join(',')}) (${args.origin})`
        store.commit(
          pid,
          null,
          (p) => {
            let lastId: BlockId | null = null
            for (const step of directSteps) {
              lastId = step.applyTo(p)
            }
            return lastId
          },
          { actor: args.origin, note: summaryNote },
        )
        for (const prop of stagedProposals) {
          store.addProposal(pid, prop, { bumpRev: false })
        }
      } else if (stagedProposals.length > 0) {
        for (let i = 0; i < stagedProposals.length; i++) {
          store.addProposal(pid, stagedProposals[i], { bumpRev: i === stagedProposals.length - 1 })
        }
      }

      const loaded = store.load(pid)!
      const proofsBySheet: Record<SheetId, SheetProofReceipt | null> = {}
      const batchCompileErrors: string[] = []
      if (deps.render) {
        const assetBytes = assetBytesForPacket(deps, loaded)
        for (const sid of loaded.sheetOrder) {
          if (!touchedSheetSet.has(sid)) continue
          const sh = loaded.sheets[sid]
          if (!sh) continue
          try {
            proofsBySheet[sid] = toReceipt(await deps.render(sh, loaded, assetBytes), loaded, sh)
          } catch (err) {
            proofsBySheet[sid] = null
            const summaryErr = summarizeCompileError(err)
            batchCompileErrors.push(touchedSheetSet.size > 1 ? `${sid}: ${summaryErr}` : summaryErr)
          }
        }
      } else {
        for (const sid of touchedSheetSet) proofsBySheet[sid] = null
      }

      const directOutlines: BlockOutline[] = []
      const seenIds = new Set<BlockId>()
      for (const step of directSteps) {
        if (seenIds.has(step.changedId)) continue
        const found = findBlock(loaded, step.changedId)
        if (found) {
          directOutlines.push(blockOutline(found.block))
          seenIds.add(step.changedId)
        }
      }
      const proposalSummaries: ProposalSummary[] = stagedProposals.map((p) => ({
        id: p.id,
        op: p.op ?? 'patch',
        targetBlockId: p.targetBlockId,
        status: 'pending',
      }))

      return {
        ok: true,
        applied: stagedProposals.length === 0,
        appliedCount: directSteps.length,
        proposedCount: stagedProposals.length,
        packetId: pid,
        sheetId: lastSheetId,
        rev: loaded.rev,
        block: directOutlines.length > 0 ? directOutlines[directOutlines.length - 1] : null,
        blocks: directOutlines,
        proposal: proposalSummaries[0] ?? null,
        proposals: proposalSummaries,
        proof: proofsBySheet[lastSheetId] ?? null,
        proofs: proofsBySheet,
        ...(batchCompileErrors.length > 0 ? { compileError: batchCompileErrors.join(' | ') } : {}),
        staleDependents: staleBlockIds(loaded),
      }
    } catch (e) {
      return mapError(e)
    }
  }

  try {
    const clonedBlock = args.block ? (JSON.parse(JSON.stringify(args.block)) as Record<string, unknown>) : undefined
    const clonedPatch = args.patch ? (JSON.parse(JSON.stringify(args.patch)) as Record<string, unknown>) : undefined
    const bh = await maybeHydratePassageSource(deps, pid, clonedBlock)
    if (!bh.ok) return fail(Err.INVALID_PARAMS, bh.message)
    const existingBlockType = args.blockId ? findBlock(packet, args.blockId)?.block.type : undefined
    const ph = await maybeHydratePassageSource(deps, pid, clonedPatch, existingBlockType === 'source_text')
    if (!ph.ok) return fail(Err.INVALID_PARAMS, ph.message)
    let stagedSingleAsset = false
    if (clonedBlock && (await maybeResolveSlotAsset(deps, pid, clonedBlock.slot))) stagedSingleAsset = true
    if (clonedPatch && (await maybeResolveSlotAsset(deps, pid, clonedPatch.slot))) stagedSingleAsset = true
    if (stagedSingleAsset) {
      packet = store.load(pid)!
    }
    const working = JSON.parse(JSON.stringify(packet)) as GalleyPacket
    const now = deps.now ? deps.now() : new Date().toISOString()
    const propSeq = store.listProposals(pid).length + 1
    const planned = planAndSimulateBlockOp(
      working,
      {
        op: args.op,
        sheetId: args.sheetId,
        beforeId: args.beforeId,
        afterId: args.afterId,
        afterBlockId: args.afterBlockId,
        block: clonedBlock,
        blockId: args.blockId,
        baseHash: args.baseHash,
        patch: clonedPatch,
        toSheetId: args.toSheetId,
        toBeforeId: args.toBeforeId,
        toAfterId: args.toAfterId,
      },
      {
        origin: args.origin,
        inReviewMode,
        createdAtRev: packet.rev,
        propSeq,
        now,
      },
    )
    if (planned.kind === 'fail') {
      return planned.failure
    }

    if (planned.kind === 'propose') {
      const prop = planned.proposal
      store.addProposal(pid, prop)
      const loadedProp = store.load(pid)!
      const propSheetId = prop.sheetId ?? planned.sheetId
      let propCompileError: string | undefined
      const proofProp = deps.render
        ? await (async () => {
            try {
              const propSheet = loadedProp.sheets[propSheetId]
              return toReceipt(
                await deps.render!(propSheet, loadedProp, assetBytesForPacket(deps, loadedProp)),
                loadedProp,
                propSheet,
              )
            } catch (err) {
              propCompileError = summarizeCompileError(err)
              return null
            }
          })()
        : null
      return {
        ok: true,
        applied: false,
        packetId: pid,
        sheetId: propSheetId,
        rev: loadedProp.rev,
        block: null,
        proposal: { id: prop.id, op: prop.op ?? 'patch', targetBlockId: prop.targetBlockId, status: 'pending' },
        proof: proofProp,
        proofs: { [propSheetId]: proofProp },
        ...(propCompileError ? { compileError: propCompileError } : {}),
        staleDependents: staleBlockIds(loadedProp),
      }
    }

    const needsExpect = (args.op === 'patch' || args.op === 'remove' || args.op === 'move') && args.baseHash !== undefined
    store.commit(
      pid,
      needsExpect ? { blockId: args.blockId ?? '', baseHash: args.baseHash! } : null,
      (p) => planned.applyTo(p),
      { actor: args.origin, note: planned.note },
    )

    const loaded = store.load(pid)!
    const touchedSheetId = planned.sheetId
    let singleCompileError: string | undefined
    const proof = deps.render
      ? await (async () => {
          try {
            const touchedSheet = loaded.sheets[touchedSheetId]
            return toReceipt(
              await deps.render!(touchedSheet, loaded, assetBytesForPacket(deps, loaded)),
              loaded,
              touchedSheet,
            )
          } catch (err) {
            singleCompileError = summarizeCompileError(err)
            return null
          }
        })()
      : null

    let block: BlockOutline | null = null
    const found = findBlock(loaded, planned.changedId)
    if (found) block = blockOutline(found.block)

    return {
      ok: true,
      applied: true,
      packetId: pid,
      sheetId: touchedSheetId,
      rev: loaded.rev,
      block,
      proposal: null,
      proof,
      proofs: { [touchedSheetId]: proof },
      ...(singleCompileError ? { compileError: singleCompileError } : {}),
      staleDependents: staleBlockIds(loaded),
    }
  } catch (e) {
    return mapError(e)
  }
}

// ── Tool 5: galley_annotate ─────────────────────────────────────────────────

export interface AnnotateArgs {
  packetId?: string
  blockId: BlockId
  action: 'add' | 'list' | 'edit' | 'remove' | 'resolve' | 'unresolve'
  author?: 'human' | 'agent'
  body?: Inline[] | string
  provenance?: SourceProvenance | null
  annotationId?: string
}

export async function galleyAnnotate(deps: GalleyToolsDeps, args: AnnotateArgs): Promise<Ok<{ annotations: GalleyAnnotation[]; created: GalleyAnnotation | null }> | ToolFailure> {
  const { store } = deps
  const pid = resolvePacketId(deps, args.packetId)
  if (typeof pid !== 'string') return pid
  const packet = store.load(pid)!
  if (!findBlock(packet, args.blockId)) return fail(Err.BLOCK_NOT_FOUND, `block ${args.blockId} not found`)
  const actor = args.author ?? 'human'
  switch (args.action) {
    case 'add': {
      let prov: SourceProvenance | undefined
      if (args.provenance !== undefined && args.provenance !== null) {
        const provRes = validateProvenance(args.provenance)
        if (provRes.error || provRes.provenance === null) {
          return fail(Err.INVALID_PARAMS, 'invalid provenance (sourceId required)')
        }
        prov = provRes.provenance
      }
      const body = toInline(args.body ?? '')
      const annotation: GalleyAnnotation = {
        id: `ann-${store.listAnnotations(pid).length + 1}`,
        blockId: args.blockId,
        author: actor,
        body,
        ...(prov ? { provenance: prov } : {}),
        resolved: false,
        createdAtRev: packet.rev,
      }
      const saved = store.addAnnotation(pid, annotation)
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: saved }
    }
    case 'list':
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null }
    case 'edit': {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, 'edit requires annotationId')
      if (args.body === undefined && args.provenance === undefined) {
        return fail(Err.INVALID_PARAMS, 'edit requires body and/or provenance')
      }
      const patch: { body?: Inline[]; provenance?: SourceProvenance | null } = {}
      if (args.body !== undefined) patch.body = toInline(args.body)
      if (args.provenance !== undefined) patch.provenance = args.provenance
      let updated: GalleyAnnotation | null
      try {
        updated = store.updateAnnotation(pid, args.annotationId, patch, actor)
      } catch (e) {
        if (e instanceof StoreError) return fail(Err.INVALID_PARAMS, e.message)
        throw e
      }
      if (!updated) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`)
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null }
    }
    case 'remove': {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, 'remove requires annotationId')
      const removed = store.removeAnnotation(pid, args.annotationId, actor)
      if (!removed) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`)
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null }
    }
    case 'resolve':
    case 'unresolve': {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, `${args.action} requires annotationId`)
      const updated = store.setAnnotationResolved(pid, args.annotationId, args.action === 'resolve', actor)
      if (!updated) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`)
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null }
    }
    default:
      return fail(Err.INVALID_PARAMS, `unknown action`)
  }
}

// ── Tool 6: galley_export ───────────────────────────────────────────────────

export interface ExportArgs {
  packetId?: string
  sheetId?: SheetId
  sheetIds?: SheetId[]
  format: 'pdf' | 'docx' | 'typ' | 'tex' | 'md'
  /** When supplied, materializes `<outDir>/galley-exports/[<exportSubdir>/]<slug>.<ext>` and populates `files[]`. */
  outDir?: string
  /** Optional sanitized per-chat subfolder under `galley-exports/` (`#W8-EXPORTS-1`). */
  exportSubdir?: string
  /** Attribution of caller (`'agent'` blocks on error-severity preflight; `'human'` may bypass with `force: true`). */
  origin?: 'human' | 'agent'
  /** Human-only override to allow exporting despite `severity: 'error'` preflight diagnostics. */
  force?: boolean
}

export function exportSlug(title: string): string {
  const de = title
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
  const s = de
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
  return s || 'galley'
}

export async function galleyExport(
  deps: GalleyToolsDeps,
  args: ExportArgs,
): Promise<
  | Ok<{
      format: string
      text?: string
      bytes?: Buffer
      files?: ExportFileReceipt[]
      preflightWarnings: GalleyPreflightWarning[]
    }>
  | ToolFailure
> {
  const pid = resolvePacketId(deps, args.packetId)
  if (typeof pid !== 'string') return pid
  const packet = deps.store.load(pid)!
  if (!['typ', 'md', 'tex', 'pdf', 'docx'].includes(args.format)) {
    return fail(Err.INVALID_PARAMS, `unknown export format '${args.format}'`)
  }

  const targetIds: SheetId[] =
    args.sheetIds && args.sheetIds.length > 0
      ? args.sheetIds
      : args.sheetId
        ? [args.sheetId]
        : args.outDir
          ? packet.sheetOrder
          : [packet.sheetOrder[0]]

  for (const sid of targetIds) {
    if (!packet.sheets[sid]) return fail(Err.SHEET_NOT_FOUND, `sheet ${sid} not found`)
  }

  try {
    let firstText: string | undefined
    let firstBytes: Buffer | undefined
    const slug = exportSlug(packet.title)
    const needAssets = args.format === 'pdf' || args.format === 'docx' || Boolean(deps.render)
    const packetAssetBytes = needAssets ? assetBytesForPacket(deps, packet) : {}

    const renderedBySheet = new Map<SheetId, SheetRender>()
    const proofMap: Record<SheetId, SheetProofReceipt | null> = {}

    if (deps.render) {
      for (const sid of packet.sheetOrder) {
        const sh = packet.sheets[sid]
        if (!sh) continue
        if (args.format === 'pdf' && targetIds.includes(sid)) {
          const sr = await deps.render(sh, packet, packetAssetBytes)
          renderedBySheet.set(sid, sr)
          proofMap[sid] = toReceipt(sr, packet, sh)
        } else {
          try {
            const sr = await deps.render(sh, packet, packetAssetBytes)
            renderedBySheet.set(sid, sr)
            proofMap[sid] = toReceipt(sr, packet, sh)
          } catch (err) {
            proofMap[sid] = {
              sheetId: sid,
              pages: 0,
              perPage: [],
              lastPageLineCount: 0,
              overflowLinesOnLastPage: 0,
              targetPages: sh.geometry.targetPages ?? null,
              targetPagesMet: sh.geometry.targetPages !== undefined ? false : null,
              compiledAtRev: packet.rev,
              compileError: summarizeCompileError(err),
            }
          }
        }
      }
    }

    const preflightCwd = args.outDir ?? deps.cwd ?? process.cwd()
    const preflightWarnings = (deps.registry ?? defaultGalleyRegistry).runPreflight(
      packet,
      deps.render ? proofMap : undefined,
      preflightCwd,
    )
    const blockingErrors = preflightWarnings.filter((w) => w.severity === 'error')
    if (blockingErrors.length > 0) {
      const humanForceAllowed = args.origin === 'human' && args.force === true
      const headlessForceAllowed = args.origin === undefined && args.force === true
      if (!humanForceAllowed && !headlessForceAllowed) {
        const blocked = fail(
          Err.EXPORT_BLOCKED_BY_PREFLIGHT,
          `export blocked by ${blockingErrors.length} preflight error(s): ${blockingErrors.map((e) => `${e.code}: ${e.message}`).join(' | ')}`,
        )
        blocked.preflightWarnings = preflightWarnings
        return blocked
      }
    }

    const prepared: Array<{ sid: SheetId; text?: string; bytes: Buffer; pages: number | null }> = []
    for (let i = 0; i < targetIds.length; i++) {
      const sid = targetIds[i]
      const sheet = packet.sheets[sid]
      let text: string | undefined
      let bytes: Buffer
      let pages: number | null = null

      switch (args.format) {
        case 'typ':
          text = compileSheet(sheet, packet.assets, packet.locale, { colophon: packet.colophon }).typ
          bytes = Buffer.from(text, 'utf8')
          break
        case 'md':
          text = toMarkdown(sheet, packet.locale)
          bytes = Buffer.from(text, 'utf8')
          break
        case 'tex':
          text = toTex(sheet)
          bytes = Buffer.from(text, 'utf8')
          break
        case 'docx':
          bytes = exportSheetDocx(sheet, packet, packetAssetBytes)
          break
        case 'pdf': {
          if (!deps.render) return fail(Err.TYPST_COMPILE_ERROR, 'no render arm available for pdf')
          const sr = renderedBySheet.get(sid) ?? (await deps.render(sheet, packet, packetAssetBytes))
          if (!sr.pdf || sr.pdf.length === 0) return fail(Err.EXPORT_FAILED, 'render arm produced no pdf bytes')
          bytes = sr.pdf
          pages = sr.pages
          break
        }
        default:
          return fail(Err.INVALID_PARAMS, 'unknown format')
      }

      if (i === 0) {
        firstText = text
        firstBytes = args.format === 'pdf' || args.format === 'docx' ? bytes : undefined
      }
      prepared.push({ sid, text, bytes, pages })
    }

    const files: ExportFileReceipt[] = []
    if (args.outDir) {
      const rawSubdir = typeof args.exportSubdir === 'string' ? args.exportSubdir.trim() : ''
      if (
        rawSubdir &&
        (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(rawSubdir) || rawSubdir.includes('..'))
      ) {
        return fail(Err.INVALID_PARAMS, `invalid exportSubdir '${rawSubdir}'`)
      }
      const relBaseDir = rawSubdir ? `galley-exports/${rawSubdir}` : 'galley-exports'
      mkdirSync(join(args.outDir, relBaseDir), { recursive: true })
      const omitSheetSuffix = packet.sheetOrder.length === 1
      for (const item of prepared) {
        const filename = omitSheetSuffix ? `${slug}.${args.format}` : `${slug}-${item.sid}.${args.format}`
        const relPath = `${relBaseDir}/${filename}`
        writeFileSync(join(args.outDir, relPath), item.bytes)
        files.push({
          sheetId: item.sid,
          path: relPath,
          format: args.format,
          pages: item.pages,
          sizeBytes: item.bytes.length,
          sha256: createHash('sha256').update(item.bytes).digest('hex'),
        })
      }
    }

    return {
      ok: true,
      format: args.format,
      ...(firstText !== undefined ? { text: firstText } : {}),
      ...(firstBytes !== undefined ? { bytes: firstBytes } : {}),
      ...(args.outDir ? { files } : {}),
      preflightWarnings,
    }
  } catch (e) {
    return mapError(e)
  }
}

// ── Exporters (spec 03 §8; M1: typ + md + tex are pure, pdf via arm) ────────

function inlineToMarkdown(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      switch (i.t) {
        case 'text': return i.v
        case 'strong': return `**${inlineToMarkdown(i.c)}**`
        case 'emph': return `*${inlineToMarkdown(i.c)}*`
        case 'code': return `\`${i.v}\``
        case 'cloze': return `_${(i.hint ?? '').padStart(Math.max(1, (i.hint ?? '').length + 1), '_')}_`
        case 'math': return `$${i.v}$`
        case 'newline': return '\n'
        default: return ''
      }
    })
    .join('')
}

function mdCell(inlines: Inline[]): string {
  return inlineToMarkdown(inlines)
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>')
    .trim()
}

function toMarkdown(sheet: GalleySheet, locale?: GalleyLocale): string {
  const pStr = getGalleyStrings(locale).print
  const isDe = locale === 'de'
  const L: string[] = [`# ${sheet.title}`, '']
  let taskNum = 0
  for (const b of sheet.blocks) {
    if (b.type === 'header') {
      const f = b.fields ?? { titel: '' }
      const meta: string[] = []
      if (f.subtitle) meta.push(f.subtitle)
      if (f.fach) meta.push(isDe ? `Fach: ${f.fach}` : f.fach)
      if (f.klasse) meta.push(f.klasse.includes(':') ? f.klasse : `${pStr.groupPrefix}${f.klasse}`)
      if (f.meta) meta.push(f.meta)
      if (f.datum) meta.push(isDe ? `Datum: ${f.datum}` : f.datum)
      if (f.name !== undefined) {
        meta.push(f.name ? `${pStr.namePrefix}${f.name}` : `${pStr.namePrefix}________________________`)
      }
      L.push(`**${f.titel ?? ''}**${meta.length > 0 ? ` · ${meta.join(' · ')}` : ''}`)
    } else if (b.type === 'heading') {
      L.push(`${'#'.repeat(b.level)} ${inlineToMarkdown(b.body)}`)
    } else if (b.type === 'source_text') {
      if (b.title) L.push(`### ${b.title}`)
      L.push(inlineToMarkdown(b.body))
      if (b.provenance) {
        const cite = formatProvenanceCitation(b.provenance, locale)
        if (cite) L.push(`*${cite}*`)
      }
    } else if (b.type === 'task') {
      taskNum += 1
      const bodyMd = inlineToMarkdown(b.body)
      const hasPrefix = /^\*{0,2}\s*(?:Task|Problem|Question|Exercise|Aufgabe)\s+\d+\b/i.test(bodyMd)
      if (hasPrefix) {
        L.push(bodyMd)
      } else {
        const stripped = bodyMd.replace(/^\s*:\s*/, '')
        L.push(`**${pStr.taskPrefix} ${taskNum}:** ${stripped}`)
      }
    } else if (b.type === 'table') {
      const colCount = Math.max(
        b.headers.length,
        ...b.rows.map((r) => r.length),
        1,
      )
      const headerCells = Array.from({ length: colCount }, (_, i) => {
        const text = b.headers[i] ? mdCell(b.headers[i]) : ''
        return text ? `**${text}**` : ''
      })
      L.push(`| ${headerCells.join(' | ')} |`)
      L.push(`| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`)
      for (const row of b.rows) {
        const rowCells = Array.from({ length: colCount }, (_, i) => (row[i] ? mdCell(row[i]) : ''))
        L.push(`| ${rowCells.join(' | ')} |`)
      }
    } else if (b.type === 'callout') {
      const titlePrefix = b.title ? `**${b.title}** — ` : ''
      L.push(`> [${b.tone}] ${titlePrefix}${inlineToMarkdown(b.body).replace(/\n/g, '\n> ')}`)
    } else {
      const body = (b as { body?: Inline[] }).body
      L.push(body ? inlineToMarkdown(body) : '')
    }
    L.push('')
  }
  return L.join('\n')
}

function toTex(sheet: GalleySheet): string {
  const esc = (s: string) => s.replace(/([&%$#_{}])/g, '\\$1')
  const inlineTex = (inlines: Inline[]): string =>
    inlines
      .map((i) => {
        switch (i.t) {
          case 'text': return esc(i.v)
          case 'strong': return `\\textbf{${inlineTex(i.c)}}`
          case 'emph': return `\\emph{${inlineTex(i.c)}}`
          case 'code': return `\\texttt{${esc(i.v)}}`
          case 'math': return `$${i.v}$`
          case 'newline': return '\\\\'
          default: return ''
        }
      })
      .join('')
  const L: string[] = [
    '\\documentclass[a4paper]{article}',
    `\\title{${esc(sheet.title)}}`,
    '\\begin{document}',
    '\\maketitle',
  ]
  for (const b of sheet.blocks) {
    if (b.type === 'heading') L.push(`\\section{${inlineTex(b.body)}}`)
    else if (b.type === 'table') {
      const cell = (c: Inline[]) => inlineTex(c)
      L.push(`\\begin{tabular}{${'l'.repeat(Math.max(1, b.headers.length))}}`)
      L.push(b.headers.map((c) => `\\textbf{${cell(c)}}`).join(' & ') + ' \\\\\\')
      for (const row of b.rows) L.push(row.map((c) => cell(c)).join(' & ') + ' \\\\')
      L.push('\\end{tabular}')
    } else {
      const body = (b as { body?: Inline[] }).body
      if (body) L.push(inlineTex(body))
    }
  }
  L.push('\\end{document}')
  return L.join('\n')
}

// ── helpers ─────────────────────────────────────────────────────────────────

const B32 = 'abcdefghijklmnopqrstuvwxyz234567'
function base32(buf: Buffer, len: number): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out.slice(0, len)
}
