/**
 * dsh-morgue — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import {
  API_ROUTES,
  GENESIS_HASH,
  MORGUE_ACTION_TYPES,
  PLUGIN,
  VERSION,
  type AdmittedAttachmentRecord,
  type ColophonPolicy,
  type ExportAuditRecord,
  type HealthProbe,
  type LedgerChainVerification,
  type MorgueAction,
  type MorgueActionDraft,
  type MorgueActionType,
  type MorgueActor,
  type MorgueAuditCertificate,
  type MorgueCausalRef,
  type MorgueEnvelope,
  type MorgueScalar,
  type MorgueServiceLike,
  type PacketComplianceProjection,
  type ReplayOptions,
  type StudioTailToolDescriptor,
  type StudioTailToolExecContext,
  type StudioTailToolPropertySchema,
  type StudioTailToolProvider,
  type StudioTailToolSchema,
  type StudioToolCategory,
} from '../shared/types.ts'

export {
  API_ROUTES,
  GENESIS_HASH,
  MORGUE_ACTION_TYPES,
  PLUGIN,
  VERSION,
}

export type {
  AdmittedAttachmentRecord,
  ColophonPolicy,
  ExportAuditRecord,
  HealthProbe,
  LedgerChainVerification,
  MorgueAction,
  MorgueActionDraft,
  MorgueActionType,
  MorgueActor,
  MorgueAuditCertificate,
  MorgueCausalRef,
  MorgueEnvelope,
  MorgueScalar,
  MorgueServiceLike,
  PacketComplianceProjection,
  ReplayOptions,
  StudioTailToolDescriptor,
  StudioTailToolExecContext,
  StudioTailToolPropertySchema,
  StudioTailToolProvider,
  StudioTailToolSchema,
  StudioToolCategory,
}

export {
  canonicalJson,
  computeEntrySha256,
  normalizeColophonPolicy,
  sanitizeCausalRef,
  sanitizeCourseSlug,
  sanitizeFilenameOnly,
  sanitizeScalarPayload,
  sanitizeStringToken,
  sha256Hex,
} from './canonical.ts'

import { getRecoveredTornCount } from './ledger.ts'

export {
  appendAction,
  getRecoveredTornCount,
  readLedgerFromDisk,
  recoverTornTail,
  resolveSafeMorgueCwd,
  verifyCourseLedger,
  verifyLedgerChain,
  __resetRecoveredTornCountForTests,
  type ReadLedgerDiskResult,
  type SafeMorguePathResult,
} from './ledger.ts'

export {
  foldEnvelopes,
  initialMorgueState,
  morgueReducer,
  projectPacketCompliance,
  replayLedger,
  type AnnotationStateEntry,
  type MorgueState,
  type PacketReducerSlice,
  type ProposalStateEntry,
} from './reducer.ts'

export {
  buildAuditCertificate,
  formatCertificateMarkdown,
} from './certificate.ts'

export function probeHealth(): HealthProbe {
  return {
    ok: true,
    plugin: PLUGIN,
    version: VERSION,
    recoveredTornCount: getRecoveredTornCount(),
  }
}
