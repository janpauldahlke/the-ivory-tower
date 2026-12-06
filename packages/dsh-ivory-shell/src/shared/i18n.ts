/**
 * Complete EN & DE client dictionaries and interpolation helpers for `dsh-ivory-shell`.
 * Key parity between `IVORY_MESSAGES.en` and `IVORY_MESSAGES.de` is enforced by TypeScript and unit tests.
 */
import type { DocumentStatusDot, LocalizedText } from './types.ts'

export type IvoryLocale = 'en' | 'de'

export const EN_MESSAGES = Object.freeze({
  // Shelf header & courses
  coursesLabel: 'Courses',
  newCourseButton: '+ New course',
  newCoursePlaceholder: 'Course title…',
  createCourseAction: 'Create',
  cancelAction: 'Cancel',
  newSessionButton: '+ New',
  documentsHeading: 'DOCUMENTS',
  conversationsHeading: 'CONVERSATIONS',
  sourcesHeading: 'SOURCES',
  unitPlanHeading: 'UNIT PLAN',
  companionHeading: 'STUDIO',
  noDocumentsYet: 'No documents yet',
  noConversationsYet: 'No conversations yet',
  untitledConversation: 'New conversation',
  externalWorkspaceBadge: 'External folder',
  expandShelfLabel: 'Open studio shelf',
  openFolderTooltip: 'Open exports folder',

  // Turn-Busy & Read-Anywhere Single-Flight Lock
  turnBusyPill: 'Working… · Chats open to read',
  turnBusyBackgroundPill: 'Working in background · Jump to active',
  turnBusyTooltip:
    'You can browse other conversations freely; starting new turns is paused until the active turn finishes or is stopped.',
  readOnlyWhileBusyBanner: 'Another conversation is running — read-only until it finishes.',
  jumpToActiveAction: 'Jump to active',

  // Paper Start Desk
  startDeskEyebrow: 'Studio Desk',
  startDeskHeading: 'Start a new piece',
  startDeskSubheading: 'Draft, verify, and typeset structured documents in {course}.',
  continueHeading: 'Continue',
  filterPlaceholder: 'Filter documents or templates…',
  noMatchingItems: 'No matching templates or documents.',
  openWorkbenchAction: 'Open workbench',

  // Staged Review Banner
  stagedBannerSingle: 'Nothing was overwritten. 1 draft awaits your hand.',
  stagedBannerPlural: 'Nothing was overwritten. {count} drafts await your hand.',
  stagedBannerChanges: 'Nothing was overwritten. {count} staged changes await your review.',
  reviewAction: 'Review',

  // Quiet Status Bar & Document Dots
  statusReady: 'Ready',
  statusWorking: 'Working…',
  statusStagedCount: '{count} staged',
  statusStale: 'stale',
  statusClean: 'clean',
  statusDraft: 'draft',
  statusPages: '{pages}pp',
  generalCourseTitle: 'General',
  stageWebMission: '🔍 Web Mission · #{step}',
  stageFundus: '🏛️ Fundus · #{step}',
  stagePlates: '📐 Plates · "{label}"',
  stageGalley: '📄 Galley · #{step}',
  followLabel: '👁️ Follow',
  followTooltip: 'Auto-follow active studio organ in right sidebar (pauses if you click a tab manually)',

  // Report issue & UI scale
  reportIssueLabel: 'Report issue',
  reportIssueTooltip: 'Write a diagnostic bundle for Jan',
  reportIssueTitle: 'Report an issue',
  reportIssueTitleField: 'Title',
  reportIssueNoteField: 'What happened?',
  reportIssueStepsField: 'Steps to reproduce (optional)',
  reportIssueAttachScreenshot: 'Attach screenshot',
  reportIssueSubmit: 'Send report',
  reportIssueCancel: 'Cancel',
  reportIssueWorking: 'Writing…',
  reportIssueDone: 'Diagnostic bundle saved under Courses/_diagnostics.',
  uiScaleLabel: 'Aa',
  uiScaleTooltip: 'Interface scale',
  paperFocusLabel: 'Full',
  paperSplitLabel: 'Split View',
  paperFocusTooltip: 'Full-width paper workbench',
  layout70Tooltip: 'Wide workbench (70%) + compact chat (30%)',
  layout50Tooltip: 'Balanced split (50% workbench / 50% chat)',
  organGalleyLabel: 'Galley',
  organFundusLabel: 'Fundus',
  organPlatesLabel: 'Plates',
  organChangedTooltip: 'Updated by assistant — click to view',
} as const)

export type IvoryMessageKey = keyof typeof EN_MESSAGES
export type IvoryDictionary = { readonly [K in IvoryMessageKey]: string }

