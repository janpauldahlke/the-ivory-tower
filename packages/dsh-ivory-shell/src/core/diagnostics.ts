/**
 * Pre-Pauline diagnostic / error-report helper (`#E15`).
 * Writes a timestamped issue bundle under `<coursesRoot>/_diagnostics/` with secret scrubbing.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { zstdDecompressSync } from 'node:zlib'
import { PLUGIN, VERSION } from '../shared/types.ts'
import { slugifyCourseTitle } from './courses.ts'

export const DIAGNOSTICS_DIRNAME = '_diagnostics' as const
export const MAX_PNG_BYTES = 8 * 1024 * 1024
export const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
export const MAX_TRAJECTORY_EVENTS = 80

export type DiagnosticErrorCode =
  | 'INVALID_TITLE'
  | 'INVALID_SUMMARY'
  | 'INVALID_PNG'
  | 'PNG_TOO_LARGE'
  | 'DIAGNOSTIC_IO_ERROR'

export class DiagnosticError extends Error {
  readonly code: DiagnosticErrorCode

  constructor(code: DiagnosticErrorCode, message: string) {
    super(message)
    this.name = 'DiagnosticError'
    this.code = code
  }
}

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{8,}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+=/]{8,}/gi,
  /\b(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
  /(?:^|[\s"'])(?:\.env|\.credentials\.ya?ml)(?:$|[\s"'])/gim,
  /(?:OPENAI|ANTHROPIC|DEEPSEEK|HF|HUGGINGFACE|AWS|GOOGLE|PAULINE|SERPER)[_A-Z0-9]*(?:KEY|TOKEN|SECRET)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
]

/** JSON-quoted secret values: `"serperApiKey": "secret123"` → `"serperApiKey": "[REDACTED]"`. */
const JSON_SECRET_VALUE_RE =
  /"(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|password|serperApiKey)"\s*:\s*"[^"]+"/gi

/** Basename-sanitize `[File "…": … saved at "/abs/path"]` markers for issue bundles. */
function sanitizeFileHandleMarkers(text: string): string {
  return text.replace(
    /\[File "([^"]+)"(\s*\([^)]*\):\s*verbatim read-only copy saved at ")([^"]+)("\.\])/g,
    (_m, name: string, mid: string, absPath: string, end: string) =>
      `[File "${name}"${mid}${path.basename(absPath)}${end}`,
  )
}

/**
 * Scrubs API keys, Bearer tokens, `.env` / `.credentials.yaml` references from free text.
 * JSON-quoted secret values keep the key and replace only the value with `"[REDACTED]"`.
 */
export function redactSecrets(input: string): string {
  if (typeof input !== 'string' || input.length === 0) return input
  let out = input
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, '[REDACTED]')
  }
  out = out.replace(JSON_SECRET_VALUE_RE, (match) => {
    const colon = match.indexOf(':')
    if (colon < 0) return '"[REDACTED]"'
    return `${match.slice(0, colon + 1)} "[REDACTED]"`
  })
  return out
}

export function isValidPngBase64(pngBase64: string): { ok: true; bytes: Buffer } | { ok: false; code: DiagnosticErrorCode; message: string } {
  if (typeof pngBase64 !== 'string' || pngBase64.trim().length === 0) {
    return { ok: false, code: 'INVALID_PNG', message: 'pngBase64 must be a non-empty base64 string' }
  }
  let bytes: Buffer
  try {
    const cleaned = pngBase64.replace(/^data:image\/png;base64,/i, '').replace(/\s+/g, '')
    bytes = Buffer.from(cleaned, 'base64')
  } catch {
    return { ok: false, code: 'INVALID_PNG', message: 'pngBase64 is not valid base64' }
  }
  if (bytes.length === 0) {
    return { ok: false, code: 'INVALID_PNG', message: 'Decoded PNG is empty' }
  }
  if (bytes.length > MAX_PNG_BYTES) {
    return {
      ok: false,
      code: 'PNG_TOO_LARGE',
      message: `PNG exceeds ${MAX_PNG_BYTES} bytes`,
    }
  }
  if (bytes.length < PNG_MAGIC.length || !bytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
    return { ok: false, code: 'INVALID_PNG', message: 'Decoded bytes are not a PNG (magic-byte mismatch)' }
  }
  return { ok: true, bytes }
}

