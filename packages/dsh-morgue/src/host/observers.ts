/**
 * Zero-Prompt-Token Passive Cordis Observers for `dsh-morgue` (`M2`).
 *
 * Observes:
 * 1. `'tools/result'` (`{ global: true }`) — post-commit agent tool receipts
 *    (`galley_open`, `galley_edit_block`, `galley_annotate`, `galley_export`,
 *     `galley_status`, `mission_verify`, `mission_stop`, `studio_call_tool`).
 * 2. `'ivory:attachment-admitted'` (`{ global: true }`) — human chat uploads.
 * 3. `'ivory:galley-action'` (`{ global: true }`) — human UI actions from `/api/galley/*`.
 * 4. `'ivory:guard-blocked'` (`{ global: true }`) — `Regisseur` tool/path guard denials.
 *
 * NEVER registers `agent/pre-step`, `llm/stream`, or `tools/execute`!
 */
import type { Context } from '@deepseek-ai/cordis'
import type { MorgueServiceLike } from '../shared/types.ts'

export interface GalleyInlineNodeLike {
  readonly t?: string
  readonly v?: string
  readonly hint?: string
  readonly c?: readonly GalleyInlineNodeLike[]
}

export interface GalleyBlockView {
  readonly id: string
  readonly type?: string
  readonly hash: string
  readonly origin: 'human' | 'agent'
  readonly body?: readonly GalleyInlineNodeLike[]
  readonly provenance?: {
    readonly sourceId: string
    readonly quoteSha256?: string
    readonly citation?: string
    readonly locator?: string
    readonly mode?: 'verbatim' | 'adapted'
  }
}

export interface GalleyPacketView {
  readonly id: string
  readonly title: string
  readonly locale?: 'en' | 'de'
  readonly colophon?: boolean | string
  readonly rev: number
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, { readonly blocks: readonly GalleyBlockView[] }>>
}

export interface ObserverGalleyPeer {
  getSessionPacketId?(cwd: string | undefined, sessionId: string): string | null
  getStore?(cwd?: string): {
    load?(packetId: string): GalleyPacketView | null
  }
}

export interface ObserverFundusPeer {
  read?(input: { readonly id: string }): {
    readonly ok?: boolean
    readonly kind?: string
  }
  verifyQuote?(input: {
    readonly text: string
    readonly provenance: NonNullable<GalleyBlockView['provenance']>
  }): {
    readonly ok: boolean
    readonly code: string
    readonly sourceId: string
    readonly canonicalSha256: string
    readonly expectedSha256?: string
  }
}

export interface MorgueObserverDeps {
  readonly service: MorgueServiceLike
  readonly getGalley: () => ObserverGalleyPeer | undefined
  readonly getFundus: () => ObserverFundusPeer | undefined
  readonly noteObservedCwd?: (cwd: string) => void
  readonly onObserverError?: (site: string, err: unknown) => void
}

interface ExecAgentLike {
  readonly sessionId?: string
  readonly turn?: number
  readonly session?: {
    readonly id?: string
    readonly header?: {
      readonly id?: string
      readonly cwd?: string
    }
  }
}

interface ToolResultExecLike {
  readonly name?: string
  readonly arguments?: Record<string, unknown>
  readonly agent?: ExecAgentLike
  readonly turn?: number
}

function extractExecContext(
  exec: ToolResultExecLike | undefined,
  args: Record<string, unknown>,
): { cwd: string | null; sessionId: string | undefined; turn: number | undefined } {
  const argCwd = typeof args.cwd === 'string' && args.cwd.trim() ? args.cwd.trim() : undefined
  const hdrCwd = exec?.agent?.session?.header?.cwd
  const sessCwd = typeof hdrCwd === 'string' && hdrCwd.trim() ? hdrCwd.trim() : undefined
  // P2-3: session cwd ALWAYS beats args.cwd so a model cannot redirect ledger writes.
  const cwd = sessCwd ?? argCwd ?? null

  const rawSid =
    exec?.agent?.sessionId ?? exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id
  const sessionId = typeof rawSid === 'string' && rawSid.trim() ? rawSid.trim() : undefined

  const rawTurn =
    typeof exec?.turn === 'number'
      ? exec.turn
      : typeof exec?.agent?.turn === 'number'
        ? exec.agent.turn
        : undefined
  const turn = typeof rawTurn === 'number' && Number.isInteger(rawTurn) ? rawTurn : undefined

  return { cwd, sessionId, turn }
}

