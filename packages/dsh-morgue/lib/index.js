// src/host/index.ts
import { resolve as resolve4 } from "node:path";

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
var PLUGIN = "dsh-morgue";
var VERSION = "0.1.0";
var GENESIS_HASH = "GENESIS";
var API_ROUTES = Object.freeze({
  HEALTH: "/api/morgue/health",
  REPLAY: "/api/morgue/replay",
  CERTIFICATE: "/api/morgue/certificate",
  MODE: "/api/morgue/mode"
});
var MORGUE_ACTION_TYPES = Object.freeze([
  "PACKET_OPENED",
  "PACKET_UPDATED",
  "BLOCK_COMMITTED",
  "PROPOSAL_STAGED",
  "PROPOSAL_ACCEPTED",
  "PROPOSAL_REJECTED",
  "ANNOTATION_ADDED",
  "ANNOTATION_EDITED",
  "ANNOTATION_REMOVED",
  "ANNOTATION_APPROVED",
  "ANNOTATION_REOPENED",
  "QUOTE_VERIFIED",
  "QUOTE_DRIFT_FLAGGED",
  "MISSION_VERIFIED",
  "GUARD_BLOCKED",
  "COLOPHON_UPDATED",
  "SHEET_UPDATED",
  "HISTORY_STEPPED",
  "ASSET_STAGED",
  "DOCUMENT_EXPORTED",
  "ATTACHMENT_ADMITTED"
]);

// src/core/canonical.ts
import { createHash } from "node:crypto";
import { basename, resolve } from "node:path";
var SECRET_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{12,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\b(?:api[_-]?key|token|secret|password)\s*[:=]\s*["']?[^\s"',;]{6,}/gi
];
var MAX_SCALAR_STR_LEN = 240;
var MAX_CSV_ID_LIST_LEN = 4096;
var CSV_ID_LIST_KEYS = /* @__PURE__ */ new Set([
  "humanBlockIds",
  "agentBlockIds",
  "committedBlockIds",
  "removedBlockIds",
  "acceptedProposalIds"
]);
var MAX_PAYLOAD_KEYS = 32;
function escapeJsonlSeparators(jsonStr) {
  return jsonStr.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
function canonicalJson(value) {
  if (value === null || value === void 0) {
    return "null";
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "null";
    return Object.is(value, -0) ? "0" : JSON.stringify(value);
  }
  if (typeof value === "string") {
    return escapeJsonlSeparators(JSON.stringify(value));
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => canonicalJson(item === void 0 ? null : item));
    return `[${items.join(",")}]`;
  }
  if (typeof value === "object") {
    const obj = value;
    const keys = Object.keys(obj).filter((k) => k !== "__proto__" && k !== "constructor" && k !== "prototype" && obj[k] !== void 0).sort();
    const pairs = [];
    for (const k of keys) {
      pairs.push(`${escapeJsonlSeparators(JSON.stringify(k))}:${canonicalJson(obj[k])}`);
    }
    return `{${pairs.join(",")}}`;
  }
  return "null";
}
function sha256Hex(input) {
  return createHash("sha256").update(input).digest("hex");
}
function computeEntrySha256(prevSha256, action) {
  return sha256Hex(`${prevSha256}
${canonicalJson(action)}`);
}
function sanitizeStringToken(raw, maxLen = MAX_SCALAR_STR_LEN) {
  let clean = raw.replace(/[\x00-\x1F\x7F]/g, " ").trim();
  for (const re of SECRET_PATTERNS) {
    clean = clean.replace(re, "[REDACTED]");
  }
  if (clean.length > maxLen) {
    clean = `${clean.slice(0, maxLen - 1)}\u2026`;
  }
  return clean;
}
function sanitizeCourseSlug(cwd) {
  if (!cwd || typeof cwd !== "string" || !cwd.trim()) return "course";
  const resolved = resolve(cwd.trim());
  const leaf = basename(resolved).replace(/[\x00-\x1F\x7F]/g, "").trim();
  return leaf ? leaf.slice(0, 80) : "course";
}
function sanitizeFilenameOnly(raw) {
  if (!raw || typeof raw !== "string") return "attachment";
  const leaf = raw.replace(/^.*[/\\]/, "").trim();
  const clean = sanitizeStringToken(leaf, 120);
  return clean || "attachment";
}
function sanitizeCausalRef(cwd, raw) {
  const course = typeof raw?.course === "string" && raw.course.trim() ? sanitizeStringToken(raw.course.replace(/^.*[/\\]/, ""), 80) || sanitizeCourseSlug(cwd) : sanitizeCourseSlug(cwd);
  const out = { course };
  const strFields = [
    "sessionId",
    "packetId",
    "sheetId",
    "blockId",
    "proposalId",
    "annotationId",
    "sourceId",
    "missionId"
  ];
  for (const key of strFields) {
    const val = raw?.[key];
    if (typeof val === "string" && val.trim()) {
      out[key] = sanitizeStringToken(val, 96);
    }
  }
  if (typeof raw?.turn === "number" && Number.isInteger(raw.turn) && raw.turn >= 0) {
    out.turn = raw.turn;
  }
  if (typeof raw?.rev === "number" && Number.isInteger(raw.rev) && raw.rev >= 0) {
    out.rev = raw.rev;
  }
  return Object.freeze(out);
}
function sanitizeScalarPayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return Object.freeze({});
  }
  const out = {};
  const keys = Object.keys(raw).filter((k) => k !== "__proto__" && k !== "constructor" && k !== "prototype").sort().slice(0, MAX_PAYLOAD_KEYS);
  for (const k of keys) {
    const safeKey = k.replace(/[\x00-\x1F\x7F]/g, "").trim().slice(0, 64);
    if (!safeKey) continue;
    const v = raw[k];
    if (v === void 0) continue;
    if (v === null || typeof v === "boolean") {
      out[safeKey] = v;
    } else if (typeof v === "number") {
      out[safeKey] = Number.isFinite(v) ? Object.is(v, -0) ? 0 : v : null;
    } else if (typeof v === "string") {
      out[safeKey] = safeKey === "filename" ? sanitizeFilenameOnly(v) : sanitizeStringToken(
        v,
        CSV_ID_LIST_KEYS.has(safeKey) ? MAX_CSV_ID_LIST_LEN : MAX_SCALAR_STR_LEN
      );
    }
  }
  return Object.freeze(out);
}
function normalizeColophonPolicy(raw) {
  if (raw === "eu-ai-reviewed") return "eu-ai-reviewed";
  if (raw === "eu-ai-draft") return "eu-ai-draft";
  if (raw === false || raw === null || raw === void 0 || raw === "" || raw === "off") {
    return "off";
  }
  return "custom";
}

