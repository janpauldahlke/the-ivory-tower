/**
 * Pure Redux Compliance Reducer (`morgueReducer`) & Deterministic Point-in-Time Replay.
 *
 * Kill Criterion #1 (Associativity & Purity Law):
 * - Zero I/O, zero `Date.now()`, zero randomness, zero in-place mutation.
 * - Folding `all` in one pass or splitting into `head` (`1..k`) then `tail` (`k+1..N`)
 *   produces `deepStrictEqual` `MorgueState` and `PacketComplianceProjection` byte-for-byte:
 *   `foldActions(all) === foldActions(tail, foldActions(head))`.
 */
import type {
  AdmittedAttachmentRecord,
  ColophonPolicy,
  ExportAuditRecord,
  MorgueAction,
  MorgueEnvelope,
  PacketComplianceProjection,
  ReplayOptions,
} from '../shared/types.ts'
import { normalizeColophonPolicy } from './canonical.ts'

export interface ProposalStateEntry {
  readonly status: 'pending' | 'accepted' | 'rejected'
  readonly op: string
  readonly blockId: string | null
}

export interface AnnotationStateEntry {
  readonly status: 'open' | 'approved'
  readonly approvedByHuman: boolean
}

export interface PacketReducerSlice {
  readonly packetId: string
  readonly title: string
  readonly latestRev: number
  readonly colophonPolicy: ColophonPolicy
  readonly actionCount: number
  /** Last direct editor of each block (`human` | `agent`). Never flipped by PROPOSAL_ACCEPTED. */
  readonly blockOwners: Readonly<Record<string, 'human' | 'agent'>>
  /** Blocks whose AI proposal was accepted by a human (tracked separately from authorship). */
  readonly humanAcceptedProposalBlocks: readonly string[]
  readonly proposals: Readonly<Record<string, ProposalStateEntry>>
  readonly annotations: Readonly<Record<string, AnnotationStateEntry>>
  readonly verifiedQuotes: number
  readonly adaptedQuotes: number
  readonly driftFlags: number
  readonly blockQuoteStatus: Readonly<Record<string, 'verified' | 'drift' | 'adapted'>>
  readonly exports: readonly ExportAuditRecord[]
}

export interface MorgueState {
  readonly replayedThroughSeq: number
  readonly totalActions: number
  readonly lastPacketId: string | null
  readonly packets: Readonly<Record<string, PacketReducerSlice>>
  readonly verifiedQuotesUnscoped: number
  readonly driftFlagsUnscoped: number
  readonly verifiedMissions: readonly string[]
  readonly admittedAttachments: readonly AdmittedAttachmentRecord[]
  readonly guardDenials: number
  readonly guardCodes: readonly string[]
}

export function initialMorgueState(): MorgueState {
  return {
    replayedThroughSeq: 0,
    totalActions: 0,
    lastPacketId: null,
    packets: {},
    verifiedQuotesUnscoped: 0,
    driftFlagsUnscoped: 0,
    verifiedMissions: [],
    admittedAttachments: [],
    guardDenials: 0,
    guardCodes: [],
  }
}

function createEmptyPacketSlice(packetId: string): PacketReducerSlice {
  return {
    packetId,
    title: 'Document',
    latestRev: 0,
    colophonPolicy: 'off',
    actionCount: 0,
    blockOwners: {},
    humanAcceptedProposalBlocks: [],
    proposals: {},
    annotations: {},
    verifiedQuotes: 0,
    adaptedQuotes: 0,
    driftFlags: 0,
    blockQuoteStatus: {},
    exports: [],
  }
}

