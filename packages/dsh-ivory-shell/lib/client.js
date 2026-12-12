window.__ModuleLoader__.load({ id: "dsh-ivory-shell", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  AUTO_FOLLOW_STORAGE_KEY: () => AUTO_FOLLOW_STORAGE_KEY,
  COURSE_SELECT_REFRESH_THROTTLE_MS: () => COURSE_SELECT_REFRESH_THROTTLE_MS,
  StudioLeavesModal: () => StudioLeavesModal,
  UI_ZOOM_FACTORS: () => UI_ZOOM_FACTORS,
  UI_ZOOM_STORAGE_KEY: () => UI_ZOOM_STORAGE_KEY,
  apply: () => apply,
  applyUiZoomFactor: () => applyUiZoomFactor,
  createIvoryDeskStore: () => createIvoryDeskStore,
  createStatusBar: () => createStatusBar,
  createStudioShelf: () => createStudioShelf,
  createThrottledFn: () => createThrottledFn,
  formatLiveStagePill: () => formatLiveStagePill,
  getIvoryDesktopBridge: () => getIvoryDesktopBridge,
  inject: () => inject,
  insertComposerMention: () => insertComposerMention,
  isManualRightbarTabTarget: () => isManualRightbarTabTarget,
  name: () => name,
  openCourseConversation: () => openCourseConversation,
  readAutoFollowPref: () => readAutoFollowPref,
  readCurrentLocale: () => readCurrentLocale,
  readStoredZoomFactor: () => readStoredZoomFactor,
  restoreMainConversationPanel: () => restoreMainConversationPanel,
  shouldTriggerAutoFollow: () => shouldTriggerAutoFollow,
  syncCourseTitleToDesktop: () => syncCourseTitleToDesktop,
  writeAutoFollowPref: () => writeAutoFollowPref
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-ivory-shell";
var VERSION = "0.2.2";
var API_ROUTES = Object.freeze({
  STATUS: "/api/ivory-shell/status",
  COURSES: "/api/ivory-shell/courses",
  DESK: "/api/ivory-shell/desk",
  SELECT_PACKET: "/api/ivory-shell/select-packet",
  REVEAL: "/api/ivory-shell/reveal",
  REPORT_ISSUE: "/api/ivory-shell/report-issue",
  LEAVES: "/api/ivory-shell/leaves"
});

// src/shared/i18n.ts
var EN_MESSAGES = Object.freeze({
  // Shelf header & courses
  coursesLabel: "Courses",
  newCourseButton: "+ New course",
  newCoursePlaceholder: "Course title\u2026",
  createCourseAction: "Create",
  cancelAction: "Cancel",
  newSessionButton: "+ New",
  documentsHeading: "DOCUMENTS",
  conversationsHeading: "CONVERSATIONS",
  sourcesHeading: "SOURCES",
  unitPlanHeading: "UNIT PLAN",
  companionHeading: "STUDIO",
  noDocumentsYet: "No documents yet",
  noConversationsYet: "No conversations yet",
  untitledConversation: "New conversation",
  externalWorkspaceBadge: "External folder",
  expandShelfLabel: "Open studio shelf",
  openFolderTooltip: "Open exports folder",
  // Turn-Busy & Read-Anywhere Single-Flight Lock
  turnBusyPill: "Working\u2026 \xB7 Chats open to read",
  turnBusyBackgroundPill: "Working in background \xB7 Jump to active",
  turnBusyTooltip: "You can browse other conversations freely; starting new turns is paused until the active turn finishes or is stopped.",
  readOnlyWhileBusyBanner: "Another conversation is running \u2014 read-only until it finishes.",
  jumpToActiveAction: "Jump to active",
  // Paper Start Desk
  startDeskEyebrow: "Studio Desk",
  startDeskHeading: "Start a new piece",
  startDeskSubheading: "Draft, verify, and typeset structured documents in {course}.",
  continueHeading: "Continue",
  filterPlaceholder: "Filter documents or templates\u2026",
  noMatchingItems: "No matching templates or documents.",
  openWorkbenchAction: "Open workbench",
  // Staged Review Banner
  stagedBannerSingle: "Nothing was overwritten. 1 draft awaits your hand.",
  stagedBannerPlural: "Nothing was overwritten. {count} drafts await your hand.",
  stagedBannerChanges: "Nothing was overwritten. {count} staged changes await your review.",
  reviewAction: "Review",
  // Quiet Status Bar & Document Dots
  statusReady: "Ready",
  statusWorking: "Working\u2026",
  statusStagedCount: "{count} staged",
  statusStale: "stale",
  statusClean: "clean",
  statusDraft: "draft",
  statusPages: "{pages}pp",
  generalCourseTitle: "General",
  stageWebMission: "\u{1F50D} Web Mission \xB7 #{step}",
  stageFundus: "\u{1F3DB}\uFE0F Fundus \xB7 #{step}",
  stagePlates: '\u{1F4D0} Plates \xB7 "{label}"',
  stageGalley: "\u{1F4C4} Galley \xB7 #{step}",
  followLabel: "\u{1F441}\uFE0F Follow",
  followTooltip: "Auto-follow active studio organ in right sidebar (pauses if you click a tab manually)",
  // Report issue & UI scale
  reportIssueLabel: "Report issue",
  reportIssueTooltip: "Write a diagnostic bundle for Jan",
  reportIssueTitle: "Report an issue",
  reportIssueTitleField: "Title",
  reportIssueNoteField: "What happened?",
  reportIssueStepsField: "Steps to reproduce (optional)",
  reportIssueAttachScreenshot: "Attach screenshot",
  reportIssueSubmit: "Send report",
  reportIssueCancel: "Cancel",
  reportIssueClose: "Close",
  reportIssueWorking: "Writing\u2026",
  reportIssueDone: "Diagnostic bundle saved under Courses/_diagnostics.",
  reportIssueBundleLabel: "Saved folder",
  reportIssueOpenGithub: "Open GitHub Issue",
  reportIssueSendEmail: "Send via Email",
  reportIssueCopyText: "Copy report",
  reportIssueCopied: "Copied \u2713",
  reportIssueEmailHint: "Webmail? Copy and paste to {email}.",
  reportIssueOpenFolder: "Open Report Folder",
  uiScaleLabel: "Aa",
  uiScaleTooltip: "Interface scale",
  paperFocusLabel: "Full",
  paperSplitLabel: "Split View",
  paperFocusTooltip: "Full-width paper workbench",
  layout70Tooltip: "Wide workbench (70%) + compact chat (30%)",
  layout50Tooltip: "Balanced split (50% workbench / 50% chat)",
  organGalleyLabel: "Galley",
  organFundusLabel: "Fundus",
  organPlatesLabel: "Plates",
  organChangedTooltip: "Updated by assistant \u2014 click to view",
  // Studio Leaves health branch drawer
  leavesButtonLabel: "Leaves",
  leavesButtonTooltip: "Studio module health & runtime focus controls",
  leavesDrawerTitle: "Studio Leaves",
  leavesDrawerSubtitle: "Live module health and soft runtime controls",
  leavesRefreshAction: "Refresh",
  leavesRefreshingLabel: "Checking\u2026",
  leavesCloseAction: "Close",
  leavesGroupSpine: "Core Spine",
  leavesGroupSpineLocked: "Core Spine \xB7 Locked ON",
  leavesGroupLeaf: "Optional Leaves",
  leavesGroupLeafSingle: "Optional Leaf",
  leavesStatusHealthy: "Healthy",
  leavesStatusDegraded: "Degraded",
  leavesStatusFault: "Fault",
  leavesStatusPaused: "Off",
  leavesStatusSilent: "Active (background)",
  leavesStatusChecking: "Checking\u2026",
  leavesVersionLabel: "Version",
  leavesObserverErrorsLabel: "Observer errors",
  leavesLastErrorLabel: "Last observer error",
  leavesControlLabel: "Runtime mode",
  leavesOpenTabAction: "Open",
  leavesSelectPrompt: "Select any node on the branch to inspect details.",
  leavesSummaryHealthy: "{healthy}/{total} active",
  leafIvoryShell: "Ivory Shell",
  leafRegisseur: "Regisseur",
  leafGalley: "Galley",
  leafFundus: "Fundus",
  leafPlates: "Plates",
  leafMorgue: "Morgue",
  leafEcho: "Echo",
  leafCachePilot: "Cache Pilot",
  leafDescIvoryShell: "Paper workspace, course shelf, start desk, and local issue reporting.",
  leafDescRegisseur: "Switches between Plan, Build, and Review while keeping your workspace tidy.",
  leafDescGalley: "Live page editor that protects your edits and exports clean PDF and Word files.",
  leafDescFundus: "Your local library of documents and images with word-for-word quote checking.",
  leafDescPlates: "Creates clean, printable timelines, charts, diagrams, and exercises.",
  leafDescMorgue: "Keeps a local change and source history to help you document human review and EU AI Act transparency. Turn off anytime for personal or creative projects.",
  leafDescEcho: "Remembers your preferred course style and habits across sessions (optional).",
  leafDescCachePilot: "Keeps long sessions responsive and cost-efficient in the background.",
  leafControlOff: "Off",
  leafControlOn: "On",
  leafControlCourseOnly: "Course only",
  leafControlFull: "Full",
  leafControlHeadless: "Background",
  leafControlPill: "Chat pill",
  leavesCheckUpdatesAction: "Check for updates",
  leavesUpdateChecking: "Checking\u2026",
  leavesUpdateUpToDate: "Up to date",
  leavesUpdateAvailablePill: "Update v{version}",
  leavesUpdateError: "Update check failed"
});
var DE_MESSAGES = Object.freeze({
  // Shelf header & courses
  coursesLabel: "Kurse",
  newCourseButton: "+ Neuer Kurs",
  newCoursePlaceholder: "Kurstitel\u2026",
  createCourseAction: "Anlegen",
  cancelAction: "Abbrechen",
  newSessionButton: "+ Neu",
  documentsHeading: "DOKUMENTE",
  conversationsHeading: "GESPR\xC4CHE",
  sourcesHeading: "QUELLEN",
  unitPlanHeading: "REIHENPLAN",
  companionHeading: "STUDIO",
  noDocumentsYet: "Noch keine Dokumente",
  noConversationsYet: "Noch keine Gespr\xE4che",
  untitledConversation: "Neues Gespr\xE4ch",
  externalWorkspaceBadge: "Externer Ordner",
  expandShelfLabel: "Studio-Regal \xF6ffnen",
  openFolderTooltip: "Export-Ordner \xF6ffnen",
  // Turn-Busy & Read-Anywhere Single-Flight Lock
  turnBusyPill: "Arbeitet\u2026 \xB7 Gespr\xE4che frei lesbar",
  turnBusyBackgroundPill: "L\xE4uft im Hintergrund \xB7 Zum aktiven Gespr\xE4ch",
  turnBusyTooltip: "Du kannst andere Gespr\xE4che frei lesen; neue Anfragen pausieren, bis die laufende Antwort fertig oder gestoppt ist.",
  readOnlyWhileBusyBanner: "Ein anderes Gespr\xE4ch arbeitet gerade \u2014 schreibgesch\xFCtzt bis zum Abschluss.",
  jumpToActiveAction: "Zum aktiven",
  // Paper Start Desk
  startDeskEyebrow: "Studio-Schreibtisch",
  startDeskHeading: "Neues Vorhaben starten",
  startDeskSubheading: "Entwirf, pr\xFCfe und setze strukturierte Dokumente in {course}.",
  continueHeading: "Weiterarbeiten",
  filterPlaceholder: "Dokumente oder Vorlagen filtern\u2026",
  noMatchingItems: "Keine passenden Vorlagen oder Dokumente.",
  openWorkbenchAction: "Werkbank \xF6ffnen",
  // Staged Review Banner
  stagedBannerSingle: "Nichts wurde \xFCberschrieben. 1 Entwurf wartet auf deine Pr\xFCfung.",
  stagedBannerPlural: "Nichts wurde \xFCberschrieben. {count} Entw\xFCrfe warten auf deine Pr\xFCfung.",
  stagedBannerChanges: "Nichts wurde \xFCberschrieben. {count} Entw\xFCrfe warten auf deine Pr\xFCfung.",
  reviewAction: "Pr\xFCfen",
  // Quiet Status Bar & Document Dots
  statusReady: "Bereit",
  statusWorking: "Arbeitet\u2026",
  statusStagedCount: "{count} offen",
  statusStale: "veraltet",
  statusClean: "gepr\xFCft",
  statusDraft: "Entwurf",
  statusPages: "{pages} S.",
  generalCourseTitle: "Allgemein",
  stageWebMission: "\u{1F50D} Web-Recherche \xB7 #{step}",
  stageFundus: "\u{1F3DB}\uFE0F Fundus \xB7 #{step}",
  stagePlates: '\u{1F4D0} Bildtafeln \xB7 "{label}"',
  stageGalley: "\u{1F4C4} Galley \xB7 #{step}",
  followLabel: "\u{1F441}\uFE0F Folgen",
  followTooltip: "Aktives Studio-Werkzeug rechts automatisch \xF6ffnen (pausiert bei manuellem Tab-Klick)",
  // Report issue & UI scale
  reportIssueLabel: "Problem melden",
  reportIssueTooltip: "Diagnostik-Paket f\xFCr Jan schreiben",
  reportIssueTitle: "Problem melden",
  reportIssueTitleField: "Titel",
  reportIssueNoteField: "Was ist passiert?",
  reportIssueStepsField: "Schritte zur Reproduktion (optional)",
  reportIssueAttachScreenshot: "Bildschirmfoto anh\xE4ngen",
  reportIssueSubmit: "Bericht senden",
  reportIssueCancel: "Abbrechen",
  reportIssueClose: "Schlie\xDFen",
  reportIssueWorking: "Schreibt\u2026",
  reportIssueDone: "Diagnostik-Paket unter Courses/_diagnostics gespeichert.",
  reportIssueBundleLabel: "Gespeicherter Ordner",
  reportIssueOpenGithub: "GitHub Issue \xF6ffnen",
  reportIssueSendEmail: "Per E-Mail senden",
  reportIssueCopyText: "Bericht kopieren",
  reportIssueCopied: "Kopiert \u2713",
  reportIssueEmailHint: "Webmail? Kopieren und an {email} senden.",
  reportIssueOpenFolder: "Bericht-Ordner \xF6ffnen",
  uiScaleLabel: "Aa",
  uiScaleTooltip: "Oberfl\xE4chengr\xF6\xDFe",
  paperFocusLabel: "Vollbild",
  paperSplitLabel: "Geteilt",
  paperFocusTooltip: "Setzerei auf volle Breite erweitern",
  layout70Tooltip: "Breite Setzerei (70 %) + kompakter Chat (30 %)",
  layout50Tooltip: "Ausgeglichen (50 % Setzerei / 50 % Chat)",
  organGalleyLabel: "Setzerei",
  organFundusLabel: "Fundus",
  organPlatesLabel: "Bildtafeln",
  organChangedTooltip: "\xC4nderungen vorhanden \u2014 klicken zum Anzeigen",
  // Studio Leaves health branch drawer
  leavesButtonLabel: "Module",
  leavesButtonTooltip: "Studio-Modulstatus & Laufzeit-Fokus",
  leavesDrawerTitle: "Studio-Module",
  leavesDrawerSubtitle: "Live-Modulstatus und sanfte Laufzeit-Steuerung",
  leavesRefreshAction: "Aktualisieren",
  leavesRefreshingLabel: "Pr\xFCft\u2026",
  leavesCloseAction: "Schlie\xDFen",
  leavesGroupSpine: "Kern-R\xFCckgrat",
  leavesGroupSpineLocked: "Kern-R\xFCckgrat \xB7 Fest aktiv",
  leavesGroupLeaf: "Optionale Module",
  leavesGroupLeafSingle: "Optionales Modul",
  leavesStatusHealthy: "Gesund",
  leavesStatusDegraded: "Eingeschr\xE4nkt",
  leavesStatusFault: "Fehler",
  leavesStatusPaused: "Aus",
  leavesStatusSilent: "Aktiv (Hintergrund)",
  leavesStatusChecking: "Pr\xFCft\u2026",
  leavesVersionLabel: "Version",
  leavesObserverErrorsLabel: "Beobachterfehler",
  leavesLastErrorLabel: "Letzter Beobachterfehler",
  leavesControlLabel: "Laufzeitmodus",
  leavesOpenTabAction: "\xD6ffnen",
  leavesSelectPrompt: "W\xE4hle einen Knoten im Zweig, um Details anzuzeigen.",
  leavesSummaryHealthy: "{healthy}/{total} aktiv",
  leafIvoryShell: "Ivory Shell",
  leafRegisseur: "Regisseur",
  leafGalley: "Setzerei",
  leafFundus: "Fundus",
  leafPlates: "Bildtafeln",
  leafMorgue: "Morgue",
  leafEcho: "Echo",
  leafCachePilot: "Cache Pilot",
  leafDescIvoryShell: "Papier-Arbeitsfl\xE4che, Kurs-Regal, Schreibtisch und lokale Fehlerberichte.",
  leafDescRegisseur: "Wechselt zwischen Planen, Schreiben und Pr\xFCfen und sch\xFCtzt deinen Arbeitsbereich.",
  leafDescGalley: "Live-Seitenbearbeitung mit \xC4nderungsschutz sowie PDF- und Word-Export.",
  leafDescFundus: "Deine lokale Bibliothek f\xFCr Dokumente und Bilder mit wortgetreuer Zitatpr\xFCfung.",
  leafDescPlates: "Erstellt druckfertige Zeitstrahlen, Diagramme, Schaubilder und Aufgaben.",
  leafDescMorgue: "F\xFChrt lokal ein \xC4nderungs- und Quellenprotokoll, damit du menschliche Pr\xFCfung und EU-AI-Act-Transparenz nachvollziehbar belegen kannst. F\xFCr private oder kreative Projekte jederzeit abschaltbar.",
  leafDescEcho: "Merkt sich auf Wunsch deinen Kursstil und deine Vorlieben \xFCber Sitzungen hinweg.",
  leafDescCachePilot: "H\xE4lt lange Gespr\xE4che im Hintergrund fl\xFCssig und kostensparend.",
  leafControlOff: "Aus",
  leafControlOn: "An",
  leafControlCourseOnly: "Nur Kurs",
  leafControlFull: "Voll",
  leafControlHeadless: "Im Hintergrund",
  leafControlPill: "Chat-Anzeige",
  leavesCheckUpdatesAction: "Nach Updates suchen",
  leavesUpdateChecking: "Pr\xFCft\u2026",
  leavesUpdateUpToDate: "Aktuell",
  leavesUpdateAvailablePill: "Update v{version}",
  leavesUpdateError: "Update-Pr\xFCfung fehlgeschlagen"
});
var IVORY_MESSAGES = Object.freeze({
  en: EN_MESSAGES,
  de: DE_MESSAGES
});
var STATUS_DOT_GLYPHS = Object.freeze({
  draft: "\u25CB",
  staged: "\u25D0",
  clean: "\u25CF",
  stale: "\u25B2"
});
function normalizeLocale(raw) {
  if (typeof raw === "string" && raw.trim().toLowerCase().startsWith("de")) {
    return "de";
  }
  return "en";
}
function formatMessage(template, vars) {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
    const val = vars[key];
    return val === void 0 ? match : String(val);
  });
}
function translate(locale, key, vars) {
  const dict = IVORY_MESSAGES[locale] ?? IVORY_MESSAGES.en;
  const raw = dict[key] ?? IVORY_MESSAGES.en[key];
  return formatMessage(raw, vars);
}
function pickLocalized(text, locale) {
  if (locale === "de" && typeof text.de === "string" && text.de.trim().length > 0) {
    return text.de;
  }
  return text.en;
}

