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
var PLUGIN = "dsh-plates";
var VERSION = "0.1.6";
var PlateCompileError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "PlateCompileError";
    this.code = code;
  }
};
var PLATE_ID_RE = /^plt-[0-9a-f]{8}$/;
var MIN_SVG_DIM = 80;

// src/core/config.ts
var KNOWN_KEYS = /* @__PURE__ */ new Set(["enabled", "unmountedTtlHours", "maxUnmountedDrafts"]);
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function resolvePlatesConfig(rawConfig = {}) {
  if (rawConfig === void 0 || rawConfig === null) {
    return { enabled: true, unmountedTtlHours: 24, maxUnmountedDrafts: 24 };
  }
  if (!isPlainObject(rawConfig)) {
    throw new Error("PlatesConfig: expected a plain object");
  }
  const raw = rawConfig;
  for (const key of Object.keys(raw)) {
    if (!KNOWN_KEYS.has(key)) {
      throw new Error(`PlatesConfig: unknown key "${key}"`);
    }
  }
  let enabled = true;
  if (raw.enabled !== void 0) {
    if (typeof raw.enabled !== "boolean") {
      throw new Error("PlatesConfig: enabled must be a boolean");
    }
    enabled = raw.enabled;
  }
  let unmountedTtlHours = 24;
  if (raw.unmountedTtlHours !== void 0) {
    const n = Number(raw.unmountedTtlHours);
    if (!Number.isFinite(n) || n < 1 || n > 720) {
      throw new Error("PlatesConfig: unmountedTtlHours must be 1..720");
    }
    unmountedTtlHours = Math.floor(n);
  }
  let maxUnmountedDrafts = 24;
  if (raw.maxUnmountedDrafts !== void 0) {
    const n = Number(raw.maxUnmountedDrafts);
    if (!Number.isFinite(n) || n < 4 || n > 200) {
      throw new Error("PlatesConfig: maxUnmountedDrafts must be 4..200");
    }
    maxUnmountedDrafts = Math.floor(n);
  }
  return { enabled, unmountedTtlHours, maxUnmountedDrafts };
}

// src/core/palette.ts
var SERIES_STYLES = [
  {
    name: "ink",
    hex: "#1C1917",
    dasharray: null,
    marker: "circle",
    barFill: "#2E2A27",
    patternId: null
  },
  {
    name: "slate",
    hex: "#2B5B84",
    dasharray: "7,4",
    marker: "square",
    barFill: "#2B5B84",
    patternId: "plt-pat-1"
  },
  {
    name: "vermilion",
    hex: "#B3402A",
    dasharray: "2.5,3.5",
    marker: "diamond",
    barFill: "#B3402A",
    patternId: "plt-pat-2"
  },
  {
    name: "sage",
    hex: "#3D6B4F",
    dasharray: "9,3.5,2.5,3.5",
    marker: "triangle",
    barFill: "#3D6B4F",
    patternId: "plt-pat-3"
  }
];
var TONE_STYLES = {
  default: { fill: "#FFFFFF", border: "#1C1917", strokeWidth: 1.2, dasharray: null },
  accent: { fill: "#FDF3F1", border: "#B3402A", strokeWidth: 1.6, dasharray: null },
  verified: { fill: "#EFF6F1", border: "#3D6B4F", strokeWidth: 1.5, dasharray: null },
  info: { fill: "#EEF4F9", border: "#2B5B84", strokeWidth: 1.5, dasharray: null },
  muted: { fill: "#F3EDE2", border: "#8A8379", strokeWidth: 1, dasharray: "4,3" }
};
var TONE_ALIASES = {
  default: "default",
  accent: "accent",
  warn: "accent",
  correction: "accent",
  verified: "verified",
  positive: "verified",
  info: "info",
  muted: "muted"
};
function normalizeTone(raw) {
  if (!raw) return "default";
  const key = raw.trim().toLowerCase();
  return TONE_ALIASES[key] ?? "default";
}
function isValidToneToken(raw) {
  return Object.prototype.hasOwnProperty.call(TONE_ALIASES, raw.trim().toLowerCase());
}
function toneStyle(tone) {
  return TONE_STYLES[tone];
}
function isReservedTypstAnchorHex(hex) {
  const h = hex.trim().toLowerCase();
  if (/^#(?!000000)[0-9a-f]{2}0000$/i.test(h)) return true;
  const m3 = /^#([0-9a-f])00$/i.exec(h);
  if (m3) {
    const nibble = parseInt(m3[1], 16);
    return nibble >= 1;
  }
  return false;
}
var FILL_STROKE_HEX_RE = /(?:fill|stroke)\s*=\s*["'](#(?:[0-9a-f]{3}|[0-9a-f]{6}))["']/gi;
function assertSafeSvgMarkup(svg) {
  FILL_STROKE_HEX_RE.lastIndex = 0;
  let m;
  while ((m = FILL_STROKE_HEX_RE.exec(svg)) !== null) {
    const hex = m[1];
    if (isReservedTypstAnchorHex(hex)) {
      throw new PlateCompileError(
        "PLATES_RESERVED_HEX",
        `Reserved Typst anchor hex "${hex}" is forbidden in plate SVG fill/stroke.`
      );
    }
  }
}
function hatchPatternDefs(seriesCount) {
  if (seriesCount <= 1) return "";
  const parts = ["<defs>"];
  if (seriesCount > 1) {
    parts.push(
      `<pattern id="plt-pat-1" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#2B5B84"/><path d="M0 6 L6 0" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="1.2"/></pattern>`
    );
  }
  if (seriesCount > 2) {
    parts.push(
      `<pattern id="plt-pat-2" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#B3402A"/><path d="M0 0 L6 6" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="1.2"/></pattern>`
    );
  }
  if (seriesCount > 3) {
    parts.push(
      `<pattern id="plt-pat-3" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#3D6B4F"/><path d="M0 3 H6" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="1.2"/></pattern>`
    );
  }
  parts.push(
    `<marker id="plt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#1C1917"/></marker>`
  );
  parts.push(
    `<marker id="plt-arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#57534E"/></marker>`
  );
  parts.push("</defs>");
  return parts.join("");
}
function arrowMarkerDefs() {
  return `<defs><marker id="plt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#1C1917"/></marker><marker id="plt-arrow-verified" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#3D6B4F"/></marker></defs>`;
}

// src/core/xml.ts
var FONT_SANS = "'Liberation Sans', Arial, Helvetica, sans-serif";
var FONT_SERIF = "'Liberation Serif', Georgia, serif";
var FONT_MONO = "'Liberation Mono', monospace";
var ILLEGAL_XML = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g;
function escapeXml(raw) {
  return String(raw).replace(ILLEGAL_XML, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function fnv1a32(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function seededShuffle(items, seedStr) {
  const arr = items.slice();
  if (arr.length < 2) return arr;
  let state = fnv1a32(seedStr) || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  let identity = true;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== items[i]) {
      identity = false;
      break;
    }
  }
  if (identity) {
    const tmp = arr[0];
    arr[0] = arr[1];
    arr[1] = tmp;
  }
  return arr;
}
function buildSvgRoot(opts) {
  const w = Math.max(MIN_SVG_DIM, Math.round(opts.widthPx));
  const h = Math.max(MIN_SVG_DIM, Math.round(opts.heightPx));
  const label = escapeXml(opts.ariaLabel);
  const defs = opts.defs ?? "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">` + defs + opts.body + `</svg>`;
}
function bgRect(widthPx, heightPx) {
  return `<rect x="0" y="0" width="${widthPx}" height="${heightPx}" rx="6" fill="#FAF7F2" stroke="#E3DCD0" stroke-width="1"/>`;
}
function textEl(x, y, content, opts = {}) {
  const size = opts.size ?? 12;
  const fill = opts.fill ?? "#1C1917";
  const anchor = opts.anchor ?? "start";
  const font = opts.font === "serif" ? FONT_SERIF : opts.font === "mono" ? FONT_MONO : FONT_SANS;
  const style = opts.italic ? ' font-style="italic"' : "";
  const safeWeight = opts.font === "serif" ? "400" : opts.bold ? "700" : "400";
  return `<text x="${round2(x)}" y="${round2(y)}" font-family="${font}" font-size="${size}" font-weight="${safeWeight}" fill="${fill}" text-anchor="${anchor}"${style}>${escapeXml(content)}</text>`;
}
function round2(n) {
  return Math.round(n * 100) / 100;
}

// src/core/metrics.ts
var NARROW = new Set(`iljI!|.,:;'\`()[]`.split(""));
var SEMI_NARROW = new Set(`ftr-/"`.split(""));
var DIGITS = new Set("0123456789+=<>~^".split(""));
var WIDE_LOWER = /* @__PURE__ */ new Set(["m", "w", "\xDF"]);
var WIDE_UPPER = /* @__PURE__ */ new Set(["M", "W", "%", "@", "&", "\u2014", "\u2026"]);
var STD_LOWER = new Set("abcdefghknopqstuvxyz\xE4\xF6\xFC".split(""));
var STD_UPPER = new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZ\xC4\xD6\xDC".split(""));
function charAdvance(ch) {
  if (ch === " ") return 0.28;
  if (NARROW.has(ch)) return 0.3;
  if (SEMI_NARROW.has(ch)) return 0.36;
  if (DIGITS.has(ch)) return 0.56;
  if (WIDE_LOWER.has(ch)) return 0.8;
  if (WIDE_UPPER.has(ch)) return 0.9;
  if (STD_LOWER.has(ch)) return 0.54;
  if (STD_UPPER.has(ch) && !WIDE_UPPER.has(ch)) {
    return 0.69;
  }
  return 0.75;
}
function measureTextPx(text, fontSizePx, bold = false) {
  let em = 0;
  for (const ch of text) {
    em += charAdvance(ch);
  }
  return em * fontSizePx * (bold ? 1.07 : 1.02);
}
function splitLongToken(token, maxWidthPx, fontSizePx, bold) {
  const segs = token.split(/(?<=[-/])|(?=[-/])/).filter((s) => s.length > 0);
  const out = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push(buf);
    buf = "";
  };
  for (const seg of segs.length > 1 ? segs : [token]) {
    if (!buf) {
      buf = seg;
      continue;
    }
    if (measureTextPx(buf + seg, fontSizePx, bold) <= maxWidthPx) {
      buf += seg;
    } else {
      flush();
      buf = seg;
    }
  }
  flush();
  const hard = [];
  for (const piece of out.length ? out : [token]) {
    if (measureTextPx(piece, fontSizePx, bold) <= maxWidthPx) {
      hard.push(piece);
      continue;
    }
    let cur = "";
    for (const ch of piece) {
      const trial = cur + ch;
      const withHyphen = trial + "-";
      if (cur && measureTextPx(withHyphen, fontSizePx, bold) > maxWidthPx) {
        hard.push(cur + "-");
        cur = ch;
      } else {
        cur = trial;
      }
    }
    if (cur) hard.push(cur);
  }
  return hard;
}
function truncateToFit(line, maxWidthPx, fontSizePx, bold) {
  const ell = "\u2026";
  if (measureTextPx(line, fontSizePx, bold) <= maxWidthPx) return line;
  let cur = line;
  while (cur.length > 0 && measureTextPx(cur + ell, fontSizePx, bold) > maxWidthPx) {
    cur = cur.slice(0, -1);
  }
  return cur + ell;
}
function wrapTextLines(text, maxWidthPx, fontSizePx, opts) {
  const bold = opts?.bold ?? false;
  const maxLines = opts?.maxLines;
  const normalized = String(text).replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (maxWidthPx <= 0) return [normalized];
  const words = normalized.split(" ");
  const lines = [];
  let cur = "";
  const pushLine = (line) => {
    if (line) lines.push(line);
  };
  for (const word of words) {
    const pieces = measureTextPx(word, fontSizePx, bold) > maxWidthPx ? splitLongToken(word, maxWidthPx, fontSizePx, bold) : [word];
    for (const piece of pieces) {
      const trial = cur ? `${cur} ${piece}` : piece;
      if (measureTextPx(trial, fontSizePx, bold) <= maxWidthPx) {
        cur = trial;
      } else {
        pushLine(cur);
        cur = piece;
        if (maxLines !== void 0 && lines.length >= maxLines) {
          lines[maxLines - 1] = truncateToFit(lines[maxLines - 1], maxWidthPx, fontSizePx, bold);
          return lines.slice(0, maxLines);
        }
      }
    }
  }
  pushLine(cur);
  if (maxLines !== void 0 && lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = truncateToFit(kept[maxLines - 1], maxWidthPx, fontSizePx, bold);
    return kept;
  }
  return lines;
}
function canvasWidth(size) {
  return size === "side" ? 260 : 680;
}
function canvasPad(size) {
  return size === "side" ? 12 : 20;
}

// src/core/dsl.ts
var HIGHLIGHT_TOKENS = /* @__PURE__ */ new Set([
  "highlight",
  "hint",
  "accent",
  "focus",
  "true",
  "*"
]);
function isHighlightToken(raw) {
  if (!raw) return false;
  return HIGHLIGHT_TOKENS.has(raw.trim().toLowerCase());
}
function parseTimelineEvent(raw, index) {
  const parts = String(raw).split("|").map((p) => p.trim());
  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new PlateCompileError(
      "PLATES_INVALID_EVENT",
      `Event #${index + 1} must follow "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?".`
    );
  }
  let date = parts[0];
  let title = parts[1];
  let detail;
  let tone = "default";
  let highlight = false;
  if (parts.length === 3) {
    if (isHighlightToken(parts[2])) highlight = true;
    else if (isValidToneToken(parts[2])) tone = normalizeTone(parts[2]);
    else detail = parts[2];
  } else if (parts.length === 4) {
    detail = parts[2] || void 0;
    if (isHighlightToken(parts[3])) highlight = true;
    else if (isValidToneToken(parts[3])) tone = normalizeTone(parts[3]);
  } else if (parts.length > 4) {
    const last = parts[parts.length - 1];
    if (isHighlightToken(last)) {
      highlight = true;
      detail = parts.slice(2, -1).join(" | ");
    } else if (isValidToneToken(last)) {
      tone = normalizeTone(last);
      detail = parts.slice(2, -1).join(" | ");
    } else {
      detail = parts.slice(2).join(" | ");
    }
  }
  if (!date || !title) {
    throw new PlateCompileError(
      "PLATES_INVALID_EVENT",
      `Event #${index + 1} must follow "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?".`
    );
  }
  return { date, title, detail, tone, ...highlight ? { highlight: true } : {} };
}
function parseEraBand(raw) {
  const parts = String(raw).split("|").map((p) => p.trim());
  if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      'eraBands items must follow "START | END | ERA_LABEL".'
    );
  }
  return { start: parts[0], end: parts[1], label: parts.slice(2).join(" | ") };
}
function parseChartSeries(raw, index, expectedLen, alone) {
  const s = String(raw);
  const colon = s.indexOf(":");
  let name2 = "";
  let valuesPart = s;
  if (colon >= 0) {
    name2 = s.slice(0, colon).trim();
    valuesPart = s.slice(colon + 1).trim();
  } else if (!alone) {
    name2 = `Series ${index + 1}`;
  }
  const toks = valuesPart.split(",").map((t) => t.trim()).filter((t) => t.length > 0);
  const values = [];
  for (const tok of toks) {
    const n = Number(tok);
    if (!Number.isFinite(n)) {
      throw new PlateCompileError(
        "PLATES_INVALID_NUMBER",
        `Series "${name2 || index + 1}" contains non-finite value "${tok}".`
      );
    }
    values.push(n);
  }
  if (values.length !== expectedLen) {
    throw new PlateCompileError(
      "PLATES_SERIES_LENGTH_MISMATCH",
      `Series "${name2 || `Series ${index + 1}`}" has ${values.length} values, expected ${expectedLen} to match xLabels.`
    );
  }
  return { name: name2, values };
}
function parseFlowNode(raw, index, seen, opts) {
  const parts = String(raw).split("|").map((p) => p.trim());
  const explicitId = opts?.hasExplicitId ?? parts.length >= 2;
  if (!explicitId || parts.length === 1) {
    const label2 = parts[0] ?? "";
    if (!label2) {
      throw new PlateCompileError(
        "PLATES_INVALID_SPEC",
        `Node #${index + 1} must follow "id | Label | Sublabel? | tone?".`
      );
    }
    let n = index + 1;
    let autoId = `n${n}`;
    while (seen.has(autoId)) {
      n += 1;
      autoId = `n${n}`;
    }
    seen.add(autoId);
    let sublabel2;
    let tone2 = "default";
    if (parts.length === 2) {
      if (isValidToneToken(parts[1])) tone2 = normalizeTone(parts[1]);
      else sublabel2 = parts[1] || void 0;
    } else if (parts.length >= 3) {
      const last = parts[parts.length - 1];
      if (isValidToneToken(last)) {
        tone2 = normalizeTone(last);
        sublabel2 = parts.slice(1, -1).join(" | ") || void 0;
      } else {
        sublabel2 = parts.slice(1).join(" | ") || void 0;
      }
    }
    return { id: autoId, label: label2, sublabel: sublabel2, tone: tone2 };
  }
  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Node #${index + 1} must follow "id | Label | Sublabel? | tone?".`
    );
  }
  const id = parts[0];
  if (seen.has(id)) {
    throw new PlateCompileError("PLATES_DUPLICATE_NODE", `Duplicate node id "${id}".`);
  }
  seen.add(id);
  let label = parts[1];
  let sublabel;
  let tone = "default";
  if (parts.length === 3) {
    if (isValidToneToken(parts[2])) tone = normalizeTone(parts[2]);
    else sublabel = parts[2];
  } else if (parts.length >= 4) {
    sublabel = parts[2] || void 0;
    const last = parts[parts.length - 1];
    if (isValidToneToken(last)) tone = normalizeTone(last);
    if (parts.length > 4) sublabel = parts.slice(2, -1).join(" | ");
  }
  return { id, label, sublabel, tone };
}
function extractFlowEdgeEndpoints(raw) {
  const s = String(raw).trim();
  const arrow = s.includes("<->") ? "<->" : s.includes("-->") ? "-->" : s.includes("->") ? "->" : null;
  if (!arrow) return null;
  const [left] = s.split("|");
  const [fromRaw, toRaw] = (left ?? "").split(arrow);
  const from = (fromRaw ?? "").trim();
  const to = (toRaw ?? "").trim();
  return from && to ? [from, to] : null;
}
function parseFlowEdge(raw, known, aliasMap) {
  const s = String(raw).trim();
  let kind = "forward";
  let arrow = "->";
  if (s.includes("<->")) {
    kind = "bidirectional";
    arrow = "<->";
  } else if (s.includes("-->")) {
    kind = "dashed";
    arrow = "-->";
  } else if (s.includes("->")) {
    kind = "forward";
    arrow = "->";
  } else {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Edge "${raw}" must use "fromId -> toId | label?", "-->", or "<->".`
    );
  }
  const [left, ...rest] = s.split("|");
  const label = rest.length ? rest.join("|").trim() || void 0 : void 0;
  const [fromRaw, toRaw] = left.split(arrow);
  const rawFrom = (fromRaw ?? "").trim();
  const rawTo = (toRaw ?? "").trim();
  if (!rawFrom || !rawTo) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", `Edge "${raw}" missing from/to ids.`);
  }
  const fromId = aliasMap?.get(rawFrom) ?? rawFrom;
  const toId = aliasMap?.get(rawTo) ?? rawTo;
  if (!known.has(fromId) || !known.has(toId)) {
    throw new PlateCompileError(
      "PLATES_UNKNOWN_NODE",
      `Edge references unknown node "${!known.has(fromId) ? rawFrom : rawTo}".`
    );
  }
  return { fromId, toId, label, kind };
}
function parseMatchingItem(raw, index) {
  const s = String(raw);
  const sep2 = s.includes("<=>") ? "<=>" : s.includes("|") ? "|" : null;
  if (!sep2) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Matching item #${index + 1} must follow "LEFT_PROMPT | RIGHT_MATCH" (or "Left Term <=> Right Match").`
    );
  }
  const parts = s.split(sep2);
  const left = parts[0].trim();
  const right = parts.slice(1).join(sep2).trim();
  if (!left || !right) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Matching item #${index + 1} must follow "LEFT_PROMPT | RIGHT_MATCH" (or "Left Term <=> Right Match").`
    );
  }
  return { left, right };
}
function parseSequenceItem(raw) {
  const parts = String(raw).split("|").map((p) => p.trim());
  return { label: parts[0] || String(raw).trim(), solution: parts[1] || void 0 };
}
function parseVennItem(raw, index) {
  const parts = String(raw).split("|").map((p) => p.trim());
  if (parts.length < 2) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Venn item #${index + 1} must follow "left|both|right | text".`
    );
  }
  const zoneRaw = parts[0].toLowerCase();
  const zone = zoneRaw === "left" || zoneRaw === "a" ? "left" : zoneRaw === "right" || zoneRaw === "b" ? "right" : zoneRaw === "both" || zoneRaw === "overlap" ? "both" : null;
  if (!zone) {
    throw new PlateCompileError(
      "PLATES_INVALID_SPEC",
      `Venn item #${index + 1} zone must be left, right, or both.`
    );
  }
  return { zone, text: parts.slice(1).join(" | ") };
}
function assertTitle(title) {
  const t = String(title ?? "").trim();
  if (t.length < 1 || t.length > 140) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "title must be 1..140 characters.");
  }
  return t;
}
function assertChartType(v) {
  const ok = ["bar", "horizontal-bar", "stacked-bar", "line"];
  if (typeof v !== "string" || !ok.includes(v)) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", `chartType must be one of ${ok.join(", ")}.`);
  }
  return v;
}
function assertFlowLayout(v) {
  const ok = ["linear", "layered", "cause-effect", "cycle", "matrix-2x2"];
  if (typeof v !== "string" || !ok.includes(v)) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", `layout must be one of ${ok.join(", ")}.`);
  }
  return v;
}
function assertExerciseVariant(v) {
  const ok = ["matching", "sequence-boxes", "venn-2", "word-bank"];
  if (typeof v !== "string" || !ok.includes(v)) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", `variant must be one of ${ok.join(", ")}.`);
  }
  return v;
}
function assertOrientation(v) {
  if (v === void 0 || v === null) return "auto";
  const ok = ["auto", "horizontal", "vertical"];
  if (typeof v !== "string" || !ok.includes(v)) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", `orientation must be auto|horizontal|vertical.`);
  }
  return v;
}
function assertDirection(v) {
  if (v === void 0 || v === null) return "LR";
  if (v !== "LR" && v !== "TB") {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "direction must be LR or TB.");
  }
  return v;
}