// src/core/ledger.ts
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve as resolve2, sep } from "node:path";
var VALID_ACTION_TYPES = new Set(MORGUE_ACTION_TYPES);
var VALID_ACTORS = /* @__PURE__ */ new Set(["human", "agent", "system"]);
var SHA256_HEX_RE = /^[0-9a-f]{64}$/;
var recoveredTornCount = 0;
function getRecoveredTornCount() {
  return recoveredTornCount;
}
var FORBIDDEN_SYSTEM_PREFIXES = [
  "/etc",
  "/proc",
  "/sys",
  "/dev",
  "/boot",
  "/root",
  "/sbin",
  "/bin",
  "/usr",
  "/lib",
  "/lib64"
];
function isWithinDir(candidate, parent) {
  const normParent = resolve2(parent);
  const normCandidate = resolve2(candidate);
  return normCandidate === normParent || normCandidate.startsWith(normParent + sep);
}
function checkNoSymlink(targetPath) {
  if (!existsSync(targetPath)) return null;
  try {
    const st = lstatSync(targetPath);
    if (st.isSymbolicLink()) {
      return `Refusing symbolic link in compliance vault path: ${targetPath}`;
    }
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}
function resolveSafeMorgueCwd(rawCwd, opts) {
  if (typeof rawCwd !== "string" || !rawCwd.trim()) {
    return {
      ok: false,
      code: "MORGUE_INVALID_CWD",
      message: "Course working directory (cwd) is required."
    };
  }
  if (rawCwd.includes("\0")) {
    return {
      ok: false,
      code: "MORGUE_INVALID_CWD",
      message: "Invalid NUL byte in cwd."
    };
  }
  const cwd = resolve2(rawCwd.trim());
  if (cwd === "/" || /^[A-Za-z]:\\?$/.test(cwd)) {
    return {
      ok: false,
      code: "MORGUE_FORBIDDEN_CWD",
      message: "Filesystem root is not a valid Course directory."
    };
  }
  for (const sysPrefix of FORBIDDEN_SYSTEM_PREFIXES) {
    if (cwd === sysPrefix || cwd.startsWith(`${sysPrefix}/`)) {
      return {
        ok: false,
        code: "MORGUE_FORBIDDEN_CWD",
        message: `System directory is forbidden for compliance vault: ${sysPrefix}`
      };
    }
  }
  try {
    const home = homedir();
    if (home) {
      for (const dotSecret of [".ssh", ".gnupg", ".aws", ".kube"]) {
        const secretDir = join(home, dotSecret);
        if (isWithinDir(cwd, secretDir)) {
          return {
            ok: false,
            code: "MORGUE_FORBIDDEN_CWD",
            message: `Sensitive user directory is forbidden: ~/${dotSecret}`
          };
        }
      }
    }
  } catch {
  }
  if (opts?.allowedRoots && opts.allowedRoots.length > 0) {
    const allowed = opts.allowedRoots.some((root) => root && isWithinDir(cwd, root));
    if (!allowed) {
      return {
        ok: false,
        code: "MORGUE_CWD_OUTSIDE_ALLOWED_ROOTS",
        message: "Requested cwd is outside allowed Studio workspace roots."
      };
    }
  }
  if (opts?.mustExistDir) {
    if (!existsSync(cwd)) {
      return {
        ok: false,
        code: "MORGUE_CWD_NOT_FOUND",
        message: "Requested Course directory does not exist."
      };
    }
    try {
      const st = statSync(cwd);
      if (!st.isDirectory()) {
        return {
          ok: false,
          code: "MORGUE_INVALID_CWD",
          message: "Requested cwd is not a directory."
        };
      }
    } catch {
      return {
        ok: false,
        code: "MORGUE_INVALID_CWD",
        message: "Unable to stat requested Course directory."
      };
    }
  }
  const dshDir = join(cwd, ".dsh");
  const morgueDir = join(dshDir, "morgue");
  const ledgerPath = join(morgueDir, "ledger.jsonl");
  for (const p of [cwd, dshDir, morgueDir, ledgerPath]) {
    const symErr = checkNoSymlink(p);
    if (symErr) {
      return {
        ok: false,
        code: "MORGUE_SYMLINK_REJECTED",
        message: symErr
      };
    }
  }
  return { ok: true, cwd, morgueDir, ledgerPath };
}
function isPlainRecord(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}
function validateEnvelopeShape(raw) {
  if (!isPlainRecord(raw)) {
    return { ok: false, reason: "Envelope is not a JSON object." };
  }
  const { action, prevSha256, entrySha256 } = raw;
  if (typeof prevSha256 !== "string" || prevSha256 !== GENESIS_HASH && !SHA256_HEX_RE.test(prevSha256)) {
    return { ok: false, reason: "Invalid prevSha256 digest format." };
  }
  if (typeof entrySha256 !== "string" || !SHA256_HEX_RE.test(entrySha256)) {
    return { ok: false, reason: "Invalid entrySha256 digest format." };
  }
  if (!isPlainRecord(action)) {
    return { ok: false, reason: "Envelope action is missing or not an object." };
  }
  if (typeof action.seq !== "number" || !Number.isInteger(action.seq) || action.seq < 1) {
    return { ok: false, reason: `Invalid action.seq: ${String(action.seq)}` };
  }
  if (typeof action.ts !== "string" || !action.ts.trim()) {
    return { ok: false, reason: "Invalid action.ts timestamp." };
  }
  if (typeof action.type !== "string" || !VALID_ACTION_TYPES.has(action.type)) {
    return { ok: false, reason: `Unknown action.type: ${String(action.type)}` };
  }
  if (typeof action.actor !== "string" || !VALID_ACTORS.has(action.actor)) {
    return { ok: false, reason: `Invalid action.actor: ${String(action.actor)}` };
  }
  if (!isPlainRecord(action.ref) || typeof action.ref.course !== "string" || !action.ref.course.trim()) {
    return { ok: false, reason: "Invalid action.ref (course string required)." };
  }
  if (!isPlainRecord(action.payload)) {
    return { ok: false, reason: "Invalid action.payload (object required)." };
  }
  for (const [k, v] of Object.entries(action.payload)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") {
      return { ok: false, reason: `Forbidden payload key: ${k}` };
    }
    if (v !== null && typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") {
      return { ok: false, reason: `Non-scalar payload value at key "${k}".` };
    }
    if (typeof v === "number" && !Number.isFinite(v)) {
      return { ok: false, reason: `Non-finite number at key "${k}".` };
    }
  }
  return {
    ok: true,
    envelope: raw
  };
}
function verifyLedgerChain(envelopes) {
  let expectedSeq = 1;
  let expectedPrev = GENESIS_HASH;
  for (let i = 0; i < envelopes.length; i += 1) {
    const candidate = envelopes[i];
    const shape = validateEnvelopeShape(candidate);
    if (!shape.ok) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: shape.reason
      };
    }
    const env = shape.envelope;
    if (env.action.seq !== expectedSeq) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `Sequence gap or reorder: expected seq=${expectedSeq}, got seq=${env.action.seq}.`
      };
    }
    if (env.prevSha256 !== expectedPrev) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `prevSha256 mismatch at seq=${expectedSeq}: expected ${expectedPrev}, got ${env.prevSha256}.`
      };
    }
    const recomputed = computeEntrySha256(env.prevSha256, env.action);
    if (recomputed !== env.entrySha256) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `entrySha256 mismatch at seq=${expectedSeq}: action or hash was modified.`
      };
    }
    expectedPrev = env.entrySha256;
    expectedSeq += 1;
  }
  return {
    ok: true,
    entryCount: envelopes.length,
    headSha256: expectedPrev
  };
}
function parseLedgerLines(rawLines, ledgerPath) {
  const envelopes = [];
  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const line = rawLines[idx].replace(/\r$/, "");
    if (!line.trim()) {
      return {
        ok: false,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Unexpected blank line in ledger.jsonl at line ${idx + 1}.`,
        ...idx === rawLines.length - 1 && envelopes.length > 0 ? { prefixEnvelopes: envelopes, tornLine: line } : {}
      };
    }
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      return {
        ok: false,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Corrupted JSON in ledger.jsonl at line ${idx + 1}.`,
        ...idx === rawLines.length - 1 && envelopes.length >= 0 ? { prefixEnvelopes: envelopes, tornLine: line } : {}
      };
    }
    const shape = validateEnvelopeShape(parsed);
    if (!shape.ok) {
      return {
        ok: false,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Malformed ledger envelope at line ${idx + 1}: ${shape.reason}`,
        ...idx === rawLines.length - 1 ? { prefixEnvelopes: envelopes, tornLine: line } : {}
      };
    }
    envelopes.push(shape.envelope);
  }
  void ledgerPath;
  return { ok: true, envelopes };
}
var tailCacheByLedger = /* @__PURE__ */ new Map();
function recoverTornTail(rawCwd) {
  const safe = resolveSafeMorgueCwd(rawCwd);
  if (!safe.ok || !existsSync(safe.ledgerPath)) return null;
  const rawText = readFileSync(safe.ledgerPath, "utf8");
  if (!rawText.trim()) return null;
  const rawLines = rawText.split("\n");
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === "") {
    rawLines.pop();
  }
  if (rawLines.length === 0) return null;
  const parsed = parseLedgerLines(rawLines, safe.ledgerPath);
  if (parsed.ok) return null;
  if (!parsed.prefixEnvelopes || parsed.brokenAtSeq !== rawLines.length) return null;
  const chain = verifyLedgerChain(parsed.prefixEnvelopes);
  if (!chain.ok) return null;
  const tornBytes = parsed.tornLine ?? rawLines[rawLines.length - 1];
  const bakPath = join(safe.morgueDir, "ledger.torn.bak");
  try {
    writeFileSync(bakPath, tornBytes.endsWith("\n") ? tornBytes : `${tornBytes}
`, {
      encoding: "utf8",
      mode: 384
    });
  } catch {
  }
  const cleanBody = parsed.prefixEnvelopes.length === 0 ? "" : `${parsed.prefixEnvelopes.map((e) => canonicalJson(e)).join("\n")}
`;
  const tmpPath = `${safe.ledgerPath}.recovering`;
  writeFileSync(tmpPath, cleanBody, { encoding: "utf8", mode: 384 });
  renameSync(tmpPath, safe.ledgerPath);
  recoveredTornCount += 1;
  tailCacheByLedger.delete(safe.ledgerPath);
  return {
    ok: true,
    ledgerPath: safe.ledgerPath,
    envelopes: parsed.prefixEnvelopes
  };
}
function readLedgerFromDisk(rawCwd, opts) {
  const safe = resolveSafeMorgueCwd(rawCwd, opts);
  if (!safe.ok) {
    return {
      ok: false,
      ledgerPath: "",
      entryCount: 0,
      brokenAtSeq: 1,
      reason: `[${safe.code}] ${safe.message}`
    };
  }
  if (!existsSync(safe.ledgerPath)) {
    return {
      ok: true,
      ledgerPath: safe.ledgerPath,
      envelopes: []
    };
  }
  const rawText = readFileSync(safe.ledgerPath, "utf8");
  if (!rawText.trim()) {
    return {
      ok: true,
      ledgerPath: safe.ledgerPath,
      envelopes: []
    };
  }
  const rawLines = rawText.split("\n");
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === "") {
    rawLines.pop();
  }
  const parsed = parseLedgerLines(rawLines, safe.ledgerPath);
  if (parsed.ok) {
    return {
      ok: true,
      ledgerPath: safe.ledgerPath,
      envelopes: parsed.envelopes
    };
  }
  if (opts?.recoverTorn === true) {
    const recovered = recoverTornTail(safe.cwd);
    if (recovered?.ok) return recovered;
  }
  return {
    ok: false,
    ledgerPath: safe.ledgerPath,
    entryCount: parsed.entryCount,
    brokenAtSeq: parsed.brokenAtSeq,
    reason: parsed.reason
  };
}
function verifyCourseLedger(rawCwd, opts) {
  const loaded = readLedgerFromDisk(rawCwd, { ...opts, recoverTorn: false });
  if (!loaded.ok) {
    return {
      ok: false,
      entryCount: loaded.entryCount,
      brokenAtSeq: loaded.brokenAtSeq,
      reason: loaded.reason
    };
  }
  return verifyLedgerChain(loaded.envelopes);
}
function appendAction(rawCwd, draft) {
  const safe = resolveSafeMorgueCwd(rawCwd);
  if (!safe.ok) {
    throw new Error(`[${safe.code}] ${safe.message}`);
  }
  if (!VALID_ACTION_TYPES.has(draft.type)) {
    throw new Error(`[MORGUE_INVALID_ACTION] Unknown action type: ${String(draft.type)}`);
  }
  if (!VALID_ACTORS.has(draft.actor)) {
    throw new Error(`[MORGUE_INVALID_ACTOR] Invalid actor: ${String(draft.actor)}`);
  }
  mkdirSync(safe.morgueDir, { recursive: true, mode: 448 });
  const postSymErr = checkNoSymlink(join(safe.cwd, ".dsh")) ?? checkNoSymlink(safe.morgueDir) ?? checkNoSymlink(safe.ledgerPath);
  if (postSymErr) {
    throw new Error(`[MORGUE_SYMLINK_REJECTED] ${postSymErr}`);
  }
  let nextSeq = 1;
  let prevSha256 = GENESIS_HASH;
  if (existsSync(safe.ledgerPath)) {
    const st = statSync(safe.ledgerPath);
    const cached = tailCacheByLedger.get(safe.ledgerPath);
    if (cached && cached.size === st.size && cached.ino === st.ino && st.size > 0) {
      nextSeq = cached.seq + 1;
      prevSha256 = cached.headSha256;
    } else if (st.size > 0) {
      let loaded = readLedgerFromDisk(safe.cwd, { recoverTorn: true });
      if (!loaded.ok) {
        const recovered = recoverTornTail(safe.cwd);
        if (recovered?.ok) loaded = recovered;
      }
      if (!loaded.ok) {
        throw new Error(`[MORGUE_CHAIN_CORRUPT] Cannot append to corrupted ledger: ${loaded.reason}`);
      }
      const verified = verifyLedgerChain(loaded.envelopes);
      if (!verified.ok) {
        throw new Error(
          `[MORGUE_CHAIN_CORRUPT] Cannot append to tampered ledger at seq=${verified.brokenAtSeq}: ${verified.reason}`
        );
      }
      nextSeq = verified.entryCount + 1;
      prevSha256 = verified.headSha256;
    }
  }
  const ts = typeof draft.ts === "string" && draft.ts.trim() ? draft.ts.trim() : (/* @__PURE__ */ new Date()).toISOString();
  const action = Object.freeze({
    seq: nextSeq,
    ts,
    type: draft.type,
    actor: draft.actor,
    ref: sanitizeCausalRef(safe.cwd, draft.ref),
    payload: sanitizeScalarPayload(draft.payload)
  });
  const entrySha256 = computeEntrySha256(prevSha256, action);
  const envelope = Object.freeze({
    action,
    prevSha256,
    entrySha256
  });
  const line = `${canonicalJson(envelope)}
`;
  appendFileSync(safe.ledgerPath, line, { encoding: "utf8", mode: 384 });
  const afterStat = statSync(safe.ledgerPath);
  if (tailCacheByLedger.size >= 128) {
    const firstKey = tailCacheByLedger.keys().next().value;
    if (firstKey !== void 0) tailCacheByLedger.delete(firstKey);
  }
  tailCacheByLedger.set(safe.ledgerPath, {
    size: afterStat.size,
    ino: afterStat.ino,
    seq: nextSeq,
    headSha256: entrySha256
  });
  return envelope;
}

// src/core/reducer.ts
function initialMorgueState() {
  return {
    replayedThroughSeq: 0,
    totalActions: 0,
    lastPacketId: null,
    packets: {},
    verifiedQuotesUnscoped: 0,
    driftFlagsUnscoped: 0,
    verifiedMissions: [],
    admittedAttachments: [],
    guardDenials: 0,
    guardCodes: []
  };
}
function createEmptyPacketSlice(packetId) {
  return {
    packetId,
    title: "Document",
    latestRev: 0,
    colophonPolicy: "off",
    actionCount: 0,
    blockOwners: {},
    humanAcceptedProposalBlocks: [],
    proposals: {},
    annotations: {},
    verifiedQuotes: 0,
    adaptedQuotes: 0,
    driftFlags: 0,
    blockQuoteStatus: {},
    exports: []
  };
}
function parseCsvIds(raw) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}
function sortedRecord(rec) {
  const out = {};
  for (const k of Object.keys(rec).sort()) {
    out[k] = rec[k];
  }
  return out;
}
function uniqueSortedPush(list, item) {
  const trimmed = item.trim();
  if (!trimmed) return list;
  if (list.includes(trimmed)) return list;
  return [...list, trimmed].sort();
}
function countPendingProposals(proposals) {
  let pending = 0;
  for (const p of Object.values(proposals)) {
    if (p.status === "pending") pending += 1;
  }
  return pending;
}
function countOpenAnnotations(annotations) {
  let open = 0;
  for (const a of Object.values(annotations)) {
    if (a.status === "open") open += 1;
  }
  return open;
}
function countActiveDriftBlocks(blockQuoteStatus) {
  let drift = 0;
  for (const status of Object.values(blockQuoteStatus)) {
    if (status === "drift") drift += 1;
  }
  return drift;
}
function reducePacketAction(slice, action) {
  const nextRev = typeof action.ref.rev === "number" && action.ref.rev > slice.latestRev ? action.ref.rev : typeof action.payload.rev === "number" && action.payload.rev > slice.latestRev ? action.payload.rev : slice.latestRev;
  let title = slice.title;
  if (typeof action.payload.title === "string" && action.payload.title.trim()) {
    title = action.payload.title.trim();
  }
  let colophonPolicy = slice.colophonPolicy;
  if ("colophon" in action.payload) {
    colophonPolicy = normalizeColophonPolicy(action.payload.colophon);
  } else if ("colophonPolicy" in action.payload) {
    colophonPolicy = normalizeColophonPolicy(action.payload.colophonPolicy);
  }
  const base = {
    ...slice,
    title,
    latestRev: nextRev,
    colophonPolicy,
    actionCount: slice.actionCount + 1
  };
  switch (action.type) {
    case "PACKET_OPENED":
    case "HISTORY_STEPPED": {
      const owners = action.type === "HISTORY_STEPPED" ? {} : { ...base.blockOwners };
      for (const bid of parseCsvIds(action.payload.humanBlockIds)) {
        owners[bid] = "human";
      }
      for (const bid of parseCsvIds(action.payload.agentBlockIds)) {
        owners[bid] = "agent";
      }
      return {
        ...base,
        blockOwners: sortedRecord(owners)
      };
    }
    case "PACKET_UPDATED":
    case "SHEET_UPDATED":
    case "ASSET_STAGED":
    case "ANNOTATION_EDITED": {
      return base;
    }
    case "ANNOTATION_REMOVED": {
      const annId = action.ref.annotationId ?? (typeof action.payload.annotationId === "string" && action.payload.annotationId ? action.payload.annotationId : null);
      if (!annId) return base;
      const annotations = { ...base.annotations };
      delete annotations[annId];
      return {
        ...base,
        annotations: sortedRecord(annotations)
      };
    }
    case "BLOCK_COMMITTED": {
      const owners = { ...base.blockOwners };
      const quoteStatus = {
        ...base.blockQuoteStatus
      };
      const ownerRole = action.actor === "human" ? "human" : "agent";
      const op = typeof action.payload.op === "string" ? action.payload.op : "patch";
      let acceptedProps = [...base.humanAcceptedProposalBlocks];
      const removedIds = parseCsvIds(action.payload.removedBlockIds);
      for (const rid of removedIds) {
        delete owners[rid];
        delete quoteStatus[rid];
        acceptedProps = acceptedProps.filter((id) => id !== rid);
      }
      const committedIds = parseCsvIds(action.payload.committedBlockIds);
      for (const cid of committedIds) {
        owners[cid] = ownerRole;
      }
      if (op === "remove" && action.ref.blockId) {
        delete owners[action.ref.blockId];
        delete quoteStatus[action.ref.blockId];
        acceptedProps = acceptedProps.filter((id) => id !== action.ref.blockId);
      } else if (action.ref.blockId && committedIds.length === 0) {
        owners[action.ref.blockId] = ownerRole;
      }
      return {
        ...base,
        blockOwners: sortedRecord(owners),
        blockQuoteStatus: sortedRecord(quoteStatus),
        humanAcceptedProposalBlocks: acceptedProps.sort()
      };
    }
    case "PROPOSAL_STAGED": {
      const propId = action.ref.proposalId ?? (typeof action.payload.proposalId === "string" && action.payload.proposalId ? action.payload.proposalId : `seq-${action.seq}`);
      const op = typeof action.payload.op === "string" ? action.payload.op : "patch";
      const targetBlockId = action.ref.blockId ?? (typeof action.payload.targetBlockId === "string" && action.payload.targetBlockId ? action.payload.targetBlockId : null);
      const proposals = {
        ...base.proposals,
        [propId]: {
          status: "pending",
          op,
          blockId: targetBlockId
        }
      };
      return {
        ...base,
        proposals: sortedRecord(proposals)
      };
    }
    case "PROPOSAL_ACCEPTED": {
      const proposals = { ...base.proposals };
      const owners = { ...base.blockOwners };
      const quoteStatus = {
        ...base.blockQuoteStatus
      };
      let acceptedProps = [...base.humanAcceptedProposalBlocks];
      const acceptedCsv = parseCsvIds(action.payload.acceptedProposalIds);
      const targetIds = acceptedCsv.length > 0 ? acceptedCsv : [
        action.ref.proposalId ?? (typeof action.payload.proposalId === "string" && action.payload.proposalId ? action.payload.proposalId : `seq-${action.seq}`)
      ];
      for (const pid of targetIds) {
        const prev = proposals[pid];
        const op = prev?.op ?? (typeof action.payload.op === "string" ? action.payload.op : "patch");
        const blockId = action.ref.blockId ?? prev?.blockId ?? (typeof action.payload.targetBlockId === "string" && action.payload.targetBlockId ? action.payload.targetBlockId : null);
        proposals[pid] = {
          status: "accepted",
          op,
          blockId
        };
        if (op === "remove" && blockId) {
          delete owners[blockId];
          delete quoteStatus[blockId];
          acceptedProps = acceptedProps.filter((id) => id !== blockId);
        } else if (blockId) {
          if (!acceptedProps.includes(blockId)) acceptedProps.push(blockId);
          if (!owners[blockId]) owners[blockId] = "agent";
        }
      }
      return {
        ...base,
        proposals: sortedRecord(proposals),
        blockOwners: sortedRecord(owners),
        blockQuoteStatus: sortedRecord(quoteStatus),
        humanAcceptedProposalBlocks: acceptedProps.sort()
      };
    }
    case "PROPOSAL_REJECTED": {
      const propId = action.ref.proposalId ?? (typeof action.payload.proposalId === "string" && action.payload.proposalId ? action.payload.proposalId : `seq-${action.seq}`);
      const prev = base.proposals[propId];
      const proposals = {
        ...base.proposals,
        [propId]: {
          status: "rejected",
          op: prev?.op ?? (typeof action.payload.op === "string" ? action.payload.op : "patch"),
          blockId: prev?.blockId ?? action.ref.blockId ?? null
        }
      };
      return {
        ...base,
        proposals: sortedRecord(proposals)
      };
    }
    case "ANNOTATION_ADDED": {
      const annId = action.ref.annotationId ?? (typeof action.payload.annotationId === "string" && action.payload.annotationId ? action.payload.annotationId : `seq-${action.seq}`);
      const annotations = {
        ...base.annotations,
        [annId]: { status: "open", approvedByHuman: false }
      };
      return {
        ...base,
        annotations: sortedRecord(annotations)
      };
    }
    case "ANNOTATION_APPROVED": {
      const annId = action.ref.annotationId ?? (typeof action.payload.annotationId === "string" && action.payload.annotationId ? action.payload.annotationId : `seq-${action.seq}`);
      const prev = base.annotations[annId];
      const annotations = {
        ...base.annotations,
        [annId]: {
          status: "approved",
          approvedByHuman: action.actor === "human" || Boolean(prev?.approvedByHuman)
        }
      };
      return {
        ...base,
        annotations: sortedRecord(annotations)
      };
    }
    case "ANNOTATION_REOPENED": {
      const annId = action.ref.annotationId ?? (typeof action.payload.annotationId === "string" && action.payload.annotationId ? action.payload.annotationId : `seq-${action.seq}`);
      const prev = base.annotations[annId];
      const annotations = {
        ...base.annotations,
        [annId]: {
          status: "open",
          approvedByHuman: Boolean(prev?.approvedByHuman)
        }
      };
      return {
        ...base,
        annotations: sortedRecord(annotations)
      };
    }
    case "QUOTE_VERIFIED": {
      const quoteStatus = {
        ...base.blockQuoteStatus
      };
      const code = typeof action.payload.code === "string" ? action.payload.code : "";
      const mode = typeof action.payload.mode === "string" ? action.payload.mode : "";
      const isAdapted = code === "VERIFIED_ADAPTED" || mode === "adapted" || mode === "paraphrase";
      if (action.ref.blockId) {
        quoteStatus[action.ref.blockId] = isAdapted ? "adapted" : "verified";
      }
      return {
        ...base,
        verifiedQuotes: isAdapted ? base.verifiedQuotes : base.verifiedQuotes + 1,
        adaptedQuotes: isAdapted ? base.adaptedQuotes + 1 : base.adaptedQuotes,
        blockQuoteStatus: sortedRecord(quoteStatus)
      };
    }
    case "QUOTE_DRIFT_FLAGGED": {
      const quoteStatus = {
        ...base.blockQuoteStatus
      };
      if (action.ref.blockId) {
        quoteStatus[action.ref.blockId] = "drift";
      }
      return {
        ...base,
        driftFlags: base.driftFlags + 1,
        blockQuoteStatus: sortedRecord(quoteStatus)
      };
    }
    case "COLOPHON_UPDATED": {
      return base;
    }
    case "DOCUMENT_EXPORTED": {
      const format = typeof action.payload.format === "string" ? action.payload.format : "pdf";
      const relPath = typeof action.payload.path === "string" ? action.payload.path : `galley-exports/export.${format}`;
      const fileSha256 = typeof action.payload.fileSha256 === "string" ? action.payload.fileSha256 : "";
      const revAtExport = typeof action.ref.rev === "number" ? action.ref.rev : typeof action.payload.revAtExport === "number" ? action.payload.revAtExport : base.latestRev;
      const colophonAtExport = "colophonAtExport" in action.payload ? normalizeColophonPolicy(action.payload.colophonAtExport) : base.colophonPolicy;
      const preflightErrors = typeof action.payload.preflightErrors === "number" ? action.payload.preflightErrors : 0;
      const forcedBypass = action.payload.forced === true;
      const computedClean = colophonAtExport === "eu-ai-reviewed" && !forcedBypass && preflightErrors === 0 && countPendingProposals(base.proposals) === 0 && countOpenAnnotations(base.annotations) === 0 && countActiveDriftBlocks(base.blockQuoteStatus) === 0;
      const exportEntry = {
        seq: action.seq,
        ts: action.ts,
        format,
        path: relPath,
        fileSha256,
        revAtExport,
        colophonAtExport,
        cleanReviewGate: typeof action.payload.cleanReviewGate === "boolean" ? action.payload.cleanReviewGate && computedClean : computedClean
      };
      return {
        ...base,
        exports: [...base.exports, exportEntry]
      };
    }
    default:
      return base;
  }
}
function morgueReducer(state, action) {
  const replayedThroughSeq = Math.max(state.replayedThroughSeq, action.seq);
  const totalActions = state.totalActions + 1;
  const pid = typeof action.ref.packetId === "string" && action.ref.packetId.trim() ? action.ref.packetId.trim() : null;
  let packets = state.packets;
  let lastPacketId = state.lastPacketId;
  if (pid) {
    const existing = packets[pid] ?? createEmptyPacketSlice(pid);
    const updatedSlice = reducePacketAction(existing, action);
    packets = sortedRecord({
      ...packets,
      [pid]: updatedSlice
    });
    lastPacketId = pid;
  }
  let verifiedQuotesUnscoped = state.verifiedQuotesUnscoped;
  let driftFlagsUnscoped = state.driftFlagsUnscoped;
  let verifiedMissions = state.verifiedMissions;
  let admittedAttachments = state.admittedAttachments;
  let guardDenials = state.guardDenials;
  let guardCodes = state.guardCodes;
  if (!pid && action.type === "QUOTE_VERIFIED") {
    verifiedQuotesUnscoped += 1;
  } else if (!pid && action.type === "QUOTE_DRIFT_FLAGGED") {
    driftFlagsUnscoped += 1;
  }
  if (action.type === "MISSION_VERIFIED") {
    const mid = action.ref.missionId ?? (typeof action.payload.missionId === "string" ? action.payload.missionId : "");
    if (mid) {
      verifiedMissions = uniqueSortedPush(verifiedMissions, mid);
    }
  }
  if (action.type === "ATTACHMENT_ADMITTED") {
    const rec = {
      seq: action.seq,
      ts: action.ts,
      attachmentId: typeof action.payload.attachmentId === "string" ? action.payload.attachmentId : "",
      filename: typeof action.payload.filename === "string" ? action.payload.filename : "attachment",
      kind: action.payload.kind === "image" ? "image" : "file",
      ok: action.payload.ok !== false,
      sourceId: action.ref.sourceId ?? (typeof action.payload.sourceId === "string" && action.payload.sourceId ? action.payload.sourceId : null),
      sha256: typeof action.payload.sha256 === "string" && action.payload.sha256 ? action.payload.sha256 : null
    };
    admittedAttachments = [...admittedAttachments, rec];
  }
  if (action.type === "GUARD_BLOCKED") {
    guardDenials += 1;
    const code = typeof action.payload.code === "string" ? action.payload.code : "";
    if (code) {
      guardCodes = uniqueSortedPush(guardCodes, code);
    }
  }
  return {
    replayedThroughSeq,
    totalActions,
    lastPacketId,
    packets,
    verifiedQuotesUnscoped,
    driftFlagsUnscoped,
    verifiedMissions,
    admittedAttachments,
    guardDenials,
    guardCodes
  };
}
function foldEnvelopes(envelopes, seed = initialMorgueState()) {
  let state = seed;
  for (const env of envelopes) {
    state = morgueReducer(state, env.action);
  }
  return state;
}
function projectPacketCompliance(state, packetId) {
  const resolvedPid = packetId && packetId.trim() ? packetId.trim() : state.lastPacketId;
  const slice = resolvedPid ? state.packets[resolvedPid] : void 0;
  const humanBlocks = [];
  const agentBlocks = [];
  if (slice) {
    for (const [bid, owner] of Object.entries(slice.blockOwners)) {
      if (owner === "human") humanBlocks.push(bid);
      else agentBlocks.push(bid);
    }
  }
  humanBlocks.sort();
  agentBlocks.sort();
  const humanAcceptedProposalBlocks = slice ? [...slice.humanAcceptedProposalBlocks].sort() : [];
  const totalBlocks = humanBlocks.length + agentBlocks.length;
  const humanAuthoredRatio = totalBlocks > 0 ? Math.round(humanBlocks.length / totalBlocks * 1e4) / 1e4 : 0;
  let staged = 0;
  let acceptedByHuman = 0;
  let rejectedByHuman = 0;
  let pending = 0;
  if (slice) {
    for (const p of Object.values(slice.proposals)) {
      staged += 1;
      if (p.status === "accepted") acceptedByHuman += 1;
      else if (p.status === "rejected") rejectedByHuman += 1;
      else pending += 1;
    }
  }
  let annAdded = 0;
  let annApprovedByHuman = 0;
  let annOpen = 0;
  if (slice) {
    for (const a of Object.values(slice.annotations)) {
      annAdded += 1;
      if (a.status === "open") annOpen += 1;
      else if (a.approvedByHuman) annApprovedByHuman += 1;
    }
  }
  return {
    packetId: slice ? slice.packetId : resolvedPid ?? null,
    title: slice ? slice.title : "Untitled Course Ledger",
    latestRev: slice ? slice.latestRev : 0,
    colophonPolicy: slice ? slice.colophonPolicy : "off",
    replayedThroughSeq: state.replayedThroughSeq,
    actionCount: slice ? slice.actionCount : state.totalActions,
    authorship: {
      humanBlocks,
      humanEditedBlocks: humanBlocks,
      humanAcceptedProposalBlocks,
      agentBlocks,
      humanAuthoredRatio
    },
    proposalGate: {
      staged,
      acceptedByHuman,
      rejectedByHuman,
      pending
    },
    editorialReview: {
      added: annAdded,
      approvedByHuman: annApprovedByHuman,
      open: annOpen
    },
    sourceProvenance: {
      verifiedQuotes: (slice ? slice.verifiedQuotes : 0) + state.verifiedQuotesUnscoped,
      adaptedQuotes: slice ? slice.adaptedQuotes : 0,
      driftFlags: (slice ? slice.driftFlags : 0) + state.driftFlagsUnscoped,
      verifiedMissions: [...state.verifiedMissions],
      admittedAttachments: [...state.admittedAttachments]
    },
    safetyShield: {
      guardDenials: state.guardDenials,
      codes: [...state.guardCodes]
    },
    exports: slice ? [...slice.exports] : []
  };
}
function replayLedger(envelopes, opts) {
  const upToSeq = typeof opts?.upToSeq === "number" && Number.isFinite(opts.upToSeq) ? Math.floor(opts.upToSeq) : void 0;
  const upToRev = typeof opts?.upToRev === "number" && Number.isFinite(opts.upToRev) ? Math.floor(opts.upToRev) : void 0;
  const targetPid = opts?.packetId?.trim() || void 0;
  const filtered = envelopes.filter((env) => {
    if (upToSeq !== void 0 && env.action.seq > upToSeq) return false;
    if (upToRev !== void 0) {
      const evPid = env.action.ref.packetId;
      const evRev = typeof env.action.ref.rev === "number" ? env.action.ref.rev : typeof env.action.payload.rev === "number" ? env.action.payload.rev : void 0;
      if ((!targetPid || evPid === targetPid) && evRev !== void 0 && evRev > upToRev) {
        return false;
      }
    }
    return true;
  });
  const finalState = foldEnvelopes(filtered, initialMorgueState());
  return projectPacketCompliance(finalState, targetPid);
}

// src/core/certificate.ts
function colophonLabel(policy, locale) {
  if (locale === "de") {
    switch (policy) {
      case "eu-ai-reviewed":
        return "EU AI Act: KI-gest\xFCtzt erstellt & redaktionell gepr\xFCft (`eu-ai-reviewed`)";
      case "eu-ai-draft":
        return "EU AI Act: Ungepr\xFCfter KI-Entwurf (`eu-ai-draft`)";
      case "custom":
        return "Benutzerdefinierter Kolophon-Hinweis (`custom`)";
      case "off":
        return "Deaktiviert (`off`)";
    }
  }
  switch (policy) {
    case "eu-ai-reviewed":
      return "EU AI Act: AI-assisted & human-reviewed (`eu-ai-reviewed`)";
    case "eu-ai-draft":
      return "EU AI Act: Unreviewed AI draft (`eu-ai-draft`)";
    case "custom":
      return "Custom colophon disclosure (`custom`)";
    case "off":
      return "Disabled (`off`)";
  }
}
function formatBlockList(ids) {
  return ids.length > 0 ? ids.map((b) => `\`${b}\``).join(", ") : "\u2014";
}
function formatCertificateMarkdown(input, locale = "de") {
  const { generatedAt, course, chain, projection } = input;
  const pct = Math.round(projection.authorship.humanAuthoredRatio * 100);
  const isDe = locale === "de";
  const humanEdited = projection.authorship.humanEditedBlocks ?? projection.authorship.humanBlocks;
  const acceptedProps = projection.authorship.humanAcceptedProposalBlocks ?? [];
  const adaptedQuotes = projection.sourceProvenance.adaptedQuotes ?? 0;
  const lines = [];
  if (isDe) {
    lines.push(`# Bearbeitungs- und Herkunftsprotokoll (Lokales Redaktionsjournal)`);
    lines.push("");
    lines.push(`- **Kurs / Arbeitsbereich:** \`${course}\``);
    lines.push(
      `- **Dokument-Mappe:** ${projection.title} (\`${projection.packetId ?? "\u2014"}\`, Revision \`r${projection.latestRev}\`)`
    );
    lines.push(`- **Ausgestellt am (UTC):** \`${generatedAt}\``);
    lines.push(
      `- **Pr\xFCfsummenkette (lokal):** ${chain.ok ? `KONSISTENT (${chain.entryCount} Eintr\xE4ge, Kopf-Pr\xFCfsumme \`${chain.headSha256}\`)` : `FEHLERHAFT ab Eintrag #${chain.brokenAtSeq} (${chain.reason})`} \u2014 pr\xFCft lokale Log-Konsistenz, keine externe Beglaubigung.`
    );
    lines.push(`- **Transparenz-Kolophon (EU AI Act Art. 50):** ${colophonLabel(projection.colophonPolicy, "de")}`);
    lines.push("");
    lines.push("## 1. Urheberschaft & Menschliche Freigabe");
    lines.push(
      `- **Zuletzt menschlich bearbeitete Bl\xF6cke (${humanEdited.length}):** ${formatBlockList(humanEdited)}`
    );
    lines.push(
      `- **Vom Menschen freigegebene KI-Vorschl\xE4ge (${acceptedProps.length}):** ${formatBlockList(acceptedProps)}`
    );
    lines.push(
      `- **KI-generierte Bl\xF6cke (${projection.authorship.agentBlocks.length}):** ${formatBlockList(projection.authorship.agentBlocks)}`
    );
    lines.push(`- **Anteil zuletzt menschlich bearbeiteter Bl\xF6cke:** \`${pct}%\``);
    lines.push(
      `- **Vorschlagsschranke (Proposal Gate):** \`${projection.proposalGate.staged}\` gestellt \xB7 \`${projection.proposalGate.acceptedByHuman}\` menschlich angenommen \xB7 \`${projection.proposalGate.rejectedByHuman}\` abgelehnt \xB7 \`${projection.proposalGate.pending}\` offen`
    );
    lines.push(
      `- **Lektoratsnotizen (Margin Review):** \`${projection.editorialReview.added}\` angelegt \xB7 \`${projection.editorialReview.approvedByHuman}\` menschlich abgehakt \xB7 \`${projection.editorialReview.open}\` offen`
    );
    lines.push("");
    lines.push("## 2. Quellen-, Medien- & Schutzpr\xFCfung");
    lines.push(
      `- **Kryptographische Zitatpr\xFCfungen (Fundus SHA-256):** \`${projection.sourceProvenance.verifiedQuotes}\` exakt/excerpt best\xE4tigt \xB7 \`${adaptedQuotes}\` angepasst/paraphrasiert \xB7 \`${projection.sourceProvenance.driftFlags}\` Abweichungshinweise`
    );
    lines.push(
      `- **Gepr\xFCfte Web-Recherchen:** ${projection.sourceProvenance.verifiedMissions.length > 0 ? projection.sourceProvenance.verifiedMissions.map((m) => `\`${m}\``).join(", ") : "\u2014"}`
    );
    lines.push(
      `- **Aufgenommene Nutzerdateien:** \`${projection.sourceProvenance.admittedAttachments.length}\``
    );
    lines.push(
      `- **Regisseur-Schutzschranke:** \`${projection.safetyShield.guardDenials}\` blockierte Eingriffe${projection.safetyShield.codes.length > 0 ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(", ")})` : ""}`
    );
    lines.push("");
    lines.push("## 3. Exportierte Ausgabedateien (SHA-256)");
    if (projection.exports.length === 0) {
      lines.push("_Noch keine Dateiexporte in diesem Revisionslauf protokolliert._");
    } else {
      lines.push("| Nr. | Format | Datei | Revision | Freigabe-Gate | Datei-SHA-256 |");
      lines.push("|---:|---|---|---:|---|---|");
      for (const ex of projection.exports) {
        lines.push(
          `| \`#${ex.seq}\` | \`${ex.format.toUpperCase()}\` | \`${ex.path}\` | \`r${ex.revAtExport}\` | ${ex.cleanReviewGate ? "\u2713 Gepr\xFCft" : "\u26A0 Entwurf / ungepr\xFCft"} | \`${ex.fileSha256 || "\u2014"}\` |`
        );
      }
    }
  } else {
    lines.push(`# Editorial Activity & Provenance Log (Local Course Journal)`);
    lines.push("");
    lines.push(`- **Course Workspace:** \`${course}\``);
    lines.push(
      `- **Document Packet:** ${projection.title} (\`${projection.packetId ?? "\u2014"}\`, rev \`r${projection.latestRev}\`)`
    );
    lines.push(`- **Issued At (UTC):** \`${generatedAt}\``);
    lines.push(
      `- **Local Checksum Chain:** ${chain.ok ? `CONSISTENT (${chain.entryCount} entries, head checksum \`${chain.headSha256}\`)` : `BROKEN at seq #${chain.brokenAtSeq} (${chain.reason})`} \u2014 verifies local log consistency, not external notarization.`
    );
    lines.push(`- **EU AI Act Art. 50 Colophon Policy:** ${colophonLabel(projection.colophonPolicy, "en")}`);
    lines.push("");
    lines.push("## 1. Authorship & Human Oversight");
    lines.push(
      `- **Blocks last edited by human (${humanEdited.length}):** ${formatBlockList(humanEdited)}`
    );
    lines.push(
      `- **Human-accepted AI proposals (${acceptedProps.length}):** ${formatBlockList(acceptedProps)}`
    );
    lines.push(
      `- **Agent-Authored Blocks (${projection.authorship.agentBlocks.length}):** ${formatBlockList(projection.authorship.agentBlocks)}`
    );
    lines.push(`- **Last-Edited-by-Human Ratio:** \`${pct}%\``);
    lines.push(
      `- **Proposal Gate:** \`${projection.proposalGate.staged}\` staged \xB7 \`${projection.proposalGate.acceptedByHuman}\` accepted by human \xB7 \`${projection.proposalGate.rejectedByHuman}\` rejected \xB7 \`${projection.proposalGate.pending}\` pending`
    );
    lines.push(
      `- **Editorial Margin Review:** \`${projection.editorialReview.added}\` added \xB7 \`${projection.editorialReview.approvedByHuman}\` approved by human \xB7 \`${projection.editorialReview.open}\` open`
    );
    lines.push("");
    lines.push("## 2. Source Provenance & Safety Shield");
    lines.push(
      `- **Fundus SHA-256 Quote Checks:** \`${projection.sourceProvenance.verifiedQuotes}\` exact/excerpt verified \xB7 \`${adaptedQuotes}\` adapted/paraphrased \xB7 \`${projection.sourceProvenance.driftFlags}\` drift flags`
    );
    lines.push(
      `- **Verified Web Missions:** ${projection.sourceProvenance.verifiedMissions.length > 0 ? projection.sourceProvenance.verifiedMissions.map((m) => `\`${m}\``).join(", ") : "\u2014"}`
    );
    lines.push(
      `- **Admitted User Attachments:** \`${projection.sourceProvenance.admittedAttachments.length}\``
    );
    lines.push(
      `- **Regisseur Safety Shield:** \`${projection.safetyShield.guardDenials}\` guard blocks${projection.safetyShield.codes.length > 0 ? ` (${projection.safetyShield.codes.map((c) => `\`${c}\``).join(", ")})` : ""}`
    );
    lines.push("");
    lines.push("## 3. Exported Deliverables (SHA-256)");
    if (projection.exports.length === 0) {
      lines.push("_No exported deliverable files recorded yet._");
    } else {
      lines.push("| Seq | Format | Path | Rev | Review Gate | File SHA-256 |");
      lines.push("|---:|---|---|---:|---|---|");
      for (const ex of projection.exports) {
        lines.push(
          `| \`#${ex.seq}\` | \`${ex.format.toUpperCase()}\` | \`${ex.path}\` | \`r${ex.revAtExport}\` | ${ex.cleanReviewGate ? "\u2713 Reviewed" : "\u26A0 Draft / unreviewed"} | \`${ex.fileSha256 || "\u2014"}\` |`
        );
      }
    }
  }
  lines.push("");
  return lines.join("\n");
}
function buildAuditCertificate(input) {
  const safe = resolveSafeMorgueCwd(input.cwd);
  const course = sanitizeCourseSlug(input.cwd);
  const ledgerPath = safe.ok ? ".dsh/morgue/ledger.jsonl" : "";
  const chain = input.chainOverride ?? verifyLedgerChain(input.envelopes);
  const projection = replayLedger(input.envelopes, input.opts);
  const locale = input.opts?.locale ?? "de";
  const generatedAt = input.opts?.now ?? (/* @__PURE__ */ new Date()).toISOString();
  const markdown = formatCertificateMarkdown(
    {
      generatedAt,
      course,
      chain,
      projection
    },
    locale
  );
  return {
    schemaVersion: "morgue-certificate/v1",
    generatedAt,
    course,
    ledgerPath,
    chain,
    projection,
    markdown
  };
}