// src/core/theme.ts
var IVORY_PALETTE = Object.freeze({
  paper: Object.freeze({ light: "#FAF7F2", dark: "#23201D" }),
  desk: Object.freeze({ light: "#EFE9DF", dark: "#191715" }),
  surfaceHover: Object.freeze({ light: "#E6DFD3", dark: "#2D2925" }),
  ink: Object.freeze({ light: "#1C1917", dark: "#F3EFE8" }),
  inkMuted: Object.freeze({ light: "#57534E", dark: "#B5ADA2" }),
  inkSubtle: Object.freeze({ light: "#8A8379", dark: "#8C8479" }),
  line: Object.freeze({ light: "#E3DCD0", dark: "#35302B" }),
  lineStrong: Object.freeze({ light: "#CFC6B8", dark: "#4A433C" }),
  correction: Object.freeze({ light: "#B3402A", dark: "#E06C54" }),
  correctionSoft: Object.freeze({ light: "#F7EAE6", dark: "#3A231E" }),
  verified: Object.freeze({ light: "#3D6B4F", dark: "#68A37E" }),
  verifiedSoft: Object.freeze({ light: "#E8F0EB", dark: "#1F3327" }),
  amber: Object.freeze({ light: "#945800", dark: "#E5A446" }),
  amberSoft: Object.freeze({ light: "#F7EFE0", dark: "#382B18" }),
  silent: Object.freeze({ light: "#3D6A73", dark: "#6FA9B5" }),
  silentSoft: Object.freeze({ light: "#E6F0F2", dark: "#1D3035" })
});
var IVORY_THEME_TOKENS = Object.freeze({
  "--dsw-alias-bg-base": IVORY_PALETTE.desk,
  "--dsw-specific-sidebar-fill": IVORY_PALETTE.desk,
  "--dsw-alias-bg-layer-1": IVORY_PALETTE.paper,
  "--dsw-alias-bg-layer-2": IVORY_PALETTE.paper,
  "--dsw-alias-card-fill": IVORY_PALETTE.paper,
  "--dsw-specific-input-major": IVORY_PALETTE.paper,
  "--dsw-alias-bg-overlay": IVORY_PALETTE.paper,
  "--dsw-alias-card-fill-hover": IVORY_PALETTE.surfaceHover,
  "--dsw-specific-sidebar-nav-item-active": IVORY_PALETTE.surfaceHover,
  "--dsw-alias-border-l1": IVORY_PALETTE.line,
  "--dsw-alias-border-l2": IVORY_PALETTE.line,
  "--dsw-alias-border-l3": IVORY_PALETTE.line,
  "--dsw-alias-border-l4": IVORY_PALETTE.lineStrong,
  "--dsw-alias-label-primary": IVORY_PALETTE.ink,
  "--dsw-alias-brand-primary": IVORY_PALETTE.ink,
  "--dsw-alias-brand-text": IVORY_PALETTE.ink,
  "--dsw-alias-button-primary-fill": IVORY_PALETTE.ink,
  "--dsw-alias-label-secondary": IVORY_PALETTE.inkMuted,
  "--dsw-alias-label-tertiary": IVORY_PALETTE.inkMuted,
  "--dsw-alias-label-caption": IVORY_PALETTE.inkSubtle,
  "--dsw-alias-state-business-primary": IVORY_PALETTE.correction,
  "--dsw-alias-state-warn-primary": IVORY_PALETTE.correction,
  "--dsw-alias-link": IVORY_PALETTE.correction,
  "--dsw-alias-state-business-tertiary": IVORY_PALETTE.correctionSoft,
  "--dsw-alias-state-warn-tertiary": IVORY_PALETTE.correctionSoft,
  "--dsw-alias-state-success-primary": IVORY_PALETTE.verified,
  "--dsw-alias-state-success-tertiary": IVORY_PALETTE.verifiedSoft
});
function buildIvoryStylesheet() {
  return `
:root {
  --ivory-paper: ${IVORY_PALETTE.paper.light};
  --ivory-paper-translucent: rgba(250, 247, 242, 0.94);
  --ivory-desk: ${IVORY_PALETTE.desk.light};
  --ivory-surface-hover: ${IVORY_PALETTE.surfaceHover.light};
  --ivory-ink: ${IVORY_PALETTE.ink.light};
  --ivory-ink-muted: ${IVORY_PALETTE.inkMuted.light};
  --ivory-ink-subtle: ${IVORY_PALETTE.inkSubtle.light};
  --ivory-line: ${IVORY_PALETTE.line.light};
  --ivory-line-strong: ${IVORY_PALETTE.lineStrong.light};
  --ivory-correction: ${IVORY_PALETTE.correction.light};
  --ivory-correction-soft: ${IVORY_PALETTE.correctionSoft.light};
  --ivory-verified: ${IVORY_PALETTE.verified.light};
  --ivory-verified-soft: ${IVORY_PALETTE.verifiedSoft.light};
  --ivory-amber: ${IVORY_PALETTE.amber.light};
  --ivory-amber-soft: ${IVORY_PALETTE.amberSoft.light};
  --ivory-silent: ${IVORY_PALETTE.silent.light};
  --ivory-silent-soft: ${IVORY_PALETTE.silentSoft.light};
  --ivory-leaf-healthy: ${IVORY_PALETTE.verified.light};
  --ivory-leaf-silent: ${IVORY_PALETTE.silent.light};
  --ivory-leaf-degraded: ${IVORY_PALETTE.amber.light};
  --ivory-leaf-fault: ${IVORY_PALETTE.correction.light};
  --ivory-leaf-dormant: ${IVORY_PALETTE.inkMuted.light};
  --ivory-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ivory-font-serif: Charter, "Source Serif 4", "Iowan Old Style", Georgia, serif;
  --ivory-radius: 6px;
}

body[data-ds-dark-theme], [data-ds-dark-theme], [data-theme="dark"], .dark {
  --ivory-paper: ${IVORY_PALETTE.paper.dark};
  --ivory-paper-translucent: rgba(35, 32, 29, 0.94);
  --ivory-desk: ${IVORY_PALETTE.desk.dark};
  --ivory-surface-hover: ${IVORY_PALETTE.surfaceHover.dark};
  --ivory-ink: ${IVORY_PALETTE.ink.dark};
  --ivory-ink-muted: ${IVORY_PALETTE.inkMuted.dark};
  --ivory-ink-subtle: ${IVORY_PALETTE.inkSubtle.dark};
  --ivory-line: ${IVORY_PALETTE.line.dark};
  --ivory-line-strong: ${IVORY_PALETTE.lineStrong.dark};
  --ivory-correction: ${IVORY_PALETTE.correction.dark};
  --ivory-correction-soft: ${IVORY_PALETTE.correctionSoft.dark};
  --ivory-verified: ${IVORY_PALETTE.verified.dark};
  --ivory-verified-soft: ${IVORY_PALETTE.verifiedSoft.dark};
  --ivory-amber: ${IVORY_PALETTE.amber.dark};
  --ivory-amber-soft: ${IVORY_PALETTE.amberSoft.dark};
  --ivory-silent: ${IVORY_PALETTE.silent.dark};
  --ivory-silent-soft: ${IVORY_PALETTE.silentSoft.dark};
  --ivory-leaf-healthy: ${IVORY_PALETTE.verified.dark};
  --ivory-leaf-silent: ${IVORY_PALETTE.silent.dark};
  --ivory-leaf-degraded: ${IVORY_PALETTE.amber.dark};
  --ivory-leaf-fault: ${IVORY_PALETTE.correction.dark};
  --ivory-leaf-dormant: ${IVORY_PALETTE.inkMuted.dark};
}

/* Suppress stock whale + preview headline when Ivory Start Desk owns the blank conversation hero */
[data-ivory-hero="true"] [class*="headline"] {
  display: none !important;
}

.ivory-brand-name {
  font-family: var(--ivory-font-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.08em;
  font-variant: small-caps;
  color: var(--ivory-ink);
  user-select: none;
  white-space: nowrap;
}

/* \u2500\u2500 Left Noun-First Studio Shelf \u2500\u2500 */
.ivory-shelf {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 100%;
  min-height: 100cqh;
  box-sizing: border-box;
  gap: 12px;
  padding: 10px 10px 8px;
  font-family: var(--ivory-font-sans);
  color: var(--ivory-ink);
  font-size: 13px;
}

.ivory-shelf-collapsed {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1 1 auto;
  min-height: 100%;
  min-height: 100cqh;
  box-sizing: border-box;
  padding: 8px 0 6px;
}

.ivory-shelf-top-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ivory-course-select {
  flex: 1 1 auto;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}

.ivory-course-select:disabled,
.ivory-btn:disabled,
.ivory-shelf-item:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}

.ivory-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

.ivory-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-btn-primary {
  background: var(--ivory-ink);
  color: var(--ivory-paper);
  border-color: var(--ivory-ink);
}

.ivory-btn-primary:hover:not(:disabled) {
  opacity: 0.9;
  background: var(--ivory-ink);
}

.ivory-busy-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
  font-family: var(--ivory-font-sans);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.3;
  text-align: left;
}

.ivory-busy-pill-action {
  cursor: pointer;
}

.ivory-busy-pill-action:hover {
  opacity: 0.88;
}

.ivory-new-course-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-paper);
}

.ivory-input {
  width: 100%;
  box-sizing: border-box;
  height: 28px;
  padding: 0 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
}

.ivory-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ivory-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  color: var(--ivory-ink-muted);
  text-transform: uppercase;
}

.ivory-section-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 3px 4px;
  border: none;
  background: transparent;
  font-family: var(--ivory-font-sans);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  color: var(--ivory-ink-muted);
  text-transform: uppercase;
  cursor: pointer;
}

.ivory-shelf-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: var(--ivory-radius);
  background: transparent;
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.ivory-shelf-item:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-shelf-item[data-active="true"] {
  background: var(--ivory-paper);
  border-color: var(--ivory-line);
  font-weight: 500;
}

.ivory-shelf-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ivory-shelf-empty {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--ivory-ink-subtle);
  font-style: italic;
}

.ivory-dot {
  flex: 0 0 auto;
  font-size: 11px;
  line-height: 1;
}

.ivory-dot[data-status="clean"] { color: var(--ivory-verified); }
.ivory-dot[data-status="staged"] { color: var(--ivory-correction); }
.ivory-dot[data-status="stale"] { color: var(--ivory-correction); }
.ivory-dot[data-status="draft"] { color: var(--ivory-ink-subtle); }

.ivory-meta-badge {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--ivory-ink-muted);
}

/* \u2500\u2500 Centered 720px Paper Start Desk \u2500\u2500 */
.ivory-hero-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  flex: 1 1 auto;
}

.ivory-start-desk-shell {
  width: 100%;
  max-width: 720px;
  margin: 24px auto 12px;
  padding: 0 16px;
  box-sizing: border-box;
}

.ivory-start-desk-card {
  background: var(--ivory-paper);
  border: 1px solid var(--ivory-line);
  border-radius: 8px;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ivory-start-desk-eyebrow {
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
}

.ivory-start-desk-title {
  margin: 2px 0 0;
  font-family: var(--ivory-font-serif);
  font-size: 22px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--ivory-ink);
}

.ivory-start-desk-sub {
  margin: 4px 0 0;
  font-family: var(--ivory-font-sans);
  font-size: 13px;
  color: var(--ivory-ink-muted);
}

.ivory-starter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 10px;
}

.ivory-starter-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 12px 13px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  text-align: left;
  cursor: pointer;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.ivory-starter-card:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line-strong);
}

.ivory-starter-card-title {
  font-family: var(--ivory-font-serif);
  font-size: 14px;
  font-weight: 600;
  color: var(--ivory-ink);
}

.ivory-starter-card-desc {
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  line-height: 1.4;
  color: var(--ivory-ink-muted);
}

.ivory-continue-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ivory-continue-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  cursor: pointer;
}

.ivory-continue-chip:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

/* \u2500\u2500 Staged Proposals Review Banner (conversation.input.dock) \u2500\u2500 */
.ivory-staged-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 12px;
  margin-bottom: 6px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-correction);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
}

.ivory-staged-banner-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ivory-readonly-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 12px;
  margin-bottom: 6px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
}

/* Lock composer typing on idle conversations while another session streams in the background */
div:has(> [data-ivory-readonly-lock="true"]) ~ * textarea,
div:has([data-ivory-readonly-lock="true"]) textarea,
form:has([data-ivory-readonly-lock="true"]) textarea {
  pointer-events: none !important;
  opacity: 0.55 !important;
  cursor: not-allowed !important;
}

/* \u2500\u2500 Quiet Bottom Status Bar (shell.bottom) \u2500\u2500 */
.ivory-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 26px;
  padding: 0 14px;
  border-top: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11.5px;
  box-sizing: border-box;
  user-select: none;
}

.ivory-section-header-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ivory-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
}

.ivory-icon-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line);
  color: var(--ivory-ink);
}

.ivory-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--ivory-line);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}

.ivory-status-pill:hover {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line-strong);
}

.ivory-status-pill[data-active="true"] {
  border-color: var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
}

.ivory-status-pill[data-active="false"] {
  opacity: 0.72;
  background: transparent;
}

.ivory-status-side {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* \u2500\u2500 Paper Report-Issue Modal (E15) \u2500\u2500 */
.ivory-report-backdrop {
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(28, 25, 23, 0.28);
}

.ivory-report-modal {
  width: min(420px, calc(100vw - 32px));
  padding: 18px 18px 14px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  box-shadow: 0 12px 40px rgba(28, 25, 23, 0.14);
  font-family: var(--ivory-font-sans);
}

.ivory-report-modal-title {
  font-family: var(--ivory-font-serif);
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}

.ivory-report-label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-report-textarea {
  resize: vertical;
  min-height: 56px;
}

.ivory-report-check {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0 12px;
  font-size: 12.5px;
  color: var(--ivory-ink);
  cursor: pointer;
}

.ivory-report-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.ivory-report-error {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--ivory-correction);
}

.ivory-report-done {
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ivory-ink);
}

.ivory-report-bundle-path {
  margin: 0 0 12px;
  padding: 6px 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  font-size: 11.5px;
  color: var(--ivory-ink-muted);
  word-break: break-all;
}

.ivory-report-bundle-path code {
  color: var(--ivory-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.ivory-report-optin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.ivory-report-email-hint {
  margin: 0 0 12px;
  font-size: 11.5px;
  color: var(--ivory-ink-muted);
}

/* \u2500\u2500 2026 Workbench-Center Layout (70/30 default & 50/50 balanced) \u2014 Zero-Fork CSS Grid Swap \u2500\u2500 */
/* Moves Galley/Fundus/Plates ([data-rightbar-col]) to Column 2 (main stage)
   and docks Chat (the sibling immediately preceding [data-rightbar-col]) to Column 3.
   Automatically yields when rightbar is collapsed (Start Desk stays full center) or fullscreen. */
html[data-ivory-layout="workbench-70"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(380px, 1fr) clamp(296px, 27vw, 430px) !important;
}

html[data-ivory-layout="workbench-70"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(380px, 1fr) clamp(296px, 27vw, 430px) !important;
}

html[data-ivory-layout="workbench-50"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(320px, 1fr) minmax(300px, 1fr) !important;
}

html[data-ivory-layout="workbench-50"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(320px, 1fr) minmax(300px, 1fr) !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(380px, 1fr) 0px !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(380px, 1fr) 0px !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > div:has(+ [data-rightbar-col]) {
  display: none !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-rightbar-col] {
  grid-column: 2 !important;
  grid-row: 1 !important;
  position: relative !important;
  min-width: 0 !important;
  border-right: 1px solid var(--ivory-line);
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-rightbar-col] [data-sidebar-right-panel="push"] {
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  --dsh-sidebar-width: 100% !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > div:has(+ [data-rightbar-col]) {
  grid-column: 3 !important;
  grid-row: 1 !important;
  min-width: 0 !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-side="rightbar"] {
  display: none !important;
}

/* \u2500\u2500 Organ Switcher Strip with Live Amber/Green Activity Dots \u2500\u2500 */
.ivory-organ-strip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  border-radius: 999px;
  background: var(--ivory-desk);
  border: 1px solid var(--ivory-line);
}

.ivory-organ-tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 18px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ivory-organ-tab:hover {
  color: var(--ivory-ink);
  background: var(--ivory-surface-hover);
}

.ivory-organ-tab[data-active="true"] {
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  border-color: var(--ivory-line-strong);
  font-weight: 600;
}

.ivory-organ-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
  flex-shrink: 0;
}

.ivory-organ-dot[data-state="changed"] {
  background: #D97706;
  box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.22);
}

.ivory-organ-dot[data-state="fresh"] {
  background: var(--ivory-verified);
  box-shadow: 0 0 0 2px rgba(61, 107, 79, 0.20);
}

/* \u2500\u2500 Studio Leaves Left-Sidebar Tower Plaque & Right Inspector Drawer (Track B.5) \u2500\u2500 */
/* Calm Paper-First composer: hush coder benchmark & KV-cache telemetry pills (tok/s, Cache-Treffer) */
[data-composer-stat="activity"],
[data-composer-stat="usage"] {
  display: none !important;
}

.ivory-leaves-tower-plaque {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: flex-start;
  width: 100%;
  padding: 6px 8px 4px 10px;
  border: none;
  border-radius: var(--ivory-radius);
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  box-sizing: border-box;
  transition: background-color 120ms ease;
}

.ivory-leaves-tower-plaque:hover {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-tower-plaque-collapsed {
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 40px;
  padding: 6px 2px 4px;
}

.ivory-leaves-tower-svg {
  display: block;
  width: 36px;
  height: 86px;
  image-rendering: pixelated;
  overflow: visible;
  flex-shrink: 0;
}

.ivory-leaves-tower-caption {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.ivory-leaves-tower-plaque:hover .ivory-leaves-tower-caption {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line);
}

.ivory-leaves-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-desk);
  padding: 8px;
}

.ivory-leaves-list-heading {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
  padding: 4px 6px 2px;
}

.ivory-leaves-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border-radius: calc(var(--ivory-radius) - 2px);
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.ivory-leaves-list-item:hover {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-list-item[data-selected="true"] {
  background: var(--ivory-paper);
  border-color: var(--ivory-line-strong);
  font-weight: 600;
}

.ivory-leaves-list-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.ivory-leaves-footer-count {
  font-size: 11px;
  font-weight: 600;
  color: var(--ivory-ink-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ivory-leaves-backdrop {
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  background: rgba(28, 25, 23, 0.28);
}

.ivory-leaves-drawer {
  width: min(740px, calc(100vw - 24px));
  height: 100%;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  border-left: 1px solid var(--ivory-line-strong);
  box-shadow: -12px 0 36px rgba(28, 25, 23, 0.16);
  font-family: var(--ivory-font-sans);
  box-sizing: border-box;
  overflow: hidden;
}

.ivory-leaves-grid {
  display: grid;
  grid-template-columns: 196px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 640px) {
  .ivory-leaves-grid {
    grid-template-columns: 1fr;
  }
}

.ivory-leaves-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 12px;
  border-bottom: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
}

.ivory-leaves-title {
  margin: 0;
  font-family: var(--ivory-font-serif);
  font-size: 17px;
  font-weight: 600;
  color: var(--ivory-ink);
  line-height: 1.25;
}

.ivory-leaves-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-header-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.ivory-leaves-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 14px 18px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ivory-leaves-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-svg-card {
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-desk);
  padding: 10px 8px 8px;
}

.ivory-leaves-svg {
  display: block;
  width: 130px;
  max-width: 100%;
  max-height: 410px;
  height: auto;
  margin: 0 auto;
}

.ivory-leaf-node {
  cursor: pointer;
  outline: none;
}

.ivory-leaf-node:hover .ivory-leaf-blade,
.ivory-leaf-node:focus-visible .ivory-leaf-blade {
  stroke: var(--ivory-ink);
  stroke-width: 1.6;
}

.ivory-leaf-node:focus-visible .ivory-spine-ring {
  stroke: var(--ivory-ink);
  stroke-width: 2;
}

.ivory-leaves-inspector {
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-paper);
  padding: 14px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ivory-leaves-inspector-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.ivory-leaves-inspector-name {
  font-family: var(--ivory-font-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--ivory-ink);
}

.ivory-leaves-inspector-group {
  font-size: 11px;
  color: var(--ivory-ink-muted);
  margin-top: 2px;
}

.ivory-leaves-inspector-desc {
  margin: -2px 0 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--ivory-ink);
}

.ivory-leaves-inspector-summary {
  margin: -4px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--ivory-ink-muted);
}

.ivory-leaf-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  white-space: nowrap;
}

.ivory-leaf-badge[data-status="healthy"] {
  border-color: var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
}

.ivory-leaf-badge[data-status="degraded"] {
  border-color: var(--ivory-amber);
  background: var(--ivory-amber-soft);
  color: var(--ivory-amber);
}

.ivory-leaf-badge[data-status="fault"] {
  border-color: var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
}

.ivory-leaf-badge[data-status="silent"] {
  border-color: var(--ivory-silent);
  background: var(--ivory-silent-soft);
  color: var(--ivory-silent);
}

.ivory-leaf-badge[data-status="paused"] {
  border-color: var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
}

.ivory-leaves-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.ivory-leaves-meta-cell {
  padding: 7px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
}

.ivory-leaves-meta-label {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-meta-value {
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ivory-ink);
  word-break: break-word;
}

.ivory-leaves-error-box {
  padding: 8px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-amber);
  background: var(--ivory-amber-soft);
  color: var(--ivory-amber);
  font-size: 12px;
  line-height: 1.4;
}

.ivory-leaves-error-box[data-severity="fault"] {
  border-color: var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
}

.ivory-leaves-control-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ivory-leaves-segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ivory-leaves-seg-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.ivory-leaves-seg-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-seg-btn[data-active="true"] {
  background: var(--ivory-ink);
  color: var(--ivory-paper);
  border-color: var(--ivory-ink);
}

.ivory-leaves-seg-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ivory-leaves-inspector-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.ivory-leaves-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 18px;
  border-top: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-update-status {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ivory-leaves-update-status[data-status="error"] {
  color: var(--ivory-correction);
}

.ivory-leaves-update-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 120ms ease;
}

.ivory-leaves-update-pill:hover:not(:disabled) {
  opacity: 0.88;
}
`.trim();
}