// src/core/renderers/_chrome.ts
function layoutChrome(widthPx, size, title, subtitle, caption) {
  const pad = canvasPad(size);
  const titleSize = size === "side" ? 13 : 15;
  const titleLines = wrapTextLines(title, widthPx - pad * 2, titleSize, { bold: true, maxLines: 3 });
  const subLines = subtitle ? wrapTextLines(subtitle, widthPx - pad * 2, 11.5, { maxLines: 3 }) : [];
  let y = pad + titleSize;
  const parts = [];
  for (const line of titleLines) {
    parts.push(textEl(pad, y, line, { size: titleSize, bold: true, fill: "#1C1917" }));
    y += titleSize + 4;
  }
  for (const line of subLines) {
    parts.push(textEl(pad, y, line, { size: 11.5, fill: "#57534E", font: "serif" }));
    y += 15;
  }
  const headerBottom = y + 6;
  const footerH = caption ? 22 : 8;
  return {
    widthPx,
    pad,
    titleSize,
    headerBottom,
    headerSvg: parts.join(""),
    footerH,
    measureFooter(yStart) {
      if (!caption) return { svg: "", heightPx: yStart + pad };
      const lines = wrapTextLines(caption, widthPx - pad * 2, 10, { maxLines: 2 });
      let fy = yStart + 14;
      const svg = lines.map((line) => {
        const el = textEl(pad, fy, line, { size: 10, fill: "#57534E", font: "serif" });
        fy += 12;
        return el;
      }).join("");
      return { svg, heightPx: fy + pad };
    }
  };
}