function safeSlugFromTitle(title: string): string {
  try {
    return slugifyCourseTitle(title).slice(0, 32)
  } catch {
    return 'issue'
  }
}

function filesystemSafeIso(date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-')
}

export interface TrajectoryTailEvent {
  readonly type: string
  readonly tool?: string
  readonly durationMs?: number
  readonly isError?: boolean
  readonly message?: string
  readonly compaction?: boolean
}

function encodeCoursePathHint(coursePath?: string): string | null {
  if (!coursePath || !coursePath.trim()) return null
  const slug = coursePath.replace(/[/\\]+/g, '-').replace(/^-+|-+$/g, '')
  return slug ? `--${slug}--` : null
}

function pickNewestSessionFile(sessionsDir: string, preferredCoursePath?: string): string | null {
  if (!fs.existsSync(sessionsDir)) return null
  const preferredDirName = encodeCoursePathHint(preferredCoursePath)
  let bestPreferred: { path: string; mtimeMs: number } | null = null
  let bestAny: { path: string; mtimeMs: number } | null = null

  const visit = (dir: string, depth: number, inPreferred: boolean): void => {
    if (depth > 3) return
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        const nextPreferred = inPreferred || (preferredDirName !== null && entry.name === preferredDirName)
        visit(full, depth + 1, nextPreferred)
        continue
      }
      if (!entry.isFile()) continue
      if (!entry.name.endsWith('.jsonl') && !entry.name.endsWith('.jsonl.zstd')) continue
      try {
        const st = fs.statSync(full)
        if (!bestAny || st.mtimeMs > bestAny.mtimeMs) {
          bestAny = { path: full, mtimeMs: st.mtimeMs }
        }
        if (inPreferred && (!bestPreferred || st.mtimeMs > bestPreferred.mtimeMs)) {
          bestPreferred = { path: full, mtimeMs: st.mtimeMs }
        }
      } catch {
        /* skip unreadable */
      }
    }
  }

  visit(sessionsDir, 0, false)
  const chosen = (bestPreferred ?? bestAny) as { path: string; mtimeMs: number } | null
  return chosen?.path ?? null
}

function readTrajectoryRaw(filePath: string): string | null {
  try {
    const buf = fs.readFileSync(filePath)
    if (filePath.endsWith('.zstd')) {
      return zstdDecompressSync(buf).toString('utf8')
    }
    return buf.toString('utf8')
  } catch {
    return null
  }
}

/**
 * Extracts a sanitized tail of tool-call / compaction events from a session trajectory.
 */
