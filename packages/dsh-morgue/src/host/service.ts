/**
 * `ctx.morgue` Cordis Service & `morgue_audit` Studio Tail Tool (`category: 'review'`).
 * P1-2: `morgue_audit` is strictly read-only (`verify_chain` | `replay_packet`).
 * Certificate file export is human-triggered via `/api/morgue/certificate` only.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import {
  PLUGIN,
  type LedgerChainVerification,
  type MorgueActionDraft,
  type MorgueAuditCertificate,
  type MorgueEnvelope,
  type MorgueServiceLike,
  type PacketComplianceProjection,
  type ReplayOptions,
  type StudioTailToolDescriptor,
  type StudioTailToolExecContext,
  type StudioTailToolSchema,
} from '../shared/types.ts'
import {
  appendAction,
  buildAuditCertificate,
  readLedgerFromDisk,
  replayLedger,
  resolveSafeMorgueCwd,
  sanitizeCourseSlug,
  verifyCourseLedger,
} from '../core/index.ts'

export interface PeerGalleyView {
  getSessionPacketId?(cwd: string | undefined, sessionId: string): string | null
  getStore?(cwd?: string): {
    load?(packetId: string): {
      readonly id: string
      readonly title: string
      readonly locale?: 'en' | 'de'
    } | null
  }
}

export interface MorgueServiceDeps {
  readonly getGalley?: () => PeerGalleyView | undefined
  readonly noteObservedCwd?: (cwd: string) => void
  readonly onError?: (msg: string) => void
  readonly initialEnabled?: boolean
  readonly modeFilePath?: string | null
}

export const MORGUE_AUDIT_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['op'],
  properties: Object.freeze({
    op: Object.freeze({
      type: 'string',
      enum: Object.freeze(['verify_chain', 'replay_packet']),
      description:
        'Read-only audit operation: "verify_chain" (verify local SHA-256 hash chain consistency) or "replay_packet" (deterministic Redux authorship/review/provenance projection). Certificate Markdown is exported only via the human-triggered GET /api/morgue/certificate endpoint — never via this tool.',
    }),
    packetId: Object.freeze({
      type: 'string',
      description:
        'Optional Galley packet ID (p-...). Omit to audit the session-active or most recent packet in the course ledger.',
    }),
    upToSeq: Object.freeze({
      type: 'integer',
      minimum: 1,
      description: 'Optional 1-based ledger sequence ceiling for historical point-in-time replay.',
    }),
    upToRev: Object.freeze({
      type: 'integer',
      minimum: 0,
      description: 'Optional Galley packet revision ceiling for historical point-in-time replay.',
    }),
    locale: Object.freeze({
      type: 'string',
      enum: Object.freeze(['de', 'en']),
      description: 'Optional locale hint for replay summaries (certificate export is HTTP-only).',
    }),
  }),
})

function readPersistedEnabled(filePath: string | null): boolean | null {
  if (!filePath) return null
  try {
    if (!existsSync(filePath)) return null
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as { enabled?: unknown }
    return typeof parsed?.enabled === 'boolean' ? parsed.enabled : null
  } catch {
    return null
  }
}

function writePersistedEnabled(filePath: string | null, enabled: boolean): void {
  if (!filePath) return
  try {
    mkdirSync(dirname(filePath), { recursive: true })
    writeFileSync(
      filePath,
      `${JSON.stringify({ enabled, updatedAt: new Date().toISOString() }, null, 2)}\n`,
      'utf8',
    )
  } catch {
    /* best-effort persistence */
  }
}