// src/client/deskClient.ts
var import_react = require("react");

// src/core/desk.ts
var BUILTIN_STARTER_CARDS = Object.freeze([
  Object.freeze({
    id: "draft-page",
    order: 10,
    title: Object.freeze({
      en: "Draft a page",
      de: "Seite entwerfen"
    }),
    description: Object.freeze({
      en: "Co-author a structured document on live pages.",
      de: "Ein strukturiertes Dokument live auf der Seite entwerfen."
    }),
    prompt: Object.freeze({
      en: "Let us draft a structured document in Galley. Ask me briefly for the topic, audience, and target page count, then open a clean packet.",
      de: "Lass uns ein strukturiertes Dokument in der Setzerei entwerfen. Frage mich kurz nach Thema, Zielgruppe und Zielseitenzahl und \xF6ffne dann ein sauberes Dokument."
    })
  }),
  Object.freeze({
    id: "research-verify",
    order: 20,
    title: Object.freeze({
      en: "Research & verify",
      de: "Recherchieren & pr\xFCfen"
    }),
    description: Object.freeze({
      en: "Gather web sources into your library and quote verbatim.",
      de: "Quellen in den Fundus holen und wortgetreu belegen."
    }),
    prompt: Object.freeze({
      en: "Help me research a topic with verified sources. Ask me for the research question, run a focused web mission, and save the key passages into Fundus.",
      de: "Hilf mir bei einer gepr\xFCften Recherche. Frage mich nach der Leitfrage, starte eine gezielte Web-Mission und sichere die wichtigsten Passagen im Fundus."
    })
  }),
  Object.freeze({
    id: "organize-dossier",
    order: 30,
    title: Object.freeze({
      en: "Notes & figures",
      de: "Notizen & Grafiken"
    }),
    description: Object.freeze({
      en: "Turn documents or data into briefs, timelines, and charts.",
      de: "Unterlagen oder Daten in Dossiers, Zeitstrahlen und Diagramme \xFCberf\xFChren."
    }),
    prompt: Object.freeze({
      en: "Let us turn existing notes, sources, or data into a clear dossier with crisp vector figures. Ask me what material we are starting from.",
      de: "Lass uns vorhandene Notizen, Quellen oder Daten in ein klares Dossier mit pr\xE4zisen Vektorgrafiken \xFCberf\xFChren. Frage mich, womit wir starten."
    })
  })
]);

// src/core/reactivity.ts
var COURSE_SELECT_REFRESH_THROTTLE_MS = 1500;
function createThrottledFn(fn, throttleMs = COURSE_SELECT_REFRESH_THROTTLE_MS) {
  let last = 0;
  return () => {
    const now = Date.now();
    if (now - last < throttleMs) return;
    last = now;
    fn();
  };
}

// src/client/deskClient.ts
var INITIAL_STATE = Object.freeze({
  brandTitle: "IVORY TOWER",
  coursesRoot: null,
  galleyMounted: false,
  courses: [],
  deskByKey: {}
});
function makeDeskKey(cwd, sessionId) {
  return `${cwd ?? ""}::${sessionId ?? ""}`;
}
function fallbackDeskSnapshot(cwd) {
  return {
    ok: true,
    cwd,
    course: null,
    activePacketId: null,
    documents: [],
    starterCards: BUILTIN_STARTER_CARDS,
    shelfItems: [],
    galleyMounted: false
  };
}
function createIvoryDeskStore(fetchImpl) {
  let state = INITIAL_STATE;
  let disposed = false;
  const listeners = /* @__PURE__ */ new Set();
  const getFetch = () => {
    if (fetchImpl) return fetchImpl;
    if (typeof globalThis.fetch === "function") return globalThis.fetch.bind(globalThis);
    return void 0;
  };
  const emit = (next) => {
    if (disposed) return;
    state = next;
    for (const listener of listeners) {
      try {
        listener();
      } catch {
      }
    }
  };
  const refreshBootstrap = async () => {
    const f = getFetch();
    if (!f || disposed) return;
    try {
      const [statusRes, coursesRes] = await Promise.all([
        f(API_ROUTES.STATUS, { headers: { accept: "application/json" } }),
        f(API_ROUTES.COURSES, { headers: { accept: "application/json" } })
      ]);
      let nextBrandTitle = state.brandTitle;
      let nextCoursesRoot = state.coursesRoot;
      let nextGalleyMounted = state.galleyMounted;
      let nextCourses = state.courses;
      if (statusRes.ok) {
        const statusJson = await statusRes.json();
        if (statusJson && statusJson.ok) {
          nextBrandTitle = statusJson.brandTitle || nextBrandTitle;
          nextCoursesRoot = statusJson.coursesRoot || nextCoursesRoot;
          nextGalleyMounted = Boolean(statusJson.galleyMounted);
        }
      }
      if (coursesRes.ok) {
        const coursesJson = await coursesRes.json();
        if (coursesJson && coursesJson.ok && Array.isArray(coursesJson.courses)) {
          nextCourses = coursesJson.courses;
          nextCoursesRoot = coursesJson.coursesRoot || nextCoursesRoot;
        }
      }
      emit({
        ...state,
        brandTitle: nextBrandTitle,
        coursesRoot: nextCoursesRoot,
        galleyMounted: nextGalleyMounted,
        courses: nextCourses
      });
    } catch {
    }
  };
  const refreshDesk = async (cwd, sessionId) => {
    const f = getFetch();
    if (!f || disposed) return null;
    try {
      const params = new URLSearchParams();
      if (cwd) params.set("cwd", cwd);
      if (sessionId) params.set("sessionId", sessionId);
      const qs = params.toString();
      const url = qs ? `${API_ROUTES.DESK}?${qs}` : API_ROUTES.DESK;
      const res = await f(url, { headers: { accept: "application/json" } });
      if (!res.ok) return null;
      const snap = await res.json();
      if (!snap || !snap.ok) return null;
      const key = makeDeskKey(cwd, sessionId);
      emit({
        ...state,
        galleyMounted: snap.galleyMounted,
        deskByKey: {
          ...state.deskByKey,
          [key]: snap
        }
      });
      return snap;
    } catch {
      return null;
    }
  };
  const createCourse = async (title) => {
    const f = getFetch();
    if (!f || disposed) return null;
    try {
      const res = await f(API_ROUTES.COURSES, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ title })
      });
      if (!res.ok) return null;
      const created = await res.json();
      if (!created || !created.ok) return null;
      await refreshBootstrap();
      await refreshDesk(created.course.path, null);
      return created;
    } catch {
      return null;
    }
  };
  const selectPacket = async (params) => {
    const f = getFetch();
    if (!f || disposed) return null;
    const key = makeDeskKey(params.cwd, params.sessionId);
    const prevDesk = state.deskByKey[key];
    if (prevDesk) {
      emit({
        ...state,
        deskByKey: {
          ...state.deskByKey,
          [key]: {
            ...prevDesk,
            activePacketId: params.packetId
          }
        }
      });
    }
    try {
      const res = await f(API_ROUTES.SELECT_PACKET, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(params)
      });
      if (!res.ok) return null;
      const body = await res.json();
      if (!body || !body.ok) return null;
      await refreshDesk(params.cwd, params.sessionId ?? null);
      return body;
    } catch {
      return null;
    }
  };
  const revealOnDisk = async (params) => {
    const f = getFetch();
    if (!f || disposed) return null;
    try {
      const res = await f(API_ROUTES.REVEAL, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(params)
      });
      if (!res.ok) return null;
      const body = await res.json();
      return body && body.ok ? body : null;
    } catch {
      return null;
    }
  };
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    refreshBootstrap,
    refreshDesk,
    createCourse,
    selectPacket,
    revealOnDisk,
    dispose() {
      disposed = true;
      listeners.clear();
    }
  };
}
function useIvoryStoreSnapshot(store) {
  const [snap, setSnap] = (0, import_react.useState)(() => store.getSnapshot());
  (0, import_react.useEffect)(() => {
    setSnap(store.getSnapshot());
    return store.subscribe(() => {
      setSnap(store.getSnapshot());
    });
  }, [store]);
  return snap;
}
function useDeskSnapshot(store, cwd, sessionId, isTurnBusy) {
  const clientState = useIvoryStoreSnapshot(store);
  const key = makeDeskKey(cwd, sessionId);
  (0, import_react.useEffect)(() => {
    void store.refreshDesk(cwd, sessionId ?? null);
    if (typeof window === "undefined") return void 0;
    const timer = window.setInterval(() => {
      void store.refreshDesk(cwd, sessionId ?? null);
    }, 2500);
    return () => {
      window.clearInterval(timer);
    };
  }, [store, cwd, sessionId, isTurnBusy]);
  return clientState.deskByKey[key] ?? fallbackDeskSnapshot(cwd);
}
var UI_ZOOM_STORAGE_KEY = "ivory-shell:ui-zoom";
var UI_ZOOM_FACTORS = Object.freeze([0.85, 0.9, 1, 1.1, 1.25, 1.4]);
function getIvoryDesktopBridge() {
  try {
    const winBridge = typeof window !== "undefined" ? window.__IVORY_DESKTOP__ : void 0;
    if (winBridge) return winBridge;
    return globalThis.__IVORY_DESKTOP__;
  } catch {
    return void 0;
  }
}
function useDeskReactivity(store, activeCwd, activeSessionId, anySessionBusy, isTurnBusy) {
  const prevBusyRef = (0, import_react.useRef)({
    any: anySessionBusy,
    turn: isTurnBusy
  });
  const latestRef = (0, import_react.useRef)({ store, activeCwd, activeSessionId });
  latestRef.current = { store, activeCwd, activeSessionId };
  const refreshBoth = () => {
    const cur = latestRef.current;
    void cur.store.refreshBootstrap();
    void cur.store.refreshDesk(cur.activeCwd, cur.activeSessionId ?? null);
  };
  (0, import_react.useEffect)(() => {
    refreshBoth();
  }, [store, activeCwd, activeSessionId]);
  (0, import_react.useEffect)(() => {
    const prev = prevBusyRef.current;
    const anyEnded = prev.any && !anySessionBusy;
    const turnEnded = prev.turn && !isTurnBusy;
    prevBusyRef.current = { any: anySessionBusy, turn: isTurnBusy };
    if (anyEnded || turnEnded) {
      refreshBoth();
    }
  }, [store, anySessionBusy, isTurnBusy, activeCwd, activeSessionId]);
  (0, import_react.useEffect)(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return void 0;
    const onFocus = () => {
      refreshBoth();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshBoth();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [store, activeCwd, activeSessionId]);
  const onCourseSelectEngage = (0, import_react.useRef)(
    createThrottledFn(() => {
      refreshBoth();
    }, COURSE_SELECT_REFRESH_THROTTLE_MS)
  ).current;
  return { onCourseSelectEngage };
}
function syncCourseTitleToDesktop(courseTitle) {
  try {
    getIvoryDesktopBridge()?.setCourseTitle?.(courseTitle);
  } catch {
  }
}
function readStoredZoomFactor(storage) {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
    const raw = s?.getItem?.(UI_ZOOM_STORAGE_KEY);
    const n = raw ? Number(raw) : 1;
    if (UI_ZOOM_FACTORS.includes(n)) return n;
  } catch {
  }
  return 1;
}
function applyUiZoomFactor(factor, storage) {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
    s?.setItem?.(UI_ZOOM_STORAGE_KEY, String(factor));
  } catch {
  }
  try {
    const desktop = getIvoryDesktopBridge();
    if (desktop && typeof desktop.setZoomFactor === "function") {
      desktop.setZoomFactor(factor);
      return;
    }
  } catch {
  }
  try {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.style.zoom = String(factor);
    }
  } catch {
  }
}
function safeClientGet(ctx, key) {
  try {
    if (typeof ctx.get === "function") return ctx.get(key);
    return ctx[key];
  } catch {
    return void 0;
  }
}
function readCurrentLocale(ctx) {
  const locSvc = safeClientGet(ctx, "locale");
  const snap = locSvc?.getSnapshot?.();
  const explicit = [snap?.active, snap?.locale, locSvc?.current, locSvc?.locale, locSvc?.getLocale?.()].find(
    (v) => typeof v === "string" && v.trim().length > 0
  );
  const raw = explicit ?? (typeof navigator !== "undefined" ? navigator.language : "en");
  return normalizeLocale(raw);
}
function useIvoryLocale(ctx) {
  const [locale, setLocale] = (0, import_react.useState)(() => readCurrentLocale(ctx));
  (0, import_react.useEffect)(() => {
    const sync = () => {
      const next = readCurrentLocale(ctx);
      setLocale(next);
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.lang = next;
      }
    };
    sync();
    const locSvc = safeClientGet(ctx, "locale");
    if (locSvc && typeof locSvc.subscribe === "function") {
      return locSvc.subscribe(sync);
    }
    return void 0;
  }, [ctx]);
  return locale;
}
var EMPTY_WORKSPACES = Object.freeze({
  items: [],
  archivedSessionIds: [],
  phase: "ready"
});
var EMPTY_SESSIONS = Object.freeze({
  ids: [],
  byId: {},
  phase: "ready"
});
var EMPTY_STATUS_MAP = /* @__PURE__ */ new Map();
function normalizeClientPath(p) {
  return p.replace(/[\\/]+$/, "");
}
function useResolvedSlotRuntimeState(props) {
  const workspaces = props.useWorkspaces ? props.useWorkspaces((s) => s) : EMPTY_WORKSPACES;
  const sessions = props.useSessions ? props.useSessions((s) => s) : EMPTY_SESSIONS;
  const statusMap = props.useSessionStatus ? props.useSessionStatus((s) => s) : EMPTY_STATUS_MAP;
  return computeSlotRuntimeState(props.sessionId, workspaces, sessions, statusMap);
}
function computeSlotRuntimeState(explicitSessionId, workspaces, sessions, statusMap) {
  let activeSessionId = typeof explicitSessionId === "string" && explicitSessionId.length > 0 ? explicitSessionId : void 0;
  if (!activeSessionId) {
    for (const id of sessions.ids) {
      const entry = sessions.byId[id];
      if (entry && (entry.retainedBy?.mainView ?? 0) > 0) {
        activeSessionId = id;
        break;
      }
    }
  }
  const busySet = /* @__PURE__ */ new Set();
  for (const id of sessions.ids) {
    if (statusMap.get(id)?.running === true || sessions.byId[id]?.running === true) {
      busySet.add(id);
    }
  }
  if (typeof statusMap.forEach === "function") {
    statusMap.forEach((val, id) => {
      if (val?.running === true) busySet.add(id);
    });
  }
  const busySessionIds = [...busySet];
  const activeSession = activeSessionId ? sessions.byId[activeSessionId] : void 0;
  const isTurnBusy = Boolean(activeSessionId && busySet.has(activeSessionId));
  const anySessionBusy = busySessionIds.length > 0;
  const otherSessionBusy = anySessionBusy && !isTurnBusy;
  let activeWorkspace;
  if (activeSessionId) {
    activeWorkspace = workspaces.items.find((w) => w.sessionIds.includes(activeSessionId));
  }
  if (!activeWorkspace && activeSession?.cwd) {
    const target = normalizeClientPath(activeSession.cwd);
    activeWorkspace = workspaces.items.find((w) => {
      const wp = normalizeClientPath(w.path);
      return target === wp || target.startsWith(`${wp}/`);
    });
  }
  if (!activeWorkspace && workspaces.items.length > 0) {
    activeWorkspace = workspaces.items[0];
  }
  const activeCwd = activeSession?.cwd || activeWorkspace?.path || null;
  return {
    workspaces,
    sessions,
    activeSessionId,
    activeSession,
    activeWorkspace,
    activeCwd,
    isTurnBusy,
    busySessionIds,
    anySessionBusy,
    otherSessionBusy
  };
}
function getUiWorkspace(ctx) {
  return safeClientGet(ctx, "uiWorkspace");
}
function getWorkspacesService(ctx) {
  return safeClientGet(ctx, "workspaces");
}
function getSidebarRight(ctx) {
  return safeClientGet(ctx, "sidebarRight");
}
function getClientLayoutService(ctx) {
  try {
    return safeClientGet(ctx, "layout") ?? null;
  } catch {
    return null;
  }
}
function restoreMainConversationPanel(ctx) {
  try {
    safeClientGet(ctx, "layout")?.selectPanel?.(null);
  } catch {
  }
}
function insertComposerMention(text) {
  if (typeof document !== "undefined") {
    const el = document.querySelector("[data-composer-input]");
    if (el) {
      el.focus();
      try {
        if (typeof document.execCommand === "function" && document.execCommand("insertText", false, text)) {
          return true;
        }
      } catch {
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nextVal = el.value.slice(0, start) + text + el.value.slice(end);
        const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, nextVal);
        else el.value = nextVal;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.setSelectionRange(start + text.length, start + text.length);
        return true;
      }
    }
  }
  try {
    const clip = globalThis.navigator?.clipboard;
    void clip?.writeText?.(text);
  } catch {
  }
  return false;
}
function openRightTabSafe(ctx, tabKind = "galley") {
  try {
    const right = getSidebarRight(ctx);
    right?.openTab?.(tabKind, { destination: "sidebar" });
  } catch {
  }
}
async function resolveOrCreateWorkspaceId(ctx, input) {
  if (input.workspaceId) return input.workspaceId;
  const wsSvc = getWorkspacesService(ctx);
  const snap = wsSvc?.getSnapshot?.();
  if (snap?.items) {
    const norm = normalizeClientPath(input.path);
    const found = snap.items.find((w) => normalizeClientPath(w.path) === norm);
    if (found) return found.workspaceId;
  }
  if (wsSvc && typeof wsSvc.create === "function") {
    const created = await wsSvc.create({ path: input.path, title: input.title });
    return created?.workspaceId ?? created?.id ?? null;
  }
  return null;
}
async function switchActiveCourseWorkspace(ctx, input) {
  try {
    restoreMainConversationPanel(ctx);
    const wsId = await resolveOrCreateWorkspaceId(ctx, input);
    if (!wsId) return;
    const uiWs = getUiWorkspace(ctx);
    await uiWs?.openWorkspace?.(wsId);
  } catch {
  }
}
async function startNewCourseSession(ctx, input) {
  try {
    restoreMainConversationPanel(ctx);
    const wsId = await resolveOrCreateWorkspaceId(ctx, input);
    if (!wsId) return;
    const uiWs = getUiWorkspace(ctx);
    if (input.prompt && typeof uiWs?.startSession === "function") {
      await uiWs.startSession(wsId, { prompt: input.prompt, whenDraftExists: "replace" });
      return;
    }
    if (typeof uiWs?.startSession === "function") {
      await uiWs.startSession(wsId, { whenDraftExists: "reuse" });
      return;
    }
    await uiWs?.openWorkspace?.(wsId);
  } catch {
  }
}
async function openCourseConversation(ctx, sessionId) {
  try {
    restoreMainConversationPanel(ctx);
    const uiWs = getUiWorkspace(ctx);
    await uiWs?.openSession?.(sessionId);
  } catch {
  }
}