// src/core/renderers/chart.ts
function niceNum(range, round) {
  const exp = Math.floor(Math.log10(Math.max(range, Number.EPSILON)));
  const f = range / Math.pow(10, exp);
  let nf;
  if (round) {
    if (f < 1.5) nf = 1;
    else if (f < 3) nf = 2;
    else if (f < 7) nf = 5;
    else nf = 10;
  } else {
    if (f <= 1) nf = 1;
    else if (f <= 2) nf = 2;
    else if (f <= 5) nf = 5;
    else nf = 10;
  }
  return nf * Math.pow(10, exp);
}
function niceStep(span, targetTicks) {
  const rough = span / Math.max(targetTicks, 1);
  const exp = Math.floor(Math.log10(Math.max(rough, Number.EPSILON)));
  const base = Math.pow(10, exp);
  const candidates = [1, 2, 2.5, 5, 10].map((m) => m * base);
  let best = candidates[0];
  let bestDist = Infinity;
  for (const c of candidates) {
    const ticks = span / c;
    const dist = Math.abs(ticks - targetTicks);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  for (const c of [1, 2, 2.5, 5, 10].map((m) => m * base * 10).concat([1, 2, 2.5, 5, 10].map((m) => m * base * 0.1))) {
    if (c <= 0) continue;
    const ticks = span / c;
    const dist = Math.abs(ticks - targetTicks);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}
function computeNiceScale(minVal, maxVal, targetTicks = 5, opts) {
  let lo = minVal;
  let hi = maxVal;
  if (opts?.yMin !== void 0) lo = opts.yMin;
  if (opts?.yMax !== void 0) hi = opts.yMax;
  if (opts?.includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  } else if (opts?.padPct) {
    const span2 = hi - lo || 1;
    const pad = span2 * opts.padPct;
    lo -= pad;
    hi += pad;
  }
  if (lo === hi) {
    if (lo === 0) {
      lo = 0;
      hi = 10;
    } else {
      lo = lo - 1;
      hi = hi + 1;
    }
  }
  const span = niceNum(hi - lo, false);
  const step = niceStep(hi - lo || span, targetTicks);
  let domainMin = Math.floor(lo / step) * step;
  let domainMax = Math.ceil(hi / step) * step;
  if (opts?.includeZero) {
    domainMin = Math.min(domainMin, 0);
    domainMax = Math.max(domainMax, 0);
  }
  if (opts?.yMin !== void 0) domainMin = opts.yMin;
  if (opts?.yMax !== void 0) domainMax = opts.yMax;
  const ticks = [];
  const start = domainMin;
  const end = domainMax;
  const nSteps = Math.round((end - start) / step);
  for (let i = 0; i <= nSteps; i++) {
    const t = start + i * step;
    ticks.push(Number(t.toPrecision(12)));
  }
  if (ticks[ticks.length - 1] !== end && Math.abs(ticks[ticks.length - 1] - end) > step * 1e-6) {
    ticks.push(end);
  }
  return { domainMin, domainMax, ticks, step };
}
function formatNumber(n, unit) {
  let s;
  if (Number.isInteger(n)) s = String(n);
  else {
    s = String(Number(n.toPrecision(12)));
    if (s.includes("e") || s.includes("E")) s = n.toFixed(4).replace(/\.?0+$/, "");
  }
  if (s.includes(".")) {
    const cleaned = Number(s);
    s = String(cleaned);
  }
  return unit ? `${s}${unit}` : s;
}
function scaleY(v, domainMin, domainMax, top, bottom) {
  const t = (v - domainMin) / (domainMax - domainMin || 1);
  return bottom - t * (bottom - top);
}
function renderChart(spec) {
  const title = assertTitle(spec.title);
  const chartType = assertChartType(spec.chartType);
  const xLabels = [...spec.xLabels ?? []];
  if (xLabels.length < 1 || xLabels.length > 24 || xLabels.some((l) => !String(l).trim())) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "xLabels must contain 1..24 non-empty labels.");
  }
  const seriesRaw = spec.series ?? [];
  if (seriesRaw.length < 1 || seriesRaw.length > 4) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "series must contain 1..4 items.");
  }
  const series = seriesRaw.map((s, i) => parseChartSeries(s, i, xLabels.length, seriesRaw.length === 1));
  const size = spec.size ?? "full";
  const widthPx = canvasWidth(size);
  const chrome = layoutChrome(widthPx, size, title, spec.subtitle, spec.caption);
  const allVals = series.flatMap((s) => s.values);
  let minVal = Math.min(...allVals);
  let maxVal = Math.max(...allVals);
  const includeZero = chartType === "bar" || chartType === "horizontal-bar" || chartType === "stacked-bar" ? spec.yMin === void 0 && spec.yMax === void 0 : minVal >= 0 && minVal <= maxVal * 0.25;
  if (chartType === "stacked-bar") {
    const pos = xLabels.map(
      (_, i) => series.reduce((a, s) => a + Math.max(0, s.values[i]), 0)
    );
    const neg = xLabels.map(
      (_, i) => series.reduce((a, s) => a + Math.min(0, s.values[i]), 0)
    );
    minVal = Math.min(0, ...neg);
    maxVal = Math.max(0, ...pos);
  }
  const scale = computeNiceScale(minVal, maxVal, 5, {
    includeZero: includeZero || chartType !== "line",
    padPct: chartType === "line" && !includeZero ? 0.08 : void 0,
    yMin: spec.yMin,
    yMax: spec.yMax
  });
  const showValues = spec.showValues !== void 0 ? spec.showValues : xLabels.length * series.length <= 12;
  const pad = chrome.pad;
  const legendH = series.length > 1 || (series[0]?.name ?? "") !== "" ? 22 : 0;
  let plotTop = chrome.headerBottom + legendH + 4;
  const yLabelW = spec.yLabel ? 16 : 0;
  const parts = [chrome.headerSvg];
  if (legendH > 0) {
    let lx = pad;
    const ly = chrome.headerBottom + 12;
    series.forEach((s, i) => {
      const st = SERIES_STYLES[i];
      parts.push(`<rect x="${lx}" y="${ly - 8}" width="12" height="10" fill="${st.barFill}" stroke="#1C1917" stroke-width="0.8"/>`);
      const label = s.name || st.name;
      parts.push(textEl(lx + 16, ly, label, { size: 10, fill: "#1C1917" }));
      lx += 16 + measureTextPx(label, 10) + 14;
    });
  }
  if (chartType === "horizontal-bar") {
    return renderHorizontalBar({
      spec: { ...spec, title },
      series,
      xLabels,
      scale,
      chrome,
      parts,
      plotTop,
      showValues,
      widthPx,
      size,
      chartType
    });
  }
  const tickLabelW = Math.max(
    ...scale.ticks.map((t) => measureTextPx(formatNumber(t, spec.unit), 9)),
    24
  );
  const plotLeft = pad + yLabelW + tickLabelW + 8;
  let rotateX = false;
  const slotW = (widthPx - plotLeft - pad) / xLabels.length;
  for (const lab of xLabels) {
    if (measureTextPx(lab, 9) > slotW - 4) {
      rotateX = true;
      break;
    }
  }
  const xLabelH = rotateX ? 52 : 28;
  const footReserve = chrome.footerH + 4;
  const plotBottomGuess = plotTop + Math.max(160, size === "side" ? 140 : 200);
  const plotRight = widthPx - pad;
  const plotBottom = plotBottomGuess;
  const plotTopY = plotTop;
  const plotH = plotBottom - plotTopY;
  for (const tick of scale.ticks) {
    const y = scaleY(tick, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(y)}" x2="${round2(plotRight)}" y2="${round2(y)}" stroke="#E3DCD0" stroke-width="1"/>`
    );
    parts.push(
      textEl(plotLeft - 6, y + 3, formatNumber(tick, spec.unit), {
        size: 9,
        fill: "#57534E",
        anchor: "end"
      })
    );
  }
  if (scale.domainMin <= 0 && scale.domainMax >= 0) {
    const z = scaleY(0, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(z)}" x2="${round2(plotRight)}" y2="${round2(z)}" stroke="#1C1917" stroke-width="1.2"/>`
    );
  }
  parts.push(
    `<rect x="${round2(plotLeft)}" y="${round2(plotTopY)}" width="${round2(plotRight - plotLeft)}" height="${round2(plotH)}" fill="none" stroke="#78716C" stroke-width="1"/>`
  );
  if (spec.yLabel) {
    parts.push(
      `<text x="${pad + 10}" y="${round2((plotTopY + plotBottom) / 2)}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="10" fill="#57534E" text-anchor="middle" transform="rotate(-90 ${pad + 10} ${(plotTopY + plotBottom) / 2})">${escapeXml(spec.yLabel)}</text>`
    );
  }
  const zeroY = scaleY(0, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
  const catW = (plotRight - plotLeft) / xLabels.length;
  if (chartType === "bar") {
    const groupW = catW * 0.72;
    const barW = groupW / series.length;
    xLabels.forEach((_, ci) => {
      const cx = plotLeft + catW * ci + catW / 2;
      series.forEach((s, si) => {
        const v = s.values[ci];
        const y = scaleY(v, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
        const top = Math.min(y, zeroY);
        const h = Math.abs(y - zeroY) || 1;
        const x = cx - groupW / 2 + si * barW;
        const st = SERIES_STYLES[si];
        const fill = series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill;
        parts.push(
          `<rect x="${round2(x)}" y="${round2(top)}" width="${round2(barW - 1)}" height="${round2(h)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`
        );
        if (showValues) {
          parts.push(
            textEl(x + (barW - 1) / 2, top - 3, formatNumber(v, spec.unit), {
              size: 8,
              fill: "#1C1917",
              anchor: "middle"
            })
          );
        }
      });
    });
  } else if (chartType === "stacked-bar") {
    xLabels.forEach((_, ci) => {
      let posBase = 0;
      let negBase = 0;
      const cx = plotLeft + catW * ci + catW / 2;
      const barW = catW * 0.55;
      series.forEach((s, si) => {
        const v = s.values[ci];
        const st = SERIES_STYLES[si];
        const fill = series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill;
        if (v >= 0) {
          const y0 = scaleY(posBase, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
          const y1 = scaleY(posBase + v, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
          parts.push(
            `<rect x="${round2(cx - barW / 2)}" y="${round2(y1)}" width="${round2(barW)}" height="${round2(Math.abs(y0 - y1) || 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`
          );
          posBase += v;
        } else {
          const y0 = scaleY(negBase, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
          const y1 = scaleY(negBase + v, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
          parts.push(
            `<rect x="${round2(cx - barW / 2)}" y="${round2(y0)}" width="${round2(barW)}" height="${round2(Math.abs(y1 - y0) || 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`
          );
          negBase += v;
        }
      });
    });
  } else {
    series.forEach((s, si) => {
      const st = SERIES_STYLES[si];
      const pts = s.values.map((v, ci) => {
        const x = plotLeft + catW * ci + catW / 2;
        const y = scaleY(v, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
        return { x, y, v };
      });
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${round2(p.x)} ${round2(p.y)}`).join(" ");
      parts.push(
        `<path d="${d}" fill="none" stroke="${st.hex}" stroke-width="1.8"` + (st.dasharray ? ` stroke-dasharray="${st.dasharray}"` : "") + `/>`
      );
      for (const p of pts) {
        parts.push(markerAt(p.x, p.y, st.marker, st.hex));
        if (showValues) {
          parts.push(
            textEl(p.x, p.y - 8, formatNumber(p.v, spec.unit), {
              size: 8,
              fill: "#1C1917",
              anchor: "middle"
            })
          );
        }
      }
    });
  }
  if (spec.goalValue !== void 0 && Number.isFinite(spec.goalValue)) {
    const gy = scaleY(spec.goalValue, scale.domainMin, scale.domainMax, plotTopY, plotBottom);
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(gy)}" x2="${round2(plotRight)}" y2="${round2(gy)}" stroke="#B3402A" stroke-width="1.4" stroke-dasharray="5,4"/>`
    );
    if (spec.goalLabel) {
      parts.push(
        textEl(plotRight - 4, gy - 4, spec.goalLabel, {
          size: 9,
          fill: "#B3402A",
          anchor: "end"
        })
      );
    }
  }
  xLabels.forEach((lab, ci) => {
    const x = plotLeft + catW * ci + catW / 2;
    if (rotateX) {
      const lines = wrapTextLines(lab, 80, 9, { maxLines: 2 });
      parts.push(
        `<text x="${round2(x)}" y="${round2(plotBottom + 12)}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="9" fill="#57534E" text-anchor="end" transform="rotate(-30 ${round2(x)} ${round2(plotBottom + 12)})">${escapeXml(lines.join(" "))}</text>`
      );
    } else {
      const lines = wrapTextLines(lab, catW - 2, 9, { maxLines: 2 });
      let ly = plotBottom + 14;
      for (const line of lines) {
        parts.push(textEl(x, ly, line, { size: 9, fill: "#57534E", anchor: "middle" }));
        ly += 11;
      }
    }
  });
  const contentBottom = plotBottom + xLabelH;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const defs = hatchPatternDefs(series.length);
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: title, body, defs });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title, size, kind: "chart" };
}
function markerAt(x, y, marker, hex) {
  if (marker === "circle") {
    return `<circle cx="${round2(x)}" cy="${round2(y)}" r="4" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`;
  }
  if (marker === "square") {
    return `<rect x="${round2(x - 3.5)}" y="${round2(y - 3.5)}" width="7" height="7" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`;
  }
  if (marker === "diamond") {
    const r2 = 4.5;
    return `<path d="M ${round2(x)} ${round2(y - r2)} L ${round2(x + r2)} ${round2(y)} L ${round2(x)} ${round2(y + r2)} L ${round2(x - r2)} ${round2(y)} Z" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`;
  }
  const r = 5;
  return `<path d="M ${round2(x)} ${round2(y - r)} L ${round2(x + r)} ${round2(y + r * 0.7)} L ${round2(x - r)} ${round2(y + r * 0.7)} Z" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`;
}
function renderHorizontalBar(ctx) {
  const { spec, series, xLabels, scale, chrome, parts, showValues, widthPx, size } = ctx;
  const pad = chrome.pad;
  const labelW = Math.min(
    120,
    Math.max(...xLabels.map((l) => measureTextPx(l, 10)), 40)
  );
  const plotLeft = pad + labelW + 8;
  const plotRight = widthPx - pad;
  const rowH = 22;
  const plotTop = ctx.plotTop;
  const plotBottom = plotTop + xLabels.length * rowH + 8;
  const plotW = plotRight - plotLeft;
  for (const tick of scale.ticks) {
    const x = plotLeft + (tick - scale.domainMin) / (scale.domainMax - scale.domainMin || 1) * plotW;
    parts.push(
      `<line x1="${round2(x)}" y1="${round2(plotTop)}" x2="${round2(x)}" y2="${round2(plotBottom)}" stroke="#E3DCD0" stroke-width="1"/>`
    );
    parts.push(
      textEl(x, plotBottom + 12, formatNumber(tick, spec.unit), {
        size: 9,
        fill: "#57534E",
        anchor: "middle"
      })
    );
  }
  const zeroX = plotLeft + (0 - scale.domainMin) / (scale.domainMax - scale.domainMin || 1) * plotW;
  if (scale.domainMin <= 0 && scale.domainMax >= 0) {
    parts.push(
      `<line x1="${round2(zeroX)}" y1="${round2(plotTop)}" x2="${round2(zeroX)}" y2="${round2(plotBottom)}" stroke="#1C1917" stroke-width="1.2"/>`
    );
  }
  xLabels.forEach((lab, ci) => {
    const cy = plotTop + rowH * ci + rowH / 2;
    parts.push(textEl(plotLeft - 6, cy + 3, lab, { size: 10, fill: "#1C1917", anchor: "end" }));
    const groupH = rowH * 0.6;
    const barH = groupH / series.length;
    series.forEach((s, si) => {
      const v = s.values[ci];
      const x1 = zeroX;
      const x2 = plotLeft + (v - scale.domainMin) / (scale.domainMax - scale.domainMin || 1) * plotW;
      const left = Math.min(x1, x2);
      const w = Math.abs(x2 - x1) || 1;
      const y = cy - groupH / 2 + si * barH;
      const st = SERIES_STYLES[si];
      const fill = series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill;
      parts.push(
        `<rect x="${round2(left)}" y="${round2(y)}" width="${round2(w)}" height="${round2(barH - 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`
      );
      if (showValues) {
        parts.push(
          textEl(Math.max(x1, x2) + 4, y + barH - 3, formatNumber(v, spec.unit), {
            size: 8,
            fill: "#1C1917"
          })
        );
      }
    });
  });
  const contentBottom = plotBottom + 24;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const defs = hatchPatternDefs(series.length);
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs
  });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "chart" };
}

// src/core/renderers/exercise.ts
function renderExercise(spec) {
  const title = assertTitle(spec.title);
  const variant = assertExerciseVariant(spec.variant);
  const size = spec.size ?? "full";
  const widthPx = canvasWidth(size);
  const chrome = layoutChrome(widthPx, size, title, void 0, spec.caption);
  const parts = [chrome.headerSvg];
  let y = chrome.headerBottom;
  const isCompact = spec.density === "compact";
  if (spec.instruction) {
    const lines = wrapTextLines(spec.instruction, widthPx - chrome.pad * 2, 11, { maxLines: 3 });
    for (const line of lines) {
      parts.push(
        textEl(chrome.pad, y + 12, line, {
          size: 11,
          fill: "#57534E",
          font: "serif",
          italic: true
        })
      );
      y += isCompact ? 13 : 15;
    }
    y += isCompact ? 4 : 6;
  }
  const resolved = { ...spec, title };
  if (variant === "matching") {
    return finish(renderMatching(resolved, chrome, parts, y, widthPx, size));
  }
  if (variant === "sequence-boxes") {
    return finish(renderSequence(resolved, chrome, parts, y, widthPx, size));
  }
  if (variant === "venn-2") {
    return finish(renderVenn(resolved, chrome, parts, y, widthPx, size));
  }
  return finish(renderWordBank(resolved, chrome, parts, y, widthPx, size));
}
function finish(r) {
  assertSafeSvgMarkup(r.svg);
  return r;
}
function renderMatching(spec, chrome, parts, startY, widthPx, size) {
  const itemsRaw = spec.items ?? [];
  if (itemsRaw.length < 2 || itemsRaw.length > 10) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "matching items must contain 2..10 entries.");
  }
  const items = itemsRaw.map((r, i) => parseMatchingItem(r, i));
  const pad = chrome.pad;
  const gutter = size === "side" ? 48 : 136;
  const colW = (widthPx - pad * 2 - gutter) / 2;
  const seed = spec.seedKey ?? spec.title;
  const rightItems = items.map((it, i) => ({ ...it, idx: i }));
  const shuffled = spec.shuffle === false ? rightItems.slice() : seededShuffle(rightItems, seed);
  const rightPos = /* @__PURE__ */ new Map();
  shuffled.forEach((it, pos) => rightPos.set(it.idx, pos));
  const isCompact = spec.density === "compact";
  let y = startY;
  const leftBoxes = [];
  const rightBoxes = [];
  const rowGap = isCompact ? 6 : 10;
  const minBoxH = isCompact ? 28 : 36;
  const lineStep = isCompact ? 12 : 14;
  const padStep = isCompact ? 8 : 12;
  for (let i = 0; i < items.length; i++) {
    const left = items[i];
    const leftLines = wrapTextLines(`${i + 1}. ${left.left}`, colW - 16, 11, { maxLines: 3 });
    const h = Math.max(minBoxH, padStep + leftLines.length * lineStep);
    const x = pad;
    parts.push(
      `<rect x="${x}" y="${y}" width="${colW}" height="${h}" rx="5" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.2"/>`
    );
    let ty = y + (isCompact ? 14 : 16);
    for (const line of leftLines) {
      parts.push(textEl(x + 8, ty, line, { size: 11, fill: "#1C1917" }));
      ty += lineStep;
    }
    const cy = y + h / 2;
    parts.push(`<circle cx="${x + colW}" cy="${cy}" r="4.5" fill="#1C1917"/>`);
    leftBoxes.push({ x, y, h, cy });
    y += h + rowGap;
  }
  let ry = startY;
  for (let i = 0; i < shuffled.length; i++) {
    const it = shuffled[i];
    const letter = String.fromCharCode(65 + i);
    const lines = wrapTextLines(`${letter}. ${it.right}`, colW - 16, 11, { maxLines: 3 });
    const h = Math.max(minBoxH, padStep + lines.length * lineStep);
    const x = pad + colW + gutter;
    parts.push(
      `<rect x="${x}" y="${ry}" width="${colW}" height="${h}" rx="5" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.2"/>`
    );
    let ty = ry + (isCompact ? 14 : 16);
    for (const line of lines) {
      parts.push(textEl(x + 8, ty, line, { size: 11, fill: "#1C1917" }));
      ty += lineStep;
    }
    const cy = ry + h / 2;
    parts.push(`<circle cx="${x}" cy="${cy}" r="4.5" fill="#1C1917"/>`);
    rightBoxes.push({ x, y: ry, h, cy, origIdx: it.idx });
    ry += h + rowGap;
  }
  if (spec.showSolution) {
    for (let i = 0; i < leftBoxes.length; i++) {
      const L = leftBoxes[i];
      const rPos = rightPos.get(i);
      const R = rightBoxes[rPos];
      const x1 = pad + colW;
      const x2 = R.x;
      const mx = (x1 + x2) / 2;
      parts.push(
        `<path d="M ${round2(x1)} ${round2(L.cy)} C ${round2(mx)} ${round2(L.cy)}, ${round2(mx)} ${round2(R.cy)}, ${round2(x2)} ${round2(R.cy)}" fill="none" stroke="#3D6B4F" stroke-width="1.6"/>`
      );
    }
  }
  const contentBottom = Math.max(y, ry) + 4;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs()
  });
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "exercise" };
}
function renderSequence(spec, chrome, parts, startY, widthPx, size) {
  const itemsRaw = spec.items ?? [];
  if (itemsRaw.length < 2 || itemsRaw.length > 8) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "sequence-boxes items must contain 2..8 entries.");
  }
  const isCompact = spec.density === "compact";
  const items = itemsRaw.map(parseSequenceItem);
  const writeLines = Math.min(4, Math.max(1, spec.writeLines ?? 2));
  const pad = chrome.pad;
  const perRow = size === "side" ? 1 : 2;
  const gap = 28;
  const boxW = (widthPx - pad * 2 - (perRow - 1) * gap) / perRow;
  const lineGap = isCompact ? 20 : 26;
  const boxH = (isCompact ? 22 : 28) + writeLines * lineGap + (isCompact ? 6 : 8);
  let y = startY;
  let i = 0;
  while (i < items.length) {
    const row = items.slice(i, i + perRow);
    let rowBoxH = boxH;
    const rowMeta = row.map((it, j) => {
      const num2 = i + j + 1;
      const labelLines = wrapTextLines(`${num2}. ${it.label}`, boxW - 20, 11, {
        bold: true,
        maxLines: 3
      });
      const labelBlock = Math.max(isCompact ? 15 : 18, labelLines.length * (isCompact ? 12 : 14));
      const h = Math.max(boxH, (isCompact ? 8 : 10) + labelBlock + writeLines * lineGap + (isCompact ? 6 : 8));
      rowBoxH = Math.max(rowBoxH, h);
      return { it, num: num2, labelLines, h };
    });
    for (let j = 0; j < rowMeta.length; j++) {
      const meta = rowMeta[j];
      const x = pad + j * (boxW + gap);
      const h = rowBoxH;
      parts.push(
        `<rect x="${x}" y="${y}" width="${boxW}" height="${h}" rx="6" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.3"/>`
      );
      let ty = y + 16;
      for (const line of meta.labelLines) {
        parts.push(textEl(x + 10, ty, line, { size: 11, bold: true, fill: "#1C1917" }));
        ty += 14;
      }
      const rulesStart = Math.max(ty + 4, y + 28);
      for (let li = 0; li < writeLines; li++) {
        const ly = rulesStart + li * lineGap;
        parts.push(
          `<line x1="${x + 10}" y1="${ly}" x2="${x + boxW - 10}" y2="${ly}" stroke="#CFC6B8" stroke-width="1"/>`
        );
      }
      if (spec.showSolution && meta.it.solution) {
        const solLines = wrapTextLines(meta.it.solution, boxW - 20, 11, { maxLines: writeLines });
        solLines.forEach((line, li) => {
          parts.push(
            textEl(x + 12, rulesStart - 4 + li * lineGap, line, { size: 11, fill: "#3D6B4F" })
          );
        });
      }
      if (j < rowMeta.length - 1) {
        const ax = x + boxW;
        const ay = y + h / 2;
        parts.push(
          `<line x1="${ax}" y1="${ay}" x2="${ax + gap}" y2="${ay}" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"/>`
        );
      }
    }
    if (i + perRow < items.length && perRow === 1) {
      const midX = pad + boxW / 2;
      parts.push(
        `<line x1="${midX}" y1="${y + rowBoxH}" x2="${midX}" y2="${y + rowBoxH + 20}" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"/>`
      );
    }
    y += rowBoxH + (perRow === 1 ? isCompact ? 20 : 28 : isCompact ? 14 : 20);
    i += perRow;
  }
  const foot = chrome.measureFooter(y);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs()
  });
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "exercise" };
}
function renderVenn(spec, chrome, parts, startY, widthPx, size) {
  const isCompact = spec.density === "compact";
  const pad = chrome.pad;
  const titles = spec.columnTitles ?? ["Group A", "Group B", "Both"];
  const leftTitle = titles[0] ?? "Group A";
  const rightTitle = titles[1] ?? "Group B";
  const bothTitle = titles[2] ?? "Both";
  const items = (spec.items ?? []).map((r, i) => parseVennItem(r, i));
  const showItems = items.length > 0 && (spec.showSolution !== false || items.length > 0);
  const useBaselines = items.length === 0 || spec.showSolution === false;
  let y = startY;
  parts.push(textEl(pad, y + 10, leftTitle, { size: 10, fill: "#57534E" }));
  parts.push(
    textEl(widthPx - pad, y + 10, rightTitle, { size: 10, fill: "#57534E", anchor: "end" })
  );
  y += isCompact ? 14 : 18;
  if (size === "side") {
    const r = isCompact ? 46 : 55;
    const cx = widthPx / 2;
    const cy1 = y + r + 4;
    const cy2 = cy1 + r * 1.35;
    parts.push(
      `<circle cx="${cx}" cy="${cy1}" r="${r}" fill="#EEF4F9" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`
    );
    parts.push(
      `<circle cx="${cx}" cy="${cy2}" r="${r}" fill="#FDF3F1" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`
    );
    if (useBaselines) {
      for (let i = 0; i < 3; i++) {
        parts.push(
          `<line x1="${cx - 40}" y1="${cy1 - 10 + i * 14}" x2="${cx + 40}" y2="${cy1 - 10 + i * 14}" stroke="#CFC6B8"/>`
        );
        parts.push(
          `<line x1="${cx - 40}" y1="${cy2 - 10 + i * 14}" x2="${cx + 40}" y2="${cy2 - 10 + i * 14}" stroke="#CFC6B8"/>`
        );
      }
    } else if (showItems) {
      const left = items.filter((it) => it.zone === "left");
      const right = items.filter((it) => it.zone === "right");
      const both = items.filter((it) => it.zone === "both");
      left.forEach((it, i) => {
        const lines = wrapTextLines(`\u2022 ${it.text}`, r * 1.4, 9, { maxLines: 2 });
        lines.forEach((line, li) => {
          parts.push(textEl(cx, cy1 - 20 + i * 18 + li * 11, line, { size: 9, fill: "#1C1917", anchor: "middle" }));
        });
      });
      both.forEach((it, i) => {
        const lines = wrapTextLines(`\u2022 ${it.text}`, r * 1.2, 9, { maxLines: 2 });
        lines.forEach((line, li) => {
          parts.push(
            textEl(cx, (cy1 + cy2) / 2 - 6 + i * 14 + li * 11, line, {
              size: 9,
              fill: "#1C1917",
              anchor: "middle"
            })
          );
        });
      });
      right.forEach((it, i) => {
        const lines = wrapTextLines(`\u2022 ${it.text}`, r * 1.4, 9, { maxLines: 2 });
        lines.forEach((line, li) => {
          parts.push(textEl(cx, cy2 - 20 + i * 18 + li * 11, line, { size: 9, fill: "#1C1917", anchor: "middle" }));
        });
      });
    }
    const contentBottom2 = cy2 + r + (isCompact ? 8 : 12);
    const foot2 = chrome.measureFooter(contentBottom2);
    const heightPx2 = Math.max(80, Math.ceil(foot2.heightPx));
    const body2 = bgRect(widthPx, heightPx2) + parts.join("") + foot2.svg;
    const svg2 = buildSvgRoot({ widthPx, heightPx: heightPx2, ariaLabel: spec.title, body: body2 });
    return { svg: svg2, widthPx, heightPx: heightPx2, title: spec.title, size, kind: "exercise" };
  }
  const rx = 165;
  const ry = isCompact ? 90 : 112;
  const cy = y + ry + (isCompact ? 6 : 10);
  const cxLeft = 235;
  const cxRight = 445;
  parts.push(
    `<ellipse cx="${cxLeft}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#EEF4F9" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`
  );
  parts.push(
    `<ellipse cx="${cxRight}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FDF3F1" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`
  );
  parts.push(
    textEl(widthPx / 2, cy - ry + (isCompact ? 20 : 24), bothTitle, {
      size: 10,
      fill: "#57534E",
      anchor: "middle"
    })
  );
  if (useBaselines) {
    const outerStep = isCompact ? 16 : 20;
    const innerStep = isCompact ? 15 : 18;
    for (let i = 0; i < 4; i++) {
      const lyOuter = cy - (isCompact ? 22 : 28) + i * outerStep;
      const lyInner = cy - (isCompact ? 16 : 20) + i * innerStep;
      parts.push(`<line x1="95" y1="${lyOuter}" x2="240" y2="${lyOuter}" stroke="#CFC6B8"/>`);
      parts.push(`<line x1="440" y1="${lyOuter}" x2="585" y2="${lyOuter}" stroke="#CFC6B8"/>`);
      parts.push(`<line x1="288" y1="${lyInner}" x2="392" y2="${lyInner}" stroke="#CFC6B8"/>`);
    }
  } else if (showItems) {
    const left = items.filter((it) => it.zone === "left");
    const right = items.filter((it) => it.zone === "right");
    const both = items.filter((it) => it.zone === "both");
    const itemStep = isCompact ? 14 : 16;
    left.forEach((it, i) => {
      parts.push(textEl(95, cy - 34 + i * itemStep, `\u2022 ${it.text}`, { size: 10, fill: "#1C1917" }));
    });
    right.forEach((it, i) => {
      parts.push(textEl(440, cy - 34 + i * itemStep, `\u2022 ${it.text}`, { size: 10, fill: "#1C1917" }));
    });
    both.forEach((it, i) => {
      parts.push(
        textEl(widthPx / 2, cy - 12 + i * itemStep, `\u2022 ${it.text}`, {
          size: 10,
          fill: "#1C1917",
          anchor: "middle"
        })
      );
    });
  }
  const contentBottom = cy + ry + (isCompact ? 10 : 16);
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body });
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "exercise" };
}
function renderWordBank(spec, chrome, parts, startY, widthPx, size) {
  const isCompact = spec.density === "compact";
  const itemsRaw = spec.items ?? [];
  if (itemsRaw.length < 2 || itemsRaw.length > 24) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "word-bank items must contain 2..24 terms.");
  }
  const seed = spec.seedKey ?? spec.title;
  const terms = spec.shuffle === false ? itemsRaw.map(String) : seededShuffle(itemsRaw.map(String), seed);
  const pad = chrome.pad;
  const innerW = widthPx - pad * 2;
  const maxChipW = Math.max(48, innerW - 24);
  let x = pad + 12;
  let y = startY + (isCompact ? 13 : 16);
  const rowH = isCompact ? 23 : 28;
  const chipSvgs = [];
  for (const term of terms) {
    const labelLines = wrapTextLines(term, maxChipW - 28, 11, { maxLines: 2 });
    const label = labelLines.join(" ");
    const textW = measureTextPx(label, 11);
    const tw = Math.min(maxChipW, textW + 28);
    if (x + tw > pad + innerW - 12) {
      x = pad + 12;
      y += rowH;
    }
    chipSvgs.push(
      `<rect x="${x}" y="${y - 14}" width="${round2(tw)}" height="22" rx="6" fill="#FFFFFF" stroke="#1C1917" stroke-width="1"/>`
    );
    chipSvgs.push(
      `<rect x="${round2(x + 6)}" y="${round2(y - 8)}" width="9" height="9" fill="none" stroke="#1C1917" stroke-width="1.2"/>`
    );
    chipSvgs.push(textEl(x + 20, y + 2, label, { size: 11, fill: "#1C1917" }));
    x += tw + 8;
  }
  const boxTop = startY;
  const boxBottom = y + (isCompact ? 14 : 20);
  parts.push(
    `<rect x="${pad}" y="${boxTop}" width="${innerW}" height="${boxBottom - boxTop}" rx="6" fill="#FAF7F2" stroke="#1C1917" stroke-width="1.2"/>`
  );
  parts.push(
    `<rect x="${pad + 3}" y="${boxTop + 3}" width="${innerW - 6}" height="${boxBottom - boxTop - 6}" rx="4" fill="none" stroke="#E3DCD0" stroke-width="1"/>`
  );
  parts.push(...chipSvgs);
  const foot = chrome.measureFooter(boxBottom + 8);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body });
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "exercise" };
}