// src/core/index.ts
function probeHealth() {
  return {
    ok: true,
    plugin: PLUGIN,
    version: VERSION,
    recoveredTornCount: getRecoveredTornCount()
  };
}

// src/host/httpDispatch.ts
import { URL } from "node:url";
function parseUrl(req) {
  const host = req.headers.host ?? "127.0.0.1";
  return new URL(req.url ?? "/", `http://${host}`);
}
function parseOptionalInt(raw, min) {
  if (raw === null || raw.trim() === "") return void 0;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min) return void 0;
  return n;
}
function statusForPathCode(code) {
  switch (code) {
    case "MORGUE_CWD_NOT_FOUND":
      return 404;
    case "MORGUE_CWD_OUTSIDE_ALLOWED_ROOTS":
    case "MORGUE_FORBIDDEN_CWD":
    case "MORGUE_SYMLINK_REJECTED":
      return 403;
    default:
      return 400;
  }
}
function createMorgueHttpHandlers(deps) {
  function validateQueryCwd(url) {
    const rawCwd = url.searchParams.get("cwd");
    const allowedRoots = deps.getAllowedRoots?.();
    return resolveSafeMorgueCwd(rawCwd, {
      mustExistDir: true,
      ...allowedRoots && allowedRoots.length > 0 ? { allowedRoots } : {}
    });
  }
  function handleHealth(req, res) {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, code: "MORGUE_METHOD_NOT_ALLOWED", message: "GET required" });
      return;
    }
    const obs = deps.getObserverHealth?.() ?? { observerErrors: 0, lastObserverError: null };
    const enabled = deps.service.isEnabled?.() ?? true;
    sendJson(res, 200, { ...probeHealth(), enabled, ...obs });
  }
  async function handleMode(req, res) {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false, code: "MORGUE_METHOD_NOT_ALLOWED", message: "POST required" });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req, { maxBytes: 16 * 1024 });
    } catch (err) {
      if (err instanceof JsonBodyError) {
        sendJson(res, err.statusCode, { ok: false, code: err.code, message: err.message });
        return;
      }
      sendJson(res, 400, { ok: false, code: "MORGUE_INVALID_JSON", message: "Invalid JSON body" });
      return;
    }
    if (typeof body.enabled !== "boolean") {
      sendJson(res, 400, {
        ok: false,
        code: "MORGUE_INVALID_MODE",
        message: 'Field "enabled" (boolean) is required'
      });
      return;
    }
    const enabled = deps.service.setEnabled ? deps.service.setEnabled(body.enabled) : body.enabled;
    sendJson(res, 200, { ok: true, enabled });
  }
  function handleReplay(req, res) {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, code: "MORGUE_METHOD_NOT_ALLOWED", message: "GET required" });
      return;
    }
    const url = parseUrl(req);
    const safe = validateQueryCwd(url);
    if (!safe.ok) {
      sendJson(res, statusForPathCode(safe.code), {
        ok: false,
        code: safe.code,
        message: safe.message
      });
      return;
    }
    const packetId = url.searchParams.get("packetId")?.trim() || void 0;
    const upToSeq = parseOptionalInt(url.searchParams.get("upToSeq"), 1);
    const upToRev = parseOptionalInt(url.searchParams.get("upToRev"), 0);
    const loaded = readLedgerFromDisk(safe.cwd, { mustExistDir: true });
    if (!loaded.ok) {
      sendJson(res, 200, {
        ok: false,
        course: sanitizeCourseSlug(safe.cwd),
        chain: {
          ok: false,
          entryCount: loaded.entryCount,
          brokenAtSeq: loaded.brokenAtSeq,
          reason: loaded.reason
        },
        projection: replayLedger([], { packetId, upToSeq, upToRev })
      });
      return;
    }
    const chain = verifyLedgerChain(loaded.envelopes);
    const projection = replayLedger(loaded.envelopes, { packetId, upToSeq, upToRev });
    sendJson(res, 200, {
      ok: chain.ok,
      course: sanitizeCourseSlug(safe.cwd),
      chain,
      projection
    });
  }
  function handleCertificate(req, res) {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, code: "MORGUE_METHOD_NOT_ALLOWED", message: "GET required" });
      return;
    }
    const url = parseUrl(req);
    const safe = validateQueryCwd(url);
    if (!safe.ok) {
      sendJson(res, statusForPathCode(safe.code), {
        ok: false,
        code: safe.code,
        message: safe.message
      });
      return;
    }
    const packetId = url.searchParams.get("packetId")?.trim() || void 0;
    const upToSeq = parseOptionalInt(url.searchParams.get("upToSeq"), 1);
    const upToRev = parseOptionalInt(url.searchParams.get("upToRev"), 0);
    const localeParam = url.searchParams.get("locale");
    const locale = localeParam === "en" ? "en" : "de";
    const format = url.searchParams.get("format")?.toLowerCase() ?? "json";
    const loaded = readLedgerFromDisk(safe.cwd, { mustExistDir: true });
    const chain = loaded.ok ? verifyLedgerChain(loaded.envelopes) : {
      ok: false,
      entryCount: loaded.entryCount,
      brokenAtSeq: loaded.brokenAtSeq,
      reason: loaded.reason
    };
    const certificate = buildAuditCertificate({
      cwd: safe.cwd,
      envelopes: loaded.ok ? loaded.envelopes : [],
      chainOverride: chain,
      opts: { packetId, upToSeq, upToRev, locale }
    });
    if (format === "markdown" || format === "md") {
      const safeFile = `${certificate.course.replace(/[^A-Za-z0-9._-]/g, "_")}-audit-certificate.md`;
      res.writeHead(200, {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `inline; filename="${safeFile}"`,
        "cache-control": "no-store"
      });
      res.end(certificate.markdown);
      return;
    }
    sendJson(res, 200, {
      ok: certificate.chain.ok,
      certificate
    });
  }
  return Object.freeze({
    routes: API_ROUTES,
    handleHealth,
    handleMode,
    handleReplay,
    handleCertificate
  });
}

