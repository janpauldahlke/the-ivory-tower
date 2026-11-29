/**
 * Regisseur Guard Policies, `.dsh/*` Internal Store Shield, and Compass / Repair Formatters.
 */
import path from 'node:path'
import type {
  GalleyInlineLike,
  RegisseurGuardErrorCode,
  RegisseurLock,
  RegisseurMode,
  SessionRegisseurRecord,
  StudioBrief,
  StudioToolCategory,
} from '../shared/types.ts'

export const MAX_COMPASS_CHARS = 560

/** `#E3b` — injected into every Studio Compass / Compass Update. */
export const STEP_LANGUAGE_LOCK_LINE =
  "LANGUAGE LOCK: ALL visible intermediate step updates (not <think>) MUST stay 100% in the user's prompt language — 0 English status drift, 0 CJK characters, consistent du/Sie (or you) register even after English tool outputs." as const

export const REGISSEUR_PROTECTED_DSH_PATH = 'REGISSEUR_PROTECTED_DSH_PATH' as const
export const REGISSEUR_PLAN_MODE_DENIED = 'REGISSEUR_PLAN_MODE_DENIED' as const
export const REGISSEUR_REVIEW_MODE_DENIED = 'REGISSEUR_REVIEW_MODE_DENIED' as const

export const FSHIELD_DENIAL_MESSAGE =
  `[${REGISSEUR_PROTECTED_DSH_PATH}] Direct file writes under .dsh/{galley,plates,regisseur,morgue} are forbidden; use dedicated studio tools (galley_edit_block, studio_call_tool, studio_brief) instead.`

export const PLAN_DENIAL_MESSAGE =
  `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.`

export const REVIEW_DENIAL_MESSAGE =
  `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.`

export interface ModeGuardOptions {
  readonly lockedBy?: RegisseurLock
  readonly briefRev?: number
}

export interface StructuredGuardDenial {
  readonly reason: string
  readonly info: {
    readonly name: 'RegisseurGuardError'
    readonly code: RegisseurGuardErrorCode
  }
}

export function buildStructuredGuardDenial(
  code: RegisseurGuardErrorCode,
  reason: string,
): StructuredGuardDenial {
  return {
    reason,
    info: {
      name: 'RegisseurGuardError',
      code,
    },
  }
}

function formatModeLockTail(lockedBy?: RegisseurLock): string {
  if (lockedBy === 'human') {
    return 'Mode is pinned by the user (🔒 human) — do NOT call set_mode; ask the user to switch the Mode Pill when ready.'
  }
  return 'Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.'
}

const FS_WRITE_TOOLS = new Set(['write', 'edit', 'apply_patch'])
const PROTECTED_DSH_SEGMENTS = [
  '/.dsh/galley',
  '/.dsh/plates',
  '/.dsh/regisseur',
  '/.dsh/morgue',
] as const

const PLAN_DENIED_DIRECT_TOOLS = new Set([
  'galley_open',
  'galley_edit_block',
  'galley_annotate',
  'galley_export',
  'write',
  'edit',
  'apply_patch',
])

const REVIEW_DENIED_DIRECT_TOOLS = new Set([
  'galley_open',
  'galley_edit_block',
  'write',
  'edit',
  'apply_patch',
])

const REVIEW_DENIED_TAIL_CATEGORIES = new Set<StudioToolCategory>([
  'plates',
  'archive-intake',
  'archive-admin',
  'planning',
])

function normalizePosixBase(base: string): string {
  const slash = base.trim().replace(/\\/g, '/')
  if (!slash) return '/workspace'
  return slash.startsWith('/') ? path.posix.normalize(slash) : path.posix.normalize(`/${slash}`)
}

/**
 * Case-folded NFC shield for APFS / case-insensitive volumes:
 * `.DSH/morgue/...` and `.dsh/Morgue/...` must hit the same protected segments.
 */
function isProtectedResolvedPath(candidatePath: string, sessionCwd?: string): boolean {
  const slashNormalized = candidatePath.trim().replace(/\\/g, '/')
  if (!slashNormalized) return false

  const baseCwd = normalizePosixBase(
    sessionCwd && sessionCwd.trim() ? sessionCwd.trim() : '/workspace',
  )
  const resolved = slashNormalized.startsWith('/')
    ? path.posix.normalize(slashNormalized)
    : path.posix.resolve(baseCwd, slashNormalized)

  const folded = resolved.normalize('NFC').toLowerCase()

  for (const seg of PROTECTED_DSH_SEGMENTS) {
    if (folded === seg || folded.endsWith(seg) || folded.includes(`${seg}/`)) {
      return true
    }
  }
  return false
}

function resolveWorkdirBase(workdirArg: string, sessionCwd?: string): string {
  const slash = workdirArg.trim().replace(/\\/g, '/')
  if (!slash) return normalizePosixBase(sessionCwd ?? '/workspace')
  if (slash.startsWith('/')) return path.posix.normalize(slash)
  return path.posix.resolve(normalizePosixBase(sessionCwd ?? '/workspace'), slash)
}

