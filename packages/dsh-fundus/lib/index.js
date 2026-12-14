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

// src/shared/types.ts
var PLUGIN = "dsh-fundus";
var VERSION = "0.2.0";

// src/core/config.ts
import { homedir } from "node:os";
import { isAbsolute, resolve } from "node:path";
var KNOWN_KEYS = /* @__PURE__ */ new Set(["enabled", "vaultDir", "maxPassageChars"]);
function resolveFundusConfig(rawConfig, env = process.env) {
  const raw = rawConfig ?? {};
  for (const key of Object.keys(raw)) {
    if (!KNOWN_KEYS.has(key)) {
      throw new Error(`FundusConfig: unknown key "${key}"`);
    }
  }
  const enabled = raw.enabled === void 0 ? true : Boolean(raw.enabled);
  let vaultDirRaw = typeof raw.vaultDir === "string" && raw.vaultDir.trim() ? raw.vaultDir.trim() : env.IVORY_FUNDUS_DIR?.trim() || "~/.ivory-tower/fundus";
  if (vaultDirRaw.startsWith("~/")) {
    vaultDirRaw = resolve(homedir(), vaultDirRaw.slice(2));
  } else if (vaultDirRaw === "~") {
    vaultDirRaw = homedir();
  } else if (!isAbsolute(vaultDirRaw)) {
    vaultDirRaw = resolve(vaultDirRaw);
  }
  if (!vaultDirRaw || !isAbsolute(vaultDirRaw)) {
    throw new Error("FundusConfig: vaultDir must resolve to a non-empty absolute path");
  }
  let maxPassageChars = 900;
  if (raw.maxPassageChars !== void 0) {
    const n = Number(raw.maxPassageChars);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 200 || n > 4e3) {
      throw new Error("FundusConfig: maxPassageChars must be an integer in 200..4000");
    }
    maxPassageChars = n;
  }
  return { enabled, vaultDir: vaultDirRaw, maxPassageChars };
}

// src/core/vault.ts
import {
  existsSync as existsSync3,
  lstatSync,
  mkdirSync as mkdirSync2,
  readFileSync as readFileSync3,
  readdirSync as readdirSync3,
  realpathSync as realpathSync2,
  statSync
} from "node:fs";
import { basename, dirname, extname, join as join3 } from "node:path";
import { DatabaseSync } from "node:sqlite";