export function sanitizeTrajectoryTail(
  rawJsonl: string,
  limit = MAX_TRAJECTORY_EVENTS,
): TrajectoryTailEvent[] {
  const lines = rawJsonl.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const events: TrajectoryTailEvent[] = []

  for (const line of lines) {
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      continue
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue
    const obj = parsed as Record<string, unknown>
    const type = typeof obj.type === 'string' ? obj.type : typeof obj.event === 'string' ? obj.event : ''
    const data =
      obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
        ? (obj.data as Record<string, unknown>)
        : obj

    const isCompaction =
      type.startsWith('compaction/') ||
      (typeof type === 'string' && type.includes('compaction')) ||
      data.kind === 'compaction'

    const isToolish =
      type === 'tools/result' ||
      type === 'tool/result' ||
      type === 'tools/execute' ||
      type === 'tool_call' ||
      type === 'tool_result' ||
      typeof data.name === 'string' ||
      typeof data.tool === 'string' ||
      typeof data.toolName === 'string'

    const isAttachmentIntake =
      type === 'ivory:attachment-admitted' ||
      type === 'attachment-admitted' ||
      type.includes('attachment') ||
      (data.actor === 'human' &&
        (typeof data.attachmentId === 'string' || typeof data.sourceId === 'string'))

    let fileHandleMessage: string | undefined
    if (typeof data.message === 'string' && /\[File "/.test(data.message)) {
      fileHandleMessage = data.message
    } else if (typeof data.text === 'string' && /\[File "/.test(data.text)) {
      fileHandleMessage = data.text
    } else if (typeof obj.message === 'string' && /\[File "/.test(obj.message)) {
      fileHandleMessage = obj.message
    }

    if (!isCompaction && !isToolish && !isAttachmentIntake && !fileHandleMessage) continue

    const toolName =
      (typeof data.name === 'string' && data.name) ||
      (typeof data.tool === 'string' && data.tool) ||
      (typeof data.toolName === 'string' && data.toolName) ||
      (isAttachmentIntake ? 'admit_attachment' : undefined) ||
      undefined

    const durationRaw = data.durationMs ?? data.duration_ms ?? data.elapsedMs ?? data.elapsed_ms
    const durationMs =
      typeof durationRaw === 'number' && Number.isFinite(durationRaw) ? Math.round(durationRaw) : undefined

    const isError =
      data.isError === true ||
      data.error === true ||
      typeof data.error === 'string' ||
      data.ok === false ||
      typeof data.errorCode === 'string'
    let message: string | undefined
    if (isAttachmentIntake) {
      const filename = typeof data.filename === 'string' ? data.filename : 'attachment'
      const code = typeof data.errorCode === 'string' ? data.errorCode : undefined
      const sourceId = typeof data.sourceId === 'string' ? data.sourceId : undefined
      const detail =
        (typeof data.errorMessage === 'string' && data.errorMessage) ||
        (typeof data.message === 'string' && data.message) ||
        ''
      message = code
        ? `attachment "${filename}" rejected (${code}${detail ? `: ${detail}` : ''})`
        : sourceId
          ? `attachment "${filename}" → ${sourceId}`
          : detail || `attachment "${filename}"`
    } else if (typeof data.message === 'string') message = data.message
    else if (typeof data.error === 'string') message = data.error
    else if (data.error && typeof data.error === 'object') {
      const errObj = data.error as Record<string, unknown>
      if (typeof errObj.message === 'string') message = errObj.message
    } else if (fileHandleMessage) {
      message = fileHandleMessage
    }

    const scrubbedMessage = message
      ? redactSecrets(sanitizeFileHandleMarkers(message)).slice(0, 400)
      : undefined

    events.push({
      type:
        type ||
        (isAttachmentIntake
          ? 'ivory:attachment-admitted'
          : isCompaction
            ? 'compaction/*'
            : 'tool'),
      ...(toolName ? { tool: redactSecrets(toolName) } : {}),
      ...(durationMs !== undefined ? { durationMs } : {}),
      ...(isError ? { isError: true } : {}),
      ...(scrubbedMessage ? { message: scrubbedMessage } : {}),
      ...(isCompaction ? { compaction: true } : {}),
    })
  }

  return events.slice(-Math.max(1, limit))
}

export function collectTrajectoryTail(
  dshHome?: string,
  preferredCoursePath?: string,
): {
  readonly source: string | null
  readonly events: readonly TrajectoryTailEvent[]
} {
  const home =
    (typeof dshHome === 'string' && dshHome.trim() ? dshHome.trim() : process.env.DSH_HOME?.trim()) ||
    ''
  if (!home) {
    return { source: null, events: [] }
  }
  const sessionsDir = path.join(home, 'sessions')
  const newest = pickNewestSessionFile(sessionsDir, preferredCoursePath)
  if (!newest) return { source: null, events: [] }
  const raw = readTrajectoryRaw(newest)
  if (!raw) return { source: newest, events: [] }
  return { source: path.basename(path.dirname(newest)) + '/' + path.basename(newest), events: sanitizeTrajectoryTail(raw) }
}

export interface WriteIssueReportInput {
  readonly title: string
  readonly summary: string
  readonly stepsToReproduce?: string
  readonly pngBase64?: string
  readonly activeCourse?: { readonly slug?: string; readonly title?: string; readonly path?: string } | null
  readonly organStatus?: Readonly<Record<string, unknown>>
  readonly dshHome?: string
  readonly now?: Date
  /** Opt-in OS file-manager reveal (`false` by default so ticket creation never distracts the user). */
  readonly reveal?: boolean
  readonly openDirFn?: (targetDir: string) => void | Promise<void>
}

export interface WriteIssueReportResult {
  readonly ok: true
  readonly bundleDir: string
  readonly ticketPath: string
  readonly trajectoryPath: string
  readonly windowPngPath: string | null
  readonly revealed: boolean
  readonly screenshotSaved: boolean
  readonly screenshotWarning?: string
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  const dir = path.dirname(filePath)
  const tmpPath = path.join(
    dir,
    `${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`,
  )
  fs.writeFileSync(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  fs.renameSync(tmpPath, filePath)
}

/**
 * Writes `ticket.md` + `trajectory-tail.json` (+ optional `window.png`) under
 * `<coursesRoot>/_diagnostics/issue-<ISO>-<slug>/` and optionally reveals the folder.
 */
export async function writeIssueReport(
  coursesRoot: string,
  input: WriteIssueReportInput,
): Promise<WriteIssueReportResult> {
  if (!input || typeof input.title !== 'string' || input.title.trim().length === 0) {
    throw new DiagnosticError('INVALID_TITLE', 'Field "title" (non-empty string) is required')
  }
  if (!input || typeof input.summary !== 'string' || input.summary.trim().length === 0) {
    throw new DiagnosticError('INVALID_SUMMARY', 'Field "summary" (non-empty string) is required')
  }

  const now = input.now ?? new Date()
  const title = input.title.trim()
  const summary = input.summary.trim()
  const steps =
    typeof input.stepsToReproduce === 'string' && input.stepsToReproduce.trim()
      ? input.stepsToReproduce.trim()
      : ''

  const root = path.resolve(coursesRoot)
  const diagnosticsRoot = path.join(root, DIAGNOSTICS_DIRNAME)
  const folderName = `issue-${filesystemSafeIso(now)}-${safeSlugFromTitle(title)}`
  const bundleDir = path.join(diagnosticsRoot, folderName)

  try {
    fs.mkdirSync(bundleDir, { recursive: true })
  } catch (err) {
    throw new DiagnosticError(
      'DIAGNOSTIC_IO_ERROR',
      err instanceof Error ? err.message : 'Failed to create diagnostics bundle directory',
    )
  }

  // Validate screenshot AFTER creating the bundle so a bad PNG never discards the report.
  let pngBytes: Buffer | null = null
  let screenshotSaved = true
  let screenshotWarning: string | undefined
  let screenshotNote = ''
  if (input.pngBase64 !== undefined) {
    const checked = isValidPngBase64(input.pngBase64)
    if (checked.ok) {
      pngBytes = checked.bytes
    } else {
      screenshotSaved = false
      screenshotWarning = checked.message
      screenshotNote = `\n**Screenshot note:** Skipped (${checked.code}: ${checked.message})\n`
    }
  }

  const organStatus = input.organStatus ?? {}
  const activeCourse = input.activeCourse ?? null
  const ticketBody = [
    `# ${redactSecrets(title)}`,
    '',
    `**Timestamp:** ${now.toISOString()}`,
    `**Plugin:** ${PLUGIN}@${VERSION}`,
    `**OS:** ${os.platform()} ${os.release()} (${os.arch()})`,
    `**Node:** ${process.version}`,
    `**Active course:** ${activeCourse?.title ?? '—'} (${activeCourse?.slug ?? '—'})`,
    `**Course path:** ${activeCourse?.path ?? '—'}`,
    '',
    '## Summary',
    '',
    redactSecrets(summary),
    '',
    '## Steps to reproduce',
    '',
    steps ? redactSecrets(steps) : '_None provided._',
    '',
    '## Organ status',
    '',
    '```json',
    redactSecrets(JSON.stringify(organStatus, null, 2)),
    '```',
    '',
  ].join('\n') + screenshotNote

  const ticketPath = path.join(bundleDir, 'ticket.md')
  fs.writeFileSync(ticketPath, ticketBody, 'utf8')

  const traj = collectTrajectoryTail(input.dshHome, activeCourse?.path)
  const trajectoryPath = path.join(bundleDir, 'trajectory-tail.json')
  writeJsonAtomic(trajectoryPath, {
    source: traj.source,
    capturedAt: now.toISOString(),
    events: traj.events,
  })

  let windowPngPath: string | null = null
  if (pngBytes) {
    windowPngPath = path.join(bundleDir, 'window.png')
    fs.writeFileSync(windowPngPath, pngBytes)
  }

  let revealed = false
  if (input.reveal === true && typeof input.openDirFn === 'function') {
    try {
      await input.openDirFn(bundleDir)
      revealed = true
    } catch {
      revealed = false
    }
  }

  return {
    ok: true,
    bundleDir,
    ticketPath,
    trajectoryPath,
    windowPngPath,
    revealed,
    screenshotSaved,
    ...(screenshotWarning ? { screenshotWarning } : {}),
  }
}
