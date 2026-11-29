/**
 * `ctx.morgue` Cordis Service & `morgue_audit` Studio Tail Tool (`category: 'review'`).
 */
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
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
  sha256Hex,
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
}

function slugifyCertificateName(raw: string): string {
  const de = raw
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe')
    .replace(/Ü/g, 'Ue')
    .replace(/ß/g, 'ss')
  const slug = de
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
  return slug ? slug.slice(0, 64) : 'document'
}

export const MORGUE_AUDIT_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['op'],
  properties: Object.freeze({
    op: Object.freeze({
      type: 'string',
      enum: Object.freeze(['verify_chain', 'replay_packet', 'export_certificate']),
      description:
        'Audit operation: "verify_chain" (verify SHA-256 hash chain integrity), "replay_packet" (deterministic Redux authorship/review/provenance projection), or "export_certificate" (generate EU AI Act Art. 50 & provenance certificate and save Markdown copy under galley-exports/).',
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
      description:
        'Certificate language ("de" for Prüf- und Herkunftsnachweis, "en" for English; auto-detected from packet locale when omitted).',
    }),
    writeFile: Object.freeze({
      type: 'boolean',
      description:
        'When op="export_certificate", writes <cwd>/galley-exports/<slug>-audit-certificate.md (default true) so it can be shared via present.',
    }),
  }),
})

export function createMorgueService(deps: MorgueServiceDeps = {}): MorgueServiceLike {
  const record = (cwd: string, draft: MorgueActionDraft): MorgueEnvelope | null => {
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
      'Verify the tamper-evident SHA-256 compliance ledger, replay packet authorship and human review gates at any revision, or issue an EU AI Act (Art. 50) & source-provenance audit certificate (Prüf- und Herkunftsnachweis / Redaktionsarchiv).',
    searchTerms: Object.freeze([
      'morgue',
      'audit',
      'compliance',
      'certificate',
      'provenance',
      'eu-ai-act',
      'ledger',
      'replay',
      'sha256',
      'authorship',
      'colophon',
      'redaktionsarchiv',
      'prüfnachweis',
      'herkunftsnachweis',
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

      if (op === 'export_certificate') {
        let resolvedLocale: 'de' | 'en' = 'de'
        if (args.locale === 'en' || args.locale === 'de') {
          resolvedLocale = args.locale
        } else if (targetPid && galley?.getStore) {
          try {
            const pkt = galley.getStore(safe.cwd)?.load?.(targetPid)
            if (pkt?.locale === 'en' || pkt?.locale === 'de') {
              resolvedLocale = pkt.locale
            }
          } catch {
            /* keep default de */
          }
        }

        const certificate = issueCertificate(safe.cwd, {
          packetId: targetPid,
          upToSeq,
          upToRev,
          locale: resolvedLocale,
        })

        const shouldWrite = args.writeFile !== false && existsSync(safe.cwd)
        let savedPath: string | null = null
        let savedSha256: string | null = null

        if (shouldWrite) {
          try {
            const exportsDir = join(safe.cwd, 'galley-exports')
            if (existsSync(exportsDir) && lstatSync(exportsDir).isSymbolicLink()) {
              throw new Error('Refusing symlinked galley-exports directory')
            }
            mkdirSync(exportsDir, { recursive: true })
            const baseSlug = slugifyCertificateName(
              certificate.projection.packetId
                ? certificate.projection.title
                : certificate.course,
            )
            const suffix = resolvedLocale === 'de' ? 'pruefnachweis' : 'audit-certificate'
            const filename = `${baseSlug}-${suffix}.md`
            const targetFile = join(exportsDir, filename)
            if (existsSync(targetFile) && lstatSync(targetFile).isSymbolicLink()) {
              throw new Error('Refusing symlinked certificate file')
            }
            writeFileSync(targetFile, certificate.markdown, { encoding: 'utf8', mode: 0o644 })
            savedPath = `galley-exports/${filename}`
            savedSha256 = sha256Hex(Buffer.from(certificate.markdown, 'utf8'))
          } catch (err) {
            deps.onError?.(err instanceof Error ? err.message : String(err))
          }
        }

        return {
          ok: certificate.chain.ok,
          op: 'export_certificate',
          ...(savedPath ? { filePath: savedPath, fileSha256: savedSha256 } : {}),
          certificate,
        }
      }

      return {
        ok: false,
        code: 'MORGUE_INVALID_OP',
        message: 'op must be one of: verify_chain, replay_packet, export_certificate.',
      }
    },
  })

  const descriptors = Object.freeze([auditDescriptor])

  return Object.freeze({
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