export function flattenInlineText(inlines: readonly GalleyInlineNodeLike[] | undefined): string {
  if (!Array.isArray(inlines)) return ''
  let out = ''
  for (const node of inlines) {
    if (!node || typeof node !== 'object') continue
    switch (node.t) {
      case 'text':
      case 'code':
      case 'math':
        out += typeof node.v === 'string' ? node.v : ''
        break
      case 'strong':
      case 'emph':
        out += flattenInlineText(node.c)
        break
      case 'cloze':
        out += typeof node.hint === 'string' ? node.hint : ''
        break
      case 'newline':
        out += '\n'
        break
      default:
        break
    }
  }
  return out
}

function registerGlobalListener(
  ctx: Context,
  event: string,
  listener: (...args: any[]) => void,
): () => void {
  if (typeof ctx.on !== 'function') return () => {}
  try {
    return ctx.on(event, listener, { global: true })
  } catch {
    return ctx.on(event, listener)
  }
}

function parseBatchRemoveIds(rawOps: unknown): string[] {
  let list: unknown[] = []
  if (Array.isArray(rawOps)) {
    list = rawOps
  } else if (typeof rawOps === 'string' && rawOps.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(rawOps)
      if (Array.isArray(parsed)) list = parsed
    } catch {
      return []
    }
  }
  const removed: string[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    if (obj.op === 'remove' && typeof obj.blockId === 'string' && obj.blockId.trim()) {
      removed.push(obj.blockId.trim())
    }
  }
  return removed
}

function partitionBlockOutlinesByOrigin(
  blocksBySheet: unknown,
): { humanIds: string[]; agentIds: string[] } {
  const humanIds: string[] = []
  const agentIds: string[] = []
  if (!blocksBySheet || typeof blocksBySheet !== 'object' || Array.isArray(blocksBySheet)) {
    return { humanIds, agentIds }
  }
  for (const sheetBlocks of Object.values(blocksBySheet as Record<string, unknown>)) {
    if (!Array.isArray(sheetBlocks)) continue
    for (const rawBlock of sheetBlocks) {
      if (!rawBlock || typeof rawBlock !== 'object') continue
      const b = rawBlock as { id?: unknown; origin?: unknown }
      if (typeof b.id !== 'string' || !b.id.trim()) continue
      if (b.origin === 'human') humanIds.push(b.id.trim())
      else agentIds.push(b.id.trim())
    }
  }
  return { humanIds, agentIds }
}

