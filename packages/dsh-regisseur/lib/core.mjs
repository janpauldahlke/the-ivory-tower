// src/shared/types.ts
var PLUGIN = "dsh-regisseur";
var VERSION = "0.1.4";
var API_ROUTES = Object.freeze({
  HEALTH: "/api/regisseur/health",
  STATE: "/api/regisseur/state",
  MODE: "/api/regisseur/mode",
  SWEEP: "/api/regisseur/sweep",
  METRICS: "/api/regisseur/metrics"
});

// src/shared/i18n.ts
var EN_MESSAGES = Object.freeze({
  modePlan: "Plan",
  modeBuild: "Write",
  modeReview: "Review (Proofread)",
  modePlanHint: "Brainstorm, search & outline (blocks document & plate edits)",
  modeBuildHint: "Free co-authoring across search, document blocks & plates",
  modeReviewHint: "Read-only review & margin notes (proofreading) without modifying content",
  lockAuto: "Auto",
  lockAutoHint: "Agent may shift posture automatically when asked",
  lockPinned: "\u{1F512} Pinned",
  lockPinnedHint: "Pinned by you \u2014 click to unlock Auto",
  briefBadge: "Brief",
  briefEmptyGoal: "Studio Brief saved",
  briefToggleHint: "Toggle Studio Brief card",
  briefGoal: "Goal",
  briefAudience: "Audience",
  briefConstraints: "Constraints",
  briefDecisions: "Decisions",
  briefRefs: "Pinned Refs",
  briefOpenQuestions: "Open Questions",
  briefClose: "Close brief",
  busyHint: "Turn in progress \u2014 posture locked until turn completes"
});
var DE_MESSAGES = Object.freeze({
  modePlan: "Planen",
  modeBuild: "Schreiben",
  modeReview: "Pr\xFCfen (Lektorat)",
  modePlanHint: "Ideen sammeln, recherchieren & gliedern (blockiert Dokument- & Tafel-Edits)",
  modeBuildHint: "Freies Schreiben & Co-Authoring \xFCber Quellen, Bl\xF6cke & Bildtafeln",
  modeReviewHint: "Pr\xFCfen / Lektorat & Randnotizen ohne Inhalts\xE4nderung",
  lockAuto: "Auto",
  lockAutoHint: "Agent darf Arbeitsmodus bei Bedarf automatisch wechseln",
  lockPinned: "\u{1F512} Fixiert",
  lockPinnedHint: "Manuell fixiert \u2014 klicken f\xFCr Auto-Freigabe",
  briefBadge: "Notiz",
  briefEmptyGoal: "Studio-Notiz gespeichert",
  briefToggleHint: "Studio-Notiz ein-/ausblenden",
  briefGoal: "Ziel",
  briefAudience: "Zielgruppe",
  briefConstraints: "Vorgaben",
  briefDecisions: "Entscheidungen",
  briefRefs: "Referenzen",
  briefOpenQuestions: "Offene Fragen",
  briefClose: "Notiz schlie\xDFen",
  busyHint: "Antwort l\xE4uft \u2014 Modus bis Rundenende gesperrt"
});
function normalizeLocale(raw) {
  if (typeof raw !== "string") return "en";
  const lower = raw.trim().toLowerCase();
  return lower === "de" || lower.startsWith("de-") || lower.startsWith("de_") ? "de" : "en";
}
function translate(locale, key) {
  const dict = locale === "de" ? DE_MESSAGES : EN_MESSAGES;
  return dict[key] ?? EN_MESSAGES[key];
}

// src/core/config.ts
var VALID_MODES = /* @__PURE__ */ new Set(["plan", "build", "review"]);
var ALLOWED_KEYS = /* @__PURE__ */ new Set([
  "enabled",
  "defaultMode",
  "maxSessions",
  "maxRepairsPerTurn",
  "deskRitual"
]);
function resolveRegisseurConfig(rawConfig = {}) {
  if (rawConfig === void 0) {
    return Object.freeze({
      enabled: true,
      defaultMode: "build",
      maxSessions: 30,
      maxRepairsPerTurn: 1,
      deskRitual: true
    });
  }
  if (typeof rawConfig !== "object" || rawConfig === null || Array.isArray(rawConfig)) {
    throw new Error("RegisseurConfig: expected plain configuration object");
  }
  const raw = rawConfig;
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new Error(`RegisseurConfig: unknown key "${key}"`);
    }
  }
  let enabled = true;
  if (raw.enabled !== void 0) {
    if (typeof raw.enabled !== "boolean") {
      throw new Error('RegisseurConfig: "enabled" must be a boolean');
    }
    enabled = raw.enabled;
  }
  let defaultMode = "build";
  if (raw.defaultMode !== void 0) {
    if (typeof raw.defaultMode !== "string" || !VALID_MODES.has(raw.defaultMode)) {
      throw new Error('RegisseurConfig: "defaultMode" must be "plan", "build", or "review"');
    }
    defaultMode = raw.defaultMode;
  }
  let maxSessions = 30;
  if (raw.maxSessions !== void 0) {
    if (typeof raw.maxSessions !== "number" || !Number.isInteger(raw.maxSessions) || raw.maxSessions < 5 || raw.maxSessions > 200) {
      throw new Error('RegisseurConfig: "maxSessions" must be an integer in 5..200');
    }
    maxSessions = raw.maxSessions;
  }
  let maxRepairsPerTurn = 1;
  if (raw.maxRepairsPerTurn !== void 0) {
    if (typeof raw.maxRepairsPerTurn !== "number" || !Number.isInteger(raw.maxRepairsPerTurn) || raw.maxRepairsPerTurn < 0 || raw.maxRepairsPerTurn > 2) {
      throw new Error('RegisseurConfig: "maxRepairsPerTurn" must be an integer in 0..2');
    }
    maxRepairsPerTurn = raw.maxRepairsPerTurn;
  }
  let deskRitual = true;
  if (raw.deskRitual !== void 0) {
    if (typeof raw.deskRitual !== "boolean") {
      throw new Error('RegisseurConfig: "deskRitual" must be a boolean');
    }
    deskRitual = raw.deskRitual;
  }
  return Object.freeze({
    enabled,
    defaultMode,
    maxSessions,
    maxRepairsPerTurn,
    deskRitual
  });
}

