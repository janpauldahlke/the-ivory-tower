// src/host/index.ts
import path5 from "node:path";
import { spawn as spawn2 } from "node:child_process";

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
    (_m, name2, mid, absPath, end) => `[File "${name2}"${mid}${path3.basename(absPath)}${end}`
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
    async executeTailTool(name2, args, exec) {
      const tool = tools.find((t) => t.name === name2);
      if (!tool) {
        return {
          ok: false,
          code: "UNKNOWN_TAIL_TOOL",
          message: `Unknown ivory-shell tail tool "${name2}".`
        };
      }
      return tool.execute(args, exec);
    }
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

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/httpDispatch.ts
import { spawn } from "node:child_process";
import * as fs3 from "node:fs";
import path4 from "node:path";

// ../../lib/host-kit.js
var DEFAULT_MAX_JSON_BODY_BYTES = 256 * 1024;
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body, "utf8")
  });
  res.end(body);
}
var JsonBodyError = class extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = "JsonBodyError";
    this.statusCode = statusCode;
    this.code = code;
  }
};
async function readJsonBody(req, opts = {}) {
  const maxBytes = typeof opts.maxBytes === "number" && Number.isFinite(opts.maxBytes) && opts.maxBytes > 0 ? opts.maxBytes : DEFAULT_MAX_JSON_BODY_BYTES;
  const allowEmpty = opts.allowEmpty === true;
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new JsonBodyError(
        413,
        "PAYLOAD_TOO_LARGE",
        `Request body exceeds ${maxBytes} bytes`
      );
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (raw.length === 0) {
    if (allowEmpty) return {};
    throw new JsonBodyError(400, "EMPTY_BODY", "Request body must not be empty");
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new JsonBodyError(400, "INVALID_JSON", "Malformed JSON body");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new JsonBodyError(400, "NOT_AN_OBJECT", "JSON body must be a plain object");
  }
  return parsed;
}