// src/core/renderers/flow.ts
function measureNode(n, maxW) {
  const padX = 10;
  const labelLines = wrapTextLines(n.label, maxW - padX * 2, 11, { bold: true, maxLines: 3 });
  const subLines = n.sublabel ? wrapTextLines(n.sublabel, maxW - padX * 2, 9, { maxLines: 2 }) : [];
  const textW = Math.max(
    ...labelLines.map((l) => measureTextPx(l, 11, true)),
    ...subLines.map((l) => measureTextPx(l, 9)),
    36
  );
  const w = Math.min(maxW, Math.max(72, textW + padX * 2));
  const h = 10 + labelLines.length * 14 + subLines.length * 11 + 10;
  return { w, h, labelLines, subLines };
}
function drawNode(box, labelLines, subLines) {
  const ts = toneStyle(box.tone);
  const parts = [];
  parts.push(
    `<rect x="${round2(box.x)}" y="${round2(box.y)}" width="${round2(box.w)}" height="${round2(box.h)}" rx="6" fill="${ts.fill}" stroke="${ts.border}" stroke-width="${ts.strokeWidth}"` + (ts.dasharray ? ` stroke-dasharray="${ts.dasharray}"` : "") + `/>`
  );
  let ty = box.y + 16;
  for (const line of labelLines) {
    parts.push(textEl(box.x + box.w / 2, ty, line, { size: 11, bold: true, fill: "#1C1917", anchor: "middle" }));
    ty += 14;
  }
  for (const line of subLines) {
    parts.push(textEl(box.x + box.w / 2, ty, line, { size: 9, fill: "#57534E", anchor: "middle" }));
    ty += 11;
  }
  return parts.join("");
}
function sCurve(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2;
  return `M ${round2(x1)} ${round2(y1)} C ${round2(mx)} ${round2(y1)}, ${round2(mx)} ${round2(y2)}, ${round2(x2)} ${round2(y2)}`;
}
function sCurveV(x1, y1, x2, y2) {
  const my = (y1 + y2) / 2;
  return `M ${round2(x1)} ${round2(y1)} C ${round2(x1)} ${round2(my)}, ${round2(x2)} ${round2(my)}, ${round2(x2)} ${round2(y2)}`;
}
function edgePath(d, label, dashed, midX, midY, bidirectional = false) {
  let s = `<path d="${d}" fill="none" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"` + (bidirectional ? ` marker-start="url(#plt-arrow)"` : "") + (dashed ? ` stroke-dasharray="5,4"` : "") + `/>`;
  if (label && midX !== void 0 && midY !== void 0) {
    const tw = measureTextPx(label, 9) + 10;
    s += `<rect x="${round2(midX - tw / 2)}" y="${round2(midY - 8)}" width="${round2(tw)}" height="14" rx="4" fill="#FAF7F2" stroke="#E3DCD0"/>` + textEl(midX, midY + 3, label, { size: 9, fill: "#1C1917", anchor: "middle" });
  }
  return s;
}
function topologicalRanks(nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const indeg = new Map(ids.map((id) => [id, 0]));
  const outs = new Map(ids.map((id) => [id, []]));
  for (const e of edges) {
    if (e.kind === "bidirectional") continue;
    outs.get(e.fromId).push(e.toId);
    indeg.set(e.toId, (indeg.get(e.toId) ?? 0) + 1);
  }
  const rank = /* @__PURE__ */ new Map();
  const q = ids.filter((id) => (indeg.get(id) ?? 0) === 0);
  for (const id of q) rank.set(id, 0);
  let visited = 0;
  const queue = q.slice();
  while (queue.length) {
    const u = queue.shift();
    visited++;
    const ru = rank.get(u) ?? 0;
    for (const v of outs.get(u) ?? []) {
      const next = Math.max(rank.get(v) ?? 0, ru + 1);
      rank.set(v, next);
      indeg.set(v, (indeg.get(v) ?? 0) - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }
  if (visited < ids.length) {
    throw new PlateCompileError(
      "PLATES_FLOW_CYCLE",
      'Cycle detected in layered diagram; set layout="cycle" for feedback loops.'
    );
  }
  for (const id of ids) if (!rank.has(id)) rank.set(id, 0);
  return rank;
}
function barycenterOrder(nodes, edges, ranks) {
  const byRank = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    const r = ranks.get(n.id) ?? 0;
    if (!byRank.has(r)) byRank.set(r, []);
    byRank.get(r).push(n.id);
  }
  const order = /* @__PURE__ */ new Map();
  for (const [, ids] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) {
    ids.forEach((id, i) => order.set(id, i));
  }
  const preds = /* @__PURE__ */ new Map();
  for (const n of nodes) preds.set(n.id, []);
  for (const e of edges) {
    if ((ranks.get(e.toId) ?? 0) === (ranks.get(e.fromId) ?? 0) + 1) {
      preds.get(e.toId).push(e.fromId);
    }
  }
  for (const [r, ids] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) {
    if (r === 0) continue;
    ids.sort((a, b) => {
      const pa = preds.get(a);
      const pb = preds.get(b);
      const ba = pa.length ? pa.reduce((s, id) => s + (order.get(id) ?? 0), 0) / pa.length : order.get(a);
      const bb = pb.length ? pb.reduce((s, id) => s + (order.get(id) ?? 0), 0) / pb.length : order.get(b);
      if (ba !== bb) return ba - bb;
      return (order.get(a) ?? 0) - (order.get(b) ?? 0);
    });
    ids.forEach((id, i) => order.set(id, i));
  }
  return order;
}
function renderFlow(spec) {
  const title = assertTitle(spec.title);
  const layout = assertFlowLayout(spec.layout);
  let direction = assertDirection(spec.direction);
  const size = spec.size ?? "full";
  if (size === "side" && (layout === "linear" || layout === "layered")) direction = "TB";
  const nodesRaw = spec.nodes ?? [];
  if (nodesRaw.length < 2 || nodesRaw.length > 16) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "flow nodes must contain 2..16 items.");
  }
  const referencedEndpoints = /* @__PURE__ */ new Set();
  for (const rawEdge of spec.edges ?? []) {
    const pair = extractFlowEdgeEndpoints(rawEdge);
    if (pair) {
      referencedEndpoints.add(pair[0]);
      referencedEndpoints.add(pair[1]);
    }
  }
  const positionalRe = /^(?:\d+|n\d+|node\d+)$/i;
  const allEdgesPositional = referencedEndpoints.size > 0 && [...referencedEndpoints].every((ep) => positionalRe.test(ep));
  const seen = /* @__PURE__ */ new Set();
  const nodes = nodesRaw.map((raw, i) => {
    const parts = String(raw).split("|").map((p) => p.trim());
    const first = parts[0] ?? "";
    const hasExplicitId = parts.length >= 2 && (referencedEndpoints.has(first) || !/\s/.test(first) && !(allEdgesPositional && !positionalRe.test(first)));
    return parseFlowNode(raw, i, seen, { hasExplicitId });
  });
  const aliasMap = /* @__PURE__ */ new Map();
  nodes.forEach((n, idx) => {
    aliasMap.set(n.id, n.id);
    const num2 = idx + 1;
    for (const alias of [String(num2), `n${num2}`, `node${num2}`]) {
      if (!seen.has(alias) && !aliasMap.has(alias)) {
        aliasMap.set(alias, n.id);
      }
    }
    if (!seen.has(n.label) && !aliasMap.has(n.label)) {
      aliasMap.set(n.label, n.id);
    }
  });
  let edges;
  if (spec.edges && spec.edges.length > 0) {
    if (spec.edges.length > 24) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "flow edges must contain 0..24 items.");
    }
    edges = spec.edges.map((e) => parseFlowEdge(e, seen, aliasMap));
  } else if (layout === "linear" || layout === "cycle") {
    edges = nodes.map((n, i) => ({
      fromId: n.id,
      toId: nodes[(i + 1) % nodes.length].id,
      kind: "forward",
      label: void 0
    }));
    if (layout === "linear") edges = edges.slice(0, -1);
  } else if (layout === "cause-effect") {
    const center = nodes[0];
    const rest = nodes.slice(1);
    const mid = Math.ceil(rest.length / 2);
    edges = [
      ...rest.slice(0, mid).map((n) => ({
        fromId: n.id,
        toId: center.id,
        kind: "forward",
        label: void 0
      })),
      ...rest.slice(mid).map((n) => ({
        fromId: center.id,
        toId: n.id,
        kind: "forward",
        label: void 0
      }))
    ];
  } else {
    edges = [];
  }
  const widthPx = canvasWidth(size);
  const chrome = layoutChrome(widthPx, size, title, spec.subtitle, spec.caption);
  if (layout === "layered") {
    if (nodes.length > 12) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "layered layout supports 2..12 nodes.");
    }
    return renderLayered({ ...spec, title }, nodes, edges, direction, chrome, widthPx, size);
  }
  if (layout === "cause-effect") {
    if (nodes.length < 3 || nodes.length > 11) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "cause-effect layout supports 3..11 nodes.");
    }
    return renderCauseEffect({ ...spec, title }, nodes, edges, chrome, widthPx, size);
  }
  if (layout === "cycle") {
    if (nodes.length < 3 || nodes.length > 6) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "cycle layout supports 3..6 nodes.");
    }
    return renderCycle({ ...spec, title }, nodes, edges, chrome, widthPx, size);
  }
  if (layout === "matrix-2x2") {
    if (nodes.length !== 4) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "matrix-2x2 requires exactly 4 nodes.");
    }
    return renderMatrix({ ...spec, title }, nodes, chrome, widthPx, size);
  }
  return renderLinear({ ...spec, title }, nodes, edges, direction, chrome, widthPx, size);
}
function renderLinear(spec, nodes, edges, direction, chrome, widthPx, size) {
  const pad = chrome.pad;
  const maxNodeW = direction === "TB" || size === "side" ? widthPx - pad * 2 : 140;
  const measured = nodes.map((n) => ({ n, ...measureNode(n, maxNodeW) }));
  const parts = [chrome.headerSvg];
  const boxes = [];
  if (direction === "TB" || size === "side") {
    let y2 = chrome.headerBottom;
    for (const m of measured) {
      const x = pad + (widthPx - pad * 2 - m.w) / 2;
      boxes.push({
        id: m.n.id,
        label: m.n.label,
        sublabel: m.n.sublabel,
        tone: m.n.tone,
        x,
        y: y2,
        w: m.w,
        h: m.h,
        rank: 0,
        order: 0
      });
      parts.push(drawNode(boxes[boxes.length - 1], m.labelLines, m.subLines));
      y2 += m.h + 32;
    }
    for (let i2 = 0; i2 < boxes.length - 1; i2++) {
      const a = boxes[i2];
      const b = boxes[i2 + 1];
      const x = a.x + a.w / 2;
      const e = edges[i2];
      parts.push(
        edgePath(
          `M ${round2(x)} ${round2(a.y + a.h)} L ${round2(x)} ${round2(b.y)}`,
          e?.label,
          e?.kind === "dashed",
          x,
          (a.y + a.h + b.y) / 2,
          e?.kind === "bidirectional"
        )
      );
    }
    const foot2 = chrome.measureFooter(y2);
    const heightPx2 = Math.max(80, Math.ceil(foot2.heightPx));
    const body2 = bgRect(widthPx, heightPx2) + parts.join("") + foot2.svg;
    const svg2 = buildSvgRoot({ widthPx, heightPx: heightPx2, ariaLabel: spec.title, body: body2, defs: arrowMarkerDefs() });
    assertSafeSvgMarkup(svg2);
    return { svg: svg2, widthPx, heightPx: heightPx2, title: spec.title, size, kind: "flow" };
  }
  const perRow = 4;
  const alley = 48;
  let y = chrome.headerBottom;
  let i = 0;
  let edgeIdx = 0;
  while (i < measured.length) {
    const row = measured.slice(i, i + perRow);
    const rowH = Math.max(...row.map((m) => m.h));
    const totalW = row.reduce((s, m) => s + m.w, 0) + alley * (row.length - 1);
    let x = pad + Math.max(0, (widthPx - pad * 2 - totalW) / 2);
    const rowBoxes = [];
    for (const m of row) {
      const box = {
        id: m.n.id,
        label: m.n.label,
        sublabel: m.n.sublabel,
        tone: m.n.tone,
        x,
        y,
        w: m.w,
        h: m.h,
        rank: 0,
        order: 0
      };
      boxes.push(box);
      rowBoxes.push(box);
      parts.push(drawNode(box, m.labelLines, m.subLines));
      x += m.w + alley;
    }
    for (let j = 0; j < rowBoxes.length - 1; j++) {
      const a = rowBoxes[j];
      const b = rowBoxes[j + 1];
      const yMid = a.y + a.h / 2;
      const e = edges[edgeIdx++];
      parts.push(
        edgePath(
          `M ${round2(a.x + a.w)} ${round2(yMid)} L ${round2(b.x)} ${round2(yMid)}`,
          e?.label,
          e?.kind === "dashed",
          (a.x + a.w + b.x) / 2,
          yMid,
          e?.kind === "bidirectional"
        )
      );
    }
    if (i + perRow < measured.length) {
      const last = rowBoxes[rowBoxes.length - 1];
      const turnX = last.x + last.w / 2;
      parts.push(
        edgePath(
          `M ${round2(turnX)} ${round2(last.y + last.h)} L ${round2(turnX)} ${round2(y + rowH + 20)}`,
          void 0,
          false
        )
      );
    }
    y += rowH + 40;
    i += perRow;
  }
  const foot = chrome.measureFooter(y);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "flow" };
}
function renderLayered(spec, nodes, edges, direction, chrome, widthPx, size) {
  const ranks = topologicalRanks(nodes, edges);
  const order = barycenterOrder(nodes, edges, ranks);
  const pad = chrome.pad;
  const alleyGap = direction === "LR" ? 68 : 52;
  const maxNodeW = direction === "LR" ? 130 : widthPx - pad * 2 - 20;
  const measured = new Map(
    nodes.map((n) => [n.id, { n, ...measureNode(n, maxNodeW) }])
  );
  const byRank = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    const r = ranks.get(n.id) ?? 0;
    if (!byRank.has(r)) byRank.set(r, []);
    byRank.get(r).push(n.id);
  }
  for (const [, ids] of byRank) {
    ids.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  }
  const rankKeys = [...byRank.keys()].sort((a, b) => a - b);
  const boxes = /* @__PURE__ */ new Map();
  const parts = [chrome.headerSvg];
  let contentBottom = chrome.headerBottom;
  const longSpanCount = edges.filter((e) => {
    const ra = ranks.get(e.fromId) ?? 0;
    const rb = ranks.get(e.toId) ?? 0;
    return rb > ra + 1;
  }).length;
  const topLaneH = longSpanCount > 0 ? 22 + longSpanCount * 10 : 0;
  if (direction === "LR") {
    let x = pad;
    const nodeStartY = chrome.headerBottom + 8 + topLaneH;
    for (const r of rankKeys) {
      const ids = byRank.get(r);
      const colW = Math.max(...ids.map((id) => measured.get(id).w));
      let y = nodeStartY;
      for (const id of ids) {
        const m = measured.get(id);
        const box = {
          id,
          label: m.n.label,
          sublabel: m.n.sublabel,
          tone: m.n.tone,
          x,
          y,
          w: m.w,
          h: m.h,
          rank: r,
          order: order.get(id) ?? 0
        };
        boxes.set(id, box);
        parts.push(drawNode(box, m.labelLines, m.subLines));
        contentBottom = Math.max(contentBottom, y + m.h);
        y += m.h + 16;
      }
      x += colW + alleyGap;
    }
    const outCount = /* @__PURE__ */ new Map();
    for (const e of edges) outCount.set(e.fromId, (outCount.get(e.fromId) ?? 0) + 1);
    const outIdx = /* @__PURE__ */ new Map();
    let bypassLaneY = nodeStartY - 18;
    for (const e of edges) {
      const a = boxes.get(e.fromId);
      const b = boxes.get(e.toId);
      const oi = outIdx.get(e.fromId) ?? 0;
      outIdx.set(e.fromId, oi + 1);
      const stagger = (oi - ((outCount.get(e.fromId) ?? 1) - 1) / 2) * 6;
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 2 + stagger;
      const x2 = b.x;
      const y2 = b.y + b.h / 2;
      const bi = e.kind === "bidirectional";
      if (b.rank === a.rank + 1) {
        const d = sCurve(x1, y1, x2, y2);
        const mx = (x1 + x2) / 2;
        parts.push(edgePath(d, e.label, e.kind === "dashed", mx, (y1 + y2) / 2, bi));
      } else if (b.rank > a.rank + 1) {
        const topPortY = a.y;
        const laneY = Math.max(chrome.headerBottom + 6, bypassLaneY);
        bypassLaneY -= 10;
        const d = `M ${round2(x1)} ${round2(topPortY)} C ${round2(x1)} ${round2(laneY)}, ${round2(x2)} ${round2(laneY)}, ${round2(x2)} ${round2(b.y)}`;
        parts.push(edgePath(d, e.label, e.kind === "dashed", (x1 + x2) / 2, laneY, bi));
        contentBottom = Math.max(contentBottom, a.y + a.h);
      } else {
        const d = sCurve(x1, y1, x2, y2);
        parts.push(edgePath(d, e.label, e.kind === "dashed", (x1 + x2) / 2, (y1 + y2) / 2, bi));
      }
    }
  } else {
    let y = chrome.headerBottom + topLaneH;
    for (const r of rankKeys) {
      const ids = byRank.get(r);
      const rowH = Math.max(...ids.map((id) => measured.get(id).h));
      const totalW = ids.reduce((s, id) => s + measured.get(id).w, 0) + 16 * (ids.length - 1);
      let x = pad + Math.max(0, (widthPx - pad * 2 - totalW) / 2);
      for (const id of ids) {
        const m = measured.get(id);
        const box = {
          id,
          label: m.n.label,
          sublabel: m.n.sublabel,
          tone: m.n.tone,
          x,
          y,
          w: m.w,
          h: m.h,
          rank: r,
          order: order.get(id) ?? 0
        };
        boxes.set(id, box);
        parts.push(drawNode(box, m.labelLines, m.subLines));
        x += m.w + 16;
      }
      contentBottom = y + rowH;
      y += rowH + alleyGap;
    }
    for (const e of edges) {
      const a = boxes.get(e.fromId);
      const b = boxes.get(e.toId);
      const x1 = a.x + a.w / 2;
      const y1 = a.y + a.h;
      const x2 = b.x + b.w / 2;
      const y2 = b.y;
      const d = sCurveV(x1, y1, x2, y2);
      parts.push(
        edgePath(
          d,
          e.label,
          e.kind === "dashed",
          (x1 + x2) / 2,
          (y1 + y2) / 2,
          e.kind === "bidirectional"
        )
      );
    }
  }
  const foot = chrome.measureFooter(contentBottom + 12);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "flow" };
}
function renderCauseEffect(spec, nodes, edges, chrome, widthPx, size) {
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  const outdeg = new Map(nodes.map((n) => [n.id, 0]));
  for (const e of edges) {
    indeg.set(e.toId, (indeg.get(e.toId) ?? 0) + 1);
    outdeg.set(e.fromId, (outdeg.get(e.fromId) ?? 0) + 1);
  }
  let center = nodes.find((n) => (indeg.get(n.id) ?? 0) > 0 && (outdeg.get(n.id) ?? 0) > 0) ?? nodes[0];
  const causes = nodes.filter(
    (n) => n.id !== center.id && edges.some((e) => e.toId === center.id && e.fromId === n.id)
  );
  const effects = nodes.filter(
    (n) => n.id !== center.id && edges.some((e) => e.fromId === center.id && e.toId === n.id)
  );
  for (const n of nodes) {
    if (n.id === center.id) continue;
    if (!causes.includes(n) && !effects.includes(n)) {
      if (causes.length <= effects.length) causes.push(n);
      else effects.push(n);
    }
  }
  const pad = chrome.pad;
  const colW = (widthPx - pad * 2 - 40) / 3;
  const parts = [chrome.headerSvg];
  const axis = spec.axisLabels ?? ["Causes", "Focus", "Effects"];
  const headers = [axis[0] ?? "Causes", axis[1] ?? "Focus", axis[2] ?? "Effects"];
  let y = chrome.headerBottom;
  headers.forEach((h, i) => {
    parts.push(
      textEl(pad + colW * i + colW / 2 + i * 20, y + 10, h, {
        size: 10,
        fill: "#57534E",
        anchor: "middle"
      })
    );
  });
  y += 22;
  const measure = (n) => measureNode(n, colW - 8);
  const causeBoxes = [];
  const effectBoxes = [];
  let cy = y;
  for (const n of causes) {
    const m = measure(n);
    const box = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x: pad,
      y: cy,
      w: m.w,
      h: m.h,
      rank: 0,
      order: 0
    };
    causeBoxes.push(box);
    parts.push(drawNode(box, m.labelLines, m.subLines));
    cy += m.h + 12;
  }
  let ey = y;
  for (const n of effects) {
    const m = measure(n);
    const box = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x: pad + (colW + 20) * 2,
      y: ey,
      w: m.w,
      h: m.h,
      rank: 2,
      order: 0
    };
    effectBoxes.push(box);
    parts.push(drawNode(box, m.labelLines, m.subLines));
    ey += m.h + 12;
  }
  const cm = measure(center);
  const centerY = y + Math.max(0, (Math.max(cy, ey) - y - cm.h) / 2);
  const cBox = {
    id: center.id,
    label: center.label,
    sublabel: center.sublabel,
    tone: center.tone,
    x: pad + colW + 20,
    y: centerY,
    w: cm.w,
    h: cm.h,
    rank: 1,
    order: 0
  };
  parts.push(drawNode(cBox, cm.labelLines, cm.subLines));
  for (const a of causeBoxes) {
    const d = sCurve(a.x + a.w, a.y + a.h / 2, cBox.x, cBox.y + cBox.h / 2);
    parts.push(edgePath(d, void 0, false));
  }
  for (const b of effectBoxes) {
    const d = sCurve(cBox.x + cBox.w, cBox.y + cBox.h / 2, b.x, b.y + b.h / 2);
    parts.push(edgePath(d, void 0, false));
  }
  const contentBottom = Math.max(cy, ey, centerY + cm.h) + 8;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "flow" };
}
function renderCycle(spec, nodes, edges, chrome, widthPx, size) {
  const pad = chrome.pad;
  const cx = widthPx / 2;
  const measured = nodes.map((n) => ({ n, ...measureNode(n, 120) }));
  const maxH = Math.max(...measured.map((m) => m.h));
  const maxW = Math.max(...measured.map((m) => m.w));
  const rx = Math.min((widthPx - pad * 2) / 2 - maxW / 2 - 8, size === "side" ? 70 : 180);
  const ry = Math.max(70, maxH + 40);
  const startY = chrome.headerBottom + ry + maxH / 2 + 8;
  const parts = [chrome.headerSvg];
  const boxes = [];
  const N = nodes.length;
  for (let i = 0; i < N; i++) {
    const angle = -Math.PI / 2 + i * 2 * Math.PI / N;
    const m = measured[i];
    const x = cx + rx * Math.cos(angle) - m.w / 2;
    const y = startY + ry * Math.sin(angle) - m.h / 2;
    const box = {
      id: m.n.id,
      label: m.n.label,
      sublabel: m.n.sublabel,
      tone: m.n.tone,
      x,
      y,
      w: m.w,
      h: m.h,
      rank: 0,
      order: i
    };
    boxes.push(box);
    parts.push(drawNode(box, m.labelLines, m.subLines));
  }
  for (let i = 0; i < N; i++) {
    const a = boxes[i];
    const b = boxes[(i + 1) % N];
    const x1 = a.x + a.w / 2;
    const y1 = a.y + a.h / 2;
    const x2 = b.x + b.w / 2;
    const y2 = b.y + b.h / 2;
    const mx = (x1 + x2) / 2 - cx;
    const my = (y1 + y2) / 2 - startY;
    const mag = Math.hypot(mx, my) || 1;
    const bow = 28;
    const qx = (x1 + x2) / 2 + mx / mag * bow;
    const qy = (y1 + y2) / 2 + my / mag * bow;
    const ax = a.x + a.w / 2 + (x2 - x1) / mag * (a.w / 2);
    const ay = a.y + a.h / 2 + (y2 - y1) / mag * (a.h / 2);
    const bx = b.x + b.w / 2 - (x2 - x1) / mag * (b.w / 2);
    const by = b.y + b.h / 2 - (y2 - y1) / mag * (b.h / 2);
    const e = edges.find((ed) => ed.fromId === a.id && ed.toId === b.id);
    parts.push(
      edgePath(
        `M ${round2(ax)} ${round2(ay)} Q ${round2(qx)} ${round2(qy)} ${round2(bx)} ${round2(by)}`,
        e?.label,
        e?.kind === "dashed",
        qx,
        qy,
        e?.kind === "bidirectional"
      )
    );
  }
  const contentBottom = startY + ry + maxH / 2 + 16;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "flow" };
}
function renderMatrix(spec, nodes, chrome, widthPx, size) {
  const pad = chrome.pad;
  const axis = spec.axisLabels ?? [];
  const parts = [chrome.headerSvg];
  let y = chrome.headerBottom;
  const gridW = widthPx - pad * 2;
  const cellW = gridW / 2;
  const cellH = size === "side" ? 70 : 90;
  if (axis.length >= 2) {
    if (axis.length >= 4) {
      parts.push(textEl(pad + cellW / 2, y + 10, axis[0], { size: 9, fill: "#57534E", anchor: "middle" }));
      parts.push(textEl(pad + cellW + cellW / 2, y + 10, axis[1], { size: 9, fill: "#57534E", anchor: "middle" }));
      parts.push(textEl(pad - 2, y + 20 + cellH / 2, axis[2], { size: 9, fill: "#57534E", anchor: "end" }));
      parts.push(textEl(pad - 2, y + 20 + cellH + cellH / 2, axis[3], { size: 9, fill: "#57534E", anchor: "end" }));
    } else {
      parts.push(textEl(pad + gridW / 2, y + 10, axis[0], { size: 9, fill: "#57534E", anchor: "middle" }));
      parts.push(
        `<text x="${pad - 2}" y="${y + 20 + cellH}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="9" fill="#57534E" text-anchor="middle" transform="rotate(-90 ${pad - 2} ${y + 20 + cellH})">${escapeXml(axis[1])}</text>`
      );
    }
    y += 18;
  }
  const positions = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ];
  parts.push(
    `<rect x="${pad}" y="${y}" width="${gridW}" height="${cellH * 2}" fill="none" stroke="#1C1917" stroke-width="1.4"/>`
  );
  parts.push(
    `<line x1="${pad + cellW}" y1="${y}" x2="${pad + cellW}" y2="${y + cellH * 2}" stroke="#1C1917" stroke-width="1"/>`
  );
  parts.push(
    `<line x1="${pad}" y1="${y + cellH}" x2="${pad + gridW}" y2="${y + cellH}" stroke="#1C1917" stroke-width="1"/>`
  );
  nodes.forEach((n, i) => {
    const [cx, cy] = positions[i];
    const m = measureNode(n, cellW - 16);
    const x = pad + cx * cellW + (cellW - m.w) / 2;
    const yy = y + cy * cellH + (cellH - m.h) / 2;
    const box = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x,
      y: yy,
      w: m.w,
      h: m.h,
      rank: 0,
      order: i
    };
    parts.push(drawNode(box, m.labelLines, m.subLines));
  });
  const contentBottom = y + cellH * 2 + 8;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "flow" };
}

