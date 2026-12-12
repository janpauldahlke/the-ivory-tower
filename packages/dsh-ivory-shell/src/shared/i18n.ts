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
  reportIssueClose: 'Close',
  reportIssueWorking: 'Writing…',
  reportIssueDone: 'Diagnostic bundle saved under Courses/_diagnostics.',
  reportIssueBundleLabel: 'Saved folder',
  reportIssueOpenGithub: 'Open GitHub Issue',
  reportIssueSendEmail: 'Send via Email',
  reportIssueCopyText: 'Copy report',
  reportIssueCopied: 'Copied ✓',
  reportIssueEmailHint: 'Webmail? Copy and paste to {email}.',
  reportIssueOpenFolder: 'Open Report Folder',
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

  // Studio Leaves health branch drawer
  leavesButtonLabel: 'Leaves',
  leavesButtonTooltip: 'Studio module health & runtime focus controls',
  leavesDrawerTitle: 'Studio Leaves',
  leavesDrawerSubtitle: 'Live module health and soft runtime controls',
  leavesRefreshAction: 'Refresh',
  leavesRefreshingLabel: 'Checking…',
  leavesCloseAction: 'Close',
  leavesGroupSpine: 'Core Spine',
  leavesGroupSpineLocked: 'Core Spine · Locked ON',
  leavesGroupLeaf: 'Optional Leaves',
  leavesGroupLeafSingle: 'Optional Leaf',
  leavesStatusHealthy: 'Healthy',
  leavesStatusDegraded: 'Degraded',
  leavesStatusFault: 'Fault',
  leavesStatusPaused: 'Off',
  leavesStatusSilent: 'Active (background)',
  leavesStatusChecking: 'Checking…',
  leavesVersionLabel: 'Version',
  leavesObserverErrorsLabel: 'Observer errors',
  leavesLastErrorLabel: 'Last observer error',
  leavesControlLabel: 'Runtime mode',
  leavesOpenTabAction: 'Open',
  leavesSelectPrompt: 'Select any node on the branch to inspect details.',
  leavesSummaryHealthy: '{healthy}/{total} active',
  leafIvoryShell: 'Ivory Shell',
  leafRegisseur: 'Regisseur',
  leafGalley: 'Galley',
  leafFundus: 'Fundus',
  leafPlates: 'Plates',
  leafMorgue: 'Morgue',
  leafEcho: 'Echo',
  leafCachePilot: 'Cache Pilot',
  leafDescIvoryShell: 'Paper workspace, course shelf, start desk, and local issue reporting.',
  leafDescRegisseur: 'Switches between Plan, Build, and Review while keeping your workspace tidy.',
  leafDescGalley: 'Live page editor that protects your edits and exports clean PDF and Word files.',
  leafDescFundus: 'Your local library of documents and images with word-for-word quote checking.',
  leafDescPlates: 'Creates clean, printable timelines, charts, diagrams, and exercises.',
  leafDescMorgue:
    'Keeps a local change and source history to help you document human review and EU AI Act transparency. Turn off anytime for personal or creative projects.',
  leafDescEcho: 'Remembers your preferred course style and habits across sessions (optional).',
  leafDescCachePilot: 'Keeps long sessions responsive and cost-efficient in the background.',
  leafControlOff: 'Off',
  leafControlOn: 'On',
  leafControlCourseOnly: 'Course only',
  leafControlFull: 'Full',
  leafControlHeadless: 'Background',
  leafControlPill: 'Chat pill',
  leavesCheckUpdatesAction: 'Check for updates',
  leavesUpdateChecking: 'Checking…',
  leavesUpdateUpToDate: 'Up to date',
  leavesUpdateAvailablePill: 'Update v{version}',
  leavesUpdateError: 'Update check failed',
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
  reportIssueClose: 'Schließen',
  reportIssueWorking: 'Schreibt…',
  reportIssueDone: 'Diagnostik-Paket unter Courses/_diagnostics gespeichert.',
  reportIssueBundleLabel: 'Gespeicherter Ordner',
  reportIssueOpenGithub: 'GitHub Issue öffnen',
  reportIssueSendEmail: 'Per E-Mail senden',
  reportIssueCopyText: 'Bericht kopieren',
  reportIssueCopied: 'Kopiert ✓',
  reportIssueEmailHint: 'Webmail? Kopieren und an {email} senden.',
  reportIssueOpenFolder: 'Bericht-Ordner öffnen',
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

  // Studio Leaves health branch drawer
  leavesButtonLabel: 'Module',
  leavesButtonTooltip: 'Studio-Modulstatus & Laufzeit-Fokus',
  leavesDrawerTitle: 'Studio-Module',
  leavesDrawerSubtitle: 'Live-Modulstatus und sanfte Laufzeit-Steuerung',
  leavesRefreshAction: 'Aktualisieren',
  leavesRefreshingLabel: 'Prüft…',
  leavesCloseAction: 'Schließen',
  leavesGroupSpine: 'Kern-Rückgrat',
  leavesGroupSpineLocked: 'Kern-Rückgrat · Fest aktiv',
  leavesGroupLeaf: 'Optionale Module',
  leavesGroupLeafSingle: 'Optionales Modul',
  leavesStatusHealthy: 'Gesund',
  leavesStatusDegraded: 'Eingeschränkt',
  leavesStatusFault: 'Fehler',
  leavesStatusPaused: 'Aus',
  leavesStatusSilent: 'Aktiv (Hintergrund)',
  leavesStatusChecking: 'Prüft…',
  leavesVersionLabel: 'Version',
  leavesObserverErrorsLabel: 'Beobachterfehler',
  leavesLastErrorLabel: 'Letzter Beobachterfehler',
  leavesControlLabel: 'Laufzeitmodus',
  leavesOpenTabAction: 'Öffnen',
  leavesSelectPrompt: 'Wähle einen Knoten im Zweig, um Details anzuzeigen.',
  leavesSummaryHealthy: '{healthy}/{total} aktiv',
  leafIvoryShell: 'Ivory Shell',
  leafRegisseur: 'Regisseur',
  leafGalley: 'Setzerei',
  leafFundus: 'Fundus',
  leafPlates: 'Bildtafeln',
  leafMorgue: 'Morgue',
  leafEcho: 'Echo',
  leafCachePilot: 'Cache Pilot',
  leafDescIvoryShell: 'Papier-Arbeitsfläche, Kurs-Regal, Schreibtisch und lokale Fehlerberichte.',
  leafDescRegisseur: 'Wechselt zwischen Planen, Schreiben und Prüfen und schützt deinen Arbeitsbereich.',
  leafDescGalley: 'Live-Seitenbearbeitung mit Änderungsschutz sowie PDF- und Word-Export.',
  leafDescFundus: 'Deine lokale Bibliothek für Dokumente und Bilder mit wortgetreuer Zitatprüfung.',
  leafDescPlates: 'Erstellt druckfertige Zeitstrahlen, Diagramme, Schaubilder und Aufgaben.',
  leafDescMorgue:
    'Führt lokal ein Änderungs- und Quellenprotokoll, damit du menschliche Prüfung und EU-AI-Act-Transparenz nachvollziehbar belegen kannst. Für private oder kreative Projekte jederzeit abschaltbar.',
  leafDescEcho: 'Merkt sich auf Wunsch deinen Kursstil und deine Vorlieben über Sitzungen hinweg.',
  leafDescCachePilot: 'Hält lange Gespräche im Hintergrund flüssig und kostensparend.',
  leafControlOff: 'Aus',
  leafControlOn: 'An',
  leafControlCourseOnly: 'Nur Kurs',
  leafControlFull: 'Voll',
  leafControlHeadless: 'Im Hintergrund',
  leafControlPill: 'Chat-Anzeige',
  leavesCheckUpdatesAction: 'Nach Updates suchen',
  leavesUpdateChecking: 'Prüft…',
  leavesUpdateUpToDate: 'Aktuell',
  leavesUpdateAvailablePill: 'Update v{version}',
  leavesUpdateError: 'Update-Prüfung fehlgeschlagen',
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