// src/client/Brand.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function IvoryBrandMark(props) {
  const size = typeof props.size === "number" && props.size > 0 ? props.size : 20;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      "data-ivory-brand-mark": "true",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 20H19", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7 17.2H17", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "path",
          {
            d: "M9 8.2V17.2M12 8.2V17.2M15 8.2V17.2",
            stroke: "currentColor",
            strokeWidth: "1.5",
            strokeLinecap: "round"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "path",
          {
            d: "M6.5 8.2H17.5L15.8 5H8.2L6.5 8.2Z",
            stroke: "currentColor",
            strokeWidth: "1.5",
            strokeLinejoin: "round"
          }
        )
      ]
    }
  );
}
function IvoryHeroBrandMark(props) {
  const size = typeof props.size === "number" && props.size > 0 ? props.size : 32;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IvoryBrandMark, { size });
}
function createIvoryBrandName(deskStore) {
  return function IvoryBrandName() {
    const snap = useIvoryStoreSnapshot(deskStore);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ivory-brand-name", "data-testid": "ivory-brand-name", children: snap.brandTitle || "IVORY TOWER" });
  };
}

// src/client/StudioShelf.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function formatDocRightMeta(doc, locale) {
  if (doc.statusDot === "stale") {
    return translate(locale, "statusStale");
  }
  if (doc.stagedCount > 0) {
    return String(doc.stagedCount);
  }
  if (doc.statusDot === "clean" && doc.targetPages !== null) {
    return translate(locale, "statusPages", { pages: doc.targetPages });
  }
  return null;
}
function createStudioShelf(ctx, deskStore) {
  return function IvoryStudioShelf(props) {
    const locale = useIvoryLocale(ctx);
    const runtime = useResolvedSlotRuntimeState(props);
    const storeSnap = useIvoryStoreSnapshot(deskStore);
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy
    );
    const [creatingCourse, setCreatingCourse] = (0, import_react2.useState)(false);
    const [newCourseTitle, setNewCourseTitle] = (0, import_react2.useState)("");
    const [submittingCourse, setSubmittingCourse] = (0, import_react2.useState)(false);
    const [conversationsOpen, setConversationsOpen] = (0, import_react2.useState)(true);
    const { onCourseSelectEngage } = useDeskReactivity(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.anySessionBusy,
      runtime.isTurnBusy
    );
    (0, import_react2.useEffect)(() => {
      if (runtime.anySessionBusy && creatingCourse) {
        setCreatingCourse(false);
      }
    }, [runtime.anySessionBusy, creatingCourse]);
    const activeCourseTitle = desk.course?.slug === "general" && desk.course?.title === "General" ? translate(locale, "generalCourseTitle") : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, "generalCourseTitle");
    (0, import_react2.useEffect)(() => {
      syncCourseTitleToDesktop(activeCourseTitle);
    }, [activeCourseTitle]);
    const courseOptions = (0, import_react2.useMemo)(() => {
      const options = storeSnap.courses.map((c) => ({
        key: c.path,
        label: c.slug === "general" && c.title === "General" ? translate(locale, "generalCourseTitle") : c.title,
        path: c.path,
        workspaceId: c.workspaceId
      }));
      if (runtime.activeCwd) {
        const normActive = runtime.activeCwd.replace(/[\\/]+$/, "");
        const alreadyListed = options.some(
          (opt) => opt.path.replace(/[\\/]+$/, "") === normActive
        );
        if (!alreadyListed) {
          const fallbackTitle = desk.course?.title ?? runtime.activeWorkspace?.title ?? (normActive.split(/[\\/]/).pop() || normActive);
          options.unshift({
            key: runtime.activeCwd,
            label: `${fallbackTitle} (${translate(locale, "externalWorkspaceBadge")})`,
            path: runtime.activeCwd,
            workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
            isExternal: true
          });
        }
      }
      return options;
    }, [storeSnap.courses, runtime.activeCwd, runtime.activeWorkspace, desk.course, locale]);
    const selectedCourseKey = (0, import_react2.useMemo)(() => {
      if (runtime.activeCwd) {
        const normActive = runtime.activeCwd.replace(/[\\/]+$/, "");
        const match = courseOptions.find(
          (opt) => opt.path.replace(/[\\/]+$/, "") === normActive
        );
        if (match) return match.key;
      }
      return courseOptions[0]?.key ?? "";
    }, [courseOptions, runtime.activeCwd]);
    const courseConversations = (0, import_react2.useMemo)(() => {
      const archived = new Set(runtime.workspaces.archivedSessionIds ?? []);
      const wsSessionIds = runtime.activeWorkspace ? new Set(runtime.activeWorkspace.sessionIds) : null;
      const normCwd = runtime.activeCwd ? runtime.activeCwd.replace(/[\\/]+$/, "") : null;
      const list = runtime.sessions.ids.map((id) => runtime.sessions.byId[id]).filter((s) => {
        if (!s || archived.has(s.id)) return false;
        if (s.blank && s.id !== runtime.activeSessionId) return false;
        if (wsSessionIds && wsSessionIds.has(s.id)) return true;
        if (normCwd && s.cwd) {
          const sc = s.cwd.replace(/[\\/]+$/, "");
          return sc === normCwd || sc.startsWith(`${normCwd}/`);
        }
        return false;
      });
      list.sort((a, b) => b.updatedAt - a.updatedAt);
      return list;
    }, [
      runtime.workspaces.archivedSessionIds,
      runtime.activeWorkspace,
      runtime.activeCwd,
      runtime.sessions,
      runtime.activeSessionId
    ]);
    const groupedShelfItems = (0, import_react2.useMemo)(() => {
      const sources = [];
      const unitPlan = [];
      const custom = [];
      for (const item of desk.shelfItems) {
        if (item.section === "sources") sources.push(item);
        else if (item.section === "unit-plan") unitPlan.push(item);
        else custom.push(item);
      }
      return { sources, unitPlan, custom };
    }, [desk.shelfItems]);
    if (props.wide === false) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ivory-shelf-collapsed", "data-testid": "ivory-shelf-collapsed", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "button",
        {
          type: "button",
          className: "ivory-btn",
          title: translate(locale, "expandShelfLabel"),
          onClick: () => props.expandSidebar?.(),
          children: "\u2261"
        }
      ) });
    }
    const handleCourseSelectChange = (nextValue) => {
      if (nextValue === "__new__") {
        if (runtime.anySessionBusy) return;
        setCreatingCourse(true);
        return;
      }
      const chosen = courseOptions.find((opt) => opt.key === nextValue);
      if (!chosen) return;
      void switchActiveCourseWorkspace(ctx, {
        workspaceId: chosen.workspaceId,
        path: chosen.path,
        title: chosen.label
      });
    };
    const handleCreateCourseSubmit = async () => {
      if (runtime.anySessionBusy || submittingCourse) return;
      const trimmed = newCourseTitle.trim();
      if (!trimmed) return;
      setSubmittingCourse(true);
      try {
        const created = await deskStore.createCourse(trimmed);
        if (created && created.ok) {
          setNewCourseTitle("");
          setCreatingCourse(false);
          await switchActiveCourseWorkspace(ctx, {
            workspaceId: created.workspaceId,
            path: created.course.path,
            title: created.course.title
          });
        }
      } finally {
        setSubmittingCourse(false);
      }
    };
    const handleNewSession = () => {
      if (runtime.anySessionBusy || !runtime.activeCwd) return;
      void startNewCourseSession(ctx, {
        workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
        path: runtime.activeCwd,
        title: desk.course?.title ?? runtime.activeWorkspace?.title
      });
    };
    const handleSelectDocument = (packetId, boundSessionId) => {
      restoreMainConversationPanel(ctx);
      const targetSessionId = boundSessionId || runtime.activeSessionId;
      if (boundSessionId && boundSessionId !== runtime.activeSessionId) {
        void openCourseConversation(ctx, boundSessionId);
      }
      if (!runtime.isTurnBusy && runtime.activeCwd) {
        void deskStore.selectPacket({
          cwd: runtime.activeCwd,
          sessionId: targetSessionId,
          packetId
        });
      }
      openRightTabSafe(ctx, "galley");
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        try {
          window.dispatchEvent(new CustomEvent("ivory:focus-paper-edit"));
        } catch {
        }
      }
    };
    const handleCompanionClick = (item) => {
      restoreMainConversationPanel(ctx);
      if (item.rightTabKind) {
        openRightTabSafe(ctx, item.rightTabKind);
      }
      if (item.starterPrompt && !runtime.anySessionBusy && runtime.activeCwd && runtime.activeSession?.blank) {
        void startNewCourseSession(ctx, {
          workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
          path: runtime.activeCwd,
          prompt: item.starterPrompt
        });
      }
    };
    const handleRevealFolder = () => {
      if (!runtime.activeCwd) return;
      void deskStore.revealOnDisk({
        cwd: runtime.activeCwd,
        ...runtime.activeSessionId ? { sessionId: runtime.activeSessionId } : {},
        ...runtime.activeSession?.title ? { sessionTitle: runtime.activeSession.title } : {}
      });
    };
    const renderCompanionSection = (headingKey, items) => {
      if (items.length === 0) return null;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ivory-section-header", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: translate(locale, headingKey) }) }),
        items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "ivory-shelf-item",
            "data-testid": `ivory-companion-${item.id}`,
            onClick: () => handleCompanionClick(item),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-shelf-item-label", children: pickLocalized(item.label, locale) }),
              item.badge !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-meta-badge", children: String(item.badge) }) : null
            ]
          },
          item.id
        ))
      ] });
    };
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "div",
      {
        className: "ivory-shelf",
        "data-testid": "ivory-studio-shelf",
        "data-turn-busy": runtime.isTurnBusy ? "true" : "false",
        "data-any-busy": runtime.anySessionBusy ? "true" : "false",
        children: [
          runtime.otherSessionBusy ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              className: "ivory-busy-pill ivory-busy-pill-action",
              "data-testid": "ivory-turn-busy-pill",
              title: translate(locale, "turnBusyTooltip"),
              onClick: () => {
                const targetId = runtime.busySessionIds[0];
                if (targetId) void openCourseConversation(ctx, targetId);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u25D0" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: translate(locale, "turnBusyBackgroundPill") })
              ]
            }
          ) : runtime.isTurnBusy ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "div",
            {
              className: "ivory-busy-pill",
              "data-testid": "ivory-turn-busy-pill",
              title: translate(locale, "turnBusyTooltip"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u25D0" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: translate(locale, "turnBusyPill") })
              ]
            }
          ) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-shelf-top-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "select",
              {
                className: "ivory-course-select",
                "aria-label": translate(locale, "coursesLabel"),
                value: creatingCourse ? "__new__" : selectedCourseKey,
                onMouseDown: () => onCourseSelectEngage(),
                onFocus: () => onCourseSelectEngage(),
                onChange: (e) => handleCourseSelectChange(String(e?.target?.value ?? "")),
                children: [
                  courseOptions.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: opt.key, children: opt.label }, opt.key)),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "__new__", disabled: runtime.anySessionBusy, children: translate(locale, "newCourseButton") })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                className: "ivory-btn",
                "data-testid": "ivory-new-session-btn",
                disabled: runtime.anySessionBusy || !runtime.activeCwd,
                onClick: handleNewSession,
                children: translate(locale, "newSessionButton")
              }
            )
          ] }),
          creatingCourse ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-new-course-form", "data-testid": "ivory-new-course-form", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "input",
              {
                type: "text",
                className: "ivory-input",
                placeholder: translate(locale, "newCoursePlaceholder"),
                value: newCourseTitle,
                disabled: runtime.isTurnBusy || submittingCourse,
                onChange: (e) => setNewCourseTitle(String(e?.target?.value ?? "")),
                onKeyDown: (e) => {
                  if (e?.key === "Enter") {
                    e.preventDefault?.();
                    void handleCreateCourseSubmit();
                  } else if (e?.key === "Escape") {
                    setCreatingCourse(false);
                    setNewCourseTitle("");
                  }
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-shelf-top-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-btn ivory-btn-primary",
                  disabled: runtime.isTurnBusy || submittingCourse || newCourseTitle.trim().length === 0,
                  onClick: () => {
                    void handleCreateCourseSubmit();
                  },
                  children: translate(locale, "createCourseAction")
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-btn",
                  disabled: submittingCourse,
                  onClick: () => {
                    setCreatingCourse(false);
                    setNewCourseTitle("");
                  },
                  children: translate(locale, "cancelAction")
                }
              )
            ] })
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-section", "data-testid": "ivory-documents-section", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-section-header", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: translate(locale, "documentsHeading") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "ivory-section-header-actions", children: [
                desk.documents.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: desk.documents.length }) : null,
                runtime.activeCwd ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-icon-btn",
                    "data-testid": "ivory-reveal-folder-btn",
                    title: translate(locale, "openFolderTooltip"),
                    onClick: handleRevealFolder,
                    children: "\u{1F4C2}"
                  }
                ) : null
              ] })
            ] }),
            desk.documents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ivory-shelf-empty", children: translate(locale, "noDocumentsYet") }) : desk.documents.map((doc) => {
              const rightMeta = formatDocRightMeta(doc, locale);
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  className: "ivory-shelf-item",
                  "data-testid": `ivory-doc-${doc.id}`,
                  "data-active": doc.id === desk.activePacketId ? "true" : "false",
                  onClick: () => handleSelectDocument(doc.id, doc.sessionId),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-dot", "data-status": doc.statusDot, children: STATUS_DOT_GLYPHS[doc.statusDot] }),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-shelf-item-label", children: doc.title }),
                    rightMeta ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-meta-badge", children: rightMeta }) : null
                  ]
                },
                doc.id
              );
            })
          ] }),
          renderCompanionSection("sourcesHeading", groupedShelfItems.sources),
          renderCompanionSection("unitPlanHeading", groupedShelfItems.unitPlan),
          renderCompanionSection("companionHeading", groupedShelfItems.custom),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ivory-section", "data-testid": "ivory-conversations-section", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "button",
              {
                type: "button",
                className: "ivory-section-toggle",
                onClick: () => setConversationsOpen((prev) => !prev),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                    conversationsOpen ? "\u25BE " : "\u25B8 ",
                    translate(locale, "conversationsHeading")
                  ] }),
                  courseConversations.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: courseConversations.length }) : null
                ]
              }
            ),
            conversationsOpen ? courseConversations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "ivory-shelf-empty", children: translate(locale, "noConversationsYet") }) : courseConversations.map((sess) => {
              const isSessRunning = runtime.busySessionIds.includes(sess.id);
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  className: "ivory-shelf-item",
                  "data-testid": `ivory-conv-${sess.id}`,
                  "data-active": sess.id === runtime.activeSessionId ? "true" : "false",
                  onClick: () => {
                    void openCourseConversation(ctx, sess.id);
                  },
                  children: [
                    isSessRunning ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                      "span",
                      {
                        className: "ivory-dot",
                        "data-status": "staged",
                        "data-testid": `ivory-conv-running-${sess.id}`,
                        children: "\u25D0"
                      }
                    ) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "ivory-shelf-item-label", children: sess.title?.trim() || translate(locale, "untitledConversation") })
                  ]
                },
                sess.id
              );
            }) : null
          ] })
        ]
      }
    );
  };
}

// src/client/IvoryTowerSvg.tsx
var import_react4 = require("react");