// src/core/renderers/timeline.ts
function resolveOrientation(spec, events) {
  const size = spec.size ?? "full";
  if (size === "side") return "vertical";
  const ori = assertOrientation(spec.orientation);
  if (ori === "horizontal") return "horizontal";
  if (ori === "vertical") return "vertical";
  if (size === "full" && events.length <= 6 && events.every((e) => (e.detail?.length ?? 0) <= 90)) {
    return "horizontal";
  }
  return "vertical";
}
var HIGHLIGHT_BORDER = "#3D6B4F";
var HIGHLIGHT_HEADER_TINT = "#EFF6F1";
var HIGHLIGHT_STROKE = 1.75;
var HIGHLIGHT_DOT_R = 7.5;
function renderCard(x, y, w, ev, titleSize) {
  const ts = toneStyle(ev.tone);
  const highlighted = !!ev.highlight;
  const border = highlighted ? HIGHLIGHT_BORDER : ts.border;
  const strokeWidth = highlighted ? HIGHLIGHT_STROKE : ts.strokeWidth;
  const fill = highlighted ? HIGHLIGHT_HEADER_TINT : ts.fill;
  const padX = 8;
  const dateLines = wrapTextLines(ev.date, w - padX * 2, 10, { bold: true, maxLines: 1 });
  const titleLines = wrapTextLines(ev.title, w - padX * 2, titleSize, { bold: true, maxLines: 3 });
  const detailLines = ev.detail ? wrapTextLines(ev.detail, w - padX * 2, 10, { maxLines: 4 }) : [];
  let innerH = 8 + 14 + titleLines.length * (titleSize + 3) + detailLines.length * 12 + 8;
  innerH = Math.max(innerH, 40);
  const parts = [];
  parts.push(
    `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(w)}" height="${round2(innerH)}" rx="5" fill="${fill}" stroke="${border}" stroke-width="${strokeWidth}"` + (!highlighted && ts.dasharray ? ` stroke-dasharray="${ts.dasharray}"` : "") + `/>`
  );
  if (highlighted) {
    parts.push(
      `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(w)}" height="22" rx="4" fill="${HIGHLIGHT_HEADER_TINT}" opacity="0.95"/>`
    );
  }
  let ty = y + 16;
  for (const line of dateLines) {
    parts.push(textEl(x + padX, ty, line, { size: 10, bold: true, fill: "#1C1917", font: "mono" }));
    ty += 14;
  }
  for (const line of titleLines) {
    parts.push(textEl(x + padX, ty, line, { size: titleSize, bold: true, fill: "#1C1917" }));
    ty += titleSize + 3;
  }
  for (const line of detailLines) {
    parts.push(textEl(x + padX, ty, line, { size: 10, fill: "#57534E" }));
    ty += 12;
  }
  return { svg: parts.join(""), h: innerH };
}
function renderNodeDot(cx, cy, ev) {
  if (ev.highlight) {
    return `<circle cx="${round2(cx)}" cy="${round2(cy)}" r="${HIGHLIGHT_DOT_R}" fill="${HIGHLIGHT_BORDER}" stroke="${HIGHLIGHT_BORDER}" stroke-width="1.5"/>`;
  }
  const ts = toneStyle(ev.tone);
  return `<circle cx="${round2(cx)}" cy="${round2(cy)}" r="5.5" fill="${ts.fill}" stroke="${ts.border}" stroke-width="1.5"/>`;
}
function renderHorizontal(spec, events, eras) {
  const size = spec.size ?? "full";
  const widthPx = canvasWidth(size);
  const chrome = layoutChrome(widthPx, size, spec.title, spec.subtitle, spec.caption);
  const N = events.length;
  const margin = chrome.pad;
  const cardW = Math.min(196, Math.floor((640 - 16) / Math.ceil(N / 2)) - 12);
  const usable = widthPx - margin * 2 - cardW;
  const xs = [];
  for (let i = 0; i < N; i++) {
    xs.push(margin + cardW / 2 + (N === 1 ? usable / 2 : usable * i / (N - 1)));
  }
  const cardTitleSize = 11;
  const measured = events.map((ev) => {
    const r = renderCard(0, 0, cardW, ev, cardTitleSize);
    return r.h;
  });
  let topCardMaxH = 0;
  let botCardMaxH = 0;
  for (let i = 0; i < N; i++) {
    if (i % 2 === 0) topCardMaxH = Math.max(topCardMaxH, measured[i]);
    else botCardMaxH = Math.max(botCardMaxH, measured[i]);
  }
  const stemLen = 22;
  const spineY = chrome.headerBottom + topCardMaxH + stemLen;
  const parts = [chrome.headerSvg];
  for (const era of eras) {
    const si = resolveEraIndex(era.start, events);
    const ei = resolveEraIndex(era.end, events);
    if (si < 0 || ei < 0) continue;
    const x1 = xs[Math.min(si, ei)] - cardW / 2;
    const x2 = xs[Math.max(si, ei)] + cardW / 2;
    parts.push(
      `<rect x="${round2(x1)}" y="${round2(spineY - 10)}" width="${round2(x2 - x1)}" height="20" rx="4" fill="#F3EDE2" opacity="0.85"/>`
    );
    parts.push(
      textEl((x1 + x2) / 2, spineY - 14, era.label, {
        size: 9,
        fill: "#57534E",
        anchor: "middle"
      })
    );
  }
  const spineX0 = xs[0];
  const spineX1 = xs[N - 1];
  parts.push(
    `<line x1="${round2(spineX0)}" y1="${round2(spineY)}" x2="${round2(spineX1)}" y2="${round2(spineY)}" stroke="#1C1917" stroke-width="1.6" marker-end="url(#plt-arrow)"/>`
  );
  for (let i = 0; i < N; i++) {
    const x = xs[i];
    const top = i % 2 === 0;
    const cardY = top ? spineY - stemLen - measured[i] : spineY + stemLen;
    const cardX = x - cardW / 2;
    const stemY1 = top ? cardY + measured[i] : spineY;
    const stemY2 = top ? spineY : cardY;
    parts.push(
      `<line x1="${round2(x)}" y1="${round2(stemY1)}" x2="${round2(x)}" y2="${round2(stemY2)}" stroke="#1C1917" stroke-width="1.2"/>`
    );
    parts.push(renderNodeDot(x, spineY, events[i]));
    const card = renderCard(cardX, cardY, cardW, events[i], cardTitleSize);
    parts.push(card.svg);
  }
  const contentBottom = spineY + stemLen + botCardMaxH + 8;
  const foot = chrome.measureFooter(contentBottom);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs()
  });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "timeline" };
}
function resolveEraIndex(token, events) {
  const asNum = Number(token);
  if (Number.isInteger(asNum) && asNum >= 0 && asNum < events.length) return asNum;
  const byDate = events.findIndex((e) => e.date === token);
  return byDate;
}
function renderVertical(spec, events, eras) {
  const size = spec.size ?? "full";
  const widthPx = canvasWidth(size);
  const chrome = layoutChrome(widthPx, size, spec.title, spec.subtitle, spec.caption);
  const pad = chrome.pad;
  const dateColW = size === "full" ? 108 : 64;
  const spineX = pad + dateColW + 14;
  const cardX = spineX + 16;
  const cardW = widthPx - cardX - pad;
  const titleSize = size === "side" ? 11 : 12;
  const parts = [chrome.headerSvg];
  let y = chrome.headerBottom;
  const gap = 10;
  const cardHeights = [];
  const cardYs = [];
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const card = renderCard(cardX, y, cardW, ev, titleSize);
    cardHeights.push(card.h);
    cardYs.push(y);
    const dateLines = wrapTextLines(ev.date, dateColW - 4, 10, { bold: true, maxLines: 2 });
    let dy = y + 14;
    for (const line of dateLines) {
      parts.push(textEl(spineX - 12, dy, line, { size: 10, bold: true, fill: "#1C1917", anchor: "end", font: "mono" }));
      dy += 12;
    }
    parts.push(renderNodeDot(spineX, y + 10, ev));
    parts.push(
      `<line x1="${round2(spineX)}" y1="${round2(y + 10)}" x2="${round2(cardX)}" y2="${round2(y + 10)}" stroke="#1C1917" stroke-width="1"/>`
    );
    parts.push(card.svg);
    y += card.h + gap;
  }
  if (events.length > 0) {
    const y0 = cardYs[0] + 10;
    const y1 = cardYs[cardYs.length - 1] + 10;
    parts.push(
      `<line x1="${round2(spineX)}" y1="${round2(y0)}" x2="${round2(spineX)}" y2="${round2(y1)}" stroke="#1C1917" stroke-width="1.6"/>`
    );
  }
  void eras;
  const foot = chrome.measureFooter(y);
  const heightPx = Math.max(80, Math.ceil(foot.heightPx));
  const body = bgRect(widthPx, heightPx) + parts.join("") + foot.svg;
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs()
  });
  assertSafeSvgMarkup(svg);
  return { svg, widthPx, heightPx, title: spec.title, size, kind: "timeline" };
}
function renderTimeline(spec) {
  const title = assertTitle(spec.title);
  const eventsRaw = spec.events;
  if (!Array.isArray(eventsRaw) || eventsRaw.length < 2 || eventsRaw.length > 16) {
    throw new PlateCompileError("PLATES_INVALID_SPEC", "timeline events must contain 2..16 items.");
  }
  const events = eventsRaw.map((e, i) => parseTimelineEvent(e, i));
  const eras = (spec.eraBands ?? []).slice(0, 6).map(parseEraBand);
  const resolved = { ...spec, title };
  const orientation = resolveOrientation(resolved, events);
  return orientation === "horizontal" ? renderHorizontal(resolved, events, eras) : renderVertical(resolved, events, eras);
}

