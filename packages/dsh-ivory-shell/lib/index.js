// src/host/index.ts
import path4 from "node:path";

// src/shared/types.ts
var PLUGIN = "dsh-ivory-shell";
var VERSION = "0.1.1";
var API_ROUTES = Object.freeze({
  STATUS: "/api/ivory-shell/status",
  COURSES: "/api/ivory-shell/courses",
  DESK: "/api/ivory-shell/desk",
  SELECT_PACKET: "/api/ivory-shell/select-packet",
  REVEAL: "/api/ivory-shell/reveal"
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
  followTooltip: "Auto-follow active studio organ in right sidebar (pauses if you click a tab manually)"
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
  followTooltip: "Aktives Studio-Werkzeug rechts automatisch \xF6ffnen (pausiert bei manuellem Tab-Klick)"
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
      if (entry.name.startsWith(".")) continue;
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
    id: "worksheet-handout",
    order: 10,
    title: Object.freeze({
      en: "Structured Worksheet or Handout",
      de: "Strukturiertes Arbeitsblatt oder Handout"
    }),
    description: Object.freeze({
      en: "Draft a print-ready handout with clear tasks, source excerpts, and a strict page budget.",
      de: "Entwirf ein druckfertiges Arbeitsblatt mit klaren Aufgaben, Quellenausz\xFCgen und festem Seitenbudget."
    }),
    prompt: Object.freeze({
      en: "Let us create a print-ready worksheet or handout in Galley. Ask me briefly for the topic, audience, and target page count, then open a structured packet.",
      de: "Lass uns ein druckfertiges Arbeitsblatt oder Handout in Galley erstellen. Frage mich kurz nach Thema, Lerngruppe und Zielseitenzahl und \xF6ffne dann ein strukturiertes Dokument."
    })
  }),
  Object.freeze({
    id: "unit-sequence",
    order: 20,
    title: Object.freeze({
      en: "Curriculum Sequence & Rubric",
      de: "Unterrichtsreihe & Erwartungshorizont"
    }),
    description: Object.freeze({
      en: "Outline a coherent multi-session sequence with learning goals, progression, and assessment criteria.",
      de: "Plane eine stimmige Sequenz mit Lernzielen, Progression und transparenten Bewertungskriterien."
    }),
    prompt: Object.freeze({
      en: "Help me plan a coherent curriculum sequence and rubric. Ask me about the subject, timeframe, and core competencies we want to build.",
      de: "Hilf mir, eine stimmige Unterrichtsreihe samt Erwartungshorizont zu planen. Frage mich nach Thema, Zeitrahmen und den zentralen Kompetenzen."
    })
  }),
  Object.freeze({
    id: "source-dossier",
    order: 30,
    title: Object.freeze({
      en: "Source Dossier & Brief",
      de: "Quellendossier & Analysebrief"
    }),
    description: Object.freeze({
      en: "Synthesize primary passages, verify citations, and assemble an annotated briefing packet.",
      de: "f\xFChre Prim\xE4rquellen zusammen, pr\xFCfe Belege und erstelle ein kommentiertes Dossier.".replace(/^f/, "F")
    }),
    prompt: Object.freeze({
      en: "Let us assemble a verified source dossier. Ask me which primary sources or research question we are investigating, then structure the dossier in Galley.",
      de: "Lass uns ein gepr\xFCftes Quellendossier zusammenstellen. Frage mich nach den Prim\xE4rquellen oder der Leitfrage und strukturiere anschlie\xDFend das Dossier in Galley."
    })
  })
]);
function summarizeGalleyPacket(summary, loaded, proposals) {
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
    reviewMode: loaded?.reviewMode === "review" ? "review" : "auto"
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
      const customTemplates = templates.filter(
        (tpl) => tpl && (tpl.source === "plugin" || tpl.source === "workspace")
      );
      if (customTemplates.length > 0) {
        return customTemplates.slice(0, 3).map(
          (tpl, index) => Object.freeze({
            id: `template-${tpl.id}`,
            templateId: tpl.id,
            order: index * 10,
            title: Object.freeze({
              en: tpl.title,
              de: tpl.title
            }),
            description: Object.freeze({
              en: tpl.description ?? "Structured Galley template ready for co-authoring.",
              de: tpl.description ?? "Strukturierte Galley-Vorlage zum gemeinsamen Entwerfen."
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
        documents.push(summarizeGalleyPacket(summary, loaded, proposals));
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
  verifiedSoft: Object.freeze({ light: "#E8F0EB", dark: "#1F3327" })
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

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/httpDispatch.ts
import { spawn } from "node:child_process";
import * as fs2 from "node:fs";
import path3 from "node:path";
var MAX_JSON_BODY_BYTES = 64 * 1024;
var RequestBodyError = class extends Error {
  statusCode;
  code;
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
};
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body, "utf8")
  });
  res.end(body);
}
function sendApiError(res, statusCode, code, message) {
  const payload = { ok: false, code, message };
  sendJson(res, statusCode, payload);
}
async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
    totalBytes += buf.length;
    if (totalBytes > MAX_JSON_BODY_BYTES) {
      throw new RequestBodyError(
        413,
        "PAYLOAD_TOO_LARGE",
        `Request body exceeds ${MAX_JSON_BODY_BYTES} bytes`
      );
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (raw.length === 0) {
    throw new RequestBodyError(400, "INVALID_JSON", "Request body must not be empty");
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new RequestBodyError(400, "INVALID_JSON", "Malformed JSON body");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new RequestBodyError(400, "INVALID_JSON", "JSON body must be an object");
  }
  return parsed;
}
function defaultOpenDirectoryOnOs(targetDir) {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer.exe" : "xdg-open";
  const child = spawn(cmd, [targetDir], { detached: true, stdio: "ignore" });
  child.on("error", () => {
  });
  child.unref();
}
function isInsideRealRoot(candidateReal, baseReal) {
  return candidateReal === baseReal || candidateReal.startsWith(baseReal.endsWith(path3.sep) ? baseReal : `${baseReal}${path3.sep}`);
}
function findWorkspaceIdForPath(registry, coursePath) {
  if (!registry) return null;
  const normalized = path3.resolve(coursePath);
  for (const ws of registry.list()) {
    if (path3.resolve(ws.path) === normalized) {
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
        const body = await readJsonBody(req);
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
      const body = await readJsonBody(req);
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
      const body = await readJsonBody(req);
      if (typeof body.cwd !== "string" || body.cwd.trim().length === 0) {
        sendApiError(res, 400, "INVALID_CWD", 'Field "cwd" (non-empty string) is required');
        return;
      }
      if (body.subpath !== void 0 && typeof body.subpath !== "string") {
        sendApiError(res, 400, "INVALID_SUBPATH", 'Field "subpath" must be a string when provided');
        return;
      }
      const rawCwd = path3.resolve(body.cwd.trim());
      if (!fs2.existsSync(rawCwd) || !fs2.statSync(rawCwd).isDirectory()) {
        sendApiError(res, 404, "CWD_NOT_FOUND", `Directory "${body.cwd}" does not exist`);
        return;
      }
      const baseReal = fs2.realpathSync(rawCwd);
      let targetDir = baseReal;
      if (typeof body.subpath === "string") {
        const sub = body.subpath.trim();
        if (sub.includes("\0") || path3.isAbsolute(sub) || sub.split(/[\\/]+/).includes("..")) {
          sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath must stay confined inside cwd");
          return;
        }
        if (sub.length > 0) {
          const candidate = path3.resolve(baseReal, sub);
          if (!isInsideRealRoot(candidate, baseReal)) {
            sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath escapes cwd");
            return;
          }
          if (fs2.existsSync(candidate) && fs2.statSync(candidate).isDirectory()) {
            const candidateReal = fs2.realpathSync(candidate);
            if (!isInsideRealRoot(candidateReal, baseReal)) {
              sendApiError(res, 400, "PATH_TRAVERSAL_DENIED", "Subpath symlink escapes cwd");
              return;
            }
            targetDir = candidateReal;
          }
        }
      } else {
        const defaultExports = path3.join(baseReal, "galley-exports");
        if (fs2.existsSync(defaultExports) && fs2.statSync(defaultExports).isDirectory()) {
          const exportsReal = fs2.realpathSync(defaultExports);
          if (isInsideRealRoot(exportsReal, baseReal)) {
            targetDir = exportsReal;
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
    dispatchByUrl
  };
}

// src/host/index.ts
var name = PLUGIN;
var inject = [];
async function syncCourseIntoRegistry(registry, course) {
  const normalizedPath = path4.resolve(course.path);
  let existing;
  if (typeof registry.resolveByPath === "function") {
    existing = await registry.resolveByPath(normalizedPath);
  }
  if (!existing) {
    existing = registry.list().find((ws) => path4.resolve(ws.path) === normalizedPath);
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
    ensureCourseAndSync,
    waitForReady: () => syncChain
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
      { path: API_ROUTES.REVEAL, handler: handlers.handleReveal }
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
