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

// src/core/config.ts
import os from "node:os";
import path from "node:path";
var DEFAULT_BRAND_TITLE = "IVORY TOWER";
var ALLOWED_KEYS = /* @__PURE__ */ new Set([
  "enabled",
  "coursesRoot",
  "autoSeedGeneralCourse",
  "brandTitle",
  "compactTranscriptDefault"
]);
function expandHomePath(raw, homeDir) {
  if (raw === "~") return homeDir;
  if (raw.startsWith("~/") || raw.startsWith("~\\")) {
    return path.join(homeDir, raw.slice(2));
  }
  return raw;
}
function validateCoursesRoot(value, sourceLabel, homeDir) {
  if (typeof value !== "string") {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || /[\0\r\n]/.test(trimmed)) {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`);
  }
  const expanded = expandHomePath(trimmed, homeDir);
  if (!path.isAbsolute(expanded)) {
    throw new Error(`IvoryShellConfig: ${sourceLabel} must be a non-empty absolute path`);
  }
  return path.resolve(expanded);
}
function validateBooleanField(value, key, fallback) {
  if (value === void 0) return fallback;
  if (typeof value !== "boolean") {
    throw new Error(`IvoryShellConfig: "${key}" must be a boolean`);
  }
  return value;
}
function resolveIvoryShellConfig(rawConfig, env = process.env, homeDir = os.homedir()) {
  let obj = {};
  if (rawConfig !== void 0 && rawConfig !== null) {
    if (typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
      throw new Error("IvoryShellConfig: config must be a plain object");
    }
    obj = rawConfig;
    for (const key of Object.keys(obj)) {
      if (!ALLOWED_KEYS.has(key)) {
        throw new Error(`IvoryShellConfig: unknown key "${key}"`);
      }
    }
  }
  const enabled = validateBooleanField(obj.enabled, "enabled", true);
  const autoSeedGeneralCourse = validateBooleanField(
    obj.autoSeedGeneralCourse,
    "autoSeedGeneralCourse",
    true
  );
  const compactTranscriptDefault = validateBooleanField(
    obj.compactTranscriptDefault,
    "compactTranscriptDefault",
    true
  );
  let coursesRoot;
  if (obj.coursesRoot !== void 0) {
    coursesRoot = validateCoursesRoot(obj.coursesRoot, "coursesRoot", homeDir);
  } else if (env.IVORY_COURSES_ROOT !== void 0) {
    coursesRoot = validateCoursesRoot(env.IVORY_COURSES_ROOT, "IVORY_COURSES_ROOT", homeDir);
  } else {
    coursesRoot = path.resolve(homeDir, "IvoryTower", "Courses");
  }
  let brandTitle = DEFAULT_BRAND_TITLE;
  if (obj.brandTitle !== void 0) {
    if (typeof obj.brandTitle !== "string" || /[\r\n]/.test(obj.brandTitle)) {
      throw new Error('IvoryShellConfig: "brandTitle" must be a non-empty single-line string <= 40 chars');
    }
    const trimmed = obj.brandTitle.trim();
    if (trimmed.length === 0 || trimmed.length > 40) {
      throw new Error('IvoryShellConfig: "brandTitle" must be a non-empty single-line string <= 40 chars');
    }
    brandTitle = trimmed;
  }
  return Object.freeze({
    enabled,
    coursesRoot,
    autoSeedGeneralCourse,
    brandTitle,
    compactTranscriptDefault
  });
}

// src/core/courses.ts
import fs from "node:fs";
import path2 from "node:path";
var CourseStoreError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "CourseStoreError";
    this.code = code;
  }
};
var COURSE_METADATA_FILENAME = ".ivory-course.json";
var MAX_COURSE_SLUG_LENGTH = 48;
var SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function slugifyCourseTitle(input) {
  if (typeof input !== "string") {
    throw new CourseStoreError("INVALID_COURSE_TITLE", "Course title must be a string");
  }
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed === "." || trimmed === ".." || trimmed.includes("\0") || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(trimmed)) {
    throw new CourseStoreError(
      "INVALID_COURSE_TITLE",
      `Invalid course title: ${JSON.stringify(input)}`
    );
  }
  const umlautNormalized = trimmed.replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/ẞ/g, "ss");
  const slug = umlautNormalized.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, MAX_COURSE_SLUG_LENGTH).replace(/-+$/g, "");
  if (slug.length === 0 || slug === "." || slug === "..") {
    throw new CourseStoreError(
      "INVALID_COURSE_TITLE",
      `Course title produced an empty slug: ${JSON.stringify(input)}`
    );
  }
  return slug;
}
function validateCourseSlug(slug) {
  if (typeof slug !== "string") {
    throw new CourseStoreError("INVALID_COURSE_SLUG", "Course slug must be a string");
  }
  const normalized = slug.trim();
  if (normalized.length === 0 || normalized.length > MAX_COURSE_SLUG_LENGTH || normalized === "." || normalized === ".." || normalized.includes("/") || normalized.includes("\\") || normalized.includes("\0") || !SLUG_PATTERN.test(normalized)) {
    throw new CourseStoreError(
      "INVALID_COURSE_SLUG",
      `Invalid course slug: ${JSON.stringify(slug)}`
    );
  }
  return normalized;
}
function safeRealpath(target) {
  try {
    return fs.realpathSync(target);
  } catch {
    return path2.resolve(target);
  }
}
function readCourseMetadata(metaPath) {
  try {
    if (!fs.existsSync(metaPath)) return null;
    const raw = fs.readFileSync(metaPath, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && typeof parsed.title === "string" && parsed.title.trim().length > 0 && typeof parsed.createdAt === "string" && typeof parsed.updatedAt === "string") {
      return {
        version: 1,
        slug: typeof parsed.slug === "string" && parsed.slug.length > 0 ? parsed.slug : "",
        title: parsed.title.trim(),
        createdAt: parsed.createdAt,
        updatedAt: parsed.updatedAt
      };
    }
  } catch {
  }
  return null;
}
function writeJsonAtomic(filePath, payload) {
  const dir = path2.dirname(filePath);
  const tmpPath = path2.join(
    dir,
    `${path2.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`
  );
  const content = `${JSON.stringify(payload, null, 2)}
`;
  fs.writeFileSync(tmpPath, content, "utf8");
  fs.renameSync(tmpPath, filePath);
}
function statIsoTimestamps(dirPath) {
  try {
    const stat = fs.statSync(dirPath);
    const createdMs = stat.birthtimeMs && stat.birthtimeMs > 0 ? stat.birthtimeMs : stat.mtimeMs;
    return {
      createdAt: new Date(createdMs).toISOString(),
      updatedAt: new Date(stat.mtimeMs).toISOString()
    };
  } catch {
    const now = (/* @__PURE__ */ new Date(0)).toISOString();
    return { createdAt: now, updatedAt: now };
  }
}
var CourseStore = class {
  coursesRoot;
  constructor(coursesRoot) {
    if (typeof coursesRoot !== "string" || coursesRoot.trim().length === 0) {
      throw new CourseStoreError("COURSE_IO_ERROR", "coursesRoot must be a non-empty path");
    }
    this.coursesRoot = path2.resolve(coursesRoot);
  }
  assertContainedCourseDir(slug) {
    const rootResolved = this.coursesRoot;
    const candidate = path2.resolve(rootResolved, slug);
    const rel = path2.relative(rootResolved, candidate);
    if (!rel || rel !== slug || rel.startsWith("..") || path2.isAbsolute(rel)) {
      throw new CourseStoreError(
        "PATH_TRAVERSAL",
        `Refusing course path outside coursesRoot: ${slug}`
      );
    }
    if (fs.existsSync(rootResolved) && fs.existsSync(candidate)) {
      const rootReal = safeRealpath(rootResolved);
      const candidateReal = safeRealpath(candidate);
      const relReal = path2.relative(rootReal, candidateReal);
      if (!relReal || relReal.startsWith("..") || path2.isAbsolute(relReal)) {
        throw new CourseStoreError(
          "PATH_TRAVERSAL",
          `Course symlink escapes coursesRoot: ${slug}`
        );
      }
    }
    return candidate;
  }
  buildRecordForDir(slug, dirPath) {
    const metaPath = path2.join(dirPath, COURSE_METADATA_FILENAME);
    const meta = readCourseMetadata(metaPath);
    if (meta) {
      return Object.freeze({
        slug,
        title: meta.title,
        path: dirPath,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt
      });
    }
    const { createdAt, updatedAt } = statIsoTimestamps(dirPath);
    return Object.freeze({
      slug,
      title: slug,
      path: dirPath,
      createdAt,
      updatedAt
    });
  }
  listCourses() {
    if (!fs.existsSync(this.coursesRoot)) {
      return [];
    }
    let entries;
    try {
      entries = fs.readdirSync(this.coursesRoot, { withFileTypes: true });
    } catch {
      return [];
    }
    const records = [];
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name.startsWith("_")) continue;
      if (!entry.isDirectory()) continue;
      const dirPath = path2.join(this.coursesRoot, entry.name);
      records.push(this.buildRecordForDir(entry.name, dirPath));
    }
    records.sort((a, b) => {
      const byUpdated = b.updatedAt.localeCompare(a.updatedAt);
      if (byUpdated !== 0) return byUpdated;
      return a.title.localeCompare(b.title);
    });
    return records;
  }
  ensureCourse(input) {
    if (!input || typeof input.title !== "string") {
      throw new CourseStoreError("INVALID_COURSE_TITLE", "Course title is required");
    }
    const cleanTitle = input.title.trim();
    if (cleanTitle.length === 0 || cleanTitle === "." || cleanTitle === "..") {
      throw new CourseStoreError("INVALID_COURSE_TITLE", "Course title must not be empty");
    }
    const slug = input.slug !== void 0 ? validateCourseSlug(input.slug) : slugifyCourseTitle(cleanTitle);
    const courseDir = this.assertContainedCourseDir(slug);
    const dirExisted = fs.existsSync(courseDir);
    fs.mkdirSync(courseDir, { recursive: true });
    fs.mkdirSync(path2.join(courseDir, "galley-exports"), { recursive: true });
    fs.mkdirSync(path2.join(courseDir, "almanac"), { recursive: true });
    const metaPath = path2.join(courseDir, COURSE_METADATA_FILENAME);
    const existingMeta = readCourseMetadata(metaPath);
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (!existingMeta) {
      const metadata = {
        version: 1,
        slug,
        title: cleanTitle,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      writeJsonAtomic(metaPath, metadata);
      return {
        course: Object.freeze({
          slug,
          title: metadata.title,
          path: courseDir,
          createdAt: metadata.createdAt,
          updatedAt: metadata.updatedAt
        }),
        created: !dirExisted
      };
    }
    return {
      course: Object.freeze({
        slug,
        title: existingMeta.title,
        path: courseDir,
        createdAt: existingMeta.createdAt,
        updatedAt: existingMeta.updatedAt
      }),
      created: false
    };
  }
  resolveCourseByCwd(cwd) {
    if (typeof cwd !== "string" || cwd.trim().length === 0) {
      return null;
    }
    const resolvedCwd = path2.resolve(cwd.trim());
    const cwdReal = safeRealpath(resolvedCwd);
    const rootReal = safeRealpath(this.coursesRoot);
    const rel = path2.relative(rootReal, cwdReal);
    if (rel && !rel.startsWith("..") && !path2.isAbsolute(rel)) {
      const topSlug = rel.split(path2.sep)[0];
      if (topSlug && !topSlug.startsWith(".")) {
        const canonicalDir = path2.join(this.coursesRoot, topSlug);
        if (fs.existsSync(canonicalDir)) {
          return this.buildRecordForDir(topSlug, canonicalDir);
        }
        const { createdAt: createdAt2, updatedAt: updatedAt2 } = statIsoTimestamps(resolvedCwd);
        return Object.freeze({
          slug: topSlug,
          title: topSlug,
          path: canonicalDir,
          createdAt: createdAt2,
          updatedAt: updatedAt2
        });
      }
    }
    const base = path2.basename(resolvedCwd) || resolvedCwd;
    const { createdAt, updatedAt } = statIsoTimestamps(resolvedCwd);
    return Object.freeze({
      slug: base,
      title: base,
      path: resolvedCwd,
      createdAt,
      updatedAt,
      isExternalWorkspace: true
    });
  }
};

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
function summarizeGalleyPacket(summary, loaded, proposals, sessionId) {
  let blockCount = 0;
  let staleCount = 0;
  let targetPagesSum = 0;
  let hasTargetPages = false;
  if (loaded && loaded.sheets && typeof loaded.sheets === "object") {
    const sheetIds = Array.isArray(loaded.sheetOrder) && loaded.sheetOrder.length > 0 ? loaded.sheetOrder : Object.keys(loaded.sheets);
    const seen = /* @__PURE__ */ new Set();
    for (const sheetId of sheetIds) {
      if (seen.has(sheetId)) continue;
      seen.add(sheetId);
      const sheet = loaded.sheets[sheetId];
      if (!sheet) continue;
      const tp = sheet.geometry?.targetPages;
      if (typeof tp === "number" && Number.isFinite(tp) && tp > 0) {
        targetPagesSum += tp;
        hasTargetPages = true;
      }
      if (Array.isArray(sheet.blocks)) {
        for (const block of sheet.blocks) {
          blockCount += 1;
          if (block && block.stale) {
            staleCount += 1;
          }
        }
      }
    }
    for (const [sheetId, sheet] of Object.entries(loaded.sheets)) {
      if (seen.has(sheetId) || !sheet) continue;
      const tp = sheet.geometry?.targetPages;
      if (typeof tp === "number" && Number.isFinite(tp) && tp > 0) {
        targetPagesSum += tp;
        hasTargetPages = true;
      }
      if (Array.isArray(sheet.blocks)) {
        for (const block of sheet.blocks) {
          blockCount += 1;
          if (block && block.stale) {
            staleCount += 1;
          }
        }
      }
    }
  }
  let stagedCount = 0;
  for (const prop of proposals) {
    if (prop && prop.status === "pending") {
      stagedCount += 1;
    }
  }
  const rev = loaded ? loaded.rev : summary.rev;
  let statusDot;
  if (staleCount > 0) {
    statusDot = "stale";
  } else if (stagedCount > 0) {
    statusDot = "staged";
  } else if (blockCount > 0 && rev >= 1) {
    statusDot = "clean";
  } else {
    statusDot = "draft";
  }
  return Object.freeze({
    id: summary.id,
    title: loaded?.title ?? summary.title,
    rev,
    updatedAt: summary.updatedAt,
    statusDot,
    stagedCount,
    staleCount,
    targetPages: hasTargetPages ? targetPagesSum : null,
    reviewMode: loaded?.reviewMode === "review" ? "review" : "auto",
    ...sessionId ? { sessionId } : {}
  });
}
function resolveStarterCards(params) {
  const { cwd, galley, registeredCards } = params;
  if (registeredCards && registeredCards.length > 0) {
    return [...registeredCards].sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return a.id.localeCompare(b.id);
    });
  }
  if (galley && typeof galley.listTemplates === "function") {
    try {
      const templates = galley.listTemplates(cwd ?? void 0) ?? [];
      const workspaceTemplates = templates.filter(
        (tpl) => tpl && tpl.source === "workspace"
      );
      if (workspaceTemplates.length > 0) {
        return workspaceTemplates.slice(0, 3).map(
          (tpl, index) => Object.freeze({
            id: `template-${tpl.id}`,
            templateId: tpl.id,
            order: index * 10,
            title: Object.freeze({
              en: tpl.title,
              de: tpl.title
            }),
            description: Object.freeze({
              en: tpl.description ?? "Saved workspace template.",
              de: tpl.description ?? "Gespeicherte Vorlage dieses Bereichs."
            }),
            prompt: Object.freeze({
              en: `Open a new Galley document using the "${tpl.title}" (${tpl.id}) template and help me draft it.`,
              de: `\xD6ffne ein neues Galley-Dokument mit der Vorlage \u201E${tpl.title}\u201C (${tpl.id}) und hilf mir beim Entwurf.`
            })
          })
        );
      }
    } catch {
    }
  }
  return BUILTIN_STARTER_CARDS;
}
function buildDeskSnapshot(params) {
  const normalizedCwd = typeof params.cwd === "string" && params.cwd.trim().length > 0 ? params.cwd.trim() : null;
  const normalizedSessionId = typeof params.sessionId === "string" && params.sessionId.trim().length > 0 ? params.sessionId.trim() : null;
  const course = normalizedCwd ? params.courseStore.resolveCourseByCwd(normalizedCwd) : null;
  const galley = params.galley;
  const galleyMounted = Boolean(galley && typeof galley.getStore === "function");
  const documents = [];
  let activePacketId = null;
  if (galley && galleyMounted && normalizedCwd) {
    try {
      const store = galley.getStore(normalizedCwd);
      const summaries = store.list() ?? [];
      for (const summary of summaries) {
        const loaded = store.load(summary.id);
        const proposals = typeof store.listProposals === "function" ? store.listProposals(summary.id) ?? [] : [];
        const boundSessionId = typeof galley.getPacketSessionId === "function" ? galley.getPacketSessionId(normalizedCwd, summary.id) : null;
        documents.push(summarizeGalleyPacket(summary, loaded, proposals, boundSessionId));
      }
      documents.sort((a, b) => {
        const byUpdated = b.updatedAt.localeCompare(a.updatedAt);
        if (byUpdated !== 0) return byUpdated;
        return a.id.localeCompare(b.id);
      });
      if (normalizedSessionId && typeof galley.getSessionPacketId === "function") {
        const candidateId = galley.getSessionPacketId(normalizedCwd, normalizedSessionId);
        if (typeof candidateId === "string" && candidateId.length > 0 && documents.some((doc) => doc.id === candidateId)) {
          activePacketId = candidateId;
        }
      }
    } catch {
    }
  }
  const starterCards = resolveStarterCards({
    cwd: normalizedCwd,
    galley,
    registeredCards: params.registeredCards
  });
  const shelfItems = params.shelfItems ? [...params.shelfItems] : [];
  return Object.freeze({
    ok: true,
    cwd: normalizedCwd,
    course,
    activePacketId,
    documents,
    starterCards,
    shelfItems,
    galleyMounted
  });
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

// src/core/diagnostics.ts
import fs2 from "node:fs";
import os2 from "node:os";
import path3 from "node:path";
import { zstdDecompressSync } from "node:zlib";
var DIAGNOSTICS_DIRNAME = "_diagnostics";
var MAX_PNG_BYTES = 8 * 1024 * 1024;
var PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
var MAX_TRAJECTORY_EVENTS = 80;
var DiagnosticError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "DiagnosticError";
    this.code = code;
  }
};
var SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{8,}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+=/]{8,}/gi,
  /\b(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
  /(?:^|[\s"'])(?:\.env|\.credentials\.ya?ml)(?:$|[\s"'])/gim,
  /(?:OPENAI|ANTHROPIC|DEEPSEEK|HF|HUGGINGFACE|AWS|GOOGLE|PAULINE|SERPER)[_A-Z0-9]*(?:KEY|TOKEN|SECRET)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi
];
var JSON_SECRET_VALUE_RE = /"(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|password|serperApiKey)"\s*:\s*"[^"]+"/gi;
function sanitizeFileHandleMarkers(text) {
  return text.replace(
    /\[File "([^"]+)"(\s*\([^)]*\):\s*verbatim read-only copy saved at ")([^"]+)("\.\])/g,
    (_m, name, mid, absPath, end) => `[File "${name}"${mid}${path3.basename(absPath)}${end}`
  );
}
function redactSecrets(input) {
  if (typeof input !== "string" || input.length === 0) return input;
  let out = input;
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, "[REDACTED]");
  }
  out = out.replace(JSON_SECRET_VALUE_RE, (match) => {
    const colon = match.indexOf(":");
    if (colon < 0) return '"[REDACTED]"';
    return `${match.slice(0, colon + 1)} "[REDACTED]"`;
  });
  return out;
}
function isValidPngBase64(pngBase64) {
  if (typeof pngBase64 !== "string" || pngBase64.trim().length === 0) {
    return { ok: false, code: "INVALID_PNG", message: "pngBase64 must be a non-empty base64 string" };
  }
  let bytes;
  try {
    const cleaned = pngBase64.replace(/^data:image\/png;base64,/i, "").replace(/\s+/g, "");
    bytes = Buffer.from(cleaned, "base64");
  } catch {
    return { ok: false, code: "INVALID_PNG", message: "pngBase64 is not valid base64" };
  }
  if (bytes.length === 0) {
    return { ok: false, code: "INVALID_PNG", message: "Decoded PNG is empty" };
  }
  if (bytes.length > MAX_PNG_BYTES) {
    return {
      ok: false,
      code: "PNG_TOO_LARGE",
      message: `PNG exceeds ${MAX_PNG_BYTES} bytes`
    };
  }
  if (bytes.length < PNG_MAGIC.length || !bytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
    return { ok: false, code: "INVALID_PNG", message: "Decoded bytes are not a PNG (magic-byte mismatch)" };
  }
  return { ok: true, bytes };
}
function safeSlugFromTitle(title) {
  try {
    return slugifyCourseTitle(title).slice(0, 32);
  } catch {
    return "issue";
  }
}
function filesystemSafeIso(date = /* @__PURE__ */ new Date()) {
  return date.toISOString().replace(/[:.]/g, "-");
}
function encodeCoursePathHint(coursePath) {
  if (!coursePath || !coursePath.trim()) return null;
  const slug = coursePath.replace(/[/\\]+/g, "-").replace(/^-+|-+$/g, "");
  return slug ? `--${slug}--` : null;
}
function pickNewestSessionFile(sessionsDir, preferredCoursePath) {
  if (!fs2.existsSync(sessionsDir)) return null;
  const preferredDirName = encodeCoursePathHint(preferredCoursePath);
  let bestPreferred = null;
  let bestAny = null;
  const visit = (dir, depth, inPreferred) => {
    if (depth > 3) return;
    let entries;
    try {
      entries = fs2.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path3.join(dir, entry.name);
      if (entry.isDirectory()) {
        const nextPreferred = inPreferred || preferredDirName !== null && entry.name === preferredDirName;
        visit(full, depth + 1, nextPreferred);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!entry.name.endsWith(".jsonl") && !entry.name.endsWith(".jsonl.zstd")) continue;
      try {
        const st = fs2.statSync(full);
        if (!bestAny || st.mtimeMs > bestAny.mtimeMs) {
          bestAny = { path: full, mtimeMs: st.mtimeMs };
        }
        if (inPreferred && (!bestPreferred || st.mtimeMs > bestPreferred.mtimeMs)) {
          bestPreferred = { path: full, mtimeMs: st.mtimeMs };
        }
      } catch {
      }
    }
  };
  visit(sessionsDir, 0, false);
  const chosen = bestPreferred ?? bestAny;
  return chosen?.path ?? null;
}
function readTrajectoryRaw(filePath) {
  try {
    const buf = fs2.readFileSync(filePath);
    if (filePath.endsWith(".zstd")) {
      return zstdDecompressSync(buf).toString("utf8");
    }
    return buf.toString("utf8");
  } catch {
    return null;
  }
}
function sanitizeTrajectoryTail(rawJsonl, limit = MAX_TRAJECTORY_EVENTS) {
  const lines = rawJsonl.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const events = [];
  for (const line of lines) {
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
    const obj = parsed;
    const type = typeof obj.type === "string" ? obj.type : typeof obj.event === "string" ? obj.event : "";
    const data = obj.data && typeof obj.data === "object" && !Array.isArray(obj.data) ? obj.data : obj;
    const isCompaction = type.startsWith("compaction/") || typeof type === "string" && type.includes("compaction") || data.kind === "compaction";
    const isToolish = type === "tools/result" || type === "tool/result" || type === "tools/execute" || type === "tool_call" || type === "tool_result" || typeof data.name === "string" || typeof data.tool === "string" || typeof data.toolName === "string";
    const isAttachmentIntake = type === "ivory:attachment-admitted" || type === "attachment-admitted" || type.includes("attachment") || data.actor === "human" && (typeof data.attachmentId === "string" || typeof data.sourceId === "string");
    let fileHandleMessage;
    if (typeof data.message === "string" && /\[File "/.test(data.message)) {
      fileHandleMessage = data.message;
    } else if (typeof data.text === "string" && /\[File "/.test(data.text)) {
      fileHandleMessage = data.text;
    } else if (typeof obj.message === "string" && /\[File "/.test(obj.message)) {
      fileHandleMessage = obj.message;
    }
    if (!isCompaction && !isToolish && !isAttachmentIntake && !fileHandleMessage) continue;
    const toolName = typeof data.name === "string" && data.name || typeof data.tool === "string" && data.tool || typeof data.toolName === "string" && data.toolName || (isAttachmentIntake ? "admit_attachment" : void 0) || void 0;
    const durationRaw = data.durationMs ?? data.duration_ms ?? data.elapsedMs ?? data.elapsed_ms;
    const durationMs = typeof durationRaw === "number" && Number.isFinite(durationRaw) ? Math.round(durationRaw) : void 0;
    const isError = data.isError === true || data.error === true || typeof data.error === "string" || data.ok === false || typeof data.errorCode === "string";
    let message;
    if (isAttachmentIntake) {
      const filename = typeof data.filename === "string" ? data.filename : "attachment";
      const code = typeof data.errorCode === "string" ? data.errorCode : void 0;
      const sourceId = typeof data.sourceId === "string" ? data.sourceId : void 0;
      const detail = typeof data.errorMessage === "string" && data.errorMessage || typeof data.message === "string" && data.message || "";
      message = code ? `attachment "${filename}" rejected (${code}${detail ? `: ${detail}` : ""})` : sourceId ? `attachment "${filename}" \u2192 ${sourceId}` : detail || `attachment "${filename}"`;
    } else if (typeof data.message === "string") message = data.message;
    else if (typeof data.error === "string") message = data.error;
    else if (data.error && typeof data.error === "object") {
      const errObj = data.error;
      if (typeof errObj.message === "string") message = errObj.message;
    } else if (fileHandleMessage) {
      message = fileHandleMessage;
    }
    const scrubbedMessage = message ? redactSecrets(sanitizeFileHandleMarkers(message)).slice(0, 400) : void 0;
    events.push({
      type: type || (isAttachmentIntake ? "ivory:attachment-admitted" : isCompaction ? "compaction/*" : "tool"),
      ...toolName ? { tool: redactSecrets(toolName) } : {},
      ...durationMs !== void 0 ? { durationMs } : {},
      ...isError ? { isError: true } : {},
      ...scrubbedMessage ? { message: scrubbedMessage } : {},
      ...isCompaction ? { compaction: true } : {}
    });
  }
  return events.slice(-Math.max(1, limit));
}
function collectTrajectoryTail(dshHome, preferredCoursePath) {
  const home = (typeof dshHome === "string" && dshHome.trim() ? dshHome.trim() : process.env.DSH_HOME?.trim()) || "";
  if (!home) {
    return { source: null, events: [] };
  }
  const sessionsDir = path3.join(home, "sessions");
  const newest = pickNewestSessionFile(sessionsDir, preferredCoursePath);
  if (!newest) return { source: null, events: [] };
  const raw = readTrajectoryRaw(newest);
  if (!raw) return { source: newest, events: [] };
  return { source: path3.basename(path3.dirname(newest)) + "/" + path3.basename(newest), events: sanitizeTrajectoryTail(raw) };
}
function writeJsonAtomic2(filePath, payload) {
  const dir = path3.dirname(filePath);
  const tmpPath = path3.join(
    dir,
    `${path3.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`
  );
  fs2.writeFileSync(tmpPath, `${JSON.stringify(payload, null, 2)}
`, "utf8");
  fs2.renameSync(tmpPath, filePath);
}
async function writeIssueReport(coursesRoot, input) {
  if (!input || typeof input.title !== "string" || input.title.trim().length === 0) {
    throw new DiagnosticError("INVALID_TITLE", 'Field "title" (non-empty string) is required');
  }
  if (!input || typeof input.summary !== "string" || input.summary.trim().length === 0) {
    throw new DiagnosticError("INVALID_SUMMARY", 'Field "summary" (non-empty string) is required');
  }
  const now = input.now ?? /* @__PURE__ */ new Date();
  const title = input.title.trim();
  const summary = input.summary.trim();
  const steps = typeof input.stepsToReproduce === "string" && input.stepsToReproduce.trim() ? input.stepsToReproduce.trim() : "";
  const root = path3.resolve(coursesRoot);
  const diagnosticsRoot = path3.join(root, DIAGNOSTICS_DIRNAME);
  const folderName = `issue-${filesystemSafeIso(now)}-${safeSlugFromTitle(title)}`;
  const bundleDir = path3.join(diagnosticsRoot, folderName);
  try {
    fs2.mkdirSync(bundleDir, { recursive: true });
  } catch (err) {
    throw new DiagnosticError(
      "DIAGNOSTIC_IO_ERROR",
      err instanceof Error ? err.message : "Failed to create diagnostics bundle directory"
    );
  }
  let pngBytes = null;
  let screenshotSaved = true;
  let screenshotWarning;
  let screenshotNote = "";
  if (input.pngBase64 !== void 0) {
    const checked = isValidPngBase64(input.pngBase64);
    if (checked.ok) {
      pngBytes = checked.bytes;
    } else {
      screenshotSaved = false;
      screenshotWarning = checked.message;
      screenshotNote = `
**Screenshot note:** Skipped (${checked.code}: ${checked.message})
`;
    }
  }
  const organStatus = input.organStatus ?? {};
  const activeCourse = input.activeCourse ?? null;
  const ticketBody = [
    `# ${redactSecrets(title)}`,
    "",
    `**Timestamp:** ${now.toISOString()}`,
    `**Plugin:** ${PLUGIN}@${VERSION}`,
    `**OS:** ${os2.platform()} ${os2.release()} (${os2.arch()})`,
    `**Node:** ${process.version}`,
    `**Active course:** ${activeCourse?.title ?? "\u2014"} (${activeCourse?.slug ?? "\u2014"})`,
    `**Course path:** ${activeCourse?.path ?? "\u2014"}`,
    "",
    "## Summary",
    "",
    redactSecrets(summary),
    "",
    "## Steps to reproduce",
    "",
    steps ? redactSecrets(steps) : "_None provided._",
    "",
    "## Organ status",
    "",
    "```json",
    redactSecrets(JSON.stringify(organStatus, null, 2)),
    "```",
    ""
  ].join("\n") + screenshotNote;
  const ticketPath = path3.join(bundleDir, "ticket.md");
  fs2.writeFileSync(ticketPath, ticketBody, "utf8");
  const traj = collectTrajectoryTail(input.dshHome, activeCourse?.path);
  const trajectoryPath = path3.join(bundleDir, "trajectory-tail.json");
  writeJsonAtomic2(trajectoryPath, {
    source: traj.source,
    capturedAt: now.toISOString(),
    events: traj.events
  });
  let windowPngPath = null;
  if (pngBytes) {
    windowPngPath = path3.join(bundleDir, "window.png");
    fs2.writeFileSync(windowPngPath, pngBytes);
  }
  let revealed = false;
  if (input.reveal === true && typeof input.openDirFn === "function") {
    try {
      await input.openDirFn(bundleDir);
      revealed = true;
    } catch {
      revealed = false;
    }
  }
  return {
    ok: true,
    bundleDir,
    ticketPath,
    trajectoryPath,
    windowPngPath,
    revealed,
    screenshotSaved,
    ...screenshotWarning ? { screenshotWarning } : {}
  };
}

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

// src/core/tailTools.ts
var CREATE_COURSE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    title: {
      type: "string",
      description: 'Human course title (e.g. "Geschichte 9b", "Biology Grade 10")'
    },
    slug: {
      type: "string",
      description: "Optional URL-safe slug (lowercase kebab-case). Auto-derived from title when omitted."
    }
  },
  required: ["title"],
  additionalProperties: false
});
var REPORT_ISSUE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "Short issue title for the diagnostic ticket"
    },
    summary: {
      type: "string",
      description: "What went wrong / what you expected"
    },
    stepsToReproduce: {
      type: "string",
      description: "Optional steps to reproduce the problem"
    }
  },
  required: ["title", "summary"],
  additionalProperties: false
});
var CREATE_COURSE_SEARCH_TERMS = Object.freeze([
  "kurs",
  "kursordner",
  "ordner",
  "neu",
  "anlegen",
  "course",
  "create",
  "folder",
  "fach",
  "klasse"
]);
var REPORT_ISSUE_SEARCH_TERMS = Object.freeze([
  "fehler",
  "bug",
  "problem",
  "melden",
  "report",
  "error",
  "ticket",
  "jan"
]);
var NEXT_STEP_DE = "Kursordner angelegt. Bitte w\xE4hle links oben im Kurs-Auswahlmen\xFC diesen Kurs aus, bevor wir dort Material erstellen.";
var NEXT_STEP_EN = "Course folder created. Please select this course from the top-left course menu before we create material there.";
function createIvoryTailToolProvider(deps) {
  const createCourse = Object.freeze({
    name: "studio_create_course",
    owner: PLUGIN,
    category: "planning",
    description: "Create a new Course folder under the Ivory courses root and register it as a workspace (no sandbox denial popups).",
    searchTerms: CREATE_COURSE_SEARCH_TERMS,
    parametersSchema: CREATE_COURSE_SCHEMA,
    async execute(args) {
      if (typeof args.title !== "string" || args.title.trim().length === 0) {
        return {
          ok: false,
          code: "INVALID_COURSE_TITLE",
          message: 'Field "title" (non-empty string) is required.'
        };
      }
      if (args.slug !== void 0 && typeof args.slug !== "string") {
        return {
          ok: false,
          code: "INVALID_COURSE_SLUG",
          message: 'Field "slug" must be a string when provided.'
        };
      }
      try {
        const result = await deps.ensureCourseAndSync({
          title: args.title,
          slug: typeof args.slug === "string" ? args.slug : void 0
        });
        return {
          ok: true,
          created: result.created,
          course: result.course,
          workspaceId: result.workspaceId ?? null,
          nextStepDe: NEXT_STEP_DE,
          nextStepEn: NEXT_STEP_EN
        };
      } catch (err) {
        return {
          ok: false,
          code: "COURSE_CREATE_FAILED",
          message: err instanceof Error ? err.message : String(err)
        };
      }
    }
  });
  const reportIssue = Object.freeze({
    name: "studio_report_issue",
    owner: PLUGIN,
    category: "review",
    description: "Write a sanitized diagnostic ticket bundle silently under Courses/_diagnostics so the user can share it with Jan.",
    searchTerms: REPORT_ISSUE_SEARCH_TERMS,
    parametersSchema: REPORT_ISSUE_SCHEMA,
    async execute(args, exec) {
      if (typeof args.title !== "string" || args.title.trim().length === 0) {
        return {
          ok: false,
          code: "INVALID_TITLE",
          message: 'Field "title" (non-empty string) is required.'
        };
      }
      if (typeof args.summary !== "string" || args.summary.trim().length === 0) {
        return {
          ok: false,
          code: "INVALID_SUMMARY",
          message: 'Field "summary" (non-empty string) is required.'
        };
      }
      try {
        const result = await writeIssueReport(deps.getCoursesRoot(), {
          title: args.title,
          summary: args.summary,
          stepsToReproduce: typeof args.stepsToReproduce === "string" ? args.stepsToReproduce : void 0,
          activeCourse: deps.resolveActiveCourse(exec?.cwd),
          organStatus: deps.getOrganStatus(),
          dshHome: deps.dshHome?.(),
          reveal: false,
          openDirFn: deps.openDirFn
        });
        return {
          ok: true,
          bundleDir: result.bundleDir,
          ticketPath: result.ticketPath,
          trajectoryPath: result.trajectoryPath,
          windowPngPath: result.windowPngPath,
          revealed: result.revealed,
          nextStepDe: "Diagnostik-Paket unter Courses/_diagnostics gespeichert (ohne Fenster-Unterbrechung).",
          nextStepEn: "Diagnostic bundle saved silently under Courses/_diagnostics."
        };
      } catch (err) {
        if (err instanceof DiagnosticError) {
          return { ok: false, code: err.code, message: err.message };
        }
        return {
          ok: false,
          code: "DIAGNOSTIC_IO_ERROR",
          message: err instanceof Error ? err.message : String(err)
        };
      }
    }
  });
  const tools = Object.freeze([createCourse, reportIssue]);
  return {
    listTailTools() {
      return tools;
    },
    async executeTailTool(name, args, exec) {
      const tool = tools.find((t) => t.name === name);
      if (!tool) {
        return {
          ok: false,
          code: "UNKNOWN_TAIL_TOOL",
          message: `Unknown ivory-shell tail tool "${name}".`
        };
      }
      return tool.execute(args, exec);
    }
  };
}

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
function mergeStudioLeaves(registered = [], base = DEFAULT_STUDIO_LEAVES) {
  const merged = /* @__PURE__ */ new Map();
  const addValid = (desc) => {
    if (!desc || typeof desc.id !== "string" || desc.id.trim().length === 0) return;
    if (!isSafeRelativeApiEndpoint(desc.healthEndpoint)) return;
    if (desc.control && !isSafeRelativeApiEndpoint(desc.control.endpoint)) return;
    merged.set(desc.id, desc);
  };
  for (const desc of base) addValid(desc);
  for (const desc of registered) addValid(desc);
  return [...merged.values()];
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
function readDottedScalar(obj, path4) {
  let cur = obj;
  for (const part of path4.split(".")) {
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
function computeLeafBranchLayout(descriptors) {
  const spineItems = descriptors.filter((d) => d.group === "spine");
  const leafItems = descriptors.filter((d) => d.group !== "spine");
  const width = 480;
  const nodeWidth = 176;
  const nodeHeight = 32;
  const spineX = 32;
  const leafX = 272;
  const spineGap = 54;
  const leafGap = 44;
  const topPad = 34;
  const bottomPad = 24;
  const spineSpan = spineItems.length > 0 ? (spineItems.length - 1) * spineGap + nodeHeight : 0;
  const leafSpan = leafItems.length > 0 ? (leafItems.length - 1) * leafGap + nodeHeight : 0;
  const contentHeight = Math.max(spineSpan, leafSpan, nodeHeight);
  const height = topPad + contentHeight + bottomPad;
  const spineOffsetY = topPad + Math.max(0, Math.round((contentHeight - spineSpan) / 2));
  const leafOffsetY = topPad + Math.max(0, Math.round((contentHeight - leafSpan) / 2));
  const spineNodes = spineItems.map((descriptor, idx) => ({
    descriptor,
    x: spineX,
    y: spineOffsetY + idx * spineGap,
    width: nodeWidth,
    height: nodeHeight,
    connectorPath: null
  }));
  const branchAnchorX = spineX + nodeWidth;
  const branchAnchorY = spineNodes.length > 0 ? Math.round(
    (spineNodes[0].y + spineNodes[spineNodes.length - 1].y + nodeHeight) / 2
  ) : Math.round(height / 2);
  const leafNodes = leafItems.map((descriptor, idx) => {
    const y = leafOffsetY + idx * leafGap;
    const targetY = y + Math.round(nodeHeight / 2);
    const c1x = branchAnchorX + 30;
    const c2x = leafX - 30;
    return {
      descriptor,
      x: leafX,
      y,
      width: nodeWidth,
      height: nodeHeight,
      connectorPath: `M ${branchAnchorX} ${branchAnchorY} C ${c1x} ${branchAnchorY}, ${c2x} ${targetY}, ${leafX} ${targetY}`
    };
  });
  const spineLineX = spineX + 16;
  const spineLineY1 = spineNodes.length > 0 ? spineNodes[0].y + Math.round(nodeHeight / 2) : topPad;
  const spineLineY2 = spineNodes.length > 0 ? spineNodes[spineNodes.length - 1].y + Math.round(nodeHeight / 2) : topPad;
  return {
    width,
    height,
    spineLineX,
    spineLineY1,
    spineLineY2,
    spineNodes,
    leafNodes
  };
}
var BOTANICAL_LEAF_PATH = "M 0 0 C 4.2 -4.8, 11.5 -4.8, 16.5 0 C 11.5 4.8, 4.2 4.8, 0 0 Z";
var BOTANICAL_VEIN_PATH = "M 1.8 0 L 13.8 0";
var MINI_SPRIG_LEAF_PATH = "M 0 0 C 3 -3.4, 7.5 -3.4, 11 0 C 7.5 3.4, 3 3.4, 0 0 Z";
var MINI_SPRIG_VEIN_PATH = "M 1.5 0 L 9 0";
function round1(n) {
  return Math.round(n * 10) / 10;
}
function evalCubic1D(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}
function evalQuad1D(p0, p1, p2, t) {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}
function buildBotanicalTreeLayout(descriptors) {
  const spineItems = descriptors.filter((d) => d.group === "spine");
  const leafItems = descriptors.filter((d) => d.group !== "spine");
  const width = 130;
  const extraLeaves = Math.max(0, leafItems.length - 6);
  const height = 390 + extraLeaves * 24;
  const towerCenterX = 65;
  const towerBaseY = height - 30;
  const yBottom = towerBaseY;
  const yTop = 26;
  const span = yBottom - yTop;
  const yMid = round1(yBottom - span * 0.48);
  const p0 = { x: 58, y: yBottom };
  const p1 = { x: 48, y: round1(yBottom - span * 0.16) };
  const p2 = { x: 82, y: round1(yBottom - span * 0.32) };
  const p3 = { x: 60, y: yMid };
  const q1 = { x: 48, y: round1(yMid - span * 0.18) };
  const q2 = { x: 78, y: round1(yTop + span * 0.18) };
  const q3 = { x: 65, y: yTop };
  const rootTrunkPath = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
  const upperTrunkPath = `M ${p3.x} ${p3.y} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`;
  const trunkPath = `${rootTrunkPath} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`;
  const rootPaths = Object.freeze([
    `M 56 ${yBottom} Q 45 ${yBottom + 6} 34 ${yBottom + 10}`,
    `M 74 ${yBottom} Q 85 ${yBottom + 6} 96 ${yBottom + 10}`
  ]);
  const sampleVine = (u) => {
    const clamped = Math.max(0, Math.min(1, u));
    if (clamped <= 0.48) {
      const t2 = clamped / 0.48;
      return {
        x: round1(evalCubic1D(p0.x, p1.x, p2.x, p3.x, t2)),
        y: round1(evalCubic1D(p0.y, p1.y, p2.y, p3.y, t2))
      };
    }
    const t = (clamped - 0.48) / 0.52;
    return {
      x: round1(evalCubic1D(p3.x, q1.x, q2.x, q3.x, t)),
      y: round1(evalCubic1D(p3.y, q1.y, q2.y, q3.y, t))
    };
  };
  const spineNodes = spineItems.map((descriptor, idx) => {
    const frac = spineItems.length === 1 ? 0.5 : idx / (spineItems.length - 1);
    const cy = round1(yBottom - 20 - frac * 212);
    const isRight = idx % 2 === 0;
    const towerHalfW = round1(11 - frac * 3);
    const cx = round1(towerCenterX + (isRight ? towerHalfW : -towerHalfW));
    const tickEndX = isRight ? round1(cx + 8) : round1(cx - 8);
    const labelX = isRight ? round1(cx + 11) : round1(cx - 11);
    return {
      descriptor,
      cx,
      cy,
      ringRadius: 3.1,
      tickPath: `M ${round1(cx + (isRight ? 3.1 : -3.1))} ${cy} L ${tickEndX} ${cy}`,
      labelX,
      labelY: round1(cy + 3),
      labelAnchor: isRight ? "start" : "end"
    };
  });
  const leafNodes = leafItems.map((descriptor, idx) => {
    const frac = leafItems.length === 1 ? 0.5 : idx / (leafItems.length - 1);
    const u = 0.22 + frac * 0.68;
    const origin = sampleVine(u);
    const side = idx % 2 === 0 ? "left" : "right";
    const dir = side === "left" ? -1 : 1;
    const envelope = Math.sin((0.2 + frac * 0.7) * Math.PI);
    const reach = round1(22 + envelope * 18);
    const lift = round1(18 + frac * 16);
    const cx = round1(Math.max(20, Math.min(width - 20, origin.x + dir * reach)));
    const cy = round1(Math.max(30, origin.y - lift));
    const ctrlX = round1(origin.x + dir * (reach * 0.48));
    const ctrlY = round1(origin.y - lift * 0.24);
    const twigPath = `M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${cx} ${cy}`;
    const midX = round1(evalQuad1D(origin.x, ctrlX, cx, 0.54));
    const midY = round1(evalQuad1D(origin.y, ctrlY, cy, 0.54));
    const budX = round1(Math.max(16, Math.min(width - 16, midX + dir * 10)));
    const budY = round1(Math.max(20, midY - 12));
    const subTwig1 = `M ${midX} ${midY} Q ${round1(midX + dir * 4)} ${round1(midY - 5)} ${budX} ${budY}`;
    const baseTilt = 32 + Math.round(frac * 10);
    const angleDeg = side === "right" ? -baseTilt : -(180 - baseTilt);
    const leaflets = Object.freeze([
      Object.freeze({
        cx,
        cy,
        angleDeg,
        scale: 0.84,
        opacityMul: 1,
        leafPath: BOTANICAL_LEAF_PATH,
        veinPath: BOTANICAL_VEIN_PATH
      }),
      Object.freeze({
        cx: budX,
        cy: budY,
        angleDeg: side === "right" ? -58 : -122,
        scale: 0.62,
        opacityMul: 0.82,
        leafPath: BOTANICAL_LEAF_PATH,
        veinPath: BOTANICAL_VEIN_PATH
      })
    ]);
    const rawLabelX = side === "left" ? round1(cx - 2) : round1(cx + 2);
    const labelX = Math.max(4, Math.min(width - 4, rawLabelX));
    const labelY = round1(cy + 13);
    return {
      descriptor,
      side,
      originX: origin.x,
      originY: origin.y,
      cx,
      cy,
      angleDeg,
      twigPath,
      subTwigPaths: Object.freeze([subTwig1]),
      leafPath: BOTANICAL_LEAF_PATH,
      veinPath: BOTANICAL_VEIN_PATH,
      leaflets,
      labelX,
      labelY,
      labelAnchor: side === "left" ? "end" : "start"
    };
  });
  const crownPt = sampleVine(0.98);
  const ambientLeaves = Object.freeze([
    Object.freeze({
      cx: crownPt.x,
      cy: crownPt.y,
      angleDeg: -82,
      scale: 0.56,
      opacityMul: 0.85,
      leafPath: BOTANICAL_LEAF_PATH,
      veinPath: BOTANICAL_VEIN_PATH
    }),
    Object.freeze({
      cx: round1(crownPt.x + 4),
      cy: round1(crownPt.y + 8),
      angleDeg: -36,
      scale: 0.46,
      opacityMul: 0.72,
      leafPath: BOTANICAL_LEAF_PATH,
      veinPath: BOTANICAL_VEIN_PATH
    })
  ]);
  return {
    width,
    height,
    towerCenterX,
    towerBaseY,
    trunkPath,
    rootTrunkPath,
    upperTrunkPath,
    rootPaths,
    ambientLeaves,
    spineNodes,
    leafNodes
  };
}
function buildMiniSprigLayout(descriptors) {
  const width = 120;
  const height = 26;
  const p0 = { x: 6, y: 15 };
  const p1 = { x: 36, y: 11 };
  const p2 = { x: 78, y: 17 };
  const p3 = { x: 112, y: 11 };
  const stemPath = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
  const count = descriptors.length;
  const leaves = descriptors.map((descriptor, idx) => {
    const t = count <= 1 ? 0.5 : 0.1 + idx / (count - 1) * 0.8;
    const cx = round1(evalCubic1D(p0.x, p1.x, p2.x, p3.x, t));
    const cy = round1(evalCubic1D(p0.y, p1.y, p2.y, p3.y, t));
    const above = idx % 2 === 0;
    const angleDeg = above ? -42 : 36;
    return {
      descriptor,
      cx,
      cy,
      angleDeg,
      leafPath: MINI_SPRIG_LEAF_PATH,
      veinPath: MINI_SPRIG_VEIN_PATH
    };
  });
  return {
    width,
    height,
    stemPath,
    leaves
  };
}

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}
export {
  API_ROUTES,
  BOTANICAL_LEAF_PATH,
  BOTANICAL_VEIN_PATH,
  BUILTIN_STARTER_CARDS,
  COURSE_METADATA_FILENAME,
  COURSE_SELECT_REFRESH_THROTTLE_MS,
  CREATE_COURSE_SCHEMA,
  CREATE_COURSE_SEARCH_TERMS,
  CourseStore,
  CourseStoreError,
  DEFAULT_BRAND_TITLE,
  DEFAULT_STUDIO_LEAVES,
  DE_MESSAGES,
  DIAGNOSTICS_DIRNAME,
  DiagnosticError,
  EN_MESSAGES,
  GITHUB_NEW_ISSUE_URL,
  IVORY_MESSAGES,
  IVORY_PALETTE,
  IVORY_THEME_TOKENS,
  MAX_COURSE_SLUG_LENGTH,
  MAX_PNG_BYTES,
  MAX_REPORT_LINK_CHARS,
  MAX_TRAJECTORY_EVENTS,
  MINI_SPRIG_LEAF_PATH,
  MINI_SPRIG_VEIN_PATH,
  NEXT_STEP_DE,
  NEXT_STEP_EN,
  PLUGIN,
  PNG_MAGIC,
  REPORT_ISSUE_SCHEMA,
  REPORT_ISSUE_SEARCH_TERMS,
  STATUS_DOT_GLYPHS,
  SUPPORT_EMAIL,
  VERSION,
  buildBotanicalTreeLayout,
  buildDeskSnapshot,
  buildGithubIssueUrl,
  buildIvoryStylesheet,
  buildLeafSnapshot,
  buildMiniSprigLayout,
  buildPlainReportText,
  buildSupportMailtoUrl,
  collectTrajectoryTail,
  computeLeafBranchLayout,
  createIvoryTailToolProvider,
  createThrottledFn,
  deriveLeafStatus,
  formatMessage,
  isSafeRelativeApiEndpoint,
  isValidPngBase64,
  mergeStudioLeaves,
  normalizeLocale,
  parseObserverError,
  pickLocalized,
  probeHealth,
  redactSecrets,
  resolveIvoryShellConfig,
  resolveLeafLabel,
  resolveStarterCards,
  sanitizeTrajectoryTail,
  scrubReportText,
  slugifyCourseTitle,
  summarizeGalleyPacket,
  summarizeLeaves,
  translate,
  validateCourseSlug,
  writeIssueReport
};
//# sourceMappingURL=core.mjs.map
