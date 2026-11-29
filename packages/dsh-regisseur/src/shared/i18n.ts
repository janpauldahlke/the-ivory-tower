/**
 * Complete EN + DE UI dictionary for `dsh-regisseur` with 100% key parity.
 */

export type RegisseurLocale = 'en' | 'de'

export const EN_MESSAGES = Object.freeze({
  modePlan: 'Plan',
  modeBuild: 'Write',
  modeReview: 'Review (Proofread)',
  modePlanHint: 'Brainstorm, search & outline (blocks document & plate edits)',
  modeBuildHint: 'Free co-authoring across search, document blocks & plates',
  modeReviewHint: 'Read-only review & margin notes (proofreading) without modifying content',
  lockAuto: 'Auto',
  lockAutoHint: 'Agent may shift posture automatically when asked',
  lockPinned: '🔒 Pinned',
  lockPinnedHint: 'Pinned by you — click to unlock Auto',
  briefBadge: 'Brief',
  briefEmptyGoal: 'Studio Brief saved',
  briefToggleHint: 'Toggle Studio Brief card',
  briefGoal: 'Goal',
  briefAudience: 'Audience',
  briefConstraints: 'Constraints',
  briefDecisions: 'Decisions',
  briefRefs: 'Pinned Refs',
  briefOpenQuestions: 'Open Questions',
  briefClose: 'Close brief',
  busyHint: 'Turn in progress — posture locked until turn completes',
})

export type RegisseurMessageKey = keyof typeof EN_MESSAGES

export const DE_MESSAGES: Readonly<Record<RegisseurMessageKey, string>> = Object.freeze({
  modePlan: 'Planen',
  modeBuild: 'Schreiben',
  modeReview: 'Prüfen (Lektorat)',
  modePlanHint: 'Ideen sammeln, recherchieren & gliedern (blockiert Dokument- & Tafel-Edits)',
  modeBuildHint: 'Freies Schreiben & Co-Authoring über Quellen, Blöcke & Bildtafeln',
  modeReviewHint: 'Prüfen / Lektorat & Randnotizen ohne Inhaltsänderung',
  lockAuto: 'Auto',
  lockAutoHint: 'Agent darf Arbeitsmodus bei Bedarf automatisch wechseln',
  lockPinned: '🔒 Fixiert',
  lockPinnedHint: 'Manuell fixiert — klicken für Auto-Freigabe',
  briefBadge: 'Notiz',
  briefEmptyGoal: 'Studio-Notiz gespeichert',
  briefToggleHint: 'Studio-Notiz ein-/ausblenden',
  briefGoal: 'Ziel',
  briefAudience: 'Zielgruppe',
  briefConstraints: 'Vorgaben',
  briefDecisions: 'Entscheidungen',
  briefRefs: 'Referenzen',
  briefOpenQuestions: 'Offene Fragen',
  briefClose: 'Notiz schließen',
  busyHint: 'Antwort läuft — Modus bis Rundenende gesperrt',
})

export function normalizeLocale(raw: unknown): RegisseurLocale {
  if (typeof raw !== 'string') return 'en'
  const lower = raw.trim().toLowerCase()
  return lower === 'de' || lower.startsWith('de-') || lower.startsWith('de_') ? 'de' : 'en'
}

export function translate(locale: RegisseurLocale, key: RegisseurMessageKey): string {
  const dict = locale === 'de' ? DE_MESSAGES : EN_MESSAGES
  return dict[key] ?? EN_MESSAGES[key]
}