export function installMorgueObservers(ctx: Context, deps: MorgueObserverDeps): () => void {
  const seenQuoteChecks = new Map<string, Set<string>>()
  const seenPreflightDrift = new Map<string, Set<string>>()
  const seenVerifiedMissions = new Map<string, Set<string>>()
  const seenBlockCommits = new Map<string, Set<string>>()

  const getDedupeSet = (map: Map<string, Set<string>>, key: string): Set<string> => {
    let set = map.get(key)
    if (!set) {
      if (map.size >= 64) {
        const oldest = map.keys().next().value
        if (oldest !== undefined) map.delete(oldest)
      }
      set = new Set()
      map.set(key, set)
    }
    return set
  }

  const verifyPacketQuotes = (
    cwd: string,
    packetId: string,
    rev: number | undefined,
    sessionId?: string,
    turn?: number,
  ): void => {
    try {
      const galley = deps.getGalley()
      const fundus = deps.getFundus()
      if (!galley?.getStore || !fundus?.verifyQuote) return
      const packet = galley.getStore(cwd)?.load?.(packetId)
      if (!packet) return

      const seen = getDedupeSet(seenQuoteChecks, cwd)
      for (const sid of packet.sheetOrder) {
        const sheet = packet.sheets[sid]
        if (!sheet) continue
        for (const block of sheet.blocks) {
          if (!block.provenance) continue
          const provSourceId = String(block.provenance.sourceId ?? '').trim()
          // Archive media provenance (`src-*` on figure/prose/task blocks) has no text passages;
          // mirror `dsh-fundus`'s `checkQuotes()` skip so inserted images never log false drift.
          if (
            provSourceId.startsWith('src-') &&
            block.type !== 'source_text' &&
            typeof fundus.read === 'function'
          ) {
            try {
              const meta = fundus.read({ id: provSourceId })
              if (meta?.ok && meta.kind === 'media') continue
            } catch {
              /* fall through to verifyQuote on read error */
            }
          }
          const sig = `${packetId}:${block.id}:${block.hash}:${block.provenance.sourceId}:${block.provenance.quoteSha256 ?? ''}:${block.provenance.mode ?? 'verbatim'}`
          if (seen.has(sig)) continue
          seen.add(sig)

          const text = flattenInlineText(block.body)
          const res = fundus.verifyQuote({ text, provenance: block.provenance })
          if (res.code === 'NON_FUNDUS_ID') continue

          if (res.ok) {
            deps.service.record(cwd, {
              type: 'QUOTE_VERIFIED',
              actor: 'system',
              ref: {
                sessionId,
                turn,
                packetId,
                rev: rev ?? packet.rev,
                sheetId: sid,
                blockId: block.id,
                sourceId: block.provenance.sourceId,
              },
              payload: {
                code: res.code,
                quoteSha256: res.canonicalSha256,
                mode: block.provenance.mode ?? 'verbatim',
              },
            })
          } else {
            deps.service.record(cwd, {
              type: 'QUOTE_DRIFT_FLAGGED',
              actor: 'system',
              ref: {
                sessionId,
                turn,
                packetId,
                rev: rev ?? packet.rev,
                sheetId: sid,
                blockId: block.id,
                sourceId: block.provenance.sourceId,
              },
              payload: {
                code: res.code,
                actualSha256: res.canonicalSha256,
                expectedSha256: res.expectedSha256 ?? null,
              },
            })
          }
        }
      }
    } catch {
      /* passive quote observer must never throw */
    }
  }

  const recordPreflightDriftWarnings = (
    cwd: string,
    packetId: string,
    rev: number | undefined,
    warnings: unknown,
    sessionId?: string,
    turn?: number,
  ): void => {
    if (!Array.isArray(warnings)) return
    const quoteSet = getDedupeSet(seenQuoteChecks, cwd)
    const preflightSet = getDedupeSet(seenPreflightDrift, cwd)

    for (const rawW of warnings) {
      if (!rawW || typeof rawW !== 'object') continue
      const w = rawW as { code?: unknown; blockId?: unknown; sheetId?: unknown }
      const code = typeof w.code === 'string' ? w.code : ''
      if (
        code !== 'FUNDUS_QUOTE_DRIFT' &&
        code !== 'FUNDUS_HASH_MISMATCH' &&
        code !== 'FUNDUS_UNKNOWN_SOURCE'
      ) {
        continue
      }
      const blockId = typeof w.blockId === 'string' ? w.blockId : undefined
      // Skip if `verifyPacketQuotes` already inspected this packet directly
      if (blockId && [...quoteSet].some((k) => k.startsWith(`${packetId}:${blockId}:`))) {
        continue
      }
      const pKey = `${packetId}:${rev ?? 0}:${blockId ?? ''}:${code}`
      if (preflightSet.has(pKey)) continue
      preflightSet.add(pKey)

      deps.service.record(cwd, {
        type: 'QUOTE_DRIFT_FLAGGED',
        actor: 'system',
        ref: {
          sessionId,
          turn,
          packetId,
          rev,
          sheetId: typeof w.sheetId === 'string' ? w.sheetId : undefined,
          blockId,
        },
        payload: { code },
      })
    }
  }

  const recordExportReceipt = (input: {
    cwd: string
    actor: 'human' | 'agent'
    packetId: string
    rev?: number
    colophon?: unknown
    format: string
    files?: unknown
    preflightWarnings?: unknown
    forced?: boolean
    sessionId?: string
    turn?: number
  }): void => {
    const preflightErrors = Array.isArray(input.preflightWarnings)
      ? input.preflightWarnings.filter(
          (w) => w && typeof w === 'object' && (w as { severity?: unknown }).severity === 'error',
        ).length
      : 0

    const filesList = Array.isArray(input.files) ? input.files : []
    if (filesList.length > 0) {
      for (const rawFile of filesList) {
        if (!rawFile || typeof rawFile !== 'object') continue
        const f = rawFile as Record<string, unknown>
        deps.service.record(input.cwd, {
          type: 'DOCUMENT_EXPORTED',
          actor: input.actor,
          ref: {
            sessionId: input.sessionId,
            turn: input.turn,
            packetId: input.packetId,
            rev: input.rev,
            sheetId: typeof f.sheetId === 'string' ? f.sheetId : undefined,
          },
          payload: {
            format: typeof f.format === 'string' ? f.format : input.format,
            path: typeof f.path === 'string' ? f.path : `galley-exports/export.${input.format}`,
            fileSha256: typeof f.sha256 === 'string' ? f.sha256 : '',
            sizeBytes: typeof f.sizeBytes === 'number' ? f.sizeBytes : null,
            pages: typeof f.pages === 'number' ? f.pages : null,
            ...(input.colophon !== undefined ? { colophonAtExport: input.colophon as string | boolean | null } : {}),
            preflightErrors,
            forced: Boolean(input.forced),
          },
        })
      }
    } else {
      deps.service.record(input.cwd, {
        type: 'DOCUMENT_EXPORTED',
        actor: input.actor,
        ref: {
          sessionId: input.sessionId,
          turn: input.turn,
          packetId: input.packetId,
          rev: input.rev,
        },
        payload: {
          format: input.format,
          path: `in-memory.${input.format}`,
          fileSha256: '',
          ...(input.colophon !== undefined ? { colophonAtExport: input.colophon as string | boolean | null } : {}),
          preflightErrors,
          forced: Boolean(input.forced),
        },
      })
    }
  }

  // 1. Post-commit `'tools/result'` observer (agent tool calls)
  const disposeToolsResult = registerGlobalListener(
    ctx,
    'tools/result',
    (
      exec: ToolResultExecLike | undefined,
      result: { readonly isError?: boolean; readonly value?: unknown } | undefined,
    ) => {
      try {
        if (!exec || !exec.name) return
        const args =
          exec.arguments && typeof exec.arguments === 'object' && !Array.isArray(exec.arguments)
            ? exec.arguments
            : {}
        const { cwd, sessionId, turn } = extractExecContext(exec, args)
        if (!cwd) return
        deps.noteObservedCwd?.(cwd)

        const val =
          result?.value && typeof result.value === 'object' && !Array.isArray(result.value)
            ? (result.value as Record<string, unknown>)
            : null
        if (!val) return

        const toolName = exec.name
        const resolvePid = (): string | undefined => {
          if (typeof val.packetId === 'string' && val.packetId) return val.packetId
          if (typeof args.packetId === 'string' && args.packetId) return args.packetId
          if (sessionId) {
            return deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? undefined
          }
          return undefined
        }

        // Handle blocked export preflight drift warnings even when ok === false
        if (val.ok === false) {
          if (
            toolName === 'galley_export' &&
            val.code === 'GALLEY_EXPORT_BLOCKED_BY_PREFLIGHT' &&
            Array.isArray(val.preflightWarnings)
          ) {
            const pid = resolvePid()
            if (pid) {
              const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid)
              recordPreflightDriftWarnings(cwd, pid, pkt?.rev, val.preflightWarnings, sessionId, turn)
            }
          }
          return
        }

        if (result?.isError || val.ok !== true) return

        if (toolName === 'galley_open') {
          const pid = typeof val.packetId === 'string' ? val.packetId : ''
          if (!pid) return
          const rev = typeof val.rev === 'number' ? val.rev : 0
          const { humanIds, agentIds } = partitionBlockOutlinesByOrigin(val.blocks)

          deps.service.record(cwd, {
            type: 'PACKET_OPENED',
            actor: 'agent',
            ref: { sessionId, turn, packetId: pid, rev },
            payload: {
              title: typeof val.title === 'string' ? val.title : 'Document',
              template: typeof val.template === 'string' ? val.template : 'generic',
              colophon:
                val.colophon === undefined ? 'off' : (val.colophon as string | boolean | null),
              humanBlockIds: humanIds.join(','),
              agentBlockIds: agentIds.join(','),
              switchedExisting: args.id !== undefined,
            },
          })

          if (args.id !== undefined && args.colophon !== undefined) {
            deps.service.record(cwd, {
              type: 'COLOPHON_UPDATED',
              actor: 'agent',
              ref: { sessionId, turn, packetId: pid, rev },
              payload: {
                colophon:
                  val.colophon === undefined ? 'off' : (val.colophon as string | boolean | null),
              },
            })
          }

          verifyPacketQuotes(cwd, pid, rev, sessionId, turn)
          return
        }

        if (toolName === 'galley_edit_block') {
          const pid = resolvePid()
          if (!pid) return
          const rev = typeof val.rev === 'number' ? val.rev : undefined
          const sheetId = typeof val.sheetId === 'string' ? val.sheetId : undefined
          const op = typeof args.op === 'string' ? args.op : 'patch'

          if (op === 'packet-update') {
            if (args.colophon !== undefined) {
              deps.service.record(cwd, {
                type: 'COLOPHON_UPDATED',
                actor: 'agent',
                ref: { sessionId, turn, packetId: pid, rev, sheetId },
                payload: {
                  colophon:
                    val.colophon === undefined ? 'off' : (val.colophon as string | boolean | null),
                  ...(typeof val.title === 'string' ? { title: val.title } : {}),
                },
              })
            } else {
              // P2-5: record packet-update even when colophon was not changed
              deps.service.record(cwd, {
                type: 'PACKET_UPDATED',
                actor: 'agent',
                ref: { sessionId, turn, packetId: pid, rev, sheetId },
                payload: {
                  ...(typeof val.title === 'string' ? { title: val.title } : {}),
                  ...(typeof val.locale === 'string' ? { locale: val.locale } : {}),
                },
              })
            }
            return
          }

          if (op === 'sheet-add' || op === 'sheet-update' || op === 'sheet-remove') {
            deps.service.record(cwd, {
              type: 'SHEET_UPDATED',
              actor: 'agent',
              ref: { sessionId, turn, packetId: pid, rev, sheetId },
              payload: {
                op,
                ...(typeof val.title === 'string' ? { title: val.title } : {}),
              },
            })
            return
          }

          if (op === 'batch') {
            const committedIds = Array.isArray(val.blocks)
              ? val.blocks
                  .map((b) =>
                    b && typeof b === 'object' && typeof (b as { id?: unknown }).id === 'string'
                      ? ((b as { id: string }).id)
                      : '',
                  )
                  .filter(Boolean)
              : []
            const removedIds = parseBatchRemoveIds(args.ops)
            const appliedCount =
              typeof val.appliedCount === 'number' ? val.appliedCount : committedIds.length

            if (appliedCount > 0 || committedIds.length > 0 || removedIds.length > 0) {
              deps.service.record(cwd, {
                type: 'BLOCK_COMMITTED',
                actor: 'agent',
                ref: {
                  sessionId,
                  turn,
                  packetId: pid,
                  rev,
                  sheetId,
                  blockId: committedIds[committedIds.length - 1],
                },
                payload: {
                  op: 'batch',
                  committedBlockIds: committedIds.join(','),
                  removedBlockIds: removedIds.join(','),
                  appliedCount,
                },
              })
            }
          } else if (
            (op === 'insert' || op === 'patch' || op === 'move' || op === 'remove') &&
            val.applied === true
          ) {
            const blockObj =
              val.block && typeof val.block === 'object'
                ? (val.block as { id?: unknown; type?: unknown })
                : null
            const blockId =
              (typeof blockObj?.id === 'string' && blockObj.id) ||
              (typeof args.blockId === 'string' && args.blockId) ||
              undefined
            deps.service.record(cwd, {
              type: 'BLOCK_COMMITTED',
              actor: 'agent',
              ref: { sessionId, turn, packetId: pid, rev, sheetId, blockId },
              payload: {
                op,
                ...(typeof blockObj?.type === 'string' ? { blockType: blockObj.type } : {}),
              },
            })
          }

          const rawProposals = Array.isArray(val.proposals)
            ? val.proposals
            : val.proposal && typeof val.proposal === 'object'
              ? [val.proposal]
              : []

          for (const rawProp of rawProposals) {
            if (!rawProp || typeof rawProp !== 'object') continue
            const p = rawProp as { id?: unknown; op?: unknown; targetBlockId?: unknown }
            if (typeof p.id !== 'string' || !p.id) continue
            deps.service.record(cwd, {
              type: 'PROPOSAL_STAGED',
              actor: 'agent',
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                sheetId,
                proposalId: p.id,
                blockId: typeof p.targetBlockId === 'string' ? p.targetBlockId : undefined,
              },
              payload: {
                op: typeof p.op === 'string' ? p.op : op,
              },
            })
          }

          verifyPacketQuotes(cwd, pid, rev, sessionId, turn)
          return
        }

        if (toolName === 'galley_annotate') {
          const pid = resolvePid()
          if (!pid) return
          const action = typeof args.action === 'string' ? args.action : ''
          const blockId = typeof args.blockId === 'string' ? args.blockId : undefined
          const created =
            val.created && typeof val.created === 'object'
              ? (val.created as { id?: unknown; createdAtRev?: unknown })
              : null
          const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid)
          const rev =
            typeof created?.createdAtRev === 'number' ? created.createdAtRev : pkt?.rev

          if (action === 'add') {
            deps.service.record(cwd, {
              type: 'ANNOTATION_ADDED',
              actor: 'agent',
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof created?.id === 'string' ? created.id : undefined,
              },
              payload: {},
            })
          } else if (action === 'resolve') {
            deps.service.record(cwd, {
              type: 'ANNOTATION_APPROVED',
              actor: 'agent',
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof args.annotationId === 'string' ? args.annotationId : undefined,
              },
              payload: {},
            })
          } else if (action === 'unresolve') {
            deps.service.record(cwd, {
              type: 'ANNOTATION_REOPENED',
              actor: 'agent',
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof args.annotationId === 'string' ? args.annotationId : undefined,
              },
              payload: {},
            })
          }
          return
        }

        if (toolName === 'galley_status') {
          const pid = resolvePid()
          if (pid) {
            const rev = typeof val.rev === 'number' ? val.rev : undefined
            verifyPacketQuotes(cwd, pid, rev, sessionId, turn)
            recordPreflightDriftWarnings(cwd, pid, rev, val.preflightWarnings ?? val.preflight, sessionId, turn)
          }
          return
        }

        if (toolName === 'galley_export') {
          const pid = resolvePid()
          if (!pid) return
          const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid)
          verifyPacketQuotes(cwd, pid, pkt?.rev, sessionId, turn)
          recordPreflightDriftWarnings(cwd, pid, pkt?.rev, val.preflightWarnings, sessionId, turn)
          recordExportReceipt({
            cwd,
            actor: 'agent',
            packetId: pid,
            rev: pkt?.rev,
            colophon: pkt?.colophon,
            format: typeof val.format === 'string' ? val.format : String(args.format ?? 'pdf'),
            files: val.files,
            preflightWarnings: val.preflightWarnings,
            forced: false,
            sessionId,
            turn,
          })
          return
        }

        if (toolName === 'mission_verify' || toolName === 'mission_stop') {
          const mid = typeof val.mission_id === 'string' ? val.mission_id.trim() : ''
          if (!mid) return
          if (toolName === 'mission_stop') {
            const claims =
              val.claims && typeof val.claims === 'object'
                ? (val.claims as { ok?: unknown })
                : null
            if (claims?.ok !== true) return
          }
          const seenMissions = getDedupeSet(seenVerifiedMissions, cwd)
          const citationsCount = Array.isArray(val.citations) ? val.citations.length : 0
          const numbersCount = Array.isArray(val.numbers) ? val.numbers.length : 0
          const mKey = `${mid}:${citationsCount}`
          if (seenMissions.has(mKey)) return
          seenMissions.add(mKey)

          deps.service.record(cwd, {
            type: 'MISSION_VERIFIED',
            actor: 'agent',
            ref: { sessionId, turn, missionId: mid },
            payload: {
              via: toolName,
              citations: citationsCount,
              numbers: numbersCount,
            },
          })
          return
        }

        if (toolName === 'studio_call_tool') {
          const tailName = typeof args.name === 'string' ? args.name : ''
          if (tailName === 'fundus_stage_media' || tailName.startsWith('plates_')) {
            const stagedObj =
              val.staged && typeof val.staged === 'object'
                ? (val.staged as Record<string, unknown>)
                : val
            const pid = typeof stagedObj.packetId === 'string' ? stagedObj.packetId : ''
            const insertedBlockId =
              typeof stagedObj.insertedBlockId === 'string' ? stagedObj.insertedBlockId : ''
            if (pid && insertedBlockId) {
              const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid)
              const rev = pkt?.rev
              const commitSet = getDedupeSet(seenBlockCommits, cwd)
              const commitKey = typeof rev === 'number' ? `${pid}:${rev}:${insertedBlockId}` : null
              if (!commitKey || !commitSet.has(commitKey)) {
                if (commitKey) commitSet.add(commitKey)
                const nestedArgs =
                  args.args && typeof args.args === 'object'
                    ? (args.args as Record<string, unknown>)
                    : {}
                deps.service.record(cwd, {
                  type: 'BLOCK_COMMITTED',
                  actor: 'agent',
                  ref: {
                    sessionId,
                    turn,
                    packetId: pid,
                    rev,
                    blockId: insertedBlockId,
                    sourceId: typeof nestedArgs.sourceId === 'string' ? nestedArgs.sourceId : undefined,
                  },
                  payload: {
                    op: 'insert',
                    via: tailName,
                  },
                })
              }
              verifyPacketQuotes(cwd, pid, rev, sessionId, turn)
            }
          }
        }
      } catch (err) {
        deps.onObserverError?.('tools/result', err)
      }
    },
  )

  // 2. Human chat attachment admission observer (`'ivory:attachment-admitted'`)
  const disposeAttachment = registerGlobalListener(
    ctx,
    'ivory:attachment-admitted',
    (ev: Record<string, unknown> | undefined) => {
      try {
        if (!ev || typeof ev !== 'object') return
        const cwd = typeof ev.cwd === 'string' && ev.cwd.trim() ? ev.cwd.trim() : ''
        if (!cwd) return
        deps.noteObservedCwd?.(cwd)

        deps.service.record(cwd, {
          ts: typeof ev.timestamp === 'string' ? ev.timestamp : undefined,
          type: 'ATTACHMENT_ADMITTED',
          actor: 'human',
          ref: {
            sessionId: typeof ev.sessionId === 'string' ? ev.sessionId : undefined,
            sourceId: typeof ev.sourceId === 'string' ? ev.sourceId : undefined,
          },
          payload: {
            attachmentId: typeof ev.attachmentId === 'string' ? ev.attachmentId : '',
            filename: typeof ev.filename === 'string' ? ev.filename : 'attachment',
            kind: ev.kind === 'image' ? 'image' : 'file',
            ok: ev.ok !== false,
            sha256: typeof ev.sha256 === 'string' ? ev.sha256 : null,
            sourceKind: typeof ev.sourceKind === 'string' ? ev.sourceKind : null,
            passageCount: typeof ev.passageCount === 'number' ? ev.passageCount : null,
            deduplicated: ev.deduplicated === true,
            errorCode: typeof ev.errorCode === 'string' ? ev.errorCode : null,
          },
        })
      } catch (err) {
        deps.onObserverError?.('ivory:attachment-admitted', err)
      }
    },
  )

  // 3. Human Galley UI HTTP action observer (`'ivory:galley-action'`)
  const disposeGalleyHttp = registerGlobalListener(
    ctx,
    'ivory:galley-action',
    (ev: Record<string, unknown> | undefined) => {
      try {
        if (!ev || typeof ev !== 'object') return
        const cwd = typeof ev.cwd === 'string' && ev.cwd.trim() ? ev.cwd.trim() : ''
        const kind = typeof ev.kind === 'string' ? ev.kind : ''
        if (!cwd || !kind) return
        deps.noteObservedCwd?.(cwd)

        const actor: 'human' | 'agent' = ev.actor === 'agent' ? 'agent' : 'human'
        const sessionId = typeof ev.sessionId === 'string' ? ev.sessionId : undefined
        const packetId = typeof ev.packetId === 'string' ? ev.packetId : undefined
        const rev = typeof ev.rev === 'number' ? ev.rev : undefined
        const sheetId = typeof ev.sheetId === 'string' ? ev.sheetId : undefined
        const blockId = typeof ev.blockId === 'string' ? ev.blockId : undefined

        switch (kind) {
          case 'packet-opened': {
            const { humanIds, agentIds } = partitionBlockOutlinesByOrigin(ev.blocks)
            deps.service.record(cwd, {
              type: 'PACKET_OPENED',
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                title: typeof ev.title === 'string' ? ev.title : 'Document',
                template: typeof ev.template === 'string' ? ev.template : 'generic',
                colophon:
                  ev.colophon === undefined ? 'off' : (ev.colophon as string | boolean | null),
                humanBlockIds: humanIds.join(','),
                agentBlockIds: agentIds.join(','),
              },
            })
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId)
            break
          }

          case 'block-committed': {
            const commitSet = getDedupeSet(seenBlockCommits, cwd)
            const commitKey =
              packetId && blockId && typeof rev === 'number' ? `${packetId}:${rev}:${blockId}` : null
            if (!commitKey || !commitSet.has(commitKey)) {
              if (commitKey) commitSet.add(commitKey)
              deps.service.record(cwd, {
                type: 'BLOCK_COMMITTED',
                actor,
                ref: { sessionId, packetId, rev, sheetId, blockId },
                payload: {
                  op: typeof ev.op === 'string' ? ev.op : 'patch',
                  ...(typeof ev.committedBlockIds === 'string'
                    ? { committedBlockIds: ev.committedBlockIds }
                    : {}),
                  ...(typeof ev.removedBlockIds === 'string'
                    ? { removedBlockIds: ev.removedBlockIds }
                    : {}),
                },
              })
            }
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId)
            break
          }

          case 'proposal-accepted': {
            deps.service.record(cwd, {
              type: 'PROPOSAL_ACCEPTED',
              actor: 'human',
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId,
                proposalId: typeof ev.proposalId === 'string' ? ev.proposalId : undefined,
                blockId,
              },
              payload: {
                op: typeof ev.op === 'string' ? ev.op : 'patch',
                ...(typeof ev.acceptedProposalIds === 'string'
                  ? { acceptedProposalIds: ev.acceptedProposalIds }
                  : {}),
              },
            })
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId)
            break
          }

          case 'proposal-rejected': {
            deps.service.record(cwd, {
              type: 'PROPOSAL_REJECTED',
              actor: 'human',
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId,
                proposalId: typeof ev.proposalId === 'string' ? ev.proposalId : undefined,
                blockId,
              },
              payload: {
                op: typeof ev.op === 'string' ? ev.op : 'patch',
              },
            })
            break
          }

          case 'annotation-added':
          case 'annotation-edited':
          case 'annotation-removed':
          case 'annotation-approved':
          case 'annotation-reopened': {
            const type =
              kind === 'annotation-added'
                ? 'ANNOTATION_ADDED'
                : kind === 'annotation-edited'
                  ? 'ANNOTATION_EDITED'
                  : kind === 'annotation-removed'
                    ? 'ANNOTATION_REMOVED'
                    : kind === 'annotation-approved'
                      ? 'ANNOTATION_APPROVED'
                      : 'ANNOTATION_REOPENED'
            deps.service.record(cwd, {
              type,
              actor,
              ref: {
                sessionId,
                packetId,
                rev,
                blockId,
                annotationId: typeof ev.annotationId === 'string' ? ev.annotationId : undefined,
              },
              payload: {},
            })
            break
          }

          case 'colophon-updated': {
            deps.service.record(cwd, {
              type: 'COLOPHON_UPDATED',
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                colophon:
                  ev.colophon === undefined ? 'off' : (ev.colophon as string | boolean | null),
                ...(typeof ev.title === 'string' ? { title: ev.title } : {}),
              },
            })
            break
          }

          case 'packet-updated':
          case 'review-mode-updated': {
            deps.service.record(cwd, {
              type: 'PACKET_UPDATED',
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                ...(typeof ev.title === 'string' ? { title: ev.title } : {}),
                ...(typeof ev.reviewMode === 'string' ? { reviewMode: ev.reviewMode } : {}),
                ...(typeof ev.locale === 'string' ? { locale: ev.locale } : {}),
              },
            })
            break
          }

          case 'sheet-updated': {
            deps.service.record(cwd, {
              type: 'SHEET_UPDATED',
              actor,
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId: typeof ev.sheetId === 'string' ? ev.sheetId : sheetId,
              },
              payload: {
                op: typeof ev.op === 'string' ? ev.op : 'sheet-update',
              },
            })
            break
          }

          case 'history-stepped': {
            deps.service.record(cwd, {
              type: 'HISTORY_STEPPED',
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                op: typeof ev.op === 'string' ? ev.op : 'undo',
                humanBlockIds:
                  typeof ev.humanBlockIds === 'string' ? ev.humanBlockIds : '',
                agentBlockIds:
                  typeof ev.agentBlockIds === 'string' ? ev.agentBlockIds : '',
              },
            })
            break
          }

          case 'asset-staged': {
            deps.service.record(cwd, {
              type: 'ASSET_STAGED',
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                ...(typeof ev.assetId === 'string' ? { assetId: ev.assetId } : {}),
              },
            })
            break
          }

          case 'document-exported': {
            if (!packetId) break
            const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(packetId)
            verifyPacketQuotes(cwd, packetId, rev ?? pkt?.rev, sessionId)
            recordPreflightDriftWarnings(
              cwd,
              packetId,
              rev ?? pkt?.rev,
              ev.preflightWarnings,
              sessionId,
            )
            recordExportReceipt({
              cwd,
              actor,
              packetId,
              rev: rev ?? pkt?.rev,
              colophon: ev.colophon ?? pkt?.colophon,
              format: typeof ev.format === 'string' ? ev.format : 'pdf',
              files: ev.files,
              preflightWarnings: ev.preflightWarnings,
              forced: ev.forced === true,
              sessionId,
            })
            break
          }

          default:
            break
        }
      } catch (err) {
        deps.onObserverError?.('ivory:galley-action', err)
      }
    },
  )

  // 4. Regisseur Guard Block observer (`'ivory:guard-blocked'`)
  const disposeGuardBlocked = registerGlobalListener(
    ctx,
    'ivory:guard-blocked',
    (ev: Record<string, unknown> | undefined) => {
      try {
        if (!ev || typeof ev !== 'object') return
        const cwd = typeof ev.cwd === 'string' && ev.cwd.trim() ? ev.cwd.trim() : ''
        if (!cwd) return
        deps.noteObservedCwd?.(cwd)

        const sessionId = typeof ev.sessionId === 'string' ? ev.sessionId : undefined
        const activePid = sessionId
          ? (deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? undefined)
          : undefined

        deps.service.record(cwd, {
          type: 'GUARD_BLOCKED',
          actor: 'system',
          ref: {
            sessionId,
            packetId: activePid,
          },
          payload: {
            code: typeof ev.code === 'string' ? ev.code : 'REGISSEUR_GUARD_DENIED',
            tool: typeof ev.tool === 'string' ? ev.tool : '',
            mode: typeof ev.mode === 'string' ? ev.mode : null,
          },
        })
      } catch (err) {
        deps.onObserverError?.('ivory:guard-blocked', err)
      }
    },
  )

  return () => {
    disposeGuardBlocked()
    disposeGalleyHttp()
    disposeAttachment()
    disposeToolsResult()
  }
}