export function createMorgueService(deps: MorgueServiceDeps = {}): MorgueServiceLike {
  const modeFilePath =
    deps.modeFilePath !== undefined
      ? deps.modeFilePath
      : join(process.env.IVORY_MORGUE_DIR?.trim() || join(homedir(), '.ivory-tower'), 'morgue-mode.json')

  let enabled: boolean =
    typeof deps.initialEnabled === 'boolean'
      ? deps.initialEnabled
      : (readPersistedEnabled(modeFilePath) ?? true)

  const isEnabled = (): boolean => enabled

  const setEnabled = (next: boolean): boolean => {
    enabled = Boolean(next)
    writePersistedEnabled(modeFilePath, enabled)
    return enabled
  }

  const record = (cwd: string, draft: MorgueActionDraft): MorgueEnvelope | null => {
    if (!enabled) return null
    try {
      const resolved = resolve(cwd.trim())
      deps.noteObservedCwd?.(resolved)
      return appendAction(resolved, draft)
    } catch (err) {
      deps.onError?.(err instanceof Error ? err.message : String(err))
      return null
    }
  }

  const verifyChain = (cwd: string): LedgerChainVerification => {
    return verifyCourseLedger(cwd)
  }

  const replay = (cwd: string, opts?: ReplayOptions): PacketComplianceProjection => {
    const loaded = readLedgerFromDisk(cwd)
    if (!loaded.ok) {
      return replayLedger([], opts)
    }
    return replayLedger(loaded.envelopes, opts)
  }

  const issueCertificate = (
    cwd: string,
    opts?: ReplayOptions & { readonly locale?: 'de' | 'en'; readonly now?: string },
  ): MorgueAuditCertificate => {
    const loaded = readLedgerFromDisk(cwd)
    const chain = loaded.ok
      ? verifyCourseLedger(cwd)
      : {
          ok: false as const,
          entryCount: loaded.entryCount,
          brokenAtSeq: loaded.brokenAtSeq,
          reason: loaded.reason,
        }
    return buildAuditCertificate({
      cwd,
      envelopes: loaded.ok ? loaded.envelopes : [],
      chainOverride: chain,
      opts,
    })
  }

  const auditDescriptor: StudioTailToolDescriptor = Object.freeze({
    name: 'morgue_audit',
    owner: PLUGIN,
    category: 'review',
    description:
      'Read-only local editorial journal audit: verify the SHA-256 ledger checksum chain or replay packet authorship / human review gates at any revision. Does not write files — use GET /api/morgue/certificate for the human-triggered provenance log export.',
    searchTerms: Object.freeze([
      'morgue',
      'audit',
      'compliance',
      'provenance',
      'eu-ai-act',
      'ledger',
      'replay',
      'sha256',
      'authorship',
      'colophon',
      'redaktionsarchiv',
      'bearbeitungsprotokoll',
      'herkunftsprotokoll',
      'revisionsprotokoll',
      'urheberschaft',
      'ki-kennzeichnung',
    ]),
    parametersSchema: MORGUE_AUDIT_SCHEMA,
    execute(args: Record<string, unknown>, exec?: StudioTailToolExecContext): Record<string, unknown> {
      const rawCwd = exec?.cwd && exec.cwd.trim() ? exec.cwd.trim() : process.cwd()
      const safe = resolveSafeMorgueCwd(rawCwd)
      if (!safe.ok) {
        return {
          ok: false,
          code: safe.code,
          message: safe.message,
        }
      }

      const op = typeof args.op === 'string' ? args.op : ''
      const galley = deps.getGalley?.()
      const explicitPid =
        typeof args.packetId === 'string' && args.packetId.trim()
          ? args.packetId.trim()
          : undefined
      const sessionPid =
        !explicitPid && exec?.sessionId
          ? (galley?.getSessionPacketId?.(safe.cwd, exec.sessionId) ?? undefined)
          : undefined
      const targetPid = explicitPid ?? sessionPid

      const upToSeq =
        typeof args.upToSeq === 'number' && Number.isInteger(args.upToSeq) && args.upToSeq >= 1
          ? args.upToSeq
          : undefined
      const upToRev =
        typeof args.upToRev === 'number' && Number.isInteger(args.upToRev) && args.upToRev >= 0
          ? args.upToRev
          : undefined

      if (op === 'verify_chain') {
        const chain = verifyChain(safe.cwd)
        return {
          ok: chain.ok,
          op: 'verify_chain',
          course: sanitizeCourseSlug(safe.cwd),
          ledgerPath: '.dsh/morgue/ledger.jsonl',
          chain,
        }
      }

      if (op === 'replay_packet') {
        const chain = verifyChain(safe.cwd)
        const projection = replay(safe.cwd, {
          packetId: targetPid,
          upToSeq,
          upToRev,
        })
        return {
          ok: chain.ok,
          op: 'replay_packet',
          course: sanitizeCourseSlug(safe.cwd),
          chain,
          projection,
        }
      }

      return {
        ok: false,
        code: 'MORGUE_INVALID_OP',
        message:
          'op must be one of: verify_chain, replay_packet. Certificate export is HTTP-only (GET /api/morgue/certificate).',
      }
    },
  })

  const descriptors = Object.freeze([auditDescriptor])

  return Object.freeze({
    isEnabled,
    setEnabled,
    record,
    verifyChain,
    replay,
    issueCertificate,
    listTailTools: () => descriptors,
    async executeTailTool(
      toolName: string,
      args: Record<string, unknown>,
      exec?: StudioTailToolExecContext,
    ): Promise<Record<string, unknown>> {
      if (toolName !== 'morgue_audit') {
        return {
          ok: false,
          code: 'MORGUE_UNKNOWN_TOOL',
          message: `Unknown morgue tail tool: ${toolName}`,
        }
      }
      return auditDescriptor.execute(args, exec)
    },
  })
}