// src/core/bm25.ts
var BM25_K1 = 1.2;
var BM25_B = 0.75;
var QUERY_SYNONYMS = Object.freeze({
  zeitleiste: ["timeline", "plates"],
  zeitstrahl: ["timeline", "plates"],
  chronologie: ["timeline"],
  epochen: ["timeline", "epochs"],
  diagramm: ["chart", "plates"],
  balken: ["chart", "bar"],
  balkendiagramm: ["chart", "bar", "plates"],
  liniendiagramm: ["chart", "line", "plates"],
  kurve: ["chart", "line"],
  grafik: ["plates", "chart", "svg"],
  statistik: ["chart", "statistics"],
  schema: ["flow", "plates"],
  fluss: ["flow"],
  flussdiagramm: ["flow", "flowchart", "plates"],
  flusdiagramm: ["flow", "flowchart", "plates"],
  wirkungsgef\u00FCge: ["flow", "causal", "cause", "effect"],
  wirkungsgefuge: ["flow", "causal", "cause", "effect"],
  kausal: ["flow", "causal"],
  kreislauf: ["flow", "cycle"],
  zuordnung: ["exercise", "matching", "plates"],
  \u00FCbung: ["exercise", "worksheet", "plates"],
  uebung: ["exercise", "worksheet", "plates"],
  wortbank: ["exercise", "word", "bank"],
  l\u00FCckentext: ["exercise", "cloze"],
  lueckentext: ["exercise", "cloze"],
  bildtafel: ["plates", "svg"],
  bildtafeln: ["plates", "svg"],
  tafel: ["plates", "svg"],
  tafeln: ["plates", "svg"],
  quelle: ["fundus", "source", "archive"],
  quellen: ["fundus", "source", "archive"],
  archiv: ["fundus", "archive", "ingest"],
  einlesen: ["fundus", "ingest", "import"],
  importieren: ["import", "ingest", "fundus"],
  medien: ["media", "image", "fundus"],
  bild: ["media", "image"],
  bilder: ["media", "image"],
  webmission: ["mission", "import", "fundus"],
  recherche: ["mission", "research", "import"],
  reihe: ["almanac", "unit", "planning"],
  unterrichtsreihe: ["almanac", "unit", "planning"],
  sequenz: ["almanac", "unit", "planning"],
  ferien: ["almanac", "holiday", "calendar", "planning"],
  stundenplan: ["almanac", "timetable", "schedule", "planning"],
  stoffverteilungsplan: ["almanac", "unit", "schedule", "planning"],
  ausfall: ["almanac", "cancel", "shift", "planning"],
  l\u00F6schen: ["delete", "remove"],
  loeschen: ["delete", "remove"],
  entfernen: ["delete", "remove"],
  aufr\u00E4umen: ["gc", "cleanup"],
  aufraeumen: ["gc", "cleanup"]
});
function tokenizeBm25(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const out = [];
  const parts = lower.split(/[^a-z0-9äöüß]+/g);
  for (const part of parts) {
    if (part.length >= 2) {
      out.push(part);
    }
  }
  const compoundRe = /[a-z0-9äöüß]+(?:[_-][a-z0-9äöüß]+)+/g;
  let match;
  while ((match = compoundRe.exec(lower)) !== null) {
    const rawCompound = match[0];
    const snake = rawCompound.replace(/-/g, "_");
    if (snake.length >= 2) {
      out.push(snake);
    }
    if (rawCompound !== snake && rawCompound.length >= 2) {
      out.push(rawCompound);
    }
  }
  return out;
}
function expandQueryTokens(tokens) {
  const unique = /* @__PURE__ */ new Set();
  for (const tok of tokens) {
    unique.add(tok);
    const syns = QUERY_SYNONYMS[tok];
    if (syns) {
      for (const s of syns) {
        unique.add(s);
      }
    }
  }
  return [...unique];
}
function appendWeightedTokens(bag, tokens, weight) {
  let added = 0;
  for (const tok of tokens) {
    bag.set(tok, (bag.get(tok) ?? 0) + weight);
    added += weight;
  }
  return added;
}
var Bm25ToolCatalog = class {
  providers = /* @__PURE__ */ new Map();
  cachedDocs = null;
  cachedDf = /* @__PURE__ */ new Map();
  cachedAvgDl = 1;
  cachedByName = /* @__PURE__ */ new Map();
  registerProvider(id, provider) {
    const key = id.trim();
    if (!key) {
      throw new Error("Bm25ToolCatalog.registerProvider: non-empty provider id required");
    }
    this.providers.set(key, provider);
    this.invalidate();
    return () => {
      if (this.providers.get(key) === provider) {
        this.providers.delete(key);
        this.invalidate();
      }
    };
  }
  invalidate() {
    this.cachedDocs = null;
  }
  listProviderIds() {
    return [...this.providers.keys()].sort();
  }
  ensureIndex() {
    let liveCount = 0;
    const providerEntries = [];
    for (const [id, prov] of this.providers.entries()) {
      let list = [];
      try {
        list = prov.listTailTools() ?? [];
      } catch {
        list = [];
      }
      liveCount += list.length;
      providerEntries.push([id, prov, list]);
    }
    if (this.cachedDocs && this.cachedDocs.length === liveCount) {
      return {
        docs: this.cachedDocs,
        df: this.cachedDf,
        avgDl: this.cachedAvgDl,
        byName: this.cachedByName
      };
    }
    const docs = [];
    const byName = /* @__PURE__ */ new Map();
    const df = /* @__PURE__ */ new Map();
    let totalDl = 0;
    for (const [providerId, provider, list] of providerEntries) {
      for (const descriptor of list) {
        if (!descriptor || typeof descriptor.name !== "string") continue;
        const tf = /* @__PURE__ */ new Map();
        let dl = 0;
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.name), 3);
        for (const term of descriptor.searchTerms ?? []) {
          dl += appendWeightedTokens(tf, tokenizeBm25(term), 3);
        }
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.category), 2);
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.owner), 1);
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.description), 1);
        const doc = {
          descriptor,
          providerId,
          provider,
          dl: Math.max(1, dl),
          tf
        };
        docs.push(doc);
        byName.set(descriptor.name, doc);
        totalDl += doc.dl;
        for (const term of tf.keys()) {
          df.set(term, (df.get(term) ?? 0) + 1);
        }
      }
    }
    this.cachedDocs = docs;
    this.cachedDf = df;
    this.cachedAvgDl = docs.length > 0 ? totalDl / docs.length : 1;
    this.cachedByName = byName;
    return {
      docs,
      df,
      avgDl: this.cachedAvgDl,
      byName
    };
  }
  countTools() {
    return this.ensureIndex().docs.length;
  }
  lookup(name) {
    const doc = this.ensureIndex().byName.get(name.trim());
    if (!doc) return null;
    return {
      descriptor: doc.descriptor,
      providerId: doc.providerId,
      provider: doc.provider
    };
  }
  search(options) {
    const t0 = performance.now();
    const { docs, df, avgDl } = this.ensureIndex();
    const rawQuery = typeof options.query === "string" ? options.query : "";
    const trimmed = rawQuery.trim();
    const categoryFilter = options.category && options.category !== "all" ? options.category : null;
    const limit = typeof options.limit === "number" && Number.isFinite(options.limit) ? Math.max(1, Math.min(15, Math.trunc(options.limit))) : 5;
    const candidates = categoryFilter ? docs.filter((d) => d.descriptor.category === categoryFilter) : docs;
    if (trimmed === "" || trimmed === "*") {
      const sorted = [...candidates].sort((a, b) => {
        if (a.descriptor.category !== b.descriptor.category) {
          return a.descriptor.category < b.descriptor.category ? -1 : 1;
        }
        return a.descriptor.name < b.descriptor.name ? -1 : a.descriptor.name > b.descriptor.name ? 1 : 0;
      });
      const includeSchemas = sorted.length <= 12;
      const hits2 = sorted.map((d) => ({
        name: d.descriptor.name,
        owner: d.descriptor.owner,
        category: d.descriptor.category,
        description: d.descriptor.description,
        ...includeSchemas ? { parametersSchema: d.descriptor.parametersSchema } : {}
      }));
      const elapsedMs2 = Math.round((performance.now() - t0) * 1e3) / 1e3;
      return {
        ok: true,
        query: rawQuery,
        wildcard: true,
        totalIndexed: docs.length,
        hits: hits2,
        elapsedMs: elapsedMs2
      };
    }
    const N = docs.length;
    if (N === 0 || candidates.length === 0) {
      const elapsedMs2 = Math.round((performance.now() - t0) * 1e3) / 1e3;
      return {
        ok: true,
        query: rawQuery,
        wildcard: false,
        totalIndexed: N,
        hits: [],
        elapsedMs: elapsedMs2
      };
    }
    const baseTokens = tokenizeBm25(trimmed);
    const queryTokens = expandQueryTokens(baseTokens);
    const scored = [];
    for (const doc of candidates) {
      let score = 0;
      for (const q of queryTokens) {
        const tf = doc.tf.get(q) ?? 0;
        if (tf === 0) continue;
        const docFreq = df.get(q) ?? 0;
        const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
        const denom = tf + BM25_K1 * (1 - BM25_B + BM25_B * (doc.dl / avgDl));
        score += idf * (tf * (BM25_K1 + 1) / denom);
      }
      if (score > 0) {
        scored.push({ doc, score });
      }
    }
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.doc.descriptor.name < b.doc.descriptor.name ? -1 : a.doc.descriptor.name > b.doc.descriptor.name ? 1 : 0;
    });
    const top = scored.slice(0, limit);
    const hits = top.map(({ doc, score }) => ({
      name: doc.descriptor.name,
      owner: doc.descriptor.owner,
      category: doc.descriptor.category,
      description: doc.descriptor.description,
      score: Math.round(score * 1e3) / 1e3,
      parametersSchema: doc.descriptor.parametersSchema
    }));
    const elapsedMs = Math.round((performance.now() - t0) * 1e3) / 1e3;
    return {
      ok: true,
      query: rawQuery,
      wildcard: false,
      totalIndexed: N,
      hits,
      elapsedMs
    };
  }
};