// src/core/leaves.ts
var DEFAULT_STUDIO_LEAVES = Object.freeze([
  // Core Spine (locked ON)
  Object.freeze({
    id: "dsh-ivory-shell",
    group: "spine",
    labelKey: "leafIvoryShell",
    descriptionKey: "leafDescIvoryShell",
    healthEndpoint: "/api/ivory-shell/status",
    tabKind: null,
    control: null
  }),
  Object.freeze({
    id: "dsh-regisseur",
    group: "spine",
    labelKey: "leafRegisseur",
    descriptionKey: "leafDescRegisseur",
    healthEndpoint: "/api/regisseur/health",
    tabKind: null,
    control: null
  }),
  Object.freeze({
    id: "dsh-galley",
    group: "spine",
    labelKey: "leafGalley",
    descriptionKey: "leafDescGalley",
    healthEndpoint: "/api/galley/health",
    tabKind: "galley",
    control: null
  }),
  // Optional Leaves
  Object.freeze({
    id: "dsh-fundus",
    group: "leaf",
    labelKey: "leafFundus",
    descriptionKey: "leafDescFundus",
    healthEndpoint: "/api/fundus/health",
    tabKind: "fundus",
    control: null
  }),
  Object.freeze({
    id: "dsh-plates",
    group: "leaf",
    labelKey: "leafPlates",
    descriptionKey: "leafDescPlates",
    healthEndpoint: "/api/plates/health",
    tabKind: "plates",
    control: null
  }),
  Object.freeze({
    id: "dsh-morgue",
    group: "leaf",
    labelKey: "leafMorgue",
    descriptionKey: "leafDescMorgue",
    healthEndpoint: "/api/morgue/health",
    tabKind: null,
    backgroundOnly: true,
    control: Object.freeze({
      kind: "select",
      endpoint: "/api/morgue/mode",
      field: "enabled",
      valueKey: "enabled",
      options: Object.freeze([
        Object.freeze({ value: false, labelKey: "leafControlOff" }),
        Object.freeze({ value: true, labelKey: "leafControlOn" })
      ])
    })
  }),
  Object.freeze({
    id: "dsh-echo",
    group: "leaf",
    labelKey: "leafEcho",
    descriptionKey: "leafDescEcho",
    healthEndpoint: "/api/echo/health",
    tabKind: null,
    backgroundOnly: true,
    control: Object.freeze({
      kind: "select",
      endpoint: "/api/echo/mode",
      field: "mode",
      valueKey: "mode",
      options: Object.freeze([
        Object.freeze({ value: "off", labelKey: "leafControlOff" }),
        Object.freeze({ value: "course-only", labelKey: "leafControlCourseOnly" }),
        Object.freeze({ value: "full", labelKey: "leafControlFull" })
      ])
    })
  }),
  Object.freeze({
    id: "dsh-cache-pilot",
    group: "leaf",
    labelKey: "leafCachePilot",
    descriptionKey: "leafDescCachePilot",
    healthEndpoint: "/api/cache-pilot/health",
    tabKind: null,
    control: Object.freeze({
      kind: "select",
      endpoint: "/api/cache-pilot/settings",
      field: "uiMode",
      valueKey: "uiMode",
      options: Object.freeze([
        Object.freeze({ value: "off", labelKey: "leafControlOff" }),
        Object.freeze({ value: "headless", labelKey: "leafControlHeadless" }),
        Object.freeze({ value: "pill", labelKey: "leafControlPill" }),
        Object.freeze({ value: "full", labelKey: "leafControlFull" })
      ])
    })
  })
]);
function isPlainRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function isSafeRelativeApiEndpoint(endpoint) {
  if (typeof endpoint !== "string") return false;
  const trimmed = endpoint.trim();
  return trimmed.startsWith("/api/") && !trimmed.startsWith("//") && !/\s/.test(trimmed);
}
function resolveLeafLabel(locale, item, translateKey, fallback) {
  const localized = item.label?.[locale];
  if (typeof localized === "string" && localized.trim().length > 0) {
    return localized;
  }
  const english = item.label?.en;
  if (typeof english === "string" && english.trim().length > 0) {
    return english;
  }
  if (typeof item.labelKey === "string" && item.labelKey.trim().length > 0) {
    return translateKey(item.labelKey) ?? item.labelKey;
  }
  return fallback ?? item.id ?? "";
}
function readControlValue(payload, descriptor) {
  const key = descriptor?.control?.valueKey;
  if (key && key in payload) {
    const raw = payload[key];
    if (typeof raw === "string" || typeof raw === "boolean") return raw;
  }
  return null;
}
function parseObserverError(raw) {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return { site: "", message: raw.trim() };
  }
  if (!isPlainRecord(raw)) return null;
  const site = typeof raw.site === "string" ? raw.site.trim() : "";
  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  const at = typeof raw.at === "string" && raw.at.trim().length > 0 ? raw.at.trim() : void 0;
  if (!site && !message) return null;
  return at ? { site, message, at } : { site, message };
}
function deriveLeafStatus(payload, descriptor) {
  if (!isPlainRecord(payload) || payload.ok !== true) {
    return "fault";
  }
  const observerErrors = typeof payload.observerErrors === "number" && Number.isFinite(payload.observerErrors) ? Math.max(0, Math.trunc(payload.observerErrors)) : 0;
  if (observerErrors > 0) {
    return "degraded";
  }
  const controlVal = readControlValue(payload, descriptor);
  if (controlVal === "off" || controlVal === false || payload.mode === "off" || payload.enabled === false) {
    return "paused";
  }
  if (controlVal === "headless" || payload.uiMode === "headless" || descriptor?.backgroundOnly === true) {
    return "silent";
  }
  return "healthy";
}
function readDottedScalar(obj, path) {
  let cur = obj;
  for (const part of path.split(".")) {
    if (!isPlainRecord(cur) || !(part in cur)) return null;
    cur = cur[part];
  }
  return typeof cur === "string" || typeof cur === "number" || typeof cur === "boolean" ? cur : null;
}
function extractLeafSummary(payload, descriptor) {
  if (typeof payload.summary === "string" && payload.summary.trim().length > 0) {
    return payload.summary.trim();
  }
  const fields = descriptor?.summaryFields;
  if (!fields || fields.length === 0) return null;
  const parts = [];
  for (const field of fields) {
    const val = readDottedScalar(payload, field);
    if (val === null) continue;
    const label = field.split(".").pop() || field;
    parts.push(`${label}: ${String(val)}`);
  }
  return parts.length > 0 ? parts.join(" \xB7 ") : null;
}
function buildLeafSnapshot(descriptor, probe) {
  const payload = isPlainRecord(probe.payload) ? probe.payload : null;
  const payloadOk = Boolean(probe.ok && payload && payload.ok === true);
  const status = payloadOk ? deriveLeafStatus(payload, descriptor) : "fault";
  const version = payload && typeof payload.version === "string" && payload.version.trim().length > 0 ? payload.version.trim() : null;
  const summary = payload ? extractLeafSummary(payload, descriptor) : null;
  const observerErrors = payload && typeof payload.observerErrors === "number" && Number.isFinite(payload.observerErrors) ? Math.max(0, Math.trunc(payload.observerErrors)) : 0;
  const lastObserverError = payload ? parseObserverError(payload.lastObserverError) : null;
  const controlValue = payload ? readControlValue(payload, descriptor) : null;
  const errorMessage = !payloadOk ? probe.errorMessage || (payload && typeof payload.message === "string" && payload.message.trim().length > 0 ? payload.message.trim() : typeof probe.httpStatus === "number" ? `HTTP ${probe.httpStatus}` : "Unreachable") : null;
  return {
    descriptor,
    status,
    ok: payloadOk,
    version,
    summary,
    observerErrors,
    lastObserverError,
    controlValue,
    httpStatus: typeof probe.httpStatus === "number" ? probe.httpStatus : null,
    errorMessage
  };
}
function summarizeLeaves(snapshots) {
  let healthy = 0;
  let degraded = 0;
  let fault = 0;
  let paused = 0;
  let silent = 0;
  for (const snap of snapshots) {
    if (snap.status === "healthy") healthy += 1;
    else if (snap.status === "degraded") degraded += 1;
    else if (snap.status === "fault") fault += 1;
    else if (snap.status === "paused") paused += 1;
    else if (snap.status === "silent") silent += 1;
  }
  const overall = fault > 0 ? "fault" : degraded > 0 ? "degraded" : healthy > 0 ? "healthy" : paused > 0 ? "paused" : "silent";
  return {
    total: snapshots.length,
    healthy,
    degraded,
    fault,
    paused,
    silent,
    overall
  };
}

// src/client/StudioLeavesModal.tsx
var import_react3 = require("react");
var import_react_dom = require("react-dom");
var import_jsx_runtime3 = require("react/jsx-runtime");
function getLeafWashStyle(status) {
  if (status === "healthy") {
    return {
      fill: "var(--ivory-leaf-healthy)",
      fillOpacity: 0.3,
      stroke: "var(--ivory-leaf-healthy)",
      veinStroke: "var(--ivory-leaf-healthy)"
    };
  }
  if (status === "silent") {
    return {
      fill: "var(--ivory-leaf-silent)",
      fillOpacity: 0.26,
      stroke: "var(--ivory-leaf-silent)",
      veinStroke: "var(--ivory-leaf-silent)"
    };
  }
  if (status === "degraded") {
    return {
      fill: "var(--ivory-leaf-degraded)",
      fillOpacity: 0.36,
      stroke: "var(--ivory-leaf-degraded)",
      veinStroke: "var(--ivory-leaf-degraded)"
    };
  }
  if (status === "fault") {
    return {
      fill: "var(--ivory-leaf-fault)",
      fillOpacity: 0.38,
      stroke: "var(--ivory-leaf-fault)",
      veinStroke: "var(--ivory-leaf-fault)"
    };
  }
  return {
    fill: "var(--ivory-leaf-dormant)",
    fillOpacity: 0.08,
    stroke: "var(--ivory-leaf-dormant)",
    veinStroke: "var(--ivory-leaf-dormant)"
  };
}
function resolveDescriptorLabel(locale, item, fallback) {
  return resolveLeafLabel(
    locale,
    item,
    (key) => Object.prototype.hasOwnProperty.call(EN_MESSAGES, key) ? translate(locale, key) : void 0,
    fallback
  );
}
async function fetchStudioLeaves(fetchImpl) {
  const f = fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch : void 0);
  if (!f) return DEFAULT_STUDIO_LEAVES;
  try {
    const res = await f(API_ROUTES.LEAVES, {
      headers: { accept: "application/json" }
    });
    if (!res.ok) return DEFAULT_STUDIO_LEAVES;
    const payload = await res.json();
    if (!payload || payload.ok !== true || !Array.isArray(payload.leaves)) {
      return DEFAULT_STUDIO_LEAVES;
    }
    const valid = payload.leaves.filter(
      (item) => Boolean(
        item && typeof item === "object" && typeof item.id === "string" && item.id.trim().length > 0 && isSafeRelativeApiEndpoint(item.healthEndpoint) && (!item.control || isSafeRelativeApiEndpoint(item.control?.endpoint))
      )
    );
    return valid.length > 0 ? valid : DEFAULT_STUDIO_LEAVES;
  } catch {
    return DEFAULT_STUDIO_LEAVES;
  }
}
function statusLabelKey(status) {
  switch (status) {
    case "healthy":
      return "leavesStatusHealthy";
    case "degraded":
      return "leavesStatusDegraded";
    case "fault":
      return "leavesStatusFault";
    case "paused":
      return "leavesStatusPaused";
    case "silent":
      return "leavesStatusSilent";
  }
}
async function probeLeafEndpoint(descriptor, fetchImpl) {
  try {
    const res = await fetchImpl(descriptor.healthEndpoint, {
      headers: { accept: "application/json" }
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    return buildLeafSnapshot(descriptor, {
      ok: res.ok,
      httpStatus: res.status,
      payload,
      errorMessage: res.ok ? null : `HTTP ${res.status}`
    });
  } catch (err) {
    return buildLeafSnapshot(descriptor, {
      ok: false,
      httpStatus: null,
      payload: null,
      errorMessage: err instanceof Error ? err.message : String(err)
    });
  }
}
async function probeAllStudioLeaves(descriptors, fetchImpl) {
  const f = fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch : void 0);
  if (!f) return {};
  const results = await Promise.allSettled(
    descriptors.map((desc) => probeLeafEndpoint(desc, f))
  );
  const nextMap = {};
  results.forEach((entry, idx) => {
    const desc = descriptors[idx];
    if (!desc) return;
    if (entry.status === "fulfilled") {
      nextMap[desc.id] = entry.value;
    } else {
      nextMap[desc.id] = buildLeafSnapshot(desc, {
        ok: false,
        httpStatus: null,
        payload: null,
        errorMessage: entry.reason instanceof Error ? entry.reason.message : String(entry.reason)
      });
    }
  });
  return nextMap;
}
function StudioLeavesModal({
  ctx,
  open,
  locale,
  onClose,
  descriptors = DEFAULT_STUDIO_LEAVES,
  onRefreshDescriptors,
  initialSelectedId,
  initialSnapshots,
  onSnapshotsChange
}) {
  const [snapshotsById, setSnapshotsById] = (0, import_react3.useState)(
    () => initialSnapshots ?? {}
  );
  const [selectedId, setSelectedId] = (0, import_react3.useState)(
    () => initialSelectedId || descriptors[0]?.id || ""
  );
  const [loading, setLoading] = (0, import_react3.useState)(false);
  const [controlBusyId, setControlBusyId] = (0, import_react3.useState)(null);
  const [controlError, setControlError] = (0, import_react3.useState)(null);
  const [updateState, setUpdateState] = (0, import_react3.useState)(null);
  const [updateChecking, setUpdateChecking] = (0, import_react3.useState)(false);
  const desktopBridge = getIvoryDesktopBridge();
  const hasDesktopUpdater = typeof desktopBridge?.checkForUpdates === "function";
  const runUpdateCheck = async (force) => {
    const bridge = getIvoryDesktopBridge();
    if (typeof bridge?.checkForUpdates !== "function") return;
    setUpdateChecking(true);
    try {
      const res = await bridge.checkForUpdates({ force });
      if (res && typeof res === "object") {
        setUpdateState(res);
      }
    } catch (err) {
      setUpdateState({
        ok: false,
        status: "error",
        currentVersion: "",
        error: err instanceof Error ? err.message : String(err)
      });
    } finally {
      setUpdateChecking(false);
    }
  };
  const commitSnapshots = (next) => {
    setSnapshotsById(next);
    onSnapshotsChange?.(next);
  };
  const refreshAll = async () => {
    if (typeof globalThis.fetch !== "function") return;
    setLoading(true);
    setControlError(null);
    try {
      const activeDescriptors = onRefreshDescriptors ? await onRefreshDescriptors() : descriptors;
      const nextMap = await probeAllStudioLeaves(activeDescriptors, globalThis.fetch);
      commitSnapshots(nextMap);
    } finally {
      setLoading(false);
    }
  };
  (0, import_react3.useEffect)(() => {
    if (!open) return void 0;
    if (initialSnapshots && Object.keys(initialSnapshots).length > 0) {
      setSnapshotsById(initialSnapshots);
    }
    if (initialSelectedId && descriptors.some((d) => d.id === initialSelectedId)) {
      setSelectedId(initialSelectedId);
    } else if (!selectedId || !descriptors.some((d) => d.id === selectedId)) {
      setSelectedId(descriptors[0]?.id ?? "");
    }
    void refreshAll();
    if (typeof getIvoryDesktopBridge()?.checkForUpdates === "function") {
      void runUpdateCheck(false);
    }
    return void 0;
  }, [open, initialSelectedId]);
  (0, import_react3.useEffect)(() => {
    if (!open || typeof document === "undefined" || typeof document.addEventListener !== "function") {
      return void 0;
    }
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);
  if (!open) return null;
  const spineDescriptors = descriptors.filter((d) => d.group === "spine");
  const leafDescriptors = descriptors.filter((d) => d.group !== "spine");
  const orderedSnapshots = descriptors.map((d) => snapshotsById[d.id]).filter((s) => Boolean(s));
  const summary = orderedSnapshots.length > 0 ? summarizeLeaves(orderedSnapshots) : null;
  const activeDescriptor = descriptors.find((d) => d.id === selectedId) ?? descriptors[0] ?? null;
  const activeSnapshot = activeDescriptor ? snapshotsById[activeDescriptor.id] ?? null : null;
  const activeDescription = activeDescriptor ? resolveDescriptorLabel(
    locale,
    {
      label: activeDescriptor.description,
      labelKey: activeDescriptor.descriptionKey
    },
    ""
  ) : "";
  const applyControlValue = async (descriptor, control, nextValue) => {
    if (typeof globalThis.fetch !== "function" || controlBusyId) return;
    setControlBusyId(descriptor.id);
    setControlError(null);
    try {
      const res = await globalThis.fetch(control.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ [control.field]: nextValue })
      });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const body = await res.json();
          if (body?.message) msg = body.message;
        } catch {
        }
        setControlError(msg);
        return;
      }
      const updated = await probeLeafEndpoint(descriptor, globalThis.fetch);
      setSnapshotsById((prev) => {
        const nextMap = { ...prev, [descriptor.id]: updated };
        onSnapshotsChange?.(nextMap);
        return nextMap;
      });
    } catch (err) {
      setControlError(err instanceof Error ? err.message : String(err));
    } finally {
      setControlBusyId(null);
    }
  };
  const selectLeaf = (id) => {
    setSelectedId(id);
    setControlError(null);
  };
  const renderListRow = (desc) => {
    const snap = snapshotsById[desc.id] ?? null;
    const status = snap?.status ?? null;
    const wash = getLeafWashStyle(status);
    const isSelected = activeDescriptor?.id === desc.id;
    const label = resolveDescriptorLabel(locale, desc);
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        className: "ivory-leaves-list-item",
        "data-testid": `ivory-leaf-row-${desc.id}`,
        "data-leaf-id": desc.id,
        "data-leaf-status": status ?? "checking",
        "data-selected": isSelected ? "true" : "false",
        onClick: () => selectLeaf(desc.id),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: label }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "span",
            {
              className: "ivory-leaves-list-dot",
              "aria-hidden": "true",
              style: {
                backgroundColor: wash.fill,
                opacity: Math.min(1, wash.fillOpacity + 0.55),
                border: `1px solid ${wash.stroke}`
              }
            }
          )
        ]
      },
      desc.id
    );
  };
  const renderControl = (descriptor, control) => {
    const currentValue = activeSnapshot?.controlValue ?? null;
    const busy = controlBusyId === descriptor.id;
    if (control.kind === "toggle") {
      const optOff = control.options[0];
      const optOn = control.options[1];
      const isOn = optOn ? currentValue === optOn.value : Boolean(currentValue);
      const nextValue = isOn ? optOff ? optOff.value : false : optOn ? optOn.value : true;
      const activeOpt = isOn ? optOn : optOff;
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-control-row", "data-testid": `ivory-leaf-control-${descriptor.id}`, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-meta-label", children: translate(locale, "leavesControlLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-segmented", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: "ivory-leaves-seg-btn",
            "data-active": isOn ? "true" : "false",
            disabled: busy,
            onClick: () => {
              void applyControlValue(descriptor, control, nextValue);
            },
            children: activeOpt ? resolveDescriptorLabel(locale, activeOpt, String(isOn)) : String(isOn)
          }
        ) })
      ] });
    }
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-control-row", "data-testid": `ivory-leaf-control-${descriptor.id}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-meta-label", children: translate(locale, "leavesControlLabel") }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-segmented", role: "group", children: control.options.map((opt) => {
        const active = currentValue === opt.value;
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: "ivory-leaves-seg-btn",
            "data-testid": `ivory-leaf-opt-${descriptor.id}-${String(opt.value)}`,
            "data-active": active ? "true" : "false",
            disabled: busy,
            onClick: () => {
              if (!active) {
                void applyControlValue(descriptor, control, opt.value);
              }
            },
            children: resolveDescriptorLabel(locale, opt, String(opt.value))
          },
          String(opt.value)
        );
      }) })
    ] });
  };
  const overlay = /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "div",
    {
      className: "ivory-leaves-backdrop",
      "data-testid": "ivory-leaves-modal",
      ref: (el) => {
        if (!el) return;
        el.style.setProperty("position", "fixed");
        el.style.setProperty("top", "0");
        el.style.setProperty("right", "0");
        el.style.setProperty("bottom", "0");
        el.style.setProperty("left", "0");
      },
      onClick: (ev) => {
        if (ev?.target === ev?.currentTarget) {
          onClose();
        }
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "aside",
        {
          className: "ivory-leaves-drawer",
          role: "dialog",
          "aria-modal": "true",
          "aria-label": translate(locale, "leavesDrawerTitle"),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-header", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "ivory-leaves-title", children: translate(locale, "leavesDrawerTitle") }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "ivory-leaves-subtitle", children: translate(locale, "leavesDrawerSubtitle") })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-header-actions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-report-issue-btn",
                    title: translate(locale, "reportIssueTooltip"),
                    onClick: () => {
                      onClose();
                      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
                        try {
                          window.dispatchEvent(new CustomEvent("ivory:open-report-issue"));
                        } catch {
                        }
                      }
                    },
                    children: translate(locale, "reportIssueLabel")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-leaves-refresh-btn",
                    disabled: loading,
                    onClick: () => {
                      void refreshAll();
                    },
                    children: loading ? translate(locale, "leavesRefreshingLabel") : translate(locale, "leavesRefreshAction")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-leaves-close-btn",
                    onClick: onClose,
                    children: translate(locale, "leavesCloseAction")
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-body", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-summary-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: translate(locale, "leavesSelectPrompt") }),
                summary ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "span",
                  {
                    className: "ivory-leaf-badge",
                    "data-testid": "ivory-leaves-summary-badge",
                    "data-status": summary.overall,
                    children: translate(locale, "leavesSummaryHealthy", {
                      healthy: summary.healthy + summary.silent,
                      total: summary.total
                    })
                  }
                ) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-grid", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("nav", { className: "ivory-leaves-list", "aria-label": translate(locale, "leavesDrawerTitle"), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-list-heading", children: translate(locale, "leavesGroupSpine") }),
                  spineDescriptors.map(renderListRow),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-list-heading", style: { marginTop: 6 }, children: translate(locale, "leavesGroupLeaf") }),
                  leafDescriptors.map(renderListRow)
                ] }),
                activeDescriptor ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "section",
                  {
                    className: "ivory-leaves-inspector",
                    "data-testid": "ivory-leaves-inspector",
                    "data-leaf-id": activeDescriptor.id,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-inspector-head", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-inspector-name", children: resolveDescriptorLabel(locale, activeDescriptor) }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-inspector-group", children: activeDescriptor.group === "spine" ? translate(locale, "leavesGroupSpineLocked") : translate(locale, "leavesGroupLeafSingle") })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                          "span",
                          {
                            className: "ivory-leaf-badge",
                            "data-testid": "ivory-leaves-inspector-status",
                            "data-status": activeSnapshot?.status ?? "silent",
                            children: activeSnapshot ? translate(locale, statusLabelKey(activeSnapshot.status)) : translate(locale, "leavesStatusChecking")
                          }
                        )
                      ] }),
                      activeDescription ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "p",
                        {
                          className: "ivory-leaves-inspector-desc",
                          "data-testid": "ivory-leaves-inspector-desc",
                          children: activeDescription
                        }
                      ) : null,
                      activeSnapshot?.summary ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "p",
                        {
                          className: "ivory-leaves-inspector-summary",
                          "data-testid": "ivory-leaves-inspector-summary",
                          children: activeSnapshot.summary
                        }
                      ) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-meta-grid", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-meta-cell", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-meta-label", children: translate(locale, "leavesVersionLabel") }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-meta-value", "data-testid": "ivory-leaves-inspector-version", children: activeSnapshot?.version ? `v${activeSnapshot.version}` : "\u2014" })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-meta-cell", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-meta-label", children: translate(locale, "leavesObserverErrorsLabel") }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                            "div",
                            {
                              className: "ivory-leaves-meta-value",
                              "data-testid": "ivory-leaves-inspector-observer-errors",
                              children: activeSnapshot ? String(activeSnapshot.observerErrors) : "\u2014"
                            }
                          )
                        ] })
                      ] }),
                      activeSnapshot?.lastObserverError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                        "div",
                        {
                          className: "ivory-leaves-error-box",
                          "data-testid": "ivory-leaves-inspector-last-error",
                          "data-severity": "degraded",
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("strong", { children: [
                              translate(locale, "leavesLastErrorLabel"),
                              ":"
                            ] }),
                            " ",
                            activeSnapshot.lastObserverError.site ? `[${activeSnapshot.lastObserverError.site}] ` : "",
                            activeSnapshot.lastObserverError.message
                          ]
                        }
                      ) : null,
                      activeSnapshot?.status === "fault" && activeSnapshot.errorMessage ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "div",
                        {
                          className: "ivory-leaves-error-box",
                          "data-testid": "ivory-leaves-inspector-fault-error",
                          "data-severity": "fault",
                          children: activeSnapshot.errorMessage
                        }
                      ) : null,
                      activeDescriptor.control ? renderControl(activeDescriptor, activeDescriptor.control) : null,
                      controlError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "div",
                        {
                          className: "ivory-leaves-error-box",
                          "data-testid": "ivory-leaves-control-error",
                          "data-severity": "fault",
                          children: controlError
                        }
                      ) : null,
                      activeDescriptor.tabKind ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "ivory-leaves-inspector-actions", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "button",
                        {
                          type: "button",
                          className: "ivory-btn ivory-btn-primary",
                          "data-testid": `ivory-leaf-open-${activeDescriptor.id}`,
                          onClick: () => {
                            openRightTabSafe(ctx, activeDescriptor.tabKind);
                            onClose();
                          },
                          children: translate(locale, "leavesOpenTabAction")
                        }
                      ) }) : null
                    ]
                  }
                ) : null
              ] })
            ] }),
            hasDesktopUpdater ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "ivory-leaves-footer", "data-testid": "ivory-leaves-update-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "span",
                {
                  className: "ivory-leaves-update-status",
                  "data-testid": "ivory-leaves-update-status",
                  "data-status": updateState?.status ?? (updateChecking ? "checking" : "idle"),
                  title: updateState?.error || updateState?.releaseNotesSummary || void 0,
                  children: updateChecking ? translate(locale, "leavesUpdateChecking") : updateState?.status === "up-to-date" ? `${translate(locale, "leavesUpdateUpToDate")}${updateState.currentVersion ? ` \xB7 v${updateState.currentVersion.replace(/^v/i, "")}` : ""}` : updateState?.status === "error" ? translate(locale, "leavesUpdateError") : updateState?.status === "update-available" && updateState.currentVersion ? `v${updateState.currentVersion.replace(/^v/i, "")}` : ""
                }
              ),
              updateState?.status === "update-available" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-leaves-update-pill",
                  "data-testid": "ivory-leaves-update-btn",
                  onClick: () => {
                    const targetUrl = updateState.downloadUrl || updateState.releaseUrl;
                    if (!targetUrl) return;
                    const openExternal = getIvoryDesktopBridge()?.openExternalUrl;
                    if (typeof openExternal === "function") {
                      void openExternal(targetUrl);
                      return;
                    }
                    if (typeof window !== "undefined" && typeof window.open === "function") {
                      window.open(targetUrl, "_blank", "noopener,noreferrer");
                    }
                  },
                  children: translate(locale, "leavesUpdateAvailablePill", {
                    version: (updateState.latestVersion || "").replace(/^v/i, "")
                  })
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-btn",
                  "data-testid": "ivory-leaves-check-updates-btn",
                  disabled: updateChecking,
                  onClick: () => {
                    void runUpdateCheck(true);
                  },
                  children: updateChecking ? translate(locale, "leavesUpdateChecking") : translate(locale, "leavesCheckUpdatesAction")
                }
              )
            ] }) : null
          ]
        }
      )
    }
  );
  if (typeof import_react_dom.createPortal === "function" && typeof document !== "undefined" && document.body) {
    return (0, import_react_dom.createPortal)(overlay, document.body);
  }
  return overlay;
}

