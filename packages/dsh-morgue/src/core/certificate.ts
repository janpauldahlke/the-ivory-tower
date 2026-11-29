/**
 * Editorial Activity & Provenance Log generator (EN / DE).
 * Honest local course journal — not an external notarization / compliance certificate.
 */
import type {
  LedgerChainVerification,
  MorgueAuditCertificate,
  MorgueEnvelope,
  PacketComplianceProjection,
  ReplayOptions,
} from '../shared/types.ts'
import { sanitizeCourseSlug } from './canonical.ts'
import { resolveSafeMorgueCwd, verifyLedgerChain } from './ledger.ts'
import { replayLedger } from './reducer.ts'

function colophonLabel(policy: PacketComplianceProjection['colophonPolicy'], locale: 'de' | 'en'): string {
  if (locale === 'de') {
    switch (policy) {
      case 'eu-ai-reviewed':
        return 'EU AI Act: KI-gestützt erstellt & redaktionell geprüft (`eu-ai-reviewed`)'
      case 'eu-ai-draft':
        return 'EU AI Act: Ungeprüfter KI-Entwurf (`eu-ai-draft`)'
      case 'custom':
        return 'Benutzerdefinierter Kolophon-Hinweis (`custom`)'
      case 'off':
        return 'Deaktiviert (`off`)'
    }
  }
  switch (policy) {
    case 'eu-ai-reviewed':
      return 'EU AI Act: AI-assisted & human-reviewed (`eu-ai-reviewed`)'
    case 'eu-ai-draft':
      return 'EU AI Act: Unreviewed AI draft (`eu-ai-draft`)'
    case 'custom':
      return 'Custom colophon disclosure (`custom`)'
    case 'off':
      return 'Disabled (`off`)'
  }
}

function formatBlockList(ids: readonly string[]): string {
  return ids.length > 0 ? ids.map((b) => `\`${b}\``).join(', ') : '—'
}