// src/host/httpDispatch.ts
var MAX_JSON_BODY_BYTES = 64 * 1024;
var MAX_REPORT_ISSUE_BODY_BYTES = 12 * 1024 * 1024;
var RequestBodyError = class extends Error {
  statusCode;
  code;
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
};
function sendApiError(res, statusCode, code, message) {
  const payload = { ok: false, code, message };
  sendJson(res, statusCode, payload);
}
async function readJsonBody2(req, maxBytes = MAX_JSON_BODY_BYTES) {
  try {
    return await readJsonBody(req, { maxBytes, allowEmpty: false });
  } catch (err) {
    if (err instanceof JsonBodyError) {
      throw new RequestBodyError(
        err.statusCode,
        err.code === "PAYLOAD_TOO_LARGE" ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON",
        err.message
      );
    }
    throw err;
  }
}
function defaultOpenDirectoryOnOs(targetDir) {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer.exe" : "xdg-open";
  const child = spawn(cmd, [targetDir], { detached: true, stdio: "ignore" });
  child.on("error", () => {
  });
  child.unref();
}
function isInsideRealRoot(candidateReal, baseReal) {
  return candidateReal === baseReal || candidateReal.startsWith(baseReal.endsWith(path4.sep) ? baseReal : `${baseReal}${path4.sep}`);
}
function findWorkspaceIdForPath(registry, coursePath) {
  if (!registry) return null;
  const normalized = path4.resolve(coursePath);
  for (const ws of registry.list()) {
    if (path4.resolve(ws.path) === normalized) {
      return ws.id;
    }
  }
  return null;
}
function createIvoryRouteHandlers(deps) {
  const handleStatus = async (req, res) => {
    try {
      if (req.method !== "GET") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only GET is supported on /status");
        return;
      }
      await deps.waitForReady?.();
      const payload = {
        ok: true,
        plugin: PLUGIN,
        version: VERSION,
        brandTitle: deps.brandTitle,
        coursesRoot: deps.courseStore.coursesRoot,
        galleyMounted: Boolean(deps.getGalley())
      };
      sendJson(res, 200, payload);
    } catch (err) {
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected status failure"
      );
    }
  };
  const handleCourses = async (req, res) => {
    try {
      await deps.waitForReady?.();
      if (req.method === "GET") {
        const registry = deps.getWorkspaceRegistry();
        const courses = deps.courseStore.listCourses().map((course) => ({
          ...course,
          workspaceId: findWorkspaceIdForPath(registry, course.path)
        }));
        const payload = {
          ok: true,
          coursesRoot: deps.courseStore.coursesRoot,
          courses
        };
        sendJson(res, 200, payload);
        return;
      }
      if (req.method === "POST") {
        const body = await readJsonBody2(req);
        if (typeof body.title !== "string") {
          sendApiError(res, 400, "INVALID_COURSE_TITLE", 'Field "title" (string) is required');
          return;
        }
        if (body.slug !== void 0 && typeof body.slug !== "string") {
          sendApiError(res, 400, "INVALID_COURSE_SLUG", 'Field "slug" must be a string when provided');
          return;
        }
        const result = await deps.ensureCourseAndSync({
          title: body.title,
          slug: body.slug
        });
        const payload = {
          ok: true,
          created: result.created,
          course: result.course,
          workspaceId: result.workspaceId ?? null
        };
        sendJson(res, result.created ? 201 : 200, payload);
        return;
      }
      sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only GET and POST are supported on /courses");
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      if (err instanceof CourseStoreError) {
        sendApiError(res, 400, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected courses failure"
      );
    }
  };
  const handleDesk = async (req, res) => {
    try {
      if (req.method !== "GET") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only GET is supported on /desk");
        return;
      }
      await deps.waitForReady?.();
      const parsedUrl = new URL(req.url ?? API_ROUTES.DESK, "http://127.0.0.1");
      const cwd = parsedUrl.searchParams.get("cwd");
      const sessionId = parsedUrl.searchParams.get("sessionId");
      const snapshot = buildDeskSnapshot({
        courseStore: deps.courseStore,
        cwd,
        sessionId,
        galley: deps.getGalley(),
        registeredCards: deps.getStarterCards(),
        shelfItems: deps.getShelfItems()
      });
      sendJson(res, 200, snapshot);
    } catch (err) {
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected desk snapshot failure"
      );
    }
  };
  const handleSelectPacket = async (req, res) => {
    try {
      if (req.method !== "POST") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only POST is supported on /select-packet");
        return;
      }
      const body = await readJsonBody2(req);
      if (typeof body.cwd !== "string" || body.cwd.trim().length === 0) {
        sendApiError(res, 400, "INVALID_CWD", 'Field "cwd" (non-empty string) is required');
        return;
      }
      if (typeof body.packetId !== "string" || body.packetId.trim().length === 0) {
        sendApiError(res, 400, "INVALID_PACKET_ID", 'Field "packetId" (non-empty string) is required');
        return;
      }
      if (body.sessionId !== void 0 && typeof body.sessionId !== "string") {
        sendApiError(res, 400, "INVALID_SESSION_ID", 'Field "sessionId" must be a string when provided');
        return;
      }
      const galley = deps.getGalley();
      if (!galley || typeof galley.setSessionPacketId !== "function") {
        sendApiError(res, 503, "GALLEY_UNAVAILABLE", "dsh-galley host service is not mounted");
        return;
      }
      const cwd = body.cwd.trim();
      const packetId = body.packetId.trim();
      const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
      if (sessionId.length > 0) {
        galley.setSessionPacketId(cwd, sessionId, packetId);
      }
      const payload = { ok: true, packetId };
      sendJson(res, 200, payload);
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected select-packet failure"
      );
    }
  };
  const handleReveal = async (req, res) => {
    try {
      if (req.method !== "POST") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only POST is supported on /reveal");
        return;
      }
      const body = await readJsonBody2(req);
      if (typeof body.cwd !== "string" || body.cwd.trim().length === 0) {
        sendApiError(res, 400, "INVALID_CWD", 'Field "cwd" (non-empty string) is required');
        return;
      }
      if (body.subpath !== void 0 && typeof body.subpath !== "string") {
        sendApiError(res, 400, "INVALID_SUBPATH", 'Field "subpath" must be a string when provided');
        return;
      }
      const rawCwd = path4.resolve(body.cwd.trim());
      if (!fs3.existsSync(rawCwd) || !fs3.statSync(rawCwd).isDirectory()) {
        sendApiError(res, 404, "CWD_NOT_FOUND", `Directory "${body.cwd}" does not exist`);
        return;
      }
      const baseReal = fs3.realpathSync(rawCwd);
      let targetDir = baseReal;
      if (typeof body.subpath === "string") {
        const sub = body.subpath.trim();
        if (sub.includes("\0") || path4.isAbsolute(sub) || sub.split(/[\\/]+/).includes("..")) {
          sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath must stay confined inside cwd");
          return;
        }
        if (sub.length > 0) {
          const candidate = path4.resolve(baseReal, sub);
          if (!isInsideRealRoot(candidate, baseReal)) {
            sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath escapes cwd");
            return;
          }
          if (fs3.existsSync(candidate) && fs3.statSync(candidate).isDirectory()) {
            const candidateReal = fs3.realpathSync(candidate);
            if (!isInsideRealRoot(candidateReal, baseReal)) {
              sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath symlink escapes cwd");
              return;
            }
            targetDir = candidateReal;
          }
        }
      } else {
        const defaultExports = path4.join(baseReal, "galley-exports");
        if (fs3.existsSync(defaultExports) && fs3.statSync(defaultExports).isDirectory()) {
          const exportsReal = fs3.realpathSync(defaultExports);
          if (isInsideRealRoot(exportsReal, baseReal)) {
            targetDir = exportsReal;
            const sid = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
            const rawTitle = typeof body.sessionTitle === "string" ? body.sessionTitle.trim() : "";
            let pinnedSubfolder = sid ? deps.getGalley()?.getSessionExportFolder?.(baseReal, sid) ?? null : null;
            if (!pinnedSubfolder && rawTitle) {
              try {
                pinnedSubfolder = slugifyCourseTitle(rawTitle);
              } catch {
                pinnedSubfolder = null;
              }
            }
            if (pinnedSubfolder && !pinnedSubfolder.includes("\0") && !pinnedSubfolder.includes("/") && !pinnedSubfolder.includes("\\") && pinnedSubfolder !== ".." && pinnedSubfolder !== ".") {
              const chatExportsDir = path4.join(exportsReal, pinnedSubfolder);
              if (fs3.existsSync(chatExportsDir) && fs3.statSync(chatExportsDir).isDirectory()) {
                const chatReal = fs3.realpathSync(chatExportsDir);
                if (isInsideRealRoot(chatReal, exportsReal)) {
                  targetDir = chatReal;
                }
              }
            }
          }
        }
      }
      const opener = deps.openDirFn ?? defaultOpenDirectoryOnOs;
      await opener(targetDir);
      const payload = { ok: true, openedPath: targetDir };
      sendJson(res, 200, payload);
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected reveal failure"
      );
    }
  };
  const handleReportIssue = async (req, res) => {
    try {
      if (req.method !== "POST") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only POST is supported on /report-issue");
        return;
      }
      const body = await readJsonBody2(req, MAX_REPORT_ISSUE_BODY_BYTES);
      if (typeof body.title !== "string" || body.title.trim().length === 0) {
        sendApiError(res, 400, "INVALID_TITLE", 'Field "title" (non-empty string) is required');
        return;
      }
      if (typeof body.summary !== "string" || body.summary.trim().length === 0) {
        sendApiError(res, 400, "INVALID_SUMMARY", 'Field "summary" (non-empty string) is required');
        return;
      }
      if (body.stepsToReproduce !== void 0 && typeof body.stepsToReproduce !== "string") {
        sendApiError(
          res,
          400,
          "INVALID_STEPS",
          'Field "stepsToReproduce" must be a string when provided'
        );
        return;
      }
      if (body.pngBase64 !== void 0 && typeof body.pngBase64 !== "string") {
        sendApiError(res, 400, "INVALID_PNG", 'Field "pngBase64" must be a string when provided');
        return;
      }
      const cwd = typeof body.cwd === "string" ? body.cwd.trim() : "";
      const activeCourse = cwd.length > 0 ? deps.courseStore.resolveCourseByCwd(cwd) : deps.courseStore.listCourses()[0] ?? null;
      const opener = deps.openDirFn ?? defaultOpenDirectoryOnOs;
      const result = await writeIssueReport(deps.courseStore.coursesRoot, {
        title: body.title,
        summary: body.summary,
        stepsToReproduce: typeof body.stepsToReproduce === "string" ? body.stepsToReproduce : void 0,
        pngBase64: typeof body.pngBase64 === "string" ? body.pngBase64 : void 0,
        activeCourse,
        organStatus: deps.getOrganStatus?.() ?? {
          galleyMounted: Boolean(deps.getGalley()),
          workspaceRegistryMounted: Boolean(deps.getWorkspaceRegistry())
        },
        dshHome: deps.getDshHome?.(),
        reveal: body.reveal === true,
        openDirFn: opener
      });
      const payload = {
        ok: true,
        bundleDir: result.bundleDir,
        ticketPath: result.ticketPath,
        trajectoryPath: result.trajectoryPath,
        windowPngPath: result.windowPngPath,
        revealed: result.revealed
      };
      sendJson(res, 201, payload);
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      if (err instanceof DiagnosticError) {
        const status = err.code === "PNG_TOO_LARGE" ? 413 : 400;
        sendApiError(res, status, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected report-issue failure"
      );
    }
  };
  const handleLeaves = async (req, res) => {
    try {
      if (req.method !== "GET") {
        sendApiError(res, 405, "METHOD_NOT_ALLOWED", "Only GET is supported on /leaves");
        return;
      }
      const payload = {
        ok: true,
        leaves: mergeStudioLeaves(deps.getRegisteredLeaves?.() ?? [])
      };
      sendJson(res, 200, payload);
    } catch (err) {
      sendApiError(
        res,
        500,
        "INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected leaves failure"
      );
    }
  };
  const dispatchByUrl = async (req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    switch (pathname) {
      case API_ROUTES.STATUS:
        await handleStatus(req, res);
        return true;
      case API_ROUTES.COURSES:
        await handleCourses(req, res);
        return true;
      case API_ROUTES.DESK:
        await handleDesk(req, res);
        return true;
      case API_ROUTES.SELECT_PACKET:
        await handleSelectPacket(req, res);
        return true;
      case API_ROUTES.REVEAL:
        await handleReveal(req, res);
        return true;
      case API_ROUTES.REPORT_ISSUE:
        await handleReportIssue(req, res);
        return true;
      case API_ROUTES.LEAVES:
        await handleLeaves(req, res);
        return true;
      default:
        return false;
    }
  };
  return {
    handleStatus,
    handleCourses,
    handleDesk,
    handleSelectPacket,
    handleReveal,
    handleReportIssue,
    handleLeaves,
    dispatchByUrl
  };
}

