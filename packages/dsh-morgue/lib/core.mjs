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
function __resetRecoveredTornCountForTests() {
  recoveredTornCount = 0;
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
export {
  API_ROUTES,
  GENESIS_HASH,
  MORGUE_ACTION_TYPES,
  PLUGIN,
  VERSION,
  __resetRecoveredTornCountForTests,
  appendAction,
  buildAuditCertificate,
  canonicalJson,
  computeEntrySha256,
  foldEnvelopes,
  formatCertificateMarkdown,
  getRecoveredTornCount,
  initialMorgueState,
  morgueReducer,
  normalizeColophonPolicy,
  probeHealth,
  projectPacketCompliance,
  readLedgerFromDisk,
  recoverTornTail,
  replayLedger,
  resolveSafeMorgueCwd,
  sanitizeCausalRef,
  sanitizeCourseSlug,
  sanitizeFilenameOnly,
  sanitizeScalarPayload,
  sanitizeStringToken,
  sha256Hex,
  verifyCourseLedger,
  verifyLedgerChain
};
//# sourceMappingURL=core.mjs.map