// src/client/IvoryTowerSvg.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function resolveDescriptorLabel2(locale, desc) {
  return resolveLeafLabel(
    locale,
    desc,
    (key) => Object.prototype.hasOwnProperty.call(EN_MESSAGES, key) ? translate(locale, key) : void 0
  );
}
function statusLabel(locale, status) {
  if (status === "healthy") return translate(locale, "leavesStatusHealthy");
  if (status === "degraded") return translate(locale, "leavesStatusDegraded");
  if (status === "fault") return translate(locale, "leavesStatusFault");
  if (status === "paused") return translate(locale, "leavesStatusPaused");
  if (status === "silent") return translate(locale, "leavesStatusSilent");
  return translate(locale, "leavesStatusChecking");
}
function IvoryTowerSvg({
  descriptors,
  snapshotsById,
  locale,
  selectedId,
  onSelectLeaf
}) {
  const spineItems = descriptors.filter((d) => d.group === "spine");
  const leafItems = descriptors.filter((d) => d.group !== "spine");
  const shaftTop = 28;
  const shaftBottom = 78;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "svg",
    {
      className: "ivory-leaves-tower-svg",
      "data-testid": "ivory-leaves-svg",
      viewBox: "0 0 40 96",
      shapeRendering: "crispEdges",
      role: "img",
      "aria-label": translate(locale, "leavesDrawerTitle"),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { "data-testid": "ivory-tower-architecture", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "20", y: "3", width: "2", height: "6", fill: "var(--ivory-ink)", fillOpacity: "0.82" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "18", y: "9", width: "6", height: "3", fill: "var(--ivory-ink)", fillOpacity: "0.72" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "16", y: "12", width: "9", height: "7", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "20", y: "14", width: "2", height: "3", fill: "var(--ivory-ink)", fillOpacity: "0.48" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "14", y: "19", width: "13", height: "3", fill: "var(--ivory-ink)", fillOpacity: "0.82" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "17", y: "22", width: "7", height: "20", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "16", y: "42", width: "9", height: "20", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "15", y: "62", width: "11", height: "21", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "22", y: "23", width: "1", height: "19", fill: "var(--ivory-ink)", fillOpacity: "0.1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "22", y: "43", width: "2", height: "19", fill: "var(--ivory-ink)", fillOpacity: "0.1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "23", y: "63", width: "2", height: "19", fill: "var(--ivory-ink)", fillOpacity: "0.1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "16", y: "74", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "18", y: "68", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "21", y: "59", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "18", y: "48", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "17", y: "36", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "21", y: "28", width: "2", height: "2", fill: "var(--ivory-ink)", fillOpacity: "0.32" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "19", y: "78", width: "3", height: "5", fill: "var(--ivory-ink)", fillOpacity: "0.55" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("g", { "data-testid": "ivory-tower-books", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "11", y: "83", width: "18", height: "3", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "9", y: "87", width: "23", height: "3", fill: "var(--ivory-paper)", stroke: "var(--ivory-ink)", strokeWidth: "1" }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "12", y: "90", width: "19", height: "1", fill: "var(--ivory-ink)", fillOpacity: "0.18" })
        ] }),
        spineItems.map((desc, idx) => {
          const snap = snapshotsById[desc.id] ?? null;
          const status = snap?.status ?? null;
          const wash = getLeafWashStyle(status);
          const isSelected = selectedId === desc.id;
          const label = resolveDescriptorLabel2(locale, desc);
          const tip = `${label} \xB7 ${statusLabel(locale, status)}`;
          const frac = spineItems.length <= 1 ? 0.5 : idx / (spineItems.length - 1);
          const y = Math.round(70 - frac * 40);
          const isDormant = status === "paused" || status === "silent";
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "g",
            {
              className: "ivory-leaf-node",
              role: "button",
              tabIndex: 0,
              "aria-label": tip,
              "data-testid": `ivory-leaf-node-${desc.id}`,
              "data-leaf-id": desc.id,
              "data-leaf-status": status ?? "checking",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                onSelectLeaf(desc.id);
              },
              onKeyDown: (ev) => {
                if (ev?.key === "Enter" || ev?.key === " ") {
                  ev?.preventDefault?.();
                  ev?.stopPropagation?.();
                  onSelectLeaf(desc.id);
                }
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("title", { children: tip }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "rect",
                  {
                    className: "ivory-spine-ring",
                    x: "18",
                    y,
                    width: "4",
                    height: "4",
                    fill: isDormant ? "var(--ivory-paper)" : wash.fill,
                    fillOpacity: isDormant ? 1 : 0.85,
                    stroke: isSelected ? "var(--ivory-ink)" : wash.stroke,
                    strokeWidth: isSelected ? 1.5 : 0.8
                  }
                )
              ]
            },
            desc.id
          );
        }),
        leafItems.map((desc, idx) => {
          const snap = snapshotsById[desc.id] ?? null;
          const status = snap?.status ?? null;
          const wash = getLeafWashStyle(status);
          const isSelected = selectedId === desc.id;
          const label = resolveDescriptorLabel2(locale, desc);
          const tip = `${label} \xB7 ${statusLabel(locale, status)}`;
          const isLeft = idx % 2 === 0;
          const frac = leafItems.length <= 1 ? 0.5 : idx / (leafItems.length - 1);
          const y = Math.round(shaftBottom - 6 - frac * (shaftBottom - shaftTop - 2));
          const isDormant = status === "paused" || status === "silent";
          const wallX = isLeft ? y < 42 ? 17 : y < 62 ? 16 : 15 : y < 42 ? 24 : y < 62 ? 25 : 26;
          const dir = isLeft ? -1 : 1;
          const stem1X = isLeft ? wallX - 3 : wallX;
          const stem2X = isLeft ? wallX - 6 : wallX + 3;
          const bladeX = isLeft ? wallX - 11 : wallX + 5;
          const tipX = isLeft ? wallX - 13 : wallX + 10;
          const lowerX = isLeft ? wallX - 8 : wallX + 4;
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "g",
            {
              className: "ivory-leaf-node",
              role: "button",
              tabIndex: 0,
              "aria-label": tip,
              "data-testid": `ivory-leaf-node-${desc.id}`,
              "data-leaf-id": desc.id,
              "data-leaf-status": status ?? "checking",
              onClick: (ev) => {
                ev?.stopPropagation?.();
                onSelectLeaf(desc.id);
              },
              onKeyDown: (ev) => {
                if (ev?.key === "Enter" || ev?.key === " ") {
                  ev?.preventDefault?.();
                  ev?.stopPropagation?.();
                  onSelectLeaf(desc.id);
                }
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("title", { children: tip }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: stem1X, y: y + 1, width: "3", height: "1", fill: "var(--ivory-ink-muted)", fillOpacity: "0.72" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: stem2X, y, width: "3", height: "1", fill: "var(--ivory-ink-muted)", fillOpacity: "0.72" }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "rect",
                  {
                    className: "ivory-leaf-blade",
                    x: bladeX,
                    y: y - 3,
                    width: "6",
                    height: "4",
                    fill: isDormant ? "var(--ivory-paper)" : wash.fill,
                    fillOpacity: isDormant ? 1 : 0.88,
                    stroke: isSelected ? "var(--ivory-ink)" : wash.stroke,
                    strokeWidth: isSelected ? 1.4 : 0.9
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "rect",
                  {
                    x: tipX,
                    y: y - 5,
                    width: "3",
                    height: "3",
                    fill: isDormant ? "var(--ivory-paper)" : wash.fill,
                    fillOpacity: isDormant ? 0.5 : 0.72,
                    stroke: wash.stroke,
                    strokeWidth: "0.75"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "rect",
                  {
                    x: lowerX + (dir < 0 ? 1 : 0),
                    y: y + 1,
                    width: "3",
                    height: "2",
                    fill: isDormant ? "none" : wash.fill,
                    fillOpacity: isDormant ? 0 : 0.55
                  }
                )
              ]
            },
            desc.id
          );
        })
      ]
    }
  );
}
function createStudioLeavesFooter(ctx) {
  return function IvoryStudioLeavesFooter(props) {
    const locale = useIvoryLocale(ctx);
    const [leavesOpen, setLeavesOpen] = (0, import_react4.useState)(false);
    const [selectedLeafId, setSelectedLeafId] = (0, import_react4.useState)(null);
    const [descriptors, setDescriptors] = (0, import_react4.useState)(
      DEFAULT_STUDIO_LEAVES
    );
    const [leafSnapshots, setLeafSnapshots] = (0, import_react4.useState)({});
    const refreshDescriptors = (0, import_react4.useCallback)(async () => {
      const next = await fetchStudioLeaves(globalThis.fetch);
      setDescriptors(next);
      return next;
    }, []);
    (0, import_react4.useEffect)(() => {
      if (typeof globalThis.fetch !== "function") return void 0;
      let cancelled = false;
      void fetchStudioLeaves(globalThis.fetch).then(async (nextDescriptors) => {
        if (cancelled) return;
        setDescriptors(nextDescriptors);
        const nextSnapshots = await probeAllStudioLeaves(nextDescriptors, globalThis.fetch);
        if (!cancelled) setLeafSnapshots(nextSnapshots);
      });
      return () => {
        cancelled = true;
      };
    }, []);
    const isCollapsed = props.wide === false;
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: isCollapsed ? "ivory-leaves-tower-plaque ivory-leaves-tower-plaque-collapsed" : "ivory-leaves-tower-plaque",
          "data-testid": "ivory-leaves-btn",
          title: translate(locale, "leavesButtonTooltip"),
          "aria-label": translate(locale, "leavesDrawerTitle"),
          onClick: () => setLeavesOpen(true),
          children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            IvoryTowerSvg,
            {
              descriptors,
              snapshotsById: leafSnapshots,
              locale,
              selectedId: leavesOpen ? selectedLeafId : null,
              onSelectLeaf: (id) => {
                setSelectedLeafId(id);
                setLeavesOpen(true);
              }
            }
          )
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        StudioLeavesModal,
        {
          ctx,
          open: leavesOpen,
          locale,
          descriptors,
          onRefreshDescriptors: refreshDescriptors,
          initialSelectedId: selectedLeafId,
          onClose: () => setLeavesOpen(false),
          initialSnapshots: leafSnapshots,
          onSnapshotsChange: setLeafSnapshots
        }
      )
    ] });
  };
}

// src/client/StartDesk.tsx
var import_react5 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
function StartDeskSurface(props) {
  const { ctx, deskStore, slotProps } = props;
  const locale = useIvoryLocale(ctx);
  const runtime = useResolvedSlotRuntimeState(slotProps);
  const desk = useDeskSnapshot(
    deskStore,
    runtime.activeCwd,
    runtime.activeSessionId,
    runtime.isTurnBusy
  );
  const [filterQuery, setFilterQuery] = (0, import_react5.useState)("");
  useDeskReactivity(
    deskStore,
    runtime.activeCwd,
    runtime.activeSessionId,
    runtime.anySessionBusy,
    runtime.isTurnBusy
  );
  const courseTitle = desk.course?.slug === "general" && desk.course?.title === "General" ? translate(locale, "generalCourseTitle") : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, "generalCourseTitle");
  (0, import_react5.useEffect)(() => {
    syncCourseTitleToDesktop(courseTitle);
  }, [courseTitle]);
  const normalizedFilter = filterQuery.trim().toLowerCase();
  const filteredCards = (0, import_react5.useMemo)(() => {
    if (!normalizedFilter) return desk.starterCards;
    return desk.starterCards.filter((card) => {
      const title = pickLocalized(card.title, locale).toLowerCase();
      const desc = pickLocalized(card.description, locale).toLowerCase();
      return title.includes(normalizedFilter) || desc.includes(normalizedFilter);
    });
  }, [desk.starterCards, locale, normalizedFilter]);
  const filteredDocs = (0, import_react5.useMemo)(() => {
    const base = desk.documents.slice(0, 5);
    if (!normalizedFilter) return base;
    return desk.documents.filter((doc) => doc.title.toLowerCase().includes(normalizedFilter)).slice(0, 5);
  }, [desk.documents, normalizedFilter]);
  const handleCardClick = (card) => {
    if (runtime.anySessionBusy || !runtime.activeCwd) return;
    const prompt = pickLocalized(card.prompt, locale);
    void startNewCourseSession(ctx, {
      workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
      path: runtime.activeCwd,
      title: courseTitle,
      prompt
    });
  };
  const handleContinueDoc = (packetId, boundSessionId) => {
    if (runtime.isTurnBusy || !runtime.activeCwd) return;
    const targetSessionId = boundSessionId && runtime.sessions.byId[boundSessionId] ? boundSessionId : boundSessionId || runtime.activeSessionId;
    if (boundSessionId) {
      void openCourseConversation(ctx, boundSessionId);
    }
    void deskStore.selectPacket({
      cwd: runtime.activeCwd,
      sessionId: targetSessionId,
      packetId
    });
    openRightTabSafe(ctx, "galley");
  };
  const showFilter = desk.starterCards.length + desk.documents.length >= 4 || filterQuery.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { className: "ivory-start-desk-shell", "data-testid": "ivory-start-desk", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ivory-start-desk-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ivory-start-desk-eyebrow", children: [
        translate(locale, "startDeskEyebrow"),
        " \xB7 ",
        courseTitle
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h2", { className: "ivory-start-desk-title", children: translate(locale, "startDeskHeading") }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "ivory-start-desk-sub", children: translate(locale, "startDeskSubheading", { course: courseTitle }) })
    ] }),
    showFilter ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "input",
      {
        type: "search",
        className: "ivory-input",
        placeholder: translate(locale, "filterPlaceholder"),
        value: filterQuery,
        onChange: (e) => setFilterQuery(String(e?.target?.value ?? ""))
      }
    ) : null,
    filteredCards.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ivory-starter-grid", "data-testid": "ivory-starter-grid", children: filteredCards.map((card) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
      "button",
      {
        type: "button",
        className: "ivory-starter-card",
        "data-testid": `ivory-starter-${card.id}`,
        disabled: runtime.anySessionBusy || !runtime.activeCwd,
        onClick: () => handleCardClick(card),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ivory-starter-card-title", children: pickLocalized(card.title, locale) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ivory-starter-card-desc", children: pickLocalized(card.description, locale) })
        ]
      },
      card.id
    )) }) : null,
    filteredDocs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ivory-section", "data-testid": "ivory-continue-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ivory-section-header", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: translate(locale, "continueHeading") }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ivory-continue-list", children: filteredDocs.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "button",
        {
          type: "button",
          className: "ivory-continue-chip",
          disabled: runtime.isTurnBusy,
          onClick: () => handleContinueDoc(doc.id, doc.sessionId),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ivory-dot", "data-status": doc.statusDot, children: STATUS_DOT_GLYPHS[doc.statusDot] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: doc.title })
          ]
        },
        doc.id
      )) })
    ] }) : null,
    filteredCards.length === 0 && filteredDocs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "ivory-shelf-empty", children: translate(locale, "noMatchingItems") }) : null
  ] }) });
}
function createStartDeskFrame(ctx, deskStore) {
  return function IvoryStartDeskFrame(props) {
    const isHero = Boolean(props.hero);
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ivory-hero-wrapper", "data-ivory-hero": isHero ? "true" : "false", children: [
      isHero ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(StartDeskSurface, { ctx, deskStore, slotProps: props }) : null,
      props.children
    ] });
  };
}