function extractPatchPaths(patchText: string): string[] {
  const paths: string[] = []
  const lines = patchText.split(/\r?\n/g)
  for (const line of lines) {
    const applyHeader = /^\*\*\*\s+(?:Update|Add|Delete|Move to)\s+File:\s*(.+)$/.exec(line)
    if (applyHeader?.[1]) {
      paths.push(applyHeader[1].trim())
      continue
    }
    const moveHeader = /^\*\*\*\s+Move to:\s*(.+)$/.exec(line)
    if (moveHeader?.[1]) {
      paths.push(moveHeader[1].trim())
      continue
    }
    const diffPlus = /^(?:\+\+\+|---)\s+[ab]\/(.+)$/.exec(line)
    if (diffPlus?.[1] && diffPlus[1].trim() !== '/dev/null') {
      paths.push(diffPlus[1].trim())
    }
  }
  return paths
}

/**
 * Unconditionally blocks `write`, `edit`, and `apply_patch` targeting
 * `.dsh/{galley,plates,regisseur,morgue}` across all modes (resolving `..`
 * traversal against `sessionCwd` and optional `working_directory`/`workdir`/`cwd`).
 */
export function checkFilesystemGuard(
  toolName: string,
  rawArgs: unknown,
  sessionCwd?: string,
): string | undefined {
  if (!FS_WRITE_TOOLS.has(toolName)) return undefined
  if (typeof rawArgs !== 'object' || rawArgs === null || Array.isArray(rawArgs)) {
    return undefined
  }

  const args = rawArgs as Record<string, unknown>
  const workdirRaw =
    (typeof args.working_directory === 'string' && args.working_directory.trim()) ||
    (typeof args.workdir === 'string' && args.workdir.trim()) ||
    (typeof args.cwd === 'string' && args.cwd.trim()) ||
    ''
  const workdirBase = workdirRaw ? resolveWorkdirBase(workdirRaw, sessionCwd) : undefined

  const isProtectedAgainstBases = (candidate: string): boolean => {
    if (isProtectedResolvedPath(candidate, sessionCwd)) return true
    if (workdirBase && isProtectedResolvedPath(candidate, workdirBase)) return true
    return false
  }

  const directCandidates = [args.file_path, args.path, args.filePath]
  for (const c of directCandidates) {
    if (typeof c === 'string' && isProtectedAgainstBases(c)) {
      return FSHIELD_DENIAL_MESSAGE
    }
  }

  if (toolName === 'apply_patch') {
    const patchBody =
      typeof args.patch === 'string'
        ? args.patch
        : typeof args.input === 'string'
          ? args.input
          : undefined
    if (patchBody) {
      for (const p of extractPatchPaths(patchBody)) {
        if (isProtectedAgainstBases(p)) {
          return FSHIELD_DENIAL_MESSAGE
        }
      }
    }
  }

  return undefined
}

/**
 * Enforces the 3-Posture permission matrix on direct `ctx.tools` calls.
 */
export function checkModeGuard(
  mode: RegisseurMode,
  toolName: string,
  opts?: ModeGuardOptions,
): string | undefined {
  if (mode === 'build') return undefined
  if (mode === 'plan') {
    if (!PLAN_DENIED_DIRECT_TOOLS.has(toolName)) return undefined
    return `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). ${formatModeLockTail(opts?.lockedBy)}`
  }
  if (mode === 'review') {
    if (!REVIEW_DENIED_DIRECT_TOOLS.has(toolName)) return undefined
    return `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. ${formatModeLockTail(opts?.lockedBy)}`
  }
  return undefined
}

/**
 * Enforces the 3-Posture permission matrix on BM25 `StudioToolCategory` inside `studio_call_tool`.
 */
export function checkTailCategoryGuard(
  mode: RegisseurMode,
  category: StudioToolCategory,
  opts?: ModeGuardOptions,
): string | undefined {
  if (mode === 'build') return undefined
  if (mode === 'plan') {
    if (category !== 'plates') return undefined
    return `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). ${formatModeLockTail(opts?.lockedBy)}`
  }
  if (mode === 'review') {
    if (!REVIEW_DENIED_TAIL_CATEGORIES.has(category)) return undefined
    return `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. ${formatModeLockTail(opts?.lockedBy)}`
  }
  return undefined
}

export function isBriefEmpty(brief: StudioBrief): boolean {
  return (
    brief.goal.trim() === '' &&
    brief.audience.trim() === '' &&
    brief.constraints.length === 0 &&
    brief.decisions.length === 0 &&
    brief.pinnedRefs.length === 0 &&
    brief.openQuestions.length === 0
  )
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text
  if (maxChars <= 4) return text.slice(0, Math.max(0, maxChars))
  return `${text.slice(0, maxChars - 1)}…`
}