// src/host/index.ts
function defaultOpenDirectoryOnOs2(targetDir) {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer.exe" : "xdg-open";
  const child = spawn2(cmd, [targetDir], { detached: true, stdio: "ignore" });
  child.on("error", () => {
  });
  child.unref();
}
var name = PLUGIN;
var inject = [];
async function syncCourseIntoRegistry(registry, course) {
  const normalizedPath = path5.resolve(course.path);
  let existing;
  if (typeof registry.resolveByPath === "function") {
    existing = await registry.resolveByPath(normalizedPath);
  }
  if (!existing) {
    existing = registry.list().find((ws) => path5.resolve(ws.path) === normalizedPath);
  }
  if (!existing) {
    existing = await registry.create(normalizedPath, course.title);
  }
  if (existing.title !== course.title && existing.title === course.slug && typeof existing.setTitle === "function") {
    const titleTaken = registry.list().some((ws) => ws.id !== existing.id && ws.title === course.title);
    if (!titleTaken) {
      await existing.setTitle(course.title);
    }
  }
  return existing;
}
function apply(ctx, rawConfig) {
  const config = resolveIvoryShellConfig(rawConfig);
  const courseStore = new CourseStore(config.coursesRoot);
  const shelfItems = /* @__PURE__ */ new Map();
  const starterCards = /* @__PURE__ */ new Map();
  const registeredLeaves = /* @__PURE__ */ new Map();
  let galleyRef;
  let workspaceRegistryRef;
  let syncChain = Promise.resolve();
  const safeGet = (c, key) => {
    try {
      if (typeof c.get === "function") return c.get(key);
      return c[key];
    } catch {
      return void 0;
    }
  };
  const getGalley = () => galleyRef ?? safeGet(ctx, "galley");
  const getWorkspaceRegistry = () => workspaceRegistryRef ?? safeGet(ctx, "workspaceRegistry");
  const enqueueSync = (task) => {
    const next = syncChain.then(task, task);
    syncChain = next.then(
      () => void 0,
      () => void 0
    );
    return next;
  };
  const syncedRegistries = /* @__PURE__ */ new WeakSet();
  const triggerStartupSync = (registry) => {
    if (registry && syncedRegistries.has(registry)) return;
    if (registry) syncedRegistries.add(registry);
    void enqueueSync(async () => {
      let courses = courseStore.listCourses();
      const registryEmpty = !registry || registry.list().length === 0;
      if (config.autoSeedGeneralCourse && courses.length === 0 && registryEmpty) {
        const seeded = courseStore.ensureCourse({ title: "General", slug: "general" });
        courses = [seeded.course];
      }
      if (registry) {
        const chronological = [...courses].reverse();
        for (const course of chronological) {
          await syncCourseIntoRegistry(registry, course);
        }
      }
    }).catch((err) => {
      ctx.logger?.(PLUGIN)?.warn?.("startup course sync failed: %o", err);
    });
  };
  const ensureCourseAndSync = async (input) => {
    return enqueueSync(async () => {
      const { course, created } = courseStore.ensureCourse(input);
      const registry = getWorkspaceRegistry();
      if (!registry) {
        return { course, created };
      }
      const ws = await syncCourseIntoRegistry(registry, course);
      return { course, workspaceId: ws.id, created };
    });
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["galley"], (gCtx) => {
      const g = safeGet(gCtx, "galley");
      if (!g) return;
      galleyRef = g;
      gCtx.effect?.(
        () => () => {
          if (galleyRef === g) galleyRef = void 0;
        },
        "ivory-shell: galley ref"
      );
    });
  }
  let registrySyncedViaInject = false;
  if (typeof ctx.inject === "function") {
    ctx.inject(["workspaceRegistry"], (wCtx) => {
      const reg = safeGet(wCtx, "workspaceRegistry");
      if (!reg) return;
      workspaceRegistryRef = reg;
      registrySyncedViaInject = true;
      wCtx.effect?.(
        () => () => {
          if (workspaceRegistryRef === reg) workspaceRegistryRef = void 0;
        },
        "ivory-shell: workspaceRegistry ref"
      );
      triggerStartupSync(reg);
    });
  }
  const directRegistry = safeGet(ctx, "workspaceRegistry");
  if (directRegistry && !registrySyncedViaInject) {
    workspaceRegistryRef = directRegistry;
    triggerStartupSync(directRegistry);
  } else if (!directRegistry && !registrySyncedViaInject && config.autoSeedGeneralCourse) {
    triggerStartupSync(void 0);
  }
  const service = Object.freeze({
    getCoursesRoot: () => courseStore.coursesRoot,
    listCourses: () => courseStore.listCourses(),
    ensureCourse: (input) => ensureCourseAndSync(input),
    registerShelfItem(item) {
      shelfItems.set(item.id, item);
      return () => {
        if (shelfItems.get(item.id) === item) {
          shelfItems.delete(item.id);
        }
      };
    },
    registerTaskCard(card) {
      starterCards.set(card.id, card);
      return () => {
        if (starterCards.get(card.id) === card) {
          starterCards.delete(card.id);
        }
      };
    },
    registerLeaf(descriptor) {
      if (!descriptor || typeof descriptor.id !== "string" || descriptor.id.trim().length === 0 || !isSafeRelativeApiEndpoint(descriptor.healthEndpoint) || descriptor.control && !isSafeRelativeApiEndpoint(descriptor.control.endpoint)) {
        return () => {
        };
      }
      registeredLeaves.set(descriptor.id, descriptor);
      return () => {
        if (registeredLeaves.get(descriptor.id) === descriptor) {
          registeredLeaves.delete(descriptor.id);
        }
      };
    }
  });
  if (typeof ctx.provide === "function") {
    const withdraw = ctx.provide("ivoryShell", service);
    if (typeof withdraw === "function") {
      ctx.effect(() => withdraw, "ivory-shell: service");
    }
  } else {
    ;
    ctx.ivoryShell = service;
  }
  const getOrganStatus = () => ({
    galleyMounted: Boolean(getGalley()),
    workspaceRegistryMounted: Boolean(getWorkspaceRegistry()),
    coursesRoot: courseStore.coursesRoot,
    courseCount: courseStore.listCourses().length
  });
  const tailProvider = createIvoryTailToolProvider({
    ensureCourseAndSync,
    getCoursesRoot: () => courseStore.coursesRoot,
    resolveActiveCourse: (cwd) => courseStore.resolveCourseByCwd(cwd),
    getOrganStatus,
    openDirFn: defaultOpenDirectoryOnOs2,
    dshHome: () => process.env.DSH_HOME
  });
  const attachRegisseur = (targetCtx, regisseur) => {
    if (!regisseur || typeof regisseur.registerTailProvider !== "function") return;
    try {
      const dispose = regisseur.registerTailProvider("ivory-shell", tailProvider);
      targetCtx.effect?.(
        () => typeof dispose === "function" ? dispose : () => {
        },
        "ivory-shell: regisseur tail tools"
      );
    } catch (err) {
      try {
        targetCtx.logger?.(PLUGIN)?.warn?.(
          "ivory-shell: failed to register tail tools on regisseur: %o",
          err
        );
      } catch {
      }
    }
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["regisseur"], (rCtx) => {
      attachRegisseur(rCtx, safeGet(rCtx, "regisseur"));
    });
  } else {
    attachRegisseur(ctx, safeGet(ctx, "regisseur"));
  }
  if (!config.enabled) {
    return;
  }
  const handlers = createIvoryRouteHandlers({
    brandTitle: config.brandTitle,
    courseStore,
    getGalley,
    getWorkspaceRegistry,
    getShelfItems: () => [...shelfItems.values()],
    getStarterCards: () => [...starterCards.values()],
    getRegisteredLeaves: () => [...registeredLeaves.values()],
    ensureCourseAndSync,
    waitForReady: () => syncChain,
    openDirFn: defaultOpenDirectoryOnOs2,
    getOrganStatus,
    getDshHome: () => process.env.DSH_HOME
  });
  const mountedServers = /* @__PURE__ */ new WeakSet();
  const mountRoutes = (targetCtx, webServer) => {
    if (!webServer || typeof webServer.register !== "function") return;
    if (mountedServers.has(webServer)) return;
    mountedServers.add(webServer);
    const routes = [
      { path: API_ROUTES.STATUS, handler: handlers.handleStatus },
      { path: API_ROUTES.COURSES, handler: handlers.handleCourses },
      { path: API_ROUTES.DESK, handler: handlers.handleDesk },
      { path: API_ROUTES.SELECT_PACKET, handler: handlers.handleSelectPacket },
      { path: API_ROUTES.REVEAL, handler: handlers.handleReveal },
      { path: API_ROUTES.REPORT_ISSUE, handler: handlers.handleReportIssue },
      { path: API_ROUTES.LEAVES, handler: handlers.handleLeaves }
    ];
    for (const route of routes) {
      const unregister = webServer.register({
        kind: "exact",
        path: route.path,
        handler: (req, res) => {
          void route.handler(req, res);
        }
      });
      targetCtx.effect(() => unregister, `ivory-shell: route ${route.path}`);
    }
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["webServer"], (webCtx) => {
      mountRoutes(webCtx, safeGet(webCtx, "webServer"));
    });
  }
  const directWebServer = safeGet(ctx, "webServer");
  if (directWebServer) {
    mountRoutes(ctx, directWebServer);
  }
  try {
    ctx.logger?.(PLUGIN)?.debug?.("%s@%s mounted (coursesRoot=%s)", PLUGIN, VERSION, config.coursesRoot);
  } catch {
  }
}
export {
  API_ROUTES,
  CourseStore,
  PLUGIN,
  VERSION,
  apply,
  createIvoryRouteHandlers,
  inject,
  name,
  probeHealth,
  resolveIvoryShellConfig
};
//# sourceMappingURL=index.js.map