export const DE_MESSAGES: IvoryDictionary = Object.freeze({
  // Shelf header & courses
  coursesLabel: 'Kurse',
  newCourseButton: '+ Neuer Kurs',
  newCoursePlaceholder: 'Kurstitel…',
  createCourseAction: 'Anlegen',
  cancelAction: 'Abbrechen',
  newSessionButton: '+ Neu',
  documentsHeading: 'DOKUMENTE',
  conversationsHeading: 'GESPRÄCHE',
  sourcesHeading: 'QUELLEN',
  unitPlanHeading: 'REIHENPLAN',
  companionHeading: 'STUDIO',
  noDocumentsYet: 'Noch keine Dokumente',
  noConversationsYet: 'Noch keine Gespräche',
  untitledConversation: 'Neues Gespräch',
  externalWorkspaceBadge: 'Externer Ordner',
  expandShelfLabel: 'Studio-Regal öffnen',
  openFolderTooltip: 'Export-Ordner öffnen',

  // Turn-Busy & Read-Anywhere Single-Flight Lock
  turnBusyPill: 'Arbeitet… · Gespräche frei lesbar',
  turnBusyBackgroundPill: 'Läuft im Hintergrund · Zum aktiven Gespräch',
  turnBusyTooltip:
    'Du kannst andere Gespräche frei lesen; neue Anfragen pausieren, bis die laufende Antwort fertig oder gestoppt ist.',
  readOnlyWhileBusyBanner:
    'Ein anderes Gespräch arbeitet gerade — schreibgeschützt bis zum Abschluss.',
  jumpToActiveAction: 'Zum aktiven',

  // Paper Start Desk
  startDeskEyebrow: 'Studio-Schreibtisch',
  startDeskHeading: 'Neues Vorhaben starten',
  startDeskSubheading: 'Entwirf, prüfe und setze strukturierte Dokumente in {course}.',
  continueHeading: 'Weiterarbeiten',
  filterPlaceholder: 'Dokumente oder Vorlagen filtern…',
  noMatchingItems: 'Keine passenden Vorlagen oder Dokumente.',
  openWorkbenchAction: 'Werkbank öffnen',

  // Staged Review Banner
  stagedBannerSingle: 'Nichts wurde überschrieben. 1 Entwurf wartet auf deine Prüfung.',
  stagedBannerPlural: 'Nichts wurde überschrieben. {count} Entwürfe warten auf deine Prüfung.',
  stagedBannerChanges: 'Nichts wurde überschrieben. {count} Entwürfe warten auf deine Prüfung.',
  reviewAction: 'Prüfen',

  // Quiet Status Bar & Document Dots
  statusReady: 'Bereit',
  statusWorking: 'Arbeitet…',
  statusStagedCount: '{count} offen',
  statusStale: 'veraltet',
  statusClean: 'geprüft',
  statusDraft: 'Entwurf',
  statusPages: '{pages} S.',
  generalCourseTitle: 'Allgemein',
  stageWebMission: '🔍 Web-Recherche · #{step}',
  stageFundus: '🏛️ Fundus · #{step}',
  stagePlates: '📐 Bildtafeln · "{label}"',
  stageGalley: '📄 Galley · #{step}',
  followLabel: '👁️ Folgen',
  followTooltip: 'Aktives Studio-Werkzeug rechts automatisch öffnen (pausiert bei manuellem Tab-Klick)',

  // Report issue & UI scale
  reportIssueLabel: 'Problem melden',
  reportIssueTooltip: 'Diagnostik-Paket für Jan schreiben',
  reportIssueTitle: 'Problem melden',
  reportIssueTitleField: 'Titel',
  reportIssueNoteField: 'Was ist passiert?',
  reportIssueStepsField: 'Schritte zur Reproduktion (optional)',
  reportIssueAttachScreenshot: 'Bildschirmfoto anhängen',
  reportIssueSubmit: 'Bericht senden',
  reportIssueCancel: 'Abbrechen',
  reportIssueWorking: 'Schreibt…',
  reportIssueDone: 'Diagnostik-Paket unter Courses/_diagnostics gespeichert.',
  uiScaleLabel: 'Aa',
  uiScaleTooltip: 'Oberflächengröße',
  paperFocusLabel: 'Vollbild',
  paperSplitLabel: 'Geteilt',
  paperFocusTooltip: 'Setzerei auf volle Breite erweitern',
  layout70Tooltip: 'Breite Setzerei (70 %) + kompakter Chat (30 %)',
  layout50Tooltip: 'Ausgeglichen (50 % Setzerei / 50 % Chat)',
  organGalleyLabel: 'Setzerei',
  organFundusLabel: 'Fundus',
  organPlatesLabel: 'Bildtafeln',
  organChangedTooltip: 'Änderungen vorhanden — klicken zum Anzeigen',
})

export const IVORY_MESSAGES: Readonly<Record<IvoryLocale, IvoryDictionary>> = Object.freeze({
  en: EN_MESSAGES,
  de: DE_MESSAGES,
})

export const STATUS_DOT_GLYPHS: Readonly<Record<DocumentStatusDot, string>> = Object.freeze({
  draft: '○',
  staged: '◐',
  clean: '●',
  stale: '▲',
})

export function normalizeLocale(raw: string | undefined | null): IvoryLocale {
  if (typeof raw === 'string' && raw.trim().toLowerCase().startsWith('de')) {
    return 'de'
  }
  return 'en'
}

export function formatMessage(
  template: string,
  vars?: Readonly<Record<string, string | number>>,
): string {
  if (!vars) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const val = vars[key]
    return val === undefined ? match : String(val)
  })
}

export function translate(
  locale: IvoryLocale,
  key: IvoryMessageKey,
  vars?: Readonly<Record<string, string | number>>,
): string {
  const dict = IVORY_MESSAGES[locale] ?? IVORY_MESSAGES.en
  const raw = dict[key] ?? IVORY_MESSAGES.en[key]
  return formatMessage(raw, vars)
}

export function pickLocalized(text: LocalizedText, locale: IvoryLocale): string {
  if (locale === 'de' && typeof text.de === 'string' && text.de.trim().length > 0) {
    return text.de
  }
  return text.en
}