// src/core/compile.ts
function compilePlate(spec) {
  switch (spec.kind) {
    case "timeline":
      return renderTimeline(spec);
    case "chart":
      return renderChart(spec);
    case "flow":
      return renderFlow(spec);
    case "exercise":
      return renderExercise(spec);
    default: {
      const _exhaustive = spec;
      void _exhaustive;
      throw new PlateCompileError("PLATES_INVALID_SPEC", "Unknown plate kind.");
    }
  }
}

// src/core/store.ts
import { createHash, randomBytes } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
function generatePlateId() {
  return `plt-${randomBytes(4).toString("hex")}`;
}
function sha256Hex(buf) {
  return createHash("sha256").update(buf).digest("hex");
}
function atomicWriteFileSync(target, data) {
  const dir = path.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`;
  fs.writeFileSync(tmp, data);
  const fd = fs.openSync(tmp, "r+");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, target);
}
var PlateStore = class {
  cwd;
  rootDir;
  svgDir;
  indexPath;
  config;
  constructor(cwd, rawConfig = {}) {
    this.cwd = path.resolve(cwd);
    this.rootDir = path.join(this.cwd, ".dsh", "plates");
    this.svgDir = path.join(this.rootDir, "svg");
    this.indexPath = path.join(this.rootDir, "index.json");
    this.config = resolvePlatesConfig(rawConfig);
  }
  ensureDirs() {
    fs.mkdirSync(this.svgDir, { recursive: true });
  }
  readIndex() {
    this.ensureDirs();
    if (!fs.existsSync(this.indexPath)) return { version: 1, plates: {} };
    try {
      const raw = JSON.parse(fs.readFileSync(this.indexPath, "utf8"));
      if (!raw || raw.version !== 1 || typeof raw.plates !== "object") {
        return { version: 1, plates: {} };
      }
      return raw;
    } catch {
      return { version: 1, plates: {} };
    }
  }
  writeIndex(index) {
    atomicWriteFileSync(this.indexPath, JSON.stringify(index, null, 2) + "\n");
  }
  svgPath(id) {
    return path.join(this.svgDir, `${id}.svg`);
  }
  list() {
    const index = this.readIndex();
    return Object.values(index.plates).sort(
      (a, b) => a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0
    );
  }
  get(plateId) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    return this.readIndex().plates[plateId] ?? null;
  }
  readSvg(plateId) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    const p = this.svgPath(plateId);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p, "utf8");
  }
  upsertPlate(args) {
    let plateId = args.plateId;
    if (plateId !== void 0) {
      if (!PLATE_ID_RE.test(plateId)) {
        throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
      }
    } else {
      plateId = generatePlateId();
    }
    const compiled = compilePlate(args.spec);
    const svgBytes = Buffer.from(compiled.svg, "utf8");
    const bytesSha256 = sha256Hex(svgBytes);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const index = this.readIndex();
    const existing = index.plates[plateId];
    const createdAt = existing?.createdAt ?? now;
    let mountedIn = existing?.mountedIn ? [...existing.mountedIn] : [];
    atomicWriteFileSync(this.svgPath(plateId), svgBytes);
    const stageToGalley = args.stageToGalley !== false;
    let staged = null;
    const galley = args.galley;
    const targetPacketId = args.packetId ?? (args.sessionId && galley ? galley.getSessionPacketId(this.cwd, args.sessionId) : null);
    if (args.packetId && galley) {
      const pkt = galley.getStore(this.cwd).load(args.packetId);
      if (!pkt) {
        throw new PlateCompileError(
          "PLATES_PACKET_NOT_FOUND",
          `Galley packet "${args.packetId}" not found.`
        );
      }
    }
    if (stageToGalley && galley && targetPacketId) {
      staged = this.stageIntoPacket(galley, targetPacketId, plateId, compiled, bytesSha256, svgBytes, mountedIn);
      const link = staged ? {
        packetId: staged.packetId,
        assetId: staged.assetId,
        path: staged.path,
        mountedAt: now
      } : null;
      if (link) {
        const without = mountedIn.filter((m) => m.packetId !== link.packetId);
        mountedIn = [...without, link];
      }
    }
    if (existing && existing.mountedIn.length > 0 && galley) {
      const store = galley.getStore(this.cwd);
      const kept = [];
      for (const link of mountedIn) {
        if (staged && link.packetId === staged.packetId) {
          kept.push(link);
          continue;
        }
        const pkt = store.load(link.packetId);
        if (!pkt?.assets?.[link.assetId]) continue;
        store.addAsset?.(
          link.packetId,
          {
            id: link.assetId,
            path: `assets/${link.assetId}.svg`,
            bytesSha256,
            mimeType: "image/svg+xml",
            widthPx: compiled.widthPx,
            heightPx: compiled.heightPx
          },
          svgBytes,
          { bumpRev: true }
        );
        kept.push(link);
      }
      mountedIn = kept;
      if (staged) {
        const s = staged;
        if (!mountedIn.some((m) => m.packetId === s.packetId && m.assetId === s.assetId)) {
          mountedIn.push({
            packetId: s.packetId,
            assetId: s.assetId,
            path: s.path,
            mountedAt: now
          });
        }
      }
    }
    const record = {
      id: plateId,
      kind: compiled.kind,
      title: compiled.title,
      size: compiled.size,
      widthPx: compiled.widthPx,
      heightPx: compiled.heightPx,
      bytesSha256,
      spec: args.spec,
      createdAt,
      updatedAt: now,
      mountedIn
    };
    index.plates[plateId] = record;
    this.writeIndex(index);
    this.runHousekeeping({
      nowMs: Date.now(),
      galley,
      protectId: plateId
    });
    return { record, staged, svg: compiled.svg };
  }
  stageIntoPacket(galley, packetId, plateId, compiled, bytesSha256, svgBytes, mountedIn) {
    const store = galley.getStore(this.cwd);
    const packet = store.load(packetId);
    if (!packet) {
      throw new PlateCompileError("PLATES_PACKET_NOT_FOUND", `Galley packet "${packetId}" not found.`);
    }
    const existingLink = mountedIn.find((m) => m.packetId === packetId);
    let assetId = existingLink?.assetId;
    if (assetId && packet.assets[assetId]) {
    } else {
      let n = packet.nextAssetSeq ?? 1;
      while (`a${n}` in packet.assets) n++;
      if (Object.keys(packet.assets).length >= 20) {
        throw new PlateCompileError(
          "PLATES_GALLEY_ASSET_LIMIT",
          "Packet already holds the maximum 20 assets; delete or reuse an existing plateId."
        );
      }
      assetId = `a${n}`;
    }
    if (!store.addAsset) {
      throw new PlateCompileError("PLATES_INVALID_SPEC", "Galley store does not support addAsset.");
    }
    store.addAsset(
      packetId,
      {
        id: assetId,
        path: `assets/${assetId}.svg`,
        bytesSha256,
        mimeType: "image/svg+xml",
        widthPx: compiled.widthPx,
        heightPx: compiled.heightPx
      },
      svgBytes,
      { bumpRev: true }
    );
    void plateId;
    return { packetId, assetId, path: `assets/${assetId}.svg` };
  }
  stagePlate(plateId, opts) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    const index = this.readIndex();
    const record = index.plates[plateId];
    if (!record) throw new PlateCompileError("PLATES_NOT_FOUND", `Plate "${plateId}" not found.`);
    const galley = opts.galley;
    if (!galley) {
      throw new PlateCompileError("PLATES_PACKET_NOT_FOUND", "Galley is not mounted.");
    }
    const packetId = opts.packetId ?? (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null);
    if (!packetId) {
      throw new PlateCompileError("PLATES_PACKET_NOT_FOUND", "No target Galley packet.");
    }
    const svg = this.readSvg(plateId);
    if (!svg) throw new PlateCompileError("PLATES_NOT_FOUND", `SVG for "${plateId}" missing.`);
    const svgBytes = Buffer.from(svg, "utf8");
    const staged = this.stageIntoPacket(
      galley,
      packetId,
      plateId,
      record,
      record.bytesSha256,
      svgBytes,
      record.mountedIn
    );
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const without = record.mountedIn.filter((m) => m.packetId !== staged.packetId);
    const mountedIn = [
      ...without,
      {
        packetId: staged.packetId,
        assetId: staged.assetId,
        path: staged.path,
        mountedAt: now
      }
    ];
    index.plates[plateId] = { ...record, mountedIn, updatedAt: now };
    this.writeIndex(index);
    return staged;
  }
  async stageToGalley(plateId, opts) {
    if (!PLATE_ID_RE.test(plateId)) return null;
    const index = this.readIndex();
    const record = index.plates[plateId];
    if (!record) return null;
    const galley = opts.galley;
    if (!galley) return null;
    const packetId = opts.packetId ?? (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null);
    if (!packetId) return null;
    const svg = this.readSvg(plateId);
    if (!svg) return null;
    const svgBytes = Buffer.from(svg, "utf8");
    if (typeof galley.stageMedia === "function") {
      const existingLink = record.mountedIn.find((m) => m.packetId === packetId);
      const caption = record.spec.caption && record.spec.caption.trim() ? record.spec.caption.trim() : record.title;
      const mediaReceipt = await galley.stageMedia({
        cwd: this.cwd,
        sessionId: opts.sessionId,
        packetId,
        assetId: existingLink?.assetId,
        bytes: svgBytes,
        mimeType: "image/svg+xml",
        title: record.title,
        caption,
        slotMode: record.size === "side" ? "media-right" : "media-below",
        insertBlock: false,
        ...opts.actor ? { actor: opts.actor } : {}
      });
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const without = record.mountedIn.filter((m) => m.packetId !== mediaReceipt.packetId);
      const mountedIn = [
        ...without,
        {
          packetId: mediaReceipt.packetId,
          assetId: mediaReceipt.assetId,
          path: mediaReceipt.path,
          mountedAt: now
        }
      ];
      index.plates[plateId] = { ...record, mountedIn, updatedAt: now };
      this.writeIndex(index);
      return mediaReceipt;
    }
    const staged = this.stagePlate(plateId, opts);
    const slotMode = record.size === "side" ? "media-right" : "media-below";
    const recommendedSlot = {
      mode: slotMode,
      asset: { id: staged.assetId, path: staged.path, alt: record.title }
    };
    return {
      ok: true,
      packetId: staged.packetId,
      assetId: staged.assetId,
      path: staged.path,
      mimeType: "image/svg+xml",
      widthPx: record.widthPx,
      heightPx: record.heightPx,
      insertedBlockId: null,
      recommendedSlot,
      recommendedBlock: {
        type: "prose",
        body: record.spec.caption?.trim() || record.title,
        slot: recommendedSlot
      }
    };
  }
  async insertPlateIntoPacket(plateId, opts) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    const index = this.readIndex();
    const record = index.plates[plateId];
    if (!record) throw new PlateCompileError("PLATES_NOT_FOUND", `Plate "${plateId}" not found.`);
    const galley = opts.galley;
    if (!galley) {
      throw new PlateCompileError("PLATES_PACKET_NOT_FOUND", "Galley is not mounted.");
    }
    const packetId = opts.packetId ?? (opts.sessionId ? galley.getSessionPacketId(this.cwd, opts.sessionId) : null);
    if (!packetId) {
      throw new PlateCompileError("PLATES_PACKET_NOT_FOUND", "No target Galley packet.");
    }
    const svg = this.readSvg(plateId);
    if (!svg) throw new PlateCompileError("PLATES_NOT_FOUND", `SVG for "${plateId}" missing.`);
    const svgBytes = Buffer.from(svg, "utf8");
    if (typeof galley.stageMedia === "function") {
      const existingLink = record.mountedIn.find((m) => m.packetId === packetId);
      const caption = record.spec.caption && record.spec.caption.trim() ? record.spec.caption.trim() : record.title;
      const mediaReceipt = await galley.stageMedia({
        cwd: this.cwd,
        sessionId: opts.sessionId,
        packetId,
        assetId: existingLink?.assetId,
        bytes: svgBytes,
        mimeType: "image/svg+xml",
        title: record.title,
        caption,
        slotMode: record.size === "side" ? "media-right" : "media-below",
        insertBlock: true,
        sheetId: opts.sheetId,
        ...opts.actor ? { actor: opts.actor } : {}
      });
      const staged2 = {
        packetId: mediaReceipt.packetId,
        assetId: mediaReceipt.assetId,
        path: mediaReceipt.path
      };
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const without = record.mountedIn.filter((m) => m.packetId !== staged2.packetId);
      const mountedIn = [
        ...without,
        {
          packetId: staged2.packetId,
          assetId: staged2.assetId,
          path: staged2.path,
          mountedAt: now
        }
      ];
      index.plates[plateId] = { ...record, mountedIn, updatedAt: now };
      this.writeIndex(index);
      return { staged: staged2, insertedBlockId: mediaReceipt.insertedBlockId ?? null };
    }
    const staged = this.stagePlate(plateId, opts);
    return { staged, insertedBlockId: null };
  }
  insertPlateIntoGalley(plateId, opts) {
    return this.insertPlateIntoPacket(plateId, opts);
  }
  exportPlate(plateId, filename, opts) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    const record = this.get(plateId);
    if (!record) throw new PlateCompileError("PLATES_NOT_FOUND", `Plate "${plateId}" not found.`);
    const svg = this.readSvg(plateId);
    if (!svg) throw new PlateCompileError("PLATES_NOT_FOUND", `SVG for "${plateId}" missing.`);
    const rawSubdir = typeof opts?.exportSubdir === "string" ? opts.exportSubdir.trim() : "";
    if (rawSubdir && (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(rawSubdir) || rawSubdir.includes(".."))) {
      throw new PlateCompileError("PLATES_EXPORT_PATH", `Invalid exportSubdir "${rawSubdir}".`);
    }
    const baseExportDir = path.resolve(this.cwd, "plates-exports");
    const exportDir = rawSubdir ? path.join(baseExportDir, rawSubdir) : baseExportDir;
    fs.mkdirSync(exportDir, { recursive: true });
    const slug = filename?.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || `${record.title.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 48) || plateId}.svg`;
    const safeName = slug.endsWith(".svg") ? slug : `${slug}.svg`;
    const exportPath = path.resolve(exportDir, safeName);
    if (!exportPath.startsWith(baseExportDir + path.sep) && exportPath !== baseExportDir) {
      throw new PlateCompileError("PLATES_EXPORT_PATH", "Export path escapes plates-exports/.");
    }
    atomicWriteFileSync(exportPath, svg);
    return {
      ok: true,
      plateId,
      exportPath,
      relativePath: path.relative(this.cwd, exportPath).replace(/\\/g, "/"),
      bytesSha256: record.bytesSha256
    };
  }
  deletePlate(plateId, opts) {
    if (!PLATE_ID_RE.test(plateId)) {
      throw new PlateCompileError("PLATES_INVALID_ID", `Invalid plateId "${plateId}".`);
    }
    const index = this.readIndex();
    const record = index.plates[plateId];
    if (!record) throw new PlateCompileError("PLATES_NOT_FOUND", `Plate "${plateId}" not found.`);
    let keptReferencedAssets = 0;
    const galley = opts?.galley;
    if (galley) {
      const store = galley.getStore(this.cwd);
      for (const link of record.mountedIn) {
        const pkt = store.load(link.packetId);
        if (!pkt) continue;
        let referenced = false;
        for (const sheetId of pkt.sheetOrder) {
          const sheet = pkt.sheets[sheetId];
          if (!sheet) continue;
          for (const block of sheet.blocks) {
            if (block.slot?.asset?.id === link.assetId) {
              referenced = true;
              break;
            }
          }
          if (referenced) break;
        }
        if (referenced) {
          keptReferencedAssets++;
        } else {
          store.removeAsset?.(link.packetId, link.assetId);
        }
      }
    }
    delete index.plates[plateId];
    this.writeIndex(index);
    const svgP = this.svgPath(plateId);
    if (fs.existsSync(svgP)) fs.unlinkSync(svgP);
    return { ok: true, plateId, keptReferencedAssets };
  }
  runHousekeeping(opts) {
    const dryRun = opts?.dryRun === true;
    if (dryRun && !fs.existsSync(this.indexPath) && !fs.existsSync(this.svgDir)) {
      return { removedPlates: [], removedOrphanFiles: 0, prunedMountLinks: 0, dryRun: true };
    }
    const nowMs = opts?.nowMs ?? Date.now();
    const index = this.readIndex();
    const removedPlates = [];
    let prunedMountLinks = 0;
    if (opts?.galley) {
      const store = opts.galley.getStore(this.cwd);
      for (const id of Object.keys(index.plates)) {
        const rec = index.plates[id];
        const kept = rec.mountedIn.filter((link) => {
          const pkt = store.load(link.packetId);
          const ok = Boolean(pkt?.assets?.[link.assetId]);
          if (!ok) prunedMountLinks++;
          return ok;
        });
        if (kept.length !== rec.mountedIn.length) {
          index.plates[id] = { ...rec, mountedIn: kept };
        }
      }
    }
    const ttlMs = this.config.unmountedTtlHours * 36e5;
    for (const id of Object.keys(index.plates)) {
      if (id === opts?.protectId) continue;
      const rec = index.plates[id];
      if (rec.mountedIn.length > 0) continue;
      const updated = Date.parse(rec.updatedAt);
      if (Number.isFinite(updated) && nowMs - updated > ttlMs) {
        removedPlates.push(id);
        delete index.plates[id];
        if (!dryRun) {
          const p = this.svgPath(id);
          if (fs.existsSync(p)) fs.unlinkSync(p);
        }
      }
    }
    const unmounted = Object.values(index.plates).filter((r) => r.mountedIn.length === 0).sort((a, b) => a.updatedAt < b.updatedAt ? -1 : a.updatedAt > b.updatedAt ? 1 : 0);
    while (unmounted.length > this.config.maxUnmountedDrafts) {
      const victimIdx = unmounted.findIndex((r) => r.id !== opts?.protectId);
      if (victimIdx < 0) break;
      const victim = unmounted.splice(victimIdx, 1)[0];
      removedPlates.push(victim.id);
      delete index.plates[victim.id];
      if (!dryRun) {
        const p = this.svgPath(victim.id);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    }
    if (!dryRun) this.writeIndex(index);
    let removedOrphanFiles = 0;
    if (!dryRun) this.ensureDirs();
    if (fs.existsSync(this.svgDir)) {
      const removedSet = dryRun ? new Set(removedPlates) : null;
      for (const name2 of fs.readdirSync(this.svgDir)) {
        if (!name2.endsWith(".svg")) continue;
        const id = name2.replace(/\.svg$/, "");
        if (removedSet?.has(id)) continue;
        if (!index.plates[id]) {
          if (!dryRun) fs.unlinkSync(path.join(this.svgDir, name2));
          removedOrphanFiles++;
        }
      }
    }
    return {
      removedPlates,
      removedOrphanFiles,
      prunedMountLinks,
      ...opts?.dryRun !== void 0 ? { dryRun } : {}
    };
  }
};
function createPlateStore(cwd, rawConfig) {
  return new PlateStore(cwd, rawConfig);
}

// src/core/tailTools.ts
function errReceipt(err) {
  if (err instanceof PlateCompileError) {
    return { ok: false, code: err.code, message: err.message };
  }
  const message = err instanceof Error ? err.message : String(err);
  return { ok: false, code: "PLATES_INVALID_SPEC", message };
}
function str(v) {
  return typeof v === "string" ? v : void 0;
}
function strArr(v) {
  if (!Array.isArray(v)) return void 0;
  return v.map(String);
}
function num(v) {
  return typeof v === "number" && Number.isFinite(v) ? v : void 0;
}
function bool(v) {
  return typeof v === "boolean" ? v : void 0;
}
function asReceipt(value) {
  return value;
}
function receiptFromUpsert(store, kind, args, onMutate) {
  const { record, staged } = store.upsertPlate(args);
  try {
    onMutate?.(store.cwd);
  } catch {
  }
  const recommendedSlot = staged ? {
    mode: record.size === "side" ? "media-right" : "media-below",
    asset: { id: staged.assetId, path: staged.path, alt: record.title }
  } : null;
  const specCaptionOrTitle = args.spec.caption && args.spec.caption.trim() ? args.spec.caption.trim() : record.title;
  const receipt = {
    ok: true,
    plateId: record.id,
    kind,
    title: record.title,
    size: record.size,
    widthPx: record.widthPx,
    heightPx: record.heightPx,
    bytesSha256: record.bytesSha256,
    staged,
    recommendedSlot,
    recommendedBlock: recommendedSlot ? {
      type: "prose",
      body: specCaptionOrTitle,
      slot: recommendedSlot
    } : null
  };
  return asReceipt(receipt);
}
var sizeProp = {
  type: "string",
  description: "Canvas size: full (680px) or side (260px).",
  enum: ["full", "side"]
};
var plateIdProp = {
  type: "string",
  description: "Existing plt-<8hex> id for in-place update."
};
var packetIdProp = {
  type: "string",
  description: "Explicit Galley packet id to stage into."
};
var stageProp = {
  type: "boolean",
  description: "Stage SVG into the active Galley packet (default true; pass false for standalone SVG export without an open Galley packet)."
};
function schema(properties, required) {
  return { type: "object", properties, required, additionalProperties: false };
}
function createPlatesService(opts) {
  const stores = /* @__PURE__ */ new Map();
  const defaultCwd = opts?.defaultCwd ?? process.cwd();
  const notifyMutate = (cwd) => {
    try {
      opts?.onMutate?.(cwd);
    } catch {
    }
  };
  const getStore = (cwd) => {
    const key = cwd ?? defaultCwd;
    let s = stores.get(key);
    if (!s) {
      s = createPlateStore(key, opts?.config);
      stores.set(key, s);
    }
    return s;
  };
  const withGalley = (exec) => opts?.getGalley?.();
  const tools = [
    {
      name: "plates_timeline",
      owner: "dsh-plates",
      category: "plates",
      description: "Render a deterministic timeline plate (horizontal or vertical spine) to SVG.",
      searchTerms: [
        "timeline",
        "chronology",
        "history",
        "epochs",
        "dates",
        "events",
        "zeitstrahl",
        "zeitleiste",
        "svg",
        "figure"
      ],
      parametersSchema: schema(
        {
          title: { type: "string", description: "Plate title (1..140 chars)." },
          subtitle: { type: "string", description: "Optional subtitle." },
          caption: { type: "string", description: "Optional source/caption line." },
          orientation: {
            type: "string",
            description: "auto | horizontal | vertical",
            enum: ["auto", "horizontal", "vertical"]
          },
          events: {
            type: "array",
            description: 'Events as "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?" (2..16). 4th segment may be a tone (accent/verified/info/muted) or a highlight flag (highlight|hint|accent|focus|true|*).',
            items: { type: "string" }
          },
          eraBands: {
            type: "array",
            description: 'Optional era bands formatted as "START | END | ERA_LABEL" (e.g. "1618 | 1623 | Bohemian-Palatine Phase").',
            items: { type: "string" }
          },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp
        },
        ["title", "events"]
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd);
          const spec = {
            kind: "timeline",
            title: String(args.title ?? ""),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            orientation: str(args.orientation),
            events: strArr(args.events) ?? [],
            eraBands: strArr(args.eraBands),
            size: str(args.size)
          };
          return receiptFromUpsert(
            store,
            "timeline",
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec)
            },
            notifyMutate
          );
        } catch (e) {
          return asReceipt(errReceipt(e));
        }
      }
    },
    {
      name: "plates_chart",
      owner: "dsh-plates",
      category: "plates",
      description: "Render a print-grade bar/line/stacked chart plate to SVG.",
      searchTerms: [
        "chart",
        "bar",
        "line",
        "stacked",
        "graph",
        "statistics",
        "plot",
        "diagramm",
        "balkendiagramm",
        "liniendiagramm",
        "svg"
      ],
      parametersSchema: schema(
        {
          title: { type: "string", description: "Plate title." },
          subtitle: { type: "string", description: "Optional subtitle." },
          caption: { type: "string", description: "Optional caption." },
          chartType: {
            type: "string",
            description: "bar | horizontal-bar | stacked-bar | line",
            enum: ["bar", "horizontal-bar", "stacked-bar", "line"]
          },
          xLabels: {
            type: "array",
            description: "Category labels (1..24).",
            items: { type: "string" }
          },
          series: {
            type: "array",
            description: 'Series as "Name: v1, v2, ..." (1..4).',
            items: { type: "string" }
          },
          yLabel: { type: "string", description: "Y-axis label." },
          unit: { type: "string", description: "Unit suffix for tick/value labels." },
          yMin: { type: "number", description: "Optional y-domain min." },
          yMax: { type: "number", description: "Optional y-domain max." },
          goalValue: { type: "number", description: "Optional reference/goal line value." },
          goalLabel: { type: "string", description: "Label for goal line." },
          showValues: { type: "boolean", description: "Show direct value labels." },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp
        },
        ["title", "chartType", "xLabels", "series"]
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd);
          const spec = {
            kind: "chart",
            title: String(args.title ?? ""),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            chartType: str(args.chartType),
            xLabels: strArr(args.xLabels) ?? [],
            series: strArr(args.series) ?? [],
            yLabel: str(args.yLabel),
            unit: str(args.unit),
            yMin: num(args.yMin),
            yMax: num(args.yMax),
            goalValue: num(args.goalValue),
            goalLabel: str(args.goalLabel),
            showValues: bool(args.showValues),
            size: str(args.size)
          };
          return receiptFromUpsert(
            store,
            "chart",
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec)
            },
            notifyMutate
          );
        } catch (e) {
          return asReceipt(errReceipt(e));
        }
      }
    },
    {
      name: "plates_flow",
      owner: "dsh-plates",
      category: "plates",
      description: "Render a causal/conceptual flow schema plate to SVG.",
      searchTerms: [
        "flow",
        "flowchart",
        "causal",
        "cause-effect",
        "cycle",
        "matrix",
        "schema",
        "diagram",
        "concept",
        "flusdiagramm",
        "wirkungsgef\xFCge",
        "schaubild",
        "uebersicht",
        "uebersichtsgrafik",
        "tafel",
        "grafik",
        "kreis",
        "farbkreis",
        "svg"
      ],
      parametersSchema: schema(
        {
          title: { type: "string", description: "Plate title." },
          subtitle: { type: "string", description: "Optional subtitle." },
          caption: { type: "string", description: "Optional caption." },
          layout: {
            type: "string",
            description: "linear | layered | cause-effect | cycle | matrix-2x2",
            enum: ["linear", "layered", "cause-effect", "cycle", "matrix-2x2"]
          },
          direction: {
            type: "string",
            description: "LR or TB",
            enum: ["LR", "TB"]
          },
          nodes: {
            type: "array",
            description: 'Nodes as "id | Label | Optional sublabel" (e.g. "n1 | Rate Purchase | Age 16"; 2..16 items; if "id | " is omitted, 1..N / node1..nodeN shorthands resolve automatically).',
            items: { type: "string" }
          },
          edges: {
            type: "array",
            description: 'Edges as "1 -> 2 | Edge label" or "id1 -> id2 | Edge label" ("-->" dashed, "<->" bidirectional).',
            items: { type: "string" }
          },
          axisLabels: {
            type: "array",
            description: "Optional axis/column labels.",
            items: { type: "string" }
          },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp
        },
        ["title", "layout", "nodes"]
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd);
          const spec = {
            kind: "flow",
            title: String(args.title ?? ""),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            layout: str(args.layout),
            direction: str(args.direction),
            nodes: strArr(args.nodes) ?? [],
            edges: strArr(args.edges),
            axisLabels: strArr(args.axisLabels),
            size: str(args.size)
          };
          return receiptFromUpsert(
            store,
            "flow",
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec)
            },
            notifyMutate
          );
        } catch (e) {
          return asReceipt(errReceipt(e));
        }
      }
    },
    {
      name: "plates_exercise",
      owner: "dsh-plates",
      category: "plates",
      description: "Render a worksheet exercise plate (matching, sequence, venn, word-bank).",
      searchTerms: [
        "exercise",
        "matching",
        "venn",
        "word-bank",
        "sequence",
        "worksheet",
        "cloze",
        "zuordnung",
        "zuordnen",
        "wortbank",
        "venn-diagramm",
        "uebersicht",
        "uebersichtsgrafik",
        "schaubild",
        "tafel",
        "grafik",
        "kontrast",
        "farbkontrast",
        "farbkreis",
        "svg"
      ],
      parametersSchema: schema(
        {
          title: { type: "string", description: "Plate title." },
          instruction: { type: "string", description: "Optional student instruction." },
          caption: { type: "string", description: "Optional caption." },
          variant: {
            type: "string",
            description: "matching | sequence-boxes | venn-2 | word-bank",
            enum: ["matching", "sequence-boxes", "venn-2", "word-bank"]
          },
          items: {
            type: "array",
            description: 'Variant item strings \u2014 matching: "LEFT_PROMPT | RIGHT_MATCH" (or "LEFT <=> RIGHT"); venn-2: required zone prefix "left | text", "right | text", or "both | text"; sequence-boxes & word-bank: plain item text.',
            items: { type: "string" }
          },
          columnTitles: {
            type: "array",
            description: "Zone titles \u2014 for venn-2: [leftCircle, rightCircle, intersection]; for matching: [leftCol, rightCol].",
            items: { type: "string" }
          },
          writeLines: {
            type: "integer",
            description: "Handwriting baselines per sequence box (1..4).",
            minimum: 1,
            maximum: 4
          },
          density: {
            type: "string",
            description: "Vertical spacing: normal (default) or compact (saves ~3-4 lines on 1-page sheets).",
            enum: ["normal", "compact"]
          },
          shuffle: { type: "boolean", description: "Shuffle right column / word bank." },
          showSolution: { type: "boolean", description: "Render teacher answer-key state." },
          seedKey: { type: "string", description: "Deterministic shuffle seed override." },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp
        },
        ["title", "variant"]
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd);
          const rawDensity = str(args.density);
          if (rawDensity !== void 0 && rawDensity !== "normal" && rawDensity !== "compact") {
            return asReceipt({
              ok: false,
              code: "PLATES_INVALID_SPEC",
              message: `Unknown exercise density "${rawDensity}". Valid: normal, compact.`
            });
          }
          const spec = {
            kind: "exercise",
            title: String(args.title ?? ""),
            instruction: str(args.instruction),
            caption: str(args.caption),
            variant: str(args.variant),
            items: strArr(args.items),
            columnTitles: strArr(args.columnTitles),
            writeLines: num(args.writeLines),
            density: rawDensity,
            shuffle: bool(args.shuffle),
            showSolution: bool(args.showSolution),
            seedKey: str(args.seedKey),
            size: str(args.size)
          };
          return receiptFromUpsert(
            store,
            "exercise",
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec)
            },
            notifyMutate
          );
        } catch (e) {
          return asReceipt(errReceipt(e));
        }
      }
    },
    {
      name: "plates_manage",
      owner: "dsh-plates",
      category: "plates",
      description: "List, stage, export, delete, or garbage-collect plates.",
      searchTerms: [
        "plates",
        "list",
        "stage",
        "mount",
        "export",
        "delete",
        "gc",
        "cleanup",
        "assets",
        "svg"
      ],
      parametersSchema: schema(
        {
          op: {
            type: "string",
            description: "list | stage | insert | export | delete | gc",
            enum: ["list", "stage", "insert", "export", "delete", "gc"]
          },
          plateId: plateIdProp,
          packetId: packetIdProp,
          filename: { type: "string", description: "Optional export filename." },
          dryRun: {
            type: "boolean",
            description: 'Preview gc counts without deleting files (op="gc").'
          }
        },
        ["op"]
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd);
          const op = String(args.op ?? "");
          const galley = withGalley(exec);
          if (op === "list") {
            return asReceipt({
              ok: true,
              cwd: store.cwd,
              plates: store.list().map((p) => ({
                id: p.id,
                kind: p.kind,
                title: p.title,
                size: p.size,
                widthPx: p.widthPx,
                heightPx: p.heightPx,
                updatedAt: p.updatedAt,
                mountedIn: p.mountedIn
              }))
            });
          }
          if (op === "stage") {
            const plateId = str(args.plateId);
            if (!plateId) {
              return asReceipt({ ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            }
            const staged = store.stagePlate(plateId, {
              packetId: str(args.packetId),
              sessionId: exec?.sessionId,
              galley
            });
            notifyMutate(store.cwd);
            return asReceipt({ ok: true, plateId, staged });
          }
          if (op === "insert") {
            const plateId = str(args.plateId);
            if (!plateId) {
              return asReceipt({ ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            }
            return Promise.resolve(
              store.insertPlateIntoPacket(plateId, {
                packetId: str(args.packetId),
                sessionId: exec?.sessionId,
                galley
              })
            ).then(({ staged, insertedBlockId }) => {
              notifyMutate(store.cwd);
              return asReceipt({ ok: true, plateId, staged, insertedBlockId });
            }).catch((err) => asReceipt(errReceipt(err)));
          }
          if (op === "export") {
            const plateId = str(args.plateId);
            if (!plateId) {
              return asReceipt({ ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            }
            const exportSubdir = exec?.sessionId && galley?.getSessionExportFolder ? galley.getSessionExportFolder(store.cwd, exec.sessionId) ?? void 0 : void 0;
            return asReceipt(store.exportPlate(plateId, str(args.filename), { exportSubdir }));
          }
          if (op === "delete") {
            const plateId = str(args.plateId);
            if (!plateId) {
              return asReceipt({ ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            }
            const res = store.deletePlate(plateId, { galley });
            notifyMutate(store.cwd);
            return asReceipt(res);
          }
          if (op === "gc") {
            const dryRun = bool(args.dryRun);
            const res = store.runHousekeeping({ galley, dryRun });
            if (!args.dryRun) notifyMutate(store.cwd);
            return asReceipt({ ok: true, ...res });
          }
          return asReceipt({ ok: false, code: "PLATES_INVALID_SPEC", message: `Unknown op "${op}".` });
        } catch (e) {
          return asReceipt(errReceipt(e));
        }
      }
    }
  ];
  return {
    category: "plates",
    listTailTools() {
      return tools;
    },
    async executeTailTool(name2, args, exec) {
      const tool = tools.find((t) => t.name === name2);
      if (!tool) {
        return { ok: false, code: "PLATES_UNKNOWN_TOOL", message: `Unknown tail tool "${name2}".` };
      }
      return tool.execute(args, exec);
    },
    renderPlate(spec) {
      return compilePlate(spec);
    },
    getStore,
    checkPlatesLayout(packet, _cwd) {
      const warnings = [];
      for (const sheetId of packet.sheetOrder) {
        const sheet = packet.sheets[sheetId];
        if (!sheet) continue;
        for (const block of sheet.blocks) {
          const assetId = block.slot?.asset?.id;
          if (assetId && !(assetId in (packet.assets ?? {}))) {
            warnings.push({
              code: "PLATES_MISSING_ASSET",
              severity: "error",
              sheetId: sheet.id,
              blockId: block.id,
              message: `Block ${block.id} references missing asset "${assetId}".`
            });
          }
          const mode = block.slot?.mode;
          const aid = block.slot?.asset?.id;
          if ((mode === "media-right" || mode === "media-left") && aid && packet.assets?.[aid]?.mimeType === "image/svg+xml" && (packet.assets[aid].widthPx ?? 0) >= 500) {
            const widthPx = packet.assets[aid].widthPx ?? 0;
            warnings.push({
              code: "PLATES_WIDE_SVG_IN_SIDE_SLOT",
              severity: "warn",
              sheetId: sheet.id,
              blockId: block.id,
              message: `Block ${block.id} squeezes a wide vector plate (${widthPx}px) into a 35% side slot; use slot mode "media-below" or re-render the plate with size="side".`
            });
          }
        }
      }
      return warnings;
    }
  };
}

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/httpDispatch.ts
var MAX_BODY = 128 * 1024;
function readBody(req) {
  return new Promise((resolve2, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error("Request body too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve2(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
function parseUrl(req) {
  return new URL(req.url ?? "/", "http://localhost");
}
function createPlatesHttpHandler(deps) {
  return async function platesHttpHandler(req, res) {
    try {
      const url = parseUrl(req);
      const path2 = url.pathname;
      const method = (req.method ?? "GET").toUpperCase();
      if (method === "GET" && path2 === "/api/plates/health") {
        sendJson(res, 200, {
          ok: true,
          plugin: PLUGIN,
          version: VERSION,
          galleyMounted: Boolean(deps.getGalley())
        });
        return;
      }
      if (method === "GET" && path2 === "/api/plates/list") {
        const cwd = url.searchParams.get("cwd") || process.cwd();
        const sessionId = url.searchParams.get("sessionId") || void 0;
        const store = deps.plates.getStore(cwd);
        const galley = deps.getGalley();
        const activePacketId = sessionId && galley ? galley.getSessionPacketId(cwd, sessionId) : null;
        sendJson(res, 200, {
          ok: true,
          cwd: store.cwd,
          activePacketId,
          plates: store.list()
        });
        return;
      }
      if (method === "GET" && path2 === "/api/plates/svg") {
        const cwd = url.searchParams.get("cwd") || process.cwd();
        const id = url.searchParams.get("id") || "";
        if (!PLATE_ID_RE.test(id)) {
          sendJson(res, 400, { ok: false, code: "PLATES_INVALID_ID", message: `Invalid plateId "${id}".` });
          return;
        }
        const store = deps.plates.getStore(cwd);
        const svg = store.readSvg(id);
        if (!svg) {
          sendJson(res, 404, { ok: false, code: "PLATES_NOT_FOUND", message: `Plate "${id}" not found.` });
          return;
        }
        const buf = Buffer.from(svg, "utf8");
        res.writeHead(200, {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
          "Content-Length": buf.length
        });
        res.end(buf);
        return;
      }
      if (method === "POST" && (path2 === "/api/plates/action" || path2 === "/api/plates/mutate")) {
        const raw = await readBody(req);
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          sendJson(res, 400, { ok: false, code: "PLATES_INVALID_SPEC", message: "Invalid JSON body." });
          return;
        }
        const cwd = typeof body.cwd === "string" ? body.cwd : process.cwd();
        const sessionId = typeof body.sessionId === "string" ? body.sessionId : void 0;
        const plateId = typeof body.plateId === "string" ? body.plateId : void 0;
        const packetId = typeof body.packetId === "string" ? body.packetId : void 0;
        const filename = typeof body.filename === "string" ? body.filename : void 0;
        const op = String(body.op ?? "");
        const store = deps.plates.getStore(cwd);
        const galley = deps.getGalley();
        let result;
        if (op === "stage") {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            return;
          }
          const staged = store.stagePlate(plateId, { packetId, sessionId, galley });
          result = { ok: true, plateId, staged };
        } else if (op === "insert") {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            return;
          }
          const sheetId = typeof body.sheetId === "string" ? body.sheetId : void 0;
          const actor = body.actor === "agent" ? "agent" : "human";
          const { staged, insertedBlockId } = await store.insertPlateIntoPacket(plateId, {
            packetId,
            sessionId,
            galley,
            sheetId,
            actor
          });
          result = { ok: true, plateId, staged, insertedBlockId };
        } else if (op === "export") {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            return;
          }
          const sessionTitle = typeof body.sessionTitle === "string" ? body.sessionTitle.trim() : "";
          let exportSubdir = sessionId && galley?.getSessionExportFolder ? galley.getSessionExportFolder(cwd, sessionId) ?? void 0 : void 0;
          if (!exportSubdir && sessionTitle) {
            const slug = sessionTitle.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss").normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").toLowerCase().replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
            if (slug) exportSubdir = slug;
          }
          result = store.exportPlate(plateId, filename, { exportSubdir });
        } else if (op === "delete") {
          if (!plateId) {
            sendJson(res, 400, { ok: false, code: "PLATES_INVALID_ID", message: "plateId required." });
            return;
          }
          result = store.deletePlate(plateId, { galley });
        } else if (op === "gc") {
          const dryRun = typeof body.dryRun === "boolean" ? body.dryRun : void 0;
          result = { ok: true, ...store.runHousekeeping({ galley, dryRun }) };
        } else {
          sendJson(res, 400, { ok: false, code: "PLATES_INVALID_SPEC", message: `Unknown op "${op}".` });
          return;
        }
        deps.onBadgeRefresh?.(cwd);
        sendJson(res, 200, result);
        return;
      }
      sendJson(res, 404, { ok: false, code: "PLATES_NOT_FOUND", message: "Not found." });
    } catch (err) {
      if (err instanceof PlateCompileError) {
        sendJson(res, err.code === "PLATES_INVALID_ID" ? 400 : 400, {
          ok: false,
          code: err.code,
          message: err.message
        });
        return;
      }
      sendJson(res, 500, {
        ok: false,
        code: "PLATES_INVALID_SPEC",
        message: err instanceof Error ? err.message : String(err)
      });
    }
  };
}
var PLATES_HTTP_ROUTES = [
  "/api/plates/health",
  "/api/plates/list",
  "/api/plates/svg",
  "/api/plates/action",
  "/api/plates/mutate"
];

// src/host/index.ts
var name = PLUGIN;
var inject = [];
function apply(ctx) {
  try {
    let galleyRef;
    let ivoryRef;
    let shelfDispose;
    let lastBadge;
    const plates = createPlatesService({
      getGalley: () => galleyRef ?? safeGet(ctx, "galley"),
      onMutate: (cwd) => refreshShelfBadge(cwd)
    });
    if (typeof ctx.provide === "function") {
      const withdraw = ctx.provide("plates", plates);
      if (typeof withdraw === "function") ctx.effect(() => withdraw, "plates: service");
    } else {
      ;
      ctx.plates = plates;
    }
    const refreshShelfBadge = (cwd) => {
      if (!ivoryRef) return;
      const store = plates.getStore(cwd);
      const count = store.list().length;
      const badge = count > 0 ? count : void 0;
      if (badge === lastBadge && shelfDispose) return;
      lastBadge = badge;
      shelfDispose?.();
      shelfDispose = ivoryRef.registerShelfItem({
        id: "plates-board",
        section: "custom",
        label: { en: "Plates & Figures", de: "Bildtafeln & Grafiken" },
        ...badge !== void 0 ? { badge } : {},
        rightTabKind: "plates"
      });
    };
    ctx.inject(["galley"], (inner) => {
      try {
        galleyRef = inner.galley;
        if (!galleyRef?.registerPreflight) return;
        const disposePreflight = galleyRef.registerPreflight(
          "plates-layout",
          (packet, cwd) => plates.checkPlatesLayout(packet, cwd)
        );
        const disposeResolver = typeof galleyRef.registerAssetResolver === "function" ? galleyRef.registerAssetResolver("plt-", async (assetOrRefId, rCtx) => {
          if (!galleyRef) return null;
          const store = plates.getStore(rCtx.cwd);
          return store.stageToGalley(assetOrRefId, {
            packetId: rCtx.packetId,
            sessionId: rCtx.sessionId,
            galley: galleyRef
          });
        }) : void 0;
        inner.effect(
          () => () => {
            disposeResolver?.();
            disposePreflight();
            galleyRef = void 0;
          },
          "plates: galley preflight & asset resolver"
        );
      } catch {
      }
    });
    ctx.inject(["ivoryShell"], (inner) => {
      try {
        ivoryRef = inner.ivoryShell;
        if (!ivoryRef?.registerShelfItem) return;
        refreshShelfBadge();
        inner.effect(
          () => () => {
            shelfDispose?.();
            shelfDispose = void 0;
          },
          "plates: ivoryShell shelf"
        );
      } catch {
      }
    });
    ctx.inject(["webServer"], (inner) => {
      try {
        const webServer = inner.webServer;
        if (!webServer?.register) return;
        const handler = createPlatesHttpHandler({
          plates,
          getGalley: () => galleyRef ?? safeGet(ctx, "galley"),
          onBadgeRefresh: refreshShelfBadge
        });
        for (const path2 of PLATES_HTTP_ROUTES) {
          const unregister = webServer.register({
            kind: "exact",
            path: path2,
            handler
          });
          inner.effect(() => unregister, `plates: ${path2}`);
        }
      } catch {
      }
    });
    ctx.logger?.(PLUGIN)?.debug?.("%s@%s mounted", PLUGIN, VERSION);
  } catch {
  }
}
export {
  PLATES_HTTP_ROUTES,
  PLUGIN,
  VERSION,
  apply,
  createPlatesHttpHandler,
  createPlatesService,
  inject,
  name,
  probeHealth
};
//# sourceMappingURL=index.js.map