export function formatCertificateMarkdown(
  input: {
    readonly generatedAt: string
    readonly course: string
    readonly chain: LedgerChainVerification
    readonly projection: PacketComplianceProjection
  },
  locale: 'de' | 'en' = 'de',
): string {
  const { generatedAt, course, chain, projection } = input
  const pct = Math.round(projection.authorship.humanAuthoredRatio * 100)
  const isDe = locale === 'de'
  const humanEdited =
    projection.authorship.humanEditedBlocks ?? projection.authorship.humanBlocks
  const acceptedProps = projection.authorship.humanAcceptedProposalBlocks ?? []
  const adaptedQuotes = projection.sourceProvenance.adaptedQuotes ?? 0

  const lines: string[] = []
  if (isDe) {
    lines.push(`# Bearbeitungs- und Herkunftsprotokoll (Lokales Redaktionsjournal)`)
    lines.push('')
    lines.push(`- **Kurs / Arbeitsbereich:** \`${course}\``)
    lines.push(
      `- **Dokument-Mappe:** ${projection.title} (\`${projection.packetId ?? '—'}\`, Revision \`r${projection.latestRev}\`)`,
    )
    lines.push(`- **Ausgestellt am (UTC):** \`${generatedAt}\``)
    lines.push(
      `- **Prüfsummenkette (lokal):** ${
        chain.ok
          ? `KONSISTENT (${chain.entryCount} Einträge, Kopf-Prüfsumme \`${chain.headSha256}\`)`
          : `FEHLERHAFT ab Eintrag #${chain.brokenAtSeq} (${chain.reason})`
      } — prüft lokale Log-Konsistenz, keine externe Beglaubigung.`,
    )
    lines.push(`- **Transparenz-Kolophon (EU AI Act Art. 50):** ${colophonLabel(projection.colophonPolicy, 'de')}`)
    lines.push('')
    lines.push('## 1. Urheberschaft & Menschliche Freigabe')
    lines.push(
      `- **Zuletzt menschlich bearbeitete Blöcke (${humanEdited.length}):** ${formatBlockList(humanEdited)}`,
    )
    lines.push(
      `- **Vom Menschen freigegebene KI-Vorschläge (${acceptedProps.length}):** ${formatBlockList(acceptedProps)}`,
    )
    lines.push(
      `- **KI-generierte Blöcke (${projection.authorship.agentBlocks.length}):** ${formatBlockList(projection.authorship.agentBlocks)}`,
    )
    lines.push(`- **Anteil zuletzt menschlich bearbeiteter Blöcke:** \`${pct}%\``)
    lines.push(
      `- **Vorschlagsschranke (Proposal Gate):** \`${projection.proposalGate.staged}\` gestellt · \`${projection.proposalGate.acceptedByHuman}\` menschlich angenommen · \`${projection.proposalGate.rejectedByHuman}\` abgelehnt · \`${projection.proposalGate.pending}\` offen`,
    )
    lines.push(
      `- **Lektoratsnotizen (Margin Review):** \`${projection.editorialReview.added}\` angelegt · \`${projection.editorialReview.approvedByHuman}\` menschlich abgehakt · \`${projection.editorialReview.open}\` offen`,
    )
    lines.push('')
    lines.push('## 2. Quellen-, Medien- & Schutzprüfung')
    lines.push(
      `- **Kryptographische Zitatprüfungen (Fundus SHA-256):** \`${projection.sourceProvenance.verifiedQuotes}\` exakt/excerpt bestätigt · \`${adaptedQuotes}\` angepasst/paraphrasiert · \`${projection.sourceProvenance.driftFlags}\` Abweichungshinweise`,
    )
    lines.push(
      `- **Geprüfte Web-Recherchen:** ${
        projection.sourceProvenance.verifiedMissions.length > 0
          ? projection.sourceProvenance.verifiedMissions.map((m) => `\`${m}\``).join(', ')
          : '—'
      }`,
    )
    lines.push(
      `- **Aufgenommene Nutzerdateien:** \`${projection.sourceProvenance.admittedAttachments.length}\``,
    )
    lines.push(
      `- **Regisseur-Schutzschranke:** \`${projection.safetyShield.guardDenials}\` blockierte Eingriffe${
        projection.safetyShield.codes.length > 0
          ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(', ')})`
          : ''
      }`,
    )
    lines.push('')
    lines.push('## 3. Exportierte Ausgabedateien (SHA-256)')
    if (projection.exports.length === 0) {
      lines.push('_Noch keine Dateiexporte in diesem Revisionslauf protokolliert._')
    } else {
      lines.push('| Nr. | Format | Datei | Revision | Freigabe-Gate | Datei-SHA-256 |')
      lines.push('|---:|---|---|---:|---|---|')
      for (const ex of projection.exports) {
        lines.push(
          `| \`#${ex.seq}\` | \`${ex.format.toUpperCase()}\` | \`${ex.path}\` | \`r${ex.revAtExport}\` | ${
            ex.cleanReviewGate ? '✓ Geprüft' : '⚠ Entwurf / ungeprüft'
          } | \`${ex.fileSha256 || '—'}\` |`,
        )
      }
    }
  } else {
    lines.push(`# Editorial Activity & Provenance Log (Local Course Journal)`)
    lines.push('')
    lines.push(`- **Course Workspace:** \`${course}\``)
    lines.push(
      `- **Document Packet:** ${projection.title} (\`${projection.packetId ?? '—'}\`, rev \`r${projection.latestRev}\`)`,
    )
    lines.push(`- **Issued At (UTC):** \`${generatedAt}\``)
    lines.push(
      `- **Local Checksum Chain:** ${
        chain.ok
          ? `CONSISTENT (${chain.entryCount} entries, head checksum \`${chain.headSha256}\`)`
          : `BROKEN at seq #${chain.brokenAtSeq} (${chain.reason})`
      } — verifies local log consistency, not external notarization.`,
    )
    lines.push(`- **EU AI Act Art. 50 Colophon Policy:** ${colophonLabel(projection.colophonPolicy, 'en')}`)
    lines.push('')
    lines.push('## 1. Authorship & Human Oversight')
    lines.push(
      `- **Blocks last edited by human (${humanEdited.length}):** ${formatBlockList(humanEdited)}`,
    )
    lines.push(
      `- **Human-accepted AI proposals (${acceptedProps.length}):** ${formatBlockList(acceptedProps)}`,
    )
    lines.push(
      `- **Agent-Authored Blocks (${projection.authorship.agentBlocks.length}):** ${formatBlockList(projection.authorship.agentBlocks)}`,
    )
    lines.push(`- **Last-Edited-by-Human Ratio:** \`${pct}%\``)
    lines.push(
      `- **Proposal Gate:** \`${projection.proposalGate.staged}\` staged · \`${projection.proposalGate.acceptedByHuman}\` accepted by human · \`${projection.proposalGate.rejectedByHuman}\` rejected · \`${projection.proposalGate.pending}\` pending`,
    )
    lines.push(
      `- **Editorial Margin Review:** \`${projection.editorialReview.added}\` added · \`${projection.editorialReview.approvedByHuman}\` approved by human · \`${projection.editorialReview.open}\` open`,
    )
    lines.push('')
    lines.push('## 2. Source Provenance & Safety Shield')
    lines.push(
      `- **Fundus SHA-256 Quote Checks:** \`${projection.sourceProvenance.verifiedQuotes}\` exact/excerpt verified · \`${adaptedQuotes}\` adapted/paraphrased · \`${projection.sourceProvenance.driftFlags}\` drift flags`,
    )
    lines.push(
      `- **Verified Web Missions:** ${
        projection.sourceProvenance.verifiedMissions.length > 0
          ? projection.sourceProvenance.verifiedMissions.map((m) => `\`${m}\``).join(', ')
          : '—'
      }`,
    )
    lines.push(
      `- **Admitted User Attachments:** \`${projection.sourceProvenance.admittedAttachments.length}\``,
    )
    lines.push(
      `- **Regisseur Safety Shield:** \`${projection.safetyShield.guardDenials}\` guard blocks${
        projection.safetyShield.codes.length > 0
          ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(', ')})`
          : ''
      }`,
    )
    lines.push('')
    lines.push('## 3. Exported Deliverables (SHA-256)')
    if (projection.exports.length === 0) {
      lines.push('_No exported deliverable files recorded yet._')
    } else {
      lines.push('| Seq | Format | Path | Rev | Review Gate | File SHA-256 |')
      lines.push('|---:|---|---|---:|---|---|')
      for (const ex of projection.exports) {
        lines.push(
          `| \`#${ex.seq}\` | \`${ex.format.toUpperCase()}\` | \`${ex.path}\` | \`r${ex.revAtExport}\` | ${
            ex.cleanReviewGate ? '✓ Reviewed' : '⚠ Draft / unreviewed'
          } | \`${ex.fileSha256 || '—'}\` |`,
        )
      }
    }
  }

  lines.push('')
  return lines.join('\n')
}

export function buildAuditCertificate(input: {
  readonly cwd: string
  readonly envelopes: readonly MorgueEnvelope[]
  readonly chainOverride?: LedgerChainVerification
  readonly opts?: ReplayOptions & { readonly locale?: 'de' | 'en'; readonly now?: string }
}): MorgueAuditCertificate {
  const safe = resolveSafeMorgueCwd(input.cwd)
  const course = sanitizeCourseSlug(input.cwd)
  const ledgerPath = safe.ok ? '.dsh/morgue/ledger.jsonl' : ''
  const chain = input.chainOverride ?? verifyLedgerChain(input.envelopes)
  const projection = replayLedger(input.envelopes, input.opts)
  const locale = input.opts?.locale ?? 'de'
  const generatedAt = input.opts?.now ?? new Date().toISOString()

  const markdown = formatCertificateMarkdown(
    {
      generatedAt,
      course,
      chain,
      projection,
    },
    locale,
  )

  return {
    schemaVersion: 'morgue-certificate/v1',
    generatedAt,
    course,
    ledgerPath,
    chain,
    projection,
    markdown,
  }
}
