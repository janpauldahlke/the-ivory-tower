// src/host/index.ts
import path4 from "node:path";

// ../../lib/host-kit.js
var DEFAULT_MAX_JSON_BODY_BYTES = 256 * 1024;
function safeGet(ctx, key) {
  if (!ctx || typeof ctx !== "object") return void 0;
  try {
    if (typeof ctx.get === "function") {
      const viaGet = ctx.get(key);
      if (viaGet !== void 0) return viaGet;
    }
  } catch {
  }
  if (typeof ctx.inject !== "function") {
    try {
      return ctx[key];
    } catch {
      return void 0;
    }
  }
  return void 0;
}
function withOptionalService(ctx, serviceName, fn) {
  if (!ctx || typeof ctx !== "object") return;
  if (typeof ctx.inject === "function") {
    ctx.inject([serviceName], (innerCtx) => {
      let svc;
      try {
        svc = innerCtx[serviceName] ?? safeGet(innerCtx, serviceName);
      } catch {
        svc = safeGet(innerCtx, serviceName);
      }
      if (svc) fn(innerCtx, svc);
    });
  } else {
    const svc = safeGet(ctx, serviceName);
    if (svc) fn(ctx, svc);
  }
}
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
function createObserverErrorTracker(ctx, scope, opts = {}) {
  const maxBurstLogs = typeof opts.maxBurstLogs === "number" && Number.isFinite(opts.maxBurstLogs) && opts.maxBurstLogs > 0 ? opts.maxBurstLogs : 5;
  const throttleMs = typeof opts.throttleMs === "number" && Number.isFinite(opts.throttleMs) && opts.throttleMs >= 0 ? opts.throttleMs : 3e4;
  let count = 0;
  let last = null;
  const siteState = /* @__PURE__ */ new Map();
  const emitWarn = (site, message) => {
    try {
      const logger = typeof ctx?.logger === "function" ? ctx.logger(scope) : ctx?.logger;
      if (logger && typeof logger.warn === "function") {
        logger.warn(`[${scope}] observer error at ${site}: ${message}`);
      }
    } catch {
    }
  };
  return {
    record(site, err) {
      count += 1;
      const siteKey = String(site || "unknown");
      const message = err instanceof Error ? err.message : String(err);
      last = { at: (/* @__PURE__ */ new Date()).toISOString(), site: siteKey, message };
      const now = Date.now();
      const state = siteState.get(siteKey) ?? { logged: 0, lastWarnAt: 0 };
      if (state.logged < maxBurstLogs || now - state.lastWarnAt >= throttleMs) {
        state.logged += 1;
        state.lastWarnAt = now;
        siteState.set(siteKey, state);
        emitWarn(siteKey, message);
      }
    },
    snapshot() {
      return {
        observerErrors: count,
        lastObserverError: last ? { ...last } : null
      };
    },
    reset() {
      count = 0;
      last = null;
      siteState.clear();
    }
  };
}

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
  lookup(name2) {
    const doc = this.ensureIndex().byName.get(name2.trim());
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
function validateProperty(path5, prop, value, violations) {
  if (prop.type === "array") {
    if (!Array.isArray(value)) {
      violations.push(`Property "${path5}": expected array, got ${describeType(value)}`);
      return;
    }
    if (prop.items) {
      for (let i = 0; i < value.length; i++) {
        const item = value[i];
        const itemPath = `${path5}[${i}]`;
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
    violations.push(`Property "${path5}": expected ${prop.type}, got ${describeType(value)}`);
    return;
  }
  if (prop.enum && typeof value === "string" && !prop.enum.includes(value)) {
    violations.push(
      `Property "${path5}": value "${value}" not in enum [${prop.enum.join(", ")}]`
    );
  }
  if (typeof value === "number") {
    if (prop.minimum !== void 0 && value < prop.minimum) {
      violations.push(`Property "${path5}": value ${value} is less than minimum ${prop.minimum}`);
    }
    if (prop.maximum !== void 0 && value > prop.maximum) {
      violations.push(`Property "${path5}": value ${value} exceeds maximum ${prop.maximum}`);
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

// src/host/hooks.ts
import { randomUUID } from "node:crypto";
import fs2 from "node:fs";
import path3 from "node:path";
var FILE_HANDLE_RE = /\[File "([^"]+)" \((\d+) bytes, sha256:([0-9a-fA-F]{64})\): verbatim read-only copy saved at "([^"]+)"\.\]/g;
var SHA256_HEX_RE = /^[0-9a-fA-F]{64}$/;
var ATTACHMENT_FILES_RE = /(?:^|[/\\])attachments[/\\]v1[/\\]files[/\\]([0-9a-f]{2})[/\\]([0-9a-f]{64})(?:[/\\]|$)/i;
var ATTACHMENT_OBJECTS_RE = /(?:^|[/\\])attachments[/\\]v1[/\\]objects[/\\]([0-9a-f]{2})[/\\]([0-9a-f]{64})(?:[/\\]|$)/i;
function asContentParts(content) {
  if (Array.isArray(content)) return content;
  if (typeof content === "string" && content.trim()) return [{ type: "text", text: content }];
  return [];
}
function extractUserMessageParts(node, session) {
  if (typeof node === "number" && session && typeof session.eventAt === "function") {
    const ev = session.eventAt(node);
    if (!ev || ev.type !== "user/message") return [];
    const data = ev.data;
    if (!data || typeof data !== "object") return [];
    const msg = data;
    return asContentParts(msg.content ?? msg.message?.content);
  }
  if (!node || typeof node !== "object") return [];
  const obj = node;
  if (obj.type === "user/message" && obj.data) {
    return asContentParts(obj.data.content);
  }
  const role = obj.role ?? obj.message?.role ?? obj.data?.role;
  if (role && role !== "user") return [];
  return asContentParts(obj.content ?? obj.message?.content ?? obj.data?.content);
}
function validateProseMarkerHostPath(hostPath, sha) {
  const raw = hostPath.trim();
  if (!raw) return void 0;
  if (raw.includes("$") || raw.includes("~") || raw.includes("\0") || raw.includes("..")) {
    return void 0;
  }
  if (!path3.isAbsolute(raw)) return void 0;
  if (!SHA256_HEX_RE.test(sha)) return void 0;
  const shaLower = sha.toLowerCase();
  if (!fs2.existsSync(raw)) return void 0;
  let real;
  try {
    real = fs2.realpathSync(raw);
  } catch {
    return void 0;
  }
  const slashReal = real.replace(/\\/g, "/");
  const filesMatch = ATTACHMENT_FILES_RE.exec(slashReal);
  if (filesMatch) {
    const prefix = filesMatch[1].toLowerCase();
    const hex = filesMatch[2].toLowerCase();
    if (hex === shaLower && prefix === shaLower.slice(0, 2)) return real;
    return void 0;
  }
  const objectsMatch = ATTACHMENT_OBJECTS_RE.exec(slashReal);
  if (objectsMatch) {
    const prefix = objectsMatch[1].toLowerCase();
    const hex = objectsMatch[2].toLowerCase();
    if (hex === shaLower && prefix === shaLower.slice(0, 2)) return real;
    return void 0;
  }
  return void 0;
}
function discoverAttachmentsFromText(text) {
  const out = [];
  if (!text) return out;
  FILE_HANDLE_RE.lastIndex = 0;
  let match;
  while ((match = FILE_HANDLE_RE.exec(text)) !== null) {
    const filename = match[1].trim();
    const bytes = Number(match[2]);
    const shaRaw = match[3];
    const hostPathRaw = match[4].trim();
    if (!filename || !hostPathRaw || !SHA256_HEX_RE.test(shaRaw)) continue;
    const sha = shaRaw.toLowerCase();
    const hostPath = validateProseMarkerHostPath(hostPathRaw, sha);
    if (!hostPath) continue;
    out.push({
      attachmentId: sha,
      kind: "file",
      filename,
      hostPath,
      ...Number.isFinite(bytes) ? { bytes } : {}
    });
  }
  return out;
}
function resolveDshHomeAttachmentFallback(kind, attachmentId, filename) {
  const dshHome = process.env.DSH_HOME?.trim();
  if (!dshHome) return void 0;
  const m = /^sha256:([a-f0-9]{64})$/i.exec(attachmentId);
  if (!m) return void 0;
  const hex = m[1].toLowerCase();
  const prefix = hex.slice(0, 2);
  if (kind === "image") {
    const objPath = `${dshHome}/attachments/v1/objects/${prefix}/${hex}`;
    return objPath;
  }
  const cleanLeaf = filename.replace(/^.*[/\\]/, "").trim() || "file";
  return `${dshHome}/attachments/v1/files/${prefix}/${hex}/${cleanLeaf}`;
}
function discoverAttachmentsFromParts(parts, attachments) {
  const out = [];
  for (const part of parts) {
    if (!part || typeof part !== "object") continue;
    const p = part;
    const type = typeof p.type === "string" ? p.type : "";
    if (type === "text" && typeof p.text === "string") {
      out.push(...discoverAttachmentsFromText(p.text));
      continue;
    }
    if (type !== "file" && type !== "image") continue;
    const attObj = p.attachment && typeof p.attachment === "object" && !Array.isArray(p.attachment) ? p.attachment : void 0;
    const attachmentId = typeof p.attachment === "string" && p.attachment.trim() || typeof attObj?.attachmentId === "string" && attObj.attachmentId.trim() || typeof attObj?.id === "string" && attObj.id.trim() || typeof p.attachmentId === "string" && p.attachmentId.trim() || typeof p.id === "string" && p.id.trim() || "";
    if (!attachmentId) continue;
    const filename = typeof attObj?.name === "string" && attObj.name.trim() || typeof attObj?.filename === "string" && attObj.filename.trim() || typeof p.filename === "string" && p.filename.trim() || typeof p.name === "string" && p.name.trim() || typeof p.fileName === "string" && p.fileName.trim() || "attachment";
    const mediaType = typeof attObj?.mediaType === "string" && attObj.mediaType.trim() || typeof attObj?.mimeType === "string" && attObj.mimeType.trim() || typeof p.mediaType === "string" && p.mediaType.trim() || typeof p.mimeType === "string" && p.mimeType.trim() || void 0;
    const bytes = typeof attObj?.bytes === "number" && Number.isFinite(attObj.bytes) ? attObj.bytes : typeof p.bytes === "number" && Number.isFinite(p.bytes) ? p.bytes : typeof p.size === "number" && Number.isFinite(p.size) ? p.size : void 0;
    let hostPath;
    const refArg = attObj ?? attachmentId;
    try {
      if (type === "file") {
        const resolved = attachments?.fileHostPath?.(refArg) ?? (attObj ? attachments?.fileHostPath?.(attachmentId) : void 0);
        hostPath = typeof resolved === "string" && resolved.trim() ? resolved.trim() : void 0;
      } else {
        const resolved = attachments?.imageHostPath?.(refArg) ?? (attObj ? attachments?.imageHostPath?.(attachmentId) : void 0);
        hostPath = typeof resolved === "string" && resolved.trim() ? resolved.trim() : void 0;
      }
    } catch {
      hostPath = void 0;
    }
    if (!hostPath && typeof p.hostPath === "string" && p.hostPath.trim()) {
      hostPath = p.hostPath.trim();
    }
    if (!hostPath && typeof p.path === "string" && p.path.trim()) {
      hostPath = p.path.trim();
    }
    if (!hostPath) {
      hostPath = resolveDshHomeAttachmentFallback(
        type === "image" ? "image" : "file",
        attachmentId,
        filename
      );
    }
    if (!hostPath) continue;
    out.push({
      attachmentId,
      kind: type === "image" ? "image" : "file",
      filename,
      hostPath,
      ...mediaType ? { mediaType } : {},
      ...bytes !== void 0 ? { bytes } : {}
    });
  }
  return out;
}
function discoverChatAttachments(input) {
  const attachments = (() => {
    try {
      return typeof input.ctx.get === "function" ? input.ctx.get("attachments") : void 0;
    } catch {
      return void 0;
    }
  })();
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const pushAll = (items) => {
    for (const item of items) {
      if (seen.has(item.attachmentId)) continue;
      seen.add(item.attachmentId);
      found.push(item);
    }
  };
  if (Array.isArray(input.messages)) {
    for (const msg of input.messages) {
      pushAll(discoverAttachmentsFromParts(extractUserMessageParts(msg), attachments));
    }
  }
  const nodes = input.session?.surface?.nodes;
  if (nodes) {
    for (const node of nodes) {
      pushAll(discoverAttachmentsFromParts(extractUserMessageParts(node, input.session), attachments));
    }
  }
  return found;
}
function formatAttachmentCompassNotice(receipt, kind) {
  const filename = receipt.filename || "attachment";
  if (receipt.ok) {
    if (receipt.sourceKind === "media" || kind === "image") {
      return `Human attached image "${filename}" \u2192 archived in Fundus as ${receipt.sourceId} (pinned \u2014 mount onto Galley via fundus_stage_media / studio_call_tool).`;
    }
    return `Human attached "${filename}" \u2192 admitted to Fundus as ${receipt.sourceId} (${receipt.passageCount ?? 0} passages, pinned to Brief \u2014 use fundus_read / fundus_search, NEVER raw UTF-8 read on binary .docx/.pdf).`;
  }
  const code = receipt.code || "INGEST_FAILED";
  const message = receipt.message || "intake rejected";
  return `Human attached "${filename}" \u2192 Fundus intake rejected (${code}: ${message}) \u2014 inform the user clearly.`;
}
function appendCompassLines(base, lines) {
  let acc = base;
  for (const line of lines) {
    const next = `${acc}
${line}`;
    if (next.length <= MAX_COMPASS_CHARS) {
      acc = next;
      continue;
    }
    const remaining = MAX_COMPASS_CHARS - acc.length - 1;
    if (remaining >= 24) {
      acc = `${acc}
${line.slice(0, remaining - 1)}\u2026`;
    }
    break;
  }
  return acc;
}
function deepFreeze(obj) {
  if (obj && typeof obj === "object") {
    Object.freeze(obj);
    for (const value of Object.values(obj)) {
      if (value && typeof value === "object" && !Object.isFrozen(value)) {
        deepFreeze(value);
      }
    }
  }
  return obj;
}
function buildRegisseurUserMessage(text, meta) {
  return deepFreeze({
    id: randomUUID(),
    role: "user",
    timestamp: Date.now(),
    content: [{ type: "text", text }],
    source: {
      kind: "dsh-regisseur",
      version: 1,
      ...meta
    }
  });
}
function extractAgentSessionContext(agent) {
  const session = agent?.session;
  const rawSid = agent?.sessionId ?? session?.id ?? session?.header?.id;
  const sessionId = typeof rawSid === "string" && rawSid.trim() ? rawSid.trim() : void 0;
  const rawCwd = session?.header?.cwd;
  const cwd = typeof rawCwd === "string" && rawCwd.trim() ? rawCwd.trim() : void 0;
  return { sessionId, cwd, session };
}
function extractSourceFromNode(session, node) {
  if (typeof node === "number" && typeof session.eventAt === "function") {
    const ev = session.eventAt(node);
    if (ev?.type !== "user/message") return void 0;
    return ev.data?.source;
  }
  if (node && typeof node === "object") {
    const obj = node;
    return obj.source ?? obj.data?.source ?? obj.message?.source;
  }
  return void 0;
}
function scanResumedRegisseurState(session) {
  const nodes = session?.surface?.nodes;
  if (!session || !nodes) return null;
  const list = [...nodes];
  for (let i = list.length - 1; i >= 0; i--) {
    const src = extractSourceFromNode(session, list[i]);
    if (src?.kind !== "dsh-regisseur") continue;
    if (src.form && src.form !== "compass") continue;
    const mode = src.mode === "plan" || src.mode === "build" || src.mode === "review" ? src.mode : "build";
    const briefRev = typeof src.briefRev === "number" && Number.isInteger(src.briefRev) && src.briefRev >= 0 ? src.briefRev : 0;
    return {
      ritualDone: true,
      lastMode: mode,
      lastBriefRev: briefRev
    };
  }
  return null;
}
function registerGlobalEvent(ctx, event, listener) {
  if (typeof ctx.on !== "function") return () => {
  };
  try {
    return ctx.on(event, listener, { global: true });
  } catch {
    return ctx.on(event, listener);
  }
}
function asObj(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : void 0;
}
function cleanStr(v, maxLen = 48) {
  if (typeof v !== "string") return void 0;
  const s = v.trim();
  if (!s) return void 0;
  return s.length <= maxLen ? s : `${s.slice(0, maxLen - 1)}\u2026`;
}
function resolveOrganActivity(rawToolName, rawArgs, rawResult) {
  let tool = rawToolName.trim();
  let args = asObj(rawArgs);
  const res = asObj(rawResult);
  if (tool === "studio_call_tool") {
    const innerName = typeof args?.name === "string" ? args.name.trim() : "";
    if (!innerName) return null;
    let innerArgs = asObj(args?.args);
    if (!innerArgs && typeof args?.argsJson === "string") {
      try {
        innerArgs = asObj(JSON.parse(args.argsJson));
      } catch {
        innerArgs = void 0;
      }
    }
    tool = innerName;
    args = innerArgs;
  }
  if (tool.startsWith("mission_") || tool === "discovery_search") {
    const targetId = cleanStr(res?.mission_id, 40) ?? cleanStr(res?.missionId, 40) ?? cleanStr(args?.mission_id, 40) ?? cleanStr(args?.missionId, 40);
    const label = cleanStr(args?.note) ?? cleanStr(args?.query) ?? "Web Mission";
    return { organ: "web-missions", tool, label, ...targetId ? { targetId } : {} };
  }
  if (tool.startsWith("fundus_")) {
    const targetId = cleanStr(res?.sourceId, 40) ?? cleanStr(res?.id, 40) ?? cleanStr(args?.sourceId, 40) ?? cleanStr(args?.id, 40);
    const label = cleanStr(args?.title) ?? cleanStr(args?.query) ?? "Fundus Archive";
    return { organ: "fundus", tool, label, ...targetId ? { targetId } : {} };
  }
  if (tool.startsWith("plates_")) {
    const targetId = cleanStr(res?.plateId, 40) ?? cleanStr(args?.plateId, 40);
    const label = cleanStr(res?.title) ?? cleanStr(args?.title) ?? tool;
    return { organ: "plates", tool, label, ...targetId ? { targetId } : {} };
  }
  if (tool.startsWith("galley_")) {
    const targetId = cleanStr(res?.packetId, 40) ?? cleanStr(args?.packetId, 40) ?? cleanStr(args?.id, 40);
    const label = cleanStr(res?.title) ?? cleanStr(args?.title) ?? cleanStr(res?.sheetId) ?? cleanStr(args?.sheetId) ?? tool;
    return { organ: "galley", tool, label, ...targetId ? { targetId } : {} };
  }
  return null;
}
var LiveActivityTracker = class {
  bySession = /* @__PURE__ */ new Map();
  maxSessions;
  constructor(maxSessions = 60) {
    this.maxSessions = maxSessions;
  }
  recordStart(sessionId, toolName, rawArgs) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const mapped = resolveOrganActivity(toolName, rawArgs);
    if (!mapped) return null;
    const prev = this.bySession.get(sid);
    const stepCount = prev?.inFlightTool === mapped.tool ? prev.activity.stepCount : (prev?.activity.stepCount ?? 0) + 1;
    const targetId = mapped.targetId ?? (prev?.activity.organ === mapped.organ ? prev.activity.targetId : void 0);
    const activity = {
      organ: mapped.organ,
      tool: mapped.tool,
      label: mapped.label,
      ...targetId ? { targetId } : {},
      stepCount,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.setEntry(sid, { activity, inFlightTool: mapped.tool });
    return activity;
  }
  recordResult(sessionId, toolName, rawArgs, rawResult) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const mapped = resolveOrganActivity(toolName, rawArgs, rawResult);
    if (!mapped) return null;
    const prev = this.bySession.get(sid);
    const stepCount = prev?.inFlightTool === mapped.tool ? prev.activity.stepCount : (prev?.activity.stepCount ?? 0) + 1;
    const targetId = mapped.targetId ?? (prev?.activity.organ === mapped.organ ? prev.activity.targetId : void 0);
    const activity = {
      organ: mapped.organ,
      tool: mapped.tool,
      label: mapped.label,
      ...targetId ? { targetId } : {},
      stepCount,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.setEntry(sid, { activity, inFlightTool: null });
    return activity;
  }
  /**
   * Direct activity stamp (e.g. first-class chat attachment admission — not a tool call).
   */
  record(sessionId, entry) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const prev = this.bySession.get(sid);
    const activity = {
      organ: entry.organ,
      tool: entry.tool,
      label: entry.label,
      ...entry.targetId ? { targetId: entry.targetId } : {},
      stepCount: (prev?.activity.stepCount ?? 0) + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.setEntry(sid, { activity, inFlightTool: null });
    return activity;
  }
  clear(sessionId) {
    this.bySession.delete(sessionId.trim());
  }
  get(sessionId) {
    return this.bySession.get(sessionId.trim())?.activity ?? null;
  }
  setEntry(sid, entry) {
    this.bySession.delete(sid);
    if (this.bySession.size >= this.maxSessions) {
      const oldest = this.bySession.keys().next().value;
      if (oldest !== void 0) this.bySession.delete(oldest);
    }
    this.bySession.set(sid, entry);
  }
};
function installToolsGuard(innerCtx, tools, deps) {
  if (typeof tools.guard !== "function") return;
  const dispose = tools.guard((exec) => {
    const { sessionId, cwd } = extractAgentSessionContext(exec.agent);
    const fsDenial = checkFilesystemGuard(exec.name, exec.arguments, cwd);
    if (fsDenial) {
      deps.onGuardDenial({
        cwd,
        sessionId,
        code: REGISSEUR_PROTECTED_DSH_PATH,
        tool: exec.name
      });
      return buildStructuredGuardDenial(REGISSEUR_PROTECTED_DSH_PATH, fsDenial);
    }
    if (sessionId) {
      const record = deps.getStore(cwd).getSession(sessionId);
      const modeDenial = checkModeGuard(record.mode, exec.name, {
        lockedBy: record.lockedBy,
        briefRev: record.briefRev
      });
      if (modeDenial) {
        const code = record.mode === "plan" ? REGISSEUR_PLAN_MODE_DENIED : REGISSEUR_REVIEW_MODE_DENIED;
        deps.onGuardDenial({
          cwd,
          sessionId,
          code,
          tool: exec.name,
          mode: record.mode
        });
        return buildStructuredGuardDenial(code, modeDenial);
      }
    }
    return void 0;
  });
  innerCtx.effect(() => dispose, "regisseur: tools.guard");
}
function collectPacketRepairIssues(packet, cwd, cached, deps) {
  const issues = [];
  const seenKeys = /* @__PURE__ */ new Set();
  const pushIssue = (issue) => {
    const key = `${issue.code}:${issue.sheetId ?? ""}:${issue.blockId ?? ""}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    issues.push(issue);
  };
  const matchingReceipt = cached && cached.rev === packet.rev ? cached : void 0;
  if (matchingReceipt?.proofs) {
    for (const sid of packet.sheetOrder) {
      const pr = matchingReceipt.proofs[sid];
      const overflow = pr?.overflowLinesOnLastPage ?? 0;
      if (overflow > 0) {
        const target = packet.sheets[sid]?.geometry?.targetPages;
        pushIssue({
          kind: "overflow",
          code: "GALLEY_PAGE_OVERFLOW",
          sheetId: sid,
          message: `Sheet "${packet.sheets[sid]?.title ?? sid}" overflows${target !== void 0 ? ` targetPages=${target}` : ""} by ${overflow} line${overflow === 1 ? "" : "s"}.`
        });
      }
    }
  }
  for (const sid of packet.sheetOrder) {
    const sheet = packet.sheets[sid];
    if (!sheet) continue;
    for (const block of sheet.blocks) {
      if (block.stale) {
        pushIssue({
          kind: "stale",
          code: "GALLEY_STALE_BLOCK",
          sheetId: sid,
          blockId: block.id,
          message: `Block ${block.id} is stale relative to upstream dependency "${block.stale.origin}".`
        });
      }
    }
  }
  const galley = deps.getGalley();
  const resolvedCwd = cwd ?? process.cwd();
  if (galley && typeof galley.runPreflight === "function") {
    try {
      const liveWarnings = galley.runPreflight(packet, matchingReceipt?.proofs, resolvedCwd);
      for (const w of liveWarnings ?? []) {
        if (w.severity === "error") {
          pushIssue({
            kind: "preflight-error",
            code: w.code,
            sheetId: w.sheetId,
            blockId: w.blockId,
            message: w.message
          });
        }
      }
    } catch (err) {
      deps.onObserverError?.("galley.runPreflight", err);
    }
  } else {
    const plates = deps.getPlates();
    if (plates && typeof plates.checkPlatesLayout === "function") {
      try {
        for (const w of plates.checkPlatesLayout(packet, resolvedCwd) ?? []) {
          if (w.severity === "error") {
            pushIssue({
              kind: "preflight-error",
              code: w.code,
              sheetId: w.sheetId,
              blockId: w.blockId,
              message: w.message
            });
          }
        }
      } catch (err) {
        deps.onObserverError?.("plates.checkPlatesLayout", err);
      }
    }
    const fundus = deps.getFundus();
    if (fundus && typeof fundus.verifyQuote === "function") {
      const blockSheet = /* @__PURE__ */ new Map();
      for (const sid of packet.sheetOrder) {
        const sheet = packet.sheets[sid];
        if (!sheet) continue;
        for (const block of sheet.blocks) {
          blockSheet.set(block.id, sid);
          if (!block.provenance) continue;
          try {
            const text = flattenGalleyInlines(block.body);
            const res = fundus.verifyQuote({ text, provenance: block.provenance });
            if (!res.ok) {
              pushIssue({
                kind: "preflight-error",
                code: res.code,
                sheetId: sid,
                blockId: block.id,
                message: `Block ${block.id} provenance ${block.provenance.sourceId}: ${res.message ?? res.code}`
              });
            }
          } catch (err) {
            deps.onObserverError?.("fundus.verifyQuote", err);
          }
        }
      }
      try {
        const annotations = galley?.getStore?.(resolvedCwd)?.listAnnotations?.(packet.id);
        for (const ann of annotations ?? []) {
          if (ann.resolved || !ann.provenance) continue;
          const text = flattenGalleyInlines(ann.body);
          const res = fundus.verifyQuote({ text, provenance: ann.provenance });
          if (!res.ok) {
            pushIssue({
              kind: "preflight-error",
              code: res.code,
              sheetId: blockSheet.get(ann.blockId),
              blockId: ann.blockId,
              message: `Annotation ${ann.id} (block ${ann.blockId}) provenance ${ann.provenance.sourceId}: ${res.message ?? res.code}`
            });
          }
        }
      } catch (err) {
        deps.onObserverError?.("fundus.verifyAnnotationQuote", err);
      }
    }
  }
  if (matchingReceipt?.preflightWarnings) {
    for (const w of matchingReceipt.preflightWarnings) {
      if (w.severity === "error") {
        pushIssue({
          kind: "preflight-error",
          code: w.code,
          sheetId: w.sheetId,
          blockId: w.blockId,
          message: w.message
        });
      }
    }
  }
  return issues;
}
function installAgentLifecycleHooks(ctx, deps) {
  if (typeof ctx.on !== "function") return () => {
  };
  const compassBySessionObj = /* @__PURE__ */ new WeakMap();
  const compassBySessionId = /* @__PURE__ */ new Map();
  const admittedAttachmentIdsBySession = /* @__PURE__ */ new Map();
  const latestReceiptByPacket = /* @__PURE__ */ new Map();
  const dirtyPacketBySession = /* @__PURE__ */ new Map();
  const pendingRepairPacketByTurn = /* @__PURE__ */ new Map();
  const repairsByTurn = /* @__PURE__ */ new Map();
  const emitAttachmentAdmitted = (event) => {
    try {
      const emit = ctx.emit;
      if (typeof emit === "function") emit.call(ctx, "ivory:attachment-admitted", event);
    } catch (err) {
      deps.onObserverError?.("emit:ivory:attachment-admitted", err);
    }
  };
  const admitSessionAttachments = (sessionId, cwd, session, messages) => {
    const fundus = deps.getFundus();
    if (!fundus || typeof fundus.admitAttachment !== "function") return [];
    let seen = admittedAttachmentIdsBySession.get(sessionId);
    if (!seen) {
      seen = /* @__PURE__ */ new Set();
      admittedAttachmentIdsBySession.set(sessionId, seen);
      if (admittedAttachmentIdsBySession.size > deps.config.maxSessions * 2) {
        const oldest = admittedAttachmentIdsBySession.keys().next().value;
        if (oldest !== void 0) admittedAttachmentIdsBySession.delete(oldest);
      }
    }
    const discovered = discoverChatAttachments({ ctx, session, messages });
    const notices = [];
    const store = deps.getStore(cwd);
    for (const att of discovered) {
      if (seen.has(att.attachmentId)) continue;
      seen.add(att.attachmentId);
      let receipt;
      try {
        receipt = fundus.admitAttachment({
          cwd,
          sessionId,
          attachmentId: att.attachmentId,
          kind: att.kind,
          filename: att.filename,
          hostPath: att.hostPath,
          ...att.mediaType ? { mediaType: att.mediaType } : {},
          ...att.bytes !== void 0 ? { bytes: att.bytes } : {}
        });
      } catch (err) {
        receipt = {
          ok: false,
          code: "ADMIT_FAILED",
          message: err instanceof Error ? err.message : String(err),
          attachmentId: att.attachmentId,
          filename: att.filename
        };
      }
      deps.activityTracker.record(sessionId, {
        organ: "fundus",
        tool: "admit_attachment",
        label: att.filename,
        ...receipt.sourceId ? { targetId: receipt.sourceId } : {}
      });
      if (receipt.ok && receipt.sourceId) {
        store.updateBrief(sessionId, { addPinnedRefs: [receipt.sourceId] });
      }
      const eventPayload = {
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        cwd: cwd || "",
        sessionId,
        actor: "human",
        attachmentId: att.attachmentId,
        filename: att.filename,
        kind: att.kind,
        ok: receipt.ok,
        ...receipt.sourceId ? { sourceId: receipt.sourceId } : {},
        ...receipt.sourceKind ? { sourceKind: receipt.sourceKind } : {},
        ...receipt.sha256 ? { sha256: receipt.sha256 } : {},
        ...typeof receipt.passageCount === "number" ? { passageCount: receipt.passageCount } : {},
        ...receipt.deduplicated !== void 0 ? { deduplicated: receipt.deduplicated } : {},
        ...!receipt.ok && receipt.code ? { errorCode: receipt.code } : {},
        ...!receipt.ok && receipt.message ? { errorMessage: receipt.message } : {}
      };
      emitAttachmentAdmitted(eventPayload);
      notices.push(formatAttachmentCompassNotice(receipt, att.kind));
    }
    return notices;
  };
  const disposePreStep = registerGlobalEvent(
    ctx,
    "agent/pre-step",
    async (payload, next) => {
      const decision = await next();
      if (decision.kind !== "enter") return decision;
      const { sessionId, cwd, session } = extractAgentSessionContext(payload?.agent);
      if (!sessionId) return decision;
      let tracker = (session && typeof session === "object" ? compassBySessionObj.get(session) : void 0) ?? compassBySessionId.get(sessionId);
      if (!tracker) {
        const resumed = scanResumedRegisseurState(session);
        if (resumed) {
          tracker = resumed;
        } else {
          tracker = {
            ritualDone: !deps.config.deskRitual,
            lastMode: deps.config.defaultMode,
            lastBriefRev: 0
          };
        }
        if (session && typeof session === "object") {
          compassBySessionObj.set(session, tracker);
        }
        compassBySessionId.set(sessionId, tracker);
        if (compassBySessionId.size > deps.config.maxSessions * 2) {
          const oldest = compassBySessionId.keys().next().value;
          if (oldest !== void 0) compassBySessionId.delete(oldest);
        }
      }
      let compactionCount = 0;
      const scanForCompaction = (items) => {
        if (!items) return;
        for (const item of items) {
          const s = JSON.stringify(item ?? "");
          if (s.includes("<compacted-summary>") || s.includes("automatically generated checkpoint condensing")) {
            compactionCount += 1;
          }
        }
      };
      scanForCompaction(payload?.messages);
      if (compactionCount === 0 && session?.surface?.nodes) {
        for (const node of session.surface.nodes) {
          const ev = typeof node === "number" && typeof session.eventAt === "function" ? session.eventAt(node) : node;
          const s = JSON.stringify(ev ?? "");
          if (s.includes("<compacted-summary>") || s.includes("automatically generated checkpoint condensing")) {
            compactionCount += 1;
          }
        }
      }
      if (tracker.lastCompactionCount === void 0) {
        tracker.lastCompactionCount = compactionCount;
      } else if (compactionCount > tracker.lastCompactionCount) {
        tracker.lastCompactionCount = compactionCount;
        tracker.ritualDone = false;
      }
      const attachmentNotices = admitSessionAttachments(
        sessionId,
        cwd,
        session,
        payload?.messages
      );
      const record = deps.getStore(cwd).getSession(sessionId);
      const isInitialRitual = !tracker.ritualDone;
      const stateChanged = record.mode !== tracker.lastMode || record.briefRev !== tracker.lastBriefRev;
      if (!isInitialRitual && !stateChanged && attachmentNotices.length === 0) {
        return decision;
      }
      let fundusSources = 0;
      try {
        fundusSources = deps.getFundus()?.getStats?.()?.sources ?? 0;
      } catch (err) {
        deps.onObserverError?.("fundus.getStats", err);
        fundusSources = 0;
      }
      let platesCount = 0;
      try {
        platesCount = cwd ? deps.getPlates()?.getStore?.(cwd)?.list?.()?.length ?? 0 : 0;
      } catch (err) {
        deps.onObserverError?.("plates.list", err);
        platesCount = 0;
      }
      let text = formatStudioCompass({
        record,
        cwd,
        fundusSources,
        platesCount,
        tailToolCount: deps.catalog.countTools(),
        isInitialRitual
      });
      if (!text.includes("LANGUAGE LOCK:")) {
        const appended = `${text}
${STEP_LANGUAGE_LOCK_LINE}`;
        text = appended.length <= MAX_COMPASS_CHARS ? appended : appended.slice(0, MAX_COMPASS_CHARS);
      }
      if (attachmentNotices.length > 0) {
        const lines = text.split("\n");
        const header = lines[0] ?? text;
        const rest = lines.slice(1);
        text = appendCompassLines(header, [...attachmentNotices, ...rest]);
      }
      const msg = buildRegisseurUserMessage(text, {
        form: "compass",
        mode: record.mode,
        briefRev: record.briefRev,
        turn: payload?.turn
      });
      tracker.ritualDone = true;
      tracker.lastMode = record.mode;
      tracker.lastBriefRev = record.briefRev;
      return {
        ...decision,
        messages: [...decision.messages ?? [], msg]
      };
    }
  );
  const disposeToolsExecute = registerGlobalEvent(
    ctx,
    "tools/execute",
    (exec, next) => {
      try {
        if (exec) {
          const { sessionId } = extractAgentSessionContext(exec.agent);
          if (sessionId) {
            deps.activityTracker.recordStart(sessionId, exec.name, exec.arguments);
          }
        }
      } catch {
      }
      return typeof next === "function" ? next() : void 0;
    }
  );
  const disposeToolsResult = registerGlobalEvent(
    ctx,
    "tools/result",
    (exec, result) => {
      if (!exec) return;
      const { sessionId, cwd } = extractAgentSessionContext(exec.agent);
      if (sessionId && !result?.isError) {
        deps.activityTracker.recordResult(sessionId, exec.name, exec.arguments, result?.value);
      }
      if (result?.isError) return;
      const name2 = exec.name;
      if (name2 !== "galley_open" && name2 !== "galley_edit_block" && name2 !== "galley_status" && name2 !== "galley_export") {
        return;
      }
      const val = result?.value;
      if (!val || typeof val !== "object" || Array.isArray(val)) return;
      const obj = val;
      if (obj.ok !== true) return;
      const packetId = typeof obj.packetId === "string" && obj.packetId ? obj.packetId : sessionId ? deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? void 0 : void 0;
      if (!packetId) return;
      const prev = latestReceiptByPacket.get(packetId);
      const rev = typeof obj.rev === "number" && Number.isInteger(obj.rev) ? obj.rev : prev?.rev ?? 0;
      const mergedProofs = {
        ...prev ? prev.proofs : {}
      };
      if (obj.proofs && typeof obj.proofs === "object" && !Array.isArray(obj.proofs)) {
        for (const [sid, pr] of Object.entries(obj.proofs)) {
          mergedProofs[sid] = pr && typeof pr === "object" ? pr : null;
        }
      }
      if (typeof obj.sheetId === "string" && obj.sheetId && "proof" in obj) {
        const singleProof = obj.proof;
        mergedProofs[obj.sheetId] = singleProof && typeof singleProof === "object" ? singleProof : null;
      }
      const incomingWarnings = Array.isArray(obj.preflightWarnings) ? obj.preflightWarnings : Array.isArray(obj.preflight) ? obj.preflight : prev && prev.rev === rev ? prev.preflightWarnings : [];
      latestReceiptByPacket.set(packetId, {
        rev,
        proofs: mergedProofs,
        preflightWarnings: incomingWarnings
      });
      if (sessionId && (name2 === "galley_open" || name2 === "galley_edit_block" && obj.applied !== false)) {
        dirtyPacketBySession.set(sessionId, packetId);
      }
    }
  );
  const disposeTurnStopping = registerGlobalEvent(
    ctx,
    "agent/turn-stopping",
    async (payload) => {
      const agent = payload?.agent;
      const { sessionId, cwd } = extractAgentSessionContext(agent);
      if (!sessionId) return;
      if (typeof agent?.steer !== "function") {
        deps.activityTracker.clear(sessionId);
        return;
      }
      const turnKey = `${sessionId}:${payload.turn}`;
      const record = deps.getStore(cwd).getSession(sessionId);
      if (record.mode !== "build") {
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.delete(turnKey);
        deps.activityTracker.clear(sessionId);
        return;
      }
      const dirtyPacketId = dirtyPacketBySession.get(sessionId) ?? pendingRepairPacketByTurn.get(turnKey) ?? null;
      if (!dirtyPacketId) {
        deps.activityTracker.clear(sessionId);
        return;
      }
      const galley = deps.getGalley();
      if (!galley) {
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.delete(turnKey);
        deps.activityTracker.clear(sessionId);
        return;
      }
      const pinnedPacketId = typeof galley.getSessionPacketId === "function" ? galley.getSessionPacketId(cwd, sessionId) : dirtyPacketId;
      if (!pinnedPacketId) {
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.delete(turnKey);
        deps.activityTracker.clear(sessionId);
        return;
      }
      const store = galley.getStore(cwd);
      const packet = store?.load?.(pinnedPacketId) ?? null;
      if (!packet) {
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.delete(turnKey);
        deps.activityTracker.clear(sessionId);
        return;
      }
      const cached = latestReceiptByPacket.get(pinnedPacketId);
      const issues = collectPacketRepairIssues(packet, cwd, cached, deps);
      if (issues.length === 0) {
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.delete(turnKey);
        deps.activityTracker.clear(sessionId);
        return;
      }
      const used = repairsByTurn.get(turnKey) ?? 0;
      if (used < deps.config.maxRepairsPerTurn) {
        repairsByTurn.set(turnKey, used + 1);
        if (repairsByTurn.size > deps.config.maxSessions * 4) {
          const oldest = repairsByTurn.keys().next().value;
          if (oldest !== void 0) repairsByTurn.delete(oldest);
        }
        dirtyPacketBySession.delete(sessionId);
        pendingRepairPacketByTurn.set(turnKey, pinnedPacketId);
        const prompt = formatRepairSteerPrompt({
          packetId: pinnedPacketId,
          rev: packet.rev,
          issues
        });
        deps.onRepairSteer();
        agent.steer(
          buildRegisseurUserMessage(prompt, {
            form: "repair-steer",
            mode: record.mode,
            briefRev: record.briefRev,
            turn: payload.turn
          })
        );
        return;
      }
      dirtyPacketBySession.delete(sessionId);
      pendingRepairPacketByTurn.delete(turnKey);
      deps.activityTracker.clear(sessionId);
      try {
        store.setReviewMode?.(pinnedPacketId, "review", "agent");
      } catch (err) {
        deps.onObserverError?.("galley.setReviewMode", err);
      }
    }
  );
  return () => {
    disposeTurnStopping();
    disposeToolsResult();
    disposeToolsExecute();
    disposePreStep();
  };
}

// src/host/httpDispatch.ts
var MAX_JSON_BODY_BYTES = 64 * 1024;
var HttpBodyError = class extends Error {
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
async function readJsonBody2(req, opts) {
  try {
    return await readJsonBody(req, {
      maxBytes: MAX_JSON_BODY_BYTES,
      allowEmpty: opts?.allowEmpty
    });
  } catch (err) {
    if (err instanceof JsonBodyError) {
      throw new HttpBodyError(
        err.statusCode,
        err.code === "PAYLOAD_TOO_LARGE" ? "REGISSEUR_PAYLOAD_TOO_LARGE" : "REGISSEUR_INVALID_JSON",
        err.message
      );
    }
    throw err;
  }
}
var REGISSEUR_HTTP_ROUTES = Object.freeze([
  API_ROUTES.HEALTH,
  API_ROUTES.STATE,
  API_ROUTES.MODE,
  API_ROUTES.SWEEP,
  API_ROUTES.METRICS
]);
function isValidMode(v) {
  return v === "plan" || v === "build" || v === "review";
}
function isValidLock(v) {
  return v === "auto" || v === "human";
}
function createRegisseurHttpHandlers(deps) {
  const handleHealth = async (req, res) => {
    if (req.method !== "GET") {
      sendApiError(res, 405, "REGISSEUR_METHOD_NOT_ALLOWED", "Only GET is supported on /health");
      return;
    }
    const obs = deps.getObserverHealth?.() ?? { observerErrors: 0, lastObserverError: null };
    const payload = {
      ok: true,
      plugin: PLUGIN,
      version: VERSION,
      tailToolCount: deps.getTailToolCount(),
      providers: deps.getProviders(),
      ...obs
    };
    sendJson(res, 200, payload);
  };
  const handleState = async (req, res) => {
    if (req.method !== "GET") {
      sendApiError(res, 405, "REGISSEUR_METHOD_NOT_ALLOWED", "Only GET is supported on /state");
      return;
    }
    try {
      const parsedUrl = new URL(req.url ?? API_ROUTES.STATE, "http://127.0.0.1");
      const rawCwd = parsedUrl.searchParams.get("cwd");
      const cwd = rawCwd && rawCwd.trim() ? rawCwd.trim() : void 0;
      const rawSessionId = parsedUrl.searchParams.get("sessionId");
      const sessionId = rawSessionId ? rawSessionId.trim() : "";
      if (!sessionId) {
        sendApiError(
          res,
          400,
          "REGISSEUR_INVALID_SESSION_ID",
          'Query parameter "sessionId" is required'
        );
        return;
      }
      const session = deps.service.getSessionState(cwd, sessionId);
      const payload = {
        ok: true,
        cwd: cwd ?? null,
        session,
        tailToolCount: deps.getTailToolCount(),
        liveActivity: deps.service.getLiveActivity(sessionId)
      };
      sendJson(res, 200, payload);
    } catch (err) {
      sendApiError(
        res,
        500,
        "REGISSEUR_INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected /state failure"
      );
    }
  };
  const handleMode = async (req, res) => {
    if (req.method !== "POST") {
      sendApiError(res, 405, "REGISSEUR_METHOD_NOT_ALLOWED", "Only POST is supported on /mode");
      return;
    }
    try {
      const body = await readJsonBody2(req);
      const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
      if (!sessionId) {
        sendApiError(
          res,
          400,
          "REGISSEUR_INVALID_SESSION_ID",
          'Field "sessionId" (non-empty string) is required'
        );
        return;
      }
      if (!isValidMode(body.mode)) {
        sendApiError(
          res,
          400,
          "REGISSEUR_INVALID_MODE",
          'Field "mode" must be "plan", "build", or "review"'
        );
        return;
      }
      if (body.lockedBy !== void 0 && !isValidLock(body.lockedBy)) {
        sendApiError(
          res,
          400,
          "REGISSEUR_INVALID_MODE",
          'Field "lockedBy" must be "auto" or "human" when provided'
        );
        return;
      }
      if (body.cwd !== void 0 && typeof body.cwd !== "string") {
        sendApiError(res, 400, "REGISSEUR_INVALID_JSON", 'Field "cwd" must be a string when provided');
        return;
      }
      const cwd = typeof body.cwd === "string" && body.cwd.trim() ? body.cwd.trim() : void 0;
      const session = deps.service.setSessionMode(cwd, sessionId, body.mode, body.lockedBy);
      const payload = {
        ok: true,
        session
      };
      sendJson(res, 200, payload);
    } catch (err) {
      if (err instanceof HttpBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "REGISSEUR_INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected /mode failure"
      );
    }
  };
  const handleSweep = async (req, res) => {
    if (req.method !== "POST") {
      sendApiError(res, 405, "REGISSEUR_METHOD_NOT_ALLOWED", "Only POST is supported on /sweep");
      return;
    }
    try {
      const body = await readJsonBody2(req, { allowEmpty: true });
      if (body.cwd !== void 0 && typeof body.cwd !== "string") {
        sendApiError(res, 400, "REGISSEUR_INVALID_JSON", 'Field "cwd" must be a string when provided');
        return;
      }
      if (body.dryRun !== void 0 && typeof body.dryRun !== "boolean") {
        sendApiError(
          res,
          400,
          "REGISSEUR_INVALID_JSON",
          'Field "dryRun" must be a boolean when provided'
        );
        return;
      }
      const cwd = typeof body.cwd === "string" && body.cwd.trim() ? body.cwd.trim() : deps.defaultCwd ?? process.cwd();
      const dryRun = body.dryRun === true;
      const swept = await deps.service.sweep(cwd, { dryRun });
      const payload = {
        ok: true,
        results: swept.results
      };
      sendJson(res, 200, payload);
    } catch (err) {
      if (err instanceof HttpBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message);
        return;
      }
      sendApiError(
        res,
        500,
        "REGISSEUR_INTERNAL_ERROR",
        err instanceof Error ? err.message : "Unexpected /sweep failure"
      );
    }
  };
  const handleMetrics = async (req, res) => {
    if (req.method !== "GET") {
      sendApiError(res, 405, "REGISSEUR_METHOD_NOT_ALLOWED", "Only GET is supported on /metrics");
      return;
    }
    sendJson(res, 200, { ok: true, ...deps.service.getMetrics() });
  };
  const dispatch = async (req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    switch (pathname) {
      case API_ROUTES.HEALTH:
        await handleHealth(req, res);
        return;
      case API_ROUTES.STATE:
        await handleState(req, res);
        return;
      case API_ROUTES.MODE:
        await handleMode(req, res);
        return;
      case API_ROUTES.SWEEP:
        await handleSweep(req, res);
        return;
      case API_ROUTES.METRICS:
        await handleMetrics(req, res);
        return;
      default:
        sendApiError(res, 404, "NOT_FOUND", `Unknown route "${pathname}"`);
    }
  };
  return {
    handleHealth,
    handleState,
    handleMode,
    handleSweep,
    handleMetrics,
    dispatch
  };
}

// src/host/index.ts
var name = PLUGIN;
var inject = [];
function renderJson(_args, value) {
  return [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }];
}
var VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "all",
  "plates",
  "archive-intake",
  "archive-admin",
  "planning",
  "review"
]);
function isValidMode2(v) {
  return v === "plan" || v === "build" || v === "review";
}
function getLogger(ctx) {
  try {
    if (typeof ctx.logger === "function") return ctx.logger(PLUGIN);
    if (ctx.logger && typeof ctx.logger === "object") return ctx.logger;
  } catch {
  }
  return void 0;
}
function apply(ctx, rawConfig) {
  try {
    const config = resolveRegisseurConfig(rawConfig);
    const catalog = new Bm25ToolCatalog();
    const housekeepers = new HousekeeperRegistry();
    const activityTracker = new LiveActivityTracker(config.maxSessions * 2);
    const storesByCwd = /* @__PURE__ */ new Map();
    let galleyRef;
    let fundusRef;
    let platesRef;
    let findCalls = 0;
    let totalFindMs = 0;
    let callDispatches = 0;
    let schemaRejections = 0;
    let guardDenials = 0;
    let repairSteers = 0;
    const getStoreForCwd = (cwd) => {
      const resolved = path4.resolve(cwd && cwd.trim() ? cwd.trim() : process.cwd());
      let store = storesByCwd.get(resolved);
      if (!store) {
        store = new RegisseurStore(resolved, config);
        if (storesByCwd.size >= 64) {
          const oldest = storesByCwd.keys().next().value;
          if (oldest !== void 0) storesByCwd.delete(oldest);
        }
        storesByCwd.set(resolved, store);
      }
      return store;
    };
    const getGalley = () => galleyRef ?? (typeof ctx.inject !== "function" ? safeGet(ctx, "galley") : void 0);
    const getFundus = () => fundusRef ?? (typeof ctx.inject !== "function" ? safeGet(ctx, "fundus") : void 0);
    const getPlates = () => platesRef ?? (typeof ctx.inject !== "function" ? safeGet(ctx, "plates") : void 0);
    housekeepers.register(
      "regisseur",
      (cwd, opts) => getStoreForCwd(cwd).runHousekeeping({ dryRun: opts?.dryRun })
    );
    const service = Object.freeze({
      registerTailProvider(id, provider) {
        return catalog.registerProvider(id, provider);
      },
      registerHousekeeper(id, fn) {
        return housekeepers.register(id, fn);
      },
      getSessionState(cwd, sessionId) {
        return getStoreForCwd(cwd).getSession(sessionId);
      },
      getLiveActivity(sessionId) {
        return activityTracker.get(sessionId);
      },
      setSessionMode(cwd, sessionId, mode, lock) {
        return getStoreForCwd(cwd).setMode(sessionId, mode, "human", lock).session;
      },
      sweep(cwd, opts) {
        return housekeepers.sweep(cwd, opts);
      },
      getMetrics() {
        return {
          findCalls,
          callDispatches,
          schemaRejections,
          guardDenials,
          repairSteers,
          avgFindMs: findCalls > 0 ? Math.round(totalFindMs / findCalls * 1e3) / 1e3 : 0
        };
      }
    });
    if (typeof ctx.provide === "function") {
      const withdraw = ctx.provide("regisseur", service);
      if (typeof withdraw === "function") {
        ctx.effect(() => withdraw, "regisseur: service");
      }
    } else {
      ;
      ctx.regisseur = service;
    }
    if (!config.enabled) {
      return;
    }
    withOptionalService(ctx, "galley", (innerCtx, galley) => {
      galleyRef = galley;
      innerCtx.effect?.(
        () => () => {
          if (galleyRef === galley) galleyRef = void 0;
        },
        "regisseur: peer galley"
      );
    });
    withOptionalService(ctx, "plates", (innerCtx, plates) => {
      platesRef = plates;
      const disposeTail = typeof plates.listTailTools === "function" ? catalog.registerProvider("plates", plates) : () => {
      };
      const disposeSweep = typeof plates.getStore === "function" ? housekeepers.register("plates", (cwd, opts) => {
        const store = plates.getStore(cwd);
        return store.runHousekeeping({
          galley: getGalley(),
          dryRun: opts?.dryRun === true
        });
      }) : () => {
      };
      innerCtx.effect?.(
        () => () => {
          disposeSweep();
          disposeTail();
          if (platesRef === plates) platesRef = void 0;
        },
        "regisseur: peer plates"
      );
    });
    withOptionalService(ctx, "fundus", (innerCtx, fundus) => {
      fundusRef = fundus;
      const disposeTail = typeof fundus.listTailTools === "function" ? catalog.registerProvider("fundus", fundus) : () => {
      };
      innerCtx.effect?.(
        () => () => {
          disposeTail();
          if (fundusRef === fundus) fundusRef = void 0;
        },
        "regisseur: peer fundus"
      );
    });
    withOptionalService(ctx, "almanac", (innerCtx, almanac) => {
      const disposeTail = typeof almanac.listTailTools === "function" ? catalog.registerProvider("almanac", almanac) : () => {
      };
      innerCtx.effect?.(() => disposeTail, "regisseur: peer almanac");
    });
    const emitGuardBlocked = (info) => {
      if (!info) return;
      try {
        const emit = ctx.emit;
        if (typeof emit === "function") {
          emit.call(ctx, "ivory:guard-blocked", {
            cwd: info.cwd || process.cwd(),
            ...info.sessionId ? { sessionId: info.sessionId } : {},
            code: info.code,
            tool: info.tool,
            ...info.mode ? { mode: info.mode } : {}
          });
        }
      } catch {
      }
    };
    const observerErrors = createObserverErrorTracker(ctx, PLUGIN);
    const hooksDeps = {
      config,
      catalog,
      activityTracker,
      getStore: getStoreForCwd,
      getGalley,
      getFundus,
      getPlates,
      onGuardDenial: (info) => {
        guardDenials += 1;
        emitGuardBlocked(info);
      },
      onRepairSteer: () => {
        repairSteers += 1;
      },
      onObserverError: (site, err) => {
        observerErrors.record(site, err);
      }
    };
    withOptionalService(ctx, "tools", (innerCtx, tools) => {
      installToolsGuard(innerCtx, tools, hooksDeps);
      if (typeof tools.register !== "function") return;
      const disposeFind = tools.register({
        name: "studio_find_tool",
        description: 'Search specialized Studio capabilities (SVG timelines/charts/flows/exercises, archive ingestion, course creation, diagnostic tickets via studio_report_issue, editorial journal replay via morgue_audit) via BM25. Pass "*" to list all available tools.',
        parameters: {
          type: "object",
          additionalProperties: false,
          properties: {
            query: {
              type: "string",
              description: 'Keywords (e.g. "timeline", "bar chart", "import mission") or "*" for all'
            },
            category: {
              type: "string",
              enum: ["all", "plates", "archive-intake", "archive-admin", "planning", "review"],
              description: 'Optional capability category filter (default "all")'
            },
            limit: {
              type: "integer",
              description: "Max hits 1..15 (default 5)"
            }
          },
          required: ["query"]
        },
        output: { schema: { type: "object" }, render: renderJson },
        async execute(args) {
          if (typeof args.query !== "string") {
            return {
              ok: false,
              code: "REGISSEUR_INVALID_TOOL_ARGS",
              message: 'Field "query" (string) is required.'
            };
          }
          if (args.category !== void 0 && (typeof args.category !== "string" || !VALID_CATEGORIES.has(args.category))) {
            return {
              ok: false,
              code: "REGISSEUR_INVALID_TOOL_ARGS",
              message: 'Field "category" must be one of: all, plates, archive-intake, archive-admin, planning, review.'
            };
          }
          const res = catalog.search({
            query: args.query,
            category: args.category,
            limit: typeof args.limit === "number" ? args.limit : void 0
          });
          findCalls += 1;
          totalFindMs += res.elapsedMs;
          return res;
        }
      });
      innerCtx.effect(() => disposeFind, "regisseur: tool studio_find_tool");
      const disposeCall = tools.register({
        name: "studio_call_tool",
        description: "Invoke a Studio tool discovered via studio_find_tool, passing its parameters as a normal JSON object in `args`.",
        parameters: {
          type: "object",
          additionalProperties: false,
          properties: {
            name: {
              type: "string",
              description: 'Exact snake_case tool name from studio_find_tool (e.g. "plates_timeline", "fundus_import_mission")'
            },
            args: {
              type: "object",
              additionalProperties: true,
              description: "Tool arguments matching its parametersSchema"
            },
            argsJson: {
              type: "string",
              description: "Optional JSON-encoded fallback if args object is omitted"
            }
          },
          required: ["name"]
        },
        output: { schema: { type: "object" }, render: renderJson },
        async execute(args, exec) {
          const toolName = typeof args.name === "string" ? args.name.trim() : "";
          if (!toolName) {
            return {
              ok: false,
              code: "REGISSEUR_INVALID_TOOL_ARGS",
              message: 'Field "name" (non-empty string) is required.'
            };
          }
          const target = catalog.lookup(toolName);
          if (!target) {
            return {
              ok: false,
              code: "REGISSEUR_UNKNOWN_TAIL_TOOL",
              message: `Unknown Studio tool "${toolName}". Call studio_find_tool("*") to inspect available tools.`
            };
          }
          const { sessionId, cwd } = extractAgentSessionContext(exec?.agent);
          if (sessionId) {
            const record = getStoreForCwd(cwd).getSession(sessionId);
            const catDenial = checkTailCategoryGuard(record.mode, target.descriptor.category, {
              lockedBy: record.lockedBy,
              briefRev: record.briefRev
            });
            if (catDenial) {
              const guardCode = record.mode === "plan" ? REGISSEUR_PLAN_MODE_DENIED : REGISSEUR_REVIEW_MODE_DENIED;
              guardDenials += 1;
              emitGuardBlocked({
                cwd,
                sessionId,
                code: guardCode,
                tool: toolName,
                mode: record.mode
              });
              return {
                ok: false,
                code: "REGISSEUR_MODE_DENIED",
                guardCode,
                mode: record.mode,
                lockedBy: record.lockedBy,
                category: target.descriptor.category,
                message: catDenial
              };
            }
          }
          const validated = validateTailToolArgs(
            target.descriptor.parametersSchema,
            args.args,
            args.argsJson
          );
          if (!validated.ok) {
            schemaRejections += 1;
            return validated;
          }
          callDispatches += 1;
          if (sessionId) {
            activityTracker.recordStart(sessionId, target.descriptor.name, validated.value);
          }
          try {
            const tailRes = await target.provider.executeTailTool(
              target.descriptor.name,
              validated.value,
              {
                cwd,
                sessionId,
                signal: exec?.signal
              }
            );
            if (sessionId && tailRes && tailRes.ok !== false) {
              activityTracker.recordResult(
                sessionId,
                target.descriptor.name,
                validated.value,
                tailRes
              );
            }
            return tailRes;
          } catch (err) {
            return {
              ok: false,
              code: "REGISSEUR_INTERNAL_ERROR",
              message: err instanceof Error ? err.message : String(err)
            };
          }
        }
      });
      innerCtx.effect(() => disposeCall, "regisseur: tool studio_call_tool");
      const disposeBrief = tools.register({
        name: "studio_brief",
        description: "Read or update this session\u2019s compaction-proof Studio Brief (goal, audience, constraints, decisions, pinned source/plate IDs, open questions) or shift posture when unlocked.",
        parameters: {
          type: "object",
          additionalProperties: false,
          properties: {
            op: {
              type: "string",
              enum: ["read", "update", "clear", "set_mode"],
              description: 'Operation ("read" | "update" | "clear" | "set_mode"). Optional: defaults to "update" when brief/mode fields are supplied, or "read" when omitted.'
            },
            mode: {
              type: "string",
              enum: ["plan", "build", "review"],
              description: "Optional posture shift (allowed when not pinned by human)"
            },
            goal: { type: "string", description: "Concise authoring goal" },
            audience: { type: "string", description: "Target audience / grade level" },
            constraints: {
              type: "array",
              items: { type: "string" },
              description: "Active craft or page-budget constraints"
            },
            decisions: {
              type: "array",
              items: { type: "string" },
              description: "Agreed structural or didactic decisions"
            },
            pinnedRefs: {
              type: "array",
              items: { type: "string" },
              description: "Pinned Fundus pas-*/src-* or Plate plt-* IDs"
            },
            openQuestions: {
              type: "array",
              items: { type: "string" },
              description: "Open questions awaiting clarification"
            }
          },
          required: []
        },
        output: { schema: { type: "object" }, render: renderJson },
        async execute(args, exec) {
          let op;
          if (args.op === void 0) {
            const hasBriefField = args.goal !== void 0 || args.audience !== void 0 || args.constraints !== void 0 || args.decisions !== void 0 || args.pinnedRefs !== void 0 || args.openQuestions !== void 0;
            if (hasBriefField) {
              op = "update";
            } else if (args.mode !== void 0) {
              op = "set_mode";
            } else {
              op = "read";
            }
          } else {
            op = typeof args.op === "string" ? args.op : "";
          }
          const { sessionId, cwd } = extractAgentSessionContext(exec?.agent);
          const sid = sessionId ?? "default";
          const store = getStoreForCwd(cwd);
          if (op === "read") {
            return {
              ok: true,
              op: "read",
              session: store.getSession(sid)
            };
          }
          if (op === "set_mode") {
            if (!isValidMode2(args.mode)) {
              return {
                ok: false,
                code: "REGISSEUR_INVALID_MODE",
                message: 'op="set_mode" requires mode ("plan" | "build" | "review").'
              };
            }
            const res = store.setMode(sid, args.mode, "agent");
            if (!res.ok) {
              return {
                ok: false,
                code: res.code,
                mode: res.mode,
                lockedBy: res.lockedBy,
                message: res.message,
                session: res.session
              };
            }
            return {
              ok: true,
              op: "set_mode",
              mode: res.mode,
              lockedBy: res.lockedBy,
              session: res.session
            };
          }
          if (op === "update") {
            if (args.mode !== void 0) {
              if (!isValidMode2(args.mode)) {
                return {
                  ok: false,
                  code: "REGISSEUR_INVALID_MODE",
                  message: 'Field "mode" must be "plan", "build", or "review".'
                };
              }
              const modeRes = store.setMode(sid, args.mode, "agent");
              if (!modeRes.ok) {
                return {
                  ok: false,
                  code: modeRes.code,
                  mode: modeRes.mode,
                  lockedBy: modeRes.lockedBy,
                  message: modeRes.message,
                  session: modeRes.session
                };
              }
            }
            const patch = {
              ...typeof args.goal === "string" ? { goal: args.goal } : {},
              ...typeof args.audience === "string" ? { audience: args.audience } : {},
              ...Array.isArray(args.constraints) ? { constraints: args.constraints.filter((x) => typeof x === "string") } : {},
              ...Array.isArray(args.decisions) ? { decisions: args.decisions.filter((x) => typeof x === "string") } : {},
              ...Array.isArray(args.pinnedRefs) ? { pinnedRefs: args.pinnedRefs.filter((x) => typeof x === "string") } : {},
              ...Array.isArray(args.openQuestions) ? {
                openQuestions: args.openQuestions.filter(
                  (x) => typeof x === "string"
                )
              } : {}
            };
            const updated = store.updateBrief(sid, patch);
            return {
              ok: true,
              op: "update",
              changed: updated.changed,
              session: updated.session
            };
          }
          if (op === "clear") {
            if (args.mode !== void 0) {
              if (!isValidMode2(args.mode)) {
                return {
                  ok: false,
                  code: "REGISSEUR_INVALID_MODE",
                  message: 'Field "mode" must be "plan", "build", or "review".'
                };
              }
              const modeRes = store.setMode(sid, args.mode, "agent");
              if (!modeRes.ok) {
                return {
                  ok: false,
                  code: modeRes.code,
                  mode: modeRes.mode,
                  lockedBy: modeRes.lockedBy,
                  message: modeRes.message,
                  session: modeRes.session
                };
              }
            }
            const cleared = store.clearBrief(sid);
            return {
              ok: true,
              op: "clear",
              changed: cleared.changed,
              session: cleared.session
            };
          }
          return {
            ok: false,
            code: "REGISSEUR_INVALID_BRIEF_OP",
            message: 'Field "op" must be one of: read, update, clear, set_mode.'
          };
        }
      });
      innerCtx.effect(() => disposeBrief, "regisseur: tool studio_brief");
    });
    const disposeHooks = installAgentLifecycleHooks(ctx, hooksDeps);
    ctx.effect(() => disposeHooks, "regisseur: lifecycle hooks");
    const httpHandlers = createRegisseurHttpHandlers({
      service,
      getTailToolCount: () => catalog.countTools(),
      getProviders: () => catalog.listProviderIds(),
      getObserverHealth: () => observerErrors.snapshot()
    });
    withOptionalService(ctx, "webServer", (innerCtx, webServer) => {
      if (typeof webServer.register !== "function") return;
      const routeMap = [
        { path: API_ROUTES.HEALTH, handler: httpHandlers.handleHealth },
        { path: API_ROUTES.STATE, handler: httpHandlers.handleState },
        { path: API_ROUTES.MODE, handler: httpHandlers.handleMode },
        { path: API_ROUTES.SWEEP, handler: httpHandlers.handleSweep },
        { path: API_ROUTES.METRICS, handler: httpHandlers.handleMetrics }
      ];
      for (const route of routeMap) {
        const unregister = webServer.register({
          kind: "exact",
          path: route.path,
          handler: (req, res) => {
            void route.handler(req, res);
          }
        });
        innerCtx.effect(() => unregister, `regisseur: route ${route.path}`);
      }
    });
    getLogger(ctx)?.debug?.("%s@%s mounted", PLUGIN, VERSION);
  } catch (err) {
    getLogger(ctx)?.error?.("regisseur apply failed: %s", err instanceof Error ? err.stack ?? err.message : String(err));
  }
}
export {
  API_ROUTES,
  FILE_HANDLE_RE,
  PLUGIN,
  REGISSEUR_HTTP_ROUTES,
  VERSION,
  apply,
  createRegisseurHttpHandlers,
  discoverChatAttachments,
  formatAttachmentCompassNotice,
  inject,
  name,
  probeHealth,
  resolveOrganActivity,
  resolveRegisseurConfig
};
//# sourceMappingURL=index.js.map