function formatCompactBriefLines(brief: StudioBrief): string[] {
  const lines: string[] = []
  if (brief.goal.trim()) lines.push(`Goal: ${truncateText(brief.goal.trim(), 120)}`)
  if (brief.audience.trim()) lines.push(`Audience: ${truncateText(brief.audience.trim(), 70)}`)
  if (brief.constraints.length > 0) {
    lines.push(`Constraints: ${truncateText(brief.constraints.join(' · '), 100)}`)
  }
  if (brief.decisions.length > 0) {
    lines.push(`Decisions: ${truncateText(brief.decisions.join(' · '), 100)}`)
  }
  if (brief.pinnedRefs.length > 0) {
    lines.push(`Refs: ${truncateText(brief.pinnedRefs.join(', '), 80)}`)
  }
  if (brief.openQuestions.length > 0) {
    lines.push(`Open: ${truncateText(brief.openQuestions.join(' · '), 80)}`)
  }
  return lines
}

export interface FormatCompassInput {
  readonly record: SessionRegisseurRecord
  readonly cwd?: string
  readonly fundusSources?: number
  readonly platesCount?: number
  readonly tailToolCount: number
  readonly isInitialRitual: boolean
}

/**
 * Formats a KV-cache-safe Turn-1 Desk Card or compact `(mode, briefRev)` delta (`<= 560` chars).
 */
export function formatStudioCompass(input: FormatCompassInput): string {
  const { record, isInitialRitual } = input
  const rawCwd = typeof input.cwd === 'string' ? input.cwd.trim().replace(/[\\/]+$/, '') : ''
  const courseName = rawCwd ? path.posix.basename(rawCwd.replace(/\\/g, '/')) || 'workspace' : 'workspace'
  const fundusCount = Math.max(0, Math.trunc(input.fundusSources ?? 0))
  const platesCount = Math.max(0, Math.trunc(input.platesCount ?? 0))
  const tailCount = Math.max(0, Math.trunc(input.tailToolCount))

  const header = isInitialRitual
    ? `[Studio Compass | Mode: ${record.mode} (${record.lockedBy}) | Course: ${courseName} | Fundus: ${fundusCount} sources | Plates: ${platesCount} | Tail tools: ${tailCount} via studio_find_tool]`
    : `[Studio Compass Update | Mode: ${record.mode} (${record.lockedBy}) | Brief rev ${record.briefRev}]`

  const extraLines: string[] = []
  // `#E3b` Step-Language Lock — reinforce on Turn-1 and every Compass Update
  extraLines.push(STEP_LANGUAGE_LOCK_LINE)
  if (record.mode === 'plan') {
    extraLines.push('Posture: Brainstorm & outline first; galley/plate writes are paused.')
  } else if (record.mode === 'review') {
    extraLines.push('Posture: Review only; use galley_read_block & galley_annotate (no block edits).')
  }

  if (!isBriefEmpty(record.brief)) {
    extraLines.push(...formatCompactBriefLines(record.brief))
  }

  if (extraLines.length === 0) {
    return truncateText(header, MAX_COMPASS_CHARS)
  }

  let acc = header
  for (const line of extraLines) {
    const next = `${acc}\n${line}`
    if (next.length <= MAX_COMPASS_CHARS) {
      acc = next
    } else {
      const remaining = MAX_COMPASS_CHARS - acc.length - 1
      if (remaining >= 16) {
        acc = `${acc}\n${truncateText(line, remaining)}`
      }
      break
    }
  }
  return acc
}

export interface RepairIssue {
  readonly kind: 'overflow' | 'stale' | 'preflight-error'
  readonly code: string
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export function formatRepairSteerPrompt(input: {
  readonly packetId: string
  readonly rev: number
  readonly issues: readonly RepairIssue[]
}): string {
  const bullets = input.issues
    .slice(0, 8)
    .map((issue) => {
      const loc = [issue.sheetId, issue.blockId].filter(Boolean).join('/')
      return `- [${issue.code}${loc ? ` @ ${loc}` : ''}] ${issue.message}`
    })
    .join('\n')

  return [
    `[Studio Preflight Gate | Packet ${input.packetId} rev ${input.rev} — 1 self-repair step available]`,
    `Before closing this turn, resolve ${input.issues.length} blocking issue${input.issues.length === 1 ? '' : 's'}:`,
    bullets,
    `Tighten overflowing blocks, refresh stale dependsOn answers, or fix broken provenance/asset links now via galley_edit_block, then summarize concisely.`,
    STEP_LANGUAGE_LOCK_LINE,
  ].join('\n')
}

export function flattenGalleyInlines(nodes: readonly GalleyInlineLike[] | undefined): string {
  if (!nodes?.length) return ''
  let out = ''
  for (const node of nodes) {
    switch (node.t) {
      case 'text':
      case 'code':
      case 'math':
        out += node.v
        break
      case 'strong':
      case 'emph':
        out += flattenGalleyInlines(node.c)
        break
      case 'cloze':
        out += '[...]'
        break
      case 'newline':
        out += '\n'
        break
    }
  }
  return out
}