// src/client/StagedBanner.tsx
var import_react6 = require("react");
var import_jsx_runtime6 = require("react/jsx-runtime");
function createStagedBanner(ctx, deskStore) {
  return function IvoryStagedBanner(props) {
    const locale = useIvoryLocale(ctx);
    const runtime = useResolvedSlotRuntimeState(props);
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy
    );
    const lockRef = (0, import_react6.useRef)(null);
    (0, import_react6.useEffect)(() => {
      if (!runtime.otherSessionBusy || typeof document === "undefined") {
        return void 0;
      }
      const el = lockRef.current;
      let container = el?.parentElement ?? null;
      for (let i = 0; i < 4 && container; i++) {
        if (container.querySelector('textarea, [contenteditable="true"]')) {
          break;
        }
        container = container.parentElement;
      }
      if (!container) return void 0;
      const blockEvent = (ev) => {
        const target = ev.target;
        if (el && target && el.contains(target)) {
          return;
        }
        if (target && (target.tagName === "TEXTAREA" || target.getAttribute?.("contenteditable") === "true" || target.closest?.('textarea, [contenteditable="true"]'))) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      };
      container.addEventListener("keydown", blockEvent, true);
      container.addEventListener("beforeinput", blockEvent, true);
      container.addEventListener("paste", blockEvent, true);
      return () => {
        container?.removeEventListener("keydown", blockEvent, true);
        container?.removeEventListener("beforeinput", blockEvent, true);
        container?.removeEventListener("paste", blockEvent, true);
      };
    }, [runtime.otherSessionBusy]);
    const activeDoc = desk.activePacketId ? desk.documents.find((doc) => doc.id === desk.activePacketId) : void 0;
    const hasStaged = Boolean(activeDoc && activeDoc.stagedCount > 0);
    if (!runtime.otherSessionBusy && !hasStaged) {
      return null;
    }
    const bannerCopy = activeDoc && activeDoc.stagedCount === 1 ? translate(locale, "stagedBannerSingle") : translate(locale, "stagedBannerPlural", { count: activeDoc?.stagedCount ?? 0 });
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      runtime.otherSessionBusy ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
        "div",
        {
          ref: lockRef,
          className: "ivory-readonly-banner",
          "data-ivory-readonly-lock": "true",
          "data-testid": "ivory-readonly-banner",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ivory-staged-banner-text", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ivory-dot", "data-status": "staged", children: "\u25D0" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: translate(locale, "readOnlyWhileBusyBanner") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
              "button",
              {
                type: "button",
                className: "ivory-btn",
                "data-testid": "ivory-jump-active-btn",
                onClick: () => {
                  const targetId = runtime.busySessionIds[0];
                  if (targetId) void openCourseConversation(ctx, targetId);
                },
                children: translate(locale, "jumpToActiveAction")
              }
            )
          ]
        }
      ) : null,
      hasStaged ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ivory-staged-banner", "data-testid": "ivory-staged-banner", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "ivory-staged-banner-text", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "ivory-dot", "data-status": "staged", children: "\u25D0" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: bannerCopy })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "button",
          {
            type: "button",
            className: "ivory-btn ivory-btn-primary",
            onClick: () => openRightTabSafe(ctx, "galley"),
            children: translate(locale, "reviewAction")
          }
        )
      ] }) : null
    ] });
  };
}

// src/client/StatusBar.tsx
var import_react7 = require("react");

// src/core/reportLinks.ts
var SUPPORT_EMAIL = "support@the-ivory-tower.app";
var GITHUB_NEW_ISSUE_URL = "https://github.com/janpauldahlke/the-ivory-tower/issues/new";
var MAX_REPORT_LINK_CHARS = 1800;
var REPORT_SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{8,}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+=/]{8,}/gi,
  /\b(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|serperApiKey)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
  /(?:^|[\s"'])(?:\.env|\.credentials\.ya?ml)(?:$|[\s"'])/gim,
  /(?:OPENAI|ANTHROPIC|DEEPSEEK|HF|HUGGINGFACE|AWS|GOOGLE|PAULINE|SERPER)[_A-Z0-9]*(?:KEY|TOKEN|SECRET)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi
];
var REPORT_JSON_SECRET_VALUE_RE = /"(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|password|serperApiKey)"\s*:\s*"[^"]+"/gi;
function scrubReportText(raw) {
  if (typeof raw !== "string" || raw.length === 0) return "";
  let out = raw;
  for (const pattern of REPORT_SECRET_PATTERNS) {
    out = out.replace(pattern, "[REDACTED]");
  }
  out = out.replace(REPORT_JSON_SECRET_VALUE_RE, (match) => {
    const colon = match.indexOf(":");
    if (colon < 0) return '"[REDACTED]"';
    return `${match.slice(0, colon + 1)} "[REDACTED]"`;
  });
  return out;
}
function sanitizeLine(raw) {
  if (typeof raw !== "string") return "";
  return scrubReportText(raw).replace(/\s+/g, " ").trim();
}
function sanitizeBlock(raw) {
  if (typeof raw !== "string") return "";
  return scrubReportText(raw).trim();
}
function buildReportBody(input) {
  const version = sanitizeLine(input.appVersion) || "unknown";
  const platform = sanitizeLine(input.platform);
  const arch = sanitizeLine(input.arch);
  const envLine = platform ? arch ? `${platform} (${arch})` : platform : arch ? `unknown (${arch})` : "unknown";
  const summary = sanitizeBlock(input.summary);
  const steps = sanitizeBlock(input.stepsToReproduce);
  const bundleName = sanitizeLine(input.bundleName);
  const lines = [
    `Version: ${version}`,
    `Platform: ${envLine}`,
    "",
    "## Summary",
    summary || "(none)"
  ];
  if (steps) {
    lines.push("", "## Steps to reproduce", steps);
  }
  lines.push(
    "",
    bundleName ? `Local scrubbed diagnostics bundle saved under: _diagnostics/${bundleName}` : "Local scrubbed diagnostics bundle saved under: _diagnostics/"
  );
  return lines.join("\n");
}
var TRUNCATION_SUFFIX = "\n\n... (truncated)";
function safeSliceUtf16(str, end) {
  if (end <= 0) return "";
  if (end >= str.length) return str;
  const last = str.charCodeAt(end - 1);
  if (last >= 55296 && last <= 56319) {
    return str.slice(0, end - 1);
  }
  return str.slice(0, end);
}
function fitEncodedUrl(buildUrl, rawTitle, rawBody, maxChars) {
  let title = safeSliceUtf16(rawTitle, 140).trim() || "Issue report";
  const full = buildUrl(title, rawBody);
  if (full.length <= maxChars) return full;
  while (title.length > 1 && buildUrl(title, "").length > maxChars) {
    title = safeSliceUtf16(title, Math.max(1, Math.floor(title.length * 0.75))).trim();
  }
  if (buildUrl(title, "").length > maxChars) {
    return buildUrl("", "").slice(0, maxChars);
  }
  const suffixFits = buildUrl(title, TRUNCATION_SUFFIX).length <= maxChars;
  const suffix = suffixFits ? TRUNCATION_SUFFIX : "";
  let lo = 0;
  let hi = rawBody.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = `${safeSliceUtf16(rawBody, mid).trimEnd()}${suffix}`;
    if (buildUrl(title, candidate).length <= maxChars) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const truncatedBody = `${safeSliceUtf16(rawBody, lo).trimEnd()}${suffix}`;
  const finalUrl = buildUrl(title, truncatedBody);
  return finalUrl.length <= maxChars ? finalUrl : buildUrl(title, "");
}
function buildGithubIssueUrl(input) {
  const title = sanitizeLine(input.title) || "Issue report";
  const body = buildReportBody(input);
  return fitEncodedUrl(
    (t, b) => {
      const qs = new URLSearchParams({ title: t, body: b }).toString();
      return `${GITHUB_NEW_ISSUE_URL}?${qs}`;
    },
    title,
    body,
    MAX_REPORT_LINK_CHARS
  );
}
function buildPlainReportText(input) {
  const title = sanitizeLine(input.title) || "Issue report";
  const body = buildReportBody(input);
  return `To: ${SUPPORT_EMAIL}
Subject: [Ivory Tower] ${title}

${body}`;
}
function buildSupportMailtoUrl(input) {
  const title = sanitizeLine(input.title) || "Issue report";
  const subject = `[Ivory Tower] ${title}`;
  const body = buildReportBody(input);
  return fitEncodedUrl(
    (s, b) => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`,
    subject,
    body,
    MAX_REPORT_LINK_CHARS
  );
}

// src/client/StatusBar.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
var AUTO_FOLLOW_STORAGE_KEY = "ivory-shell:auto-follow";
var VALID_ORGANS = /* @__PURE__ */ new Set(["web-missions", "fundus", "plates", "galley"]);
function readAutoFollowPref(storage) {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
    const raw = s?.getItem?.(AUTO_FOLLOW_STORAGE_KEY);
    if (raw === "false" || raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}
function writeAutoFollowPref(enabled, storage) {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null);
    s?.setItem?.(AUTO_FOLLOW_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
  }
}
function shouldTriggerAutoFollow(params) {
  if (!params.autoFollow || !params.isTurnBusy || !params.sessionId || !params.nextOrgan) {
    return false;
  }
  if (params.pausedSessionId === params.sessionId) {
    return false;
  }
  return params.prevOrgan !== params.nextOrgan;
}
function isManualRightbarTabTarget(target) {
  const el = target;
  if (!el || typeof el.closest !== "function") return false;
  return Boolean(
    el.closest('[data-sidebar-right] [role="tab"]') || el.closest("[data-sidebar-right] header") || el.closest('[role="tablist"] [role="tab"]')
  );
}
function formatLiveStagePill(activity, locale) {
  const step = Math.max(1, activity.stepCount || 1);
  if (activity.organ === "web-missions") {
    return translate(locale, "stageWebMission", { step });
  }
  if (activity.organ === "fundus") {
    return translate(locale, "stageFundus", { step });
  }
  if (activity.organ === "plates") {
    const shortLabel = activity.label && activity.label.trim() ? activity.label.trim().slice(0, 22) : `#${step}`;
    return translate(locale, "stagePlates", { label: shortLabel, step });
  }
  return translate(locale, "stageGalley", { step });
}
function formatActiveDocProof(doc, locale) {
  const glyph = STATUS_DOT_GLYPHS[doc.statusDot];
  if (doc.statusDot === "stale") {
    return `${glyph} ${translate(locale, "statusStale")}`;
  }
  if (doc.stagedCount > 0) {
    return `${glyph} ${translate(locale, "statusStagedCount", { count: doc.stagedCount })}`;
  }
  if (doc.statusDot === "clean" && doc.targetPages !== null) {
    return `${glyph} ${translate(locale, "statusPages", { pages: doc.targetPages })}`;
  }
  if (doc.statusDot === "clean") {
    return `${glyph} ${translate(locale, "statusClean")}`;
  }
  return `${glyph} ${translate(locale, "statusDraft")}`;
}
function parseLiveActivity(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw;
  if (typeof obj.organ !== "string" || !VALID_ORGANS.has(obj.organ)) return null;
  return {
    organ: obj.organ,
    tool: typeof obj.tool === "string" ? obj.tool : "",
    label: typeof obj.label === "string" ? obj.label : "",
    ...typeof obj.targetId === "string" ? { targetId: obj.targetId } : {},
    stepCount: typeof obj.stepCount === "number" && obj.stepCount > 0 ? Math.trunc(obj.stepCount) : 1,
    ...typeof obj.updatedAt === "string" ? { updatedAt: obj.updatedAt } : {}
  };
}
function formatZoomPercent(factor) {
  return `${Math.round(factor * 100)}%`;
}
function extractBundleName(bundleDir) {
  if (typeof bundleDir !== "string" || bundleDir.trim().length === 0) return void 0;
  const trimmed = bundleDir.trim().replace(/[\\/]+$/, "");
  const idx = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  const base = idx >= 0 ? trimmed.slice(idx + 1) : trimmed;
  return base.length > 0 ? base : void 0;
}
function createStatusBar(ctx, deskStore) {
  return function IvoryStatusBar(props) {
    const locale = useIvoryLocale(ctx);
    const runtime = useResolvedSlotRuntimeState(props);
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy
    );
    useDeskReactivity(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.anySessionBusy,
      runtime.isTurnBusy
    );
    const [liveActivity, setLiveActivity] = (0, import_react7.useState)(null);
    const [autoFollow, setAutoFollow] = (0, import_react7.useState)(() => readAutoFollowPref());
    const [zoomFactor, setZoomFactor] = (0, import_react7.useState)(() => readStoredZoomFactor());
    const [reportOpen, setReportOpen] = (0, import_react7.useState)(false);
    const [reportTitle, setReportTitle] = (0, import_react7.useState)("");
    const [reportSummary, setReportSummary] = (0, import_react7.useState)("");
    const [reportSteps, setReportSteps] = (0, import_react7.useState)("");
    const [attachScreenshot, setAttachScreenshot] = (0, import_react7.useState)(true);
    const [reportBusy, setReportBusy] = (0, import_react7.useState)(false);
    const [reportDone, setReportDone] = (0, import_react7.useState)(false);
    const [reportCopied, setReportCopied] = (0, import_react7.useState)(false);
    const [reportError, setReportError] = (0, import_react7.useState)(null);
    const [submittedReport, setSubmittedReport] = (0, import_react7.useState)(null);
    const prevOrganRef = (0, import_react7.useRef)(null);
    const pausedForTurnRef = (0, import_react7.useRef)(null);
    (0, import_react7.useEffect)(() => {
      applyUiZoomFactor(zoomFactor);
    }, []);
    (0, import_react7.useEffect)(() => {
      if (!runtime.isTurnBusy || !runtime.activeSessionId) {
        pausedForTurnRef.current = null;
        prevOrganRef.current = null;
        return void 0;
      }
      if (typeof document === "undefined" || typeof document.addEventListener !== "function") {
        return void 0;
      }
      const sid = runtime.activeSessionId;
      const onPointerDown = (ev) => {
        if (isManualRightbarTabTarget(ev.target)) {
          pausedForTurnRef.current = sid;
        }
      };
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }, [runtime.isTurnBusy, runtime.activeSessionId]);
    (0, import_react7.useEffect)(() => {
      const sid = runtime.activeSessionId;
      if (!sid || typeof globalThis.fetch !== "function") {
        setLiveActivity(null);
        return void 0;
      }
      let cancelled = false;
      const pollState = async () => {
        try {
          const qs = new URLSearchParams({ sessionId: sid });
          if (runtime.activeCwd) qs.set("cwd", runtime.activeCwd);
          const res = await globalThis.fetch(`/api/regisseur/state?${qs.toString()}`, {
            headers: { accept: "application/json" }
          });
          if (!res.ok) {
            if (!cancelled) setLiveActivity(null);
            return;
          }
          const json = await res.json();
          if (cancelled) return;
          setLiveActivity(json?.ok ? parseLiveActivity(json.liveActivity) : null);
        } catch {
          if (!cancelled) setLiveActivity(null);
        }
      };
      if (!runtime.isTurnBusy) {
        setLiveActivity(null);
        void pollState();
        return () => {
          cancelled = true;
        };
      }
      void pollState();
      if (typeof window === "undefined" || typeof window.setInterval !== "function") {
        return () => {
          cancelled = true;
        };
      }
      const timer = window.setInterval(() => {
        void pollState();
      }, 900);
      return () => {
        cancelled = true;
        window.clearInterval(timer);
      };
    }, [runtime.isTurnBusy, runtime.activeSessionId, runtime.activeCwd]);
    (0, import_react7.useEffect)(() => {
      const nextOrgan = liveActivity?.organ ?? null;
      if (shouldTriggerAutoFollow({
        autoFollow,
        isTurnBusy: runtime.isTurnBusy,
        sessionId: runtime.activeSessionId,
        pausedSessionId: pausedForTurnRef.current,
        prevOrgan: prevOrganRef.current,
        nextOrgan
      }) && nextOrgan) {
        prevOrganRef.current = nextOrgan;
        openRightTabSafe(ctx, nextOrgan);
      } else if (nextOrgan) {
        prevOrganRef.current = nextOrgan;
      }
    }, [autoFollow, liveActivity, runtime.isTurnBusy, runtime.activeSessionId]);
    const toggleAutoFollow = () => {
      setAutoFollow((prev) => {
        const next = !prev;
        writeAutoFollowPref(next);
        if (next) pausedForTurnRef.current = null;
        return next;
      });
    };
    const courseTitle = desk.course?.slug === "general" && desk.course?.title === "General" ? translate(locale, "generalCourseTitle") : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, "generalCourseTitle");
    (0, import_react7.useEffect)(() => {
      syncCourseTitleToDesktop(courseTitle);
    }, [courseTitle]);
    const activeDoc = desk.activePacketId ? desk.documents.find((d) => d.id === desk.activePacketId) : void 0;
    const leftTooltipParts = [];
    if (runtime.activeSessionId) leftTooltipParts.push(runtime.activeSessionId);
    if (runtime.activeCwd) leftTooltipParts.push(runtime.activeCwd);
    const leftTooltip = leftTooltipParts.join(" \xB7 ");
    const showLiveStagePill = Boolean(runtime.isTurnBusy && liveActivity);
    const cycleZoom = () => {
      const idx = UI_ZOOM_FACTORS.indexOf(zoomFactor);
      const next = UI_ZOOM_FACTORS[(idx + 1) % UI_ZOOM_FACTORS.length] ?? 1;
      setZoomFactor(next);
      applyUiZoomFactor(next);
    };
    const openReportModal = () => {
      setReportOpen(true);
      setReportDone(false);
      setReportCopied(false);
      setReportError(null);
      setSubmittedReport(null);
      setReportTitle("");
      setReportSummary("");
      setReportSteps("");
      setAttachScreenshot(true);
    };
    (0, import_react7.useEffect)(() => {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
        return void 0;
      }
      const onOpenReport = () => openReportModal();
      window.addEventListener("ivory:open-report-issue", onOpenReport);
      return () => {
        window.removeEventListener("ivory:open-report-issue", onOpenReport);
      };
    }, []);
    const submitReport = async () => {
      if (reportBusy || typeof globalThis.fetch !== "function") return;
      const title = reportTitle.trim();
      const summary = reportSummary.trim();
      const steps = reportSteps.trim();
      if (!title || !summary) return;
      setReportBusy(true);
      setReportError(null);
      try {
        const bridge = getIvoryDesktopBridge();
        let pngBase64;
        if (attachScreenshot) {
          const capture = bridge?.captureWindowScreenshot;
          if (typeof capture === "function") {
            const shot = await capture();
            if (typeof shot === "string" && shot.length > 0) {
              pngBase64 = shot;
            }
          }
        }
        const res = await globalThis.fetch(API_ROUTES.REPORT_ISSUE, {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            title,
            summary,
            ...steps ? { stepsToReproduce: steps } : {},
            ...runtime.activeCwd ? { cwd: runtime.activeCwd } : {},
            ...pngBase64 ? { pngBase64 } : {}
          })
        });
        if (!res.ok) {
          let msg = `HTTP ${res.status}`;
          try {
            const errBody = await res.json();
            if (errBody?.message) msg = errBody.message;
          } catch {
          }
          setReportError(msg);
          return;
        }
        let bundleDir;
        let ticketPath;
        try {
          const okBody = await res.json();
          if (typeof okBody?.bundleDir === "string" && okBody.bundleDir.trim()) {
            bundleDir = okBody.bundleDir.trim();
          }
          if (typeof okBody?.ticketPath === "string" && okBody.ticketPath.trim()) {
            ticketPath = okBody.ticketPath.trim();
          }
        } catch {
        }
        let appVersion;
        if (typeof bridge?.getAppVersion === "function") {
          try {
            const v = await bridge.getAppVersion();
            if (typeof v === "string" && v.trim()) appVersion = v.trim();
          } catch {
          }
        }
        setSubmittedReport({
          title,
          summary,
          steps,
          bundleDir,
          ticketPath,
          bundleName: extractBundleName(bundleDir),
          appVersion,
          platform: bridge?.platform,
          arch: bridge?.arch
        });
        setReportDone(true);
      } catch (err) {
        setReportError(err instanceof Error ? err.message : String(err));
      } finally {
        setReportBusy(false);
      }
    };
    const handleOpenGithubIssue = () => {
      if (!submittedReport) return;
      const url = buildGithubIssueUrl({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || void 0,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName
      });
      const openExternal = getIvoryDesktopBridge()?.openExternalUrl;
      if (typeof openExternal === "function") {
        void openExternal(url);
        return;
      }
      if (typeof window !== "undefined" && typeof window.open === "function") {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    };
    const handleSendReportEmail = () => {
      if (!submittedReport) return;
      const url = buildSupportMailtoUrl({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || void 0,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName
      });
      const openExternal = getIvoryDesktopBridge()?.openExternalUrl;
      if (typeof openExternal === "function") {
        void openExternal(url);
        return;
      }
      if (typeof window !== "undefined" && window.location) {
        window.location.href = url;
      }
    };
    const handleCopyReportText = () => {
      if (!submittedReport) return;
      const text = buildPlainReportText({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || void 0,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName
      });
      void globalThis.navigator?.clipboard?.writeText?.(text).then(() => {
        setReportCopied(true);
        setTimeout(() => setReportCopied(false), 2e3);
      }).catch(() => {
      });
    };
    const handleRevealReportFolder = () => {
      if (typeof globalThis.fetch !== "function") return;
      const coursesRoot = deskStore.getSnapshot().coursesRoot;
      const bundleName = submittedReport?.bundleName;
      const payload = coursesRoot && bundleName ? { cwd: coursesRoot, subpath: `_diagnostics/${bundleName}` } : submittedReport?.bundleDir ? { cwd: submittedReport.bundleDir } : coursesRoot ? { cwd: coursesRoot, subpath: "_diagnostics" } : null;
      if (!payload) return;
      void globalThis.fetch(API_ROUTES.REVEAL, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {
      });
    };
    const [layoutRatio, setLayoutRatio] = (0, import_react7.useState)(() => {
      try {
        const stored = globalThis.localStorage?.getItem("ivory:layout-ratio");
        if (stored === "workbench-50" || stored === "workbench-70" || stored === "workbench-full") {
          return stored;
        }
      } catch {
      }
      return "workbench-70";
    });
    const [activeOrgan, setActiveOrgan] = (0, import_react7.useState)("galley");
    const [organState, setOrganState] = (0, import_react7.useState)({ galley: "none", fundus: "none", plates: "none" });
    (0, import_react7.useEffect)(() => {
      if (typeof document === "undefined") return;
      document.documentElement?.setAttribute("data-ivory-layout", layoutRatio);
      try {
        globalThis.localStorage?.setItem("ivory:layout-ratio", layoutRatio);
      } catch {
      }
    }, [layoutRatio]);
    (0, import_react7.useEffect)(() => {
      const org = liveActivity?.organ;
      if (org === "galley" || org === "fundus" || org === "plates") {
        setOrganState((prev) => ({
          ...prev,
          [org]: runtime.isTurnBusy ? "changed" : org === activeOrgan ? "none" : "fresh"
        }));
      }
    }, [liveActivity?.organ, liveActivity?.stepCount, runtime.isTurnBusy, activeOrgan]);
    (0, import_react7.useEffect)(() => {
      if (activeDoc?.statusDot === "staged") {
        setOrganState((prev) => prev.galley === "changed" ? prev : { ...prev, galley: "changed" });
      } else if (activeDoc?.statusDot === "clean") {
        setOrganState((prev) => prev.galley === "changed" ? { ...prev, galley: "fresh" } : prev);
      }
    }, [activeDoc?.statusDot]);
    const selectOrgan = (organ) => {
      setActiveOrgan(organ);
      setOrganState((prev) => ({ ...prev, [organ]: "none" }));
      openRightTabSafe(ctx, organ);
      if (organ === "galley") {
        collapseSidebarIfOpen();
      }
    };
    const autoOpenedSessionRef = (0, import_react7.useRef)(null);
    const collapseSidebarIfOpen = () => {
      try {
        const frame = document.querySelector("[data-rightbar-col]")?.parentElement;
        const alreadyCollapsed = frame?.hasAttribute("data-sidebar-collapsed");
        const layout = getClientLayoutService(ctx);
        if (!alreadyCollapsed && layout && typeof layout.toggleSidebar === "function") {
          layout.toggleSidebar();
        }
      } catch {
      }
    };
    (0, import_react7.useEffect)(() => {
      const sid = runtime.activeSessionId;
      if (!sid || runtime.activeSession?.blank) return;
      if (!desk.activePacketId) return;
      if (autoOpenedSessionRef.current === sid) return;
      autoOpenedSessionRef.current = sid;
      setActiveOrgan("galley");
      openRightTabSafe(ctx, "fundus");
      openRightTabSafe(ctx, "plates");
      openRightTabSafe(ctx, "galley");
      collapseSidebarIfOpen();
    }, [runtime.activeSessionId, runtime.activeSession?.blank, desk.activePacketId]);
    (0, import_react7.useEffect)(() => {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
      const onOpenOrgan = (ev) => {
        const organ = ev.detail?.organ;
        if (organ === "galley" || organ === "fundus" || organ === "plates") {
          selectOrgan(organ);
        }
      };
      const onFocusPaperEdit = () => {
        collapseSidebarIfOpen();
      };
      const onWorkbenchPointerDown = (ev) => {
        const target = ev.target;
        if (target && typeof target.closest === "function" && target.closest("[data-rightbar-col]")) {
          collapseSidebarIfOpen();
        }
      };
      window.addEventListener("ivory:open-organ", onOpenOrgan);
      window.addEventListener("ivory:focus-paper-edit", onFocusPaperEdit);
      document.addEventListener("pointerdown", onWorkbenchPointerDown, true);
      return () => {
        window.removeEventListener("ivory:open-organ", onOpenOrgan);
        window.removeEventListener("ivory:focus-paper-edit", onFocusPaperEdit);
        document.removeEventListener("pointerdown", onWorkbenchPointerDown, true);
      };
    }, [ctx]);
    const cycleLayoutPreset = () => {
      const next = layoutRatio === "workbench-70" ? "workbench-50" : layoutRatio === "workbench-50" ? "workbench-full" : "workbench-70";
      setLayoutRatio(next);
      if (next === "workbench-full") {
        openRightTabSafe(ctx, activeOrgan);
        collapseSidebarIfOpen();
      }
    };
    return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("footer", { className: "ivory-status-bar", "data-testid": "ivory-status-bar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-status-side", "data-testid": "ivory-status-left", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: courseTitle }),
          activeDoc ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "\xB7" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { "data-testid": "ivory-status-doc-summary", children: formatActiveDocProof(activeDoc, locale) })
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ivory-organ-strip", "data-testid": "ivory-organ-switcher", role: "tablist", children: [
          { id: "galley", icon: "\u{1F4C4}", label: translate(locale, "organGalleyLabel") },
          { id: "fundus", icon: "\u{1F3DB}\uFE0F", label: translate(locale, "organFundusLabel") },
          { id: "plates", icon: "\u{1F4D0}", label: translate(locale, "organPlatesLabel") }
        ].map((item) => {
          const dotState = organState[item.id];
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "button",
            {
              type: "button",
              role: "tab",
              className: "ivory-organ-tab",
              "data-testid": `ivory-organ-tab-${item.id}`,
              "data-active": activeOrgan === item.id ? "true" : "false",
              title: dotState !== "none" ? translate(locale, "organChangedTooltip") : item.label,
              onClick: () => selectOrgan(item.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: item.icon }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: item.label }),
                dotState !== "none" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "span",
                  {
                    className: "ivory-organ-dot",
                    "data-state": dotState,
                    "aria-label": dotState
                  }
                ) : null
              ]
            },
            item.id
          );
        }) }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-status-side", "data-testid": "ivory-status-right", children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "button",
            {
              type: "button",
              className: "ivory-status-pill",
              "data-testid": "ivory-layout-cycle-btn",
              "data-active": layoutRatio === "workbench-full" ? "true" : "false",
              title: layoutRatio === "workbench-70" ? translate(locale, "layout70Tooltip") : layoutRatio === "workbench-50" ? translate(locale, "layout50Tooltip") : translate(locale, "paperFocusTooltip"),
              onClick: cycleLayoutPreset,
              children: layoutRatio === "workbench-70" ? "\u25E7 70/30" : layoutRatio === "workbench-50" ? "\u25EB 50/50" : `\u25AD ${translate(locale, "paperFocusLabel")}`
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "button",
            {
              type: "button",
              className: "ivory-status-pill",
              "data-testid": "ivory-ui-scale-btn",
              title: `${translate(locale, "uiScaleTooltip")}: ${formatZoomPercent(zoomFactor)}`,
              onClick: cycleZoom,
              children: [
                translate(locale, "uiScaleLabel"),
                " ",
                formatZoomPercent(zoomFactor)
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            "button",
            {
              type: "button",
              className: "ivory-status-pill",
              "data-testid": "ivory-auto-follow-btn",
              "data-active": autoFollow ? "true" : "false",
              title: translate(locale, "followTooltip"),
              onClick: toggleAutoFollow,
              children: translate(locale, "followLabel")
            }
          ),
          showLiveStagePill && liveActivity ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "button",
            {
              type: "button",
              className: "ivory-status-pill",
              "data-testid": "ivory-live-stage-pill",
              "data-organ": liveActivity.organ,
              title: liveActivity.label || liveActivity.tool,
              onClick: () => openRightTabSafe(ctx, liveActivity.organ),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "ivory-dot", "data-status": "staged", children: "\u25D0" }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: formatLiveStagePill(liveActivity, locale) })
              ]
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
            "span",
            {
              className: "ivory-status-side",
              "data-testid": "ivory-turn-status",
              title: leftTooltip || void 0,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "ivory-dot", "data-status": runtime.anySessionBusy ? "staged" : "clean", children: runtime.anySessionBusy ? "\u25D0" : "\u25CF" }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: runtime.anySessionBusy ? translate(locale, "statusWorking") : translate(locale, "statusReady") })
              ]
            }
          )
        ] })
      ] }),
      reportOpen ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "div",
        {
          className: "ivory-report-backdrop",
          "data-testid": "ivory-report-modal",
          ref: (el) => {
            if (!el) return;
            el.style.setProperty("position", "fixed");
            el.style.setProperty("top", "0");
            el.style.setProperty("right", "0");
            el.style.setProperty("bottom", "0");
            el.style.setProperty("left", "0");
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-report-modal", role: "dialog", "aria-modal": "true", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ivory-report-modal-title", children: translate(locale, "reportIssueTitle") }),
            reportDone ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "ivory-report-done", children: translate(locale, "reportIssueDone") }),
              submittedReport?.bundleName ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-report-bundle-path", "data-testid": "ivory-report-bundle-name", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { children: [
                  translate(locale, "reportIssueBundleLabel"),
                  ": "
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("code", { children: submittedReport.bundleName })
              ] }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-report-optin-actions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-report-github-btn",
                    onClick: handleOpenGithubIssue,
                    children: translate(locale, "reportIssueOpenGithub")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-report-email-btn",
                    onClick: handleSendReportEmail,
                    children: translate(locale, "reportIssueSendEmail")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-report-copy-btn",
                    onClick: handleCopyReportText,
                    children: reportCopied ? translate(locale, "reportIssueCopied") : translate(locale, "reportIssueCopyText")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "ivory-btn",
                    "data-testid": "ivory-report-reveal-btn",
                    onClick: handleRevealReportFolder,
                    children: translate(locale, "reportIssueOpenFolder")
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "ivory-report-email-hint", "data-testid": "ivory-report-email-hint", children: translate(locale, "reportIssueEmailHint", { email: SUPPORT_EMAIL }) })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ivory-report-label", children: [
                translate(locale, "reportIssueTitleField"),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "input",
                  {
                    type: "text",
                    className: "ivory-input",
                    "data-testid": "ivory-report-title",
                    value: reportTitle,
                    disabled: reportBusy,
                    onChange: (e) => setReportTitle(String(e?.target?.value ?? ""))
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ivory-report-label", children: [
                translate(locale, "reportIssueNoteField"),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "textarea",
                  {
                    className: "ivory-input ivory-report-textarea",
                    "data-testid": "ivory-report-summary",
                    value: reportSummary,
                    disabled: reportBusy,
                    rows: 3,
                    onChange: (e) => setReportSummary(String(e?.target?.value ?? ""))
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ivory-report-label", children: [
                translate(locale, "reportIssueStepsField"),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "textarea",
                  {
                    className: "ivory-input ivory-report-textarea",
                    "data-testid": "ivory-report-steps",
                    value: reportSteps,
                    disabled: reportBusy,
                    rows: 2,
                    onChange: (e) => setReportSteps(String(e?.target?.value ?? ""))
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("label", { className: "ivory-report-check", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    "data-testid": "ivory-report-screenshot",
                    checked: attachScreenshot,
                    disabled: reportBusy,
                    onChange: (e) => setAttachScreenshot(Boolean(e?.target?.checked))
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: translate(locale, "reportIssueAttachScreenshot") })
              ] }),
              reportError ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "ivory-report-error", "data-testid": "ivory-report-error", children: reportError }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "ivory-report-actions", children: [
              !reportDone ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-btn ivory-btn-primary",
                  "data-testid": "ivory-report-submit",
                  disabled: reportBusy || reportTitle.trim().length === 0 || reportSummary.trim().length === 0,
                  onClick: () => {
                    void submitReport();
                  },
                  children: reportBusy ? translate(locale, "reportIssueWorking") : translate(locale, "reportIssueSubmit")
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: "ivory-btn",
                  "data-testid": "ivory-report-cancel",
                  disabled: reportBusy,
                  onClick: () => setReportOpen(false),
                  children: reportDone ? translate(locale, "reportIssueClose") : translate(locale, "reportIssueCancel")
                }
              )
            ] })
          ] })
        }
      ) : null
    ] });
  };
}