// src/core/validator.ts
function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function describeType(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  if (typeof v === "number" && !Number.isFinite(v)) return "non-finite number";
  return typeof v;
}
function validateScalarType(expectedType, value) {
  switch (expectedType) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "boolean":
      return typeof value === "boolean";
  }
}
function validateProperty(path3, prop, value, violations) {
  if (prop.type === "array") {
    if (!Array.isArray(value)) {
      violations.push(`Property "${path3}": expected array, got ${describeType(value)}`);
      return;
    }
    if (prop.items) {
      for (let i = 0; i < value.length; i++) {
        const item = value[i];
        const itemPath = `${path3}[${i}]`;
        if (!validateScalarType(prop.items.type, item)) {
          violations.push(
            `Property "${itemPath}": expected ${prop.items.type}, got ${describeType(item)}`
          );
          continue;
        }
        if (prop.items.enum && typeof item === "string" && !prop.items.enum.includes(item)) {
          violations.push(
            `Property "${itemPath}": value "${item}" not in enum [${prop.items.enum.join(", ")}]`
          );
        }
      }
    }
    return;
  }
  if (!validateScalarType(prop.type, value)) {
    violations.push(`Property "${path3}": expected ${prop.type}, got ${describeType(value)}`);
    return;
  }
  if (prop.enum && typeof value === "string" && !prop.enum.includes(value)) {
    violations.push(
      `Property "${path3}": value "${value}" not in enum [${prop.enum.join(", ")}]`
    );
  }
  if (typeof value === "number") {
    if (prop.minimum !== void 0 && value < prop.minimum) {
      violations.push(`Property "${path3}": value ${value} is less than minimum ${prop.minimum}`);
    }
    if (prop.maximum !== void 0 && value > prop.maximum) {
      violations.push(`Property "${path3}": value ${value} exceeds maximum ${prop.maximum}`);
    }
  }
}
function validateTailToolArgs(schema, rawArgs, rawArgsJson) {
  let candidate;
  const hasNonEmptyArgsJson = typeof rawArgsJson === "string" && rawArgsJson.trim() !== "";
  if (isPlainObject(rawArgs) && (Object.keys(rawArgs).length > 0 || !hasNonEmptyArgsJson)) {
    candidate = rawArgs;
  } else if (hasNonEmptyArgsJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawArgsJson);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        code: "REGISSEUR_INVALID_ARGS_JSON",
        message: `Invalid JSON in argsJson: ${msg}. Prefer passing a plain JSON object in "args".`,
        violations: [`Invalid JSON in argsJson: ${msg}`],
        expectedSchema: schema
      };
    }
    if (!isPlainObject(parsed)) {
      return {
        ok: false,
        code: "REGISSEUR_INVALID_TOOL_ARGS",
        message: "Decoded argsJson must be a JSON object",
        violations: ["Expected args object"],
        expectedSchema: schema
      };
    }
    candidate = parsed;
  } else if (rawArgs === void 0 && schema.required.length === 0) {
    candidate = {};
  } else {
    return {
      ok: false,
      code: "REGISSEUR_INVALID_TOOL_ARGS",
      message: `Expected "args" object matching schema (required: [${schema.required.join(", ")}])`,
      violations: ["Expected args object"],
      expectedSchema: schema
    };
  }
  const violations = [];
  const allowedKeys = Object.keys(schema.properties);
  const allowedSet = new Set(allowedKeys);
  for (const key of Object.keys(candidate)) {
    if (!allowedSet.has(key)) {
      const allowedLabel = allowedKeys.length > 0 ? allowedKeys.join(", ") : "(none)";
      violations.push(`Unknown property "${key}"; allowed: ${allowedLabel}`);
    }
  }
  for (const reqKey of schema.required) {
    const v = candidate[reqKey];
    if (v === void 0 || v === null) {
      violations.push(`Missing required property "${reqKey}"`);
    }
  }
  const cleaned = {};
  for (const key of allowedKeys) {
    const val = candidate[key];
    if (val === void 0) continue;
    if (val === null) {
      if (!schema.required.includes(key)) {
        const prop2 = schema.properties[key];
        violations.push(`Property "${key}": expected ${prop2.type}, got null`);
      }
      continue;
    }
    const prop = schema.properties[key];
    validateProperty(key, prop, val, violations);
    cleaned[key] = val;
  }
  if (violations.length > 0) {
    return {
      ok: false,
      code: "REGISSEUR_INVALID_TOOL_ARGS",
      message: `Invalid tool arguments (${violations.length} violation${violations.length === 1 ? "" : "s"}): ${violations.join("; ")}`,
      violations,
      expectedSchema: schema
    };
  }
  return {
    ok: true,
    value: cleaned
  };
}