// src/core/blobs.ts
import { createHash, randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import { join, resolve as resolve2, sep } from "node:path";
function sha256Hex(data) {
  return createHash("sha256").update(data).digest("hex");
}
function normalizeExt(extHint) {
  const raw = (extHint ?? "bin").replace(/^\./, "").toLowerCase();
  if (/^[a-z0-9]{1,8}$/.test(raw)) return raw;
  return "bin";
}
var BlobStore = class {
  constructor(vaultDir) {
    this.vaultDir = vaultDir;
    this.blobsRoot = join(vaultDir, "blobs");
    mkdirSync(join(this.blobsRoot, "sha256"), { recursive: true });
  }
  blobsRoot;
  putBlob(bytes, extHint) {
    const sha256 = sha256Hex(bytes);
    const ext = normalizeExt(extHint);
    const prefix = sha256.slice(0, 2);
    const dir = join(this.blobsRoot, "sha256", prefix);
    mkdirSync(dir, { recursive: true });
    const existing = this.findExisting(dir, sha256);
    if (existing) {
      return {
        sha256,
        relPath: existing,
        sizeBytes: bytes.length,
        deduplicated: true
      };
    }
    const fileName = `${sha256}.${ext}`;
    const abs = join(dir, fileName);
    const tmp = `${abs}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`;
    writeFileSync(tmp, bytes);
    renameSync(tmp, abs);
    const relPath = join("blobs", "sha256", prefix, fileName).split(sep).join("/");
    return { sha256, relPath, sizeBytes: bytes.length, deduplicated: false };
  }
  readBlob(relPath) {
    const abs = this.resolveSafe(relPath);
    if (!abs || !existsSync(abs)) return null;
    return readFileSync(abs);
  }
  absolutePath(relPath) {
    return this.resolveSafe(relPath);
  }
  deleteBlob(relPath) {
    const abs = this.resolveSafe(relPath);
    if (!abs || !existsSync(abs)) return;
    try {
      unlinkSync(abs);
    } catch {
    }
  }
  findExisting(dir, sha256) {
    if (!existsSync(dir)) return null;
    for (const name2 of readdirSync(dir)) {
      if (name2.startsWith(`${sha256}.`) && !name2.includes(".tmp-")) {
        const prefix = sha256.slice(0, 2);
        return join("blobs", "sha256", prefix, name2).split(sep).join("/");
      }
    }
    return null;
  }
  resolveSafe(relPath) {
    const normalized = relPath.replace(/\\/g, "/");
    if (normalized.includes("..") || normalized.startsWith("/")) return null;
    const abs = resolve2(this.vaultDir, normalized);
    const root = resolve2(this.blobsRoot);
    if (abs !== root && !abs.startsWith(root + sep)) return null;
    return abs;
  }
};

// src/core/chunker.ts
var HEADING_RE = /^(#{1,4})\s+(.+)$/;
function preprocessWikiText(raw) {
  let s = raw.normalize("NFC").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  s = s.replace(/^[ \t]*(={2,5})[ \t]*(.+?)[ \t]*\1[ \t]*$/gm, (_m, eqs, title) => {
    const cleanTitle = title.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1").replace(/'{2,5}/g, "").trim();
    const level = Math.min(4, Math.max(1, eqs.length - 1));
    return `${"#".repeat(level)} ${cleanTitle}`;
  });
  s = s.replace(/^[ \t]*[:;]+[ \t]?/gm, "");
  s = s.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1");
  s = s.replace(/'{2,5}/g, "");
  return s;
}
function stripFrontmatter(text) {
  if (!text.startsWith("---\n") && !text.startsWith("---\r\n")) return text;
  const end = text.indexOf("\n---", 4);
  if (end < 0) return text;
  const after = text.slice(end + 4);
  return after.replace(/^\r?\n/, "");
}
function splitParagraphs(sectionText) {
  const lines = sectionText.split("\n");
  const paras = [];
  let buf = [];
  let inFence = false;
  const flush = () => {
    const t = buf.join("\n").trim();
    if (t) paras.push(t);
    buf = [];
  };
  for (const line of lines) {
    if (/^```/.test(line)) {
      inFence = !inFence;
      buf.push(line);
      continue;
    }
    if (!inFence && line.trim() === "") {
      flush();
      continue;
    }
    buf.push(line);
  }
  flush();
  return paras;
}
function splitOversized(para, maxChars) {
  const hard = Math.floor(maxChars * 1.5);
  const softMax = maxChars;
  const fallback = Math.floor(maxChars * 1.75);
  if (para.length <= hard) return [para];
  const parts = [];
  let rest = para;
  while (rest.length > softMax) {
    const window = rest.slice(0, softMax);
    const sentenceSplit = window.match(/^[\s\S]*?[.!?](?=\s+[A-ZÄÖÜ"„0-9])/);
    let cut = 0;
    if (sentenceSplit && sentenceSplit[0].length >= Math.floor(maxChars * 0.4)) {
      cut = sentenceSplit[0].length;
    } else {
      const ws = rest.slice(0, fallback).lastIndexOf(" ");
      cut = ws > 0 ? ws : Math.min(fallback, rest.length);
      if (cut <= 0) cut = Math.min(fallback, rest.length);
    }
    const piece = rest.slice(0, cut).trim();
    if (piece) parts.push(piece);
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts.length ? parts : [para];
}
function chunkTextIntoPassages(rawText, opts = {}) {
  const maxPassageChars = opts.maxPassageChars ?? 900;
  const locatorPrefix = opts.locatorPrefix;
  let text = rawText.normalize("NFC").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  text = stripFrontmatter(text);
  const sections = [];
  let currentHeading = "";
  let sectionSeq = 1;
  let buf = [];
  const flushSection = () => {
    const body = buf.join("\n").trim();
    if (body || currentHeading) {
      sections.push({ heading: currentHeading, seq: sectionSeq, body });
    }
    buf = [];
  };
  const lines = text.split("\n");
  let sawContent = false;
  for (const line of lines) {
    const m = HEADING_RE.exec(line);
    if (m) {
      if (sawContent || buf.some((l) => l.trim()) || currentHeading) {
        flushSection();
        sectionSeq += 1;
      } else if (!sawContent && !currentHeading) {
      }
      currentHeading = m[2].trim();
      sawContent = true;
      continue;
    }
    buf.push(line);
    if (line.trim()) sawContent = true;
  }
  flushSection();
  if (sections.length === 0) {
    sections.push({ heading: "", seq: 1, body: text.trim() });
  }
  const chunks = [];
  let ordinal = 0;
  for (const section of sections) {
    const paras = splitParagraphs(section.body);
    let packed = [];
    let paraSeq = 0;
    const emitPacked = () => {
      if (!packed.length) return;
      paraSeq += 1;
      const body = packed.join("\n\n");
      const locator = locatorPrefix ? `${locatorPrefix} \xB6${ordinal + 1}` : `\xA7${section.seq} \xB6${paraSeq}`;
      chunks.push({
        ordinal,
        sectionHeading: section.heading,
        locator,
        body
      });
      ordinal += 1;
      packed = [];
    };
    for (const para of paras) {
      const pieces = splitOversized(para, maxPassageChars);
      for (const piece of pieces) {
        if (!packed.length) {
          packed.push(piece);
          continue;
        }
        const combined = `${packed.join("\n\n")}

${piece}`;
        if (combined.length <= maxPassageChars) {
          packed.push(piece);
        } else {
          emitPacked();
          packed.push(piece);
        }
      }
    }
    emitPacked();
  }
  return chunks;
}

// src/core/media.ts
function sniffPng(buf) {
  if (buf.length < 24) return null;
  if (buf[0] !== 137 || buf[1] !== 80 || buf[2] !== 78 || buf[3] !== 71) return null;
  if (buf[4] !== 13 || buf[5] !== 10 || buf[6] !== 26 || buf[7] !== 10) return null;
  return {
    ok: true,
    mimeType: "image/png",
    widthPx: buf.readUInt32BE(16),
    heightPx: buf.readUInt32BE(20),
    ext: "png"
  };
}
function sniffGif(buf) {
  if (buf.length < 10) return null;
  const sig = buf.subarray(0, 6).toString("ascii");
  if (sig !== "GIF87a" && sig !== "GIF89a") return null;
  return {
    ok: true,
    mimeType: "image/gif",
    widthPx: buf.readUInt16LE(6),
    heightPx: buf.readUInt16LE(8),
    ext: "gif"
  };
}
function sniffJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 255 || buf[1] !== 216) return null;
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 255) {
      off += 1;
      continue;
    }
    const marker = buf[off + 1];
    if (marker === 217 || marker === 218) break;
    const len = buf.readUInt16BE(off + 2);
    const isSof = marker >= 192 && marker <= 195 || marker >= 197 && marker <= 199 || marker >= 201 && marker <= 203 || marker >= 205 && marker <= 207;
    if (isSof && off + 9 < buf.length) {
      return {
        ok: true,
        mimeType: "image/jpeg",
        heightPx: buf.readUInt16BE(off + 5),
        widthPx: buf.readUInt16BE(off + 7),
        ext: "jpg"
      };
    }
    off += 2 + len;
  }
  return { ok: true, mimeType: "image/jpeg", widthPx: null, heightPx: null, ext: "jpg" };
}
function sniffWebp(buf) {
  if (buf.length < 16) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF") return null;
  if (buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  let widthPx = null;
  let heightPx = null;
  if (chunk === "VP8X" && buf.length >= 30) {
    widthPx = 1 + (buf[24] | buf[25] << 8 | buf[26] << 16);
    heightPx = 1 + (buf[27] | buf[28] << 8 | buf[29] << 16);
  } else if (chunk === "VP8L" && buf.length >= 25 && buf[20] === 47) {
    const bits = buf.readUInt32LE(21);
    widthPx = (bits & 16383) + 1;
    heightPx = (bits >> 14 & 16383) + 1;
  } else if (chunk === "VP8 " && buf.length >= 30) {
    if (buf[23] === 157 && buf[24] === 1 && buf[25] === 42) {
      widthPx = buf.readUInt16LE(26) & 16383;
      heightPx = buf.readUInt16LE(28) & 16383;
    }
  }
  return { ok: true, mimeType: "image/webp", widthPx, heightPx, ext: "webp" };
}
function sniffSvg(buf) {
  const head = buf.subarray(0, Math.min(buf.length, 4096)).toString("utf8");
  const trimmed = head.trimStart();
  if (!trimmed.startsWith("<svg") && !(trimmed.startsWith("<?xml") && /<svg[\s>]/i.test(head))) {
    return null;
  }
  let widthPx = null;
  let heightPx = null;
  const wAttr = /\bwidth\s*=\s*["']?\s*([0-9.]+)/i.exec(head);
  const hAttr = /\bheight\s*=\s*["']?\s*([0-9.]+)/i.exec(head);
  if (wAttr) widthPx = Math.round(Number(wAttr[1]));
  if (hAttr) heightPx = Math.round(Number(hAttr[1]));
  if (widthPx === null || heightPx === null) {
    const vb = /viewBox\s*=\s*["']\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)/i.exec(head);
    if (vb) {
      if (widthPx === null) widthPx = Math.round(Number(vb[3]));
      if (heightPx === null) heightPx = Math.round(Number(vb[4]));
    }
  }
  return { ok: true, mimeType: "image/svg+xml", widthPx, heightPx, ext: "svg" };
}
function sniffMedia(buf) {
  return sniffPng(buf) ?? sniffGif(buf) ?? sniffJpeg(buf) ?? sniffWebp(buf) ?? sniffSvg(buf) ?? {
    ok: false,
    code: "UNSUPPORTED_MEDIA_TYPE",
    message: "Unsupported media type; expected PNG, JPEG, GIF, WebP, or SVG"
  };
}

// src/core/missions.ts
import { existsSync as existsSync2, readFileSync as readFileSync2, readdirSync as readdirSync2, realpathSync } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { isAbsolute as isAbsolute2, join as join2, resolve as resolve3, sep as sep2 } from "node:path";
function defaultDshHome() {
  return join2(homedir2(), ".config", "ivory-desktop", "dsh-home");
}
function resolveDshHome(env = process.env) {
  const raw = typeof env.DSH_HOME === "string" ? env.DSH_HOME.trim() : "";
  return raw || defaultDshHome();
}
function resolveUserPath(rawPath, cwd) {
  let trimmed = rawPath.trim();
  if (!trimmed) return resolve3(cwd || process.cwd(), ".");
  const dshHome = resolveDshHome();
  trimmed = trimmed.replace(/\$\{DSH_HOME\}/g, dshHome).replace(/\$DSH_HOME\b/g, dshHome);
  if (trimmed === "~") return homedir2();
  if (trimmed.startsWith("~/")) return resolve3(homedir2(), trimmed.slice(2));
  if (isAbsolute2(trimmed)) return resolve3(trimmed);
  return resolve3(cwd || process.cwd(), trimmed);
}
function canonicalizePath(absPath) {
  try {
    return realpathSync(absPath);
  } catch {
    return resolve3(absPath);
  }
}
function attachmentStoreRoots(env = process.env) {
  const home = homedir2();
  const roots = [];
  const push = (p) => {
    const resolved = canonicalizePath(p);
    if (!roots.includes(resolved)) roots.push(resolved);
  };
  const dshHomeRaw = typeof env.DSH_HOME === "string" ? env.DSH_HOME.trim() : "";
  if (dshHomeRaw) {
    push(join2(resolve3(dshHomeRaw), "attachments", "v1"));
  }
  push(join2(home, ".config", "Ivory Tower", "dsh-home", "attachments", "v1"));
  push(join2(home, ".config", "ivory-desktop", "dsh-home", "attachments", "v1"));
  push(join2(home, "Library", "Application Support", "Ivory Tower", "dsh-home", "attachments", "v1"));
  push(join2(home, ".dsh", "attachments", "v1"));
  push(join2(home, ".dsh-ivory", "attachments", "v1"));
  return roots;
}
function isAttachmentStorePath(absPath, env = process.env) {
  const target = canonicalizePath(absPath);
  for (const root of attachmentStoreRoots(env)) {
    if (target === root || target.startsWith(root + sep2) || target.startsWith(root + "/")) {
      return true;
    }
  }
  return false;
}
function resolveMissionsRoot(cwd, missionsDir) {
  if (missionsDir && missionsDir.trim()) return resolveUserPath(missionsDir, cwd);
  const base = cwd && cwd.trim() ? resolveUserPath(cwd) : process.cwd();
  return join2(base, ".dsh", "web-missions");
}
function listMissionIds(missionsRoot, missionId, importAll = false) {
  if (missionId) return [missionId];
  if (!existsSync2(missionsRoot)) return [];
  if (!importAll && !missionId) {
  }
  const ids = [];
  for (const name2 of readdirSync2(missionsRoot, { withFileTypes: true })) {
    if (name2.isDirectory() && /^m-[0-9a-f]{8}$/i.test(name2.name)) {
      ids.push(name2.name.toLowerCase());
    }
  }
  const indexPath = join2(missionsRoot, "index.json");
  if (existsSync2(indexPath)) {
    try {
      const idx = JSON.parse(readFileSync2(indexPath, "utf8"));
      if (Array.isArray(idx)) {
        for (const e of idx) {
          if (e?.mission_id && !ids.includes(e.mission_id)) ids.push(e.mission_id);
        }
      }
    } catch {
    }
  }
  return ids;
}
function loadMissionPages(missionsRoot, missionId) {
  const missionDir = join2(missionsRoot, missionId);
  const pagesDir = join2(missionDir, "pages");
  if (!existsSync2(pagesDir)) return [];
  const out = [];
  for (const ent of readdirSync2(pagesDir, { withFileTypes: true })) {
    if (!ent.isDirectory() || !/^p-[0-9a-f]{8}$/i.test(ent.name)) continue;
    const pageDir = join2(pagesDir, ent.name);
    const pageJsonPath = join2(pageDir, "page.json");
    if (!existsSync2(pageJsonPath)) continue;
    try {
      const page = JSON.parse(readFileSync2(pageJsonPath, "utf8"));
      if (!page?.artifact_id) continue;
      out.push({ missionId, page, pageDir });
    } catch {
    }
  }
  return out;
}
function shouldIngestPage(page, includeThin) {
  const content = (page.content ?? "").trim();
  if (!content) return { ingest: false, skipReason: "empty" };
  if (page.quality === "full") return { ingest: true };
  if (includeThin && (page.quality === "thin" || page.quality === "blocked")) {
    return { ingest: true };
  }
  return { ingest: false, skipReason: page.quality };
}
function listUnimportedMissions(missionsRoot, isArtifactImported) {
  if (!existsSync2(missionsRoot)) return [];
  const indexNotes = /* @__PURE__ */ new Map();
  const indexPath = join2(missionsRoot, "index.json");
  if (existsSync2(indexPath)) {
    try {
      const idx = JSON.parse(readFileSync2(indexPath, "utf8"));
      if (Array.isArray(idx)) {
        for (const e of idx) {
          if (e?.mission_id && e.note) indexNotes.set(e.mission_id, e.note);
        }
      }
    } catch {
    }
  }
  const out = [];
  for (const missionId of listMissionIds(missionsRoot)) {
    const pages = loadMissionPages(missionsRoot, missionId);
    const fullPages = pages.filter((art) => shouldIngestPage(art.page, false).ingest);
    if (fullPages.length === 0) continue;
    const unimported = fullPages.filter((art) => !isArtifactImported(art.page.artifact_id));
    if (unimported.length === 0) continue;
    const sampleTitles = unimported.map((a) => (a.page.title || a.page.artifact_id || "").trim()).filter(Boolean).slice(0, 3);
    const title = indexNotes.get(missionId) || sampleTitles[0] || missionId;
    out.push({
      missionId,
      title,
      note: indexNotes.get(missionId),
      fullPageCount: fullPages.length,
      unimportedPageCount: unimported.length,
      sampleTitles
    });
  }
  return out;
}

// src/core/officePdfExtract.ts
import { inflateRawSync, inflateSync } from "node:zlib";
var MAX_ZIP_ENTRIES = 500;
var MAX_UNCOMPRESSED_TOTAL = 64 * 1024 * 1024;
var MAX_PDF_STREAM_INFLATED = 32 * 1024 * 1024;
var MAX_PDF_TOTAL_INFLATED = 64 * 1024 * 1024;
var MAX_ODT_SPACE_REPEAT = 256;
var FundusZipGuardError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "FundusZipGuardError";
    this.code = code;
  }
};
var FundusPdfNoTextLayerError = class extends Error {
  code = "FUNDUS_PDF_NO_TEXT_LAYER";
  constructor(message = "Scanned PDF without selectable text layer (FUNDUS_PDF_NO_TEXT_LAYER)") {
    super(message);
    this.name = "FundusPdfNoTextLayerError";
  }
};
function readU16(buf, off) {
  return buf[off] | buf[off + 1] << 8;
}
function readU32(buf, off) {
  return (buf[off] | buf[off + 1] << 8 | buf[off + 2] << 16 | buf[off + 3] << 24) >>> 0;
}
function findEocdOffset(bytes) {
  const min = Math.max(0, bytes.length - 22 - 65535);
  for (let i = bytes.length - 22; i >= min; i -= 1) {
    if (bytes[i] === 80 && bytes[i + 1] === 75 && bytes[i + 2] === 5 && bytes[i + 3] === 6) {
      return i;
    }
  }
  throw new FundusZipGuardError("INVALID_ZIP", "ZIP End-of-Central-Directory not found");
}
function parseZipEntries(bytes) {
  if (bytes.length < 22) {
    throw new FundusZipGuardError("INVALID_ZIP", "ZIP too small");
  }
  const eocd = findEocdOffset(bytes);
  const totalEntries = readU16(bytes, eocd + 10);
  const cdSize = readU32(bytes, eocd + 12);
  const cdOffset = readU32(bytes, eocd + 16);
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new FundusZipGuardError(
      "ZIP_BOMB_ENTRIES",
      `ZIP has ${totalEntries} entries (max ${MAX_ZIP_ENTRIES})`
    );
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new FundusZipGuardError("INVALID_ZIP", "Central directory extends past file end");
  }
  const entries = [];
  let totalUncompressed = 0;
  let cursor = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > bytes.length) {
      throw new FundusZipGuardError("INVALID_ZIP", "Truncated central directory entry");
    }
    if (readU32(bytes, cursor) !== 33639248) {
      throw new FundusZipGuardError("INVALID_ZIP", "Bad central directory signature");
    }
    const method = readU16(bytes, cursor + 10);
    const compressedSize = readU32(bytes, cursor + 20);
    const uncompressedSize = readU32(bytes, cursor + 24);
    const nameLen = readU16(bytes, cursor + 28);
    const extraLen = readU16(bytes, cursor + 30);
    const commentLen = readU16(bytes, cursor + 32);
    const localOffset = readU32(bytes, cursor + 42);
    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLen;
    if (nameEnd > bytes.length) {
      throw new FundusZipGuardError("INVALID_ZIP", "Truncated filename in central directory");
    }
    const name2 = new TextDecoder("utf-8").decode(bytes.subarray(nameStart, nameEnd));
    if (name2.includes("..") || name2.startsWith("/") || name2.startsWith("\\")) {
      throw new FundusZipGuardError("ZIP_TRAVERSAL", `Rejected path traversal entry: ${name2}`);
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_UNCOMPRESSED_TOTAL) {
      throw new FundusZipGuardError(
        "ZIP_BOMB_SIZE",
        `Uncompressed ZIP payload exceeds ${MAX_UNCOMPRESSED_TOTAL} bytes`
      );
    }
    if (localOffset + 30 > bytes.length) {
      throw new FundusZipGuardError("INVALID_ZIP", `Local header OOB for ${name2}`);
    }
    if (readU32(bytes, localOffset) !== 67324752) {
      throw new FundusZipGuardError("INVALID_ZIP", `Bad local header for ${name2}`);
    }
    const locNameLen = readU16(bytes, localOffset + 26);
    const locExtraLen = readU16(bytes, localOffset + 28);
    const dataStart = localOffset + 30 + locNameLen + locExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) {
      throw new FundusZipGuardError("INVALID_ZIP", `Compressed data OOB for ${name2}`);
    }
    entries.push({
      name: name2,
      method,
      compressed: bytes.subarray(dataStart, dataEnd),
      uncompressedSize
    });
    cursor = nameEnd + extraLen + commentLen;
  }
  return entries;
}
function isSafeXmlCodePoint(cp) {
  return Number.isInteger(cp) && cp >= 0 && cp <= 1114111 && (cp < 55296 || cp > 57343);
}
function inflateZipEntry(entry, maxBytes = MAX_UNCOMPRESSED_TOTAL) {
  if (maxBytes <= 0) {
    throw new FundusZipGuardError("ZIP_BOMB_SIZE", "Inflated ZIP payload exceeds size cap");
  }
  if (entry.method === 0) {
    if (entry.compressed.length > maxBytes) {
      throw new FundusZipGuardError("ZIP_BOMB_SIZE", "Stored ZIP entry exceeds size cap");
    }
    if (entry.uncompressedSize > 0 && entry.compressed.length > entry.uncompressedSize * 2 + 1024) {
      throw new FundusZipGuardError(
        "ZIP_BOMB_SIZE",
        `Stored entry ${entry.name} exceeds declared uncompressed size`
      );
    }
    return entry.compressed;
  }
  if (entry.method === 8) {
    const declaredCap = entry.uncompressedSize > 0 ? entry.uncompressedSize * 2 + 1024 : MAX_UNCOMPRESSED_TOTAL;
    const cap = Math.min(maxBytes, declaredCap, MAX_UNCOMPRESSED_TOTAL);
    let out;
    try {
      out = inflateRawSync(Buffer.from(entry.compressed), { maxOutputLength: cap });
    } catch (err) {
      const code = err.code;
      if (code === "ERR_BUFFER_TOO_LARGE") {
        throw new FundusZipGuardError("ZIP_BOMB_SIZE", "Inflated entry exceeds size cap");
      }
      throw err;
    }
    if (entry.uncompressedSize > 0 && out.length > entry.uncompressedSize * 2 + 1024) {
      throw new FundusZipGuardError(
        "ZIP_BOMB_SIZE",
        `Inflated entry ${entry.name} exceeds declared uncompressed size`
      );
    }
    if (out.length > MAX_UNCOMPRESSED_TOTAL) {
      throw new FundusZipGuardError("ZIP_BOMB_SIZE", "Inflated entry exceeds size cap");
    }
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
  }
  throw new FundusZipGuardError(
    "UNSUPPORTED_COMPRESSION",
    `Unsupported ZIP method ${entry.method} for ${entry.name}`
  );
}
function entryText(entries, path, budget = { used: 0 }) {
  const hit = entries.find((e) => e.name === path || e.name.endsWith(`/${path}`));
  if (!hit) {
    throw new FundusZipGuardError("MISSING_ENTRY", `Missing ZIP entry: ${path}`);
  }
  const remaining = Math.max(
    0,
    Math.min(MAX_UNCOMPRESSED_TOTAL, MAX_UNCOMPRESSED_TOTAL - budget.used)
  );
  const inflated = inflateZipEntry(hit, remaining);
  budget.used += inflated.length;
  return new TextDecoder("utf-8").decode(inflated);
}
function decodeXmlEntities(raw) {
  return raw.replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
    const cp = Number.parseInt(hex, 16);
    return isSafeXmlCodePoint(cp) ? String.fromCodePoint(cp) : "";
  }).replace(/&#([0-9]+);/g, (_m, dec) => {
    const cp = Number.parseInt(dec, 10);
    return isSafeXmlCodePoint(cp) ? String.fromCodePoint(cp) : "";
  }).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}
function headingLevelFromStyle(styleVal) {
  const s = styleVal.trim();
  if (/^Title$/i.test(s)) return 1;
  const m = /^(?:Heading|berschrift|Überschrift|Heading\s*)([1-6])$/i.exec(s) || /^(?:Heading|berschrift)([1-6])$/i.exec(s);
  if (m) return Number(m[1]);
  const m2 = /^berschrift([1-6])$/i.exec(s);
  if (m2) return Number(m2[1]);
  return null;
}
function extractDocxInlineText(xmlFragment) {
  let out = "";
  const tokenRe = /<w:tab\s*\/>|<w:br\b[^>]*?\/>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi;
  let m;
  while ((m = tokenRe.exec(xmlFragment)) !== null) {
    const full = m[0];
    if (/^<w:tab/i.test(full)) {
      out += "	";
    } else if (/^<w:br/i.test(full)) {
      out += "\n";
    } else {
      out += decodeXmlEntities(m[1] ?? "");
    }
  }
  return out;
}
function docxParagraphToMarkdown(pXml) {
  const styleMatch = /<w:pStyle\b[^>]*\bw:val="([^"]+)"/i.exec(pXml);
  const level = styleMatch ? headingLevelFromStyle(styleMatch[1]) : null;
  const text = extractDocxInlineText(pXml).replace(/[ \t]+\n/g, "\n").trim();
  if (!text) return "";
  if (level !== null) {
    return `${"#".repeat(Math.min(6, Math.max(1, level)))} ${text}`;
  }
  return text;
}
function extractBalancedElement(src, start, tag) {
  if (start < 0 || start >= src.length) return null;
  const openTok = `<${tag}`;
  const openLen = openTok.length;
  if (!src.startsWith(openTok, start)) {
    if (src.slice(start, start + openLen).toLowerCase() !== openTok.toLowerCase()) return null;
  }
  const afterName = src[start + openLen];
  if (afterName !== void 0 && afterName !== ">" && afterName !== "/" && !/\s/.test(afterName)) {
    return null;
  }
  const gt = src.indexOf(">", start);
  if (gt < 0) return null;
  if (src[gt - 1] === "/") {
    return { xml: src.slice(start, gt + 1), end: gt + 1 };
  }
  const closeTok = `</${tag}>`;
  let depth = 1;
  let i = gt + 1;
  while (i < src.length && depth > 0) {
    let nextOpen = src.indexOf(openTok, i);
    while (nextOpen >= 0) {
      const ch = src[nextOpen + openLen];
      if (ch === ">" || ch === "/" || ch !== void 0 && /\s/.test(ch)) break;
      nextOpen = src.indexOf(openTok, nextOpen + openLen);
    }
    const nextClose = src.indexOf(closeTok, i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + openLen;
      continue;
    }
    depth -= 1;
    if (depth === 0) {
      const end = nextClose + closeTok.length;
      return { xml: src.slice(start, end), end };
    }
    i = nextClose + closeTok.length;
  }
  return null;
}
function docxTableToMarkdown(tblXml) {
  const rows = [];
  const openEnd = tblXml.indexOf(">");
  const closeAt = tblXml.toLowerCase().lastIndexOf("</w:tbl>");
  const inner = openEnd >= 0 && closeAt > openEnd ? tblXml.slice(openEnd + 1, closeAt) : tblXml;
  let cursor = 0;
  let nestDepth = 0;
  const lower = inner.toLowerCase();
  while (cursor < inner.length) {
    const nextRow = lower.indexOf("<w:tr", cursor);
    const nextTblOpen = lower.indexOf("<w:tbl", cursor);
    const nextTblClose = lower.indexOf("</w:tbl>", cursor);
    let next = -1;
    let kind = null;
    const consider = (at, k) => {
      if (at < 0) return;
      if (next < 0 || at < next) {
        next = at;
        kind = k;
      }
    };
    consider(nextRow, "row");
    consider(nextTblOpen, "open");
    consider(nextTblClose, "close");
    if (next < 0 || kind === null) break;
    if (kind === "close") {
      nestDepth = Math.max(0, nestDepth - 1);
      cursor = next + 8;
      continue;
    }
    if (kind === "open") {
      const ch2 = inner[next + 6];
      if (ch2 !== ">" && ch2 !== "/" && ch2 !== void 0 && !/\s/.test(ch2)) {
        cursor = next + 6;
        continue;
      }
      nestDepth += 1;
      cursor = next + 6;
      continue;
    }
    const ch = inner[next + 5];
    if (ch !== ">" && ch !== "/" && ch !== void 0 && !/\s/.test(ch)) {
      cursor = next + 5;
      continue;
    }
    const rowEl = extractBalancedElement(inner, next, "w:tr");
    if (!rowEl) break;
    if (nestDepth === 0) {
      const cells = [];
      let cellCursor = 0;
      const rowInner = rowEl.xml;
      const rowLower = rowInner.toLowerCase();
      while (cellCursor < rowInner.length) {
        const cellAt = rowLower.indexOf("<w:tc", cellCursor);
        if (cellAt < 0) break;
        const cch = rowInner[cellAt + 5];
        if (cch !== ">" && cch !== "/" && cch !== void 0 && !/\s/.test(cch)) {
          cellCursor = cellAt + 5;
          continue;
        }
        const cellEl = extractBalancedElement(rowInner, cellAt, "w:tc");
        if (!cellEl) break;
        const cellText = extractDocxInlineText(cellEl.xml).replace(/\s+/g, " ").trim().replace(/\|/g, "\\|");
        cells.push(cellText);
        cellCursor = cellEl.end;
      }
      if (cells.length) rows.push(cells);
    }
    cursor = rowEl.end;
  }
  if (!rows.length) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r) => {
    const copy = r.slice();
    while (copy.length < width) copy.push("");
    return copy;
  };
  const lines = [];
  rows.forEach((r, idx) => {
    const cells = pad(r);
    lines.push(`| ${cells.join(" | ")} |`);
    if (idx === 0) {
      lines.push(`| ${cells.map(() => "---").join(" | ")} |`);
    }
  });
  return lines.join("\n");
}
function isTagAt(src, at, tag) {
  const openTok = `<${tag}`;
  if (!src.startsWith(openTok, at)) return false;
  const ch = src[at + openTok.length];
  return ch === ">" || ch === "/" || ch !== void 0 && /\s/.test(ch);
}
function extractDocxMarkdown(bytes) {
  const entries = parseZipEntries(bytes);
  const budget = { used: 0 };
  const xml = entryText(entries, "word/document.xml", budget);
  const bodyOpen = /<w:body\b[^>]*>/i.exec(xml);
  let body = xml;
  if (bodyOpen && bodyOpen.index !== void 0) {
    const bodyStart = bodyOpen.index + bodyOpen[0].length;
    const closeAt = xml.lastIndexOf("</w:body>");
    body = closeAt > bodyStart ? xml.slice(bodyStart, closeAt) : xml.slice(bodyStart);
  }
  const blocks = [];
  let i = 0;
  let tblDepth = 0;
  let nextTblOpen = body.indexOf("<w:tbl");
  let nextTblClose = body.indexOf("</w:tbl>");
  while (i < body.length) {
    let nextP = body.indexOf("<w:p", i);
    while (nextP >= 0 && !isTagAt(body, nextP, "w:p")) {
      nextP = body.indexOf("<w:p", nextP + 4);
    }
    while (nextTblOpen >= 0 && nextTblOpen < i) {
      nextTblOpen = body.indexOf("<w:tbl", nextTblOpen + 6);
    }
    while (nextTblClose >= 0 && nextTblClose < i) {
      nextTblClose = body.indexOf("</w:tbl>", nextTblClose + 8);
    }
    while (nextTblOpen >= 0 && !isTagAt(body, nextTblOpen, "w:tbl")) {
      nextTblOpen = body.indexOf("<w:tbl", nextTblOpen + 6);
    }
    let next = -1;
    let kind = null;
    const consider = (at, k) => {
      if (at < 0) return;
      if (next < 0 || at < next) {
        next = at;
        kind = k;
      }
    };
    consider(nextP, "p");
    consider(nextTblOpen, "tblOpen");
    consider(nextTblClose, "tblClose");
    if (next < 0 || kind === null) break;
    if (kind === "tblClose") {
      tblDepth = Math.max(0, tblDepth - 1);
      i = next + 8;
      nextTblClose = body.indexOf("</w:tbl>", i);
      continue;
    }
    if (kind === "tblOpen") {
      if (tblDepth === 0) {
        const el = extractBalancedElement(body, next, "w:tbl");
        if (!el) break;
        const md = docxTableToMarkdown(el.xml);
        if (md) blocks.push(md);
        i = el.end;
        nextTblOpen = body.indexOf("<w:tbl", i);
        nextTblClose = body.indexOf("</w:tbl>", i);
        continue;
      }
      tblDepth += 1;
      i = next + 6;
      nextTblOpen = body.indexOf("<w:tbl", i);
      continue;
    }
    const gt = body.indexOf(">", next);
    if (gt < 0) break;
    if (body[gt - 1] === "/") {
      i = gt + 1;
      continue;
    }
    const closeAt = body.indexOf("</w:p>", gt + 1);
    if (closeAt < 0) break;
    const end = closeAt + 6;
    if (tblDepth === 0) {
      const md = docxParagraphToMarkdown(body.slice(next, end));
      if (md) blocks.push(md);
    }
    i = end;
  }
  return blocks.join("\n\n").trim();
}
function extractOdtInline(xmlFragment) {
  let s = xmlFragment;
  s = s.replace(/<text:s\b[^>]*\bc="(\d+)"[^/]*\/>/gi, (_m, n) => {
    const raw = Number(n);
    const count = Number.isFinite(raw) ? Math.min(MAX_ODT_SPACE_REPEAT, Math.max(1, Math.trunc(raw))) : 1;
    return " ".repeat(count);
  });
  s = s.replace(/<text:s\b[^/]*\/>/gi, " ");
  s = s.replace(/<text:tab\s*\/>/gi, "	");
  s = s.replace(/<text:line-break\s*\/>/gi, "\n");
  s = s.replace(/<[^>]+>/g, "");
  return decodeXmlEntities(s);
}
function odtTableToMarkdown(tableXml) {
  const rows = [];
  const rowRe = /<table:table-row\b[^>]*>([\s\S]*?)<\/table:table-row>/gi;
  let rowMatch;
  while ((rowMatch = rowRe.exec(tableXml)) !== null) {
    const cells = [];
    const cellRe = /<table:table-cell\b[^>]*>([\s\S]*?)<\/table:table-cell>/gi;
    let cellMatch;
    while ((cellMatch = cellRe.exec(rowMatch[1])) !== null) {
      const paras = [];
      const pRe = /<text:p\b[^>]*>([\s\S]*?)<\/text:p>/gi;
      let pMatch;
      while ((pMatch = pRe.exec(cellMatch[1])) !== null) {
        const t = extractOdtInline(pMatch[1]).replace(/\s+/g, " ").trim();
        if (t) paras.push(t);
      }
      cells.push(paras.join(" ").replace(/\|/g, "\\|"));
    }
    if (cells.length) rows.push(cells);
  }
  if (!rows.length) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r) => {
    const copy = r.slice();
    while (copy.length < width) copy.push("");
    return copy;
  };
  const lines = [];
  rows.forEach((r, idx) => {
    const cells = pad(r);
    lines.push(`| ${cells.join(" | ")} |`);
    if (idx === 0) lines.push(`| ${cells.map(() => "---").join(" | ")} |`);
  });
  return lines.join("\n");
}
function extractOdtMarkdown(bytes) {
  const entries = parseZipEntries(bytes);
  const budget = { used: 0 };
  const xml = entryText(entries, "content.xml", budget);
  const blocks = [];
  let i = 0;
  let tblDepth = 0;
  let nextTblOpen = xml.indexOf("<table:table");
  let nextTblClose = xml.indexOf("</table:table>");
  while (i < xml.length) {
    let nextH = xml.indexOf("<text:h", i);
    while (nextH >= 0 && !isTagAt(xml, nextH, "text:h")) {
      nextH = xml.indexOf("<text:h", nextH + 7);
    }
    let nextP = xml.indexOf("<text:p", i);
    while (nextP >= 0 && !isTagAt(xml, nextP, "text:p")) {
      nextP = xml.indexOf("<text:p", nextP + 7);
    }
    while (nextTblOpen >= 0 && nextTblOpen < i) {
      nextTblOpen = xml.indexOf("<table:table", nextTblOpen + 12);
    }
    while (nextTblClose >= 0 && nextTblClose < i) {
      nextTblClose = xml.indexOf("</table:table>", nextTblClose + 14);
    }
    while (nextTblOpen >= 0 && !isTagAt(xml, nextTblOpen, "table:table")) {
      nextTblOpen = xml.indexOf("<table:table", nextTblOpen + 12);
    }
    let next = -1;
    let kind = null;
    const consider = (at, k) => {
      if (at < 0) return;
      if (next < 0 || at < next) {
        next = at;
        kind = k;
      }
    };
    consider(nextH, "h");
    consider(nextP, "p");
    consider(nextTblOpen, "tblOpen");
    consider(nextTblClose, "tblClose");
    if (next < 0 || kind === null) break;
    if (kind === "tblClose") {
      tblDepth = Math.max(0, tblDepth - 1);
      i = next + 14;
      nextTblClose = xml.indexOf("</table:table>", i);
      continue;
    }
    if (kind === "tblOpen") {
      if (tblDepth === 0) {
        const el = extractBalancedElement(xml, next, "table:table");
        if (!el) break;
        const md = odtTableToMarkdown(el.xml);
        if (md) blocks.push(md);
        i = el.end;
        nextTblOpen = xml.indexOf("<table:table", i);
        nextTblClose = xml.indexOf("</table:table>", i);
        continue;
      }
      tblDepth += 1;
      i = next + 12;
      nextTblOpen = xml.indexOf("<table:table", i);
      continue;
    }
    const tag = kind === "h" ? "text:h" : "text:p";
    const gt = xml.indexOf(">", next);
    if (gt < 0) break;
    if (xml[gt - 1] === "/") {
      i = gt + 1;
      continue;
    }
    const closeTok = `</${tag}>`;
    const closeAt = xml.indexOf(closeTok, gt + 1);
    if (closeAt < 0) break;
    const end = closeAt + closeTok.length;
    if (tblDepth === 0) {
      const attrs = xml.slice(next + tag.length + 1, gt);
      const inner = xml.slice(gt + 1, closeAt);
      if (kind === "h") {
        const levelMatch = /text:outline-level="(\d+)"/i.exec(attrs);
        const level = Math.min(6, Math.max(1, Number(levelMatch?.[1] || 1)));
        const text = extractOdtInline(inner).replace(/\s+/g, " ").trim();
        if (text) blocks.push(`${"#".repeat(level)} ${text}`);
      } else {
        const text = extractOdtInline(inner).trim();
        if (text) blocks.push(text);
      }
    }
    i = end;
  }
  return blocks.join("\n\n").trim();
}
function inflatePdfStream(data, maxBytes) {
  const cap = Math.min(MAX_PDF_STREAM_INFLATED, Math.max(0, maxBytes));
  if (cap <= 0) {
    throw new FundusZipGuardError("ZIP_BOMB_SIZE", "PDF inflated payload exceeds size cap");
  }
  try {
    const out = inflateSync(Buffer.from(data), { maxOutputLength: cap });
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
  } catch (err) {
    const code = err.code;
    if (code === "ERR_BUFFER_TOO_LARGE") {
      throw new FundusZipGuardError("ZIP_BOMB_SIZE", "PDF stream exceeds size cap");
    }
    try {
      const out = inflateRawSync(Buffer.from(data), { maxOutputLength: cap });
      return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
    } catch (err2) {
      const code2 = err2.code;
      if (code2 === "ERR_BUFFER_TOO_LARGE") {
        throw new FundusZipGuardError("ZIP_BOMB_SIZE", "PDF stream exceeds size cap");
      }
      throw err2;
    }
  }
}
function decodeUtf16BeHex(hex) {
  const clean = hex.replace(/[\s\n\r\t]/g, "");
  const units = [];
  for (let i = 0; i + 3 < clean.length; i += 4) {
    units.push(Number.parseInt(clean.slice(i, i + 4), 16));
  }
  if (units.length === 0 && clean.length === 2) {
    return String.fromCharCode(Number.parseInt(clean, 16));
  }
  return String.fromCharCode(...units);
}
function parsePdfToUnicodeCMap(cmapSrc) {
  let codeByteWidth = 2;
  const csMatch = /begincodespacerange[\s\S]*?<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>[\s\S]*?endcodespacerange/i.exec(
    cmapSrc
  );
  if (csMatch && csMatch[1].length <= 2 && csMatch[2].length <= 2) {
    codeByteWidth = 1;
  }
  const map = /* @__PURE__ */ new Map();
  const bfCharRe = /beginbfchar([\s\S]*?)endbfchar/gi;
  let cm;
  while ((cm = bfCharRe.exec(cmapSrc)) !== null) {
    const pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let pm;
    while ((pm = pairRe.exec(cm[1])) !== null) {
      if (pm[1].length <= 2) codeByteWidth = 1;
      const cid = Number.parseInt(pm[1], 16);
      if (Number.isFinite(cid)) {
        map.set(cid, decodeUtf16BeHex(pm[2]));
      }
    }
  }
  const bfRangeRe = /beginbfrange([\s\S]*?)endbfrange/gi;
  let rm;
  while ((rm = bfRangeRe.exec(cmapSrc)) !== null) {
    const rangeLineRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([\s\S]*?)\])/g;
    let lm;
    while ((lm = rangeLineRe.exec(rm[1])) !== null) {
      if (lm[1].length <= 2) codeByteWidth = 1;
      const lo = Number.parseInt(lm[1], 16);
      const hi = Number.parseInt(lm[2], 16);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo || hi - lo > 65535) continue;
      if (lm[3] !== void 0) {
        let dst = Number.parseInt(lm[3], 16);
        for (let cid = lo; cid <= hi; cid += 1, dst += 1) {
          map.set(cid, String.fromCodePoint(dst));
        }
      } else if (lm[4] !== void 0) {
        const targets = [];
        const tgtRe = /<([0-9A-Fa-f]+)>/g;
        let tm;
        while ((tm = tgtRe.exec(lm[4])) !== null) {
          targets.push(decodeUtf16BeHex(tm[1]));
        }
        for (let idx = 0; idx < targets.length && lo + idx <= hi; idx += 1) {
          map.set(lo + idx, targets[idx]);
        }
      }
    }
  }
  return { codeByteWidth, map };
}
function decodePdfLiteralBytes(raw) {
  const out = [];
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charCodeAt(i);
    if (ch !== 92) {
      out.push(ch & 255);
      continue;
    }
    const next = raw[i + 1];
    if (next === void 0) break;
    if (next >= "0" && next <= "7") {
      let oct = next;
      i += 1;
      for (let k = 0; k < 2; k += 1) {
        const peek = raw[i + 1];
        if (peek !== void 0 && peek >= "0" && peek <= "7") {
          oct += peek;
          i += 1;
        } else break;
      }
      out.push(Number.parseInt(oct, 8) & 255);
      continue;
    }
    i += 1;
    if (next === "\r" && raw[i + 1] === "\n") {
      i += 1;
      continue;
    }
    if (next === "\r" || next === "\n") continue;
    switch (next) {
      case "n":
        out.push(10);
        break;
      case "r":
        out.push(13);
        break;
      case "t":
        out.push(9);
        break;
      case "b":
        out.push(8);
        break;
      case "f":
        out.push(12);
        break;
      default:
        out.push(next.charCodeAt(0) & 255);
        break;
    }
  }
  return Uint8Array.from(out);
}
function decodePdfHexBytes(hex) {
  let clean = hex.replace(/[\s\n\r\t]/g, "");
  if (clean.length % 2 === 1) clean += "0";
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) & 255;
  }
  return out;
}
function decodePdfBytesWithCMap(rawBytes, cmap) {
  if (cmap && cmap.map.size > 0) {
    let out2 = "";
    if (cmap.codeByteWidth === 2 && rawBytes.length >= 2) {
      for (let i = 0; i + 1 < rawBytes.length; i += 2) {
        const cid = rawBytes[i] << 8 | rawBytes[i + 1];
        const mapped = cmap.map.get(cid);
        if (mapped !== void 0) out2 += mapped;
      }
      return out2;
    }
    for (let i = 0; i < rawBytes.length; i += 1) {
      const cid = rawBytes[i];
      const mapped = cmap.map.get(cid);
      out2 += mapped !== void 0 ? mapped : String.fromCharCode(cid);
    }
    return out2;
  }
  if (rawBytes.length >= 2 && rawBytes[0] === 254 && rawBytes[1] === 255) {
    let s = "";
    for (let i = 2; i + 1 < rawBytes.length; i += 2) {
      s += String.fromCharCode(rawBytes[i] << 8 | rawBytes[i + 1]);
    }
    return s;
  }
  let out = "";
  for (let i = 0; i < rawBytes.length; i += 1) {
    const b = rawBytes[i];
    if (b >= 32 || b === 9 || b === 10 || b === 13) {
      out += String.fromCharCode(b);
    }
  }
  return out;
}
function extractTextFromPdfContent(content, fontCMaps) {
  const spans = [];
  let currentY = null;
  let activeFont = null;
  const chunkRe = /(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+cm\b|\bBT\b([\s\S]*?)\bET\b/g;
  let chMatch;
  while ((chMatch = chunkRe.exec(content)) !== null) {
    if (chMatch[7] === void 0) {
      const ty = Number(chMatch[6]);
      if (Number.isFinite(ty)) currentY = ty;
      continue;
    }
    const body = chMatch[7];
    let line = "";
    let spanY = currentY;
    const flush = () => {
      const t = line.replace(/[ \t]+/g, " ").trim();
      if (t) spans.push({ y: spanY, text: t });
      line = "";
    };
    const tokenRe = /\/([A-Za-z0-9_.+-]+)\s+-?\d*\.?\d+\s+Tf\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+Td\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+TD\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+Tm\b|\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f \t\r\n]+)>|\[([\s\S]*?)\]|Tj|TJ|T\*|'|"/g;
    let tm;
    let pendingText = null;
    while ((tm = tokenRe.exec(body)) !== null) {
      const tok = tm[0];
      if (tm[1] !== void 0) {
        activeFont = tm[1];
        continue;
      }
      if (tm[2] !== void 0 || tm[4] !== void 0) {
        const dy = Number(tm[3] ?? tm[5] ?? 0);
        if (Math.abs(dy) > 1.5) {
          flush();
          if (spanY !== null && Number.isFinite(dy)) spanY += dy;
        }
        continue;
      }
      if (tm[6] !== void 0) {
        const nextY = Number(tm[11]);
        if (Number.isFinite(nextY) && nextY !== 0) {
          if (spanY !== null && Math.abs(nextY - spanY) > 2.5) flush();
          spanY = nextY;
        }
        continue;
      }
      const cmap = activeFont ? fontCMaps?.get(activeFont) : void 0;
      if (tok.startsWith("(") && tok.endsWith(")")) {
        pendingText = decodePdfBytesWithCMap(decodePdfLiteralBytes(tok.slice(1, -1)), cmap);
        continue;
      }
      if (tok.startsWith("<") && tok.endsWith(">") && tm[12] !== void 0) {
        pendingText = decodePdfBytesWithCMap(decodePdfHexBytes(tm[12]), cmap);
        continue;
      }
      if (tok.startsWith("[") && tm[13] !== void 0) {
        const arr = tm[13];
        const parts = [];
        const innerRe = /\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f \t\r\n]+)>|(-?\d*\.?\d+)/g;
        let im;
        while ((im = innerRe.exec(arr)) !== null) {
          if (im[0].startsWith("(")) {
            parts.push(decodePdfBytesWithCMap(decodePdfLiteralBytes(im[0].slice(1, -1)), cmap));
          } else if (im[1] !== void 0) {
            parts.push(decodePdfBytesWithCMap(decodePdfHexBytes(im[1]), cmap));
          } else if (im[2] !== void 0) {
            const kern = Number(im[2]);
            if (kern <= -180 && parts.length > 0 && !parts[parts.length - 1].endsWith(" ")) {
              parts.push(" ");
            }
          }
        }
        pendingText = parts.join("");
        continue;
      }
      if (tok === "Tj" || tok === "TJ" || tok === "'" || tok === '"') {
        if (tok === "'" || tok === '"') flush();
        if (pendingText !== null) {
          if (line && !line.endsWith(" ") && !pendingText.startsWith(" ")) {
            line += pendingText;
          } else {
            line += pendingText;
          }
          pendingText = null;
        }
        continue;
      }
      if (tok === "T*") {
        flush();
        continue;
      }
    }
    flush();
  }
  const lines = [];
  let prevY = null;
  for (const sp of spans) {
    if (lines.length > 0 && sp.y !== null && prevY !== null && Math.abs(sp.y - prevY) <= 2.5) {
      const prev = lines[lines.length - 1];
      const sep3 = prev.endsWith(" ") || sp.text.startsWith(" ") || /^[,.;:!?)}\]]/.test(sp.text) ? "" : " ";
      lines[lines.length - 1] = `${prev}${sep3}${sp.text}`;
    } else {
      lines.push(sp.text);
    }
    if (sp.y !== null) prevY = sp.y;
  }
  return lines.join("\n").trim();
}
function resolveIndirectPdfLength(refId, objs, ascii) {
  const existing = objs.get(refId);
  if (existing) {
    const n = Number.parseInt(existing.body.trim(), 10);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  const re = new RegExp(`\\b${refId}\\s+\\d+\\s+obj\\s+(\\d+)\\s*endobj`, "m");
  const m = re.exec(ascii);
  if (m) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return null;
}
function stripPdfStreamTrailingNewline(data) {
  if (data.length >= 1 && data[data.length - 1] === 10) {
    const end = data.length - (data.length >= 2 && data[data.length - 2] === 13 ? 2 : 1);
    return data.subarray(0, end);
  }
  return data;
}
function parsePdfObjects(bytes) {
  const ascii = Buffer.from(bytes).toString("latin1");
  const objs = /* @__PURE__ */ new Map();
  let inflatedTotal = 0;
  const objRe = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let m;
  while ((m = objRe.exec(ascii)) !== null) {
    const id = Number(m[1]);
    const body = m[2] || "";
    let streamText = null;
    const sm = /([\s\S]*?)stream\r?\n([\s\S]*?)endstream/.exec(body);
    if (sm) {
      const dict = sm[1] || "";
      let data = Buffer.from(sm[2] || "", "latin1");
      const indirectLen = /\/Length\s+(\d+)\s+\d+\s+R\b/.exec(dict);
      const directLen = !indirectLen ? /\/Length\s+(\d+)\b(?!\s+\d+\s+R\b)/.exec(dict) : null;
      if (indirectLen) {
        const refId = Number(indirectLen[1]);
        const resolved = Number.isFinite(refId) && refId >= 0 ? resolveIndirectPdfLength(refId, objs, ascii) : null;
        if (resolved !== null && resolved <= data.length) {
          data = data.subarray(0, resolved);
        } else {
          data = stripPdfStreamTrailingNewline(data);
        }
      } else if (directLen) {
        const len = Number(directLen[1]);
        if (Number.isFinite(len) && len >= 0 && len <= data.length) {
          data = data.subarray(0, len);
        }
      } else {
        data = stripPdfStreamTrailingNewline(data);
      }
      if (/\/FlateDecode\b/.test(dict)) {
        try {
          const remaining = MAX_PDF_TOTAL_INFLATED - inflatedTotal;
          const inflated = inflatePdfStream(data, remaining);
          inflatedTotal += inflated.length;
          streamText = Buffer.from(inflated).toString("latin1");
        } catch {
          streamText = null;
        }
      } else {
        streamText = Buffer.from(data).toString("latin1");
      }
    }
    objs.set(id, { id, body, streamText });
  }
  return objs;
}
function resolveFontCMapsForDict(dictSource, objs, cmapByFontObj) {
  const result = /* @__PURE__ */ new Map();
  let fontSection = dictSource;
  const resRef = /\/Resources\s+(\d+)\s+\d+\s+R\b/.exec(dictSource);
  if (resRef) {
    const resObj = objs.get(Number(resRef[1]));
    if (resObj) fontSection += `
${resObj.body}`;
  }
  const fontDictRef = /\/Font\s+(\d+)\s+\d+\s+R\b/.exec(fontSection);
  if (fontDictRef) {
    const fObj = objs.get(Number(fontDictRef[1]));
    if (fObj) fontSection += `
${fObj.body}`;
  }
  const fontEntryRe = /\/([A-Za-z0-9_.+-]+)\s+(\d+)\s+\d+\s+R\b/g;
  let fm;
  while ((fm = fontEntryRe.exec(fontSection)) !== null) {
    const alias = fm[1];
    const targetId = Number(fm[2]);
    const cmap = cmapByFontObj.get(targetId);
    if (cmap) result.set(alias, cmap);
  }
  return result;
}
function extractPdfText(bytes) {
  const objs = parsePdfObjects(bytes);
  const cmapByFontObj = /* @__PURE__ */ new Map();
  const globalFontAliases = /* @__PURE__ */ new Map();
  for (const obj of objs.values()) {
    if (!/\/Type\s*\/Font\b/.test(obj.body) && !/\/ToUnicode\b/.test(obj.body)) continue;
    const tuRef = /\/ToUnicode\s+(\d+)\s+\d+\s+R\b/.exec(obj.body);
    if (!tuRef) continue;
    const cmapObj = objs.get(Number(tuRef[1]));
    if (!cmapObj?.streamText || !/begincmap|beginbf/i.test(cmapObj.streamText)) continue;
    cmapByFontObj.set(obj.id, parsePdfToUnicodeCMap(cmapObj.streamText));
  }
  for (const obj of objs.values()) {
    if (!obj.body.includes("/Font")) continue;
    for (const [k, v] of resolveFontCMapsForDict(obj.body, objs, cmapByFontObj)) {
      if (!globalFontAliases.has(k)) globalFontAliases.set(k, v);
    }
  }
  const pageTexts = [];
  const visitedStreamIds = /* @__PURE__ */ new Set();
  for (const obj of objs.values()) {
    if (!/\/Type\s*\/Page\b(?!s)/.test(obj.body)) continue;
    const pageFontMap = resolveFontCMapsForDict(obj.body, objs, cmapByFontObj);
    for (const [k, v] of globalFontAliases) {
      if (!pageFontMap.has(k)) pageFontMap.set(k, v);
    }
    const contentIds = [];
    const arrMatch = /\/Contents\s*\[([\s\S]*?)\]/.exec(obj.body);
    if (arrMatch) {
      const refRe = /(\d+)\s+\d+\s+R\b/g;
      let rm;
      while ((rm = refRe.exec(arrMatch[1])) !== null) contentIds.push(Number(rm[1]));
    } else {
      const singleMatch = /\/Contents\s+(\d+)\s+\d+\s+R\b/.exec(obj.body);
      if (singleMatch) contentIds.push(Number(singleMatch[1]));
    }
    const chunks = [];
    for (const cid of contentIds) {
      visitedStreamIds.add(cid);
      const cObj = objs.get(cid);
      if (cObj?.streamText && /\bBT\b[\s\S]*?\bET\b/.test(cObj.streamText)) {
        const extracted = extractTextFromPdfContent(cObj.streamText, pageFontMap);
        if (extracted) chunks.push(extracted);
      }
    }
    if (chunks.length > 0) pageTexts.push(chunks.join("\n"));
  }
  if (pageTexts.length === 0) {
    for (const obj of objs.values()) {
      if (visitedStreamIds.has(obj.id) || !obj.streamText) continue;
      if (/begincmap|beginbf/i.test(obj.streamText)) continue;
      if (!/\bBT\b[\s\S]*?\bET\b/.test(obj.streamText)) continue;
      const extracted = extractTextFromPdfContent(obj.streamText, globalFontAliases);
      if (extracted) pageTexts.push(extracted);
    }
  }
  const text = pageTexts.join("\n\n").replace(/\s*\u00ad\s*\r?\n\s*/g, "").replace(/\u00ad/g, "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "").trim();
  const nonWs = text.replace(/\s+/g, "").length;
  if (nonWs < 20) {
    throw new FundusPdfNoTextLayerError();
  }
  return text;
}
function extractOfficeOrPdfText(kind, bytes) {
  if (kind === "docx") return extractDocxMarkdown(bytes);
  if (kind === "odt") return extractOdtMarkdown(bytes);
  return extractPdfText(bytes);
}

// src/core/quotes.ts
var FUNDUS_ID_RE = /^(?:pas|src)-[0-9a-f]{12}$/;
function canonicalizeQuote(raw) {
  let s = raw.normalize("NFKC");
  s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  s = s.replace(/^[ \t]*[:>]+[ \t]?/gm, "");
  s = s.replace(/(^|\s):+(?=[A-Za-zÄÖÜäöüß0-9"„'([«‹*])/g, "$1");
  s = s.replace(/^[ \t]*#{1,6}[ \t]+/gm, "").replace(/={2,}/g, " ");
  s = s.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1");
  s = s.replace(/\[([^\]]+)\]\([^)\n]+\)/g, "$1");
  s = s.replace(/'{2,5}|\*\*/g, "");
  s = s.replace(/(^|[\s([{>"'])__(?=\S)([^_\n]+?\S)__(?=[\s)\]}.,;:!?"']|$)/g, "$1$2");
  s = s.replace(/(^|[\s([{>"'])(\*|_)(?=\S)([^*\n]+?\S)\2(?=[\s)\]}.,;:!?"']|$)/g, "$1$3");
  s = s.replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB\u2039\u203A]/g, '"');
  s = s.replace(/[\u2018\u2019\u201A\u201B]/g, "'");
  s = s.replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, "-");
  s = s.replace(/\[\u2026\]/g, "[...]");
  s = s.replace(/\u2026/g, "...");
  s = s.replace(/[\s\u00A0]+/g, " ").trim();
  return s;
}
function computeQuoteSha256(raw) {
  return sha256Hex(Buffer.from(canonicalizeQuote(raw), "utf8"));
}
function galleyInlinesToText(nodes) {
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
        out += galleyInlinesToText(node.c);
        break;
      case "cloze":
        out += "[...]";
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
var MULTI_PASSAGE_TIP = " Tip: when quoting across multiple consecutive passages, you may reference the parent src-... ID and omit quoteSha256.";
function verifyQuote(input, lookup) {
  const sourceId = String(input.provenance.sourceId ?? "").trim();
  const canon = canonicalizeQuote(input.text);
  const actualHash = computeQuoteSha256(canon);
  if (!FUNDUS_ID_RE.test(sourceId)) {
    return { ok: true, code: "NON_FUNDUS_ID", sourceId, canonicalSha256: actualHash };
  }
  let expectedBody;
  let expectedSha;
  let parentSourceId;
  if (sourceId.startsWith("pas-")) {
    const row = lookup.lookupPassage(sourceId);
    if (!row) {
      return {
        ok: false,
        code: "FUNDUS_UNKNOWN_SOURCE",
        sourceId,
        canonicalSha256: actualHash,
        message: `Unknown fundus passage ${sourceId}`
      };
    }
    expectedBody = canonicalizeQuote(row.canonical_body);
    expectedSha = row.quote_sha256;
    parentSourceId = row.source_id;
  } else {
    const joined = lookup.lookupSourceBodies(sourceId);
    if (joined === null) {
      return {
        ok: false,
        code: "FUNDUS_UNKNOWN_SOURCE",
        sourceId,
        canonicalSha256: actualHash,
        message: `Unknown fundus source ${sourceId}`
      };
    }
    expectedBody = canonicalizeQuote(joined);
  }
  if (input.provenance.mode === "adapted") {
    return {
      ok: true,
      code: "VERIFIED_ADAPTED",
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha
    };
  }
  const reCanonExpectedSha = sourceId.startsWith("pas-") ? computeQuoteSha256(expectedBody) : void 0;
  const provHash = input.provenance.quoteSha256;
  const hashMismatchMessage = `quoteSha256 mismatch for ${sourceId}: computedQuoteSha256="${actualHash}" does not match stored passage hash (pass provenance: { passageId: "${sourceId}" } to hydrate the exact verbatim passage from Fundus, or omit quoteSha256 to verify verbatim text against ${sourceId}).` + MULTI_PASSAGE_TIP;
  if (sourceId.startsWith("pas-") && (actualHash === expectedSha || reCanonExpectedSha !== void 0 && actualHash === reCanonExpectedSha)) {
    if (provHash === void 0 || provHash === expectedSha || provHash === reCanonExpectedSha || provHash === actualHash) {
      return {
        ok: true,
        code: "VERIFIED_EXACT",
        sourceId,
        canonicalSha256: actualHash,
        expectedSha256: expectedSha
      };
    }
    return {
      ok: false,
      code: "FUNDUS_HASH_MISMATCH",
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
      message: hashMismatchMessage
    };
  }
  const checkExcerptSegmentsAgainst = (candidate, haystack) => {
    const parts = candidate.split(/\s*\[\.{3}\]\s*/g).filter((p) => p.length > 0);
    if (parts.length === 0 || parts.some((p) => p.length < 12)) {
      return {
        ok: false,
        message: "Quoted text diverges from verbatim archive source (segment too short or empty)"
      };
    }
    let searchFrom = 0;
    for (const part of parts) {
      const idx = haystack.indexOf(part, searchFrom);
      if (idx < 0) {
        const preview = part.length > 48 ? `${part.slice(0, 48)}\u2026` : part;
        return {
          ok: false,
          message: `Quoted text diverges from verbatim archive source (segment not found: "${preview}").${MULTI_PASSAGE_TIP}`
        };
      }
      searchFrom = idx + part.length;
    }
    return { ok: true };
  };
  let segCheck = checkExcerptSegmentsAgainst(canon, expectedBody);
  let strippedHash;
  if (!segCheck.ok && canon.length > 14 && canon.startsWith('"') && canon.endsWith('"')) {
    const unwrapped = canon.slice(1, -1).trim();
    const retry = checkExcerptSegmentsAgainst(unwrapped, expectedBody);
    if (retry.ok) {
      segCheck = retry;
      strippedHash = computeQuoteSha256(unwrapped);
    }
  }
  if (!segCheck.ok && sourceId.startsWith("pas-") && parentSourceId) {
    const parentJoined = lookup.lookupSourceBodies(parentSourceId);
    if (parentJoined !== null) {
      const canonParent = canonicalizeQuote(parentJoined);
      let parentCheck = checkExcerptSegmentsAgainst(canon, canonParent);
      if (!parentCheck.ok && canon.length > 14 && canon.startsWith('"') && canon.endsWith('"')) {
        const unwrapped = canon.slice(1, -1).trim();
        const retryParent = checkExcerptSegmentsAgainst(unwrapped, canonParent);
        if (retryParent.ok) {
          parentCheck = retryParent;
          strippedHash = computeQuoteSha256(unwrapped);
        }
      }
      if (parentCheck.ok) {
        segCheck = parentCheck;
      }
    }
  }
  if (!segCheck.ok) {
    return {
      ok: false,
      code: "FUNDUS_QUOTE_DRIFT",
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
      message: segCheck.message
    };
  }
  if (provHash === void 0 || provHash === actualHash || strippedHash !== void 0 && provHash === strippedHash || expectedSha !== void 0 && provHash === expectedSha || reCanonExpectedSha !== void 0 && provHash === reCanonExpectedSha) {
    return {
      ok: true,
      code: "VERIFIED_EXCERPT",
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha
    };
  }
  return {
    ok: false,
    code: "FUNDUS_HASH_MISMATCH",
    sourceId,
    canonicalSha256: actualHash,
    expectedSha256: expectedSha,
    message: hashMismatchMessage
  };
}

// src/core/search.ts
var MIN_SUBSTRING_TOKEN_LEN = 4;
function sanitizeFts5Query(raw) {
  const tokens = [];
  const re = /[\p{L}\p{N}]{2,}|[0-9]/gu;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const tok = m[0];
    if (tok.length === 1 && !/[0-9]/.test(tok)) continue;
    tokens.push(tok);
    if (tokens.length >= 12) break;
  }
  const quoted = tokens.map((t) => `"${t.replace(/"/g, '""')}"*`);
  return {
    tokens,
    andExpr: quoted.join(" AND "),
    orExpr: quoted.join(" OR ")
  };
}
function isBrowseQuery(query) {
  const q = query.trim();
  return q === "" || q === "*";
}
function substringFallbackTokens(tokens) {
  return tokens.filter((t) => t.length >= MIN_SUBSTRING_TOKEN_LEN);
}
function escapeLikePattern(raw) {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
function likeContainsPattern(token) {
  return `%${escapeLikePattern(token.toLowerCase())}%`;
}

// src/core/libraryViewModel.ts
function cleanDisplaySnippet(raw, maxChars = 200) {
  if (!raw) return "";
  let text = String(raw).replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[img\]\([^)]*\)/gi, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/(^|\s)#+\s+/g, "$1").replace(/[*_`~]+/g, "").replace(/\s+/g, " ").trim();
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = lastSpace >= Math.floor(maxChars * 0.55) ? cut.slice(0, lastSpace) : cut;
  return `${trimmed.replace(/[,;:.\-–—]+$/, "").trim()}\u2026`;
}
function groupSearchRowsBySource(rows, maxInlinePassages = 5) {
  const acc = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const sid = row.sourceId;
    if (!sid) continue;
    const rank = typeof row.rank === "number" && Number.isFinite(row.rank) ? row.rank : 0;
    const cleaned = cleanDisplaySnippet(row.bodyOrSnippet ?? "", 200);
    let group = acc.get(sid);
    if (!group) {
      group = {
        sourceId: sid,
        matchCount: 0,
        bestRank: rank,
        topSnippet: cleaned,
        seenPassages: /* @__PURE__ */ new Set(),
        matchedPassages: []
      };
      acc.set(sid, group);
    } else if (rank < group.bestRank) {
      group.bestRank = rank;
      if (cleaned) group.topSnippet = cleaned;
    } else if (!group.topSnippet && cleaned) {
      group.topSnippet = cleaned;
    }
    if (row.entryKind === "passage" && row.entryId && !group.seenPassages.has(row.entryId)) {
      group.seenPassages.add(row.entryId);
      group.matchCount += 1;
      if (group.matchedPassages.length < maxInlinePassages) {
        group.matchedPassages.push({
          id: row.entryId,
          locator: row.locator ?? "",
          ...row.sectionHeading ? { sectionHeading: row.sectionHeading } : {},
          snippet: cleaned,
          ...row.quoteSha256 ? { quoteSha256: row.quoteSha256 } : {}
        });
      }
    }
  }
  const out = /* @__PURE__ */ new Map();
  for (const [sid, g] of acc) {
    out.set(sid, {
      sourceId: g.sourceId,
      matchCount: g.matchCount,
      bestRank: g.bestRank,
      topSnippet: g.topSnippet,
      matchedPassages: g.matchedPassages
    });
  }
  return out;
}
function sortLibraryItems(items, sortBy) {
  const copy = [...items];
  if (sortBy === "relevance") {
    return copy;
  }
  copy.sort((a, b) => {
    if (sortBy === "title") {
      const cmp = a.title.localeCompare(b.title, void 0, { sensitivity: "base" });
      return cmp !== 0 ? cmp : a.sourceId.localeCompare(b.sourceId);
    }
    if (sortBy === "type") {
      const cmp = String(a.sourceKind).localeCompare(String(b.sourceKind));
      if (cmp !== 0) return cmp;
      const titleCmp = a.title.localeCompare(b.title, void 0, { sensitivity: "base" });
      return titleCmp !== 0 ? titleCmp : a.sourceId.localeCompare(b.sourceId);
    }
    if (sortBy === "length") {
      const pDiff = (b.passageCount || 0) - (a.passageCount || 0);
      if (pDiff !== 0) return pDiff;
      const bDiff = (b.byteLength || 0) - (a.byteLength || 0);
      if (bDiff !== 0) return bDiff;
      return a.title.localeCompare(b.title, void 0, { sensitivity: "base" });
    }
    const tCmp = String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    if (tCmp !== 0) return tCmp;
    return a.title.localeCompare(b.title, void 0, { sensitivity: "base" });
  });
  return copy;
}
function formatHealthSummary(stats) {
  const s = Math.max(0, Number(stats.sources) || 0);
  const m = Math.max(0, Number(stats.media) || 0);
  const sLabel = s === 1 ? "source" : "sources";
  const mLabel = m === 1 ? "image" : "images";
  return `${s} ${sLabel} \xB7 ${m} ${mLabel}`;
}

// src/core/vault.ts
var MAX_ATTACHMENT_BYTES = 32 * 1024 * 1024;
var ATTACHMENT_HASH_ID_RE = /^(?:sha256:)?([0-9a-f]{64})$/i;
var ID_RE = /^(?:pas|src)-[0-9a-f]{12}$/;
function textToLiteralGalleyInlines(raw) {
  const lines = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (i > 0) out.push({ t: "newline" });
    const line = lines[i];
    if (line.length > 0) out.push({ t: "text", v: line });
  }
  return out;
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const set = /* @__PURE__ */ new Set();
  for (const t of tags) {
    const s = String(t ?? "").trim().toLowerCase();
    if (s) set.add(s);
  }
  return [...set].sort();
}
function mergeTags(a, b) {
  return normalizeTags([...a, ...b]);
}
function sourceIdFor(kind, blobSha256, normalizedUrl) {
  const key = kind === "web-mission" && normalizedUrl ? `web-mission:${normalizedUrl}:${blobSha256}` : `${kind}:${blobSha256}`;
  return `src-${sha256Hex(key).slice(0, 12)}`;
}
function passageIdFor(sourceId, ordinal, quoteSha256) {
  return `pas-${sha256Hex(`${sourceId}:${ordinal}:${quoteSha256}`).slice(0, 12)}`;
}
function extOf(filePath) {
  return extname(filePath).replace(/^\./, "").toLowerCase();
}
function kindFromExt(ext) {
  if (ext === "md") return "markdown";
  if (ext === "txt" || ext === "wiki" || ext === "csv") return "text";
  if (ext === "json") return "json-pack";
  if (ext === "docx") return "docx";
  if (ext === "odt") return "odt";
  if (ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) return "media-file";
  return null;
}
function isOfficeOrPdfKind(kind) {
  return kind === "docx" || kind === "odt" || kind === "pdf";
}
var IMAGE_EXTS = /* @__PURE__ */ new Set(["png", "jpg", "jpeg", "webp", "gif", "svg"]);
function extFromMediaType(mediaType) {
  if (!mediaType) return null;
  const mt = mediaType.trim().toLowerCase().split(";")[0].trim();
  if (mt === "image/png") return "png";
  if (mt === "image/jpeg" || mt === "image/jpg") return "jpg";
  if (mt === "image/webp") return "webp";
  if (mt === "image/gif") return "gif";
  if (mt === "image/svg+xml") return "svg";
  return null;
}
function ensureImageFilename(filename, mediaType, bytes) {
  const clean = basename(filename || "attachment");
  const ext = extOf(clean);
  if (IMAGE_EXTS.has(ext)) return clean;
  const inferred = extFromMediaType(mediaType) ?? (() => {
    const sniff = sniffMedia(bytes);
    return sniff.ok ? sniff.ext : null;
  })();
  if (!inferred) return clean;
  if (!ext) return `${clean}.${inferred}`;
  return `${clean}.${inferred}`;
}
var SKIPPED_DIR_NAMES = /* @__PURE__ */ new Set(["node_modules", "galley-exports", "almanac", "dist", "out"]);
var SKIPPED_FILE_NAMES = /* @__PURE__ */ new Set([
  "agents.md",
  "status.md",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "cordis.patch.yml"
]);
function shouldSkipEntryName(name2, isDir) {
  if (!name2 || name2.startsWith(".") || name2.startsWith("~$")) return true;
  const lower = name2.toLowerCase();
  if (isDir) return SKIPPED_DIR_NAMES.has(lower);
  if (lower.endsWith(".tmp") || lower.endsWith(".swp")) return true;
  return SKIPPED_FILE_NAMES.has(lower);
}
function slugifyTagPart(raw) {
  return raw.replace(/ä/gi, "ae").replace(/ö/gi, "oe").replace(/ü/gi, "ue").replace(/ß/g, "ss").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
}
function deriveFolderTags(segment) {
  const parts = segment.split(/\s+[-–—]\s+/).map(slugifyTagPart).filter((s) => s.length >= 2 && !/^\d+$/.test(s));
  const full = slugifyTagPart(segment);
  const out = new Set(parts);
  if (full.length >= 2 && !/^\d+$/.test(full)) out.add(full);
  return [...out];
}
function detectCourseTag(startDir) {
  let cur = startDir;
  for (let depth = 0; depth < 4; depth += 1) {
    const marker = join3(cur, ".ivory-course.json");
    if (existsSync3(marker)) {
      try {
        const parsed = JSON.parse(readFileSync3(marker, "utf8"));
        if (typeof parsed?.slug === "string" && parsed.slug.trim()) {
          return `course:${parsed.slug.trim().toLowerCase()}`;
        }
      } catch {
      }
    }
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}
function unquoteYamlScalar(raw) {
  const t = raw.trim();
  if (t.startsWith('"') && t.endsWith('"') || t.startsWith("'") && t.endsWith("'")) {
    return t.slice(1, -1).trim();
  }
  return t;
}
function parseYamlFrontmatter(rawText) {
  if (!rawText.startsWith("---\n") && !rawText.startsWith("---\r\n")) return {};
  const end = rawText.indexOf("\n---", 4);
  if (end < 0) return {};
  const block = rawText.slice(4, end).replace(/\r\n/g, "\n");
  const meta = {};
  const tags = [];
  let inTagsList = false;
  for (const line of block.split("\n")) {
    if (inTagsList) {
      const itemMatch = /^\s*-\s+(.+)$/.exec(line);
      if (itemMatch) {
        const v = unquoteYamlScalar(itemMatch[1]);
        if (v) tags.push(v);
        continue;
      }
      if (/^\S/.test(line)) inTagsList = false;
    }
    const kv = /^([A-Za-z0-9_]+)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    const rawVal = kv[2].trim();
    if (key === "tags") {
      if (!rawVal) {
        inTagsList = true;
      } else if (rawVal.startsWith("[") && rawVal.endsWith("]")) {
        for (const p of rawVal.slice(1, -1).split(",")) {
          const v = unquoteYamlScalar(p);
          if (v) tags.push(v);
        }
      } else {
        const v = unquoteYamlScalar(rawVal);
        if (v) tags.push(v);
      }
      continue;
    }
    const val = unquoteYamlScalar(rawVal);
    if (!val) continue;
    if (key === "title") meta.title = val;
    else if (key === "author") meta.author = val;
    else if (key === "citation") meta.citation = val;
    else if (key === "publisheddate" || key === "published_date" || key === "date") meta.publishedDate = val;
    else if (key === "language" || key === "lang") meta.language = val;
    else if (key === "license") meta.license = val;
    else if (key === "originurl" || key === "origin_url" || key === "url") meta.originUrl = val;
  }
  if (tags.length > 0) meta.tags = normalizeTags(tags);
  return meta;
}
var FundusVault = class {
  db;
  blobs;
  vaultDir;
  maxPassageChars;
  visionAdapters = /* @__PURE__ */ new Map();
  galleyAdapter = null;
  constructor(config) {
    this.vaultDir = config.vaultDir;
    this.maxPassageChars = config.maxPassageChars;
    mkdirSync2(this.vaultDir, { recursive: true });
    this.blobs = new BlobStore(this.vaultDir);
    this.db = new DatabaseSync(join3(this.vaultDir, "fundus.sqlite"));
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec("PRAGMA synchronous = NORMAL;");
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec("PRAGMA busy_timeout = 3000;");
    this.migrate();
  }
  close() {
    this.db.close();
  }
  migrate() {
    this.db.exec(`
CREATE TABLE IF NOT EXISTS sources (
  source_id        TEXT PRIMARY KEY,
  source_kind      TEXT NOT NULL,
  title            TEXT NOT NULL,
  citation         TEXT NOT NULL DEFAULT '',
  author           TEXT NOT NULL DEFAULT '',
  published_date   TEXT NOT NULL DEFAULT '',
  language         TEXT NOT NULL DEFAULT 'en',
  license          TEXT NOT NULL DEFAULT '',
  origin_url       TEXT NOT NULL DEFAULT '',
  origin_path      TEXT NOT NULL DEFAULT '',
  mission_id       TEXT NOT NULL DEFAULT '',
  artifact_id      TEXT NOT NULL DEFAULT '',
  tags_json        TEXT NOT NULL DEFAULT '[]',
  blob_sha256      TEXT NOT NULL,
  blob_rel_path    TEXT NOT NULL,
  byte_length      INTEGER NOT NULL,
  passage_count    INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS passages (
  passage_id       TEXT PRIMARY KEY,
  source_id        TEXT NOT NULL REFERENCES sources(source_id) ON DELETE CASCADE,
  ordinal          INTEGER NOT NULL,
  section_heading  TEXT NOT NULL DEFAULT '',
  locator          TEXT NOT NULL,
  body             TEXT NOT NULL,
  canonical_body   TEXT NOT NULL,
  quote_sha256     TEXT NOT NULL,
  char_count       INTEGER NOT NULL,
  UNIQUE(source_id, ordinal)
);

CREATE INDEX IF NOT EXISTS idx_passages_source ON passages(source_id, ordinal);
CREATE INDEX IF NOT EXISTS idx_passages_quote_hash ON passages(quote_sha256);

CREATE TABLE IF NOT EXISTS media_meta (
  source_id          TEXT PRIMARY KEY REFERENCES sources(source_id) ON DELETE CASCADE,
  mime_type          TEXT NOT NULL,
  width_px           INTEGER,
  height_px          INTEGER,
  caption            TEXT NOT NULL DEFAULT '',
  attribution        TEXT NOT NULL DEFAULT '',
  vision_status      TEXT NOT NULL DEFAULT 'none',
  vision_description TEXT NOT NULL DEFAULT '',
  ocr_text           TEXT NOT NULL DEFAULT '',
  vision_model       TEXT NOT NULL DEFAULT ''
);

CREATE VIRTUAL TABLE IF NOT EXISTS fundus_fts USING fts5(
  entry_id UNINDEXED,
  entry_kind UNINDEXED,
  source_id UNINDEXED,
  title,
  tags_text,
  caption_or_heading,
  body,
  tokenize = 'unicode61 remove_diacritics 2'
);
`);
  }
  getStats() {
    const sources = this.db.prepare("SELECT COUNT(*) AS c FROM sources").get().c;
    const passages = this.db.prepare("SELECT COUNT(*) AS c FROM passages").get().c;
    const media = this.db.prepare("SELECT COUNT(*) AS c FROM media_meta").get().c;
    const blobs = this.db.prepare("SELECT COUNT(DISTINCT blob_sha256) AS c FROM sources").get().c;
    return { sources, passages, media, blobs };
  }
  registerVisionAdapter(adapter) {
    this.visionAdapters.set(adapter.id, adapter);
    return () => {
      this.visionAdapters.delete(adapter.id);
    };
  }
  listUntaggedMedia(opts) {
    const force = Boolean(opts?.force);
    const idFilter = Array.isArray(opts?.sourceIds) && opts.sourceIds.length > 0 ? new Set(opts.sourceIds.map((s) => String(s).trim()).filter(Boolean)) : null;
    const rows = this.db.prepare(
      `SELECT s.source_id, s.title, s.blob_rel_path, s.tags_json,
                m.mime_type, m.caption, m.vision_status
         FROM sources s
         INNER JOIN media_meta m ON m.source_id = s.source_id
         WHERE m.mime_type != 'image/svg+xml'
         ORDER BY s.created_at DESC`
    ).all();
    const out = [];
    for (const r of rows) {
      if (idFilter && !idFilter.has(r.source_id)) continue;
      const caption = String(r.caption || "").trim();
      const title = String(r.title || "").trim();
      const vStatus = String(r.vision_status || "none");
      const alreadyTagged = vStatus === "done" || caption.length > 0 && caption.toLowerCase() !== title.toLowerCase();
      if (!force && alreadyTagged) continue;
      let tags = [];
      try {
        const parsed = JSON.parse(r.tags_json || "[]");
        if (Array.isArray(parsed)) tags = parsed.map((t) => String(t));
      } catch {
        tags = [];
      }
      out.push({
        sourceId: r.source_id,
        title,
        mimeType: r.mime_type,
        blobRelPath: r.blob_rel_path,
        tags,
        caption,
        visionStatus: vStatus
      });
    }
    return out;
  }
  applyVisionResult(input) {
    const existing = this.db.prepare("SELECT * FROM sources WHERE source_id = ?").get(input.sourceId);
    if (!existing) {
      return { ok: false, code: "NOT_FOUND", message: `Unknown source ${input.sourceId}` };
    }
    const media = this.db.prepare("SELECT * FROM media_meta WHERE source_id = ?").get(input.sourceId);
    if (!media) {
      return { ok: false, code: "NOT_MEDIA", message: `Source ${input.sourceId} is not media` };
    }
    let existingTags = [];
    try {
      const parsed = JSON.parse(String(existing.tags_json || "[]"));
      if (Array.isArray(parsed)) existingTags = parsed.map((x) => String(x));
    } catch {
      existingTags = [];
    }
    const mergedTags = normalizeTags([...existingTags, ...input.suggestedTags ?? []]);
    const description = String(input.description || "").trim();
    const caption = String(input.caption || description).trim();
    const ocrText = String(input.ocrText || "").trim();
    const model = String(input.model || "").trim();
    const existingTitle = String(existing.title || "").trim();
    const nextTitle = typeof input.title === "string" && input.title.trim().length > 0 ? input.title.trim() : existingTitle || "Image";
    const now = nowIso();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.prepare(
        `UPDATE sources
           SET title = ?, tags_json = ?, updated_at = ?
           WHERE source_id = ?`
      ).run(nextTitle, JSON.stringify(mergedTags), now, input.sourceId);
      this.db.prepare(
        `UPDATE media_meta
           SET caption = ?, vision_status = 'done', vision_description = ?, ocr_text = ?, vision_model = ?
           WHERE source_id = ?`
      ).run(caption, description, ocrText, model, input.sourceId);
      this.db.prepare("DELETE FROM fundus_fts WHERE source_id = ?").run(input.sourceId);
      const ftsBody = [description, ocrText, String(media.attribution || "")].filter(Boolean).join("\n");
      this.db.prepare(
        `INSERT INTO fundus_fts (entry_id, entry_kind, source_id, title, tags_text, caption_or_heading, body)
           VALUES (?, 'media', ?, ?, ?, ?, ?)`
      ).run(input.sourceId, input.sourceId, nextTitle, mergedTags.join(" "), caption, ftsBody);
      this.db.exec("COMMIT");
    } catch (err) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
      }
      throw err;
    }
    return {
      ok: true,
      sourceId: input.sourceId,
      title: nextTitle,
      caption,
      tags: mergedTags,
      visionModel: model
    };
  }
  async autoTagMediaBatch(opts) {
    const adapter = opts?.adapter ?? Array.from(this.visionAdapters.values())[0];
    if (!adapter) {
      return {
        ok: false,
        code: "NO_VISION_ADAPTER",
        message: "No vision adapter available",
        total: 0,
        tagged: 0,
        failed: 0,
        cancelled: false,
        model: "",
        errors: []
      };
    }
    const items = this.listUntaggedMedia({
      force: opts?.force,
      sourceIds: opts?.sourceIds
    });
    const total = items.length;
    let done = 0;
    let tagged = 0;
    let failed = 0;
    let cancelled = false;
    let model = "";
    const errors = [];
    for (const item of items) {
      if (opts?.signal?.aborted) {
        cancelled = true;
        break;
      }
      opts?.onProgress?.({ done, total, tagged, failed, currentSourceId: item.sourceId });
      try {
        const bytes = this.blobs.readBlob(item.blobRelPath);
        if (!bytes) {
          throw new Error("Blob missing on disk");
        }
        const res = await adapter.describeMedia({
          bytes,
          mimeType: item.mimeType,
          filename: item.title,
          hintTitle: item.title,
          signal: opts?.signal
        });
        model = res.model || model;
        const desc = String(res.description || "").trim();
        if (!desc) {
          throw new Error("Vision model returned empty description");
        }
        const looksGeneric = /^(img|dsc|pxl|photo|image|screenshot|wa|pic|file|upload)[-_ \d.]*(\.[a-z0-9]{2,5})?$/i.test(
          item.title
        ) || /\.(png|jpe?g|webp|gif)$/i.test(item.title);
        const derivedTitle = looksGeneric ? desc.split(/[.!?\n]/)[0].trim().slice(0, 72) || item.title : item.title;
        this.applyVisionResult({
          sourceId: item.sourceId,
          title: derivedTitle,
          caption: desc,
          description: desc,
          ocrText: res.ocrText,
          suggestedTags: res.suggestedTags,
          model: res.model
        });
        tagged += 1;
      } catch (err) {
        if (opts?.signal?.aborted) {
          cancelled = true;
          break;
        }
        failed += 1;
        const message = err instanceof Error ? err.message : String(err);
        errors.push({ sourceId: item.sourceId, message });
        try {
          this.db.prepare("UPDATE media_meta SET vision_status = 'failed' WHERE source_id = ?").run(item.sourceId);
        } catch {
        }
      }
      done += 1;
      opts?.onProgress?.({ done, total, tagged, failed });
    }
    return {
      ok: true,
      total,
      tagged,
      failed,
      cancelled,
      model,
      errors
    };
  }
  setGalleyAdapter(galley) {
    this.galleyAdapter = galley;
  }
  isMediaSource(sourceId) {
    const row = this.db.prepare("SELECT 1 AS ok FROM media_meta WHERE source_id = ?").get(sourceId);
    return Boolean(row?.ok);
  }
  lookupPassage(passageId) {
    const row = this.db.prepare("SELECT source_id, canonical_body, quote_sha256 FROM passages WHERE passage_id = ?").get(passageId);
    return row ?? null;
  }
  lookupSourceBodies(sourceId) {
    const src = this.db.prepare("SELECT source_id FROM sources WHERE source_id = ?").get(sourceId);
    if (!src) return null;
    const rows = this.db.prepare(
      "SELECT canonical_body FROM passages WHERE source_id = ? ORDER BY ordinal ASC"
    ).all(sourceId);
    return rows.map((r) => r.canonical_body).join(" ");
  }
  verifyQuote(input) {
    return verifyQuote(input, {
      lookupPassage: (id) => this.lookupPassage(id),
      lookupSourceBodies: (id) => this.lookupSourceBodies(id)
    });
  }
  checkQuotes(packet, _cwd, annotations) {
    const warnings = [];
    const blockSheetMap = /* @__PURE__ */ new Map();
    for (const sheetId of packet.sheetOrder) {
      const sheet = packet.sheets[sheetId];
      if (!sheet) continue;
      for (const block of sheet.blocks) {
        blockSheetMap.set(block.id, sheetId);
        if (!block.provenance) {
          if (block.type === "source_text") {
            warnings.push({
              code: "FUNDUS_UNSOURCED_QUOTE_BLOCK",
              severity: "warn",
              sheetId,
              blockId: block.id,
              message: `Block ${block.id} (source_text) has no provenance metadata attached.`
            });
          }
          continue;
        }
        const provSourceId = String(block.provenance.sourceId ?? "").trim();
        if (provSourceId.startsWith("src-") && block.type !== "source_text" && this.isMediaSource(provSourceId)) {
          continue;
        }
        const text = galleyInlinesToText(block.body);
        const res = this.verifyQuote({ text, provenance: block.provenance });
        if (!res.ok) {
          warnings.push({
            code: res.code,
            severity: "error",
            sheetId,
            blockId: block.id,
            message: `Block ${block.id} provenance ${block.provenance.sourceId}: ${res.message ?? res.code}`
          });
        } else if (res.code === "NON_FUNDUS_ID") {
          warnings.push({
            code: "FUNDUS_UNVERIFIED_EXTERNAL_ID",
            severity: "warn",
            sheetId,
            blockId: block.id,
            message: `Block ${block.id} provenance "${res.sourceId}" is an unverified external reference (not a Fundus pas-*/src-* ID).`
          });
        }
      }
    }
    if (annotations?.length) {
      for (const ann of annotations) {
        if (ann.resolved || !ann.provenance) continue;
        const text = galleyInlinesToText(ann.body);
        const res = this.verifyQuote({ text, provenance: ann.provenance });
        if (!res.ok) {
          warnings.push({
            code: res.code,
            severity: "error",
            sheetId: blockSheetMap.get(ann.blockId),
            blockId: ann.blockId,
            message: `Annotation ${ann.id} (block ${ann.blockId}) provenance ${ann.provenance.sourceId}: ${res.message ?? res.code}`
          });
        } else if (res.code === "NON_FUNDUS_ID") {
          warnings.push({
            code: "FUNDUS_UNVERIFIED_EXTERNAL_ID",
            severity: "warn",
            sheetId: blockSheetMap.get(ann.blockId),
            blockId: ann.blockId,
            message: `Annotation ${ann.id} (block ${ann.blockId}) provenance "${res.sourceId}" is an unverified external reference (not a Fundus pas-*/src-* ID).`
          });
        }
      }
    }
    return warnings;
  }
  upsertSourcePassages(opts) {
    const ts = nowIso();
    const existing = this.db.prepare("SELECT * FROM sources WHERE source_id = ?").get(opts.sourceId);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const prevTags = existing ? normalizeTags(JSON.parse(String(existing.tags_json || "[]"))) : [];
      const tags = mergeTags(prevTags, opts.tags);
      const title = opts.title || (existing ? String(existing.title) : "") || "Untitled";
      const citation = (opts.meta.citation?.trim() || (existing ? String(existing.citation) : "")) ?? "";
      const author = (opts.meta.author?.trim() || (existing ? String(existing.author) : "")) ?? "";
      const publishedDate = (opts.meta.publishedDate?.trim() || (existing ? String(existing.published_date) : "")) ?? "";
      const language = opts.meta.language?.trim() || (existing ? String(existing.language) : "en") || "en";
      const license = (opts.meta.license?.trim() || (existing ? String(existing.license) : "")) ?? "";
      const originUrl = (opts.meta.originUrl?.trim() || (existing ? String(existing.origin_url) : "")) ?? "";
      const originPath = (opts.meta.originPath?.trim() || (existing ? String(existing.origin_path) : "")) ?? "";
      const missionId = (opts.meta.missionId?.trim() || (existing ? String(existing.mission_id) : "")) ?? "";
      const artifactId = (opts.meta.artifactId?.trim() || (existing ? String(existing.artifact_id) : "")) ?? "";
      this.db.prepare("DELETE FROM fundus_fts WHERE source_id = ?").run(opts.sourceId);
      this.db.prepare("DELETE FROM passages WHERE source_id = ?").run(opts.sourceId);
      this.db.prepare("DELETE FROM media_meta WHERE source_id = ?").run(opts.sourceId);
      if (existing) {
        this.db.prepare(
          `UPDATE sources SET source_kind=?, title=?, citation=?, author=?, published_date=?,
             language=?, license=?, origin_url=?, origin_path=?, mission_id=?, artifact_id=?,
             tags_json=?, blob_sha256=?, blob_rel_path=?, byte_length=?, passage_count=?, updated_at=?
             WHERE source_id=?`
        ).run(
          opts.kind,
          title,
          citation,
          author,
          publishedDate,
          language,
          license,
          originUrl,
          originPath,
          missionId,
          artifactId,
          JSON.stringify(tags),
          opts.blob.sha256,
          opts.blob.relPath,
          opts.blob.sizeBytes,
          opts.passages.length,
          ts,
          opts.sourceId
        );
      } else {
        this.db.prepare(
          `INSERT INTO sources (
              source_id, source_kind, title, citation, author, published_date, language, license,
              origin_url, origin_path, mission_id, artifact_id, tags_json, blob_sha256, blob_rel_path,
              byte_length, passage_count, created_at, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        ).run(
          opts.sourceId,
          opts.kind,
          title,
          citation,
          author,
          publishedDate,
          language,
          license,
          originUrl,
          originPath,
          missionId,
          artifactId,
          JSON.stringify(tags),
          opts.blob.sha256,
          opts.blob.relPath,
          opts.blob.sizeBytes,
          opts.passages.length,
          ts,
          ts
        );
      }
      const tagsText = [...tags, license, author, publishedDate].filter(Boolean).join(" ");
      const insertPas = this.db.prepare(
        `INSERT INTO passages (
          passage_id, source_id, ordinal, section_heading, locator, body, canonical_body, quote_sha256, char_count
        ) VALUES (?,?,?,?,?,?,?,?,?)`
      );
      const insertFts = this.db.prepare(
        `INSERT INTO fundus_fts (
          entry_id, entry_kind, source_id, title, tags_text, caption_or_heading, body
        ) VALUES (?,?,?,?,?,?,?)`
      );
      const passageIds = [];
      opts.passages.forEach((p, ordinal) => {
        const canonical = canonicalizeQuote(p.body);
        const qsha = computeQuoteSha256(p.body);
        const pid = passageIdFor(opts.sourceId, ordinal, qsha);
        passageIds.push(pid);
        insertPas.run(
          pid,
          opts.sourceId,
          ordinal,
          p.sectionHeading,
          p.locator,
          p.body,
          canonical,
          qsha,
          p.body.length
        );
        insertFts.run(pid, "passage", opts.sourceId, title, tagsText, p.sectionHeading, p.body);
      });
      if (opts.media) {
        this.db.prepare(
          `INSERT INTO media_meta (
              source_id, mime_type, width_px, height_px, caption, attribution,
              vision_status, vision_description, ocr_text, vision_model
            ) VALUES (?,?,?,?,?,?, 'none', '', '', '')`
        ).run(
          opts.sourceId,
          opts.media.mimeType,
          opts.media.widthPx,
          opts.media.heightPx,
          opts.media.caption,
          opts.media.attribution
        );
        insertFts.run(
          opts.sourceId,
          "media",
          opts.sourceId,
          title,
          tagsText,
          `${opts.media.caption} ${opts.media.attribution}`.trim(),
          ""
        );
      } else if (opts.passages.length === 0) {
        insertFts.run(opts.sourceId, "passage", opts.sourceId, title, tagsText, "", "");
      }
      this.db.exec("COMMIT");
      return { created: !existing, passageCount: opts.passages.length, passageIds };
    } catch (err) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
      }
      throw err;
    }
  }
  ingestText(content, meta, kind = "text") {
    const bytes = Buffer.from(content, "utf8");
    const ext = kind === "markdown" ? "md" : kind === "json-pack" ? "json" : "txt";
    const blob = this.blobs.putBlob(bytes, ext);
    const sourceId = sourceIdFor(kind, blob.sha256, meta.originUrl);
    const chunks = chunkTextIntoPassages(content, {
      maxPassageChars: this.maxPassageChars,
      locatorPrefix: meta.artifactId || void 0
    });
    const result = this.upsertSourcePassages({
      sourceId,
      kind,
      title: meta.title,
      meta,
      blob,
      tags: normalizeTags(meta.tags),
      passages: chunks.map((c) => ({
        sectionHeading: c.sectionHeading,
        locator: c.locator,
        body: c.body
      }))
    });
    return {
      ok: true,
      sourceId,
      passageCount: result.passageCount,
      deduplicated: blob.deduplicated,
      sha256: blob.sha256
    };
  }
  /**
   * Ingest .docx / .odt / text-layer .pdf bytes: store original blob, index extracted Markdown/text.
   */
  ingestOfficeOrPdf(bytes, kind, meta) {
    let extracted;
    try {
      extracted = extractOfficeOrPdfText(kind, new Uint8Array(bytes));
    } catch (err) {
      if (err instanceof FundusPdfNoTextLayerError) {
        return {
          ok: false,
          code: err.code,
          message: err.message
        };
      }
      if (err instanceof FundusZipGuardError) {
        return {
          ok: false,
          code: err.code,
          message: err.message
        };
      }
      return {
        ok: false,
        code: "EXTRACT_FAILED",
        message: err instanceof Error ? err.message : String(err)
      };
    }
    if (!extracted.trim()) {
      return {
        ok: false,
        code: "EMPTY_CONTENT",
        message: `No extractable text from ${kind} file`
      };
    }
    const blob = this.blobs.putBlob(bytes, kind);
    const sourceId = sourceIdFor(kind, blob.sha256, meta.originUrl);
    const chunks = chunkTextIntoPassages(extracted, {
      maxPassageChars: this.maxPassageChars,
      locatorPrefix: meta.artifactId || void 0
    });
    const result = this.upsertSourcePassages({
      sourceId,
      kind,
      title: meta.title,
      meta,
      blob,
      tags: normalizeTags(meta.tags),
      passages: chunks.map((c) => ({
        sectionHeading: c.sectionHeading,
        locator: c.locator,
        body: c.body
      }))
    });
    return {
      ok: true,
      sourceId,
      kind,
      passageCount: result.passageCount,
      deduplicated: blob.deduplicated,
      sha256: blob.sha256
    };
  }
  listUnimportedWebMissions(cwd, missionsDir) {
    const root = resolveMissionsRoot(cwd, missionsDir);
    return listUnimportedMissions(root, (artifactId) => {
      const row = this.db.prepare("SELECT 1 AS ok FROM sources WHERE artifact_id = ? LIMIT 1").get(artifactId);
      return Boolean(row?.ok);
    });
  }
  ingestJsonPack(raw, meta = {}) {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, code: "INVALID_JSON", message: "Source pack is not valid JSON" };
    }
    let items = [];
    if (Array.isArray(parsed)) items = parsed;
    else if (parsed && typeof parsed === "object" && Array.isArray(parsed.sources)) {
      items = parsed.sources;
    } else {
      return {
        ok: false,
        code: "INVALID_SOURCE_PACK",
        message: "Expected { sources: [...] } or a top-level array"
      };
    }
    const sourceIds = [];
    let totalPassages = 0;
    let deduplicatedBlobs = 0;
    for (const item of items) {
      const content = String(item.content ?? "");
      if (!content.trim()) continue;
      const title = String(item.title ?? meta.title ?? "Untitled");
      const res = this.ingestText(
        content,
        {
          title,
          citation: String(item.citation ?? meta.citation ?? ""),
          author: String(item.author ?? meta.author ?? ""),
          publishedDate: String(item.publishedDate ?? meta.publishedDate ?? ""),
          language: String(item.language ?? meta.language ?? "en"),
          license: String(item.license ?? meta.license ?? ""),
          originUrl: String(item.originUrl ?? meta.originUrl ?? ""),
          tags: normalizeTags([...meta.tags ?? [], ...item.tags ?? []])
        },
        "json-pack"
      );
      if (res.ok) {
        sourceIds.push(String(res.sourceId));
        totalPassages += Number(res.passageCount ?? 0);
        if (res.deduplicated) deduplicatedBlobs += 1;
      }
    }
    return {
      ok: true,
      ingestedSources: sourceIds.length,
      totalPassages,
      deduplicatedBlobs,
      sourceIds
    };
  }
  ingestFile(filePath, meta = {}, cwd) {
    const abs = resolveUserPath(filePath, cwd);
    if (!existsSync3(abs)) {
      return { ok: false, code: "FILE_NOT_FOUND", message: `File not found: ${filePath}` };
    }
    const st = statSync(abs);
    if (st.isDirectory()) {
      return this.ingestDirectory(abs, meta);
    }
    const courseTag = detectCourseTag(dirname(abs));
    const baseTags = courseTag ? mergeTags(meta.tags ?? [], [courseTag]) : normalizeTags(meta.tags);
    const effectiveMeta = { ...meta, tags: baseTags };
    const ext = extOf(abs);
    const kind = kindFromExt(ext);
    if (!kind) {
      return {
        ok: false,
        code: "UNSUPPORTED_FILE",
        message: `Unsupported extension .${ext}`
      };
    }
    if (kind === "media-file") {
      return this.tagMedia({
        filePath: abs,
        title: effectiveMeta.title || basename(abs),
        caption: effectiveMeta.citation || effectiveMeta.title || basename(abs),
        tags: effectiveMeta.tags,
        license: effectiveMeta.license,
        originUrl: effectiveMeta.originUrl,
        language: effectiveMeta.language
      });
    }
    if (isOfficeOrPdfKind(kind)) {
      const bytes = readFileSync3(abs);
      if (!bytes.length) {
        return {
          ok: false,
          code: "EMPTY_CONTENT",
          message: `File is empty: ${basename(abs)}`
        };
      }
      return this.ingestOfficeOrPdf(bytes, kind, {
        ...effectiveMeta,
        title: effectiveMeta.title || basename(abs, extname(abs)),
        originPath: abs
      });
    }
    const raw = readFileSync3(abs, "utf8");
    if (!raw.trim()) {
      return {
        ok: false,
        code: "EMPTY_CONTENT",
        message: `File is empty: ${basename(abs)}`
      };
    }
    if (kind === "json-pack") {
      return this.ingestJsonPack(raw, { ...effectiveMeta, originPath: abs });
    }
    const fm = kind === "markdown" ? parseYamlFrontmatter(raw) : {};
    const textContent = ext === "wiki" ? preprocessWikiText(raw) : raw;
    const mergedTags = mergeTags(effectiveMeta.tags ?? [], fm.tags ?? []);
    return this.ingestText(
      textContent,
      {
        title: effectiveMeta.title || fm.title || basename(abs, extname(abs)),
        citation: effectiveMeta.citation || fm.citation,
        author: effectiveMeta.author || fm.author,
        publishedDate: effectiveMeta.publishedDate || fm.publishedDate,
        language: effectiveMeta.language || fm.language,
        license: effectiveMeta.license || fm.license,
        originUrl: effectiveMeta.originUrl || fm.originUrl,
        originPath: abs,
        tags: mergedTags
      },
      kind
    );
  }
  ingestBuffer(input) {
    if (!Buffer.isBuffer(input.bytes) || input.bytes.length === 0) {
      return { ok: false, code: "EMPTY_CONTENT", message: "Uploaded file is empty" };
    }
    const cleanName = basename(input.filename || "upload.txt");
    const ext = extOf(cleanName);
    const kind = kindFromExt(ext);
    const courseTag = input.cwd ? detectCourseTag(input.cwd) : null;
    const baseTags = courseTag ? mergeTags(input.meta?.tags ?? [], [courseTag]) : normalizeTags(input.meta?.tags);
    const effectiveMeta = { ...input.meta ?? {}, tags: baseTags };
    const mediaSniff = sniffMedia(input.bytes);
    if (kind === "media-file" || !kind && mediaSniff.ok) {
      if (!mediaSniff.ok) return mediaSniff;
      const blob = this.blobs.putBlob(input.bytes, mediaSniff.ext);
      const sourceId = sourceIdFor("media", blob.sha256);
      const title = effectiveMeta.title || basename(cleanName, extname(cleanName)) || cleanName;
      const caption = (input.caption ?? effectiveMeta.citation ?? title).trim();
      this.upsertSourcePassages({
        sourceId,
        kind: "media",
        title,
        meta: {
          ...effectiveMeta,
          originPath: cleanName
        },
        blob,
        tags: baseTags,
        passages: [],
        media: {
          mimeType: mediaSniff.mimeType,
          widthPx: mediaSniff.widthPx,
          heightPx: mediaSniff.heightPx,
          caption,
          attribution: input.attribution ?? ""
        }
      });
      return {
        ok: true,
        kind: "media",
        sourceId,
        sha256: blob.sha256,
        mimeType: mediaSniff.mimeType,
        widthPx: mediaSniff.widthPx,
        heightPx: mediaSniff.heightPx,
        deduplicated: blob.deduplicated
      };
    }
    if (!kind) {
      return {
        ok: false,
        code: "UNSUPPORTED_FILE",
        message: `Unsupported extension .${ext || "?"}`
      };
    }
    if (isOfficeOrPdfKind(kind)) {
      return this.ingestOfficeOrPdf(input.bytes, kind, {
        ...effectiveMeta,
        title: effectiveMeta.title || basename(cleanName, extname(cleanName)) || cleanName,
        originPath: cleanName
      });
    }
    const raw = input.bytes.toString("utf8");
    if (!raw.trim()) {
      return { ok: false, code: "EMPTY_CONTENT", message: `File is empty: ${cleanName}` };
    }
    if (kind === "json-pack") {
      return this.ingestJsonPack(raw, { ...effectiveMeta, originPath: cleanName });
    }
    const fm = kind === "markdown" ? parseYamlFrontmatter(raw) : {};
    const textContent = ext === "wiki" ? preprocessWikiText(raw) : raw;
    const mergedTags = mergeTags(baseTags, fm.tags ?? []);
    return this.ingestText(
      textContent,
      {
        title: effectiveMeta.title || fm.title || basename(cleanName, extname(cleanName)) || cleanName,
        citation: effectiveMeta.citation || fm.citation,
        author: effectiveMeta.author || fm.author,
        publishedDate: effectiveMeta.publishedDate || fm.publishedDate,
        language: effectiveMeta.language || fm.language,
        license: effectiveMeta.license || fm.license,
        originUrl: effectiveMeta.originUrl || fm.originUrl,
        originPath: cleanName,
        tags: mergedTags
      },
      kind
    );
  }
  /**
   * First-class chat attachment admission: read a host-side verbatim copy and
   * ingest with human-origin provenance (`dsh-attachment://…` + `chat-attachment` tag).
   * Never throws — office/PDF extract failures become `{ ok: false, code }`.
   */
  admitAttachment(input) {
    const attachmentId = typeof input?.attachmentId === "string" && input.attachmentId.trim() ? input.attachmentId.trim() : "";
    const filename = typeof input?.filename === "string" && input.filename.trim() ? input.filename.trim() : "attachment";
    if (!attachmentId) {
      return {
        ok: false,
        code: "INVALID_ATTACHMENT",
        message: "attachmentId is required",
        attachmentId: "",
        filename
      };
    }
    if (typeof input?.hostPath !== "string" || !input.hostPath.trim()) {
      return {
        ok: false,
        code: "INVALID_ATTACHMENT",
        message: "hostPath is required",
        attachmentId,
        filename
      };
    }
    try {
      const abs = resolveUserPath(input.hostPath, input.cwd);
      if (!existsSync3(abs)) {
        return {
          ok: false,
          code: "FILE_NOT_FOUND",
          message: `Attachment file not found: ${input.hostPath}`,
          attachmentId,
          filename
        };
      }
      let realPath = abs;
      try {
        const lst = lstatSync(abs);
        if (lst.isSymbolicLink()) {
          try {
            realPath = realpathSync2(abs);
          } catch {
            return {
              ok: false,
              code: "FUNDUS_ATTACHMENT_PATH_DENIED",
              message: `Attachment symlink could not be resolved: ${input.hostPath}`,
              attachmentId,
              filename
            };
          }
        } else {
          try {
            realPath = realpathSync2(abs);
          } catch {
            realPath = abs;
          }
        }
      } catch {
        return {
          ok: false,
          code: "FILE_NOT_FOUND",
          message: `Attachment file not found: ${input.hostPath}`,
          attachmentId,
          filename
        };
      }
      if (input.allowWorkspacePath !== true && !isAttachmentStorePath(realPath)) {
        return {
          ok: false,
          code: "FUNDUS_ATTACHMENT_PATH_DENIED",
          message: `Attachment path outside store: ${input.hostPath}`,
          attachmentId,
          filename
        };
      }
      const st = statSync(realPath);
      if (!st.isFile()) {
        return {
          ok: false,
          code: "NOT_A_FILE",
          message: `Attachment path is not a regular file: ${input.hostPath}`,
          attachmentId,
          filename
        };
      }
      if (st.size > MAX_ATTACHMENT_BYTES) {
        return {
          ok: false,
          code: "FUNDUS_ATTACHMENT_TOO_LARGE",
          message: `Attachment exceeds ${MAX_ATTACHMENT_BYTES} bytes: ${filename}`,
          attachmentId,
          filename
        };
      }
      const bytes = readFileSync3(realPath);
      if (!bytes.length) {
        return {
          ok: false,
          code: "EMPTY_CONTENT",
          message: `Attachment is empty: ${filename}`,
          attachmentId,
          filename
        };
      }
      const hashMatch = ATTACHMENT_HASH_ID_RE.exec(attachmentId);
      if (hashMatch) {
        const digest = sha256Hex(bytes);
        if (digest.toLowerCase() !== hashMatch[1].toLowerCase()) {
          return {
            ok: false,
            code: "FUNDUS_ATTACHMENT_HASH_MISMATCH",
            message: `Attachment sha256 does not match attachmentId`,
            attachmentId,
            filename
          };
        }
      }
      const kind = input.kind === "image" ? "image" : "file";
      const cleanFilename = kind === "image" ? ensureImageFilename(filename, input.mediaType, bytes) : basename(filename);
      const originUrl = `dsh-attachment://${attachmentId}/${encodeURIComponent(cleanFilename)}`;
      const res = this.ingestBuffer({
        bytes,
        filename: cleanFilename,
        cwd: input.cwd,
        meta: {
          title: basename(cleanFilename, extname(cleanFilename)) || cleanFilename,
          originUrl,
          originPath: realPath,
          tags: ["chat-attachment"]
        }
      });
      if (!res.ok) {
        return {
          ok: false,
          code: typeof res.code === "string" ? res.code : "INGEST_FAILED",
          message: typeof res.message === "string" ? res.message : "Fundus ingest failed",
          attachmentId,
          filename
        };
      }
      const sourceKind = typeof res.kind === "string" ? res.kind : void 0;
      return {
        ok: true,
        attachmentId,
        filename,
        sourceId: typeof res.sourceId === "string" ? res.sourceId : void 0,
        sourceKind,
        sha256: typeof res.sha256 === "string" ? res.sha256 : void 0,
        passageCount: typeof res.passageCount === "number" && Number.isFinite(res.passageCount) ? res.passageCount : sourceKind === "media" ? 0 : void 0,
        deduplicated: Boolean(res.deduplicated)
      };
    } catch (err) {
      if (err instanceof FundusPdfNoTextLayerError || err instanceof FundusZipGuardError) {
        return {
          ok: false,
          code: err.code,
          message: err.message,
          attachmentId,
          filename
        };
      }
      return {
        ok: false,
        code: "ADMIT_FAILED",
        message: err instanceof Error ? err.message : String(err),
        attachmentId,
        filename
      };
    }
  }
  ingestDirectory(dirPath, meta = {}) {
    const sourceIds = [];
    const byKind = { documents: 0, media: 0 };
    let totalPassages = 0;
    let deduplicatedBlobs = 0;
    let ingestedSources = 0;
    let skippedFiles = 0;
    const rootCourseTag = detectCourseTag(dirPath);
    const rootTags = rootCourseTag ? mergeTags(meta.tags ?? [], [rootCourseTag]) : normalizeTags(meta.tags);
    const walk = (dir, folderTags) => {
      for (const entry of readdirSync3(dir, { withFileTypes: true })) {
        const name2 = entry.name;
        const isDir = entry.isDirectory();
        if (shouldSkipEntryName(name2, isDir)) {
          if (!isDir) skippedFiles += 1;
          continue;
        }
        const p = join3(dir, name2);
        if (isDir) {
          walk(p, mergeTags(folderTags, deriveFolderTags(name2)));
          continue;
        }
        if (!entry.isFile()) continue;
        const kind = kindFromExt(extOf(p));
        if (!kind) {
          skippedFiles += 1;
          continue;
        }
        const res = this.ingestFile(p, {
          ...meta,
          // Never reuse a single-file title across every file in a directory walk
          title: void 0,
          tags: folderTags
        });
        if (res.ok) {
          if (Array.isArray(res.sourceIds)) {
            const count = Number(res.ingestedSources ?? res.sourceIds.length);
            sourceIds.push(...res.sourceIds);
            ingestedSources += count;
            byKind.documents += count;
            totalPassages += Number(res.totalPassages ?? 0);
            deduplicatedBlobs += Number(res.deduplicatedBlobs ?? 0);
          } else if (res.sourceId) {
            sourceIds.push(String(res.sourceId));
            ingestedSources += 1;
            if (kind === "media-file") byKind.media += 1;
            else byKind.documents += 1;
            totalPassages += Number(res.passageCount ?? 0);
            if (res.deduplicated) deduplicatedBlobs += 1;
          }
        } else {
          skippedFiles += 1;
        }
      }
    };
    walk(dirPath, rootTags);
    return {
      ok: true,
      ingestedSources,
      byKind,
      totalPassages,
      deduplicatedBlobs,
      skippedFiles,
      sourceIds,
      vaultStats: this.getStats()
    };
  }
  importMission(args) {
    const root = resolveMissionsRoot(args.cwd, args.missionsDir);
    const ids = listMissionIds(root, args.missionId, args.importAll ?? !args.missionId);
    const sourceIds = [];
    const importedMap = [];
    let importedSources = 0;
    let importedPassages = 0;
    let skippedNonFull = 0;
    const importedMissions = /* @__PURE__ */ new Set();
    for (const mid of ids) {
      const pages = loadMissionPages(root, mid);
      for (const art of pages) {
        const gate = shouldIngestPage(art.page, Boolean(args.includeThin));
        if (!gate.ingest) {
          skippedNonFull += 1;
          continue;
        }
        const content = art.page.content;
        const bytes = Buffer.from(content, "utf8");
        const blob = this.blobs.putBlob(bytes, "md");
        const normalizedUrl = art.page.normalized_url || art.page.finalUrl || art.page.url;
        const sourceId = sourceIdFor("web-mission", blob.sha256, normalizedUrl);
        const chunks = chunkTextIntoPassages(content, {
          maxPassageChars: this.maxPassageChars,
          locatorPrefix: art.page.artifact_id
        });
        const result = this.upsertSourcePassages({
          sourceId,
          kind: "web-mission",
          title: art.page.title || art.page.artifact_id,
          meta: {
            originUrl: art.page.finalUrl || art.page.url,
            missionId: art.missionId,
            artifactId: art.page.artifact_id,
            license: args.license,
            tags: args.tags,
            publishedDate: art.page.fetchedAt?.slice(0, 10),
            citation: art.page.finalUrl || art.page.url
          },
          blob,
          tags: normalizeTags(args.tags),
          passages: chunks.map((c) => ({
            sectionHeading: c.sectionHeading,
            locator: c.locator,
            body: c.body
          }))
        });
        sourceIds.push(sourceId);
        importedMap.push({
          artifactId: art.page.artifact_id,
          missionId: art.missionId,
          sourceId,
          title: art.page.title || art.page.artifact_id,
          passageIds: result.passageIds
        });
        importedSources += 1;
        importedPassages += result.passageCount;
        importedMissions.add(art.missionId);
      }
    }
    return {
      ok: true,
      importedMissions: importedMissions.size,
      importedSources,
      importedPassages,
      skippedNonFull,
      sourceIds,
      importedMap
    };
  }
  resolvePassageForGalley(passageId) {
    const cleanId = passageId.trim();
    if (!cleanId.startsWith("pas-")) return null;
    const row = this.db.prepare(
      `SELECT p.passage_id, p.source_id, p.body, p.quote_sha256, p.locator,
                s.citation, s.title
         FROM passages p
         JOIN sources s ON s.source_id = p.source_id
         WHERE p.passage_id = ?`
    ).get(cleanId);
    if (!row || !row.body) return null;
    const citation = (row.citation || row.title || "").trim() || void 0;
    const locator = (row.locator || "").trim() || void 0;
    const title = (row.title || "").trim() || void 0;
    return {
      passageId: row.passage_id,
      sourceId: row.source_id,
      body: row.body,
      quoteSha256: row.quote_sha256,
      ...citation ? { citation } : {},
      ...locator ? { locator } : {},
      ...title ? { title } : {}
    };
  }
  tagMedia(args) {
    if (args.sourceId) {
      const existing = this.db.prepare("SELECT * FROM sources WHERE source_id = ?").get(args.sourceId);
      if (!existing) {
        return { ok: false, code: "NOT_FOUND", message: `Unknown source ${args.sourceId}` };
      }
      const media = this.db.prepare("SELECT * FROM media_meta WHERE source_id = ?").get(args.sourceId);
      if (!media) {
        return { ok: false, code: "NOT_MEDIA", message: `Source ${args.sourceId} is not media` };
      }
      const blobRel = String(existing.blob_rel_path);
      const bytes2 = this.blobs.readBlob(blobRel);
      if (!bytes2) {
        return { ok: false, code: "BLOB_MISSING", message: "Blob missing on disk" };
      }
      const sniff2 = sniffMedia(bytes2);
      if (!sniff2.ok) return sniff2;
      const result = this.upsertSourcePassages({
        sourceId: args.sourceId,
        kind: "media",
        title: args.title,
        meta: {
          license: args.license,
          originUrl: args.originUrl,
          language: args.language,
          tags: args.tags
        },
        blob: {
          sha256: String(existing.blob_sha256),
          relPath: blobRel,
          sizeBytes: Number(existing.byte_length)
        },
        tags: normalizeTags(args.tags),
        passages: [],
        media: {
          mimeType: sniff2.mimeType,
          widthPx: sniff2.widthPx,
          heightPx: sniff2.heightPx,
          caption: args.caption,
          attribution: args.attribution ?? ""
        }
      });
      return {
        ok: true,
        sourceId: args.sourceId,
        sha256: String(existing.blob_sha256),
        mimeType: sniff2.mimeType,
        widthPx: sniff2.widthPx,
        heightPx: sniff2.heightPx,
        deduplicated: true,
        updated: true,
        passageCount: result.passageCount
      };
    }
    if (!args.filePath) {
      return {
        ok: false,
        code: "MISSING_FILE",
        message: "filePath is required unless updating sourceId"
      };
    }
    const abs = resolveUserPath(args.filePath, args.cwd);
    if (!existsSync3(abs)) {
      return { ok: false, code: "FILE_NOT_FOUND", message: `File not found: ${args.filePath}` };
    }
    const bytes = readFileSync3(abs);
    const sniff = sniffMedia(bytes);
    if (!sniff.ok) return sniff;
    const blob = this.blobs.putBlob(bytes, sniff.ext);
    const sourceId = sourceIdFor("media", blob.sha256);
    this.upsertSourcePassages({
      sourceId,
      kind: "media",
      title: args.title,
      meta: {
        license: args.license,
        originUrl: args.originUrl,
        originPath: abs,
        language: args.language,
        tags: args.tags
      },
      blob,
      tags: normalizeTags(args.tags),
      passages: [],
      media: {
        mimeType: sniff.mimeType,
        widthPx: sniff.widthPx,
        heightPx: sniff.heightPx,
        caption: args.caption,
        attribution: args.attribution ?? ""
      }
    });
    return {
      ok: true,
      sourceId,
      sha256: blob.sha256,
      mimeType: sniff.mimeType,
      widthPx: sniff.widthPx,
      heightPx: sniff.heightPx,
      deduplicated: blob.deduplicated
    };
  }
  deleteSource(sourceId) {
    const row = this.db.prepare("SELECT blob_sha256, blob_rel_path FROM sources WHERE source_id = ?").get(sourceId);
    if (!row) {
      return { ok: false, code: "NOT_FOUND", message: `Unknown source ${sourceId}` };
    }
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.prepare("DELETE FROM fundus_fts WHERE source_id = ?").run(sourceId);
      this.db.prepare("DELETE FROM sources WHERE source_id = ?").run(sourceId);
      const remaining = this.db.prepare("SELECT COUNT(*) AS c FROM sources WHERE blob_sha256 = ?").get(row.blob_sha256).c;
      this.db.exec("COMMIT");
      if (remaining === 0) {
        this.blobs.deleteBlob(row.blob_rel_path);
      }
      return { ok: true, sourceId, blobDeleted: remaining === 0 };
    } catch (err) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
      }
      throw err;
    }
  }
  search(input) {
    const limit = Math.min(25, Math.max(1, Number(input.limit ?? 8) || 8));
    const kind = input.kind ?? "all";
    const tag = input.tag?.trim().toLowerCase();
    const language = input.language?.trim();
    const filters = [];
    const params = [];
    if (kind === "passage") {
      filters.push(`f.entry_kind = 'passage'`);
    } else if (kind === "source") {
      filters.push(`s.source_kind != 'media'`);
    } else if (kind === "media") {
      filters.push(`f.entry_kind = 'media'`);
    }
    if (tag) {
      filters.push(`EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`);
      params.push(tag);
    }
    if (language) {
      filters.push(`s.language = ?`);
      params.push(language);
    }
    const filterSql = filters.length ? `AND ${filters.join(" AND ")}` : "";
    const mapHits = (rows2) => {
      const hits = [];
      for (const r of rows2) {
        const tags = normalizeTags(JSON.parse(r.tags_json || "[]"));
        if (r.entry_kind === "media") {
          hits.push({
            kind: "media",
            id: r.source_id,
            sourceId: r.source_id,
            title: r.title,
            mimeType: r.mime_type ?? "application/octet-stream",
            widthPx: r.width_px ?? null,
            heightPx: r.height_px ?? null,
            caption: r.caption ?? "",
            license: r.license,
            tags,
            ...r.updated_at ? { updatedAt: r.updated_at } : {}
          });
        } else if (r.entry_kind === "source") {
          hits.push({
            kind: "source",
            id: r.source_id,
            sourceId: r.source_id,
            title: r.title,
            citation: r.citation,
            passageCount: r.passage_count ?? 0,
            license: r.license,
            tags,
            snippet: (r.snippet ?? "").slice(0, 240),
            ...r.updated_at ? { updatedAt: r.updated_at } : {}
          });
        } else {
          hits.push({
            kind: "passage",
            id: r.entry_id,
            sourceId: r.source_id,
            title: r.title,
            citation: r.citation,
            locator: r.locator ?? "",
            quoteSha256: r.quote_sha256 ?? "",
            license: r.license,
            tags,
            snippet: (r.snippet ?? "").slice(0, 240),
            ...r.updated_at ? { updatedAt: r.updated_at } : {}
          });
        }
      }
      return hits;
    };
    const vaultStats = this.getStats();
    const buildSearchReceipt = (rawRows, exactTotal) => {
      const hasMore = rawRows.length > limit;
      const pageRows = rawRows.slice(0, limit);
      const returnedCount = pageRows.length;
      const totalMatches = exactTotal !== void 0 ? Math.max(exactTotal, returnedCount) : hasMore ? returnedCount + 1 : returnedCount;
      return {
        ok: true,
        query: input.query,
        totalMatches,
        returnedCount,
        hasMore,
        vaultStats,
        hits: mapHits(pageRows)
      };
    };
    if (kind === "source") {
      if (isBrowseQuery(input.query)) {
        const totalSql = `SELECT COUNT(*) AS c FROM sources s WHERE 1=1 ${filterSql}`;
        const exactTotal = this.db.prepare(totalSql).get(...params).c;
        const sql = `
          SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                 s.license, s.tags_json, s.passage_count, s.updated_at,
                 (SELECT substr(p.body, 1, 240) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS snippet
          FROM sources s
          WHERE 1=1 ${filterSql}
          ORDER BY s.updated_at DESC, s.source_id ASC
          LIMIT ?
        `;
        const rows3 = this.db.prepare(sql).all(...params, limit + 1);
        return buildSearchReceipt(rows3, exactTotal);
      }
      const { andExpr: andExpr2, orExpr: orExpr2, tokens: tokens2 } = sanitizeFts5Query(input.query);
      if (!tokens2.length) {
        return buildSearchReceipt([], 0);
      }
      const queryCap2 = limit + 1;
      const countSourceMatch = (expr) => {
        const cSql = `
          SELECT COUNT(DISTINCT s.source_id) AS c
          FROM fundus_fts f
          JOIN sources s ON s.source_id = f.source_id
          WHERE fundus_fts MATCH ? ${filterSql}
        `;
        return this.db.prepare(cSql).get(expr, ...params).c;
      };
      const runSourceMatch = (expr) => {
        const sql = `
          SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                 s.license, s.tags_json, s.passage_count,
                 substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
                 bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
          FROM fundus_fts f
          JOIN sources s ON s.source_id = f.source_id
          LEFT JOIN passages p ON p.passage_id = f.entry_id
          WHERE fundus_fts MATCH ? ${filterSql}
          ORDER BY rank ASC, s.source_id ASC
          LIMIT ?
        `;
        const rawRows = this.db.prepare(sql).all(expr, ...params, queryCap2 * 8);
        const seen = /* @__PURE__ */ new Set();
        const deduped = [];
        for (const r of rawRows) {
          if (seen.has(r.source_id)) continue;
          seen.add(r.source_id);
          deduped.push(r);
          if (deduped.length >= queryCap2) break;
        }
        return deduped;
      };
      let activeExpr2 = andExpr2;
      let rows2 = runSourceMatch(andExpr2);
      if (rows2.length === 0 && tokens2.length > 1) {
        activeExpr2 = orExpr2;
        rows2 = runSourceMatch(orExpr2);
      }
      const ftsTotal2 = rows2.length > 0 ? countSourceMatch(activeExpr2) : 0;
      if (rows2.length < queryCap2) {
        const subToks = substringFallbackTokens(tokens2);
        if (subToks.length) {
          const seen = new Set(rows2.map((r) => r.source_id));
          const likePatterns = subToks.map(likeContainsPattern);
          const likeClauses = likePatterns.map(
            () => `(lower(s.title) LIKE ? ESCAPE '\\' OR EXISTS (SELECT 1 FROM passages p2 WHERE p2.source_id = s.source_id AND lower(p2.body) LIKE ? ESCAPE '\\'))`
          ).join(" OR ");
          const likeParams = [];
          for (const pat of likePatterns) {
            likeParams.push(pat, pat);
          }
          const sql = `
            SELECT s.source_id AS entry_id, 'source' AS entry_kind, s.source_id, s.title, s.citation,
                   s.license, s.tags_json, s.passage_count,
                   (SELECT substr(p.body, 1, 240) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS snippet
            FROM sources s
            WHERE 1=1 ${filterSql}
              AND (${likeClauses})
            ORDER BY s.source_id ASC
            LIMIT ?
          `;
          const extra = this.db.prepare(sql).all(...params, ...likeParams, queryCap2 * 4);
          for (const r of extra) {
            if (seen.has(r.source_id)) continue;
            seen.add(r.source_id);
            rows2.push(r);
            if (rows2.length >= queryCap2) break;
          }
        }
      }
      return buildSearchReceipt(rows2, Math.max(ftsTotal2, rows2.length));
    }
    if (isBrowseQuery(input.query)) {
      const totalSql = `
        SELECT COUNT(*) AS c
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        WHERE 1=1 ${filterSql}
      `;
      const exactTotal = this.db.prepare(totalSql).get(...params).c;
      const sql = `
        SELECT f.entry_id, f.entry_kind, f.source_id, s.title, s.citation, s.license, s.tags_json,
               p.locator, p.quote_sha256, substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
               m.mime_type, m.width_px, m.height_px, m.caption, s.updated_at
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        LEFT JOIN passages p ON p.passage_id = f.entry_id
        LEFT JOIN media_meta m ON m.source_id = f.source_id
        WHERE 1=1 ${filterSql}
        ORDER BY s.updated_at DESC, f.entry_id ASC
        LIMIT ?
      `;
      const rows2 = this.db.prepare(sql).all(...params, limit + 1);
      return buildSearchReceipt(rows2, exactTotal);
    }
    const { andExpr, orExpr, tokens } = sanitizeFts5Query(input.query);
    if (!tokens.length) {
      return buildSearchReceipt([], 0);
    }
    const queryCap = limit + 1;
    const countMatch = (expr) => {
      const cSql = `
        SELECT COUNT(*) AS c
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        WHERE fundus_fts MATCH ? ${filterSql}
      `;
      return this.db.prepare(cSql).get(expr, ...params).c;
    };
    const runMatch = (expr) => {
      const sql = `
        SELECT f.entry_id, f.entry_kind, f.source_id, s.title, s.citation, s.license, s.tags_json,
               p.locator, p.quote_sha256, substr(COALESCE(p.body, f.body), 1, 240) AS snippet,
               m.mime_type, m.width_px, m.height_px, m.caption,
               bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
        FROM fundus_fts f
        JOIN sources s ON s.source_id = f.source_id
        LEFT JOIN passages p ON p.passage_id = f.entry_id
        LEFT JOIN media_meta m ON m.source_id = f.source_id
        WHERE fundus_fts MATCH ? ${filterSql}
        ORDER BY rank ASC, f.entry_id ASC
        LIMIT ?
      `;
      return this.db.prepare(sql).all(expr, ...params, queryCap);
    };
    let activeExpr = andExpr;
    let rows = runMatch(andExpr);
    if (rows.length === 0 && tokens.length > 1) {
      activeExpr = orExpr;
      rows = runMatch(orExpr);
    }
    const ftsTotal = rows.length > 0 ? countMatch(activeExpr) : 0;
    if (rows.length < queryCap) {
      const subToks = substringFallbackTokens(tokens);
      if (subToks.length) {
        const seen = new Set(rows.map((r) => r.entry_id));
        const likePatterns = subToks.map(likeContainsPattern);
        const need = queryCap - rows.length;
        const tagLangFilters = [];
        const tagLangParams = [];
        if (tag) {
          tagLangFilters.push(
            `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`
          );
          tagLangParams.push(tag);
        }
        if (language) {
          tagLangFilters.push(`s.language = ?`);
          tagLangParams.push(language);
        }
        const tagLangSql = tagLangFilters.length ? `AND ${tagLangFilters.join(" AND ")}` : "";
        const appendExtra = (extra) => {
          for (const r of extra) {
            if (seen.has(r.entry_id)) continue;
            seen.add(r.entry_id);
            rows.push(r);
            if (rows.length >= queryCap) return true;
          }
          return false;
        };
        if (kind === "all" || kind === "passage") {
          const bodyClauses = likePatterns.map(() => `(lower(p.body) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`).join(" OR ");
          const bodyParams = [];
          for (const pat of likePatterns) bodyParams.push(pat, pat);
          const sql = `
            SELECT p.passage_id AS entry_id, 'passage' AS entry_kind, p.source_id, s.title, s.citation,
                   s.license, s.tags_json, p.locator, p.quote_sha256, substr(p.body, 1, 240) AS snippet
            FROM passages p
            JOIN sources s ON s.source_id = p.source_id
            WHERE (${bodyClauses}) ${tagLangSql}
            ORDER BY p.passage_id ASC
            LIMIT ?
          `;
          const extra = this.db.prepare(sql).all(...bodyParams, ...tagLangParams, need * 4);
          if (appendExtra(extra)) {
            return buildSearchReceipt(rows, Math.max(ftsTotal, rows.length));
          }
        }
        if (kind === "all" || kind === "media") {
          const mediaClauses = likePatterns.map(
            () => `(lower(COALESCE(m.caption, '')) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`
          ).join(" OR ");
          const mediaParams = [];
          for (const pat of likePatterns) mediaParams.push(pat, pat);
          const sql = `
            SELECT s.source_id AS entry_id, 'media' AS entry_kind, s.source_id, s.title, s.citation,
                   s.license, s.tags_json, m.mime_type, m.width_px, m.height_px, m.caption,
                   substr(COALESCE(m.caption, s.title), 1, 240) AS snippet
            FROM media_meta m
            JOIN sources s ON s.source_id = m.source_id
            WHERE (${mediaClauses}) ${tagLangSql}
            ORDER BY s.source_id ASC
            LIMIT ?
          `;
          const extra = this.db.prepare(sql).all(...mediaParams, ...tagLangParams, need * 4);
          appendExtra(extra);
        }
      }
    }
    return buildSearchReceipt(rows, Math.max(ftsTotal, rows.length));
  }
  listTagFacets(limit = 60) {
    const cap = Math.min(200, Math.max(1, Number(limit) || 60));
    const rows = this.db.prepare(
      `SELECT lower(trim(je.value)) AS tag, COUNT(DISTINCT s.source_id) AS c
         FROM sources s, json_each(s.tags_json) AS je
         WHERE trim(je.value) != ''
         GROUP BY lower(trim(je.value))
         ORDER BY c DESC, tag ASC
         LIMIT ?`
    ).all(cap);
    return rows.map((r) => ({ tag: r.tag, count: Number(r.c) || 0 }));
  }
  /**
   * Human Library browse & grouped search endpoint.
   * Zero SQLite schema changes; never alters agent fundus_search semantics.
   */
  browseLibrary(input) {
    const rawQuery = String(input.query ?? "").trim();
    const isSearch = !isBrowseQuery(rawQuery);
    const type = input.type === "documents" || input.type === "web" || input.type === "images" ? input.type : "all";
    const tagMode = input.tagMode === "or" ? "or" : "and";
    const cleanTags = normalizeTags(input.tags ?? []).slice(0, 32);
    const limit = Math.min(200, Math.max(1, Number(input.limit ?? 50) || 50));
    const offset = Math.max(0, Number(input.offset ?? 0) || 0);
    const requestedSort = input.sort;
    const effectiveSort = requestedSort === "newest" || requestedSort === "relevance" || requestedSort === "title" || requestedSort === "type" || requestedSort === "length" ? requestedSort === "relevance" && !isSearch ? "newest" : requestedSort : isSearch ? "relevance" : "newest";
    const filters = [];
    const params = [];
    if (type === "images") {
      filters.push(`s.source_kind = 'media'`);
    } else if (type === "web") {
      filters.push(`s.source_kind = 'web-mission'`);
    } else if (type === "documents") {
      filters.push(`s.source_kind NOT IN ('media', 'web-mission')`);
    }
    if (cleanTags.length > 0) {
      if (tagMode === "or") {
        const placeholders = cleanTags.map(() => "?").join(", ");
        filters.push(
          `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) IN (${placeholders}))`
        );
        params.push(...cleanTags);
      } else {
        for (const tg of cleanTags) {
          filters.push(
            `EXISTS (SELECT 1 FROM json_each(s.tags_json) WHERE lower(json_each.value) = ?)`
          );
          params.push(tg);
        }
      }
    }
    const filterSql = filters.length ? `AND ${filters.join(" AND ")}` : "";
    const stats = this.getStats();
    const tagFacets = this.listTagFacets(60);
    const toLibraryItem = (r, matchInfo) => {
      const isMedia = r.source_kind === "media" || Boolean(r.mime_type);
      const tags = normalizeTags(JSON.parse(r.tags_json || "[]"));
      const fallbackSnippet = isMedia ? cleanDisplaySnippet(r.caption ?? "", 200) : cleanDisplaySnippet(r.first_snippet ?? "", 200);
      return {
        kind: isMedia ? "media" : "source",
        id: r.source_id,
        sourceId: r.source_id,
        sourceKind: r.source_kind || "text",
        title: r.title,
        citation: r.citation ?? "",
        author: r.author ?? "",
        publishedDate: r.published_date ?? "",
        license: r.license ?? "",
        originUrl: r.origin_url ?? "",
        tags,
        passageCount: Number(r.passage_count ?? 0),
        byteLength: Number(r.byte_length ?? 0),
        updatedAt: r.updated_at ?? "",
        snippet: matchInfo?.topSnippet || fallbackSnippet,
        ...matchInfo && matchInfo.matchCount > 0 ? {
          matchCount: matchInfo.matchCount,
          matchedPassages: matchInfo.matchedPassages
        } : {},
        ...isMedia ? {
          mimeType: r.mime_type ?? "application/octet-stream",
          widthPx: r.width_px ?? null,
          heightPx: r.height_px ?? null,
          caption: r.caption ?? "",
          attribution: r.attribution ?? ""
        } : {}
      };
    };
    if (!isSearch) {
      const exactTotal = this.db.prepare(`SELECT COUNT(*) AS c FROM sources s WHERE 1=1 ${filterSql}`).get(...params).c;
      const orderSql = effectiveSort === "title" ? `lower(s.title) ASC, s.source_id ASC` : effectiveSort === "type" ? `s.source_kind ASC, lower(s.title) ASC, s.source_id ASC` : effectiveSort === "length" ? `s.passage_count DESC, s.byte_length DESC, s.source_id ASC` : `s.updated_at DESC, s.source_id ASC`;
      const rows = this.db.prepare(
        `SELECT s.source_id, s.source_kind, s.title, s.citation, s.author, s.published_date,
                  s.license, s.origin_url, s.tags_json, s.byte_length, s.passage_count, s.updated_at,
                  (SELECT substr(p.body, 1, 320) FROM passages p WHERE p.source_id = s.source_id ORDER BY p.ordinal ASC LIMIT 1) AS first_snippet,
                  m.mime_type, m.width_px, m.height_px, m.caption, m.attribution
           FROM sources s
           LEFT JOIN media_meta m ON m.source_id = s.source_id
           WHERE 1=1 ${filterSql}
           ORDER BY ${orderSql}
           LIMIT ? OFFSET ?`
      ).all(...params, limit + 1, offset);
      const hasMore2 = rows.length > limit;
      const pageRows = rows.slice(0, limit);
      const items = pageRows.map((r) => toLibraryItem(r));
      return {
        ok: true,
        query: rawQuery,
        isSearch: false,
        sort: effectiveSort,
        totalMatches: exactTotal,
        returnedCount: items.length,
        hasMore: hasMore2,
        items,
        tagFacets,
        stats
      };
    }
    const { andExpr, orExpr, tokens } = sanitizeFts5Query(rawQuery);
    if (!tokens.length) {
      return {
        ok: true,
        query: rawQuery,
        isSearch: true,
        sort: effectiveSort,
        totalMatches: 0,
        returnedCount: 0,
        hasMore: false,
        items: [],
        tagFacets,
        stats
      };
    }
    const runFts = (expr) => this.db.prepare(
      `SELECT f.entry_id, f.entry_kind, f.source_id,
                  p.locator, p.section_heading, p.quote_sha256,
                  substr(COALESCE(p.body, m.caption, f.body, s.title), 1, 360) AS body_text,
                  bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank
           FROM fundus_fts f
           JOIN sources s ON s.source_id = f.source_id
           LEFT JOIN passages p ON p.passage_id = f.entry_id
           LEFT JOIN media_meta m ON m.source_id = f.source_id
           WHERE fundus_fts MATCH ? ${filterSql}
           ORDER BY rank ASC, f.entry_id ASC
           LIMIT 400`
    ).all(expr, ...params);
    let ftsRows = runFts(andExpr);
    if (ftsRows.length === 0 && tokens.length > 1) {
      ftsRows = runFts(orExpr);
    }
    const rawForGrouping = ftsRows.map((r) => ({
      entryId: r.entry_id,
      entryKind: r.entry_kind,
      sourceId: r.source_id,
      locator: r.locator ?? "",
      sectionHeading: r.section_heading ?? "",
      quoteSha256: r.quote_sha256 ?? "",
      bodyOrSnippet: r.body_text ?? "",
      rank: r.rank
    }));
    const subToks = substringFallbackTokens(tokens);
    if (subToks.length > 0 && rawForGrouping.length < 200) {
      const seenEntries = new Set(rawForGrouping.map((r) => r.entryId));
      const likePatterns = subToks.map(likeContainsPattern);
      if (type !== "images") {
        const bodyClauses = likePatterns.map(() => `(lower(p.body) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`).join(" OR ");
        const bodyParams = [];
        for (const pat of likePatterns) bodyParams.push(pat, pat);
        const extraPassages = this.db.prepare(
          `SELECT p.passage_id AS entry_id, 'passage' AS entry_kind, p.source_id,
                    p.locator, p.section_heading, p.quote_sha256,
                    substr(p.body, 1, 360) AS body_text
             FROM passages p
             JOIN sources s ON s.source_id = p.source_id
             WHERE (${bodyClauses}) ${filterSql}
             ORDER BY p.source_id ASC, p.ordinal ASC
             LIMIT 160`
        ).all(...bodyParams, ...params);
        for (const r of extraPassages) {
          if (seenEntries.has(r.entry_id)) continue;
          seenEntries.add(r.entry_id);
          rawForGrouping.push({
            entryId: r.entry_id,
            entryKind: "passage",
            sourceId: r.source_id,
            locator: r.locator ?? "",
            sectionHeading: r.section_heading ?? "",
            quoteSha256: r.quote_sha256 ?? "",
            bodyOrSnippet: r.body_text ?? "",
            rank: 1e3
          });
        }
      }
      if (type === "all" || type === "images") {
        const mediaClauses = likePatterns.map(
          () => `(lower(COALESCE(m.caption, '')) LIKE ? ESCAPE '\\' OR lower(s.title) LIKE ? ESCAPE '\\')`
        ).join(" OR ");
        const mediaParams = [];
        for (const pat of likePatterns) mediaParams.push(pat, pat);
        const extraMedia = this.db.prepare(
          `SELECT s.source_id AS entry_id, 'media' AS entry_kind, s.source_id,
                    '' AS locator, '' AS section_heading, '' AS quote_sha256,
                    substr(COALESCE(m.caption, s.title), 1, 360) AS body_text
             FROM media_meta m
             JOIN sources s ON s.source_id = m.source_id
             WHERE (${mediaClauses}) ${filterSql}
             ORDER BY s.source_id ASC
             LIMIT 80`
        ).all(...mediaParams, ...params);
        for (const r of extraMedia) {
          if (seenEntries.has(r.entry_id)) continue;
          seenEntries.add(r.entry_id);
          rawForGrouping.push({
            entryId: r.entry_id,
            entryKind: "media",
            sourceId: r.source_id,
            bodyOrSnippet: r.body_text ?? "",
            rank: 1e3
          });
        }
      }
    }
    const grouped = groupSearchRowsBySource(rawForGrouping, 5);
    if (grouped.size === 0) {
      return {
        ok: true,
        query: rawQuery,
        isSearch: true,
        sort: effectiveSort,
        totalMatches: 0,
        returnedCount: 0,
        hasMore: false,
        items: [],
        tagFacets,
        stats
      };
    }
    const orderedSourceIds = [...grouped.values()].sort((a, b) => a.bestRank - b.bestRank || a.sourceId.localeCompare(b.sourceId)).map((g) => g.sourceId);
    const idPlaceholders = orderedSourceIds.map(() => "?").join(", ");
    const sourceRows = this.db.prepare(
      `SELECT s.source_id, s.source_kind, s.title, s.citation, s.author, s.published_date,
                s.license, s.origin_url, s.tags_json, s.byte_length, s.passage_count, s.updated_at,
                NULL AS first_snippet,
                m.mime_type, m.width_px, m.height_px, m.caption, m.attribution
         FROM sources s
         LEFT JOIN media_meta m ON m.source_id = s.source_id
         WHERE s.source_id IN (${idPlaceholders})`
    ).all(...orderedSourceIds);
    const rowById = new Map(sourceRows.map((r) => [r.source_id, r]));
    const relevanceOrdered = [];
    for (const sid of orderedSourceIds) {
      const row = rowById.get(sid);
      const g = grouped.get(sid);
      if (!row || !g) continue;
      relevanceOrdered.push(
        toLibraryItem(row, {
          matchCount: g.matchCount,
          topSnippet: g.topSnippet,
          matchedPassages: g.matchedPassages
        })
      );
    }
    const sortedAll = sortLibraryItems(relevanceOrdered, effectiveSort);
    const totalMatches = sortedAll.length;
    const pageItems = sortedAll.slice(offset, offset + limit);
    const hasMore = offset + limit < totalMatches;
    return {
      ok: true,
      query: rawQuery,
      isSearch: true,
      sort: effectiveSort,
      totalMatches,
      returnedCount: pageItems.length,
      hasMore,
      items: pageItems,
      tagFacets,
      stats
    };
  }
  read(input) {
    const id = String(input.id ?? "").trim();
    if (!ID_RE.test(id)) {
      return { ok: false, code: "INVALID_ID", message: `Invalid id ${id}` };
    }
    if (id.startsWith("pas-")) {
      const row = this.db.prepare(
        `SELECT p.*, s.title, s.author, s.published_date, s.language, s.license, s.origin_url, s.citation
           FROM passages p JOIN sources s ON s.source_id = p.source_id
           WHERE p.passage_id = ?`
      ).get(id);
      if (!row) return { ok: false, code: "NOT_FOUND", message: `Passage ${id} not found` };
      return {
        ok: true,
        kind: "passage",
        id,
        sourceId: row.source_id,
        title: row.title,
        author: row.author,
        publishedDate: row.published_date,
        language: row.language,
        license: row.license,
        originUrl: row.origin_url,
        locator: row.locator,
        text: row.body,
        quoteSha256: row.quote_sha256,
        provenance: {
          sourceId: id,
          quoteSha256: row.quote_sha256,
          citation: row.citation,
          locator: row.locator
        }
      };
    }
    const src = this.db.prepare("SELECT * FROM sources WHERE source_id = ?").get(id);
    if (!src) return { ok: false, code: "NOT_FOUND", message: `Source ${id} not found` };
    const media = this.db.prepare("SELECT * FROM media_meta WHERE source_id = ?").get(id);
    const blobPath = this.blobs.absolutePath(String(src.blob_rel_path));
    const base = {
      ok: true,
      kind: media ? "media" : "source",
      id,
      sourceId: id,
      sourceKind: src.source_kind,
      title: src.title,
      author: src.author,
      publishedDate: src.published_date,
      language: src.language,
      license: src.license,
      originUrl: src.origin_url,
      citation: src.citation,
      tags: normalizeTags(JSON.parse(String(src.tags_json || "[]"))),
      blobPath,
      passageCount: src.passage_count,
      sha256: src.blob_sha256,
      blobSha256: src.blob_sha256
    };
    if (media) {
      Object.assign(base, {
        mimeType: media.mime_type,
        widthPx: media.width_px,
        heightPx: media.height_px,
        caption: media.caption,
        attribution: media.attribution,
        visionStatus: media.vision_status,
        visionDescription: media.vision_description,
        ocrText: media.ocr_text
      });
    }
    if (input.includePassages) {
      const passages = this.db.prepare(
        `SELECT passage_id, ordinal, section_heading, locator, body, quote_sha256
           FROM passages WHERE source_id = ? ORDER BY ordinal ASC LIMIT 50`
      ).all(id);
      base.passages = passages.map((p) => ({
        id: p.passage_id,
        ordinal: p.ordinal,
        sectionHeading: p.section_heading,
        locator: p.locator,
        text: p.body,
        quoteSha256: p.quote_sha256
      }));
    }
    return base;
  }
  async insertPassageToGalley(args, exec) {
    const passageId = String(args.passageId ?? "").trim();
    if (!/^pas-[0-9a-f]{12}$/.test(passageId)) {
      return {
        ok: false,
        code: "INVALID_ID",
        message: "passageId (pas-<12hex>) is required"
      };
    }
    const resolved = this.resolvePassageForGalley(passageId);
    if (!resolved) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message: `Unknown Fundus passage ${passageId}`
      };
    }
    if (!this.galleyAdapter || typeof this.galleyAdapter.insertBlock !== "function") {
      return {
        ok: false,
        code: "GALLEY_UNAVAILABLE",
        message: "Galley service is not mounted in this profile"
      };
    }
    const sourceTitle = resolved.title || resolved.citation || void 0;
    const provenance = {
      sourceId: resolved.passageId,
      quoteSha256: resolved.quoteSha256,
      ...resolved.citation ? { citation: resolved.citation } : {},
      ...resolved.locator ? { locator: resolved.locator } : {}
    };
    const block = {
      type: "source_text",
      ...sourceTitle ? { title: sourceTitle } : {},
      body: textToLiteralGalleyInlines(resolved.body),
      provenance
    };
    const explicitPacketId = typeof args.packetId === "string" && args.packetId.trim() ? args.packetId.trim() : void 0;
    const sheetId = typeof args.sheetId === "string" && args.sheetId.trim() ? args.sheetId.trim() : void 0;
    const beforeId = typeof args.beforeId === "string" && args.beforeId.trim() ? args.beforeId.trim() : void 0;
    const afterId = typeof args.afterId === "string" && args.afterId.trim() ? args.afterId.trim() : void 0;
    try {
      const receipt = await this.galleyAdapter.insertBlock({
        cwd: exec?.cwd,
        sessionId: exec?.sessionId,
        packetId: explicitPacketId,
        sheetId,
        ...beforeId ? { beforeId } : {},
        ...afterId ? { afterId } : {},
        actor: args.actor === "agent" ? "agent" : "human",
        block
      });
      if (!receipt.ok) {
        return {
          ok: false,
          code: receipt.code || "INSERT_FAILED",
          message: receipt.message || "Failed to insert passage into document"
        };
      }
      return {
        ok: true,
        passageId: resolved.passageId,
        sourceId: resolved.sourceId,
        packetId: receipt.packetId,
        sheetId: receipt.sheetId,
        blockId: receipt.blockId,
        rev: receipt.rev
      };
    } catch (err) {
      const errCode = err?.code;
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        code: errCode === "no_active_packet" ? "NO_ACTIVE_PACKET" : "INSERT_FAILED",
        message: msg
      };
    }
  }
  async stageMediaToGalley(args, exec) {
    const sourceId = String(args.sourceId ?? "").trim();
    if (!/^src-[0-9a-f]{12}$/.test(sourceId)) {
      return {
        ok: false,
        code: "INVALID_ID",
        message: "sourceId (src-<12hex>) is required"
      };
    }
    const src = this.db.prepare("SELECT * FROM sources WHERE source_id = ?").get(sourceId);
    if (!src) {
      return { ok: false, code: "NOT_FOUND", message: `Unknown Fundus source ${sourceId}` };
    }
    const media = this.db.prepare("SELECT * FROM media_meta WHERE source_id = ?").get(sourceId);
    if (!media) {
      return {
        ok: false,
        code: "NOT_MEDIA",
        message: `Source ${sourceId} is a text source, not media (use fundus_read for text passages)`
      };
    }
    const bytes = this.blobs.readBlob(String(src.blob_rel_path));
    if (!bytes || bytes.length === 0) {
      return { ok: false, code: "BLOB_MISSING", message: `Media blob missing on disk for ${sourceId}` };
    }
    if (!this.galleyAdapter) {
      return {
        ok: false,
        code: "GALLEY_UNAVAILABLE",
        message: "Galley service is not mounted in this profile"
      };
    }
    const title = String(src.title || sourceId);
    const rawCaption = String(media.caption || title).trim();
    const attribution = String(media.attribution || src.citation || src.license || "").trim();
    const captionWithAttribution = attribution && !rawCaption.includes(attribution) ? `${rawCaption} (${attribution})` : rawCaption;
    const slotMode = args.slotMode === "media-right" || args.slotMode === "media-left" ? args.slotMode : "media-below";
    const provenance = {
      sourceId,
      ...attribution || title ? { citation: attribution || title } : {}
    };
    const explicitPacketId = typeof args.packetId === "string" && args.packetId.trim() ? args.packetId.trim() : void 0;
    const sheetId = typeof args.sheetId === "string" && args.sheetId.trim() ? args.sheetId.trim() : void 0;
    const beforeId = typeof args.beforeId === "string" && args.beforeId.trim() ? args.beforeId.trim() : void 0;
    const afterId = typeof args.afterId === "string" && args.afterId.trim() ? args.afterId.trim() : void 0;
    const insertBlock = Boolean(args.insertBlock);
    if (typeof this.galleyAdapter.stageMedia === "function") {
      try {
        const receipt = await this.galleyAdapter.stageMedia({
          cwd: exec?.cwd,
          sessionId: exec?.sessionId,
          packetId: explicitPacketId,
          bytes,
          mimeType: String(media.mime_type || "image/png"),
          title,
          caption: captionWithAttribution,
          slotMode,
          provenance,
          insertBlock,
          sheetId,
          ...beforeId ? { beforeId } : {},
          ...afterId ? { afterId } : {},
          ...args.actor ? { actor: args.actor } : {}
        });
        return {
          ok: true,
          sourceId,
          packetId: receipt.packetId,
          assetId: receipt.assetId,
          path: receipt.path,
          mimeType: receipt.mimeType,
          widthPx: receipt.widthPx,
          heightPx: receipt.heightPx,
          insertedBlockId: receipt.insertedBlockId ?? null,
          recommendedSlot: receipt.recommendedSlot,
          recommendedBlock: receipt.recommendedBlock
        };
      } catch (err) {
        const errCode = err?.code;
        const msg = err instanceof Error ? err.message : String(err);
        return {
          ok: false,
          code: errCode === "no_active_packet" ? "NO_ACTIVE_PACKET" : "STAGE_FAILED",
          message: msg
        };
      }
    }
    try {
      const store = this.galleyAdapter.getStore(exec?.cwd);
      const sessionPid = !explicitPacketId && exec?.sessionId && typeof this.galleyAdapter.getSessionPacketId === "function" ? this.galleyAdapter.getSessionPacketId(exec.cwd, exec.sessionId) : null;
      const pid = explicitPacketId ?? sessionPid ?? store.getActivePacket?.() ?? null;
      if (!pid) {
        return {
          ok: false,
          code: "NO_ACTIVE_PACKET",
          message: "No active Galley packet for this session (call galley_open first)"
        };
      }
      const pkt = store.load?.(pid);
      if (!pkt || typeof store.addAsset !== "function") {
        return { ok: false, code: "PACKET_NOT_FOUND", message: `Packet ${pid} not found` };
      }
      const existingAssets = pkt.assets ?? {};
      let n = pkt.nextAssetSeq ?? Object.keys(existingAssets).length + 1;
      while (`a${n}` in existingAssets) n++;
      const assetId = `a${n}`;
      const mimeType = String(media.mime_type || "image/png");
      const ext = mimeType === "image/jpeg" ? "jpg" : mimeType === "image/gif" ? "gif" : mimeType === "image/svg+xml" ? "svg" : mimeType === "image/webp" ? "webp" : "png";
      const relPath = `assets/${assetId}.${ext}`;
      const widthPx = typeof media.width_px === "number" ? media.width_px : 800;
      const heightPx = typeof media.height_px === "number" ? media.height_px : 600;
      store.addAsset(
        pid,
        {
          id: assetId,
          path: relPath,
          bytesSha256: String(src.blob_sha256),
          mimeType,
          widthPx,
          heightPx
        },
        bytes
      );
      const recommendedSlot = {
        mode: slotMode,
        asset: { id: assetId, path: relPath, alt: title }
      };
      const recommendedBlock = {
        type: "prose",
        body: captionWithAttribution,
        slot: recommendedSlot,
        provenance
      };
      return {
        ok: true,
        sourceId,
        packetId: pid,
        assetId,
        path: relPath,
        mimeType,
        widthPx,
        heightPx,
        insertedBlockId: null,
        recommendedSlot,
        recommendedBlock
      };
    } catch (err) {
      return {
        ok: false,
        code: "STAGE_FAILED",
        message: err instanceof Error ? err.message : String(err)
      };
    }
  }
  listTailTools() {
    const self = this;
    return [
      {
        name: "fundus_ingest",
        owner: PLUGIN,
        category: "archive-intake",
        description: "Ingest a local file, directory, JSON source pack, office/PDF document (.docx/.odt/.pdf), or inline text into Fundus.",
        searchTerms: ["ingest", "import", "archive", "markdown", "docx", "odt", "pdf", "source pack"],
        parametersSchema: {
          type: "object",
          additionalProperties: false,
          required: [],
          properties: {
            filePath: {
              type: "string",
              description: "Local .md/.txt/.json/.docx/.odt/.pdf/media path or directory"
            },
            content: { type: "string", description: "Inline text content" },
            title: { type: "string", description: "Title for inline content" },
            citation: { type: "string", description: "Bibliographic citation" },
            author: { type: "string", description: "Author" },
            publishedDate: { type: "string", description: "Published date" },
            language: { type: "string", description: "ISO language code" },
            license: { type: "string", description: "License label" },
            originUrl: { type: "string", description: "Origin URL" },
            tags: {
              type: "array",
              description: "Tags",
              items: { type: "string" }
            }
          }
        },
        execute(args, exec) {
          return self.executeTailTool("fundus_ingest", args, exec);
        }
      },
      {
        name: "fundus_import_mission",
        owner: PLUGIN,
        category: "archive-intake",
        description: "Import quality=full dsh-web-missions page artifacts into Fundus.",
        searchTerms: ["web-missions", "mission", "research", "import"],
        parametersSchema: {
          type: "object",
          additionalProperties: false,
          required: [],
          properties: {
            missionId: { type: "string", description: "Mission id m-<8hex>" },
            mission_id: {
              type: "string",
              description: "Alias for missionId (from dsh-web-missions receipts)."
            },
            missionsDir: { type: "string", description: "Custom missions root" },
            tags: { type: "array", description: "Tags", items: { type: "string" } },
            license: { type: "string", description: "License" },
            includeThin: { type: "boolean", description: "Also import thin/blocked pages" },
            importAll: { type: "boolean", description: "Import all missions when no missionId" }
          }
        },
        execute(args, exec) {
          return self.executeTailTool("fundus_import_mission", args, exec);
        }
      },
      {
        name: "fundus_tag_media",
        owner: PLUGIN,
        category: "archive-intake",
        description: "Ingest or retag media (PNG/JPEG/GIF/WebP/SVG) in the Fundus archive. GUARDRAIL: Never call read_image on more than 4 images inside a long authoring session \u2014 for bulk tagging (>4 images), use the Fundus Auto-tag action or a fresh zero-history subagent.",
        searchTerms: ["media", "image", "caption", "tag"],
        parametersSchema: {
          type: "object",
          additionalProperties: false,
          required: ["title", "caption"],
          properties: {
            filePath: { type: "string", description: "Media file path" },
            sourceId: { type: "string", description: "Existing media source id" },
            title: { type: "string", description: "Title" },
            caption: { type: "string", description: "Caption" },
            tags: { type: "array", description: "Tags", items: { type: "string" } },
            license: { type: "string", description: "License" },
            attribution: { type: "string", description: "Attribution" },
            originUrl: { type: "string", description: "Origin URL" },
            language: { type: "string", description: "Language" }
          }
        },
        execute(args, exec) {
          return self.executeTailTool("fundus_tag_media", args, exec);
        }
      },
      {
        name: "fundus_stage_media",
        owner: PLUGIN,
        category: "archive-intake",
        description: "Stage a verified Fundus media item (src-*) into the active Galley packet (converting WebP to PNG) and return a ready-to-insert block. Requires an open Galley packet in this session (call galley_open first, then fundus_stage_media).",
        searchTerms: ["media", "image", "photo", "map", "stage", "galley", "insert", "bild", "foto", "karte"],
        parametersSchema: {
          type: "object",
          additionalProperties: false,
          required: ["sourceId"],
          properties: {
            sourceId: { type: "string", description: "Fundus media source id (src-<12hex>)" },
            packetId: { type: "string", description: "Optional target Galley packet id (defaults to active session packet)" },
            slotMode: {
              type: "string",
              enum: ["media-below", "media-right", "media-left"],
              description: "Layout slot mode (default media-below)"
            },
            insertBlock: {
              type: "boolean",
              description: "When true, also append a prose+media block directly onto the sheet"
            },
            sheetId: { type: "string", description: "Optional target sheet id when insertBlock is true" }
          }
        },
        execute(args, exec) {
          return self.executeTailTool("fundus_stage_media", args, exec);
        }
      },
      {
        name: "fundus_delete",
        owner: PLUGIN,
        category: "archive-admin",
        description: "Delete a source and GC its blob when unreferenced.",
        searchTerms: ["delete", "remove", "gc"],
        parametersSchema: {
          type: "object",
          additionalProperties: false,
          required: ["sourceId"],
          properties: {
            sourceId: { type: "string", description: "src-<12hex>" }
          }
        },
        execute(args, exec) {
          return self.executeTailTool("fundus_delete", args, exec);
        }
      }
    ];
  }
  async executeTailTool(name2, args, exec) {
    switch (name2) {
      case "fundus_ingest": {
        if (typeof args.filePath === "string" && args.filePath) {
          return this.ingestFile(
            args.filePath,
            {
              title: typeof args.title === "string" ? args.title : void 0,
              citation: typeof args.citation === "string" ? args.citation : void 0,
              author: typeof args.author === "string" ? args.author : void 0,
              publishedDate: typeof args.publishedDate === "string" ? args.publishedDate : void 0,
              language: typeof args.language === "string" ? args.language : void 0,
              license: typeof args.license === "string" ? args.license : void 0,
              originUrl: typeof args.originUrl === "string" ? args.originUrl : void 0,
              tags: Array.isArray(args.tags) ? args.tags : void 0
            },
            exec?.cwd
          );
        }
        if (typeof args.content === "string") {
          const title = typeof args.title === "string" && args.title ? args.title : "Untitled";
          return this.ingestText(args.content, {
            title,
            citation: typeof args.citation === "string" ? args.citation : void 0,
            author: typeof args.author === "string" ? args.author : void 0,
            publishedDate: typeof args.publishedDate === "string" ? args.publishedDate : void 0,
            language: typeof args.language === "string" ? args.language : void 0,
            license: typeof args.license === "string" ? args.license : void 0,
            originUrl: typeof args.originUrl === "string" ? args.originUrl : void 0,
            tags: Array.isArray(args.tags) ? args.tags : void 0
          }, "text");
        }
        return {
          ok: false,
          code: "MISSING_INPUT",
          message: "Provide filePath or content (+ title)"
        };
      }
      case "fundus_import_mission": {
        const effectiveMissionId = typeof args.missionId === "string" && args.missionId.trim() ? args.missionId.trim() : typeof args.mission_id === "string" && args.mission_id.trim() ? args.mission_id.trim() : void 0;
        return this.importMission({
          missionId: effectiveMissionId,
          missionsDir: typeof args.missionsDir === "string" ? args.missionsDir : void 0,
          tags: Array.isArray(args.tags) ? args.tags : void 0,
          license: typeof args.license === "string" ? args.license : void 0,
          includeThin: Boolean(args.includeThin),
          importAll: args.importAll === void 0 ? void 0 : Boolean(args.importAll),
          cwd: exec?.cwd
        });
      }
      case "fundus_tag_media": {
        if (typeof args.title !== "string" || typeof args.caption !== "string") {
          return {
            ok: false,
            code: "MISSING_FIELDS",
            message: "title and caption are required"
          };
        }
        return this.tagMedia({
          filePath: typeof args.filePath === "string" ? args.filePath : void 0,
          sourceId: typeof args.sourceId === "string" ? args.sourceId : void 0,
          title: args.title,
          caption: args.caption,
          tags: Array.isArray(args.tags) ? args.tags : void 0,
          license: typeof args.license === "string" ? args.license : void 0,
          attribution: typeof args.attribution === "string" ? args.attribution : void 0,
          originUrl: typeof args.originUrl === "string" ? args.originUrl : void 0,
          language: typeof args.language === "string" ? args.language : void 0,
          cwd: exec?.cwd
        });
      }
      case "fundus_stage_media":
        return this.stageMediaToGalley(
          {
            sourceId: typeof args.sourceId === "string" ? args.sourceId : void 0,
            packetId: typeof args.packetId === "string" ? args.packetId : void 0,
            slotMode: args.slotMode === "media-right" || args.slotMode === "media-left" || args.slotMode === "media-below" ? args.slotMode : void 0,
            insertBlock: Boolean(args.insertBlock),
            sheetId: typeof args.sheetId === "string" ? args.sheetId : void 0
          },
          exec
        );
      case "fundus_delete": {
        if (typeof args.sourceId !== "string") {
          return { ok: false, code: "MISSING_FIELDS", message: "sourceId is required" };
        }
        return this.deleteSource(args.sourceId);
      }
      default:
        return { ok: false, code: "UNKNOWN_TOOL", message: `Unknown tail tool ${name2}` };
    }
  }
};
function openFundusVault(config) {
  return new FundusVault(config);
}

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/httpDispatch.ts
function readBody(req, limit = 16 * 1024 * 1024) {
  return new Promise((resolve4, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve4(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function parseQuery(url) {
  const q = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  return new URLSearchParams(q);
}
function createFundusHttpHandler(vault, opts) {
  return async (req, res) => {
    try {
      const method = (req.method || "GET").toUpperCase();
      const rawUrl = req.url || "/";
      const path = rawUrl.split("?")[0] || "/";
      if (method === "GET" && path === "/api/fundus/health") {
        const stats = vault.getStats();
        sendJson(res, 200, {
          ok: true,
          plugin: PLUGIN,
          version: VERSION,
          vaultDir: vault.vaultDir,
          summary: formatHealthSummary(stats),
          stats
        });
        return;
      }
      if (method === "GET" && path === "/api/fundus/library") {
        const q = parseQuery(rawUrl);
        const rawTags = [];
        for (const t of q.getAll("tag")) {
          if (t.trim()) rawTags.push(t.trim());
        }
        const csvTags = q.get("tags");
        if (csvTags) {
          for (const part of csvTags.split(",")) {
            if (part.trim()) rawTags.push(part.trim());
          }
        }
        const rawType = q.get("type");
        const type = rawType === "documents" || rawType === "web" || rawType === "images" ? rawType : "all";
        const rawTagMode = q.get("tagMode");
        const tagMode = rawTagMode === "or" ? "or" : "and";
        const rawSort = q.get("sort");
        const sort = rawSort === "newest" || rawSort === "relevance" || rawSort === "title" || rawSort === "type" || rawSort === "length" ? rawSort : void 0;
        const limit = Math.min(200, Math.max(1, Number(q.get("limit") || 50) || 50));
        const offset = Math.max(0, Number(q.get("offset") || 0) || 0);
        const result = vault.browseLibrary({
          query: q.get("q") ?? "",
          type,
          tags: rawTags,
          tagMode,
          sort,
          limit,
          offset
        });
        sendJson(res, 200, result);
        return;
      }
      if (method === "GET" && path === "/api/fundus/search") {
        const q = parseQuery(rawUrl);
        const result = vault.search({
          query: q.get("q") ?? "",
          kind: q.get("kind") || "all",
          tag: q.get("tag") || void 0,
          language: q.get("lang") || void 0,
          limit: Math.min(50, Math.max(1, Number(q.get("limit") || 8) || 8))
        });
        sendJson(res, 200, { ...result, stats: vault.getStats() });
        return;
      }
      if (method === "GET" && path === "/api/fundus/item") {
        const q = parseQuery(rawUrl);
        const id = q.get("id") || "";
        const includePassages = q.get("includePassages") === "1" || q.get("includePassages") === "true";
        const result = vault.read({ id, includePassages });
        if (!result.ok && result.code === "NOT_FOUND") {
          sendJson(res, 404, result);
          return;
        }
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }
      if (method === "GET" && path === "/api/fundus/unimported-missions") {
        const q = parseQuery(rawUrl);
        const cwd = q.get("cwd") || void 0;
        const missionsDir = q.get("missionsDir") || void 0;
        const missions = vault.listUnimportedWebMissions(cwd, missionsDir);
        sendJson(res, 200, { ok: true, missions, stats: vault.getStats() });
        return;
      }
      if (method === "GET" && path === "/api/fundus/blob") {
        const q = parseQuery(rawUrl);
        const sourceId = q.get("sourceId") || "";
        const item = vault.read({ id: sourceId });
        if (!item.ok || item.kind !== "media") {
          sendJson(res, 404, { ok: false, code: "NOT_FOUND", message: "Media not found" });
          return;
        }
        const rel = vault.db.prepare("SELECT blob_rel_path FROM sources WHERE source_id = ?").get(sourceId)?.blob_rel_path;
        if (!rel) {
          sendJson(res, 404, { ok: false, code: "NOT_FOUND", message: "Blob missing" });
          return;
        }
        const bytes = vault.blobs.readBlob(rel);
        if (!bytes) {
          sendJson(res, 404, { ok: false, code: "NOT_FOUND", message: "Blob missing" });
          return;
        }
        const mime = String(item.mimeType || "application/octet-stream");
        const headers = {
          "content-type": mime,
          "content-length": String(bytes.length),
          "cache-control": "no-store",
          "x-content-type-options": "nosniff"
        };
        if (mime === "image/svg+xml") {
          headers["content-security-policy"] = "sandbox";
        }
        res.writeHead(200, headers);
        res.end(bytes);
        return;
      }
      if (method === "POST" && path === "/api/fundus/ingest") {
        let body;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString("utf8") || "{}");
        } catch (err) {
          const msg = err instanceof Error && err.message === "BODY_TOO_LARGE" ? "Body exceeds 16 MiB" : "Invalid JSON";
          sendJson(res, 400, { ok: false, code: "BAD_REQUEST", message: msg });
          return;
        }
        const op = String(body.op || "ingest");
        const exec = {
          cwd: typeof body.cwd === "string" && body.cwd.trim() ? body.cwd.trim() : void 0,
          sessionId: typeof body.sessionId === "string" && body.sessionId.trim() ? body.sessionId.trim() : void 0
        };
        let result;
        if ((op === "ingest" || op === "tag_media") && typeof body.fileBase64 === "string" && body.fileBase64.trim()) {
          const stripped = body.fileBase64.trim().replace(/^data:[^;]+;base64,/, "");
          const bytes = Buffer.from(stripped, "base64");
          const filename = typeof body.filename === "string" && body.filename.trim() ? body.filename.trim() : "upload.txt";
          result = vault.ingestBuffer({
            bytes,
            filename,
            meta: {
              title: typeof body.title === "string" ? body.title : void 0,
              citation: typeof body.citation === "string" ? body.citation : void 0,
              author: typeof body.author === "string" ? body.author : void 0,
              publishedDate: typeof body.publishedDate === "string" ? body.publishedDate : void 0,
              language: typeof body.language === "string" ? body.language : void 0,
              license: typeof body.license === "string" ? body.license : void 0,
              originUrl: typeof body.originUrl === "string" ? body.originUrl : void 0,
              tags: Array.isArray(body.tags) ? body.tags : void 0
            },
            caption: typeof body.caption === "string" ? body.caption : void 0,
            attribution: typeof body.attribution === "string" ? body.attribution : void 0,
            cwd: exec.cwd
          });
        } else if (op === "ingest") {
          result = await vault.executeTailTool("fundus_ingest", body, exec);
        } else if (op === "import_mission") {
          result = await vault.executeTailTool("fundus_import_mission", body, exec);
        } else if (op === "tag_media") {
          result = await vault.executeTailTool("fundus_tag_media", body, exec);
        } else if (op === "stage_media") {
          result = await vault.stageMediaToGalley(
            {
              sourceId: typeof body.sourceId === "string" ? body.sourceId : void 0,
              packetId: typeof body.packetId === "string" ? body.packetId : void 0,
              slotMode: body.slotMode === "media-right" || body.slotMode === "media-left" || body.slotMode === "media-below" ? body.slotMode : void 0,
              insertBlock: Boolean(body.insertBlock),
              sheetId: typeof body.sheetId === "string" ? body.sheetId : void 0,
              beforeId: typeof body.beforeId === "string" ? body.beforeId : void 0,
              afterId: typeof body.afterId === "string" ? body.afterId : void 0,
              actor: body.actor === "agent" ? "agent" : "human"
            },
            exec
          );
        } else if (op === "insert_passage") {
          result = await vault.insertPassageToGalley(
            {
              passageId: typeof body.passageId === "string" ? body.passageId : void 0,
              packetId: typeof body.packetId === "string" ? body.packetId : void 0,
              sheetId: typeof body.sheetId === "string" ? body.sheetId : void 0,
              beforeId: typeof body.beforeId === "string" ? body.beforeId : void 0,
              afterId: typeof body.afterId === "string" ? body.afterId : void 0,
              actor: body.actor === "agent" ? "agent" : "human"
            },
            exec
          );
        } else if (op === "delete") {
          result = await vault.executeTailTool("fundus_delete", body, exec);
        } else {
          result = { ok: false, code: "UNKNOWN_OP", message: `Unknown op ${op}` };
        }
        if (result.ok && op !== "stage_media" && op !== "insert_passage") opts?.onMutate?.();
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }
      if (method === "GET" && path === "/api/fundus/vision/status") {
        if (!opts?.vision) {
          sendJson(res, 200, {
            ok: true,
            tier: "none",
            models: [],
            preferredLocal: null,
            preferredCloud: null,
            untaggedCount: vault.listUntaggedMedia().length,
            progress: { running: false, done: 0, total: 0, tagged: 0, failed: 0, model: "" }
          });
          return;
        }
        const status = await opts.vision.getStatus();
        sendJson(res, 200, status);
        return;
      }
      if (method === "POST" && path === "/api/fundus/media/auto-tag") {
        let body;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString("utf8") || "{}");
        } catch {
          sendJson(res, 400, { ok: false, code: "BAD_REQUEST", message: "Invalid JSON" });
          return;
        }
        if (!opts?.vision) {
          sendJson(res, 400, {
            ok: false,
            code: "NO_VISION_MODEL",
            message: "No vision controller mounted"
          });
          return;
        }
        if (body.cancel === true) {
          sendJson(res, 200, opts.vision.cancel());
          return;
        }
        const result = await opts.vision.runBatch({
          provider: typeof body.provider === "string" ? body.provider.trim() : void 0,
          model: typeof body.model === "string" ? body.model.trim() : void 0,
          sourceIds: Array.isArray(body.sourceIds) ? body.sourceIds.map((s) => String(s)) : void 0,
          force: Boolean(body.force)
        });
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }
      if (method === "POST" && path === "/api/fundus/media/update") {
        let body;
        try {
          const raw = await readBody(req);
          body = JSON.parse(raw.toString("utf8") || "{}");
        } catch {
          sendJson(res, 400, { ok: false, code: "BAD_REQUEST", message: "Invalid JSON" });
          return;
        }
        const sourceId = typeof body.sourceId === "string" ? body.sourceId.trim() : "";
        const title = typeof body.title === "string" ? body.title.trim() : "";
        const caption = typeof body.caption === "string" ? body.caption.trim() : "";
        if (!sourceId || !title) {
          sendJson(res, 400, {
            ok: false,
            code: "MISSING_FIELDS",
            message: "sourceId and title are required"
          });
          return;
        }
        const tags = Array.isArray(body.tags) ? body.tags.map((x) => String(x).trim()).filter(Boolean) : void 0;
        const result = vault.tagMedia({
          sourceId,
          title,
          caption,
          tags
        });
        if (result.ok) opts?.onMutate?.();
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }
      sendJson(res, 404, { ok: false, code: "NOT_FOUND", message: `No route ${method} ${path}` });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        code: "INTERNAL",
        message: err instanceof Error ? err.message : String(err)
      });
    }
  };
}
function attachFundusRoutes(register, vault, opts) {
  const handler = createFundusHttpHandler(vault, opts);
  const paths = [
    "/api/fundus/health",
    "/api/fundus/library",
    "/api/fundus/search",
    "/api/fundus/item",
    "/api/fundus/blob",
    "/api/fundus/unimported-missions",
    "/api/fundus/ingest",
    "/api/fundus/vision/status",
    "/api/fundus/media/auto-tag",
    "/api/fundus/media/update"
  ];
  const disposers = paths.map(
    (path) => register({
      kind: "exact",
      path,
      handler: (req, res) => {
        void handler(req, res);
      }
    })
  );
  return () => {
    for (const d of disposers) d();
  };
}