// src/host/observers.ts
function extractExecContext(exec, args) {
  const argCwd = typeof args.cwd === "string" && args.cwd.trim() ? args.cwd.trim() : void 0;
  const hdrCwd = exec?.agent?.session?.header?.cwd;
  const sessCwd = typeof hdrCwd === "string" && hdrCwd.trim() ? hdrCwd.trim() : void 0;
  const cwd = sessCwd ?? argCwd ?? null;
  const rawSid = exec?.agent?.sessionId ?? exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id;
  const sessionId = typeof rawSid === "string" && rawSid.trim() ? rawSid.trim() : void 0;
  const rawTurn = typeof exec?.turn === "number" ? exec.turn : typeof exec?.agent?.turn === "number" ? exec.agent.turn : void 0;
  const turn = typeof rawTurn === "number" && Number.isInteger(rawTurn) ? rawTurn : void 0;
  return { cwd, sessionId, turn };
}
function flattenInlineText(inlines) {
  if (!Array.isArray(inlines)) return "";
  let out = "";
  for (const node of inlines) {
    if (!node || typeof node !== "object") continue;
    switch (node.t) {
      case "text":
      case "code":
      case "math":
        out += typeof node.v === "string" ? node.v : "";
        break;
      case "strong":
      case "emph":
        out += flattenInlineText(node.c);
        break;
      case "cloze":
        out += typeof node.hint === "string" ? node.hint : "";
        break;
      case "newline":
        out += "\n";
        break;
      default:
        break;
    }
  }
  return out;
}
function registerGlobalListener(ctx, event, listener) {
  if (typeof ctx.on !== "function") return () => {
  };
  try {
    return ctx.on(event, listener, { global: true });
  } catch {
    return ctx.on(event, listener);
  }
}
function parseBatchRemoveIds(rawOps) {
  let list = [];
  if (Array.isArray(rawOps)) {
    list = rawOps;
  } else if (typeof rawOps === "string" && rawOps.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(rawOps);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  const removed = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const obj = item;
    if (obj.op === "remove" && typeof obj.blockId === "string" && obj.blockId.trim()) {
      removed.push(obj.blockId.trim());
    }
  }
  return removed;
}
function partitionBlockOutlinesByOrigin(blocksBySheet) {
  const humanIds = [];
  const agentIds = [];
  if (!blocksBySheet || typeof blocksBySheet !== "object" || Array.isArray(blocksBySheet)) {
    return { humanIds, agentIds };
  }
  for (const sheetBlocks of Object.values(blocksBySheet)) {
    if (!Array.isArray(sheetBlocks)) continue;
    for (const rawBlock of sheetBlocks) {
      if (!rawBlock || typeof rawBlock !== "object") continue;
      const b = rawBlock;
      if (typeof b.id !== "string" || !b.id.trim()) continue;
      if (b.origin === "human") humanIds.push(b.id.trim());
      else agentIds.push(b.id.trim());
    }
  }
  return { humanIds, agentIds };
}
function installMorgueObservers(ctx, deps) {
  const seenQuoteChecks = /* @__PURE__ */ new Map();
  const seenPreflightDrift = /* @__PURE__ */ new Map();
  const seenVerifiedMissions = /* @__PURE__ */ new Map();
  const seenBlockCommits = /* @__PURE__ */ new Map();
  const getDedupeSet = (map, key) => {
    let set = map.get(key);
    if (!set) {
      if (map.size >= 64) {
        const oldest = map.keys().next().value;
        if (oldest !== void 0) map.delete(oldest);
      }
      set = /* @__PURE__ */ new Set();
      map.set(key, set);
    }
    return set;
  };
  const verifyPacketQuotes = (cwd, packetId, rev, sessionId, turn) => {
    try {
      const galley = deps.getGalley();
      const fundus = deps.getFundus();
      if (!galley?.getStore || !fundus?.verifyQuote) return;
      const packet = galley.getStore(cwd)?.load?.(packetId);
      if (!packet) return;
      const seen = getDedupeSet(seenQuoteChecks, cwd);
      for (const sid of packet.sheetOrder) {
        const sheet = packet.sheets[sid];
        if (!sheet) continue;
        for (const block of sheet.blocks) {
          if (!block.provenance) continue;
          const provSourceId = String(block.provenance.sourceId ?? "").trim();
          if (provSourceId.startsWith("src-") && block.type !== "source_text" && typeof fundus.read === "function") {
            try {
              const meta = fundus.read({ id: provSourceId });
              if (meta?.ok && meta.kind === "media") continue;
            } catch {
            }
          }
          const sig = `${packetId}:${block.id}:${block.hash}:${block.provenance.sourceId}:${block.provenance.quoteSha256 ?? ""}:${block.provenance.mode ?? "verbatim"}`;
          if (seen.has(sig)) continue;
          seen.add(sig);
          const text = flattenInlineText(block.body);
          const res = fundus.verifyQuote({ text, provenance: block.provenance });
          if (res.code === "NON_FUNDUS_ID") continue;
          if (res.ok) {
            deps.service.record(cwd, {
              type: "QUOTE_VERIFIED",
              actor: "system",
              ref: {
                sessionId,
                turn,
                packetId,
                rev: rev ?? packet.rev,
                sheetId: sid,
                blockId: block.id,
                sourceId: block.provenance.sourceId
              },
              payload: {
                code: res.code,
                quoteSha256: res.canonicalSha256,
                mode: block.provenance.mode ?? "verbatim"
              }
            });
          } else {
            deps.service.record(cwd, {
              type: "QUOTE_DRIFT_FLAGGED",
              actor: "system",
              ref: {
                sessionId,
                turn,
                packetId,
                rev: rev ?? packet.rev,
                sheetId: sid,
                blockId: block.id,
                sourceId: block.provenance.sourceId
              },
              payload: {
                code: res.code,
                actualSha256: res.canonicalSha256,
                expectedSha256: res.expectedSha256 ?? null
              }
            });
          }
        }
      }
    } catch {
    }
  };
  const recordPreflightDriftWarnings = (cwd, packetId, rev, warnings, sessionId, turn) => {
    if (!Array.isArray(warnings)) return;
    const quoteSet = getDedupeSet(seenQuoteChecks, cwd);
    const preflightSet = getDedupeSet(seenPreflightDrift, cwd);
    for (const rawW of warnings) {
      if (!rawW || typeof rawW !== "object") continue;
      const w = rawW;
      const code = typeof w.code === "string" ? w.code : "";
      if (code !== "FUNDUS_QUOTE_DRIFT" && code !== "FUNDUS_HASH_MISMATCH" && code !== "FUNDUS_UNKNOWN_SOURCE") {
        continue;
      }
      const blockId = typeof w.blockId === "string" ? w.blockId : void 0;
      if (blockId && [...quoteSet].some((k) => k.startsWith(`${packetId}:${blockId}:`))) {
        continue;
      }
      const pKey = `${packetId}:${rev ?? 0}:${blockId ?? ""}:${code}`;
      if (preflightSet.has(pKey)) continue;
      preflightSet.add(pKey);
      deps.service.record(cwd, {
        type: "QUOTE_DRIFT_FLAGGED",
        actor: "system",
        ref: {
          sessionId,
          turn,
          packetId,
          rev,
          sheetId: typeof w.sheetId === "string" ? w.sheetId : void 0,
          blockId
        },
        payload: { code }
      });
    }
  };
  const recordExportReceipt = (input) => {
    const preflightErrors = Array.isArray(input.preflightWarnings) ? input.preflightWarnings.filter(
      (w) => w && typeof w === "object" && w.severity === "error"
    ).length : 0;
    const filesList = Array.isArray(input.files) ? input.files : [];
    if (filesList.length > 0) {
      for (const rawFile of filesList) {
        if (!rawFile || typeof rawFile !== "object") continue;
        const f = rawFile;
        deps.service.record(input.cwd, {
          type: "DOCUMENT_EXPORTED",
          actor: input.actor,
          ref: {
            sessionId: input.sessionId,
            turn: input.turn,
            packetId: input.packetId,
            rev: input.rev,
            sheetId: typeof f.sheetId === "string" ? f.sheetId : void 0
          },
          payload: {
            format: typeof f.format === "string" ? f.format : input.format,
            path: typeof f.path === "string" ? f.path : `galley-exports/export.${input.format}`,
            fileSha256: typeof f.sha256 === "string" ? f.sha256 : "",
            sizeBytes: typeof f.sizeBytes === "number" ? f.sizeBytes : null,
            pages: typeof f.pages === "number" ? f.pages : null,
            ...input.colophon !== void 0 ? { colophonAtExport: input.colophon } : {},
            preflightErrors,
            forced: Boolean(input.forced)
          }
        });
      }
    } else {
      deps.service.record(input.cwd, {
        type: "DOCUMENT_EXPORTED",
        actor: input.actor,
        ref: {
          sessionId: input.sessionId,
          turn: input.turn,
          packetId: input.packetId,
          rev: input.rev
        },
        payload: {
          format: input.format,
          path: `in-memory.${input.format}`,
          fileSha256: "",
          ...input.colophon !== void 0 ? { colophonAtExport: input.colophon } : {},
          preflightErrors,
          forced: Boolean(input.forced)
        }
      });
    }
  };
  const disposeToolsResult = registerGlobalListener(
    ctx,
    "tools/result",
    (exec, result) => {
      try {
        if (!exec || !exec.name) return;
        const args = exec.arguments && typeof exec.arguments === "object" && !Array.isArray(exec.arguments) ? exec.arguments : {};
        const { cwd, sessionId, turn } = extractExecContext(exec, args);
        if (!cwd) return;
        deps.noteObservedCwd?.(cwd);
        const val = result?.value && typeof result.value === "object" && !Array.isArray(result.value) ? result.value : null;
        if (!val) return;
        const toolName = exec.name;
        const resolvePid = () => {
          if (typeof val.packetId === "string" && val.packetId) return val.packetId;
          if (typeof args.packetId === "string" && args.packetId) return args.packetId;
          if (sessionId) {
            return deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? void 0;
          }
          return void 0;
        };
        if (val.ok === false) {
          if (toolName === "galley_export" && val.code === "GALLEY_EXPORT_BLOCKED_BY_PREFLIGHT" && Array.isArray(val.preflightWarnings)) {
            const pid = resolvePid();
            if (pid) {
              const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid);
              recordPreflightDriftWarnings(cwd, pid, pkt?.rev, val.preflightWarnings, sessionId, turn);
            }
          }
          return;
        }
        if (result?.isError || val.ok !== true) return;
        if (toolName === "galley_open") {
          const pid = typeof val.packetId === "string" ? val.packetId : "";
          if (!pid) return;
          const rev = typeof val.rev === "number" ? val.rev : 0;
          const { humanIds, agentIds } = partitionBlockOutlinesByOrigin(val.blocks);
          deps.service.record(cwd, {
            type: "PACKET_OPENED",
            actor: "agent",
            ref: { sessionId, turn, packetId: pid, rev },
            payload: {
              title: typeof val.title === "string" ? val.title : "Document",
              template: typeof val.template === "string" ? val.template : "generic",
              colophon: val.colophon === void 0 ? "off" : val.colophon,
              humanBlockIds: humanIds.join(","),
              agentBlockIds: agentIds.join(","),
              switchedExisting: args.id !== void 0
            }
          });
          if (args.id !== void 0 && args.colophon !== void 0) {
            deps.service.record(cwd, {
              type: "COLOPHON_UPDATED",
              actor: "agent",
              ref: { sessionId, turn, packetId: pid, rev },
              payload: {
                colophon: val.colophon === void 0 ? "off" : val.colophon
              }
            });
          }
          verifyPacketQuotes(cwd, pid, rev, sessionId, turn);
          return;
        }
        if (toolName === "galley_edit_block") {
          const pid = resolvePid();
          if (!pid) return;
          const rev = typeof val.rev === "number" ? val.rev : void 0;
          const sheetId = typeof val.sheetId === "string" ? val.sheetId : void 0;
          const op = typeof args.op === "string" ? args.op : "patch";
          if (op === "packet-update") {
            if (args.colophon !== void 0) {
              deps.service.record(cwd, {
                type: "COLOPHON_UPDATED",
                actor: "agent",
                ref: { sessionId, turn, packetId: pid, rev, sheetId },
                payload: {
                  colophon: val.colophon === void 0 ? "off" : val.colophon,
                  ...typeof val.title === "string" ? { title: val.title } : {}
                }
              });
            } else {
              deps.service.record(cwd, {
                type: "PACKET_UPDATED",
                actor: "agent",
                ref: { sessionId, turn, packetId: pid, rev, sheetId },
                payload: {
                  ...typeof val.title === "string" ? { title: val.title } : {},
                  ...typeof val.locale === "string" ? { locale: val.locale } : {}
                }
              });
            }
            return;
          }
          if (op === "sheet-add" || op === "sheet-update" || op === "sheet-remove") {
            deps.service.record(cwd, {
              type: "SHEET_UPDATED",
              actor: "agent",
              ref: { sessionId, turn, packetId: pid, rev, sheetId },
              payload: {
                op,
                ...typeof val.title === "string" ? { title: val.title } : {}
              }
            });
            return;
          }
          if (op === "batch") {
            const committedIds = Array.isArray(val.blocks) ? val.blocks.map(
              (b) => b && typeof b === "object" && typeof b.id === "string" ? b.id : ""
            ).filter(Boolean) : [];
            const removedIds = parseBatchRemoveIds(args.ops);
            const appliedCount = typeof val.appliedCount === "number" ? val.appliedCount : committedIds.length;
            if (appliedCount > 0 || committedIds.length > 0 || removedIds.length > 0) {
              deps.service.record(cwd, {
                type: "BLOCK_COMMITTED",
                actor: "agent",
                ref: {
                  sessionId,
                  turn,
                  packetId: pid,
                  rev,
                  sheetId,
                  blockId: committedIds[committedIds.length - 1]
                },
                payload: {
                  op: "batch",
                  committedBlockIds: committedIds.join(","),
                  removedBlockIds: removedIds.join(","),
                  appliedCount
                }
              });
            }
          } else if ((op === "insert" || op === "patch" || op === "move" || op === "remove") && val.applied === true) {
            const blockObj = val.block && typeof val.block === "object" ? val.block : null;
            const blockId = typeof blockObj?.id === "string" && blockObj.id || typeof args.blockId === "string" && args.blockId || void 0;
            deps.service.record(cwd, {
              type: "BLOCK_COMMITTED",
              actor: "agent",
              ref: { sessionId, turn, packetId: pid, rev, sheetId, blockId },
              payload: {
                op,
                ...typeof blockObj?.type === "string" ? { blockType: blockObj.type } : {}
              }
            });
          }
          const rawProposals = Array.isArray(val.proposals) ? val.proposals : val.proposal && typeof val.proposal === "object" ? [val.proposal] : [];
          for (const rawProp of rawProposals) {
            if (!rawProp || typeof rawProp !== "object") continue;
            const p = rawProp;
            if (typeof p.id !== "string" || !p.id) continue;
            deps.service.record(cwd, {
              type: "PROPOSAL_STAGED",
              actor: "agent",
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                sheetId,
                proposalId: p.id,
                blockId: typeof p.targetBlockId === "string" ? p.targetBlockId : void 0
              },
              payload: {
                op: typeof p.op === "string" ? p.op : op
              }
            });
          }
          verifyPacketQuotes(cwd, pid, rev, sessionId, turn);
          return;
        }
        if (toolName === "galley_annotate") {
          const pid = resolvePid();
          if (!pid) return;
          const action = typeof args.action === "string" ? args.action : "";
          const blockId = typeof args.blockId === "string" ? args.blockId : void 0;
          const created = val.created && typeof val.created === "object" ? val.created : null;
          const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid);
          const rev = typeof created?.createdAtRev === "number" ? created.createdAtRev : pkt?.rev;
          if (action === "add") {
            deps.service.record(cwd, {
              type: "ANNOTATION_ADDED",
              actor: "agent",
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof created?.id === "string" ? created.id : void 0
              },
              payload: {}
            });
          } else if (action === "resolve") {
            deps.service.record(cwd, {
              type: "ANNOTATION_APPROVED",
              actor: "agent",
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof args.annotationId === "string" ? args.annotationId : void 0
              },
              payload: {}
            });
          } else if (action === "unresolve") {
            deps.service.record(cwd, {
              type: "ANNOTATION_REOPENED",
              actor: "agent",
              ref: {
                sessionId,
                turn,
                packetId: pid,
                rev,
                blockId,
                annotationId: typeof args.annotationId === "string" ? args.annotationId : void 0
              },
              payload: {}
            });
          }
          return;
        }
        if (toolName === "galley_status") {
          const pid = resolvePid();
          if (pid) {
            const rev = typeof val.rev === "number" ? val.rev : void 0;
            verifyPacketQuotes(cwd, pid, rev, sessionId, turn);
            recordPreflightDriftWarnings(cwd, pid, rev, val.preflightWarnings ?? val.preflight, sessionId, turn);
          }
          return;
        }
        if (toolName === "galley_export") {
          const pid = resolvePid();
          if (!pid) return;
          const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid);
          verifyPacketQuotes(cwd, pid, pkt?.rev, sessionId, turn);
          recordPreflightDriftWarnings(cwd, pid, pkt?.rev, val.preflightWarnings, sessionId, turn);
          recordExportReceipt({
            cwd,
            actor: "agent",
            packetId: pid,
            rev: pkt?.rev,
            colophon: pkt?.colophon,
            format: typeof val.format === "string" ? val.format : String(args.format ?? "pdf"),
            files: val.files,
            preflightWarnings: val.preflightWarnings,
            forced: false,
            sessionId,
            turn
          });
          return;
        }
        if (toolName === "mission_verify" || toolName === "mission_stop") {
          const mid = typeof val.mission_id === "string" ? val.mission_id.trim() : "";
          if (!mid) return;
          if (toolName === "mission_stop") {
            const claims = val.claims && typeof val.claims === "object" ? val.claims : null;
            if (claims?.ok !== true) return;
          }
          const seenMissions = getDedupeSet(seenVerifiedMissions, cwd);
          const citationsCount = Array.isArray(val.citations) ? val.citations.length : 0;
          const numbersCount = Array.isArray(val.numbers) ? val.numbers.length : 0;
          const mKey = `${mid}:${citationsCount}`;
          if (seenMissions.has(mKey)) return;
          seenMissions.add(mKey);
          deps.service.record(cwd, {
            type: "MISSION_VERIFIED",
            actor: "agent",
            ref: { sessionId, turn, missionId: mid },
            payload: {
              via: toolName,
              citations: citationsCount,
              numbers: numbersCount
            }
          });
          return;
        }
        if (toolName === "studio_call_tool") {
          const tailName = typeof args.name === "string" ? args.name : "";
          if (tailName === "fundus_stage_media" || tailName.startsWith("plates_")) {
            const stagedObj = val.staged && typeof val.staged === "object" ? val.staged : val;
            const pid = typeof stagedObj.packetId === "string" ? stagedObj.packetId : "";
            const insertedBlockId = typeof stagedObj.insertedBlockId === "string" ? stagedObj.insertedBlockId : "";
            if (pid && insertedBlockId) {
              const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(pid);
              const rev = pkt?.rev;
              const commitSet = getDedupeSet(seenBlockCommits, cwd);
              const commitKey = typeof rev === "number" ? `${pid}:${rev}:${insertedBlockId}` : null;
              if (!commitKey || !commitSet.has(commitKey)) {
                if (commitKey) commitSet.add(commitKey);
                const nestedArgs = args.args && typeof args.args === "object" ? args.args : {};
                deps.service.record(cwd, {
                  type: "BLOCK_COMMITTED",
                  actor: "agent",
                  ref: {
                    sessionId,
                    turn,
                    packetId: pid,
                    rev,
                    blockId: insertedBlockId,
                    sourceId: typeof nestedArgs.sourceId === "string" ? nestedArgs.sourceId : void 0
                  },
                  payload: {
                    op: "insert",
                    via: tailName
                  }
                });
              }
              verifyPacketQuotes(cwd, pid, rev, sessionId, turn);
            }
          }
        }
      } catch (err) {
        deps.onObserverError?.("tools/result", err);
      }
    }
  );
  const disposeAttachment = registerGlobalListener(
    ctx,
    "ivory:attachment-admitted",
    (ev) => {
      try {
        if (!ev || typeof ev !== "object") return;
        const cwd = typeof ev.cwd === "string" && ev.cwd.trim() ? ev.cwd.trim() : "";
        if (!cwd) return;
        deps.noteObservedCwd?.(cwd);
        deps.service.record(cwd, {
          ts: typeof ev.timestamp === "string" ? ev.timestamp : void 0,
          type: "ATTACHMENT_ADMITTED",
          actor: "human",
          ref: {
            sessionId: typeof ev.sessionId === "string" ? ev.sessionId : void 0,
            sourceId: typeof ev.sourceId === "string" ? ev.sourceId : void 0
          },
          payload: {
            attachmentId: typeof ev.attachmentId === "string" ? ev.attachmentId : "",
            filename: typeof ev.filename === "string" ? ev.filename : "attachment",
            kind: ev.kind === "image" ? "image" : "file",
            ok: ev.ok !== false,
            sha256: typeof ev.sha256 === "string" ? ev.sha256 : null,
            sourceKind: typeof ev.sourceKind === "string" ? ev.sourceKind : null,
            passageCount: typeof ev.passageCount === "number" ? ev.passageCount : null,
            deduplicated: ev.deduplicated === true,
            errorCode: typeof ev.errorCode === "string" ? ev.errorCode : null
          }
        });
      } catch (err) {
        deps.onObserverError?.("ivory:attachment-admitted", err);
      }
    }
  );
  const disposeGalleyHttp = registerGlobalListener(
    ctx,
    "ivory:galley-action",
    (ev) => {
      try {
        if (!ev || typeof ev !== "object") return;
        const cwd = typeof ev.cwd === "string" && ev.cwd.trim() ? ev.cwd.trim() : "";
        const kind = typeof ev.kind === "string" ? ev.kind : "";
        if (!cwd || !kind) return;
        deps.noteObservedCwd?.(cwd);
        const actor = ev.actor === "agent" ? "agent" : "human";
        const sessionId = typeof ev.sessionId === "string" ? ev.sessionId : void 0;
        const packetId = typeof ev.packetId === "string" ? ev.packetId : void 0;
        const rev = typeof ev.rev === "number" ? ev.rev : void 0;
        const sheetId = typeof ev.sheetId === "string" ? ev.sheetId : void 0;
        const blockId = typeof ev.blockId === "string" ? ev.blockId : void 0;
        switch (kind) {
          case "packet-opened": {
            const { humanIds, agentIds } = partitionBlockOutlinesByOrigin(ev.blocks);
            deps.service.record(cwd, {
              type: "PACKET_OPENED",
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                title: typeof ev.title === "string" ? ev.title : "Document",
                template: typeof ev.template === "string" ? ev.template : "generic",
                colophon: ev.colophon === void 0 ? "off" : ev.colophon,
                humanBlockIds: humanIds.join(","),
                agentBlockIds: agentIds.join(",")
              }
            });
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId);
            break;
          }
          case "block-committed": {
            const commitSet = getDedupeSet(seenBlockCommits, cwd);
            const commitKey = packetId && blockId && typeof rev === "number" ? `${packetId}:${rev}:${blockId}` : null;
            if (!commitKey || !commitSet.has(commitKey)) {
              if (commitKey) commitSet.add(commitKey);
              deps.service.record(cwd, {
                type: "BLOCK_COMMITTED",
                actor,
                ref: { sessionId, packetId, rev, sheetId, blockId },
                payload: {
                  op: typeof ev.op === "string" ? ev.op : "patch",
                  ...typeof ev.committedBlockIds === "string" ? { committedBlockIds: ev.committedBlockIds } : {},
                  ...typeof ev.removedBlockIds === "string" ? { removedBlockIds: ev.removedBlockIds } : {}
                }
              });
            }
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId);
            break;
          }
          case "proposal-accepted": {
            deps.service.record(cwd, {
              type: "PROPOSAL_ACCEPTED",
              actor: "human",
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId,
                proposalId: typeof ev.proposalId === "string" ? ev.proposalId : void 0,
                blockId
              },
              payload: {
                op: typeof ev.op === "string" ? ev.op : "patch",
                ...typeof ev.acceptedProposalIds === "string" ? { acceptedProposalIds: ev.acceptedProposalIds } : {}
              }
            });
            if (packetId) verifyPacketQuotes(cwd, packetId, rev, sessionId);
            break;
          }
          case "proposal-rejected": {
            deps.service.record(cwd, {
              type: "PROPOSAL_REJECTED",
              actor: "human",
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId,
                proposalId: typeof ev.proposalId === "string" ? ev.proposalId : void 0,
                blockId
              },
              payload: {
                op: typeof ev.op === "string" ? ev.op : "patch"
              }
            });
            break;
          }
          case "annotation-added":
          case "annotation-edited":
          case "annotation-removed":
          case "annotation-approved":
          case "annotation-reopened": {
            const type = kind === "annotation-added" ? "ANNOTATION_ADDED" : kind === "annotation-edited" ? "ANNOTATION_EDITED" : kind === "annotation-removed" ? "ANNOTATION_REMOVED" : kind === "annotation-approved" ? "ANNOTATION_APPROVED" : "ANNOTATION_REOPENED";
            deps.service.record(cwd, {
              type,
              actor,
              ref: {
                sessionId,
                packetId,
                rev,
                blockId,
                annotationId: typeof ev.annotationId === "string" ? ev.annotationId : void 0
              },
              payload: {}
            });
            break;
          }
          case "colophon-updated": {
            deps.service.record(cwd, {
              type: "COLOPHON_UPDATED",
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                colophon: ev.colophon === void 0 ? "off" : ev.colophon,
                ...typeof ev.title === "string" ? { title: ev.title } : {}
              }
            });
            break;
          }
          case "packet-updated":
          case "review-mode-updated": {
            deps.service.record(cwd, {
              type: "PACKET_UPDATED",
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                ...typeof ev.title === "string" ? { title: ev.title } : {},
                ...typeof ev.reviewMode === "string" ? { reviewMode: ev.reviewMode } : {},
                ...typeof ev.locale === "string" ? { locale: ev.locale } : {}
              }
            });
            break;
          }
          case "sheet-updated": {
            deps.service.record(cwd, {
              type: "SHEET_UPDATED",
              actor,
              ref: {
                sessionId,
                packetId,
                rev,
                sheetId: typeof ev.sheetId === "string" ? ev.sheetId : sheetId
              },
              payload: {
                op: typeof ev.op === "string" ? ev.op : "sheet-update"
              }
            });
            break;
          }
          case "history-stepped": {
            deps.service.record(cwd, {
              type: "HISTORY_STEPPED",
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                op: typeof ev.op === "string" ? ev.op : "undo",
                humanBlockIds: typeof ev.humanBlockIds === "string" ? ev.humanBlockIds : "",
                agentBlockIds: typeof ev.agentBlockIds === "string" ? ev.agentBlockIds : ""
              }
            });
            break;
          }
          case "asset-staged": {
            deps.service.record(cwd, {
              type: "ASSET_STAGED",
              actor,
              ref: { sessionId, packetId, rev },
              payload: {
                ...typeof ev.assetId === "string" ? { assetId: ev.assetId } : {}
              }
            });
            break;
          }
          case "document-exported": {
            if (!packetId) break;
            const pkt = deps.getGalley()?.getStore?.(cwd)?.load?.(packetId);
            verifyPacketQuotes(cwd, packetId, rev ?? pkt?.rev, sessionId);
            recordPreflightDriftWarnings(
              cwd,
              packetId,
              rev ?? pkt?.rev,
              ev.preflightWarnings,
              sessionId
            );
            recordExportReceipt({
              cwd,
              actor,
              packetId,
              rev: rev ?? pkt?.rev,
              colophon: ev.colophon ?? pkt?.colophon,
              format: typeof ev.format === "string" ? ev.format : "pdf",
              files: ev.files,
              preflightWarnings: ev.preflightWarnings,
              forced: ev.forced === true,
              sessionId
            });
            break;
          }
          default:
            break;
        }
      } catch (err) {
        deps.onObserverError?.("ivory:galley-action", err);
      }
    }
  );
  const disposeGuardBlocked = registerGlobalListener(
    ctx,
    "ivory:guard-blocked",
    (ev) => {
      try {
        if (!ev || typeof ev !== "object") return;
        const cwd = typeof ev.cwd === "string" && ev.cwd.trim() ? ev.cwd.trim() : "";
        if (!cwd) return;
        deps.noteObservedCwd?.(cwd);
        const sessionId = typeof ev.sessionId === "string" ? ev.sessionId : void 0;
        const activePid = sessionId ? deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? void 0 : void 0;
        deps.service.record(cwd, {
          type: "GUARD_BLOCKED",
          actor: "system",
          ref: {
            sessionId,
            packetId: activePid
          },
          payload: {
            code: typeof ev.code === "string" ? ev.code : "REGISSEUR_GUARD_DENIED",
            tool: typeof ev.tool === "string" ? ev.tool : "",
            mode: typeof ev.mode === "string" ? ev.mode : null
          }
        });
      } catch (err) {
        deps.onObserverError?.("ivory:guard-blocked", err);
      }
    }
  );
  return () => {
    disposeGuardBlocked();
    disposeGalleyHttp();
    disposeAttachment();
    disposeToolsResult();
  };
}

