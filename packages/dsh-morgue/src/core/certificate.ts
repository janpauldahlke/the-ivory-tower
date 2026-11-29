/**
 * EU AI Act (Art. 50) & Editorial Provenance Audit Certificate Generator (EN / DE).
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

  const lines: string[] = []
  if (isDe) {
    lines.push(`# Prüf- und Herkunftsnachweis (Redaktionsarchiv / EU AI Act)`)
    lines.push('')
    lines.push(`- **Kurs / Arbeitsbereich:** \`${course}\``)
    lines.push(`- **Dokument-Mappe:** ${projection.title} (\`${projection.packetId ?? '—'}\`, Revision \`r${projection.latestRev}\`)`)
    lines.push(`- **Ausgestellt am (UTC):** \`${generatedAt}\``)
    lines.push(
      `- **SHA-256-Kettenintegrität:** ${
        chain.ok
          ? `VERIFIZIERT (${chain.entryCount} Einträge, Kopf-Hash \`${chain.headSha256}\`)`
          : `FEHLERHAFT ab Eintrag #${chain.brokenAtSeq} (${chain.reason})`
      }`,
    )
    lines.push(`- **Transparenz-Kolophon (EU AI Act Art. 50):** ${colophonLabel(projection.colophonPolicy, 'de')}`)
    lines.push('')
    lines.push('## 1. Urheberschaft & Menschliche Freigabe')
    lines.push(
      `- **Menschlich verfasste / freigegebene Blöcke (${projection.authorship.humanBlocks.length}):** ${
        projection.authorship.humanBlocks.length > 0 ? projection.authorship.humanBlocks.map((b) => `\`${b}\``).join(', ') : '—'
      }`,
    )
    lines.push(
      `- **KI-generierte Blöcke (${projection.authorship.agentBlocks.length}):** ${
        projection.authorship.agentBlocks.length > 0 ? projection.authorship.agentBlocks.map((b) => `\`${b}\``).join(', ') : '—'
      }`,
    )
    lines.push(`- **Menschlicher Urheberanteil:** \`${pct}%\``)
    lines.push(
      `- **Vorschlagsschranke (Proposal Gate):** \`${projection.proposalGate.staged}\` gestellt · \`${projection.proposalGate.acceptedByHuman}\` menschlich angenommen · \`${projection.proposalGate.rejectedByHuman}\` abgelehnt · \`${projection.proposalGate.pending}\` offen`,
    )
    lines.push(
      `- **Lektoratsnotizen (Margin Review):** \`${projection.editorialReview.added}\` angelegt · \`${projection.editorialReview.approvedByHuman}\` menschlich abgehakt · \`${projection.editorialReview.open}\` offen`,
    )
    lines.push('')
    lines.push('## 2. Quellen-, Medien- & Schutzprüfung')
    lines.push(
      `- **Kryptographische Zitatprüfungen (Fundus SHA-256):** \`${projection.sourceProvenance.verifiedQuotes}\` bestätigt · \`${projection.sourceProvenance.driftFlags}\` Abweichungshinweise`,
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
        projection.safetyShield.codes.length > 0 ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(', ')})` : ''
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
            ex.cleanReviewGate ? '✓ Sauber' : '⚠ Mit Hinweis'
          } | \`${ex.fileSha256 || '—'}\` |`,
        )
      }
    }
  } else {
    lines.push(`# Editorial Provenance & EU AI Act Compliance Certificate`)
    lines.push('')
    lines.push(`- **Course Workspace:** \`${course}\``)
    lines.push(`- **Document Packet:** ${projection.title} (\`${projection.packetId ?? '—'}\`, rev \`r${projection.latestRev}\`)`)
    lines.push(`- **Issued At (UTC):** \`${generatedAt}\``)
    lines.push(
      `- **SHA-256 Chain Integrity:** ${
        chain.ok
          ? `VERIFIED (${chain.entryCount} entries, head \`${chain.headSha256}\`)`
          : `BROKEN at seq #${chain.brokenAtSeq} (${chain.reason})`
      }`,
    )
    lines.push(`- **EU AI Act Art. 50 Colophon Policy:** ${colophonLabel(projection.colophonPolicy, 'en')}`)
    lines.push('')
    lines.push('## 1. Authorship & Human Oversight')
    lines.push(
      `- **Human-Authored / Accepted Blocks (${projection.authorship.humanBlocks.length}):** ${
        projection.authorship.humanBlocks.length > 0 ? projection.authorship.humanBlocks.map((b) => `\`${b}\``).join(', ') : '—'
      }`,
    )
    lines.push(
      `- **Agent-Authored Blocks (${projection.authorship.agentBlocks.length}):** ${
        projection.authorship.agentBlocks.length > 0 ? projection.authorship.agentBlocks.map((b) => `\`${b}\``).join(', ') : '—'
      }`,
    )
    lines.push(`- **Human Authorship Ratio:** \`${pct}%\``)
    lines.push(
      `- **Proposal Gate:** \`${projection.proposalGate.staged}\` staged · \`${projection.proposalGate.acceptedByHuman}\` accepted by human · \`${projection.proposalGate.rejectedByHuman}\` rejected · \`${projection.proposalGate.pending}\` pending`,
    )
    lines.push(
      `- **Editorial Margin Review:** \`${projection.editorialReview.added}\` added · \`${projection.editorialReview.approvedByHuman}\` approved by human · \`${projection.editorialReview.open}\` open`,
    )
    lines.push('')
    lines.push('## 2. Source Provenance & Safety Shield')
    lines.push(
      `- **Fundus SHA-256 Quote Checks:** \`${projection.sourceProvenance.verifiedQuotes}\` verified · \`${projection.sourceProvenance.driftFlags}\` drift flags`,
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
        projection.safetyShield.codes.length > 0 ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(', ')})` : ''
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
            ex.cleanReviewGate ? '✓ Clean' : '⚠ Flagged'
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