// src/host/vision.ts
var VISION_PROMPT = [
  "Describe this image concisely for a searchable personal research & teaching archive.",
  "Reply with ONLY a compact JSON object (no markdown fences) with these keys:",
  '- "description": 1-2 clear sentences describing the subject, setting, and key visual details.',
  '- "ocrText": exact visible text/labels in the image, or "" if none.',
  '- "tags": array of 3-6 short lowercase keyword tags (e.g. ["cafe", "diagram", "street"]).'
].join("\n");
function isLocalVisionProvider(provider, baseUrl) {
  const p = provider.trim().toLowerCase();
  const u = (baseUrl ?? "").trim().toLowerCase();
  if (p.includes("local") || p.includes("ollama") || p.includes("llama") || p.includes("vllm") || p.includes("lmstudio")) {
    return true;
  }
  if (u.includes("127.0.0.1") || u.includes("localhost") || u.includes("0.0.0.0") || u.includes("[::1]")) {
    return true;
  }
  return false;
}
function parseVisionJsonResponse(rawText) {
  const cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      const desc = typeof parsed.description === "string" && parsed.description.trim() || typeof parsed.caption === "string" && parsed.caption.trim() || "";
      const ocrText = typeof parsed.ocrText === "string" ? parsed.ocrText.trim() : "";
      const rawTags = Array.isArray(parsed.tags) ? parsed.tags : Array.isArray(parsed.suggestedTags) ? parsed.suggestedTags : [];
      const suggestedTags = rawTags.map((t) => String(t).trim().toLowerCase()).filter((t) => t.length > 0 && t.length <= 40).slice(0, 8);
      if (desc) {
        return { description: desc, ocrText, suggestedTags };
      }
    } catch {
    }
  }
  return {
    description: cleaned.slice(0, 500),
    ocrText: "",
    suggestedTags: []
  };
}
async function discoverVisionModels(llm) {
  if (!llm) {
    return { tier: "none", models: [], preferredLocal: null, preferredCloud: null };
  }
  const rawEntries = [];
  const seen = /* @__PURE__ */ new Set();
  const addEntry = (item, fallbackProvider, fallbackBaseUrl) => {
    const provider = typeof item.provider === "string" && item.provider.trim() || fallbackProvider || "";
    const model = typeof item.model === "string" && item.model.trim() || typeof item.id === "string" && item.id.trim() || "";
    if (!provider || !model) return;
    const key = `${provider}:${model}`;
    if (seen.has(key)) return;
    seen.add(key);
    rawEntries.push({
      provider,
      model,
      label: typeof item.label === "string" && item.label.trim() || typeof item.name === "string" && item.name.trim() || `${model} (${provider})`,
      baseUrl: item.baseUrl ?? fallbackBaseUrl,
      inputModalities: item.inputModalities,
      vision: item.vision
    });
  };
  try {
    if (typeof llm.listProviders === "function") {
      for (const p of llm.listProviders() ?? []) {
        if (typeof p.listModels === "function") {
          try {
            const list = await p.listModels() ?? [];
            for (const item of list) addEntry(item, p.id, p.baseUrl);
          } catch {
          }
        }
      }
    }
    if (rawEntries.length === 0 && typeof llm.listModels === "function") {
      const list = await llm.listModels() ?? [];
      for (const item of list) addEntry(item);
    }
  } catch {
    return { tier: "none", models: [], preferredLocal: null, preferredCloud: null };
  }
  const visionModels = [];
  for (const entry of rawEntries) {
    let supportsImage = entry.vision === true || Array.isArray(entry.inputModalities) && entry.inputModalities.includes("image");
    if (!supportsImage && entry.inputModalities === void 0 && typeof llm.resolveModelInfo === "function") {
      try {
        const info = await llm.resolveModelInfo(entry.provider, entry.model);
        if (Array.isArray(info?.inputModalities) && info.inputModalities.includes("image")) {
          supportsImage = true;
        }
      } catch {
      }
    }
    if (supportsImage) {
      visionModels.push({
        id: `${entry.provider}:${entry.model}`,
        provider: entry.provider,
        model: entry.model,
        label: entry.label,
        isLocal: isLocalVisionProvider(entry.provider, entry.baseUrl)
      });
    }
  }
  visionModels.sort((a, b) => Number(b.isLocal) - Number(a.isLocal));
  const preferredLocal = visionModels.find((m) => m.isLocal) ?? null;
  const preferredCloud = visionModels.find((m) => !m.isLocal) ?? null;
  const tier = preferredLocal ? "local" : preferredCloud ? "cloud" : "none";
  return {
    tier,
    models: visionModels,
    preferredLocal,
    preferredCloud
  };
}
function createLlmVisionAdapter(opts) {
  const modelKey = `${opts.provider}:${opts.model}`;
  return {
    id: `llm-vision:${modelKey}`,
    async describeMedia(input) {
      if (typeof opts.llm.stream !== "function") {
        throw new Error("LLM stream service unavailable");
      }
      let imageBlock;
      if (opts.attachments && typeof opts.attachments.saveImage === "function") {
        const ref = await opts.attachments.saveImage({
          bytes: input.bytes,
          mediaType: input.mimeType,
          name: input.filename
        });
        imageBlock = { type: "image", attachment: ref };
      } else {
        imageBlock = {
          type: "image",
          data: input.bytes.toString("base64"),
          mimeType: input.mimeType
        };
      }
      const stream = opts.llm.stream({
        provider: opts.provider,
        model: opts.model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: VISION_PROMPT },
              imageBlock
            ]
          }
        ],
        signal: input.signal
      });
      let text = "";
      for await (const chunk of stream) {
        if (!chunk || typeof chunk !== "object") continue;
        const c = chunk;
        if (typeof c.delta === "string") {
          text += c.delta;
        } else if (c.type === "text-delta" && typeof c.text === "string") {
          text += c.text;
        } else if (c.type === "text" && typeof c.text === "string") {
          text += c.text;
        }
      }
      const parsed = parseVisionJsonResponse(text);
      return {
        description: parsed.description,
        ocrText: parsed.ocrText,
        suggestedTags: parsed.suggestedTags,
        model: modelKey
      };
    }
  };
}
function createFundusVisionController(vault, getDeps) {
  let activeAbort = null;
  let progress = {
    running: false,
    done: 0,
    total: 0,
    tagged: 0,
    failed: 0,
    model: ""
  };
  return {
    async getStatus() {
      const { llm } = getDeps();
      const discovery = await discoverVisionModels(llm);
      const untaggedCount = vault.listUntaggedMedia().length;
      return {
        ok: true,
        ...discovery,
        untaggedCount,
        progress
      };
    },
    cancel() {
      if (activeAbort) {
        activeAbort.abort();
        return { ok: true, cancelled: true };
      }
      return { ok: true, cancelled: false };
    },
    async runBatch(opts) {
      if (activeAbort) {
        return { ok: false, code: "BUSY", message: "Auto-tagging batch already in progress" };
      }
      const { llm, attachments, onMutate } = getDeps();
      let adapter = opts?.adapter;
      let selectedModelLabel = "";
      if (!adapter) {
        const discovery = await discoverVisionModels(llm);
        let chosen = null;
        if (opts?.provider && opts?.model) {
          chosen = discovery.models.find((m) => m.provider === opts.provider && m.model === opts.model) ?? {
            id: `${opts.provider}:${opts.model}`,
            provider: opts.provider,
            model: opts.model,
            label: `${opts.model} (${opts.provider})`,
            isLocal: isLocalVisionProvider(opts.provider)
          };
        } else {
          chosen = discovery.preferredLocal ?? discovery.preferredCloud;
        }
        if (!chosen || !llm) {
          return {
            ok: false,
            code: "NO_VISION_MODEL",
            message: "No vision-capable model is available. Edit captions manually or enable a vision model."
          };
        }
        selectedModelLabel = chosen.id;
        adapter = createLlmVisionAdapter({
          llm,
          attachments,
          provider: chosen.provider,
          model: chosen.model
        });
      }
      const ac = new AbortController();
      activeAbort = ac;
      progress = {
        running: true,
        done: 0,
        total: vault.listUntaggedMedia({ force: opts?.force, sourceIds: opts?.sourceIds }).length,
        tagged: 0,
        failed: 0,
        model: selectedModelLabel
      };
      try {
        const res = await vault.autoTagMediaBatch({
          adapter,
          sourceIds: opts?.sourceIds,
          force: opts?.force,
          signal: ac.signal,
          onProgress: (p) => {
            progress = {
              running: true,
              done: p.done,
              total: p.total,
              tagged: p.tagged,
              failed: p.failed,
              model: selectedModelLabel,
              currentSourceId: p.currentSourceId
            };
          }
        });
        if (res.tagged > 0) onMutate?.();
        progress = {
          running: false,
          done: res.total,
          total: res.total,
          tagged: res.tagged,
          failed: res.failed,
          model: res.model || selectedModelLabel
        };
        return res;
      } finally {
        activeAbort = null;
        progress = { ...progress, running: false };
      }
    }
  };
}