// src/host/service.ts
import { existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname, join as join2, resolve as resolve3 } from "node:path";
var MORGUE_AUDIT_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["op"],
  properties: Object.freeze({
    op: Object.freeze({
      type: "string",
      enum: Object.freeze(["verify_chain", "replay_packet"]),
      description: 'Read-only audit operation: "verify_chain" (verify local SHA-256 hash chain consistency) or "replay_packet" (deterministic Redux authorship/review/provenance projection). Certificate Markdown is exported only via the human-triggered GET /api/morgue/certificate endpoint \u2014 never via this tool.'
    }),
    packetId: Object.freeze({
      type: "string",
      description: "Optional Galley packet ID (p-...). Omit to audit the session-active or most recent packet in the course ledger."
    }),
    upToSeq: Object.freeze({
      type: "integer",
      minimum: 1,
      description: "Optional 1-based ledger sequence ceiling for historical point-in-time replay."
    }),
    upToRev: Object.freeze({
      type: "integer",
      minimum: 0,
      description: "Optional Galley packet revision ceiling for historical point-in-time replay."
    }),
    locale: Object.freeze({
      type: "string",
      enum: Object.freeze(["de", "en"]),
      description: "Optional locale hint for replay summaries (certificate export is HTTP-only)."
    })
  })
});
function readPersistedEnabled(filePath) {
  if (!filePath) return null;
  try {
    if (!existsSync2(filePath)) return null;
    const parsed = JSON.parse(readFileSync2(filePath, "utf8"));
    return typeof parsed?.enabled === "boolean" ? parsed.enabled : null;
  } catch {
    return null;
  }
}
function writePersistedEnabled(filePath, enabled) {
  if (!filePath) return;
  try {
    mkdirSync2(dirname(filePath), { recursive: true });
    writeFileSync2(
      filePath,
      `${JSON.stringify({ enabled, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, null, 2)}
`,
      "utf8"
    );
  } catch {
  }
}
function createMorgueService(deps = {}) {
  const modeFilePath = deps.modeFilePath !== void 0 ? deps.modeFilePath : join2(process.env.IVORY_MORGUE_DIR?.trim() || join2(homedir2(), ".ivory-tower"), "morgue-mode.json");
  let enabled = typeof deps.initialEnabled === "boolean" ? deps.initialEnabled : readPersistedEnabled(modeFilePath) ?? true;
  const isEnabled = () => enabled;
  const setEnabled = (next) => {
    enabled = Boolean(next);
    writePersistedEnabled(modeFilePath, enabled);
    return enabled;
  };
  const record = (cwd, draft) => {
    if (!enabled) return null;
    try {
      const resolved = resolve3(cwd.trim());
      deps.noteObservedCwd?.(resolved);
      return appendAction(resolved, draft);
    } catch (err) {
      deps.onError?.(err instanceof Error ? err.message : String(err));
      return null;
    }
  };
  const verifyChain = (cwd) => {
    return verifyCourseLedger(cwd);
  };
  const replay = (cwd, opts) => {
    const loaded = readLedgerFromDisk(cwd);
    if (!loaded.ok) {
      return replayLedger([], opts);
    }
    return replayLedger(loaded.envelopes, opts);
  };
  const issueCertificate = (cwd, opts) => {
    const loaded = readLedgerFromDisk(cwd);
    const chain = loaded.ok ? verifyCourseLedger(cwd) : {
      ok: false,
      entryCount: loaded.entryCount,
      brokenAtSeq: loaded.brokenAtSeq,
      reason: loaded.reason
    };
    return buildAuditCertificate({
      cwd,
      envelopes: loaded.ok ? loaded.envelopes : [],
      chainOverride: chain,
      opts
    });
  };
  const auditDescriptor = Object.freeze({
    name: "morgue_audit",
    owner: PLUGIN,
    category: "review",
    description: "Read-only local editorial journal audit: verify the SHA-256 ledger checksum chain or replay packet authorship / human review gates at any revision. Does not write files \u2014 use GET /api/morgue/certificate for the human-triggered provenance log export.",
    searchTerms: Object.freeze([
      "morgue",
      "audit",
      "compliance",
      "provenance",
      "eu-ai-act",
      "ledger",
      "replay",
      "sha256",
      "authorship",
      "colophon",
      "redaktionsarchiv",
      "bearbeitungsprotokoll",
      "herkunftsprotokoll",
      "revisionsprotokoll",
      "urheberschaft",
      "ki-kennzeichnung"
    ]),
    parametersSchema: MORGUE_AUDIT_SCHEMA,
    execute(args, exec) {
      const rawCwd = exec?.cwd && exec.cwd.trim() ? exec.cwd.trim() : process.cwd();
      const safe = resolveSafeMorgueCwd(rawCwd);
      if (!safe.ok) {
        return {
          ok: false,
          code: safe.code,
          message: safe.message
        };
      }
      const op = typeof args.op === "string" ? args.op : "";
      const galley = deps.getGalley?.();
      const explicitPid = typeof args.packetId === "string" && args.packetId.trim() ? args.packetId.trim() : void 0;
      const sessionPid = !explicitPid && exec?.sessionId ? galley?.getSessionPacketId?.(safe.cwd, exec.sessionId) ?? void 0 : void 0;
      const targetPid = explicitPid ?? sessionPid;
      const upToSeq = typeof args.upToSeq === "number" && Number.isInteger(args.upToSeq) && args.upToSeq >= 1 ? args.upToSeq : void 0;
      const upToRev = typeof args.upToRev === "number" && Number.isInteger(args.upToRev) && args.upToRev >= 0 ? args.upToRev : void 0;
      if (op === "verify_chain") {
        const chain = verifyChain(safe.cwd);
        return {
          ok: chain.ok,
          op: "verify_chain",
          course: sanitizeCourseSlug(safe.cwd),
          ledgerPath: ".dsh/morgue/ledger.jsonl",
          chain
        };
      }
      if (op === "replay_packet") {
        const chain = verifyChain(safe.cwd);
        const projection = replay(safe.cwd, {
          packetId: targetPid,
          upToSeq,
          upToRev
        });
        return {
          ok: chain.ok,
          op: "replay_packet",
          course: sanitizeCourseSlug(safe.cwd),
          chain,
          projection
        };
      }
      return {
        ok: false,
        code: "MORGUE_INVALID_OP",
        message: "op must be one of: verify_chain, replay_packet. Certificate export is HTTP-only (GET /api/morgue/certificate)."
      };
    }
  });
  const descriptors = Object.freeze([auditDescriptor]);
  return Object.freeze({
    isEnabled,
    setEnabled,
    record,
    verifyChain,
    replay,
    issueCertificate,
    listTailTools: () => descriptors,
    async executeTailTool(toolName, args, exec) {
      if (toolName !== "morgue_audit") {
        return {
          ok: false,
          code: "MORGUE_UNKNOWN_TOOL",
          message: `Unknown morgue tail tool: ${toolName}`
        };
      }
      return auditDescriptor.execute(args, exec);
    }
  });
}