// src/client/index.tsx
var name = PLUGIN;
var inject = ["slots", "theme", "locale"];
function seedCompactTranscriptOnce(ctx) {
  const formsSvc = safeClientGet(ctx, "configForms");
  const chatForm = formsSvc?.get?.("ui-chat");
  if (!chatForm || typeof chatForm.getSnapshot !== "function") {
    return () => {
    };
  }
  let settled = false;
  let unsubscribe;
  const tryApplySeed = () => {
    if (settled) return;
    const snap = chatForm.getSnapshot();
    const val = snap?.value;
    if (!val || typeof val !== "object") return;
    settled = true;
    unsubscribe?.();
    unsubscribe = void 0;
    if (val.transcriptView == null) {
      void chatForm.set("transcriptView", "compact");
    }
    if (val.performanceUsage == null) {
      void chatForm.set("performanceUsage", "compact");
    }
  };
  tryApplySeed();
  if (!settled && typeof chatForm.subscribe === "function") {
    unsubscribe = chatForm.subscribe(() => {
      tryApplySeed();
    });
  }
  return () => {
    settled = true;
    unsubscribe?.();
    unsubscribe = void 0;
  };
}
function apply(ctx) {
  const deskStore = createIvoryDeskStore();
  ctx.effect(
    () => () => {
      deskStore.dispose();
    },
    "ivory-shell: desk store"
  );
  if (ctx.theme && typeof ctx.theme.overrideTokens === "function") {
    const disposeTheme = ctx.theme.overrideTokens(PLUGIN, IVORY_THEME_TOKENS);
    ctx.effect(() => disposeTheme, "ivory-shell: theme tokens");
  }
  ctx.effect(() => {
    if (typeof document === "undefined" || !document.head) {
      return void 0;
    }
    const styleEl = document.createElement("style");
    styleEl.setAttribute("data-dsh-ivory-shell", VERSION);
    styleEl.textContent = buildIvoryStylesheet();
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, "ivory-shell: embedded stylesheet");
  if (ctx.locale && typeof ctx.locale.register === "function") {
    const disposeLocale = ctx.locale.register("ivoryShell", {
      en: EN_MESSAGES,
      de: DE_MESSAGES,
      zh: EN_MESSAGES
    });
    ctx.effect(() => disposeLocale, "ivory-shell: locale");
  }
  ctx.effect(() => seedCompactTranscriptOnce(ctx), "ivory-shell: ui-chat compact seed");
  const slots = ctx.slots;
  if (!slots || typeof slots.register !== "function") {
    return;
  }
  const BrandName = createIvoryBrandName(deskStore);
  const StudioShelf = createStudioShelf(ctx, deskStore);
  const StudioLeavesFooter = createStudioLeavesFooter(ctx);
  const StartDeskFrame = createStartDeskFrame(ctx, deskStore);
  const StagedBanner = createStagedBanner(ctx, deskStore);
  const StatusBar = createStatusBar(ctx, deskStore);
  const disposeBrandMark = slots.register(
    { name: "sidebar.brand.mark", priority: -10 },
    IvoryBrandMark
  );
  ctx.effect(() => disposeBrandMark, "ivory-shell: slot sidebar.brand.mark");
  const disposeBrandName = slots.register(
    { name: "sidebar.brand.name", priority: -10 },
    BrandName
  );
  ctx.effect(() => disposeBrandName, "ivory-shell: slot sidebar.brand.name");
  const disposeWorkspaces = slots.register(
    { name: "sidebar.workspaces", priority: -10 },
    StudioShelf
  );
  ctx.effect(() => disposeWorkspaces, "ivory-shell: slot sidebar.workspaces");
  const registerFooterAction = () => slots.register(
    { name: "sidebar.footer.action", id: "ivory-studio-leaves", order: -10 },
    StudioLeavesFooter
  );
  const disposeFooterAction = typeof slots.inject === "function" ? slots.inject("sidebar.footer.action", registerFooterAction) : registerFooterAction();
  ctx.effect(() => disposeFooterAction, "ivory-shell: slot sidebar.footer.action");
  const disposeHeroMark = slots.register(
    { name: "conversation.hero.brand.mark", priority: -10 },
    IvoryHeroBrandMark
  );
  ctx.effect(() => disposeHeroMark, "ivory-shell: slot conversation.hero.brand.mark");
  const disposeHeroFrame = slots.register(
    { name: "conversation.hero.frame", id: "ivory-start-desk", order: -10 },
    StartDeskFrame
  );
  ctx.effect(() => disposeHeroFrame, "ivory-shell: slot conversation.hero.frame");
  const disposeInputDock = slots.register(
    { name: "conversation.input.dock", id: "ivory-staged-banner", order: -10 },
    StagedBanner
  );
  ctx.effect(() => disposeInputDock, "ivory-shell: slot conversation.input.dock");
  const disposeBottom = slots.register(
    { name: "shell.bottom", priority: -10 },
    StatusBar
  );
  ctx.effect(() => disposeBottom, "ivory-shell: slot shell.bottom");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