// src/core/policy.ts
import path from "node:path";
var MAX_COMPASS_CHARS = 560;
var STEP_LANGUAGE_LOCK_LINE = "LANGUAGE LOCK: ALL visible intermediate step updates (not <think>) MUST stay 100% in the user's prompt language \u2014 0 English status drift, 0 CJK characters, consistent du/Sie (or you) register even after English tool outputs.";
var REGISSEUR_PROTECTED_DSH_PATH = "REGISSEUR_PROTECTED_DSH_PATH";
var REGISSEUR_PLAN_MODE_DENIED = "REGISSEUR_PLAN_MODE_DENIED";
var REGISSEUR_REVIEW_MODE_DENIED = "REGISSEUR_REVIEW_MODE_DENIED";
var FSHIELD_DENIAL_MESSAGE = `[${REGISSEUR_PROTECTED_DSH_PATH}] Direct file writes under .dsh/{galley,plates,regisseur,morgue} are forbidden; use dedicated studio tools (galley_edit_block, studio_call_tool, studio_brief) instead.`;
var PLAN_DENIAL_MESSAGE = `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.`;
var REVIEW_DENIAL_MESSAGE = `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.`;
function buildStructuredGuardDenial(code, reason) {
  return {
    reason,
    info: {
      name: "RegisseurGuardError",
      code
    }
  };
}
function formatModeLockTail(lockedBy) {
  if (lockedBy === "human") {
    return "Mode is pinned by the user (\u{1F512} human) \u2014 do NOT call set_mode; ask the user to switch the Mode Pill when ready.";
  }
  return 'Call studio_brief({ op: "set_mode", mode: "build" }) when ready to author.';
}
var FS_WRITE_TOOLS = /* @__PURE__ */ new Set(["write", "edit", "apply_patch"]);
var PROTECTED_DSH_SEGMENTS = [
  "/.dsh/galley",
  "/.dsh/plates",
  "/.dsh/regisseur",
  "/.dsh/morgue"
];
var PLAN_DENIED_DIRECT_TOOLS = /* @__PURE__ */ new Set([
  "galley_open",
  "galley_edit_block",
  "galley_annotate",
  "galley_export",
  "write",
  "edit",
  "apply_patch"
]);
var REVIEW_DENIED_DIRECT_TOOLS = /* @__PURE__ */ new Set([
  "galley_open",
  "galley_edit_block",
  "write",
  "edit",
  "apply_patch"
]);
var REVIEW_DENIED_TAIL_CATEGORIES = /* @__PURE__ */ new Set([
  "plates",
  "archive-intake",
  "archive-admin",
  "planning"
]);
function normalizePosixBase(base) {
  const slash = base.trim().replace(/\\/g, "/");
  if (!slash) return "/workspace";
  return slash.startsWith("/") ? path.posix.normalize(slash) : path.posix.normalize(`/${slash}`);
}
function isProtectedResolvedPath(candidatePath, sessionCwd) {
  const slashNormalized = candidatePath.trim().replace(/\\/g, "/");
  if (!slashNormalized) return false;
  const baseCwd = normalizePosixBase(
    sessionCwd && sessionCwd.trim() ? sessionCwd.trim() : "/workspace"
  );
  const resolved = slashNormalized.startsWith("/") ? path.posix.normalize(slashNormalized) : path.posix.resolve(baseCwd, slashNormalized);
  const folded = resolved.normalize("NFC").toLowerCase();
  for (const seg of PROTECTED_DSH_SEGMENTS) {
    if (folded === seg || folded.endsWith(seg) || folded.includes(`${seg}/`)) {
      return true;
    }
  }
  return false;
}
function resolveWorkdirBase(workdirArg, sessionCwd) {
  const slash = workdirArg.trim().replace(/\\/g, "/");
  if (!slash) return normalizePosixBase(sessionCwd ?? "/workspace");
  if (slash.startsWith("/")) return path.posix.normalize(slash);
  return path.posix.resolve(normalizePosixBase(sessionCwd ?? "/workspace"), slash);
}
function extractPatchPaths(patchText) {
  const paths = [];
  const lines = patchText.split(/\r?\n/g);
  for (const line of lines) {
    const applyHeader = /^\*\*\*\s+(?:Update|Add|Delete|Move to)\s+File:\s*(.+)$/.exec(line);
    if (applyHeader?.[1]) {
      paths.push(applyHeader[1].trim());
      continue;
    }
    const moveHeader = /^\*\*\*\s+Move to:\s*(.+)$/.exec(line);
    if (moveHeader?.[1]) {
      paths.push(moveHeader[1].trim());
      continue;
    }
    const diffPlus = /^(?:\+\+\+|---)\s+[ab]\/(.+)$/.exec(line);
    if (diffPlus?.[1] && diffPlus[1].trim() !== "/dev/null") {
      paths.push(diffPlus[1].trim());
    }
  }
  return paths;
}
function checkFilesystemGuard(toolName, rawArgs, sessionCwd) {
  if (!FS_WRITE_TOOLS.has(toolName)) return void 0;
  if (typeof rawArgs !== "object" || rawArgs === null || Array.isArray(rawArgs)) {
    return void 0;
  }
  const args = rawArgs;
  const workdirRaw = typeof args.working_directory === "string" && args.working_directory.trim() || typeof args.workdir === "string" && args.workdir.trim() || typeof args.cwd === "string" && args.cwd.trim() || "";
  const workdirBase = workdirRaw ? resolveWorkdirBase(workdirRaw, sessionCwd) : void 0;
  const isProtectedAgainstBases = (candidate) => {
    if (isProtectedResolvedPath(candidate, sessionCwd)) return true;
    if (workdirBase && isProtectedResolvedPath(candidate, workdirBase)) return true;
    return false;
  };
  const directCandidates = [args.file_path, args.path, args.filePath];
  for (const c of directCandidates) {
    if (typeof c === "string" && isProtectedAgainstBases(c)) {
      return FSHIELD_DENIAL_MESSAGE;
    }
  }
  if (toolName === "apply_patch") {
    const patchBody = typeof args.patch === "string" ? args.patch : typeof args.input === "string" ? args.input : void 0;
    if (patchBody) {
      for (const p of extractPatchPaths(patchBody)) {
        if (isProtectedAgainstBases(p)) {
          return FSHIELD_DENIAL_MESSAGE;
        }
      }
    }
  }
  return void 0;
}
function checkModeGuard(mode, toolName, opts) {
  if (mode === "build") return void 0;
  if (mode === "plan") {
    if (!PLAN_DENIED_DIRECT_TOOLS.has(toolName)) return void 0;
    return `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). ${formatModeLockTail(opts?.lockedBy)}`;
  }
  if (mode === "review") {
    if (!REVIEW_DENIED_DIRECT_TOOLS.has(toolName)) return void 0;
    return `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. ${formatModeLockTail(opts?.lockedBy)}`;
  }
  return void 0;
}
function checkTailCategoryGuard(mode, category, opts) {
  if (mode === "build") return void 0;
  if (mode === "plan") {
    if (category !== "plates") return void 0;
    return `[${REGISSEUR_PLAN_MODE_DENIED}] Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). ${formatModeLockTail(opts?.lockedBy)}`;
  }
  if (mode === "review") {
    if (!REVIEW_DENIED_TAIL_CATEGORIES.has(category)) return void 0;
    return `[${REGISSEUR_REVIEW_MODE_DENIED}] Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content. ${formatModeLockTail(opts?.lockedBy)}`;
  }
  return void 0;
}
function isBriefEmpty(brief) {
  return brief.goal.trim() === "" && brief.audience.trim() === "" && brief.constraints.length === 0 && brief.decisions.length === 0 && brief.pinnedRefs.length === 0 && brief.openQuestions.length === 0;
}
function truncateText(text, maxChars) {
  if (text.length <= maxChars) return text;
  if (maxChars <= 4) return text.slice(0, Math.max(0, maxChars));
  return `${text.slice(0, maxChars - 1)}\u2026`;
}
function formatCompactBriefLines(brief) {
  const lines = [];
  if (brief.goal.trim()) lines.push(`Goal: ${truncateText(brief.goal.trim(), 120)}`);
  if (brief.audience.trim()) lines.push(`Audience: ${truncateText(brief.audience.trim(), 70)}`);
  if (brief.constraints.length > 0) {
    lines.push(`Constraints: ${truncateText(brief.constraints.join(" \xB7 "), 100)}`);
  }
  if (brief.decisions.length > 0) {
    lines.push(`Decisions: ${truncateText(brief.decisions.join(" \xB7 "), 100)}`);
  }
  if (brief.pinnedRefs.length > 0) {
    lines.push(`Refs: ${truncateText(brief.pinnedRefs.join(", "), 80)}`);
  }
  if (brief.openQuestions.length > 0) {
    lines.push(`Open: ${truncateText(brief.openQuestions.join(" \xB7 "), 80)}`);
  }
  return lines;
}
function formatStudioCompass(input) {
  const { record, isInitialRitual } = input;
  const rawCwd = typeof input.cwd === "string" ? input.cwd.trim().replace(/[\\/]+$/, "") : "";
  const courseName = rawCwd ? path.posix.basename(rawCwd.replace(/\\/g, "/")) || "workspace" : "workspace";
  const fundusCount = Math.max(0, Math.trunc(input.fundusSources ?? 0));
  const platesCount = Math.max(0, Math.trunc(input.platesCount ?? 0));
  const tailCount = Math.max(0, Math.trunc(input.tailToolCount));
  const header = isInitialRitual ? `[Studio Compass | Mode: ${record.mode} (${record.lockedBy}) | Course: ${courseName} | Fundus: ${fundusCount} sources | Plates: ${platesCount} | Tail tools: ${tailCount} via studio_find_tool]` : `[Studio Compass Update | Mode: ${record.mode} (${record.lockedBy}) | Brief rev ${record.briefRev}]`;
  const extraLines = [];
  extraLines.push(STEP_LANGUAGE_LOCK_LINE);
  if (record.mode === "plan") {
    extraLines.push("Posture: Brainstorm & outline first; galley/plate writes are paused.");
  } else if (record.mode === "review") {
    extraLines.push("Posture: Review only; use galley_read_block & galley_annotate (no block edits).");
  }
  if (!isBriefEmpty(record.brief)) {
    extraLines.push(...formatCompactBriefLines(record.brief));
  }
  if (extraLines.length === 0) {
    return truncateText(header, MAX_COMPASS_CHARS);
  }
  let acc = header;
  for (const line of extraLines) {
    const next = `${acc}
${line}`;
    if (next.length <= MAX_COMPASS_CHARS) {
      acc = next;
    } else {
      const remaining = MAX_COMPASS_CHARS - acc.length - 1;
      if (remaining >= 16) {
        acc = `${acc}
${truncateText(line, remaining)}`;
      }
      break;
    }
  }
  return acc;
}
function formatRepairSteerPrompt(input) {
  const bullets = input.issues.slice(0, 8).map((issue) => {
    const loc = [issue.sheetId, issue.blockId].filter(Boolean).join("/");
    return `- [${issue.code}${loc ? ` @ ${loc}` : ""}] ${issue.message}`;
  }).join("\n");
  return [
    `[Studio Preflight Gate | Packet ${input.packetId} rev ${input.rev} \u2014 1 self-repair step available]`,
    `Before closing this turn, resolve ${input.issues.length} blocking issue${input.issues.length === 1 ? "" : "s"}:`,
    bullets,
    `Tighten overflowing blocks, refresh stale dependsOn answers, or fix broken provenance/asset links now via galley_edit_block, then summarize concisely.`,
    STEP_LANGUAGE_LOCK_LINE
  ].join("\n");
}
function flattenGalleyInlines(nodes) {
  if (!nodes?.length) return "";
  let out = "";
  for (const node of nodes) {
    switch (node.t) {
      case "text":
      case "code":
      case "math":
        out += node.v;
        break;
      case "strong":
      case "emph":
        out += flattenGalleyInlines(node.c);
        break;
      case "cloze":
        out += "[...]";
        break;
      case "newline":
        out += "\n";
        break;
    }
  }
  return out;
}