// src/host/index.ts
var name = PLUGIN;
var inject = [];
function apply(ctx, rawConfig) {
  try {
    const effectiveConfig = rawConfig ?? safeGet(ctx, "config");
    let galleyRef;
    let fundusRef;
    let ivoryShellRef;
    let workspaceRegistryRef;
    const observedCwds = /* @__PURE__ */ new Set();
    const noteObservedCwd = (rawCwd) => {
      if (!rawCwd || !rawCwd.trim()) return;
      const clean = resolve4(rawCwd.trim());
      if (observedCwds.size >= 128 && !observedCwds.has(clean)) {
        const oldest = observedCwds.values().next().value;
        if (oldest !== void 0) observedCwds.delete(oldest);
      }
      observedCwds.add(clean);
    };
    const getGalley = () => galleyRef ?? safeGet(ctx, "galley");
    const getFundus = () => fundusRef ?? safeGet(ctx, "fundus");
    const service = createMorgueService({
      getGalley,
      noteObservedCwd,
      ...typeof effectiveConfig?.enabled === "boolean" ? { initialEnabled: effectiveConfig.enabled } : {},
      ...effectiveConfig?.modeFilePath !== void 0 ? { modeFilePath: effectiveConfig.modeFilePath } : typeof effectiveConfig?.enabled === "boolean" ? { modeFilePath: null } : {},
      onError: (msg) => {
        ctx.logger?.(PLUGIN)?.warn?.("morgue ledger warning: %s", msg);
      }
    });
    if (typeof ctx.provide === "function") {
      const withdraw = ctx.provide("morgue", service);
      if (typeof withdraw === "function") {
        ctx.effect(() => withdraw, "morgue: service");
      }
    } else {
      ;
      ctx.morgue = service;
    }
    withOptionalService(ctx, "galley", (innerCtx, galley) => {
      galleyRef = galley;
      innerCtx.effect(() => () => {
        if (galleyRef === galley) galleyRef = void 0;
      }, "morgue: peer galley");
    });
    withOptionalService(ctx, "fundus", (innerCtx, fundus) => {
      fundusRef = fundus;
      innerCtx.effect(() => () => {
        if (fundusRef === fundus) fundusRef = void 0;
      }, "morgue: peer fundus");
    });
    withOptionalService(ctx, "ivoryShell", (innerCtx, shell) => {
      ivoryShellRef = shell;
      innerCtx.effect(() => () => {
        if (ivoryShellRef === shell) ivoryShellRef = void 0;
      }, "morgue: peer ivoryShell");
    });
    withOptionalService(ctx, "workspaceRegistry", (innerCtx, reg) => {
      workspaceRegistryRef = reg;
      innerCtx.effect(() => () => {
        if (workspaceRegistryRef === reg) workspaceRegistryRef = void 0;
      }, "morgue: peer workspaceRegistry");
    });
    withOptionalService(ctx, "regisseur", (innerCtx, regisseur) => {
      if (typeof regisseur.registerTailProvider !== "function") return;
      const disposeTail = regisseur.registerTailProvider("morgue", service);
      innerCtx.effect(() => disposeTail, "morgue: tail tool morgue_audit");
    });
    const observerErrors = createObserverErrorTracker(ctx, PLUGIN);
    const disposeObservers = installMorgueObservers(ctx, {
      service,
      getGalley,
      getFundus,
      noteObservedCwd,
      onObserverError: (site, err) => observerErrors.record(site, err)
    });
    ctx.effect(() => disposeObservers, "morgue: passive observers");
    const getAllowedRoots = () => {
      const roots = /* @__PURE__ */ new Set();
      const envCourses = process.env.IVORY_COURSES_ROOT?.trim();
      if (envCourses) roots.add(resolve4(envCourses));
      try {
        const shellRoot = ivoryShellRef?.getCoursesRoot?.();
        if (shellRoot) roots.add(resolve4(shellRoot));
        for (const c of ivoryShellRef?.listCourses?.() ?? []) {
          if (c?.path) roots.add(resolve4(c.path));
        }
      } catch {
      }
      try {
        for (const ws of workspaceRegistryRef?.list?.() ?? []) {
          const p = ws?.path ?? ws?.cwd;
          if (p) roots.add(resolve4(p));
        }
      } catch {
      }
      for (const c of observedCwds) roots.add(c);
      roots.add(resolve4(process.cwd()));
      return [...roots];
    };
    const http = createMorgueHttpHandlers({
      service,
      getAllowedRoots,
      getObserverHealth: () => observerErrors.snapshot()
    });
    withOptionalService(ctx, "webServer", (innerCtx, webServer) => {
      if (typeof webServer.register !== "function") return;
      const uHealth = webServer.register({
        kind: "exact",
        path: API_ROUTES.HEALTH,
        handler: http.handleHealth
      });
      innerCtx.effect(() => uHealth, "morgue: route /api/morgue/health");
      const uReplay = webServer.register({
        kind: "exact",
        path: API_ROUTES.REPLAY,
        handler: http.handleReplay
      });
      innerCtx.effect(() => uReplay, "morgue: route /api/morgue/replay");
      const uCert = webServer.register({
        kind: "exact",
        path: API_ROUTES.CERTIFICATE,
        handler: http.handleCertificate
      });
      innerCtx.effect(() => uCert, "morgue: route /api/morgue/certificate");
      const uMode = webServer.register({
        kind: "exact",
        path: API_ROUTES.MODE,
        handler: http.handleMode
      });
      innerCtx.effect(() => uMode, "morgue: route /api/morgue/mode");
    });
    ctx.logger?.(PLUGIN)?.debug?.("%s@%s mounted", PLUGIN, VERSION);
  } catch (err) {
    ctx.logger?.(PLUGIN)?.error?.(
      "morgue apply failed: %s",
      err instanceof Error ? err.message : String(err)
    );
  }
}
export {
  API_ROUTES,
  MORGUE_AUDIT_SCHEMA,
  PLUGIN,
  VERSION,
  apply,
  createMorgueHttpHandlers,
  createMorgueService,
  inject,
  installMorgueObservers,
  name,
  probeHealth
};
//# sourceMappingURL=index.js.map