// src/host/index.ts
var name = PLUGIN;
var inject = [];
function renderJson(_args, value) {
  return [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }];
}
function createFundusService(vault, onMutate) {
  return {
    getVaultDir: () => vault.vaultDir,
    getStats: () => vault.getStats(),
    search: (input) => vault.search(input),
    read: (input) => vault.read(input),
    verifyQuote: (input) => vault.verifyQuote(input),
    admitAttachment: (input) => {
      const res = vault.admitAttachment(input);
      if (res.ok && !res.deduplicated) onMutate();
      return res;
    },
    listTailTools: () => vault.listTailTools(),
    executeTailTool: async (toolName, args, exec) => {
      const res = await vault.executeTailTool(toolName, args, exec);
      if (res.ok) onMutate();
      return res;
    },
    registerVisionAdapter: (adapter) => vault.registerVisionAdapter(adapter)
  };
}
function registerPrimeTools(innerCtx, tools, vault) {
  if (!tools.register) return;
  const disposeSearch = tools.register({
    name: "fundus_search",
    description: "Search indexed documents, verbatim source passages, and tagged media in the local Fundus archive (FTS5/BM25, zero vision tokens).",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", description: 'Keywords or phrase; use "*" to list recent entries' },
        kind: {
          type: "string",
          enum: ["all", "passage", "source", "media"],
          description: "Filter by entry kind (default all)"
        },
        tag: { type: "string", description: "Exact tag filter (case-insensitive)" },
        language: { type: "string", description: "ISO language code filter" },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Max hits 1..25 (default 8)"
        }
      },
      required: ["query"]
    },
    output: { schema: { type: "object" }, render: renderJson },
    async execute(args) {
      return vault.search({
        query: String(args.query ?? ""),
        kind: args.kind || "all",
        tag: typeof args.tag === "string" ? args.tag : void 0,
        language: typeof args.language === "string" ? args.language : void 0,
        limit: typeof args.limit === "number" ? args.limit : void 0
      });
    }
  });
  innerCtx.effect(() => disposeSearch, "fundus: tool fundus_search");
  const disposeRead = tools.register({
    name: "fundus_read",
    description: "Read a verbatim SourcePassage (pas-*) or source/media metadata (src-*) with ready-to-paste provenance.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          description: "Passage id pas-<12hex> or source/media id src-<12hex>"
        },
        includePassages: {
          type: "boolean",
          description: "When reading src-*, include up to 50 passages"
        }
      },
      required: ["id"]
    },
    output: { schema: { type: "object" }, render: renderJson },
    async execute(args) {
      return vault.read({
        id: String(args.id ?? ""),
        includePassages: Boolean(args.includePassages)
      });
    }
  });
  innerCtx.effect(() => disposeRead, "fundus: tool fundus_read");
}
function attachGalley(ctx, vault) {
  withOptionalService(ctx, "galley", (innerCtx, galley) => {
    vault.setGalleyAdapter(galley);
    const disposePreflight = galley.registerPreflight ? galley.registerPreflight(
      "fundus-quotes",
      (packet, cwd) => {
        let annotations;
        try {
          annotations = galley.getStore?.(cwd)?.listAnnotations?.(packet.id);
        } catch {
          annotations = void 0;
        }
        return vault.checkQuotes(packet, cwd, annotations);
      }
    ) : void 0;
    const disposeResolver = typeof galley.registerAssetResolver === "function" ? galley.registerAssetResolver("src-", async (assetOrRefId, rCtx) => {
      const staged = await vault.stageMediaToGalley(
        {
          sourceId: assetOrRefId,
          packetId: rCtx.packetId,
          insertBlock: false
        },
        { cwd: rCtx.cwd, sessionId: rCtx.sessionId }
      );
      if (!staged.ok) return null;
      return staged;
    }) : void 0;
    const disposePassageResolver = typeof galley.registerPassageResolver === "function" ? galley.registerPassageResolver(
      "pas-",
      (passageId) => vault.resolvePassageForGalley(passageId)
    ) : void 0;
    innerCtx.effect(
      () => () => {
        disposePassageResolver?.();
        disposeResolver?.();
        disposePreflight?.();
        vault.setGalleyAdapter(null);
      },
      "fundus: galley quote preflight, passage hydration & stageMedia"
    );
  });
}
function attachIvoryShell(ctx, vault) {
  let activeShell;
  let disposeShelf;
  const refreshShelfBadge = () => {
    if (!activeShell?.registerShelfItem) return;
    disposeShelf?.();
    const stats = vault.getStats();
    const badge = stats.sources;
    disposeShelf = activeShell.registerShelfItem({
      id: "fundus-sources",
      section: "sources",
      label: { en: "Sources & Media", de: "Quellen & Medien" },
      rightTabKind: "fundus",
      ...badge > 0 ? { badge } : {}
    });
  };
  withOptionalService(ctx, "ivoryShell", (innerCtx, shell) => {
    if (!shell.registerShelfItem) return;
    activeShell = shell;
    refreshShelfBadge();
    innerCtx.effect(
      () => () => {
        disposeShelf?.();
        disposeShelf = void 0;
        activeShell = void 0;
      },
      "fundus: ivoryShell shelf"
    );
  });
  return refreshShelfBadge;
}
function attachHttp(ctx, vault, onMutate) {
  let llmSvc = safeGet(ctx, "llm");
  let attachmentsSvc = safeGet(
    ctx,
    "attachments"
  );
  withOptionalService(ctx, "llm", (_inner, svc) => {
    llmSvc = svc;
  });
  withOptionalService(ctx, "attachments", (_inner, svc) => {
    attachmentsSvc = svc;
  });
  const vision = createFundusVisionController(vault, () => ({
    llm: llmSvc ?? safeGet(ctx, "llm"),
    attachments: attachmentsSvc ?? safeGet(ctx, "attachments"),
    onMutate
  }));
  withOptionalService(ctx, "webServer", (innerCtx, webServer) => {
    if (!webServer.register) return;
    const unregister = attachFundusRoutes(webServer.register.bind(webServer), vault, {
      onMutate,
      vision
    });
    innerCtx.effect(() => unregister, "fundus: /api/fundus/*");
  });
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
    let raw = rawConfig;
    if (raw === void 0) {
      try {
        const cfg = ctx.config;
        raw = cfg && typeof cfg === "object" ? cfg.fundus : void 0;
      } catch {
        raw = void 0;
      }
    }
    const config = resolveFundusConfig(
      raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}
    );
    if (!config.enabled) return;
    const vault = openFundusVault(config);
    const refreshShelf = attachIvoryShell(ctx, vault);
    const service = createFundusService(vault, refreshShelf);
    if (typeof ctx.provide === "function") {
      const withdraw = ctx.provide("fundus", service);
      if (typeof withdraw === "function") ctx.effect(() => withdraw, "fundus: service");
    } else {
      ;
      ctx.fundus = service;
    }
    withOptionalService(ctx, "tools", (inner, tools) => {
      registerPrimeTools(inner, tools, vault);
    });
    attachGalley(ctx, vault);
    attachHttp(ctx, vault, refreshShelf);
    ctx.effect(
      () => () => {
        try {
          vault.close();
        } catch {
        }
      },
      "fundus: vault close"
    );
    getLogger(ctx)?.debug?.("%s@%s mounted vault=%s", PLUGIN, VERSION, vault.vaultDir);
  } catch (err) {
    getLogger(ctx)?.error?.("fundus apply failed: %s", err instanceof Error ? err.message : err);
  }
}
export {
  PLUGIN,
  VERSION,
  apply,
  inject,
  name,
  probeHealth
};
//# sourceMappingURL=index.js.map