function parseCsvIds(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function sortedRecord<T>(rec: Record<string, T>): Readonly<Record<string, T>> {
  const out: Record<string, T> = {}
  for (const k of Object.keys(rec).sort()) {
    out[k] = rec[k]!
  }
  return out
}

function uniqueSortedPush(list: readonly string[], item: string): readonly string[] {
  const trimmed = item.trim()
  if (!trimmed) return list
  if (list.includes(trimmed)) return list
  return [...list, trimmed].sort()
}

function countPendingProposals(proposals: Readonly<Record<string, ProposalStateEntry>>): number {
  let pending = 0
  for (const p of Object.values(proposals)) {
    if (p.status === 'pending') pending += 1
  }
  return pending
}

function countOpenAnnotations(annotations: Readonly<Record<string, AnnotationStateEntry>>): number {
  let open = 0
  for (const a of Object.values(annotations)) {
    if (a.status === 'open') open += 1
  }
  return open
}

function countActiveDriftBlocks(
  blockQuoteStatus: Readonly<Record<string, 'verified' | 'drift' | 'adapted'>>,
): number {
  let drift = 0
  for (const status of Object.values(blockQuoteStatus)) {
    if (status === 'drift') drift += 1
  }
  return drift
}

function reducePacketAction(slice: PacketReducerSlice, action: MorgueAction): PacketReducerSlice {
  const nextRev =
    typeof action.ref.rev === 'number' && action.ref.rev > slice.latestRev
      ? action.ref.rev
      : typeof action.payload.rev === 'number' && action.payload.rev > slice.latestRev
        ? action.payload.rev
        : slice.latestRev

  let title = slice.title
  if (typeof action.payload.title === 'string' && action.payload.title.trim()) {
    title = action.payload.title.trim()
  }

  let colophonPolicy = slice.colophonPolicy
  if ('colophon' in action.payload) {
    colophonPolicy = normalizeColophonPolicy(action.payload.colophon)
  } else if ('colophonPolicy' in action.payload) {
    colophonPolicy = normalizeColophonPolicy(action.payload.colophonPolicy)
  }

  const base: PacketReducerSlice = {
    ...slice,
    title,
    latestRev: nextRev,
    colophonPolicy,
    actionCount: slice.actionCount + 1,
  }

  switch (action.type) {
    case 'PACKET_OPENED':
    case 'HISTORY_STEPPED': {
      // HISTORY_STEPPED fully resyncs ownership after Undo/Redo; PACKET_OPENED merges.
      const owners: Record<string, 'human' | 'agent'> =
        action.type === 'HISTORY_STEPPED' ? {} : { ...base.blockOwners }
      for (const bid of parseCsvIds(action.payload.humanBlockIds)) {
        owners[bid] = 'human'
      }
      for (const bid of parseCsvIds(action.payload.agentBlockIds)) {
        owners[bid] = 'agent'
      }
      return {
        ...base,
        blockOwners: sortedRecord(owners),
      }
    }

    case 'PACKET_UPDATED':
    case 'SHEET_UPDATED':
    case 'ASSET_STAGED':
    case 'ANNOTATION_EDITED': {
      return base
    }

    case 'ANNOTATION_REMOVED': {
      const annId =
        action.ref.annotationId ??
        (typeof action.payload.annotationId === 'string' && action.payload.annotationId
          ? action.payload.annotationId
          : null)
      if (!annId) return base
      const annotations: Record<string, AnnotationStateEntry> = { ...base.annotations }
      delete annotations[annId]
      return {
        ...base,
        annotations: sortedRecord(annotations),
      }
    }

    case 'BLOCK_COMMITTED': {
      const owners: Record<string, 'human' | 'agent'> = { ...base.blockOwners }
      const quoteStatus: Record<string, 'verified' | 'drift' | 'adapted'> = {
        ...base.blockQuoteStatus,
      }
      const ownerRole: 'human' | 'agent' = action.actor === 'human' ? 'human' : 'agent'
      const op = typeof action.payload.op === 'string' ? action.payload.op : 'patch'
      let acceptedProps = [...base.humanAcceptedProposalBlocks]

      const removedIds = parseCsvIds(action.payload.removedBlockIds)
      for (const rid of removedIds) {
        delete owners[rid]
        delete quoteStatus[rid]
        acceptedProps = acceptedProps.filter((id) => id !== rid)
      }

      const committedIds = parseCsvIds(action.payload.committedBlockIds)
      for (const cid of committedIds) {
        owners[cid] = ownerRole
      }

      if (op === 'remove' && action.ref.blockId) {
        delete owners[action.ref.blockId]
        delete quoteStatus[action.ref.blockId]
        acceptedProps = acceptedProps.filter((id) => id !== action.ref.blockId)
      } else if (action.ref.blockId && committedIds.length === 0) {
        owners[action.ref.blockId] = ownerRole
      }

      return {
        ...base,
        blockOwners: sortedRecord(owners),
        blockQuoteStatus: sortedRecord(quoteStatus),
        humanAcceptedProposalBlocks: acceptedProps.sort(),
      }
    }

    case 'PROPOSAL_STAGED': {
      const propId =
        action.ref.proposalId ??
        (typeof action.payload.proposalId === 'string' && action.payload.proposalId
          ? action.payload.proposalId
          : `seq-${action.seq}`)
      const op = typeof action.payload.op === 'string' ? action.payload.op : 'patch'
      const targetBlockId =
        action.ref.blockId ??
        (typeof action.payload.targetBlockId === 'string' && action.payload.targetBlockId
          ? action.payload.targetBlockId
          : null)

      const proposals: Record<string, ProposalStateEntry> = {
        ...base.proposals,
        [propId]: {
          status: 'pending',
          op,
          blockId: targetBlockId,
        },
      }
      return {
        ...base,
        proposals: sortedRecord(proposals),
      }
    }

    case 'PROPOSAL_ACCEPTED': {
      const proposals: Record<string, ProposalStateEntry> = { ...base.proposals }
      const owners: Record<string, 'human' | 'agent'> = { ...base.blockOwners }
      const quoteStatus: Record<string, 'verified' | 'drift' | 'adapted'> = {
        ...base.blockQuoteStatus,
      }
      let acceptedProps = [...base.humanAcceptedProposalBlocks]

      const acceptedCsv = parseCsvIds(action.payload.acceptedProposalIds)
      const targetIds =
        acceptedCsv.length > 0
          ? acceptedCsv
          : [
              action.ref.proposalId ??
                (typeof action.payload.proposalId === 'string' && action.payload.proposalId
                  ? action.payload.proposalId
                  : `seq-${action.seq}`),
            ]

      for (const pid of targetIds) {
        const prev = proposals[pid]
        const op =
          prev?.op ?? (typeof action.payload.op === 'string' ? action.payload.op : 'patch')
        const blockId =
          action.ref.blockId ??
          prev?.blockId ??
          (typeof action.payload.targetBlockId === 'string' && action.payload.targetBlockId
            ? action.payload.targetBlockId
            : null)

        proposals[pid] = {
          status: 'accepted',
          op,
          blockId,
        }

        // P1-3: do NOT flip blockOwners to 'human' — accepted AI prose stays agent-authored.
        // Track acceptance separately under humanAcceptedProposalBlocks.
        if (op === 'remove' && blockId) {
          delete owners[blockId]
          delete quoteStatus[blockId]
          acceptedProps = acceptedProps.filter((id) => id !== blockId)
        } else if (blockId) {
          if (!acceptedProps.includes(blockId)) acceptedProps.push(blockId)
          // Ensure the block remains visible as agent-authored if ownership was unset
          if (!owners[blockId]) owners[blockId] = 'agent'
        }
      }

      return {
        ...base,
        proposals: sortedRecord(proposals),
        blockOwners: sortedRecord(owners),
        blockQuoteStatus: sortedRecord(quoteStatus),
        humanAcceptedProposalBlocks: acceptedProps.sort(),
      }
    }

    case 'PROPOSAL_REJECTED': {
      const propId =
        action.ref.proposalId ??
        (typeof action.payload.proposalId === 'string' && action.payload.proposalId
          ? action.payload.proposalId
          : `seq-${action.seq}`)
      const prev = base.proposals[propId]
      const proposals: Record<string, ProposalStateEntry> = {
        ...base.proposals,
        [propId]: {
          status: 'rejected',
          op: prev?.op ?? (typeof action.payload.op === 'string' ? action.payload.op : 'patch'),
          blockId: prev?.blockId ?? action.ref.blockId ?? null,
        },
      }
      return {
        ...base,
        proposals: sortedRecord(proposals),
      }
    }

    case 'ANNOTATION_ADDED': {
      const annId =
        action.ref.annotationId ??
        (typeof action.payload.annotationId === 'string' && action.payload.annotationId
          ? action.payload.annotationId
          : `seq-${action.seq}`)
      const annotations: Record<string, AnnotationStateEntry> = {
        ...base.annotations,
        [annId]: { status: 'open', approvedByHuman: false },
      }
      return {
        ...base,
        annotations: sortedRecord(annotations),
      }
    }

    case 'ANNOTATION_APPROVED': {
      const annId =
        action.ref.annotationId ??
        (typeof action.payload.annotationId === 'string' && action.payload.annotationId
          ? action.payload.annotationId
          : `seq-${action.seq}`)
      const prev = base.annotations[annId]
      const annotations: Record<string, AnnotationStateEntry> = {
        ...base.annotations,
        [annId]: {
          status: 'approved',
          approvedByHuman: action.actor === 'human' || Boolean(prev?.approvedByHuman),
        },
      }
      return {
        ...base,
        annotations: sortedRecord(annotations),
      }
    }

    case 'ANNOTATION_REOPENED': {
      const annId =
        action.ref.annotationId ??
        (typeof action.payload.annotationId === 'string' && action.payload.annotationId
          ? action.payload.annotationId
          : `seq-${action.seq}`)
      const prev = base.annotations[annId]
      const annotations: Record<string, AnnotationStateEntry> = {
        ...base.annotations,
        [annId]: {
          status: 'open',
          approvedByHuman: Boolean(prev?.approvedByHuman),
        },
      }
      return {
        ...base,
        annotations: sortedRecord(annotations),
      }
    }

    case 'QUOTE_VERIFIED': {
      const quoteStatus: Record<string, 'verified' | 'drift' | 'adapted'> = {
        ...base.blockQuoteStatus,
      }
      const code = typeof action.payload.code === 'string' ? action.payload.code : ''
      const mode = typeof action.payload.mode === 'string' ? action.payload.mode : ''
      const isAdapted =
        code === 'VERIFIED_ADAPTED' || mode === 'adapted' || mode === 'paraphrase'
      if (action.ref.blockId) {
        quoteStatus[action.ref.blockId] = isAdapted ? 'adapted' : 'verified'
      }
      return {
        ...base,
        verifiedQuotes: isAdapted ? base.verifiedQuotes : base.verifiedQuotes + 1,
        adaptedQuotes: isAdapted ? base.adaptedQuotes + 1 : base.adaptedQuotes,
        blockQuoteStatus: sortedRecord(quoteStatus),
      }
    }

    case 'QUOTE_DRIFT_FLAGGED': {
      const quoteStatus: Record<string, 'verified' | 'drift' | 'adapted'> = {
        ...base.blockQuoteStatus,
      }
      if (action.ref.blockId) {
        quoteStatus[action.ref.blockId] = 'drift'
      }
      return {
        ...base,
        driftFlags: base.driftFlags + 1,
        blockQuoteStatus: sortedRecord(quoteStatus),
      }
    }

    case 'COLOPHON_UPDATED': {
      return base
    }

    case 'DOCUMENT_EXPORTED': {
      const format = typeof action.payload.format === 'string' ? action.payload.format : 'pdf'
      const relPath =
        typeof action.payload.path === 'string'
          ? action.payload.path
          : `galley-exports/export.${format}`
      const fileSha256 =
        typeof action.payload.fileSha256 === 'string' ? action.payload.fileSha256 : ''
      const revAtExport =
        typeof action.ref.rev === 'number'
          ? action.ref.rev
          : typeof action.payload.revAtExport === 'number'
            ? action.payload.revAtExport
            : base.latestRev
      const colophonAtExport =
        'colophonAtExport' in action.payload
          ? normalizeColophonPolicy(action.payload.colophonAtExport)
          : base.colophonPolicy

      const preflightErrors =
        typeof action.payload.preflightErrors === 'number' ? action.payload.preflightErrors : 0
      const forcedBypass = action.payload.forced === true
      // P1-3: cleanReviewGate ONLY when human explicitly set eu-ai-reviewed AND gates are clear.
      const computedClean =
        colophonAtExport === 'eu-ai-reviewed' &&
        !forcedBypass &&
        preflightErrors === 0 &&
        countPendingProposals(base.proposals) === 0 &&
        countOpenAnnotations(base.annotations) === 0 &&
        countActiveDriftBlocks(base.blockQuoteStatus) === 0

      const exportEntry: ExportAuditRecord = {
        seq: action.seq,
        ts: action.ts,
        format,
        path: relPath,
        fileSha256,
        revAtExport,
        colophonAtExport,
        cleanReviewGate:
          typeof action.payload.cleanReviewGate === 'boolean'
            ? action.payload.cleanReviewGate && computedClean
            : computedClean,
      }

      return {
        ...base,
        exports: [...base.exports, exportEntry],
      }
    }

    default:
      return base
  }
}

/**
 * Pure Redux reducer `(state, action) => nextState`.
 */
export function morgueReducer(state: MorgueState, action: MorgueAction): MorgueState {
  const replayedThroughSeq = Math.max(state.replayedThroughSeq, action.seq)
  const totalActions = state.totalActions + 1

  const pid =
    typeof action.ref.packetId === 'string' && action.ref.packetId.trim()
      ? action.ref.packetId.trim()
      : null

  let packets = state.packets
  let lastPacketId = state.lastPacketId

  if (pid) {
    const existing = packets[pid] ?? createEmptyPacketSlice(pid)
    const updatedSlice = reducePacketAction(existing, action)
    packets = sortedRecord({
      ...packets,
      [pid]: updatedSlice,
    })
    lastPacketId = pid
  }

  let verifiedQuotesUnscoped = state.verifiedQuotesUnscoped
  let driftFlagsUnscoped = state.driftFlagsUnscoped
  let verifiedMissions = state.verifiedMissions
  let admittedAttachments = state.admittedAttachments
  let guardDenials = state.guardDenials
  let guardCodes = state.guardCodes

  if (!pid && action.type === 'QUOTE_VERIFIED') {
    verifiedQuotesUnscoped += 1
  } else if (!pid && action.type === 'QUOTE_DRIFT_FLAGGED') {
    driftFlagsUnscoped += 1
  }

  if (action.type === 'MISSION_VERIFIED') {
    const mid =
      action.ref.missionId ??
      (typeof action.payload.missionId === 'string' ? action.payload.missionId : '')
    if (mid) {
      verifiedMissions = uniqueSortedPush(verifiedMissions, mid)
    }
  }

  if (action.type === 'ATTACHMENT_ADMITTED') {
    const rec: AdmittedAttachmentRecord = {
      seq: action.seq,
      ts: action.ts,
      attachmentId:
        typeof action.payload.attachmentId === 'string' ? action.payload.attachmentId : '',
      filename:
        typeof action.payload.filename === 'string' ? action.payload.filename : 'attachment',
      kind: action.payload.kind === 'image' ? 'image' : 'file',
      ok: action.payload.ok !== false,
      sourceId:
        action.ref.sourceId ??
        (typeof action.payload.sourceId === 'string' && action.payload.sourceId
          ? action.payload.sourceId
          : null),
      sha256:
        typeof action.payload.sha256 === 'string' && action.payload.sha256
          ? action.payload.sha256
          : null,
    }
    admittedAttachments = [...admittedAttachments, rec]
  }

  if (action.type === 'GUARD_BLOCKED') {
    guardDenials += 1
    const code = typeof action.payload.code === 'string' ? action.payload.code : ''
    if (code) {
      guardCodes = uniqueSortedPush(guardCodes, code)
    }
  }

  return {
    replayedThroughSeq,
    totalActions,
    lastPacketId,
    packets,
    verifiedQuotesUnscoped,
    driftFlagsUnscoped,
    verifiedMissions,
    admittedAttachments,
    guardDenials,
    guardCodes,
  }
}

export function foldEnvelopes(
  envelopes: readonly MorgueEnvelope[],
  seed: MorgueState = initialMorgueState(),
): MorgueState {
  let state = seed
  for (const env of envelopes) {
    state = morgueReducer(state, env.action)
  }
  return state
}

export function projectPacketCompliance(
  state: MorgueState,
  packetId?: string,
): PacketComplianceProjection {
  const resolvedPid =
    packetId && packetId.trim() ? packetId.trim() : state.lastPacketId
  const slice = resolvedPid ? state.packets[resolvedPid] : undefined

  const humanBlocks: string[] = []
  const agentBlocks: string[] = []

  if (slice) {
    for (const [bid, owner] of Object.entries(slice.blockOwners)) {
      if (owner === 'human') humanBlocks.push(bid)
      else agentBlocks.push(bid)
    }
  }
  humanBlocks.sort()
  agentBlocks.sort()

  const humanAcceptedProposalBlocks = slice
    ? [...slice.humanAcceptedProposalBlocks].sort()
    : []

  const totalBlocks = humanBlocks.length + agentBlocks.length
  const humanAuthoredRatio =
    totalBlocks > 0
      ? Math.round((humanBlocks.length / totalBlocks) * 10000) / 10000
      : 0

  let staged = 0
  let acceptedByHuman = 0
  let rejectedByHuman = 0
  let pending = 0
  if (slice) {
    for (const p of Object.values(slice.proposals)) {
      staged += 1
      if (p.status === 'accepted') acceptedByHuman += 1
      else if (p.status === 'rejected') rejectedByHuman += 1
      else pending += 1
    }
  }

  let annAdded = 0
  let annApprovedByHuman = 0
  let annOpen = 0
  if (slice) {
    for (const a of Object.values(slice.annotations)) {
      annAdded += 1
      if (a.status === 'open') annOpen += 1
      else if (a.approvedByHuman) annApprovedByHuman += 1
    }
  }

  return {
    packetId: slice ? slice.packetId : (resolvedPid ?? null),
    title: slice ? slice.title : 'Untitled Course Ledger',
    latestRev: slice ? slice.latestRev : 0,
    colophonPolicy: slice ? slice.colophonPolicy : 'off',
    replayedThroughSeq: state.replayedThroughSeq,
    actionCount: slice ? slice.actionCount : state.totalActions,
    authorship: {
      humanBlocks,
      humanEditedBlocks: humanBlocks,
      humanAcceptedProposalBlocks,
      agentBlocks,
      humanAuthoredRatio,
    },
    proposalGate: {
      staged,
      acceptedByHuman,
      rejectedByHuman,
      pending,
    },
    editorialReview: {
      added: annAdded,
      approvedByHuman: annApprovedByHuman,
      open: annOpen,
    },
    sourceProvenance: {
      verifiedQuotes: (slice ? slice.verifiedQuotes : 0) + state.verifiedQuotesUnscoped,
      adaptedQuotes: slice ? slice.adaptedQuotes : 0,
      driftFlags: (slice ? slice.driftFlags : 0) + state.driftFlagsUnscoped,
      verifiedMissions: [...state.verifiedMissions],
      admittedAttachments: [...state.admittedAttachments],
    },
    safetyShield: {
      guardDenials: state.guardDenials,
      codes: [...state.guardCodes],
    },
    exports: slice ? [...slice.exports] : [],
  }
}

export function replayLedger(
  envelopes: readonly MorgueEnvelope[],
  opts?: ReplayOptions,
): PacketComplianceProjection {
  const upToSeq =
    typeof opts?.upToSeq === 'number' && Number.isFinite(opts.upToSeq)
      ? Math.floor(opts.upToSeq)
      : undefined
  const upToRev =
    typeof opts?.upToRev === 'number' && Number.isFinite(opts.upToRev)
      ? Math.floor(opts.upToRev)
      : undefined
  const targetPid = opts?.packetId?.trim() || undefined

  const filtered = envelopes.filter((env) => {
    if (upToSeq !== undefined && env.action.seq > upToSeq) return false
    if (upToRev !== undefined) {
      const evPid = env.action.ref.packetId
      const evRev =
        typeof env.action.ref.rev === 'number'
          ? env.action.ref.rev
          : typeof env.action.payload.rev === 'number'
            ? env.action.payload.rev
            : undefined
      if ((!targetPid || evPid === targetPid) && evRev !== undefined && evRev > upToRev) {
        return false
      }
    }
    return true
  })

  const finalState = foldEnvelopes(filtered, initialMorgueState())
  return projectPacketCompliance(finalState, targetPid)
}