// src/core/store.ts
import { randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path2 from "node:path";
var EMPTY_BRIEF = Object.freeze({
  goal: "",
  audience: "",
  constraints: Object.freeze([]),
  decisions: Object.freeze([]),
  pinnedRefs: Object.freeze([]),
  openQuestions: Object.freeze([])
});
function atomicWriteFileSync(target, content) {
  const dir = path2.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`;
  fs.writeFileSync(tmp, content, "utf8");
  const fd = fs.openSync(tmp, "r+");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, target);
}
function normalizeStringArray(raw) {
  if (!Array.isArray(raw)) return EMPTY_BRIEF.constraints;
  const cleaned = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0) cleaned.push(trimmed);
    }
  }
  return Object.freeze(cleaned);
}
function normalizeBrief(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return EMPTY_BRIEF;
  }
  const obj = raw;
  return Object.freeze({
    goal: typeof obj.goal === "string" ? obj.goal.trim() : "",
    audience: typeof obj.audience === "string" ? obj.audience.trim() : "",
    constraints: normalizeStringArray(obj.constraints),
    decisions: normalizeStringArray(obj.decisions),
    pinnedRefs: normalizeStringArray(obj.pinnedRefs),
    openQuestions: normalizeStringArray(obj.openQuestions)
  });
}
function briefsEqual(a, b) {
  if (a.goal !== b.goal || a.audience !== b.audience) return false;
  const pairs = [
    [a.constraints, b.constraints],
    [a.decisions, b.decisions],
    [a.pinnedRefs, b.pinnedRefs],
    [a.openQuestions, b.openQuestions]
  ];
  for (const [left, right] of pairs) {
    if (left.length !== right.length) return false;
    for (let i = 0; i < left.length; i++) {
      if (left[i] !== right[i]) return false;
    }
  }
  return true;
}
function normalizeRecord(sessionId, raw, defaultMode) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw;
  const mode = r.mode === "plan" || r.mode === "build" || r.mode === "review" ? r.mode : defaultMode;
  const lockedBy = r.lockedBy === "human" || r.lockedBy === "auto" ? r.lockedBy : mode === "build" ? "auto" : "human";
  const briefRev = typeof r.briefRev === "number" && Number.isInteger(r.briefRev) && r.briefRev >= 0 ? r.briefRev : 0;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const createdAt = typeof r.createdAt === "string" && r.createdAt ? r.createdAt : now;
  const updatedAt = typeof r.updatedAt === "string" && r.updatedAt ? r.updatedAt : createdAt;
  return Object.freeze({
    sessionId,
    mode,
    lockedBy,
    briefRev,
    brief: normalizeBrief(r.brief),
    createdAt,
    updatedAt
  });
}
function mergeAddPinnedRefs(existing, add) {
  const out = [...existing];
  const seen = new Set(existing);
  for (const item of add) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return Object.freeze(out);
}
var RegisseurStore = class {
  cwd;
  rootDir;
  statePath;
  config;
  nowFn;
  ephemeralDefaults = /* @__PURE__ */ new Map();
  constructor(cwd, rawConfig, opts) {
    this.cwd = path2.resolve(cwd);
    this.rootDir = path2.join(this.cwd, ".dsh", "regisseur");
    this.statePath = path2.join(this.rootDir, "state.json");
    this.config = resolveRegisseurConfig(rawConfig);
    this.nowFn = opts?.now ?? (() => (/* @__PURE__ */ new Date()).toISOString());
  }
  readStateFile() {
    if (!fs.existsSync(this.statePath)) {
      return { version: 1, sessions: {} };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.statePath, "utf8"));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { version: 1, sessions: {} };
      }
      const obj = parsed;
      if (obj.version !== 1 || !obj.sessions || typeof obj.sessions !== "object" || Array.isArray(obj.sessions)) {
        return { version: 1, sessions: {} };
      }
      const sessions = {};
      for (const [sid, rec] of Object.entries(obj.sessions)) {
        if (!sid.trim()) continue;
        const norm = normalizeRecord(sid, rec, this.config.defaultMode);
        if (norm) sessions[sid] = norm;
      }
      return { version: 1, sessions };
    } catch {
      return { version: 1, sessions: {} };
    }
  }
  evictLru(sessions, protectSessionId) {
    const keys = Object.keys(sessions);
    if (keys.length <= this.config.maxSessions) return [];
    const candidates = keys.filter((id) => id !== protectSessionId).map((id) => sessions[id]).sort((a, b) => {
      if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? -1 : 1;
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
      return a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0;
    });
    const evicted = [];
    let count = keys.length;
    for (const victim of candidates) {
      if (count <= this.config.maxSessions) break;
      delete sessions[victim.sessionId];
      this.ephemeralDefaults.delete(victim.sessionId);
      evicted.push(victim.sessionId);
      count -= 1;
    }
    return evicted;
  }
  writeStateFile(sessions, protectSessionId) {
    const evicted = this.evictLru(sessions, protectSessionId);
    const ordered = {};
    for (const key of Object.keys(sessions)) {
      ordered[key] = sessions[key];
    }
    const payload = { version: 1, sessions: ordered };
    atomicWriteFileSync(this.statePath, `${JSON.stringify(payload, null, 2)}
`);
    return evicted;
  }
  buildDefaultRecord(sessionId) {
    const existing = this.ephemeralDefaults.get(sessionId);
    if (existing) return existing;
    const now = this.nowFn();
    const mode = this.config.defaultMode;
    const lockedBy = "auto";
    const rec = Object.freeze({
      sessionId,
      mode,
      lockedBy,
      briefRev: 0,
      brief: EMPTY_BRIEF,
      createdAt: now,
      updatedAt: now
    });
    if (this.ephemeralDefaults.size >= this.config.maxSessions * 2) {
      const oldestKey = this.ephemeralDefaults.keys().next().value;
      if (oldestKey !== void 0) this.ephemeralDefaults.delete(oldestKey);
    }
    this.ephemeralDefaults.set(sessionId, rec);
    return rec;
  }
  getSession(sessionId) {
    const sid = sessionId.trim();
    if (!sid) {
      throw new Error("RegisseurStore: non-empty sessionId required");
    }
    const state = this.readStateFile();
    return state.sessions[sid] ?? this.buildDefaultRecord(sid);
  }
  listSessions() {
    const state = this.readStateFile();
    return Object.values(state.sessions).sort(
      (a, b) => a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0
    );
  }
  setMode(sessionId, mode, actor, explicitLock) {
    const sid = sessionId.trim();
    if (!sid) {
      throw new Error("RegisseurStore: non-empty sessionId required");
    }
    const state = this.readStateFile();
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid);
    if (actor === "agent") {
      if (current.lockedBy === "human") {
        return {
          ok: false,
          code: "REGISSEUR_MODE_LOCKED_BY_HUMAN",
          mode: current.mode,
          lockedBy: "human",
          message: `Mode is pinned to "${current.mode}" by the user; ask the user to switch the Mode Pill when ready.`,
          session: current
        };
      }
      const now2 = this.nowFn();
      const next2 = Object.freeze({
        ...current,
        mode,
        lockedBy: "auto",
        updatedAt: now2
      });
      state.sessions[sid] = next2;
      this.ephemeralDefaults.delete(sid);
      this.writeStateFile(state.sessions, sid);
      return {
        ok: true,
        mode: next2.mode,
        lockedBy: next2.lockedBy,
        session: next2
      };
    }
    const lockedBy = explicitLock ?? (mode === "build" ? "auto" : "human");
    const now = this.nowFn();
    const next = Object.freeze({
      ...current,
      mode,
      lockedBy,
      updatedAt: now
    });
    state.sessions[sid] = next;
    this.ephemeralDefaults.delete(sid);
    this.writeStateFile(state.sessions, sid);
    return {
      ok: true,
      mode: next.mode,
      lockedBy: next.lockedBy,
      session: next
    };
  }
  updateBrief(sessionId, patch) {
    const sid = sessionId.trim();
    if (!sid) {
      throw new Error("RegisseurStore: non-empty sessionId required");
    }
    const state = this.readStateFile();
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid);
    const mergedBrief = Object.freeze({
      goal: patch.goal !== void 0 ? patch.goal.trim() : current.brief.goal,
      audience: patch.audience !== void 0 ? patch.audience.trim() : current.brief.audience,
      constraints: patch.constraints !== void 0 ? normalizeStringArray(patch.constraints) : current.brief.constraints,
      decisions: patch.decisions !== void 0 ? normalizeStringArray(patch.decisions) : current.brief.decisions,
      pinnedRefs: patch.pinnedRefs !== void 0 ? normalizeStringArray(patch.pinnedRefs) : patch.addPinnedRefs !== void 0 ? mergeAddPinnedRefs(current.brief.pinnedRefs, patch.addPinnedRefs) : current.brief.pinnedRefs,
      openQuestions: patch.openQuestions !== void 0 ? normalizeStringArray(patch.openQuestions) : current.brief.openQuestions
    });
    const changed = !briefsEqual(current.brief, mergedBrief);
    const now = this.nowFn();
    const next = Object.freeze({
      ...current,
      brief: mergedBrief,
      briefRev: changed ? current.briefRev + 1 : current.briefRev,
      updatedAt: now
    });
    state.sessions[sid] = next;
    this.ephemeralDefaults.delete(sid);
    this.writeStateFile(state.sessions, sid);
    return { changed, session: next };
  }
  clearBrief(sessionId) {
    const sid = sessionId.trim();
    if (!sid) {
      throw new Error("RegisseurStore: non-empty sessionId required");
    }
    const state = this.readStateFile();
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid);
    const changed = !briefsEqual(current.brief, EMPTY_BRIEF);
    const now = this.nowFn();
    const next = Object.freeze({
      ...current,
      brief: EMPTY_BRIEF,
      briefRev: changed ? current.briefRev + 1 : current.briefRev,
      updatedAt: now
    });
    state.sessions[sid] = next;
    this.ephemeralDefaults.delete(sid);
    this.writeStateFile(state.sessions, sid);
    return { changed, session: next };
  }
  runHousekeeping(opts) {
    const dryRun = opts?.dryRun === true;
    if (!fs.existsSync(this.statePath)) {
      return { evictedSessions: [], retainedSessions: 0, dryRun };
    }
    const state = this.readStateFile();
    const copy = { ...state.sessions };
    const evicted = this.evictLru(copy);
    if (!dryRun && evicted.length > 0) {
      const payload = { version: 1, sessions: copy };
      atomicWriteFileSync(this.statePath, `${JSON.stringify(payload, null, 2)}
`);
    }
    return {
      evictedSessions: evicted,
      retainedSessions: Object.keys(copy).length,
      dryRun
    };
  }
};
var HousekeeperRegistry = class {
  keepers = /* @__PURE__ */ new Map();
  register(id, fn) {
    const key = id.trim();
    if (!key) {
      throw new Error("HousekeeperRegistry.register: non-empty housekeeper id required");
    }
    this.keepers.set(key, fn);
    return () => {
      if (this.keepers.get(key) === fn) {
        this.keepers.delete(key);
      }
    };
  }
  async sweep(cwd, opts) {
    const resolvedCwd = path2.resolve(cwd);
    const results = {};
    for (const [id, fn] of this.keepers.entries()) {
      try {
        results[id] = await fn(resolvedCwd, opts);
      } catch (err) {
        results[id] = {
          ok: false,
          error: err instanceof Error ? err.message : String(err)
        };
      }
    }
    return { ok: true, results };
  }
};

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}
export {
  API_ROUTES,
  BM25_B,
  BM25_K1,
  Bm25ToolCatalog,
  DE_MESSAGES,
  EMPTY_BRIEF,
  EN_MESSAGES,
  FSHIELD_DENIAL_MESSAGE,
  HousekeeperRegistry,
  MAX_COMPASS_CHARS,
  PLAN_DENIAL_MESSAGE,
  PLUGIN,
  REGISSEUR_PLAN_MODE_DENIED,
  REGISSEUR_PROTECTED_DSH_PATH,
  REGISSEUR_REVIEW_MODE_DENIED,
  REVIEW_DENIAL_MESSAGE,
  RegisseurStore,
  STEP_LANGUAGE_LOCK_LINE,
  VERSION,
  buildStructuredGuardDenial,
  checkFilesystemGuard,
  checkModeGuard,
  checkTailCategoryGuard,
  expandQueryTokens,
  flattenGalleyInlines,
  formatRepairSteerPrompt,
  formatStudioCompass,
  isBriefEmpty,
  normalizeLocale,
  probeHealth,
  resolveRegisseurConfig,
  tokenizeBm25,
  translate,
  validateTailToolArgs
};
//# sourceMappingURL=core.mjs.map
