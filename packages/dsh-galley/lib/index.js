// src/shared/types.ts
var PLUGIN = "dsh-galley";
var VERSION = "0.2.11";
var HEALTH_ROUTE = "/api/galley/health";
var STATE_ROUTE = "/api/galley/state";
var EDIT_ROUTE = "/api/galley/edit";
var EXPORT_ROUTE = "/api/galley/export";
var DOWNLOAD_ROUTE = "/api/galley/download";
var PROPOSAL_ROUTE_PREFIX = "/api/galley/proposal";

// src/shared/i18n.ts
var GALLEY_I18N = {
  en: {
    print: {
      typstLang: "en",
      headerEyebrow: "DOCUMENT",
      groupPrefix: "Group: ",
      namePrefix: "Name: ",
      taskPrefix: "Task",
      adaptedCitationPrefix: "Adapted from: ",
      defaultColophon: "Typeset with dsh-galley",
      euAiReviewedColophon: "AI-assisted & expert-reviewed",
      euAiDraftColophon: "AI-assisted draft \u2014 pending educator review",
      calloutLabels: {
        info: "Info",
        hint: "Hint",
        warning: "Warning"
      }
    },
    preflight: {
      staleMissingOrigin: (id, origin) => `Block ${id} references removed block ${origin}`,
      staleChangedOrigin: (id, origin) => `Block ${id} is stale (origin ${origin} changed)`,
      unansweredTask: (id) => `Task ${id} has no linked answer (dependsOn) on a follow-up sheet`,
      pageOverflow: (title, target, overflow) => `Sheet "${title}" exceeds target (${target}p) by +${overflow} lines`,
      sourceLineWrap: (id, line, len) => `Source text ${id}: line ${line} (${len} chars) may soft-wrap and shift marginal line numbers`,
      unknownHeaderFields: (id, keys) => `Header ${id} ignored unsupported field(s): ${keys.join(", ")} (supported: title, subtitle, subject/fach, meta/klasse, date/datum, name)`,
      emptyHeaderTitle: (id) => `Header ${id} has an empty title (set fields.title)`,
      preflightInternal: (checkId, err) => `Preflight check "${checkId}" failed internally: ${err}`
    },
    ui: {
      packet: "Packet",
      packets: "Packets",
      sheet: "Sheet",
      sheets: "Sheets",
      addSheet: "+ Sheet",
      proof: "Galley Proof",
      blocks: "Blocks",
      structure: "Outline",
      addBlock: "+ Add Block",
      noBlocksYet: 'No blocks on this sheet yet \u2014 click "+ Add Block" to start.',
      template: "Template",
      saveAsTemplate: "\u2605 Save as Template",
      overflowOverTarget: (lines, tp) => `+${lines} lines over ${tp} ${tp === 1 ? "page" : "pages"}`,
      overflowGeneric: (lines) => `+${lines} lines overflow`,
      overflowHint: "Trim text or raise target pages",
      zoomFit: "Fit",
      zoomOut: "\u2212",
      zoomIn: "+",
      portrait: "Portrait",
      landscape: "Landscape",
      targetLabel: "Target",
      targetUnbounded: "Auto",
      pageUnit: (n) => n === 1 ? "1 page" : `${n} pages`,
      exportBtn: "Export",
      footerLabel: "Footer",
      undoTitle: "Undo",
      redoTitle: "Redo",
      reviewLocked: "\u{1F512} Review",
      autoUnlocked: "\u{1F513} Auto",
      reviewTooltip: "Review mode: every agent edit is staged as a diff proposal",
      autoTooltip: "Auto mode: agent edits its own blocks directly (human blocks still propose)",
      accept: "\u2713 Accept",
      acceptAndPdf: "\u2713 Accept & PDF",
      acceptAll: (n) => `\u2713 Accept All (${n})`,
      acceptAllAndPdf: "\u2713 Accept All & PDF",
      revert: "\u2715 Revert",
      editBlock: "Edit",
      closeOverlay: "Done",
      clickToEditPaper: "Click directly on text to edit",
      proposalBadge: "Proposal",
      openNoteBadge: "Note",
      renameSheet: "Rename sheet",
      removeSheet: "Remove sheet",
      renamePacketHint: "Click to rename document",
      preflightLabel: (n) => `Preflight (${n})`,
      detailsLabel: "Details",
      hideLabel: "Hide",
      openFolder: "Open Folder",
      downloadFile: "Download"
    }
  },
  // Stubbed German bundle (used for `locale: 'de'` print labels on German domain templates;
  // UI strings reserved until host/user locale wiring is finalized).
  de: {
    print: {
      typstLang: "de",
      headerEyebrow: "TITEL",
      groupPrefix: "Klasse: ",
      namePrefix: "Name: ",
      taskPrefix: "Aufgabe",
      adaptedCitationPrefix: "Vereinfacht nach: ",
      defaultColophon: "Gesetzt mit dsh-galley",
      euAiReviewedColophon: "KI-gest\xFCtzt erstellt & fachlich gepr\xFCft",
      euAiDraftColophon: "KI-Entwurf \u2013 fachliche Pr\xFCfung ausstehend",
      calloutLabels: {
        info: "Info",
        hint: "Tipp",
        warning: "Achtung"
      }
    },
    preflight: {
      staleMissingOrigin: (id, origin) => `Block ${id} verweist auf entfernten Block ${origin}`,
      staleChangedOrigin: (id, origin) => `Block ${id} ist veraltet (Ursprung ${origin} wurde ge\xE4ndert)`,
      unansweredTask: (id) => `Aufgabe ${id} hat noch keine verkn\xFCpfte L\xF6sung (dependsOn) auf einem Folgebogen`,
      pageOverflow: (title, target, overflow) => `Bogen "${title}" \xFCberschreitet Ziel (${target} S.) um +${overflow} Zeilen`,
      sourceLineWrap: (id, line, len) => `Quellentext ${id}: Zeile ${line} (${len} Zeichen) bricht ggf. um und verschiebt nachfolgende Randzeilennummern`,
      unknownHeaderFields: (id, keys) => `Kopfbereich ${id} ignoriert unbekannte Felder: ${keys.join(", ")} (unterst\xFCtzt: title/titel, subtitle/untertitel, subject/fach, meta/klasse, date/datum, name)`,
      emptyHeaderTitle: (id) => `Kopfbereich ${id} hat keinen Titel (fields.title / fields.titel setzen)`,
      preflightInternal: (checkId, err) => `Vorabpr\xFCfung "${checkId}" intern fehlgeschlagen: ${err}`
    },
    ui: {
      packet: "Mappe",
      packets: "Mappen",
      sheet: "Bogen",
      sheets: "B\xF6gen",
      addSheet: "+ Bogen",
      proof: "Fahnenabzug",
      blocks: "Bl\xF6cke",
      structure: "Gliederung",
      addBlock: "+ Block",
      noBlocksYet: "Noch keine Bl\xF6cke auf diesem Bogen \u2014 \xFCber \u201E+ Block\u201C starten.",
      template: "Vorlage",
      saveAsTemplate: "\u2605 Als Vorlage speichern",
      overflowOverTarget: (lines, tp) => `+${lines} Zeilen \xFCber ${tp} ${tp === 1 ? "Seite" : "Seiten"}`,
      overflowGeneric: (lines) => `+${lines} Zeilen \xDCberlauf`,
      overflowHint: "Text k\xFCrzen oder Zielseiten erh\xF6hen",
      zoomFit: "Einpassen",
      zoomOut: "\u2212",
      zoomIn: "+",
      portrait: "Hochformat",
      landscape: "Querformat",
      targetLabel: "Ziel",
      targetUnbounded: "Frei",
      pageUnit: (n) => n === 1 ? "1 Seite" : `${n} Seiten`,
      exportBtn: "Exportieren",
      footerLabel: "Fu\xDFzeile",
      undoTitle: "R\xFCckg\xE4ngig",
      redoTitle: "Wiederherstellen",
      reviewLocked: "\u{1F512} Pr\xFCfen",
      autoUnlocked: "\u{1F513} Auto",
      reviewTooltip: "Pr\xFCfmodus aktiv: jede KI-\xC4nderung wird als Vorschlag vorgelegt",
      autoTooltip: "Auto-Modus: KI bearbeitet eigene Bl\xF6cke direkt (eigene Bl\xF6cke bleiben gesch\xFCtzt)",
      accept: "\u2713 \xDCbernehmen",
      acceptAndPdf: "\u2713 \xDCbernehmen & PDF",
      acceptAll: (n) => `\u2713 Alle \xFCbernehmen (${n})`,
      acceptAllAndPdf: "\u2713 Alle & PDF",
      revert: "\u2715 Verwerfen",
      editBlock: "Bearbeiten",
      closeOverlay: "Fertig",
      clickToEditPaper: "Direkt auf den Text klicken zum Bearbeiten",
      proposalBadge: "Vorschlag",
      openNoteBadge: "Notiz",
      renameSheet: "Bogen umbenennen",
      removeSheet: "Bogen entfernen",
      renamePacketHint: "Klicken zum Umbenennen",
      preflightLabel: (n) => `Pr\xFCfung (${n})`,
      detailsLabel: "Details",
      hideLabel: "Ausblenden",
      openFolder: "Ordner \xF6ffnen",
      downloadFile: "Herunterladen"
    }
  }
};
function formatProvenanceCitation(provenance, locale) {
  if (!provenance.citation) return null;
  const attr = provenance.locator ? `${provenance.citation}, ${provenance.locator}` : provenance.citation;
  if (provenance.mode === "adapted") {
    return `${getGalleyStrings(locale).print.adaptedCitationPrefix}${attr}`;
  }
  return `\u2014 ${attr}`;
}
function getGalleyStrings(locale) {
  if (locale === "de") return GALLEY_I18N.de;
  return GALLEY_I18N.en;
}
function normalizeColophonInput(raw) {
  if (raw === void 0) return { ok: true, value: void 0 };
  if (raw === null || raw === false) return { ok: true, value: false };
  if (raw === true) return { ok: true, value: true };
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: true, value: false };
    const lower = trimmed.toLowerCase();
    if (lower === "true") return { ok: true, value: true };
    if (lower === "false" || lower === "off") return { ok: true, value: false };
    if (lower === "reviewed" || lower === "eu-ai-reviewed") return { ok: true, value: "eu-ai-reviewed" };
    if (lower === "draft" || lower === "eu-ai-draft") return { ok: true, value: "eu-ai-draft" };
    return { ok: true, value: trimmed };
  }
  return { ok: false };
}
function resolveColophonText(colophon, locale) {
  if (colophon === void 0 || colophon === null || colophon === false) return null;
  const p = getGalleyStrings(locale).print;
  if (colophon === true) return p.defaultColophon;
  if (typeof colophon === "string") {
    const trimmed = colophon.trim();
    if (!trimmed) return null;
    const lower = trimmed.toLowerCase();
    if (lower === "false" || lower === "off") return null;
    if (lower === "true") return p.defaultColophon;
    if (lower === "reviewed" || lower === "eu-ai-reviewed") return p.euAiReviewedColophon;
    if (lower === "draft" || lower === "eu-ai-draft") return p.euAiDraftColophon;
    return trimmed;
  }
  return null;
}

// src/shared/inlineMarkup.ts
var MAX_DEPTH = 3;
function escapeText(v) {
  return v.replace(/([\\*`${])/g, "\\$1");
}
function serializeInlines(inlines) {
  if (!inlines || inlines.length === 0) return "";
  return inlines.map((node) => {
    switch (node.t) {
      case "text":
        return escapeText(node.v);
      case "strong":
        return `**${serializeInlines(node.c)}**`;
      case "emph":
        return `*${serializeInlines(node.c)}*`;
      case "code":
        return "`" + node.v.replace(/`/g, "\\`") + "`";
      case "math":
        return "$" + node.v.replace(/\$/g, "\\$") + "$";
      case "cloze":
        return `{{${(node.hint ?? "").replace(/\}/g, "\\}")}}}`;
      case "newline":
        return "\n";
      default:
        return "";
    }
  }).join("");
}
function pushText(out, text) {
  if (!text) return;
  const prev = out[out.length - 1];
  if (prev && prev.t === "text") {
    prev.v += text;
  } else {
    out.push({ t: "text", v: text });
  }
}
function findClosing(src, from, marker) {
  let i = from;
  while (i <= src.length - marker.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length) {
      i += 2;
      continue;
    }
    if (ch === "\n") return -1;
    if (marker === "**" && ch === "*" && !src.startsWith("**", i)) {
      const innerEmph = findClosing(src, i + 1, "*");
      if (innerEmph >= 0) {
        i = innerEmph + 1;
        continue;
      }
    }
    if (src.startsWith(marker, i)) {
      if (marker === "*" && src.startsWith("**", i)) {
        const inner = findClosing(src, i + 2, "**");
        if (inner >= 0) {
          i = inner + 2;
          continue;
        }
      }
      return i;
    }
    i += 1;
  }
  return -1;
}
function parseSegment(src, depth) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\r") {
      i += 1;
      continue;
    }
    if (ch === "\n") {
      out.push({ t: "newline" });
      i += 1;
      continue;
    }
    if (ch === "\\" && i + 1 < src.length && src[i + 1] !== "\n" && src[i + 1] !== "\r") {
      pushText(out, src[i + 1]);
      i += 2;
      continue;
    }
    if (src.startsWith("{{", i)) {
      const end = findClosing(src, i + 2, "}}");
      if (end >= 0) {
        const raw = src.slice(i + 2, end).replace(/\\\}/g, "}");
        out.push(raw ? { t: "cloze", hint: raw } : { t: "cloze" });
        i = end + 2;
        continue;
      }
    }
    if (ch === "`") {
      const end = findClosing(src, i + 1, "`");
      if (end > i + 1) {
        const raw = src.slice(i + 1, end).replace(/\\`/g, "`");
        out.push({ t: "code", v: raw });
        i = end + 1;
        continue;
      }
    }
    if (ch === "$") {
      const end = findClosing(src, i + 1, "$");
      if (end > i + 1) {
        const raw = src.slice(i + 1, end).replace(/\\\$/g, "$");
        out.push({ t: "math", v: raw });
        i = end + 1;
        continue;
      }
    }
    if (depth < MAX_DEPTH && src.startsWith("**", i)) {
      const end = findClosing(src, i + 2, "**");
      if (end > i + 2) {
        out.push({ t: "strong", c: parseSegment(src.slice(i + 2, end), depth + 1) });
        i = end + 2;
        continue;
      }
    }
    if (depth < MAX_DEPTH && ch === "*" && !src.startsWith("**", i)) {
      const end = findClosing(src, i + 1, "*");
      if (end > i + 1) {
        out.push({ t: "emph", c: parseSegment(src.slice(i + 1, end), depth + 1) });
        i = end + 1;
        continue;
      }
    }
    pushText(out, ch);
    i += 1;
  }
  return out;
}
function parseInlines(input) {
  if (!input) return [{ t: "text", v: "" }];
  const parsed = parseSegment(input, 1);
  return parsed.length > 0 ? parsed : [{ t: "text", v: "" }];
}

// src/typst/index.ts
function typstStringLiteral(raw) {
  const escaped = raw.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return '"' + escaped + '"';
}
function blockToTypst(b) {
  const lit = typstStringLiteral(b.text);
  const label = `#label(${typstStringLiteral(b.id)})`;
  const content = `#text(${lit})`;
  switch (b.kind) {
    case "heading": {
      const level = Math.max(1, Math.min(6, b.level ?? 1));
      return `${"=".repeat(level)} ${label} ${content}`;
    }
    case "header":
      return `${label} ${content}`;
    case "task":
    case "answer":
      return `${label}   ${content}`;
    default:
      return `${label} ${content}`;
  }
}
function renderTypstSource(blocks, opts = {}) {
  const lines = [];
  lines.push(`#set page(paper: ${typstStringLiteral(opts.paper ?? "a4")}, margin: (top: 2cm, bottom: 2cm, left: 2.5cm, right: 2.5cm))`);
  lines.push(`#set text(size: ${opts.sizePt ?? 11}pt, font: ("Liberation Sans", "Liberation Serif", "Libertinus Serif"), lang: "en")`);
  lines.push(`#show raw: set text(font: ("Liberation Mono", "DejaVu Sans Mono"))`);
  lines.push(`#show math.equation: set text(font: ("New Computer Modern Math", "Noto Sans Math"))`);
  lines.push("");
  for (const b of blocks) {
    lines.push(blockToTypst(b));
    lines.push("");
  }
  return lines.join("\n");
}
var PAPER_PT = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 }
};
var PT_PER_CM = 72 / 2.54;
function typString(v) {
  if (v === null) return "none";
  switch (typeof v) {
    case "string": {
      return JSON.stringify(v);
    }
    case "number":
      return Number.isFinite(v) ? String(v) : "0";
    case "boolean":
      return v ? "true" : "false";
    default:
      return JSON.stringify(String(v));
  }
}
function extractBalancedBraces(src, openIdx) {
  if (src[openIdx] !== "{") return null;
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === "\\" && i + 1 < src.length) {
      i += 1;
      continue;
    }
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        return { content: src.slice(openIdx + 1, i), endIdx: i + 1 };
      }
    }
  }
  return null;
}
var LATEX_MATH_MACROS = {
  cdot: "dot",
  times: "times",
  div: "div",
  pm: "plus.minus",
  mp: "minus.plus",
  leq: "<=",
  le: "<=",
  geq: ">=",
  ge: ">=",
  neq: "!=",
  ne: "!=",
  approx: "approx",
  equiv: "equiv",
  sim: "tilde.op",
  propto: "prop",
  infty: "infinity",
  partial: "diff",
  nabla: "nabla",
  forall: "forall",
  exists: "exists",
  in: "in",
  notin: "in.not",
  subset: "subset",
  subseteq: "subset.eq",
  supset: "supset",
  supseteq: "supset.eq",
  cup: "union",
  cap: "sect",
  emptyset: "emptyset",
  varnothing: "emptyset",
  sum: "sum",
  prod: "product",
  int: "integral",
  leftrightarrow: "<->",
  Leftrightarrow: "<==>",
  longleftrightarrow: "arrow.l.r.long",
  longrightarrow: "arrow.r.long",
  longleftarrow: "arrow.l.long",
  Longrightarrow: "arrow.r.double.long",
  Longleftarrow: "arrow.l.double.long",
  rightleftharpoons: "harpoons.rtlb",
  leftrightharpoons: "harpoons.ltrb",
  Rightarrow: "=>",
  Leftarrow: "arrow.l.double",
  rightarrow: "->",
  to: "->",
  leftarrow: "<-",
  mapsto: "|->",
  dots: "...",
  ldots: "...",
  cdots: "...",
  quad: "quad",
  qquad: "wide",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  cot: "cot",
  sec: "sec",
  csc: "csc",
  arcsin: "arcsin",
  arccos: "arccos",
  arctan: "arctan",
  sinh: "sinh",
  cosh: "cosh",
  tanh: "tanh",
  log: "log",
  ln: "ln",
  exp: "exp",
  min: "min",
  max: "max",
  lim: "lim",
  det: "det",
  deg: "deg",
  alpha: "alpha",
  beta: "beta",
  gamma: "gamma",
  delta: "delta",
  epsilon: "epsilon",
  varepsilon: "epsilon.alt",
  zeta: "zeta",
  eta: "eta",
  theta: "theta",
  vartheta: "theta.alt",
  iota: "iota",
  kappa: "kappa",
  lambda: "lambda",
  mu: "mu",
  nu: "nu",
  xi: "xi",
  pi: "pi",
  varpi: "pi.alt",
  rho: "rho",
  varrho: "rho.alt",
  sigma: "sigma",
  varsigma: "sigma.alt",
  tau: "tau",
  upsilon: "upsilon",
  phi: "phi",
  varphi: "phi.alt",
  chi: "chi",
  psi: "psi",
  omega: "omega",
  Gamma: "Gamma",
  Delta: "Delta",
  Theta: "Theta",
  Lambda: "Lambda",
  Xi: "Xi",
  Pi: "Pi",
  Sigma: "Sigma",
  Upsilon: "Upsilon",
  Phi: "Phi",
  Psi: "Psi",
  Omega: "Omega"
};
function replaceLatexMacrosOutsideQuotes(src) {
  const segments = [];
  let i = 0;
  let start = 0;
  while (i < src.length) {
    if (src[i] === '"') {
      if (i > start) segments.push({ quoted: false, text: src.slice(start, i) });
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === "\\" && j + 1 < src.length) {
          j += 2;
          continue;
        }
        if (src[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      segments.push({ quoted: true, text: src.slice(i, j) });
      i = j;
      start = j;
    } else {
      i += 1;
    }
  }
  if (start < src.length) segments.push({ quoted: false, text: src.slice(start) });
  return segments.map((seg) => {
    if (seg.quoted) return seg.text;
    const withSpacing = seg.text.replace(/\\([,;:])/g, " ");
    return withSpacing.replace(/\\([A-Za-z]+)(?![A-Za-z])/g, (full, cmd, offset, whole) => {
      const mapped = LATEX_MATH_MACROS[cmd];
      if (!mapped) return full;
      const prev = offset > 0 ? whole[offset - 1] : "";
      const next = whole[offset + full.length] ?? "";
      const leadSpace = /^[A-Za-z]/.test(mapped) && /[A-Za-z0-9)]/.test(prev) ? " " : "";
      const trailSpace = /[A-Za-z]$/.test(mapped) && /[A-Za-z0-9]/.test(next) ? " " : "";
      return `${leadSpace}${mapped}${trailSpace}`;
    });
  }).join("");
}
function normalizeMathForTypst(raw) {
  let s = raw.trim();
  if (!s) return "";
  s = s.replace(/\\left\s*(\(|\[|\\\{|\||\.|<|>)/g, (_m, d) => d === "." ? "" : d).replace(/\\right\s*(\)|\]|\\\}|\||\.|<|>)/g, (_m, d) => d === "." ? "" : d);
  for (let guard = 0; guard < 16; guard++) {
    const m = /\\xrightarrow\s*(?:\[[^\]]*\])?\s*\{/.exec(s);
    if (!m) break;
    const openIdx = m.index + m[0].length - 1;
    const arg = extractBalancedBraces(s, openIdx);
    if (!arg) break;
    const unwrapped = arg.content.replace(/^\s*\\(?:text|mathrm|textrm)\s*\{([\s\S]*)\}\s*$/, "$1").trim();
    const prev = m.index > 0 ? s[m.index - 1] : "";
    const next = s[arg.endIdx] ?? "";
    const lead = prev && !/\s/.test(prev) ? " " : "";
    const trail = next && !/\s/.test(next) ? " " : "";
    s = `${s.slice(0, m.index)}${lead}arrow.r^(#text(${typString(unwrapped)}))${trail}${s.slice(arg.endIdx)}`;
  }
  for (let guard = 0; guard < 24; guard++) {
    const m = /\\(text|mathrm|textrm|mathbf|textbf)\s*\{/.exec(s);
    if (!m) break;
    const cmd = m[1];
    const openIdx = m.index + m[0].length - 1;
    const arg = extractBalancedBraces(s, openIdx);
    if (!arg) break;
    const prev = m.index > 0 ? s[m.index - 1] : "";
    const lead = prev && /[A-Za-z0-9)]/.test(prev) ? " " : "";
    const rep = cmd === "mathbf" || cmd === "textbf" ? `${lead}bold(${normalizeMathForTypst(arg.content)})` : `${lead}${typString(arg.content)}`;
    s = `${s.slice(0, m.index)}${rep}${s.slice(arg.endIdx)}`;
  }
  for (let guard = 0; guard < 32; guard++) {
    const fm = /\\(?:d|t)?frac\s*\{/.exec(s);
    if (fm) {
      const openA = fm.index + fm[0].length - 1;
      const argA = extractBalancedBraces(s, openA);
      if (argA) {
        let posB = argA.endIdx;
        while (posB < s.length && /\s/.test(s[posB])) posB++;
        const argB = extractBalancedBraces(s, posB);
        if (argB) {
          const prev = fm.index > 0 ? s[fm.index - 1] : "";
          const lead = prev && /[A-Za-z0-9)]/.test(prev) ? " " : "";
          const normA = normalizeMathForTypst(argA.content);
          const normB = normalizeMathForTypst(argB.content);
          s = `${s.slice(0, fm.index)}${lead}frac(${normA}, ${normB})${s.slice(argB.endIdx)}`;
          continue;
        }
      }
    }
    const sm = /\\sqrt\s*(?:\[([^\]]+)\])?\s*\{/.exec(s);
    if (sm) {
      const openA = sm.index + sm[0].length - 1;
      const argA = extractBalancedBraces(s, openA);
      if (argA) {
        const prev = sm.index > 0 ? s[sm.index - 1] : "";
        const lead = prev && /[A-Za-z0-9)]/.test(prev) ? " " : "";
        const normA = normalizeMathForTypst(argA.content);
        const rep = sm[1] ? `${lead}root(${normalizeMathForTypst(sm[1])}, ${normA})` : `${lead}sqrt(${normA})`;
        s = `${s.slice(0, sm.index)}${rep}${s.slice(argA.endIdx)}`;
        continue;
      }
    }
    const om = /\\(stackrel|overset|underset)\s*\{/.exec(s);
    if (om) {
      const cmd = om[1];
      const openA = om.index + om[0].length - 1;
      const argA = extractBalancedBraces(s, openA);
      if (argA) {
        let posB = argA.endIdx;
        while (posB < s.length && /\s/.test(s[posB])) posB++;
        const argB = extractBalancedBraces(s, posB);
        if (argB) {
          const prev = om.index > 0 ? s[om.index - 1] : "";
          const next = s[argB.endIdx] ?? "";
          const lead = prev && !/\s/.test(prev) ? " " : "";
          const trail = next && !/\s/.test(next) ? " " : "";
          const normA = normalizeMathForTypst(argA.content);
          const normB = normalizeMathForTypst(argB.content);
          const op = cmd === "underset" ? "_" : "^";
          s = `${s.slice(0, om.index)}${lead}limits(${normB})${op}(${normA})${trail}${s.slice(argB.endIdx)}`;
          continue;
        }
      }
    }
    break;
  }
  for (let guard = 0; guard < 32; guard++) {
    let mutated = false;
    let inQuote = false;
    for (let idx = 0; idx < s.length; idx++) {
      if (s[idx] === "\\" && idx + 1 < s.length) {
        idx += 1;
        continue;
      }
      if (s[idx] === '"') {
        inQuote = !inQuote;
        continue;
      }
      if (inQuote) continue;
      if (s[idx] === "_" || s[idx] === "^") {
        const op = s[idx];
        let braceIdx = idx + 1;
        while (braceIdx < s.length && s[braceIdx] === " ") braceIdx++;
        if (s[braceIdx] === "{") {
          const br = extractBalancedBraces(s, braceIdx);
          if (br) {
            const trimmedInner = br.content.trim();
            const innerOut = op === "_" && /^[A-Za-zÄÖÜäöüß]{2,}$/.test(trimmedInner) ? typString(trimmedInner) : normalizeMathForTypst(br.content);
            s = `${s.slice(0, idx)}${op}(${innerOut})${s.slice(br.endIdx)}`;
            mutated = true;
            break;
          }
        }
      }
    }
    if (!mutated) break;
  }
  s = replaceLatexMacrosOutsideQuotes(s);
  return s.trim();
}
function textRunToTypst(raw) {
  if (!/[☐☑☒]/.test(raw)) {
    return `#text(${typString(raw)})`;
  }
  const out = [];
  let buf = "";
  const flush = () => {
    if (buf.length > 0) {
      out.push(`#text(${typString(buf)})`);
      buf = "";
    }
  };
  for (const ch of raw) {
    if (ch === "\u2610") {
      flush();
      out.push(`#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)`);
    } else if (ch === "\u2611") {
      flush();
      out.push(
        `#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)[#place(top + left, curve(stroke: (paint: luma(30), thickness: 0.85pt, cap: "round", join: "round"), curve.move((0.15em, 0.42em)), curve.line((0.34em, 0.62em)), curve.line((0.64em, 0.2em))))]`
      );
    } else if (ch === "\u2612") {
      flush();
      out.push(
        `#box(width: 0.78em, height: 0.78em, baseline: 12%, stroke: 0.7pt + luma(40), radius: 1pt)[#place(top + left, line(start: (0.16em, 0.16em), end: (0.62em, 0.62em), stroke: 0.75pt + luma(30)))#place(top + left, line(start: (0.62em, 0.16em), end: (0.16em, 0.62em), stroke: 0.75pt + luma(30)))]`
      );
    } else {
      buf += ch;
    }
  }
  flush();
  return out.join("");
}
function inlineToContent(inlines, depth = 0) {
  const parts = [];
  for (const it of inlines) {
    switch (it.t) {
      case "text":
        parts.push(textRunToTypst(it.v));
        break;
      case "strong":
        parts.push(`#strong[${inlineToContent(it.c, depth + 1)}]`);
        break;
      case "emph":
        parts.push(`#emph[${inlineToContent(it.c, depth + 1)}]`);
        break;
      case "code":
        parts.push(`#${it.v === "" ? 'raw("")' : `raw(${JSON.stringify(it.v)})`}`);
        break;
      case "cloze": {
        const n = Math.max(1, (it.hint ?? "").length + 1);
        parts.push(`#underline(${typString(" ".repeat(n))})`);
        break;
      }
      case "math": {
        const normMath = normalizeMathForTypst(it.v);
        parts.push(normMath === "" ? "" : `$${normMath}$`);
        break;
      }
      case "newline":
        parts.push(" \\ ");
        break;
      default:
        break;
    }
  }
  return parts.join("");
}
function anchorHexFor(i) {
  const v = i + 1 & 255;
  return "#" + v.toString(16).padStart(2, "0") + "0000";
}
function markerComment(id) {
  return `// @@g ${id}@@`;
}
function anchorRect(i) {
  return `#place(rect(width: 0.001pt, height: 0.001pt, fill: rgb(${i + 1 & 255}, 0, 0)))`;
}
var CALLOUT_TONES = {
  info: { fill: "rgb(232, 240, 254)", accent: "rgb(26, 115, 232)" },
  hint: { fill: "rgb(230, 244, 234)", accent: "rgb(24, 128, 56)" },
  warning: { fill: "rgb(252, 232, 230)", accent: "rgb(217, 48, 37)" }
};
function mediaImage(assets, assetId, widthCm) {
  const meta = assets?.[assetId];
  if (!meta?.path) return "";
  const p = JSON.stringify(meta.path);
  if (widthCm !== void 0 && Number.isFinite(widthCm) && widthCm > 0) {
    return `#image(${p}, width: ${widthCm}cm)`;
  }
  const isSvg = meta.mimeType === "image/svg+xml" || meta.path.toLowerCase().endsWith(".svg");
  const wPx = typeof meta.widthPx === "number" ? meta.widthPx : 0;
  const hPx = typeof meta.heightPx === "number" ? meta.heightPx : 0;
  if (!isSvg && wPx > 0 && hPx > 0 && hPx / wPx > 0.85) {
    return `#block(breakable: false)[#layout(sz => { let img = image(${p}, width: sz.width); if measure(img).height > 11cm { image(${p}, width: sz.width, height: 11cm, fit: "contain") } else { img } })]`;
  }
  return `#image(${p}, width: 100%)`;
}
function sideSlotMediaImage(assets, assetId, widthCm) {
  const meta = assets?.[assetId];
  if (!meta?.path) return "";
  const p = JSON.stringify(meta.path);
  const hasExplicitW = widthCm !== void 0 && Number.isFinite(widthCm) && widthCm > 0;
  const wExpr = hasExplicitW ? `calc.min(${widthCm}cm, sz.width)` : "sz.width";
  return `#block(breakable: false)[#layout(sz => { let img = image(${p}, width: ${wExpr}); if measure(img).height > 9.5cm { image(${p}, width: ${wExpr}, height: 9.5cm, fit: "contain") } else { img } })]`;
}
function cardCellsFromBlock(block, renderedFallback) {
  const body = block.body;
  if (!body || body.length === 0) return [renderedFallback];
  const hasLineBreaks = body.some((it) => it.t === "newline" || it.t === "text" && it.v.includes("\n"));
  if (hasLineBreaks) {
    const groups = [];
    let cur = [];
    for (const it of body) {
      if (it.t === "newline") {
        groups.push(cur);
        cur = [];
      } else if (it.t === "text" && it.v.includes("\n")) {
        const parts = it.v.split("\n");
        parts.forEach((p, idx) => {
          if (idx > 0) {
            groups.push(cur);
            cur = [];
          }
          if (p.length > 0) cur.push({ t: "text", v: p });
        });
      } else {
        cur.push(it);
      }
    }
    groups.push(cur);
    const nonEmpty = groups.filter((g2) => g2.length > 0);
    if (nonEmpty.length > 0) return nonEmpty.map((g2) => inlineToContent(g2));
  }
  if (body.length > 1) return body.map((it) => inlineToContent([it]));
  return [renderedFallback];
}
function wrapSlot(block, body, assets) {
  const slot = block.slot;
  switch (slot?.mode) {
    case "media-right": {
      const explicitW = slot.asset?.widthCm;
      const img = slot.asset ? sideSlotMediaImage(assets, slot.asset.id, explicitW) : "";
      const cols = explicitW && Number.isFinite(explicitW) && explicitW > 0 ? `(1fr, ${explicitW}cm)` : `(65%, 35%)`;
      return `#grid(columns: ${cols}, column-gutter: 12pt)[${body}][${img}]`;
    }
    case "media-left": {
      const explicitW = slot.asset?.widthCm;
      const img = slot.asset ? sideSlotMediaImage(assets, slot.asset.id, explicitW) : "";
      const cols = explicitW && Number.isFinite(explicitW) && explicitW > 0 ? `(${explicitW}cm, 1fr)` : `(35%, 65%)`;
      return `#grid(columns: ${cols}, column-gutter: 12pt)[${img}][${body}]`;
    }
    case "media-below": {
      const img = slot.asset ? mediaImage(assets, slot.asset.id, slot.asset.widthCm) : "";
      if (!img) return body;
      if (!body.trim()) return `#align(center)[${img}]`;
      return `#stack(dir: ttb, spacing: 8pt, [${body}], align(center)[${img}])`;
    }
    case "two-column":
      return `#columns(2, gutter: 12pt)[${body}]`;
    case "card-grid": {
      const cols = slot.columns ?? 3;
      const h = ((slot.cardHeightCm ?? 6) * PT_PER_CM).toFixed(1);
      const colSpec = `(${Array.from({ length: cols }, () => "1fr").join(", ")})`;
      const cards = cardCellsFromBlock(block, body).map(
        (c) => `block(width: 100%, height: ${h}pt, inset: 8pt, fill: luma(251), stroke: (paint: luma(130), thickness: 0.6pt, dash: "dashed"))[${c}]`
      );
      return `#grid(columns: ${colSpec}, column-gutter: 8pt, row-gutter: 8pt, ${cards.join(", ")})`;
    }
    default:
      return body;
  }
}
function blockTypst(block, index, assets, taskNum, locale) {
  const pStr = getGalleyStrings(locale).print;
  const prefixLines = [
    markerComment(block.id),
    ...block.pageBreakBefore ? ["#pagebreak(weak: true)"] : [],
    anchorRect(index)
  ];
  const prefixLen = prefixLines.length;
  const lines = [...prefixLines];
  switch (block.type) {
    case "header": {
      const f = block.fields ?? {};
      const meta = [];
      if (f.fach) meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.fach)})`);
      if (f.klasse) {
        const groupText = f.klasse.includes(":") ? f.klasse : `${pStr.groupPrefix}${f.klasse}`;
        meta.push(`#text(size: 9pt, fill: luma(110), ${typString(groupText)})`);
      }
      if (f.meta) {
        meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.meta)})`);
      }
      if (f.datum) meta.push(`#text(size: 9pt, fill: luma(110), ${typString(f.datum)})`);
      const right = `[${meta.length ? meta.join("#linebreak()") : ""}]`;
      const left = [];
      if (f.titel) left.push(`#text(size: 17pt, weight: "bold", ${typString(f.titel)})`);
      if (f.subtitle) left.push(`#text(size: 10.5pt, fill: luma(85), ${typString(f.subtitle)})`);
      if (f.name !== void 0) {
        const nameVal = f.name.trim() ? f.name : "________________________";
        left.push(`#text(size: 9pt, fill: luma(110), ${typString(pStr.namePrefix + nameVal)})`);
      }
      const leftBox = `[${left.length ? `${left.join("#linebreak()")}#linebreak()` : ""}]`;
      const rightMaxLen = Math.max(
        0,
        f.fach?.length ?? 0,
        f.klasse?.length ?? 0,
        f.meta?.length ?? 0,
        f.datum?.length ?? 0
      );
      const wideMeta = rightMaxLen > 28;
      const hdrSlot = block.slot;
      if (hdrSlot?.asset && (hdrSlot.mode === "media-right" || hdrSlot.mode === "media-left")) {
        const crestW = hdrSlot.asset.widthCm ?? 1.8;
        const crestImg = `[${mediaImage(assets, hdrSlot.asset.id, crestW)}]`;
        const bannerRow = hdrSlot.mode === "media-left" ? `#grid(columns: (${crestW}cm, ${wideMeta ? "3fr, 2fr" : "1fr, auto"}), column-gutter: 10pt, align: (horizon, top, ${wideMeta ? "top + right" : "top"}))${crestImg}${leftBox}${right}` : `#grid(columns: (${wideMeta ? "3fr, 2fr" : "1fr, auto"}, ${crestW}cm), column-gutter: 10pt, align: (top, ${wideMeta ? "top + right" : "top"}, horizon))${leftBox}${right}${crestImg}`;
        lines.push(bannerRow, `#rect(width: 100%, height: 0.6pt, fill: luma(170))`);
        return lines.join("\n");
      }
      lines.push(
        `#grid(columns: (${wideMeta ? "3fr, 2fr" : "1fr, auto"}), column-gutter: 12pt, align: (top, ${wideMeta ? "top + right" : "top"}))${leftBox}${right}`,
        `#rect(width: 100%, height: 0.6pt, fill: luma(170))`
      );
      break;
    }
    case "heading": {
      const level = block.level ?? 1;
      lines.push(`${"=".repeat(level)} ${inlineToContent(block.body)}`);
      break;
    }
    case "prose":
      lines.push(inlineToContent(block.body));
      break;
    case "source_text": {
      const lineRuns = [];
      let cur = [];
      for (const it of block.body) {
        if (it.t === "text") {
          const parts = it.v.split("\n");
          parts.forEach((p, i) => {
            if (i > 0) {
              lineRuns.push(cur);
              cur = [];
            }
            if (p.length > 0) cur.push({ t: "text", v: p });
          });
        } else if (it.t === "newline") {
          lineRuns.push(cur);
          cur = [];
        } else {
          cur.push(it);
        }
      }
      lineRuns.push(cur);
      const rawLn = block.lineNumbers;
      const ln = rawLn === true ? { every: 5, start: 1 } : rawLn && typeof rawLn === "object" ? rawLn : void 0;
      if (block.title) {
        lines.push(`#strong[#text(${typString(block.title)})]`, "");
      }
      const paragraphs = [];
      let curPara = [];
      for (const runs of lineRuns) {
        const rendered = inlineToContent(runs);
        if (rendered.length === 0) {
          if (curPara.length > 0) {
            paragraphs.push(curPara);
            curPara = [];
          }
        } else {
          curPara.push(rendered);
        }
      }
      if (curPara.length > 0) paragraphs.push(curPara);
      if (ln) {
        const every = Math.max(1, ln.every ?? 5);
        const startOff = (ln.start ?? 1) - 1;
        const stateKey = typString(`g_ln_${block.id}_${index}`);
        const kExpr = startOff === 0 ? `(if f == none { 1 } else { n - f + 1 })` : `((if f == none { 1 } else { n - f + 1 }) + ${startOff})`;
        const joinedBody = paragraphs.map((p) => p.join(" \\ ")).join("\n#v(0.35em)\n");
        lines.push(
          `#[`,
          `#let _gln = state(${stateKey}, none)`,
          `#set par.line(numbering: n => context { let f = _gln.get(); let k = ${kExpr}; if f == none { _gln.update(n) }; if calc.rem(k, ${every}) == 0 { text(size: 8pt, fill: luma(110))[#k] } }, numbering-scope: "document")`,
          joinedBody,
          `]`
        );
      } else {
        lines.push(paragraphs.map((p) => p.join("\\ ")).join("\n#v(0.35em)\n"));
      }
      if (block.provenance) {
        const cite = formatProvenanceCitation(block.provenance, locale);
        if (cite) {
          lines.push("", `#emph[#text(size: 8.5pt, fill: luma(100), ${typString(cite)})]`);
        }
      }
      break;
    }
    case "task": {
      const firstNode = block.body?.[0];
      const leadingText = firstNode?.t === "text" ? firstNode.v : firstNode?.t === "strong" && firstNode.c?.[0]?.t === "text" ? firstNode.c[0].v : "";
      if (/^\s*(?:Task|Problem|Question|Exercise|Aufgabe)\s+\d+\b/i.test(leadingText)) {
        lines.push(inlineToContent(block.body));
      } else {
        const bodyStartsWithColon = /^\s*:/.test(leadingText);
        const prefixLabel = taskNum ? `${pStr.taskPrefix} ${taskNum}${bodyStartsWithColon ? "" : ":"}` : `${pStr.taskPrefix}${bodyStartsWithColon ? "" : ":"}`;
        lines.push(`#text(weight: "bold", ${typString(prefixLabel)}) ${inlineToContent(block.body)}`);
      }
      break;
    }
    case "table": {
      const isEmptyFillIn = (cells) => {
        const plain = serializeInlines(cells).trim();
        return plain.length === 0;
      };
      const cell = (cells, handwriting = false) => {
        if (handwriting && isEmptyFillIn(cells)) {
          return `[#table.cell(inset: (x: 6pt, y: 9.5pt))[${inlineToContent(cells)}]]`;
        }
        return `[${inlineToContent(cells)}]`;
      };
      const headerCell = (cells) => `[#strong[${inlineToContent(cells)}]]`;
      const cols = Math.max(1, block.headers.length, ...block.rows.map((r) => r.length));
      const pad = (cells) => {
        const out = [...cells];
        while (out.length < cols) out.push([]);
        return out;
      };
      const hdr = pad(block.headers).map(headerCell);
      const bodyCells = block.rows.flatMap((r) => {
        const padded = pad(r);
        const rowHasEmpty = padded.some((c) => isEmptyFillIn(c));
        return padded.map((c) => cell(c, rowHasEmpty));
      });
      let columnsSpec = String(cols);
      if (Array.isArray(block.colWidths) && block.colWidths.length > 0) {
        const safeSpecs = [];
        for (let ci = 0; ci < cols; ci++) {
          const w = block.colWidths[ci];
          if (typeof w === "number" && Number.isFinite(w) && w > 0) {
            safeSpecs.push(`${w}fr`);
          } else if (typeof w === "string" && /^(\d+(\.\d+)?(%|fr|pt|cm|mm|em)|auto)$/.test(w.trim())) {
            safeSpecs.push(w.trim());
          } else {
            safeSpecs.push("1fr");
          }
        }
        columnsSpec = `(${safeSpecs.join(", ")})`;
      }
      const tableArgs = [
        `columns: ${columnsSpec}`,
        `inset: 6pt`,
        `fill: (_, y) => if y == 0 { luma(245) } else { rgb(255, 255, 255) }`,
        `stroke: 0.5pt + luma(180)`,
        `table.header(${hdr.join(", ")})`,
        ...bodyCells
      ];
      lines.push(`#table(${tableArgs.join(", ")})`);
      break;
    }
    case "callout": {
      const tone = block.tone ?? "info";
      const t = CALLOUT_TONES[tone];
      const toneLabel = pStr.calloutLabels[tone] ?? tone;
      const calloutTitle = typeof block.title === "string" && block.title.trim() ? block.title.trim() : null;
      const headerLines = calloutTitle ? [`#strong[#text(${typString(calloutTitle)})]`] : [`#text(size: 8pt, weight: "bold", fill: ${t.accent}, ${typString(toneLabel)})`];
      lines.push(
        `#block(width: 100%, inset: 8pt, fill: ${t.fill}, stroke: (left: 3pt + ${t.accent}))[`,
        ...headerLines,
        `#linebreak()`,
        inlineToContent(block.body),
        `]`
      );
      break;
    }
    case "answer":
      lines.push(inlineToContent(block.body));
      break;
  }
  const body = lines.slice(prefixLen).join("\n");
  lines.length = prefixLen;
  lines.push(wrapSlot(block, body, assets));
  return lines.join("\n");
}
function preamble(sheet, locale, colophonText) {
  const g2 = sheet.geometry;
  const m = g2.margin;
  const isLandscape = g2.orientation === "landscape";
  const typstLang = getGalleyStrings(locale).print.typstLang;
  const L = [];
  L.push(
    `// galley preamble \u2014 sheet ${sheet.id} "${sheet.title}" (${g2.paper}${isLandscape ? " landscape" : ""}, margins ${m.top}/${m.right}/${m.bottom}/${m.left} cm)`
  );
  const flippedArg = isLandscape ? ", flipped: true" : "";
  const footerArg = colophonText ? `, footer: align(left)[#text(size: 7.5pt, fill: rgb(138, 131, 121), ${typString(colophonText)})]` : "";
  L.push(
    `#set page(paper: ${typString(g2.paper)}${flippedArg}, margin: (top: ${m.top}cm, bottom: ${m.bottom}cm, left: ${m.left}cm, right: ${m.right}cm)${footerArg})`
  );
  L.push(`#set text(size: 10pt, font: ("Liberation Sans", "Liberation Serif", "Libertinus Serif"), lang: ${typString(typstLang)})`);
  L.push(`#show raw: set text(font: ("Liberation Mono", "DejaVu Sans Mono"))`);
  L.push(`#show math.equation: set text(font: ("New Computer Modern Math", "Noto Sans Math"))`);
  L.push(`#set par(justify: true, leading: 0.75em)`);
  L.push(`#set heading(numbering: none)`);
  const firstBlk = sheet.blocks[0];
  const hasOwnBanner = sheet.blocks.some((b) => b.type === "header") || firstBlk?.type === "heading" && (firstBlk.level ?? 1) === 1;
  if (!hasOwnBanner) {
    L.push(`#title(${typString(sheet.title)})`);
  }
  return L;
}
function compileSheet(sheet, assets, locale, opts) {
  const rawDim = PAPER_PT[sheet.geometry.paper];
  const isLandscape = sheet.geometry.orientation === "landscape";
  const pageWidthPt = isLandscape ? rawDim.h : rawDim.w;
  const pageHeightPt = isLandscape ? rawDim.w : rawDim.h;
  const bottomMarginPt = Math.round(sheet.geometry.margin.bottom * PT_PER_CM * 100) / 100;
  const colophonText = resolveColophonText(opts?.colophon, locale);
  const lines = [...preamble(sheet, locale, colophonText), ""];
  const anchors = [];
  let taskCount = 0;
  sheet.blocks.forEach((block, i) => {
    if (block.type === "task") taskCount += 1;
    lines.push(blockTypst(block, i, assets, block.type === "task" ? taskCount : void 0, locale));
    lines.push("");
    anchors.push({ blockId: block.id, hex: anchorHexFor(i) });
  });
  return {
    typ: lines.join("\n"),
    anchors,
    pageHeightPt,
    pageWidthPt,
    bottomMarginPt,
    targetPages: sheet.geometry.targetPages
  };
}
function clusterLines(ys, tol = 2.5) {
  if (ys.length === 0) return [];
  const sorted = [...ys].sort((a, b) => a - b);
  const out = [];
  for (const y of sorted) {
    if (out.length === 0 || y - out[out.length - 1] > tol) out.push(y);
  }
  return out;
}
function parsePageSliceMetrics(svgSlice, maxBodyYPt) {
  const re = /<(\/?)(g|path|image)\b((?:"[^"]*"|'[^']*'|[^"'>])*)\/?>/g;
  const stack = [];
  const textYs = [];
  const anchors = [];
  let maxContentYPt = 0;
  let m;
  while ((m = re.exec(svgSlice)) !== null) {
    const closing = m[1] === "/";
    const name2 = m[2];
    const attrs = m[3] || "";
    const selfClose = /\/\s*>$/.test(m[0]);
    if (closing) {
      if (name2 === "g") stack.pop();
      continue;
    }
    let y = 0;
    let sy = 1;
    const isPageRoot = name2 === "g" && /\bclass="typst-page"/.test(attrs);
    const tr = !isPageRoot ? attrs.match(/transform="([^"]*)"/) : null;
    if (tr) {
      const t = tr[1].match(/translate\(([-\d.]+)[,\s]+([-\d.]+)\)/);
      const sc = tr[1].match(/scale\(([-\d.]+)[,\s]+([-\d.]+)\)/);
      if (t) y = +t[2];
      if (sc) sy = +sc[2];
    }
    const parent = stack[stack.length - 1];
    const curSy = (parent ? parent.sy : 1) * sy;
    const ay = (parent ? parent.ay : 0) + (parent ? parent.sy : 1) * y;
    const roundedY = Math.round(ay * 100) / 100;
    if (name2 === "g") {
      if (/\bclass="typst-text"/.test(attrs)) {
        if (maxBodyYPt === void 0 || roundedY <= maxBodyYPt + 3) {
          textYs.push(roundedY);
          if (roundedY > maxContentYPt) maxContentYPt = roundedY;
        }
      }
      if (!selfClose) {
        stack.push({ ay, sy: curSy });
      }
    } else if (name2 === "image") {
      const hm = attrs.match(/\bheight="([\d.]+)"/);
      const imgBottom = roundedY + (hm ? Math.abs(curSy) * Number(hm[1]) : 0);
      if ((maxBodyYPt === void 0 || imgBottom <= maxBodyYPt + 6) && imgBottom > maxContentYPt) {
        maxContentYPt = Math.round(imgBottom * 100) / 100;
      }
    } else if (name2 === "path" && /\bclass="typst-shape"/.test(attrs)) {
      const fill = attrs.match(/fill="([^"]+)"/);
      if (fill) {
        let anchorY = roundedY;
        if (!tr) {
          const dm = attrs.match(/\bd="M\s*[-\d.]+[,\s]+([-\d.]+)/);
          if (dm) anchorY = Math.round((ay + (parent ? parent.sy : 1) * Number(dm[1])) * 100) / 100;
        }
        anchors.push({ hex: fill[1], yPt: anchorY });
      }
    }
  }
  return {
    lineCount: clusterLines(textYs, 2.5).length,
    maxContentYPt,
    anchors
  };
}
function parseSvgPages(svg, opts) {
  const pageStarts = [];
  const pageRe = /<g class="typst-page"/g;
  let pm;
  while ((pm = pageRe.exec(svg)) !== null) pageStarts.push(pm.index);
  const pageCount = Math.max(1, pageStarts.length);
  const linesPerPage = new Array(pageCount).fill(0);
  const maxContentYPerPage = new Array(pageCount).fill(0);
  const anchors = [];
  if (pageStarts.length === 0) {
    const m = parsePageSliceMetrics(svg, opts?.maxBodyYPt);
    linesPerPage[0] = m.lineCount;
    maxContentYPerPage[0] = m.maxContentYPt;
    for (const a of m.anchors) anchors.push({ hex: a.hex, page: 0, yPt: a.yPt });
  } else {
    const closeSvg = svg.lastIndexOf("</svg>");
    const endBound = closeSvg > pageStarts[0] ? closeSvg : svg.length;
    for (let p = 0; p < pageStarts.length; p++) {
      const start = pageStarts[p];
      const end = p + 1 < pageStarts.length ? pageStarts[p + 1] : endBound;
      const m = parsePageSliceMetrics(svg.slice(start, end), opts?.maxBodyYPt);
      linesPerPage[p] = m.lineCount;
      maxContentYPerPage[p] = m.maxContentYPt;
      for (const a of m.anchors) anchors.push({ hex: a.hex, page: p, yPt: a.yPt });
    }
  }
  return { pageCount, linesPerPage, maxContentYPerPage, anchors };
}
function scopeTypstCss(svgFragment) {
  return svgFragment.replace(/<style[^>]*>([\s\S]*?)<\/style>/g, (_full, css) => {
    const scoped = css.replace(/(^|\}|\s)svg\s*\{/g, "$1svg.typst-doc {").replace(/\.tsel\s+span,\s*\.tsel\s*\{[^}]*\}/g, ".tsel, .tsel span { display: none !important; }");
    return `<style type="text/css">${scoped}</style>`;
  });
}
function namespaceSvgIds(svgFragment, prefix) {
  const ids = /* @__PURE__ */ new Set();
  const idRe = /\bid="([^"]+)"/g;
  let m;
  while ((m = idRe.exec(svgFragment)) !== null) ids.add(m[1]);
  if (ids.size === 0) return svgFragment;
  return svgFragment.replace(/\bid="([^"]+)"/g, (full, id) => ids.has(id) ? `id="${prefix}${id}"` : full).replace(
    /\b(xlink:href|href)="#([^"]+)"/g,
    (full, attr, id) => ids.has(id) ? `${attr}="#${prefix}${id}"` : full
  ).replace(/url\(#([^)]+)\)/g, (full, id) => ids.has(id) ? `url(#${prefix}${id})` : full);
}
function filterPageGlyphDefs(preamble2, pageBody) {
  const used = /* @__PURE__ */ new Set();
  const refRe = /\b(?:xlink:href|href)="#([^"]+)"/g;
  let m;
  while ((m = refRe.exec(pageBody)) !== null) used.add(m[1]);
  return preamble2.replace(/<defs class="glyph">([\s\S]*?)<\/defs>/g, (_full, inner) => {
    const filtered = inner.replace(
      /<path\b[^>]*\bid="([^"]+)"[^>]*\/>/g,
      (tag, id) => used.has(id) ? tag : ""
    );
    return `<defs class="glyph">${filtered}</defs>`;
  });
}
function splitSvgPages(svg, pageCount, perPageDims, scopePrefix = "galley") {
  const count = Math.max(1, pageCount);
  const fallbackDim = perPageDims[0] ?? { wPt: 595.28, hPt: 841.89 };
  const blankPage = (idx) => {
    const dim = perPageDims[idx] ?? fallbackDim;
    return `<svg xmlns="http://www.w3.org/2000/svg" class="typst-doc" viewBox="0 0 ${dim.wPt} ${dim.hPt}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;"></svg>`;
  };
  const openEnd = svg.indexOf(">");
  const closeStart = svg.lastIndexOf("</svg>");
  if (openEnd < 0 || closeStart <= openEnd) {
    return Array.from({ length: count }, (_, i) => blankPage(i));
  }
  const pageStarts = [];
  const pageRe = /<g class="typst-page"/g;
  let pm;
  while ((pm = pageRe.exec(svg)) !== null) pageStarts.push(pm.index);
  if (pageStarts.length === 0) {
    const dim = perPageDims[0] ?? fallbackDim;
    const inner = scopeTypstCss(svg.slice(openEnd + 1, closeStart));
    const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:h5="http://www.w3.org/1999/xhtml" class="typst-doc" viewBox="0 0 ${dim.wPt} ${dim.hPt}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;">${inner}</svg>`;
    const first = namespaceSvgIds(wrapped, `${scopePrefix}_p0_`);
    const out2 = [first];
    for (let i = 1; i < count; i++) out2.push(blankPage(i));
    return out2;
  }
  const preamble2 = scopeTypstCss(svg.slice(openEnd + 1, pageStarts[0]));
  const out = [];
  for (let i = 0; i < count; i++) {
    if (i >= pageStarts.length) {
      out.push(blankPage(i));
      continue;
    }
    const start = pageStarts[i];
    const end = i + 1 < pageStarts.length ? pageStarts[i + 1] : closeStart;
    const rawPage = svg.slice(start, end).replace(/^<g class="typst-page"([^>]*?)\btransform="translate\([^"]*\)"/, '<g class="typst-page"$1transform="translate(0, 0)"');
    const dim = perPageDims[i] ?? fallbackDim;
    const mw = rawPage.match(/\bdata-page-width="([\d.]+)"/);
    const mh = rawPage.match(/\bdata-page-height="([\d.]+)"/);
    const vw = mw ? Number(mw[1]) : dim.wPt;
    const vh = mh ? Number(mh[1]) : dim.hPt;
    const pageDefs = filterPageGlyphDefs(preamble2, rawPage);
    const assembled = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:h5="http://www.w3.org/1999/xhtml" class="typst-doc" viewBox="0 0 ${vw} ${vh}" width="100%" style="display:block;width:100%;height:auto;background:#ffffff;color:#000000;">${pageDefs}${rawPage}</svg>`;
    const safePrefix = scopePrefix.replace(/[^A-Za-z0-9_-]/g, "_");
    out.push(namespaceSvgIds(assembled, `${safePrefix}_p${i}_`));
  }
  return out;
}
function deriveHitBands(anchors, found, pageHeightPt, bottomMarginPt = 56.69, maxContentYPerPage = []) {
  const byPage = /* @__PURE__ */ new Map();
  anchors.forEach((a, docIdx) => {
    const targetHex = a.hex.toLowerCase();
    const hit = found.find((f) => f.hex.toLowerCase() === targetHex);
    if (!hit) return;
    const list = byPage.get(hit.page) ?? [];
    list.push({ blockId: a.blockId, yPt: hit.yPt, docIdx });
    byPage.set(hit.page, list);
  });
  const bands = [];
  const sortedPages = [...byPage.keys()].sort((a, b) => a - b);
  const safePageH = pageHeightPt > 0 ? pageHeightPt : 841.89;
  const bodyLimit = Math.max(48, safePageH - Math.max(0, bottomMarginPt));
  for (const pageIndex of sortedPages) {
    const items = byPage.get(pageIndex);
    items.sort((a, b) => a.yPt !== b.yPt ? a.yPt - b.yPt : a.docIdx - b.docIdx);
    const pageMaxY = maxContentYPerPage[pageIndex] ?? 0;
    for (let k = 0; k < items.length; k++) {
      const cur = items[k];
      const next = items[k + 1];
      const yTop = Math.max(0, Math.min(safePageH - 12, Math.round((cur.yPt - 3) * 100) / 100));
      let yBottom;
      if (next) {
        yBottom = Math.max(yTop + 12, Math.round((next.yPt - 2) * 100) / 100);
      } else {
        const contentBottom = pageMaxY > yTop ? pageMaxY + 14 : yTop + 34;
        yBottom = Math.min(bodyLimit, Math.max(yTop + 18, contentBottom));
      }
      yBottom = Math.min(safePageH, Math.max(yTop + 10, Math.round(yBottom * 100) / 100));
      bands.push({
        pageIndex,
        yTopPt: yTop,
        yBottomPt: yBottom,
        blockId: cur.blockId
      });
    }
  }
  return bands;
}
function deriveReceipt(svg, pages, pageHeightPt, targetPages, anchors, bottomMarginPt = 56.69) {
  const safePageH = pageHeightPt > 0 ? pageHeightPt : 841.89;
  const maxBodyYPt = Math.max(48, safePageH - Math.max(0, bottomMarginPt));
  const { linesPerPage, maxContentYPerPage, anchors: found } = parseSvgPages(svg, { maxBodyYPt });
  const perPage = [];
  for (let p = 0; p < pages; p++) perPage.push(linesPerPage[p] ?? 0);
  const lastPageLineCount = perPage.length > 0 ? perPage[perPage.length - 1] : 0;
  const overflowLinesOnLastPage = targetPages !== void 0 && pages > targetPages ? lastPageLineCount : 0;
  const blockToPage = {};
  for (const a of anchors) {
    const targetHex = a.hex.toLowerCase();
    const hit = found.find((f) => f.hex.toLowerCase() === targetHex);
    blockToPage[a.blockId] = hit ? hit.page : 0;
  }
  const hitBands = deriveHitBands(anchors, found, safePageH, bottomMarginPt, maxContentYPerPage);
  return { pages, perPage, lastPageLineCount, overflowLinesOnLastPage, blockToPage, hitBands };
}
function mapDiagnosticsToBlocks(typ, diags) {
  const markers = [];
  typ.split("\n").forEach((l, i) => {
    const mm = l.match(/\/\/ @@g (\S+)@@/);
    if (mm) markers.push({ line: i + 1, id: mm[1] });
  });
  return diags.map((d) => {
    let blockId = null;
    if (d.line) {
      for (const mk of markers) if (mk.line <= d.line) blockId = mk.id;
    }
    return { message: d.message, blockId, line: d.line };
  });
}
function parseCliDiagnostics(stderr) {
  const out = [];
  const re = /\.typ:(\d+):(\d+)/g;
  const msgRe = /error:\s*([^\n]+)/g;
  const msgs = [];
  let mm;
  while ((mm = msgRe.exec(stderr)) !== null) msgs.push(mm[1].trim());
  let k = 0;
  let m;
  while ((m = re.exec(stderr)) !== null) {
    out.push({ line: +m[1], col: +m[2], message: msgs.length > 0 ? msgs[k % msgs.length] : void 0 });
    k++;
  }
  return out;
}

// src/host/arms/native.ts
import { join as join2 } from "node:path";
import { tmpdir } from "node:os";

// src/host/arms/types.ts
var ArmError = class extends Error {
  code = "compile_failed";
  diagnostics;
  constructor(message, diagnostics = []) {
    super(message);
    this.diagnostics = diagnostics;
  }
};

// src/host/arms/base.ts
function buildShadows(packet, assetBytes) {
  if (!assetBytes) return [];
  const out = [];
  for (const [id, bytes] of Object.entries(assetBytes)) {
    const meta = packet.assets?.[id];
    if (meta) out.push({ path: meta.path, bytes });
  }
  return out;
}
var BaseArm = class {
  _timeMs = 0;
  _warm = false;
  get timeMs() {
    return this._timeMs;
  }
  get warm() {
    return this._warm;
  }
  async render(sheet, packet, assetBytes) {
    const cs = compileSheet(sheet, packet.assets, packet.locale, { colophon: packet.colophon });
    const shadows = buildShadows(packet, assetBytes);
    const t0 = process.hrtime.bigint();
    let out;
    try {
      out = await this.compileTyp(cs.typ, shadows);
    } catch (e) {
      if (e instanceof ArmError) throw e;
      throw new ArmError(`render failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    this._timeMs = Number(process.hrtime.bigint() - t0) / 1e6;
    this._warm = true;
    if (!out.svg || out.pages <= 0) {
      throw new ArmError("compile produced no pages");
    }
    const receipt = deriveReceipt(out.svg, out.pages, cs.pageHeightPt, cs.targetPages, cs.anchors, cs.bottomMarginPt);
    const diagnostics = mapDiagnosticsToBlocks(cs.typ, out.diags ?? []);
    const perPage = Array.from({ length: out.pages }, () => ({ wPt: cs.pageWidthPt, hPt: cs.pageHeightPt }));
    const pageSvgs = splitSvgPages(out.svg, out.pages, perPage, `${packet.id}_${sheet.id}_r${packet.rev}`);
    return {
      sheetId: sheet.id,
      pdf: out.pdf,
      svgPages: pageSvgs.map((s) => Buffer.from(s, "utf8")),
      svg: out.svg,
      pages: out.pages,
      perPage,
      lastPageLineCount: receipt.lastPageLineCount,
      overflowLinesOnLastPage: receipt.overflowLinesOnLastPage,
      blockToPage: receipt.blockToPage,
      hitBands: receipt.hitBands,
      diagnostics,
      compiledAtRev: packet.rev
    };
  }
};

// src/host/arms/fonts.ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
var BUNDLED_FONT_FILES = [
  "LiberationSans-Regular.ttf",
  "LiberationSans-Bold.ttf",
  "LiberationSans-Italic.ttf",
  "LiberationSerif-Regular.ttf",
  "LiberationMono-Regular.ttf",
  "NotoSansMath-Regular.ttf"
];
var cachedFontsDir;
var cachedFontBlobs = null;
function resolveBundledFontsDir() {
  if (cachedFontsDir !== void 0) return cachedFontsDir;
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(moduleDir, "..", "fonts"),
    // built `lib/index.js` → `../fonts`
    resolve(moduleDir, "..", "..", "..", "fonts"),
    // unbundled `src/host/arms/fonts.ts` → `../../../fonts`
    resolve(process.cwd(), "fonts")
  ];
  for (const dir of candidates) {
    if (existsSync(join(dir, BUNDLED_FONT_FILES[0]))) {
      cachedFontsDir = dir;
      return dir;
    }
  }
  cachedFontsDir = null;
  return null;
}
function loadBundledFontBlobs() {
  if (cachedFontBlobs) return cachedFontBlobs;
  const dir = resolveBundledFontsDir();
  if (!dir) {
    cachedFontBlobs = [];
    return cachedFontBlobs;
  }
  const files = readdirSync(dir).filter((f) => /\.(ttf|otf)$/i.test(f)).sort();
  cachedFontBlobs = files.map((f) => readFileSync(join(dir, f)));
  return cachedFontBlobs;
}

// src/host/arms/native.ts
var NativeArm = class extends BaseArm {
  name = "native";
  compiler = null;
  /** Stable virtual root the arm compiles against (need not exist on disk). */
  workspace = join2(tmpdir(), "dsh-galley-native-ws");
  async init() {
    if (this.compiler) return;
    const mod = await import("@myriaddreamin/typst-ts-node-compiler");
    const fontBlobs = loadBundledFontBlobs();
    this.compiler = mod.NodeCompiler.create({
      workspace: this.workspace,
      ...fontBlobs.length > 0 ? { fontArgs: [{ fontBlobs }] } : {}
    });
  }
  compileTyp(typ, shadows) {
    const c = this.compiler;
    if (!c) throw new ArmError("native arm not initialized");
    if (shadows && shadows.length) {
      for (const s of shadows) c.mapShadow(join2(this.workspace, s.path), s.bytes);
    }
    try {
      const r = c.compile({ mainFileContent: typ });
      if (r.hasError()) {
        let msg = "native compile error";
        try {
          const d = r.takeDiagnostics();
          if (d && typeof d === "object") {
            const shorts = d.shortDiagnostics;
            if (Array.isArray(shorts) && shorts.length > 0) {
              msg = shorts.map((s) => s.message ?? "").filter(Boolean).join(" | ") || msg;
            } else if ("message" in d && d.message) {
              msg = String(d.message);
            }
          }
        } catch {
        }
        throw new ArmError(`native compile failed: ${msg}`);
      }
      const doc = r.result;
      const pages = doc.numOfPages ?? 0;
      const pdf = Buffer.from(c.pdf(doc));
      const svg = String(c.svg(doc));
      return { pdf, svg, pages, diags: [] };
    } finally {
      if (shadows && shadows.length) c.resetShadow();
    }
  }
};

// src/host/arms/wasm.ts
var WASM_FORMAT_VECTOR = 0;
var WASM_FORMAT_PDF = 1;
var offlineFetcher = async (url) => {
  throw new Error(`offline font policy: remote fetch blocked (${String(url)})`);
};
function inferPagesFromSvg(svg) {
  const pageMatches = svg.match(/<g class="typst-page"/g);
  if (pageMatches && pageMatches.length > 0) return pageMatches.length;
  const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (!m) return 1;
  const w = Number(m[1]);
  const h = Number(m[2]);
  let pageH = 841.89;
  if (Math.abs(w - 595.28) < 6) pageH = 841.89;
  else if (Math.abs(w - 841.89) < 6) pageH = 595.28;
  else if (Math.abs(w - 612) < 6) pageH = 792;
  else if (Math.abs(w - 792) < 6) pageH = 612;
  return Math.max(1, Math.round(h / pageH));
}
var WasmArm = class extends BaseArm {
  name = "wasm";
  compiler = null;
  renderer = null;
  model = null;
  counter = 0;
  async init() {
    if (this.compiler && this.renderer) return;
    const mod = await import("@myriaddreamin/typst.ts");
    const fontBuffers = loadBundledFontBlobs();
    if (fontBuffers.length === 0) {
      throw new ArmError("wasm arm cannot initialize: bundled fonts/ directory not found");
    }
    const fontArrays = fontBuffers.map((b) => new Uint8Array(b));
    this.model = new mod.MemoryAccessModel();
    this.compiler = mod.createTypstCompiler();
    await this.compiler.init({
      beforeBuild: [
        mod.initOptions.withAccessModel(this.model),
        mod.loadFonts(fontArrays, { assets: false, fetcher: offlineFetcher })
      ]
    });
    this.renderer = mod.createTypstRenderer();
    await this.renderer.init();
  }
  async compileTyp(typ, shadows) {
    const c = this.compiler;
    const r = this.renderer;
    const model = this.model;
    if (!c || !r || !model) throw new ArmError("wasm arm not initialized");
    const path = `/@memory/galley-${this.counter++}.typ`;
    for (const s of shadows ?? []) {
      try {
        model.insertFile(`/@memory/${s.path}`, new Uint8Array(s.bytes), /* @__PURE__ */ new Date());
      } catch {
      }
    }
    model.insertFile(path, new TextEncoder().encode(typ), /* @__PURE__ */ new Date());
    let pdf;
    let vecBytes;
    try {
      const pdfResult = await c.compile({ format: WASM_FORMAT_PDF, mainFilePath: path, diagnostics: "full" });
      if (!pdfResult?.result) {
        const errs = Array.isArray(pdfResult?.diagnostics) ? pdfResult.diagnostics.map((d) => d.message ?? "").filter(Boolean).join(" | ") : "compile produced no PDF artifact";
        throw new Error(errs || "compile produced no PDF artifact");
      }
      pdf = Buffer.from(pdfResult.result);
      const vecResult = await c.compile({ format: WASM_FORMAT_VECTOR, mainFilePath: path, diagnostics: "none" });
      if (!vecResult?.result) {
        throw new Error("compile produced no vector artifact");
      }
      vecBytes = new Uint8Array(vecResult.result);
    } catch (e) {
      throw new ArmError(`wasm compile failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    let svg = "";
    let pages = 1;
    try {
      const rendered = await r.runWithSession(
        { format: "vector", artifactContent: vecBytes },
        async (session) => {
          const info = typeof session.retrievePagesInfo === "function" ? session.retrievePagesInfo() : [];
          const svgStr = await r.renderSvg({ renderSession: session });
          return { svg: svgStr, pages: Array.isArray(info) && info.length > 0 ? info.length : inferPagesFromSvg(svgStr) };
        }
      );
      svg = rendered.svg;
      pages = Math.max(1, rendered.pages);
    } catch (e) {
      throw new ArmError(`wasm svg render failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    return { pdf, svg, pages, diags: [] };
  }
};

// src/host/arms/cli.ts
import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync as readFileSync2, mkdtempSync, rmSync, existsSync as existsSync2, mkdirSync } from "node:fs";
import { tmpdir as tmpdir2 } from "node:os";
import { join as join3, resolve as resolve2, dirname as dirname2 } from "node:path";
var DEFAULT_BIN = resolve2("vendor", "typst", "typst-x86_64-unknown-linux-musl", "typst");
var CliArm = class extends BaseArm {
  name = "cli";
  bin;
  dir = null;
  constructor(bin = DEFAULT_BIN) {
    super();
    this.bin = bin;
  }
  async init() {
    if (!existsSync2(this.bin)) throw new ArmError(`cli binary not found: ${this.bin}`);
    if (!this.dir) this.dir = mkdtempSync(join3(tmpdir2(), "galley-cli-"));
  }
  compileTyp(typ, shadows) {
    if (!this.dir) this.dir = mkdtempSync(join3(tmpdir2(), "galley-cli-"));
    const src = join3(this.dir, "in.typ");
    const pdfOut = join3(this.dir, "out.pdf");
    const svgOut = join3(this.dir, "out.svg");
    for (const s of shadows ?? []) {
      const p = join3(this.dir, s.path);
      mkdirSync(dirname2(p), { recursive: true });
      writeFileSync(p, s.bytes);
    }
    writeFileSync(src, typ, "utf8");
    const diags = [];
    const fontsDir = resolveBundledFontsDir();
    const fontFlags = fontsDir ? ["--font-path", fontsDir] : [];
    try {
      execFileSync(this.bin, ["compile", ...fontFlags, src, pdfOut], { encoding: "utf8", stdio: ["ignore", "ignore", "pipe"] });
      execFileSync(this.bin, ["compile", ...fontFlags, src, svgOut], { encoding: "utf8", stdio: ["ignore", "ignore", "pipe"] });
    } catch (e) {
      const anyErr = e;
      const errText = (typeof anyErr.stderr === "string" ? anyErr.stderr : Buffer.from(anyErr.stderr ?? "").toString("utf8")) || (anyErr.message ?? String(e));
      const parsed = parseCliDiagnostics(errText);
      throw new ArmError(
        `cli compile failed: ${errText.split("\n").find((l) => l.trim()) ?? "unknown error"}`,
        parsed.map((d) => ({ message: d.message ?? "compile error", blockId: null, line: d.line, col: d.col }))
      );
    }
    const pdf = readFileSync2(pdfOut);
    const svg = readFileSync2(svgOut, "utf8");
    return { pdf, svg, pages: inferPagesFromSvg(svg), diags };
  }
  /** Clean up the temp dir (call on arm teardown). */
  dispose() {
    if (this.dir && existsSync2(this.dir)) rmSync(this.dir, { recursive: true, force: true });
    this.dir = null;
  }
};

// src/host/arms/index.ts
async function createArm(name2 = "native") {
  const a = name2 === "native" ? new NativeArm() : name2 === "wasm" ? new WasmArm() : new CliArm();
  await a.init();
  return a;
}
async function createPrimaryArm() {
  const override = process.env.GALLEY_TYPST_ARM?.trim().toLowerCase();
  if (override === "wasm" || override === "cli" || override === "native") {
    const arm = await createArm(override);
    return { arm, available: [override] };
  }
  try {
    const arm = new NativeArm();
    await arm.init();
    return { arm, available: ["native"] };
  } catch (e) {
    const arm = new WasmArm();
    await arm.init();
    return {
      arm,
      available: ["wasm"],
      note: `native unavailable: ${e instanceof Error ? e.message : String(e)}`
    };
  }
}

// src/host/inject.ts
import { randomUUID } from "node:crypto";

// src/host/service.ts
import { createHash as createHash2 } from "node:crypto";

// src/host/docx.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import {
  existsSync as existsSync3,
  mkdtempSync as mkdtempSync2,
  readFileSync as readFileSync3,
  realpathSync,
  rmSync as rmSync2,
  statSync,
  writeFileSync as writeFileSync2
} from "node:fs";
import { tmpdir as tmpdir3 } from "node:os";
import { crc32 as nodeCrc32, deflateRawSync, inflateRawSync } from "node:zlib";
import { dirname as dirname3, join as join4 } from "node:path";
import { Resvg } from "@resvg/resvg-js";
var TWIPS_PER_PT = 20;
var TWIPS_PER_CM = 566.9291338582677;
var EMU_PER_CM = 36e4;
var EMU_PER_PT = 12700;
var PAPER_TWIPS = {
  a4: { w: 11906, h: 16838 },
  // 210 × 297 mm
  letter: { w: 12240, h: 15840 }
  // 8.5 × 11 in
};
var CALLOUT_HEX = {
  info: { fill: "E8F0FE", accent: "1A73E8" },
  hint: { fill: "E6F4EA", accent: "188038" },
  warning: { fill: "FCE8E6", accent: "D93025" }
};
var FIXED_DOS_TIME = 0;
var FIXED_DOS_DATE = 0 << 9 | 1 << 5 | 1;
function escapeXml(raw) {
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function cmToTwips(cm) {
  return Math.max(0, Math.round(cm * TWIPS_PER_CM));
}
function parseIsoTimestamp(raw) {
  if (raw && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(raw)) {
    return raw.endsWith("Z") ? raw : `${raw.replace(/\.\d+$/, "")}Z`;
  }
  return "2026-01-01T00:00:00Z";
}
function probeSvgDimensions(bytes) {
  if (bytes.length < 4) return null;
  const head = bytes.toString("utf8", 0, Math.min(2048, bytes.length));
  if (!head.includes("<svg")) return null;
  const openTag = head.match(/<svg\b[^>]*>/i)?.[0];
  if (!openTag) return null;
  const numAttr = (name2) => {
    const m = openTag.match(new RegExp(`${name2}\\s*=\\s*["']([^"']*)["']`, "i"));
    if (!m || m[1].includes("%")) return null;
    const n = Number.parseFloat(m[1].replace(/(px|pt|cm|mm|in)\s*$/i, ""));
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const w = numAttr("width");
  const h = numAttr("height");
  if (w !== null && h !== null) return { widthPx: Math.round(w), heightPx: Math.round(h) };
  const vb = openTag.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  if (vb) {
    const p = vb[1].trim().split(/[\s,]+/).map(Number.parseFloat);
    if (p.length === 4 && p[2] > 0 && p[3] > 0) {
      return { widthPx: Math.round(p[2]), heightPx: Math.round(p[3]) };
    }
  }
  return null;
}
function isWebpBuffer(bytes) {
  return bytes.length >= 16 && bytes[0] === 82 && // R
  bytes[1] === 73 && // I
  bytes[2] === 70 && // F
  bytes[3] === 70 && // F
  bytes[8] === 87 && // W
  bytes[9] === 69 && // E
  bytes[10] === 66 && // B
  bytes[11] === 80;
}
function probeWebpDimensions(bytes) {
  if (!isWebpBuffer(bytes)) return null;
  let pos = 12;
  while (pos + 8 <= bytes.length) {
    const fourCC = bytes.toString("ascii", pos, pos + 4);
    const chunkSize = bytes.readUInt32LE(pos + 4);
    const dataStart = pos + 8;
    if (fourCC === "VP8X" && dataStart + 10 <= bytes.length) {
      const wMinus1 = bytes[dataStart + 4] | bytes[dataStart + 5] << 8 | bytes[dataStart + 6] << 16;
      const hMinus1 = bytes[dataStart + 7] | bytes[dataStart + 8] << 8 | bytes[dataStart + 9] << 16;
      const widthPx = wMinus1 + 1;
      const heightPx = hMinus1 + 1;
      if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
    } else if (fourCC === "VP8L" && dataStart + 5 <= bytes.length && bytes[dataStart] === 47) {
      const bits = bytes.readUInt32LE(dataStart + 1);
      const widthPx = (bits & 16383) + 1;
      const heightPx = (bits >>> 14 & 16383) + 1;
      if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
    } else if (fourCC === "VP8 " && dataStart + 10 <= bytes.length && bytes[dataStart + 3] === 157 && bytes[dataStart + 4] === 1 && bytes[dataStart + 5] === 42) {
      const widthPx = bytes.readUInt16LE(dataStart + 6) & 16383;
      const heightPx = bytes.readUInt16LE(dataStart + 8) & 16383;
      if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
    }
    pos = dataStart + chunkSize + (chunkSize & 1);
  }
  return null;
}
var cachedSharpDir;
function resolveHostSharpDir() {
  if (cachedSharpDir !== void 0) return cachedSharpDir;
  const rawAnchors = [process.argv[1], process.cwd()].filter(
    (p) => typeof p === "string" && p.trim().length > 0
  );
  const starts = /* @__PURE__ */ new Set();
  for (const a of rawAnchors) {
    starts.add(a);
    try {
      starts.add(realpathSync(a));
    } catch {
    }
  }
  const relCandidates = [
    join4("node_modules", "sharp"),
    join4("node_modules", ".pnpm", "node_modules", "sharp"),
    join4("packages", "plugin", "attachment-local", "node_modules", "sharp")
  ];
  for (const start of starts) {
    let dir = start;
    try {
      if (existsSync3(dir) && statSync(dir).isFile()) dir = dirname3(dir);
    } catch {
    }
    for (let depth = 0; depth < 8; depth += 1) {
      for (const rel of relCandidates) {
        const candidate = join4(dir, rel);
        if (existsSync3(join4(candidate, "package.json"))) {
          cachedSharpDir = candidate;
          return candidate;
        }
      }
      const parent = dirname3(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  cachedSharpDir = null;
  return null;
}
function normalizeWebpAsset(bytes, mimeType) {
  const cleanMime = (mimeType || "image/png").trim().toLowerCase();
  if (cleanMime !== "image/webp" && !isWebpBuffer(bytes)) {
    const dims = probeImageDimensionsOrNull(bytes);
    return {
      bytes,
      mimeType: mimeType || "image/png",
      ...dims ? { widthPx: dims.widthPx, heightPx: dims.heightPx } : {},
      converted: false
    };
  }
  const webpDims = probeWebpDimensions(bytes) ?? { widthPx: 800, heightPx: 600 };
  const w = Math.max(1, webpDims.widthPx);
  const h = Math.max(1, webpDims.heightPx);
  try {
    const sharpDir = resolveHostSharpDir();
    const rawAnchor = process.argv[1] || process.cwd();
    let anchor = rawAnchor;
    try {
      if (existsSync3(rawAnchor) && statSync(rawAnchor).isDirectory()) {
        anchor = join4(rawAnchor, "package.json");
      }
    } catch {
    }
    const script = `
      const { createRequire } = require("node:module");
      const fs = require("node:fs");
      const sharp = process.env.GALLEY_SHARP_DIR
        ? require(process.env.GALLEY_SHARP_DIR)
        : createRequire(process.env.GALLEY_REQ_ANCHOR)("sharp");
      const input = fs.readFileSync(0);
      sharp(input).png().toBuffer().then((b) => process.stdout.write(b)).catch(() => process.exit(2));
    `;
    const decoded = execFileSync2(process.execPath, ["-e", script], {
      input: bytes,
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        GALLEY_REQ_ANCHOR: anchor,
        ...sharpDir ? { GALLEY_SHARP_DIR: sharpDir } : {}
      },
      maxBuffer: 32 * 1024 * 1024,
      timeout: 8e3,
      stdio: ["pipe", "pipe", "ignore"]
    });
    if (decoded && decoded.length > 0) {
      const pngDims = probeImageDimensionsOrNull(decoded) ?? { widthPx: w, heightPx: h };
      return {
        bytes: Buffer.from(decoded),
        mimeType: "image/png",
        widthPx: pngDims.widthPx,
        heightPx: pngDims.heightPx,
        converted: true
      };
    }
  } catch {
  }
  try {
    const decoded = execFileSync2(
      "ffmpeg",
      ["-v", "error", "-f", "webp_pipe", "-i", "pipe:0", "-f", "image2pipe", "-vcodec", "png", "pipe:1"],
      {
        input: bytes,
        maxBuffer: 32 * 1024 * 1024,
        timeout: 8e3,
        stdio: ["pipe", "pipe", "ignore"]
      }
    );
    if (decoded && decoded.length > 0 && decoded[0] === 137 && decoded[1] === 80) {
      const pngDims = probeImageDimensionsOrNull(decoded) ?? { widthPx: w, heightPx: h };
      return {
        bytes: Buffer.from(decoded),
        mimeType: "image/png",
        widthPx: pngDims.widthPx,
        heightPx: pngDims.heightPx,
        converted: true
      };
    }
  } catch {
  }
  if (process.platform === "darwin") {
    let tmpDir = null;
    try {
      tmpDir = mkdtempSync2(join4(tmpdir3(), "galley-webp-"));
      const inPath = join4(tmpDir, "in.webp");
      const outPath = join4(tmpDir, "out.png");
      writeFileSync2(inPath, bytes);
      execFileSync2("sips", ["-s", "format", "png", inPath, "--out", outPath], {
        timeout: 8e3,
        stdio: "ignore"
      });
      if (existsSync3(outPath)) {
        const outSize = statSync(outPath).size;
        if (outSize > 0 && outSize <= 32 * 1024 * 1024) {
          const decoded = readFileSync3(outPath);
          if (decoded.length > 0 && decoded[0] === 137 && decoded[1] === 80) {
            const pngDims = probeImageDimensionsOrNull(decoded) ?? { widthPx: w, heightPx: h };
            return {
              bytes: decoded,
              mimeType: "image/png",
              widthPx: pngDims.widthPx,
              heightPx: pngDims.heightPx,
              converted: true
            };
          }
        }
      }
    } catch {
    } finally {
      if (tmpDir) {
        try {
          rmSync2(tmpDir, { recursive: true, force: true });
        } catch {
        }
      }
    }
  }
  if (bytes.length < 128) {
    try {
      const svgWrapper = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><image width="${w}" height="${h}" href="data:image/webp;base64,${bytes.toString("base64")}"/></svg>`;
      const pngBytes = Buffer.from(
        new Resvg(svgWrapper, { font: { loadSystemFonts: false } }).render().asPng()
      );
      if (pngBytes.length > 0) {
        const pngDims = probeImageDimensionsOrNull(pngBytes) ?? { widthPx: w, heightPx: h };
        return {
          bytes: pngBytes,
          mimeType: "image/png",
          widthPx: pngDims.widthPx,
          heightPx: pngDims.heightPx,
          converted: true
        };
      }
    } catch {
    }
  }
  return {
    bytes,
    mimeType: "image/webp",
    widthPx: w,
    heightPx: h,
    converted: false
  };
}
function probeImageDimensionsOrNull(bytes) {
  const svg = probeSvgDimensions(bytes);
  if (svg) return svg;
  const webp = probeWebpDimensions(bytes);
  if (webp) return webp;
  if (bytes.length >= 24 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) {
    const widthPx = bytes.readUInt32BE(16);
    const heightPx = bytes.readUInt32BE(20);
    if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
  }
  if (bytes.length >= 10 && bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70) {
    const widthPx = bytes.readUInt16LE(6);
    const heightPx = bytes.readUInt16LE(8);
    if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
  }
  if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216) {
    let off = 2;
    while (off + 8 < bytes.length) {
      if (bytes[off] !== 255) {
        off++;
        continue;
      }
      const marker = bytes[off + 1];
      if (marker === 255) {
        off++;
        continue;
      }
      if (marker === 217 || marker === 218) break;
      const segLen = bytes.readUInt16BE(off + 2);
      if (segLen < 2 || off + 2 + segLen > bytes.length) break;
      const isSof = marker >= 192 && marker <= 195 || marker >= 197 && marker <= 199 || marker >= 201 && marker <= 203 || marker >= 205 && marker <= 207;
      if (isSof && segLen >= 7) {
        const heightPx = bytes.readUInt16BE(off + 5);
        const widthPx = bytes.readUInt16BE(off + 7);
        if (widthPx > 0 && heightPx > 0) return { widthPx, heightPx };
      }
      off += 2 + segLen;
    }
  }
  return null;
}
function probeImageDimensions(bytes) {
  return probeImageDimensionsOrNull(bytes) ?? { widthPx: 400, heightPx: 300 };
}
function extFromAsset(meta) {
  const mime = (meta?.mimeType ?? "").toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg") return { ext: "jpg", mime: "image/jpeg" };
  if (mime === "image/gif") return { ext: "gif", mime: "image/gif" };
  if (mime === "image/webp") return { ext: "webp", mime: "image/webp" };
  if (mime === "image/svg+xml") return { ext: "svg", mime: "image/svg+xml" };
  const p = (meta?.path ?? "").toLowerCase();
  if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return { ext: "jpg", mime: "image/jpeg" };
  if (p.endsWith(".gif")) return { ext: "gif", mime: "image/gif" };
  if (p.endsWith(".webp")) return { ext: "webp", mime: "image/webp" };
  if (p.endsWith(".svg")) return { ext: "svg", mime: "image/svg+xml" };
  return { ext: "png", mime: "image/png" };
}
var crcTable = null;
function computeCrc32(buf) {
  if (typeof nodeCrc32 === "function") {
    return nodeCrc32(buf) >>> 0;
  }
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      crcTable[i] = c >>> 0;
    }
  }
  let crc = 4294967295;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
function buildDeterministicZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const raw = entry.data;
    const crc = computeCrc32(raw);
    const compressed = entry.storeOnly ? raw : deflateRawSync(raw, { level: 9 });
    const useStore = entry.storeOnly || compressed.length >= raw.length;
    const payload = useStore ? raw : compressed;
    const method = useStore ? 0 : 8;
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(67324752, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(2048, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(FIXED_DOS_TIME, 10);
    lfh.writeUInt16LE(FIXED_DOS_DATE, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payload.length, 18);
    lfh.writeUInt32LE(raw.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);
    localParts.push(lfh, nameBuf, payload);
    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(33639248, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(2048, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(FIXED_DOS_TIME, 12);
    cdh.writeUInt16LE(FIXED_DOS_DATE, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(payload.length, 20);
    cdh.writeUInt32LE(raw.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);
    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + payload.length;
  }
  const cdBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(101010256, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, cdBuf, eocd]);
}
function renderRunProps(st) {
  const tags = [];
  if (st.code) {
    tags.push('<w:rStyle w:val="CodeChar"/>');
    tags.push('<w:rFonts w:ascii="Liberation Mono" w:hAnsi="Liberation Mono" w:cs="Liberation Mono"/>');
  }
  if (st.bold) tags.push("<w:b/><w:bCs/>");
  if (st.italic) tags.push("<w:i/><w:iCs/>");
  if (st.underline) tags.push('<w:u w:val="single"/>');
  if (st.colorHex) tags.push(`<w:color w:val="${st.colorHex}"/>`);
  if (st.sizeHalfPt) tags.push(`<w:sz w:val="${st.sizeHalfPt}"/><w:szCs w:val="${st.sizeHalfPt}"/>`);
  return tags.length > 0 ? `<w:rPr>${tags.join("")}</w:rPr>` : "";
}
function renderTextRun(text, st = {}) {
  const rPr = renderRunProps(st);
  const lines = text.split("\n");
  const inner = [];
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) inner.push("<w:br/>");
    if (lines[i].length > 0) {
      inner.push(`<w:t xml:space="preserve">${escapeXml(lines[i])}</w:t>`);
    }
  }
  if (inner.length === 0) return "";
  return `<w:r>${rPr}${inner.join("")}</w:r>`;
}
function inlineToOoxml(inlines, inherited = {}) {
  const out = [];
  for (const node of inlines) {
    switch (node.t) {
      case "text":
        out.push(renderTextRun(node.v, inherited));
        break;
      case "strong":
        out.push(inlineToOoxml(node.c, { ...inherited, bold: true }));
        break;
      case "emph":
        out.push(inlineToOoxml(node.c, { ...inherited, italic: true }));
        break;
      case "code":
        out.push(renderTextRun(node.v, { ...inherited, code: true, sizeHalfPt: inherited.sizeHalfPt ?? 19 }));
        break;
      case "cloze": {
        const width = Math.max(6, (node.hint ?? "").length + 4);
        out.push(renderTextRun("\xA0".repeat(width), { ...inherited, underline: true }));
        break;
      }
      case "math": {
        const expr = node.v.trim();
        if (expr.length > 0) {
          out.push(`<m:oMath><m:r><m:t xml:space="preserve">${escapeXml(expr)}</m:t></m:r></m:oMath>`);
        }
        break;
      }
      case "newline":
        out.push(`<w:r>${renderRunProps(inherited)}<w:br/></w:r>`);
        break;
      default:
        break;
    }
  }
  return out.join("");
}
function inlineCharLen(inlines) {
  let n = 0;
  for (const it of inlines) {
    if (it.t === "text" || it.t === "code" || it.t === "math") n += it.v.length;
    else if (it.t === "strong" || it.t === "emph") n += inlineCharLen(it.c);
    else if (it.t === "cloze") n += Math.max(6, (it.hint ?? "").length + 4);
    else if (it.t === "newline") n += 1;
  }
  return n;
}
function splitInlinesTwoColumn(inlines) {
  const total = inlineCharLen(inlines);
  if (total < 16) return null;
  if (inlines.length === 1 && inlines[0].t === "text") {
    const s = inlines[0].v;
    const mid2 = Math.floor(s.length / 2);
    let best = -1;
    let bestDist2 = Infinity;
    for (let i = 8; i <= s.length - 8; i++) {
      if (/\s/.test(s[i])) {
        const d = Math.abs(i - mid2);
        if (d < bestDist2) {
          bestDist2 = d;
          best = i;
        }
      }
    }
    if (best < 0) return null;
    return [[{ t: "text", v: s.slice(0, best).trimEnd() }], [{ t: "text", v: s.slice(best + 1).trimStart() }]];
  }
  const tokens = [];
  for (const it of inlines) {
    if (it.t === "text") {
      const parts = it.v.match(/\S+\s*|\s+/g) ?? [it.v];
      for (const p of parts) tokens.push({ t: "text", v: p });
    } else {
      tokens.push(it);
    }
  }
  const mid = total / 2;
  let acc = 0;
  let splitIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < tokens.length - 1; i++) {
    acc += inlineCharLen([tokens[i]]);
    if (acc >= 8 && total - acc >= 8) {
      const d = Math.abs(acc - mid);
      if (d < bestDist) {
        bestDist = d;
        splitIdx = i + 1;
      }
    }
  }
  if (splitIdx <= 0) return null;
  return [tokens.slice(0, splitIdx), tokens.slice(splitIdx)];
}
function cardInlineCells(block) {
  const body = block.body;
  if (!body || body.length === 0) return [[]];
  const hasLineBreaks = body.some((it) => it.t === "newline" || it.t === "text" && it.v.includes("\n"));
  if (hasLineBreaks) {
    const groups = [];
    let cur = [];
    for (const it of body) {
      if (it.t === "newline") {
        groups.push(cur);
        cur = [];
      } else if (it.t === "text" && it.v.includes("\n")) {
        const parts = it.v.split("\n");
        parts.forEach((p, idx) => {
          if (idx > 0) {
            groups.push(cur);
            cur = [];
          }
          if (p.length > 0) cur.push({ t: "text", v: p });
        });
      } else {
        cur.push(it);
      }
    }
    groups.push(cur);
    const nonEmpty = groups.filter((g2) => g2.length > 0);
    if (nonEmpty.length > 0) return nonEmpty;
  }
  if (body.length > 1) return body.map((it) => [it]);
  return [body];
}
var BORDERLESS_TBL_PR = '<w:tblBorders><w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:tblBorders>';
function singleBordersXml(colorHex, szEighthsPt = 4) {
  return `<w:tblBorders><w:top w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/><w:left w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/><w:bottom w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/><w:right w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/><w:insideH w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/><w:insideV w:val="single" w:sz="${szEighthsPt}" w:space="0" w:color="${colorHex}"/></w:tblBorders>`;
}
function computeColTwips(colCount, totalTwips, colWidths) {
  if (!colWidths || colWidths.length === 0) {
    const base = Math.floor(totalTwips / colCount);
    return Array.from(
      { length: colCount },
      (_, i) => i === colCount - 1 ? totalTwips - base * (colCount - 1) : base
    );
  }
  const fixed = [];
  const flexWeights = [];
  let fixedSum = 0;
  let flexSum = 0;
  for (let i = 0; i < colCount; i++) {
    const spec = colWidths[i];
    if (typeof spec === "number" && Number.isFinite(spec) && spec > 0) {
      fixed.push(null);
      flexWeights.push(spec);
      flexSum += spec;
    } else if (typeof spec === "string") {
      const s = spec.trim();
      const pct = s.match(/^(\d+(?:\.\d+)?)%$/);
      const fr = s.match(/^(\d+(?:\.\d+)?)fr$/);
      const cm = s.match(/^(\d+(?:\.\d+)?)cm$/);
      const mm = s.match(/^(\d+(?:\.\d+)?)mm$/);
      const pt = s.match(/^(\d+(?:\.\d+)?)pt$/);
      if (pct) {
        const w = Math.round(Number(pct[1]) / 100 * totalTwips);
        fixed.push(w);
        flexWeights.push(0);
        fixedSum += w;
      } else if (cm) {
        const w = cmToTwips(Number(cm[1]));
        fixed.push(w);
        flexWeights.push(0);
        fixedSum += w;
      } else if (mm) {
        const w = cmToTwips(Number(mm[1]) / 10);
        fixed.push(w);
        flexWeights.push(0);
        fixedSum += w;
      } else if (pt) {
        const w = Math.round(Number(pt[1]) * TWIPS_PER_PT);
        fixed.push(w);
        flexWeights.push(0);
        fixedSum += w;
      } else if (fr) {
        const val = Math.max(0.1, Number(fr[1]));
        fixed.push(null);
        flexWeights.push(val);
        flexSum += val;
      } else {
        fixed.push(null);
        flexWeights.push(1);
        flexSum += 1;
      }
    } else {
      fixed.push(null);
      flexWeights.push(1);
      flexSum += 1;
    }
  }
  const remaining = Math.max(colCount * 240, totalTwips - fixedSum);
  const out = fixed.map((f, i) => {
    if (f !== null) return Math.max(240, f);
    const share = flexSum > 0 ? flexWeights[i] / flexSum : 1 / colCount;
    return Math.max(240, Math.round(remaining * share));
  });
  const sum = out.reduce((a, b) => a + b, 0);
  if (sum > 0 && Math.abs(sum - totalTwips) > 0) {
    const scale = totalTwips / sum;
    let acc = 0;
    for (let i = 0; i < out.length; i++) {
      if (i === out.length - 1) {
        out[i] = Math.max(240, totalTwips - acc);
      } else {
        out[i] = Math.max(240, Math.round(out[i] * scale));
        acc += out[i];
      }
    }
  }
  return out;
}
function rasterizeSvgToPng(bytes, meta) {
  try {
    const intrinsic = probeSvgDimensions(bytes);
    const widthPx = intrinsic?.widthPx ?? (meta?.widthPx && meta.widthPx > 0 ? meta.widthPx : void 0);
    const fontsDir = resolveBundledFontsDir();
    const opts = {
      font: {
        fontFiles: fontsDir ? BUNDLED_FONT_FILES.map((f) => join4(fontsDir, f)) : void 0,
        loadSystemFonts: !fontsDir,
        defaultFontFamily: "Liberation Sans"
      },
      ...widthPx !== void 0 ? { fitTo: { mode: "width", value: widthPx * 2 } } : {}
    };
    const png = new Resvg(bytes, opts).render().asPng();
    return png.length > 0 ? png : null;
  } catch {
    return null;
  }
}
function registerOrGetMedia(ctx, assetId) {
  const existing = ctx.mediaByAssetId.get(assetId);
  if (existing) return existing;
  const bytes = ctx.assetBytes[assetId];
  if (!bytes || bytes.length === 0) return null;
  const meta = ctx.packet.assets?.[assetId];
  let { ext, mime } = extFromAsset(meta);
  let embedBytes = bytes;
  if (mime === "image/svg+xml") {
    const png = rasterizeSvgToPng(bytes, meta);
    if (png) {
      embedBytes = png;
      ext = "png";
      mime = "image/png";
    }
  } else if (mime === "image/webp" || isWebpBuffer(bytes)) {
    const norm = normalizeWebpAsset(bytes, mime);
    if (norm.converted) {
      embedBytes = norm.bytes;
      ext = "png";
      mime = "image/png";
    }
  }
  const idx = ctx.mediaList.length + 1;
  const embed = {
    relId: `rIdImg${idx}`,
    zipPath: `word/media/${assetId}.${ext}`,
    ext,
    mime,
    bytes: embedBytes,
    docPrId: ctx.nextDocPrId++
  };
  ctx.mediaByAssetId.set(assetId, embed);
  ctx.mediaList.push(embed);
  return embed;
}
function renderMediaParagraphXml(ctx, assetId, alt, maxWidthTwips, explicitWidthCm) {
  const embed = registerOrGetMedia(ctx, assetId);
  if (!embed) {
    return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r>${renderRunProps({ italic: true, colorHex: "666666" })}<w:t xml:space="preserve">${escapeXml(`[Image: ${alt || assetId}]`)}</w:t></w:r></w:p>`;
  }
  const probed = probeImageDimensionsOrNull(embed.bytes);
  const metaDims = ctx.packet.assets?.[assetId];
  const metaW = metaDims?.widthPx && metaDims.widthPx > 0 ? metaDims.widthPx : null;
  const metaH = metaDims?.heightPx && metaDims.heightPx > 0 ? metaDims.heightPx : null;
  const widthPx = probed?.widthPx ?? metaW ?? 400;
  const heightPx = probed?.heightPx ?? metaH ?? 300;
  const maxWidthEmu = Math.round(maxWidthTwips / TWIPS_PER_PT * EMU_PER_PT);
  const desiredWidthEmu = explicitWidthCm && Number.isFinite(explicitWidthCm) && explicitWidthCm > 0 ? Math.min(maxWidthEmu, Math.round(explicitWidthCm * EMU_PER_CM)) : maxWidthEmu;
  const cx = Math.max(91440, desiredWidthEmu);
  const cy = Math.max(91440, Math.round(cx * (heightPx / Math.max(1, widthPx))));
  const docPrId = ctx.nextDocPrId++;
  const safeAlt = escapeXml(alt || assetId);
  const safeName = escapeXml(`${assetId}.${embed.ext}`);
  return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${safeName}" descr="${safeAlt}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${safeName}" descr="${safeAlt}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${embed.relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
function wrapTableCell(widthTwips, innerXml, extraTcPr = "") {
  const body = innerXml.trim().endsWith("</w:p>") ? innerXml : `${innerXml}<w:p/>`;
  return `<w:tc><w:tcPr><w:tcW w:w="${widthTwips}" w:type="dxa"/>${extraTcPr}</w:tcPr>${body}</w:tc>`;
}
function renderBlockCoreXml(ctx, block, availTwips) {
  const isDe = ctx.locale === "de";
  const pStr = getGalleyStrings(ctx.locale).print;
  switch (block.type) {
    case "header": {
      const f = block.fields ?? { titel: "" };
      const labelColW = Math.min(cmToTwips(4), Math.round(availTwips * 0.4));
      const valColW = Math.max(400, availTwips - labelColW);
      const rowsXml = [];
      const metaRows = [];
      if (f.fach) metaRows.push({ label: isDe ? "Fach" : "Subject", value: f.fach });
      if (f.klasse) {
        const cleanVal = f.klasse.replace(/^(?:Group|Klasse)\s*:\s*/i, "");
        metaRows.push({ label: isDe ? "Klasse" : "Group", value: cleanVal });
      }
      if (f.meta) {
        metaRows.push({ label: "Info", value: f.meta });
      }
      if (f.datum) metaRows.push({ label: isDe ? "Datum" : "Date", value: f.datum });
      if (f.name !== void 0) {
        const hasVal = f.name.trim().length > 0;
        metaRows.push({
          label: "Name",
          value: hasVal ? f.name : "\xA0".repeat(28),
          underlineValue: true
        });
      }
      for (const row of metaRows) {
        const lblCell = wrapTableCell(
          labelColW,
          `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>${renderTextRun(row.label, { bold: true, colorHex: "555555", sizeHalfPt: 18 })}</w:p>`
        );
        const valCell = wrapTableCell(
          valColW,
          `<w:p><w:pPr><w:spacing w:before="20" w:after="20"/></w:pPr>${renderTextRun(row.value, { underline: row.underlineValue, sizeHalfPt: 19 })}</w:p>`
        );
        rowsXml.push(`<w:tr>${lblCell}${valCell}</w:tr>`);
      }
      const parts = [];
      if (f.titel || f.subtitle) {
        const hasSub = Boolean(f.subtitle && f.subtitle.trim().length > 0);
        if (f.titel) {
          const bdrXml = !hasSub ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="AAAAAA"/></w:pBdr>' : "";
          parts.push(
            `<w:p><w:pPr><w:spacing w:before="0" w:after="${hasSub ? 20 : 80}"/>${bdrXml}</w:pPr>${renderTextRun(f.titel, { bold: true, sizeHalfPt: 32 })}</w:p>`
          );
        }
        if (hasSub) {
          parts.push(
            `<w:p><w:pPr><w:spacing w:before="0" w:after="80"/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="AAAAAA"/></w:pBdr></w:pPr>${renderTextRun(f.subtitle, { colorHex: "555555", sizeHalfPt: 21 })}</w:p>`
          );
        }
      }
      if (rowsXml.length > 0) {
        parts.push(
          `<w:tbl><w:tblPr><w:tblW w:w="${availTwips}" w:type="dxa"/>${BORDERLESS_TBL_PR}<w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${labelColW}"/><w:gridCol w:w="${valColW}"/></w:tblGrid>` + rowsXml.join("") + "</w:tbl>"
        );
      }
      return parts.join("");
    }
    case "heading": {
      const level = Math.max(1, Math.min(3, block.level ?? 1));
      return `<w:p><w:pPr><w:pStyle w:val="Heading${level}"/></w:pPr>${inlineToOoxml(block.body)}</w:p>`;
    }
    case "prose":
      return `<w:p>${inlineToOoxml(block.body)}</w:p>`;
    case "source_text": {
      const parts = [];
      if (block.title) {
        parts.push(
          `<w:p><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="40"/></w:pPr>${renderTextRun(block.title, { bold: true })}</w:p>`
        );
      }
      parts.push(`<w:p>${inlineToOoxml(block.body)}</w:p>`);
      if (block.provenance) {
        const cite = formatProvenanceCitation(block.provenance, ctx.locale);
        if (cite) {
          parts.push(
            `<w:p><w:pPr><w:spacing w:before="20" w:after="80"/></w:pPr>${renderTextRun(cite, { italic: true, colorHex: "666666", sizeHalfPt: 17 })}</w:p>`
          );
        }
      }
      return parts.join("");
    }
    case "task": {
      const firstNode = block.body?.[0];
      const leadingText = firstNode?.t === "text" ? firstNode.v : firstNode?.t === "strong" && firstNode.c?.[0]?.t === "text" ? firstNode.c[0].v : "";
      const alreadyNumbered = /^\s*(?:Task|Problem|Question|Exercise|Aufgabe)\s+\d+\b/i.test(leadingText);
      if (alreadyNumbered) {
        return `<w:p>${inlineToOoxml(block.body)}</w:p>`;
      }
      const taskNum = ctx.taskIndexByBlockId.get(block.id);
      const bodyStartsWithColon = /^\s*:/.test(leadingText);
      const prefixLabel = taskNum ? `${pStr.taskPrefix} ${taskNum}${bodyStartsWithColon ? "" : ":"}` : `${pStr.taskPrefix}${bodyStartsWithColon ? "" : ":"}`;
      return `<w:p>${renderTextRun(`${prefixLabel} `, { bold: true })}${inlineToOoxml(block.body)}</w:p>`;
    }
    case "table": {
      const cols = Math.max(1, block.headers.length, ...block.rows.map((r) => r.length));
      const colTwips = computeColTwips(cols, availTwips, block.colWidths);
      const gridXml = `<w:tblGrid>${colTwips.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>`;
      const isEmptyFillIn = (cells) => serializeInlines(cells).trim().length === 0;
      const hdrCells = [];
      for (let ci = 0; ci < cols; ci++) {
        const cellInlines = block.headers[ci] ?? [];
        const cellRuns = inlineToOoxml(cellInlines, { bold: true });
        hdrCells.push(
          wrapTableCell(
            colTwips[ci],
            `<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>${cellRuns}</w:p>`,
            '<w:shd w:val="clear" w:color="auto" w:fill="F5F5F5"/>'
          )
        );
      }
      const headerRowXml = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${hdrCells.join("")}</w:tr>`;
      const HANDWRITING_ROW_TWIPS = 480;
      const bodyRowsXml = block.rows.map((row) => {
        const rowCells = [];
        let rowHasEmpty = false;
        for (let ci = 0; ci < cols; ci++) {
          if (isEmptyFillIn(row[ci] ?? [])) rowHasEmpty = true;
        }
        for (let ci = 0; ci < cols; ci++) {
          const cellInlines = row[ci] ?? [];
          const before = rowHasEmpty ? 80 : 40;
          const after = rowHasEmpty ? 80 : 40;
          rowCells.push(
            wrapTableCell(
              colTwips[ci],
              `<w:p><w:pPr><w:spacing w:before="${before}" w:after="${after}"/></w:pPr>${inlineToOoxml(cellInlines)}</w:p>`
            )
          );
        }
        const trPr = rowHasEmpty ? `<w:trPr><w:trHeight w:val="${HANDWRITING_ROW_TWIPS}" w:hRule="atLeast"/></w:trPr>` : "";
        return `<w:tr>${trPr}${rowCells.join("")}</w:tr>`;
      });
      return `<w:tbl><w:tblPr><w:tblW w:w="${availTwips}" w:type="dxa"/>${singleBordersXml("B4B4B4", 4)}<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>` + gridXml + headerRowXml + bodyRowsXml.join("") + "</w:tbl>";
    }
    case "callout": {
      const tone = block.tone ?? "info";
      const colors = CALLOUT_HEX[tone];
      const label = pStr.calloutLabels[tone] ?? tone;
      const calloutTitle = typeof block.title === "string" && block.title.trim() ? block.title.trim() : null;
      const headerXml = calloutTitle ? `${renderTextRun(calloutTitle, { bold: true })}<w:r><w:br/></w:r>` : `${renderTextRun(label, { bold: true, colorHex: colors.accent, sizeHalfPt: 18 })}<w:r><w:br/></w:r>`;
      return `<w:p><w:pPr><w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="${colors.accent}"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="${colors.fill}"/><w:ind w:left="160" w:right="160"/><w:spacing w:before="100" w:after="100"/></w:pPr>` + headerXml + inlineToOoxml(block.body) + "</w:p>";
    }
    case "answer": {
      const firstNode = block.body?.[0];
      const leadingText = firstNode?.t === "text" ? firstNode.v : firstNode?.t === "strong" && firstNode.c?.[0]?.t === "text" ? firstNode.c[0].v : "";
      const alreadyPrefixed = /^\s*(?:Answer|Solution|Lösung)\b/i.test(leadingText);
      let prefixXml = "";
      if (!alreadyPrefixed && block.dependsOn && block.dependsOn.length > 0) {
        const originId = block.dependsOn[0].id;
        const taskNum = ctx.taskIndexByBlockId.get(originId);
        const label = isDe ? taskNum ? `L\xF6sung (${pStr.taskPrefix} ${taskNum}): ` : "L\xF6sung: " : taskNum ? `Answer (${pStr.taskPrefix} ${taskNum}): ` : "Answer: ";
        prefixXml = renderTextRun(label, { bold: true });
      }
      return `<w:p>${prefixXml}${inlineToOoxml(block.body)}</w:p>`;
    }
  }
}
function renderBlockWithSlotXml(ctx, block) {
  const slot = block.slot ?? { mode: "full" };
  const totalW = ctx.contentWidthTwips;
  switch (slot.mode) {
    case "media-right":
    case "media-left": {
      const gutterTwips = 160;
      const mediaW = Math.round((totalW - gutterTwips) * 0.35);
      const textW = totalW - mediaW;
      const bodyXml = renderBlockCoreXml(ctx, block, textW - 120);
      const imgXml = slot.asset ? renderMediaParagraphXml(ctx, slot.asset.id, slot.asset.alt, mediaW - 120, slot.asset.widthCm) : "<w:p/>";
      const leftCell = slot.mode === "media-left" ? wrapTableCell(mediaW, imgXml) : wrapTableCell(textW, bodyXml);
      const rightCell = slot.mode === "media-left" ? wrapTableCell(textW, bodyXml) : wrapTableCell(mediaW, imgXml);
      const col1W = slot.mode === "media-left" ? mediaW : textW;
      const col2W = slot.mode === "media-left" ? textW : mediaW;
      return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${BORDERLESS_TBL_PR}<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${col1W}"/><w:gridCol w:w="${col2W}"/></w:tblGrid><w:tr>${leftCell}${rightCell}</w:tr></w:tbl>`;
    }
    case "media-below": {
      const bodyXml = renderBlockCoreXml(ctx, block, totalW);
      const imgXml = slot.asset ? renderMediaParagraphXml(ctx, slot.asset.id, slot.asset.alt, totalW, slot.asset.widthCm) : "";
      return `${bodyXml}${imgXml}`;
    }
    case "two-column": {
      const body = block.body;
      const split = body ? splitInlinesTwoColumn(body) : null;
      if (!split) {
        return renderBlockCoreXml(ctx, block, totalW);
      }
      const col1W = Math.floor(totalW / 2);
      const col2W = totalW - col1W;
      const c1 = wrapTableCell(col1W, `<w:p>${inlineToOoxml(split[0])}</w:p>`);
      const c2 = wrapTableCell(col2W, `<w:p>${inlineToOoxml(split[1])}</w:p>`);
      return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${BORDERLESS_TBL_PR}<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${col1W}"/><w:gridCol w:w="${col2W}"/></w:tblGrid><w:tr>${c1}${c2}</w:tr></w:tbl>`;
    }
    case "card-grid": {
      const cols = slot.columns ?? 3;
      const heightTwips = cmToTwips(slot.cardHeightCm ?? 6);
      const colWidths = computeColTwips(cols, totalW);
      const cells = cardInlineCells(block);
      const rowsXml = [];
      for (let r = 0; r < cells.length; r += cols) {
        const rowTcs = [];
        for (let c = 0; c < cols; c++) {
          const item = cells[r + c];
          const pXml = item ? `<w:p>${inlineToOoxml(item)}</w:p>` : "<w:p/>";
          rowTcs.push(
            wrapTableCell(
              colWidths[c],
              pXml,
              '<w:shd w:val="clear" w:color="auto" w:fill="FBFBFB"/>'
            )
          );
        }
        rowsXml.push(
          `<w:tr><w:trPr><w:trHeight w:val="${heightTwips}" w:hRule="atLeast"/></w:trPr>${rowTcs.join("")}</w:tr>`
        );
      }
      return `<w:tbl><w:tblPr><w:tblW w:w="${totalW}" w:type="dxa"/>${singleBordersXml("828282", 4)}<w:tblCellMar><w:top w:w="120" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>` + rowsXml.join("") + "</w:tbl>";
    }
    default:
      return renderBlockCoreXml(ctx, block, totalW);
  }
}
function buildContentTypesXml(mediaExts, hasFooter = false) {
  const defaults = [
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>'
  ];
  const sortedExts = [...mediaExts.entries()].sort(([a], [b]) => a.localeCompare(b));
  for (const [ext, mime] of sortedExts) {
    defaults.push(`<Default Extension="${escapeXml(ext)}" ContentType="${escapeXml(mime)}"/>`);
  }
  const footerOverride = hasFooter ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : "";
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + defaults.join("") + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' + footerOverride + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/><Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>';
}
function buildFooterXml(colophonText) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Liberation Sans" w:hAnsi="Liberation Sans" w:cs="Liberation Sans"/><w:color w:val="8A8379"/><w:sz w:val="15"/><w:szCs w:val="15"/></w:rPr><w:t xml:space="preserve">${escapeXml(colophonText)}</w:t></w:r></w:p></w:ftr>`;
}
function buildRootRelsXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>';
}
function buildDocumentRelsXml(mediaList, hasFooter = false) {
  const rels = [
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    '<Relationship Id="rIdNumbering" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>'
  ];
  if (hasFooter) {
    rels.push(
      '<Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>'
    );
  }
  for (const m of mediaList) {
    const relTarget = m.zipPath.replace(/^word\//, "");
    rels.push(
      `<Relationship Id="${m.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${escapeXml(relTarget)}"/>`
    );
  }
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels.join("") + "</Relationships>";
}
function buildStylesXml(locale) {
  const langTag = locale === "de" ? "de-DE" : "en-US";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Liberation Sans" w:hAnsi="Liberation Sans" w:cs="Liberation Sans"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="${langTag}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr></w:style><w:style w:type="character" w:styleId="CodeChar"><w:name w:val="CodeChar"/><w:rPr><w:rFonts w:ascii="Liberation Mono" w:hAnsi="Liberation Mono" w:cs="Liberation Mono"/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr></w:style></w:styles>`;
}
function buildNumberingXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr><w:rPr><w:b/><w:bCs/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num></w:numbering>';
}
function buildCorePropsXml(sheet, packet, agentBlockIds) {
  const created = parseIsoTimestamp(packet.createdAt);
  const modified = parseIsoTimestamp(packet.updatedAt);
  const blockList = agentBlockIds.length > 0 ? agentBlockIds.join(", ") : "none";
  const comments = `Co-authored with DeepSeek Harness (dsh-galley); AI-assisted blocks: ${blockList}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escapeXml(sheet.title)}</dc:title><dc:creator>dsh-galley</dc:creator><dc:description>${escapeXml(comments)}</dc:description><cp:lastModifiedBy>dsh-galley</cp:lastModifiedBy><cp:revision>${Math.max(1, packet.rev)}</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">${escapeXml(created)}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${escapeXml(modified)}</dcterms:modified></cp:coreProperties>`;
}
function buildAppPropsXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>DeepSeek Harness (dsh-galley)</Application></Properties>';
}
function buildCustomPropsXml(agentBlockIds, packetId) {
  const fmtid = "{D5CDD505-2E9C-101B-9397-08002B2CF9AE}";
  const blockList = agentBlockIds.length > 0 ? agentBlockIds.join(", ") : "none";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><property fmtid="${fmtid}" pid="2" name="AIAssistance"><vt:bool>true</vt:bool></property><property fmtid="${fmtid}" pid="3" name="AIAssistedBlocks"><vt:lpwstr>${escapeXml(blockList)}</vt:lpwstr></property><property fmtid="${fmtid}" pid="4" name="GalleyPacketId"><vt:lpwstr>${escapeXml(packetId)}</vt:lpwstr></property></Properties>`;
}
function exportSheetDocx(sheet, packet, assetBytes = {}) {
  const locale = packet.locale === "de" ? "de" : "en";
  const geom = sheet.geometry;
  const isLandscape = geom.orientation === "landscape";
  const basePaper = PAPER_TWIPS[geom.paper] ?? PAPER_TWIPS.a4;
  const pageW = isLandscape ? basePaper.h : basePaper.w;
  const pageH = isLandscape ? basePaper.w : basePaper.h;
  const marginTop = cmToTwips(geom.margin.top);
  const marginRight = cmToTwips(geom.margin.right);
  const marginBottom = cmToTwips(geom.margin.bottom);
  const marginLeft = cmToTwips(geom.margin.left);
  const contentWidthTwips = Math.max(2880, pageW - marginLeft - marginRight);
  const taskIndexByBlockId = /* @__PURE__ */ new Map();
  for (const sid of packet.sheetOrder) {
    const sh = packet.sheets[sid];
    if (!sh) continue;
    let n = 0;
    for (const b of sh.blocks) {
      if (b.type === "task") {
        n += 1;
        taskIndexByBlockId.set(b.id, n);
      }
    }
  }
  const ctx = {
    packet,
    sheet,
    locale,
    contentWidthTwips,
    assetBytes,
    mediaByAssetId: /* @__PURE__ */ new Map(),
    mediaList: [],
    nextDocPrId: 1,
    taskIndexByBlockId
  };
  const bodyParts = [];
  const firstBlk = sheet.blocks[0];
  const hasOwnBanner = sheet.blocks.some((b) => b.type === "header") || firstBlk?.type === "heading" && (firstBlk.level ?? 1) === 1;
  if (!hasOwnBanner && sheet.title.trim().length > 0) {
    bodyParts.push(
      `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${renderTextRun(sheet.title)}</w:p>`
    );
  }
  let sectionLineNumbers;
  for (const block of sheet.blocks) {
    if (block.type === "source_text" && block.lineNumbers && !sectionLineNumbers) {
      sectionLineNumbers = block.lineNumbers;
    }
    if (block.pageBreakBefore === true) {
      bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    }
    const xml = renderBlockWithSlotXml(ctx, block);
    if (xml) bodyParts.push(xml);
    if (xml.endsWith("</w:tbl>")) {
      bodyParts.push('<w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr></w:p>');
    }
  }
  if (bodyParts.length === 0) {
    bodyParts.push("<w:p/>");
  }
  const colophonText = resolveColophonText(packet.colophon, locale);
  const footerRefXml = colophonText ? '<w:footerReference w:type="default" r:id="rIdFooter1"/>' : "";
  const lnNumXml = sectionLineNumbers ? `<w:lnNumType w:countBy="${Math.max(1, sectionLineNumbers.every)}" w:start="${Math.max(1, sectionLineNumbers.start ?? 1)}" w:restart="newPage"/>` : "";
  const orientAttr = isLandscape ? ' w:orient="landscape"' : "";
  const sectPrXml = "<w:sectPr>" + footerRefXml + `<w:pgSz w:w="${pageW}" w:h="${pageH}"${orientAttr}/><w:pgMar w:top="${marginTop}" w:right="${marginRight}" w:bottom="${marginBottom}" w:left="${marginLeft}" w:header="708" w:footer="708" w:gutter="0"/>` + lnNumXml + "</w:sectPr>";
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>${bodyParts.join("")}${sectPrXml}</w:body></w:document>`;
  const agentBlockIds = sheet.blocks.filter((b) => b.origin === "agent").map((b) => b.id);
  const mediaExts = /* @__PURE__ */ new Map();
  for (const m of ctx.mediaList) mediaExts.set(m.ext, m.mime);
  const hasFooter = colophonText !== null;
  const zipEntries = [
    { name: "[Content_Types].xml", data: Buffer.from(buildContentTypesXml(mediaExts, hasFooter), "utf8") },
    { name: "_rels/.rels", data: Buffer.from(buildRootRelsXml(), "utf8") },
    { name: "docProps/app.xml", data: Buffer.from(buildAppPropsXml(), "utf8") },
    { name: "docProps/core.xml", data: Buffer.from(buildCorePropsXml(sheet, packet, agentBlockIds), "utf8") },
    { name: "docProps/custom.xml", data: Buffer.from(buildCustomPropsXml(agentBlockIds, packet.id), "utf8") },
    { name: "word/_rels/document.xml.rels", data: Buffer.from(buildDocumentRelsXml(ctx.mediaList, hasFooter), "utf8") },
    { name: "word/document.xml", data: Buffer.from(documentXml, "utf8") },
    ...colophonText !== null ? [{ name: "word/footer1.xml", data: Buffer.from(buildFooterXml(colophonText), "utf8") }] : [],
    { name: "word/numbering.xml", data: Buffer.from(buildNumberingXml(), "utf8") },
    { name: "word/styles.xml", data: Buffer.from(buildStylesXml(locale), "utf8") },
    ...ctx.mediaList.map((m) => ({ name: m.zipPath, data: m.bytes, storeOnly: true }))
  ];
  return buildDeterministicZip(zipEntries);
}

// src/host/store.ts
import { createHash, randomBytes } from "node:crypto";
import {
  mkdirSync as mkdirSync2,
  rmSync as rmSync3,
  readFileSync as readFileSync4,
  writeFileSync as writeFileSync3,
  copyFileSync,
  renameSync,
  unlinkSync,
  readdirSync as readdirSync2,
  existsSync as existsSync4,
  openSync,
  writeSync,
  closeSync,
  fsyncSync
} from "node:fs";
import { join as join5, basename, dirname as dirname4 } from "node:path";
var UNDO_DEPTH = 50;
var JOURNAL_KEEP = 3;
var MAX_ASSETS_PER_PACKET = 20;
var StoreError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.code = code;
  }
};
function canonicalJson(value) {
  if (value === null || typeof value !== "object") {
    if (typeof value === "string") return JSON.stringify(value.normalize("NFC").replace(/\\/g, "/"));
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  const obj = value;
  const keys = Object.keys(obj).filter((k) => obj[k] !== void 0).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(obj[k])).join(",") + "}";
}
function hashContent(value) {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}
function validateProvenance(raw) {
  if (raw === void 0) return { provenance: void 0, error: null };
  if (raw === null) return { provenance: null, error: null };
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { provenance: void 0, error: "invalid_op" };
  }
  const obj = raw;
  if (typeof obj.sourceId !== "string" || obj.sourceId.trim().length === 0) {
    return { provenance: void 0, error: "invalid_op" };
  }
  const out = { sourceId: obj.sourceId.trim() };
  for (const key of ["quoteSha256", "citation", "locator"]) {
    const val = obj[key];
    if (val === void 0 || val === null || val === "") continue;
    if (typeof val !== "string") return { provenance: void 0, error: "invalid_op" };
    const trimmed = val.trim();
    if (trimmed.length > 0) out[key] = trimmed;
  }
  if (obj.mode !== void 0 && obj.mode !== null && obj.mode !== "") {
    if (obj.mode !== "verbatim" && obj.mode !== "adapted") {
      return { provenance: void 0, error: "invalid_op" };
    }
    out.mode = obj.mode;
  }
  return { provenance: out, error: null };
}
function blockContentProjection(block) {
  const b = block;
  const out = {
    type: b.type,
    dependsOn: b.dependsOn,
    slot: b.slot
  };
  if (b.fields !== void 0) out.fields = b.fields;
  if (b.body !== void 0) out.body = b.body;
  if (b.level !== void 0) out.level = b.level;
  if (b.numbered !== void 0) out.numbered = b.numbered;
  if (b.headers !== void 0) out.headers = b.headers;
  if (b.rows !== void 0) out.rows = b.rows;
  if (b.colWidths !== void 0) out.colWidths = b.colWidths;
  if (b.tone !== void 0) out.tone = b.tone;
  if (b.title !== void 0) out.title = b.title;
  if (b.lineNumbers !== void 0) out.lineNumbers = b.lineNumbers;
  if (b.pageBreakBefore === true) out.pageBreakBefore = true;
  if (b.provenance !== void 0) out.provenance = b.provenance;
  return out;
}
function hashBlock(block) {
  return hashContent(blockContentProjection(block));
}
function computeStale(block, byId) {
  for (const dep of block.dependsOn) {
    const target = byId.get(dep.id);
    if (!target) {
      return { state: "stale_missing_origin", origin: dep.id, sinceHash: dep.sinceHash };
    }
    if (target.hash !== dep.sinceHash) {
      return { state: "stale_dependency", origin: dep.id, sinceHash: dep.sinceHash };
    }
  }
  return null;
}
function recomputeStale(packet) {
  const byId = /* @__PURE__ */ new Map();
  for (const sid of packet.sheetOrder) for (const b of packet.sheets[sid].blocks) byId.set(b.id, b);
  for (const [, b] of byId) b.stale = computeStale(b, byId);
}
function createsCycle(from, to, byId) {
  if (from === to) return true;
  const seen = /* @__PURE__ */ new Set();
  const stack = [to];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (cur === from) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    const b = byId.get(cur);
    if (b) for (const d of b.dependsOn) stack.push(d.id);
  }
  return false;
}
function allocateBlockId(packet) {
  const used = /* @__PURE__ */ new Set();
  for (const sid of packet.sheetOrder) for (const b of packet.sheets[sid].blocks) used.add(b.id);
  let n = packet.nextBlockSeq;
  while (used.has(`b${n}`)) n++;
  return `b${n}`;
}
function findBlock(packet, id) {
  for (const sid of packet.sheetOrder) {
    const sheet = packet.sheets[sid];
    const index = sheet.blocks.findIndex((b) => b.id === id);
    if (index >= 0) return { sheet, index, block: sheet.blocks[index] };
  }
  return null;
}
var GalleyStore = class {
  root;
  /** @param root default `<cwd>/.dsh/galley`. Pass a temp dir for hermetic tests. */
  constructor(root) {
    this.root = root ?? join5(process.cwd(), ".dsh", "galley");
  }
  dir(id) {
    return join5(this.root, id);
  }
  packetPath(id) {
    return join5(this.dir(id), "packet.json");
  }
  journalPath(id) {
    return join5(this.dir(id), "journal.json");
  }
  undoPath(id) {
    return join5(this.dir(id), "undo.json");
  }
  redoPath(id) {
    return join5(this.dir(id), "redo.json");
  }
  bumpRev(id, note, actor) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    packet.rev += 1;
    packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({
      rev: packet.rev,
      at: packet.updatedAt,
      ...actor ? { actor } : {},
      note
    });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    return packet;
  }
  listJournal(id) {
    return this.readJson(this.journalPath(id), []);
  }
  create(packet) {
    const dir = this.dir(packet.id);
    mkdirSync2(dir, { recursive: true });
    packet.rev = 1;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    packet.createdAt = now;
    packet.updatedAt = now;
    this.atomicWrite(this.packetPath(packet.id), JSON.stringify(packet, null, 2));
    this.atomicWrite(this.undoPath(packet.id), JSON.stringify([JSON.parse(JSON.stringify(packet))]));
    this.atomicWrite(this.journalPath(packet.id), JSON.stringify([{ rev: 1, at: now, note: "create" }]));
    return packet;
  }
  load(id) {
    const p = this.packetPath(id);
    if (!existsSync4(p)) return null;
    const packet = JSON.parse(readFileSync4(p, "utf8"));
    recomputeStale(packet);
    return packet;
  }
  list() {
    if (!existsSync4(this.root)) return [];
    return readdirSync2(this.root, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "templates" && existsSync4(join5(this.root, e.name, "packet.json"))).map((e) => {
      const p = this.load(e.name);
      return {
        id: p.id,
        title: p.title,
        template: p.template,
        reviewMode: p.reviewMode ?? "auto",
        rev: p.rev,
        updatedAt: p.updatedAt
      };
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
  }
  delete(id) {
    const dir = this.dir(id);
    if (!existsSync4(dir)) throw new StoreError("not_found", `packet ${id} not found`);
    if (this.getActivePacket() === id) {
      const remaining = this.list().filter((p) => p.id !== id);
      if (remaining.length > 0) this.setActivePacket(remaining[0].id);
      else this.clearActivePacket();
    }
    rmSync3(dir, { recursive: true, force: true });
    this.pruneSessionPackets(id);
  }
  renamePacket(id, title, actor = "human") {
    const trimmed = title.trim();
    if (!trimmed) throw new StoreError("invalid_op", "packet title must be non-empty");
    let oldTitle = "";
    return this.commit(
      id,
      null,
      (p) => {
        oldTitle = p.title;
        p.title = trimmed;
        return null;
      },
      { actor, note: () => `packet.title "${oldTitle}"\u2192"${trimmed}" (${actor})` }
    ).packet;
  }
  setReviewMode(id, mode, actor = "human") {
    if (mode !== "auto" && mode !== "review") {
      throw new StoreError("invalid_op", `invalid reviewMode '${String(mode)}'`);
    }
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const prevMode = packet.reviewMode ?? "auto";
    packet.reviewMode = mode;
    packet.rev += 1;
    packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({
      rev: packet.rev,
      at: packet.updatedAt,
      actor,
      note: `reviewMode ${prevMode}\u2192${mode} (${actor})`
    });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    return packet;
  }
  setColophon(id, colophon, actor = "human") {
    const norm = normalizeColophonInput(colophon);
    if (!norm.ok) {
      throw new StoreError("invalid_op", "colophon must be boolean, string, or null");
    }
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    let value = norm.value;
    if (actor === "agent" && value === "eu-ai-reviewed") value = "eu-ai-draft";
    if (value === true) {
      packet.colophon = true;
    } else if (typeof value === "string" && value.length > 0) {
      packet.colophon = value;
    } else {
      delete packet.colophon;
    }
    packet.rev += 1;
    packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({
      rev: packet.rev,
      at: packet.updatedAt,
      actor,
      note: `colophon ${packet.colophon === void 0 ? "off" : JSON.stringify(packet.colophon)} (${actor})`
    });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    return packet;
  }
  updatePacket(id, patch, actor = "human") {
    const diffs = [];
    let colNorm;
    if ("colophon" in patch) {
      const n = normalizeColophonInput(patch.colophon);
      if (!n.ok) throw new StoreError("invalid_op", "colophon must be boolean, string, or null");
      colNorm = actor === "agent" && n.value === "eu-ai-reviewed" ? "eu-ai-draft" : n.value;
    }
    if (patch.locale !== void 0 && patch.locale !== "en" && patch.locale !== "de") {
      throw new StoreError("invalid_op", `invalid locale '${String(patch.locale)}' (expected 'en' or 'de')`);
    }
    if (patch.title !== void 0 && !patch.title.trim()) {
      throw new StoreError("invalid_op", "packet title must be non-empty");
    }
    return this.commit(
      id,
      null,
      (p) => {
        if (patch.title !== void 0) {
          const nextTitle = patch.title.trim();
          if (nextTitle !== p.title) diffs.push(`title "${p.title}"\u2192"${nextTitle}"`);
          p.title = nextTitle;
        }
        if (patch.locale !== void 0) {
          const prevLoc = p.locale ?? "en";
          p.locale = patch.locale;
          if (prevLoc !== patch.locale) diffs.push(`locale ${prevLoc}\u2192${patch.locale}`);
        }
        if ("colophon" in patch) {
          if (colNorm === true) {
            p.colophon = true;
            diffs.push("colophon=true");
          } else if (typeof colNorm === "string" && colNorm.length > 0) {
            p.colophon = colNorm;
            diffs.push(`colophon=${JSON.stringify(colNorm)}`);
          } else {
            delete p.colophon;
            diffs.push("colophon=off");
          }
        }
        return null;
      },
      {
        actor,
        note: () => `packet.update ${diffs.length > 0 ? diffs.join(", ") : "noop"} (${actor})`
      }
    ).packet;
  }
  duplicatePacket(id, newTitle) {
    const src = this.load(id);
    if (!src) throw new StoreError("not_found", `packet ${id} not found`);
    const b32 = "abcdefghijklmnopqrstuvwxyz234567";
    const rand = randomBytes(8);
    let newSuffix = "";
    for (let i = 0; i < 8; i++) newSuffix += b32[rand[i] & 31];
    const newId = `p-${newSuffix}`;
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = newId;
    copy.title = newTitle?.trim() || `${src.title} (Kopie)`;
    this.create(copy);
    const srcAssetsDir = join5(this.dir(id), "assets");
    if (existsSync4(srcAssetsDir)) {
      const dstAssetsDir = join5(this.dir(newId), "assets");
      mkdirSync2(dstAssetsDir, { recursive: true });
      for (const entry of readdirSync2(srcAssetsDir)) {
        copyFileSync(join5(srcAssetsDir, entry), join5(dstAssetsDir, entry));
      }
    }
    this.setActivePacket(newId);
    return this.load(newId);
  }
  // ── Sheet CRUD (all committed through undo-safe single commit path) ───────
  addSheet(id, opts) {
    let createdSheetId = "s1";
    let createdTitle = "";
    const actor = opts?.actor ?? "human";
    const res = this.commit(
      id,
      null,
      (p) => {
        let n = p.sheetOrder.length + 1;
        while (p.sheets[`s${n}`]) n++;
        createdSheetId = `s${n}`;
        const geometry = {
          paper: opts?.paper ?? "a4",
          orientation: opts?.orientation ?? "portrait",
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
          ...opts?.targetPages !== void 0 && opts.targetPages > 0 ? { targetPages: Math.floor(opts.targetPages) } : {}
        };
        createdTitle = opts?.title?.trim() || `Sheet ${p.sheetOrder.length + 1}`;
        p.sheets[createdSheetId] = {
          id: createdSheetId,
          title: createdTitle,
          geometry,
          blocks: []
        };
        p.sheetOrder.push(createdSheetId);
        return null;
      },
      { actor, note: () => `sheet-add ${createdSheetId} "${createdTitle}" (${actor})` }
    );
    return { packet: res.packet, sheetId: createdSheetId };
  }
  renameSheet(id, sheetId, title, actor = "human") {
    const trimmed = title.trim();
    if (!trimmed) throw new StoreError("invalid_op", "sheet title must be non-empty");
    let oldTitle = "";
    return this.commit(
      id,
      null,
      (p) => {
        const sh = p.sheets[sheetId];
        if (!sh) throw new StoreError("invalid_op", `sheet ${sheetId} not found`);
        oldTitle = sh.title;
        sh.title = trimmed;
        return null;
      },
      { actor, note: () => `sheet ${sheetId}.title "${oldTitle}"\u2192"${trimmed}" (${actor})` }
    ).packet;
  }
  updateSheet(id, sheetId, patch, actor = "human") {
    const diffs = [];
    return this.commit(
      id,
      null,
      (p) => {
        const sh = p.sheets[sheetId];
        if (!sh) throw new StoreError("invalid_op", `sheet ${sheetId} not found`);
        if (patch.title !== void 0) {
          const t = patch.title.trim();
          if (!t) throw new StoreError("invalid_op", "sheet title must be non-empty");
          if (t !== sh.title) diffs.push(`title "${sh.title}"\u2192"${t}"`);
          sh.title = t;
        }
        if ("targetPages" in patch) {
          const prevTp = sh.geometry.targetPages ?? null;
          const tp = patch.targetPages;
          if (tp === null || tp === void 0 || tp === 0) {
            delete sh.geometry.targetPages;
            if (prevTp !== null) diffs.push(`targetPages ${prevTp}\u2192null`);
          } else if (typeof tp === "number" && Number.isFinite(tp) && tp >= 1) {
            const nextTp = Math.floor(tp);
            sh.geometry.targetPages = nextTp;
            if (prevTp !== nextTp) diffs.push(`targetPages ${prevTp ?? "null"}\u2192${nextTp}`);
          } else {
            throw new StoreError("invalid_op", "targetPages must be positive integer or 0/null to clear");
          }
        }
        if (patch.orientation !== void 0) {
          if (patch.orientation !== "portrait" && patch.orientation !== "landscape") {
            throw new StoreError("invalid_op", `invalid orientation '${String(patch.orientation)}'`);
          }
          const prevOr = sh.geometry.orientation ?? "portrait";
          sh.geometry.orientation = patch.orientation;
          if (prevOr !== patch.orientation) diffs.push(`orientation ${prevOr}\u2192${patch.orientation}`);
        }
        if (patch.paper !== void 0) {
          if (patch.paper !== "a4" && patch.paper !== "letter") {
            throw new StoreError("invalid_op", `invalid paper '${String(patch.paper)}'`);
          }
          const prevPaper = sh.geometry.paper;
          sh.geometry.paper = patch.paper;
          if (prevPaper !== patch.paper) diffs.push(`paper ${prevPaper}\u2192${patch.paper}`);
        }
        return null;
      },
      {
        actor,
        note: () => `sheet ${sheetId} ${diffs.length > 0 ? diffs.join(", ") : "updated"} (${actor})`
      }
    ).packet;
  }
  removeSheet(id, sheetId, actor = "human") {
    return this.commit(
      id,
      null,
      (p) => {
        if (!p.sheets[sheetId]) throw new StoreError("invalid_op", `sheet ${sheetId} not found`);
        if (p.sheetOrder.length <= 1) throw new StoreError("invalid_op", "cannot remove the last remaining sheet");
        delete p.sheets[sheetId];
        p.sheetOrder = p.sheetOrder.filter((sid) => sid !== sheetId);
        return null;
      },
      { actor, note: `sheet-remove ${sheetId} (${actor})` }
    ).packet;
  }
  reorderSheet(id, sheetId, direction) {
    return this.commit(id, null, (p) => {
      const idx = p.sheetOrder.indexOf(sheetId);
      if (idx < 0) throw new StoreError("invalid_op", `sheet ${sheetId} not found`);
      const swapIdx = direction === "left" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= p.sheetOrder.length) return null;
      const nextOrder = [...p.sheetOrder];
      const tmp = nextOrder[idx];
      nextOrder[idx] = nextOrder[swapIdx];
      nextOrder[swapIdx] = tmp;
      p.sheetOrder = nextOrder;
      return null;
    }).packet;
  }
  // ── Workspace Template Blueprints (.dsh/galley/templates/<slug>.json) ─────
  templatesDir() {
    return join5(this.root, "templates");
  }
  saveAsTemplate(packetId, opts) {
    const packet = this.load(packetId);
    if (!packet) throw new StoreError("not_found", `packet ${packetId} not found`);
    const title = opts?.title?.trim() || packet.title;
    const rawSlug = (opts?.id?.trim() || title).normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").toLowerCase() || "template";
    const reserved = /* @__PURE__ */ new Set(["worksheet", "rfc", "generic"]);
    const id = reserved.has(rawSlug) ? `${rawSlug}-template` : rawSlug;
    const blueprint = {
      id,
      title,
      description: opts?.description?.trim() || void 0,
      ...packet.locale ? { locale: packet.locale } : {},
      ...packet.colophon !== void 0 ? { colophon: packet.colophon } : {},
      source: "workspace",
      sheets: packet.sheetOrder.map((sid) => {
        const sh = packet.sheets[sid];
        return {
          id: sh.id,
          title: sh.title,
          geometry: JSON.parse(JSON.stringify(sh.geometry)),
          starterBlocks: sh.blocks.map((b) => {
            const proj = blockContentProjection(b);
            if (proj.slot && typeof proj.slot === "object" && "asset" in proj.slot) {
              proj.slot = { mode: "full" };
            }
            proj.dependsOn = [];
            return proj;
          })
        };
      })
    };
    this.atomicWrite(join5(this.templatesDir(), `${id}.json`), JSON.stringify(blueprint, null, 2));
    return blueprint;
  }
  listSavedTemplates() {
    const dir = this.templatesDir();
    if (!existsSync4(dir)) return [];
    const out = [];
    for (const entry of readdirSync2(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const parsed = this.readJson(join5(dir, entry.name), null);
      if (parsed && typeof parsed.id === "string" && Array.isArray(parsed.sheets)) {
        out.push({ ...parsed, source: "workspace" });
      }
    }
    return out.sort((a, b) => a.title.localeCompare(b.title));
  }
  deleteSavedTemplate(templateId) {
    const safe = templateId.replace(/[^A-Za-z0-9_-]/g, "");
    if (!safe) return false;
    const p = join5(this.templatesDir(), `${safe}.json`);
    if (!existsSync4(p)) return false;
    unlinkSync(p);
    return true;
  }
  // ── active packet (M1.5 H4): the packet tools operate on by default ──────
  // Persisted per-store (single file) so a headless tool session can omit
  // `packetId` and address the most recently opened/active packet.
  activePath() {
    return join5(this.root, "active.json");
  }
  setActivePacket(id) {
    this.atomicWrite(this.activePath(), JSON.stringify({ packetId: id }));
  }
  getActivePacket() {
    const v = this.readJson(this.activePath(), null);
    return v && typeof v.packetId === "string" ? v.packetId : null;
  }
  clearActivePacket() {
    try {
      unlinkSync(this.activePath());
    } catch {
    }
  }
  // ── per-session active packet bindings (<root>/sessions.json, M4.2b) ──────
  sessionsPath() {
    return join5(this.root, "sessions.json");
  }
  readSessionMap() {
    const raw = this.readJson(this.sessionsPath(), null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "string" && k.trim() && v.trim()) {
        out[k] = v;
      }
    }
    return out;
  }
  setSessionPacket(sessionId, packetId) {
    const sid = sessionId.trim();
    const pid = packetId.trim();
    if (!sid || !pid) return;
    const map = this.readSessionMap();
    if (map[sid] === pid) return;
    map[sid] = pid;
    this.atomicWrite(this.sessionsPath(), JSON.stringify(map, null, 2));
  }
  getSessionPacket(sessionId) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const map = this.readSessionMap();
    const pid = map[sid];
    if (!pid) return null;
    if (!existsSync4(this.packetPath(pid))) {
      delete map[sid];
      this.atomicWrite(this.sessionsPath(), JSON.stringify(map, null, 2));
      return null;
    }
    return pid;
  }
  getPacketSessionId(packetId) {
    const pid = packetId.trim();
    if (!pid || !existsSync4(this.packetPath(pid))) return null;
    const entries = Object.entries(this.readSessionMap());
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      if (entries[i][1] === pid) return entries[i][0];
    }
    return null;
  }
  getPinnedPacketIds() {
    return new Set(Object.values(this.readSessionMap()));
  }
  pruneSessionPackets(deletedPacketId) {
    if (!existsSync4(this.sessionsPath())) return;
    const map = this.readSessionMap();
    let changed = false;
    for (const [sid, pid] of Object.entries(map)) {
      if (pid === deletedPacketId) {
        delete map[sid];
        changed = true;
      }
    }
    if (changed) {
      this.atomicWrite(this.sessionsPath(), JSON.stringify(map, null, 2));
    }
  }
  // ── per-session pinned export subfolder (<root>/export-folders.json, #W8-EXPORTS-1) ──
  exportFoldersPath() {
    return join5(this.root, "export-folders.json");
  }
  readExportFoldersMap() {
    const raw = this.readJson(this.exportFoldersPath(), null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!k.trim() || !v || typeof v !== "object" || Array.isArray(v)) continue;
      const rec = v;
      if (typeof rec.folder === "string" && /^[a-z0-9][a-z0-9._-]{0,79}$/.test(rec.folder)) {
        out[k] = { folder: rec.folder, locked: rec.locked === true };
      }
    }
    return out;
  }
  slugifyChatExportFolder(rawTitle) {
    const de = rawTitle.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss");
    return de.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").toLowerCase().replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
  }
  getSessionExportFolder(sessionId) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const map = this.readExportFoldersMap();
    return map[sid]?.folder ?? null;
  }
  /**
   * Resolve and persist a clean per-chat subfolder under `galley-exports/<folder>/`.
   * - Once locked to a non-fallback chat title, later chat renames will NOT split exports across two folders.
   * - If two distinct chats in the same course share the same title slug, appends a short deterministic
   *   session suffix (`-<shortId>`) so different chats never collide.
   */
  resolveSessionExportFolder(sessionId, candidateTitle, opts) {
    const sid = sessionId.trim();
    if (!sid) return null;
    const map = this.readExportFoldersMap();
    const existing = map[sid];
    const cleanSlug = typeof candidateTitle === "string" && candidateTitle.trim().length > 0 ? this.slugifyChatExportFolder(candidateTitle) : "";
    if (existing && (existing.locked || !cleanSlug || opts?.isFallbackTitle)) {
      return existing.folder;
    }
    if (!cleanSlug) {
      return existing?.folder ?? null;
    }
    const collision = Object.entries(map).some(
      ([otherSid, entry]) => otherSid !== sid && entry.folder === cleanSlug
    );
    let folder = cleanSlug;
    if (collision) {
      const shortId = sid.replace(/^session-/i, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 6) || "chat";
      folder = `${cleanSlug.slice(0, 56).replace(/-+$/g, "")}-${shortId}`;
    }
    const locked = opts?.isFallbackTitle !== true;
    if (!existing || existing.folder !== folder || existing.locked !== locked) {
      map[sid] = { folder, locked };
      this.atomicWrite(this.exportFoldersPath(), JSON.stringify(map, null, 2));
    }
    return folder;
  }
  /**
   * The single commit path (spec 01 §4). `expect`, when given, must match the
   * current content hash of that block or the commit throws `conflict` (409).
   * `apply` mutates the loaded packet in place; the store then re-hashes every
   * block, recomputes staleness, bumps rev, and journals atomically.
   */
  commit(id, expect, apply2, meta) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    if (expect) {
      const found = findBlock(packet, expect.blockId);
      if (!found) throw new StoreError("not_found", `block ${expect.blockId} not found`);
      if (found.block.hash !== expect.baseHash) {
        throw new StoreError("conflict", `block ${expect.blockId} changed (base hash mismatch)`);
      }
    }
    const prevSnapshot = JSON.parse(JSON.stringify(packet));
    const touchedId = apply2(packet);
    const byId = /* @__PURE__ */ new Map();
    for (const sid of packet.sheetOrder) for (const b of packet.sheets[sid].blocks) byId.set(b.id, b);
    for (const [bid, blk] of byId) {
      for (const dep of blk.dependsOn ?? []) {
        if (createsCycle(bid, dep.id, byId)) {
          throw new StoreError("cycle", `block ${bid} creates a dependency cycle`);
        }
      }
    }
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid].blocks) b.hash = hashBlock(b);
    }
    recomputeStale(packet);
    packet.rev += 1;
    packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    const touched = touchedId ? findBlock(packet, touchedId) : null;
    const changeHash = touched ? touched.block.hash : null;
    const resolvedNote = typeof meta?.note === "function" ? meta.note() : meta?.note ?? (touchedId ? `edit ${touchedId}${meta?.actor ? ` (${meta.actor})` : ""}` : "edit");
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({
      rev: packet.rev,
      at: packet.updatedAt,
      ...meta?.actor ? { actor: meta.actor } : {},
      note: resolvedNote
    });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    const undo = this.readJson(this.undoPath(id), []);
    undo.push(prevSnapshot);
    while (undo.length > UNDO_DEPTH) undo.shift();
    this.atomicWrite(this.undoPath(id), JSON.stringify(undo));
    this.atomicWrite(this.redoPath(id), "[]");
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    return { packet, rev: packet.rev, changeHash };
  }
  /** Pop the last snapshot and restore it; rev strictly increases (+1, spec 01 §1). */
  undo(id) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const undo = this.readJson(this.undoPath(id), []);
    if (undo.length === 0) throw new StoreError("no_undo", `no undo history for ${id}`);
    const prev = undo.pop();
    this.atomicWrite(this.undoPath(id), JSON.stringify(undo));
    const redo = this.readJson(this.redoPath(id), []);
    redo.push(JSON.parse(JSON.stringify(packet)));
    while (redo.length > UNDO_DEPTH) redo.shift();
    this.atomicWrite(this.redoPath(id), JSON.stringify(redo));
    prev.rev = packet.rev + 1;
    prev.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    recomputeStale(prev);
    this.atomicWrite(this.packetPath(id), JSON.stringify(prev, null, 2));
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({ rev: prev.rev, at: prev.updatedAt, note: "undo" });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    return { packet: prev, rev: prev.rev };
  }
  /** Re-apply the most recently undone snapshot; rev strictly increases (+1). */
  redo(id) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const redo = this.readJson(this.redoPath(id), []);
    if (redo.length === 0) throw new StoreError("no_redo", `no redo history for ${id}`);
    const next = redo.pop();
    this.atomicWrite(this.redoPath(id), JSON.stringify(redo));
    const undo = this.readJson(this.undoPath(id), []);
    undo.push(JSON.parse(JSON.stringify(packet)));
    while (undo.length > UNDO_DEPTH) undo.shift();
    this.atomicWrite(this.undoPath(id), JSON.stringify(undo));
    next.rev = packet.rev + 1;
    next.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    recomputeStale(next);
    this.atomicWrite(this.packetPath(id), JSON.stringify(next, null, 2));
    const journal = this.readJson(this.journalPath(id), []);
    journal.push({ rev: next.rev, at: next.updatedAt, note: "redo" });
    this.atomicWrite(this.journalPath(id), JSON.stringify(journal.slice(-JOURNAL_KEEP)));
    return { packet: next, rev: next.rev };
  }
  undoDepth(id) {
    return this.readJson(this.undoPath(id), []).length;
  }
  redoDepth(id) {
    return this.readJson(this.redoPath(id), []).length;
  }
  /**
   * Read-only lookup of a prior snapshot at or before `targetRev` from the
   * undo ring (used by `inject.ts` to compute exact changed-block deltas even
   * after session resume). Returns null if pruned or unavailable.
   */
  snapshotAtRev(id, targetRev) {
    if (targetRev <= 0) return null;
    const undo = this.readJson(this.undoPath(id), []);
    for (let i = undo.length - 1; i >= 0; i--) {
      if (undo[i].rev === targetRev) return undo[i];
    }
    for (let i = undo.length - 1; i >= 0; i--) {
      if (undo[i].rev < targetRev) return undo[i];
    }
    return null;
  }
  // ── proposals + annotations (bump packet.rev so rev-polling observes deltas) ──
  addProposal(id, proposal, opts) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const next = [...this.readJson(join5(this.dir(id), "proposals.json"), []), proposal];
    this.atomicWrite(join5(this.dir(id), "proposals.json"), JSON.stringify(next));
    if (opts?.bumpRev !== false) {
      this.bumpRev(id, `proposal ${proposal.id} (${proposal.op ?? "patch"} ${proposal.targetBlockId})`, "agent");
    }
    return proposal;
  }
  listProposals(id) {
    return this.readJson(join5(this.dir(id), "proposals.json"), []);
  }
  setProposalStatus(id, proposalId, status, opts) {
    const list = this.listProposals(id);
    const p = list.find((x) => x.id === proposalId);
    if (!p) return null;
    p.status = status;
    this.atomicWrite(join5(this.dir(id), "proposals.json"), JSON.stringify(list));
    if (opts?.bumpRev !== false) this.bumpRev(id, `proposal ${proposalId} ${status} (human)`, "human");
    return p;
  }
  /**
   * Accept a proposal (spec 01 §7, M2.5 unified review gate):
   * - Supports all 4 proposal ops (`insert` | `patch` | `move` | `remove`).
   * - Sets block `origin = 'human'` (settled human approval — accepting a
   *   suggestion never hands ownership away to unguarded agent rewrites).
   * - Refreshes outgoing `dependsOn` `sinceHash` edges to current origin hashes.
   */
  applyProposal(id, proposalId) {
    const proposal = this.listProposals(id).find((p) => p.id === proposalId);
    if (!proposal) throw new StoreError("proposal_not_found", `proposal ${proposalId} not found`);
    if (proposal.status !== "pending") {
      throw new StoreError("invalid_op", `proposal ${proposalId} is already ${proposal.status}`);
    }
    const op = proposal.op ?? "patch";
    const expect = op === "insert" ? null : { blockId: proposal.targetBlockId, baseHash: proposal.baseHash };
    this.commit(id, expect, (p) => {
      if (op === "insert") {
        const sid = proposal.sheetId ?? p.sheetOrder[0];
        const sh = p.sheets[sid];
        if (!sh) throw new StoreError("invalid_op", `sheet ${sid} not found`);
        const candidate = JSON.parse(JSON.stringify(proposal.proposedPatch.block));
        const existing = findBlock(p, candidate.id);
        if (existing) candidate.id = allocateBlockId(p);
        candidate.origin = "human";
        candidate.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
        candidate.hash = hashBlock(candidate);
        const beforeId = typeof proposal.proposedPatch.beforeId === "string" ? proposal.proposedPatch.beforeId : void 0;
        const idx = beforeId ? sh.blocks.findIndex((x) => x.id === beforeId) : sh.blocks.length;
        sh.blocks.splice(idx < 0 ? sh.blocks.length : idx, 0, candidate);
        p.nextBlockSeq += 1;
        return candidate.id;
      }
      if (op === "move") {
        const from = findBlock(p, proposal.targetBlockId);
        if (!from) throw new StoreError("not_found", `block ${proposal.targetBlockId} not found`);
        const targetSid = proposal.proposedPatch.toSheetId ?? proposal.sheetId ?? from.sheet.id;
        const targetSheet = p.sheets[targetSid];
        if (!targetSheet) throw new StoreError("invalid_op", `target sheet ${targetSid} not found`);
        from.sheet.blocks.splice(from.index, 1);
        let to = targetSheet.blocks.length;
        const toBeforeId = proposal.proposedPatch.toBeforeId;
        const toAfterId = proposal.proposedPatch.toAfterId;
        if (toBeforeId) to = targetSheet.blocks.findIndex((x) => x.id === toBeforeId);
        if (toAfterId) {
          const i = targetSheet.blocks.findIndex((x) => x.id === toAfterId);
          to = i >= 0 ? i + 1 : targetSheet.blocks.length;
        }
        from.block.origin = "human";
        targetSheet.blocks.splice(to < 0 ? targetSheet.blocks.length : to, 0, from.block);
        return from.block.id;
      }
      if (op === "remove") {
        const found = findBlock(p, proposal.targetBlockId);
        if (!found) throw new StoreError("not_found", `block ${proposal.targetBlockId} not found`);
        found.sheet.blocks.splice(found.index, 1);
        return null;
      }
      const located = findBlock(p, proposal.targetBlockId);
      if (!located) throw new StoreError("not_found", `block ${proposal.targetBlockId} not found`);
      const b = located.block;
      for (const [k, v] of Object.entries(proposal.proposedPatch)) {
        if (k === "body") {
          b.body = typeof v === "string" ? parseInlines(v) : Array.isArray(v) ? v : parseInlines(String(v));
        } else if (k === "slot") {
          b.slot = v === null ? { mode: "full" } : v;
        } else if (k === "pageBreakBefore") {
          if (v === true) b.pageBreakBefore = true;
          else delete b.pageBreakBefore;
        } else if (k === "provenance") {
          const provRes = validateProvenance(v);
          if (provRes.error) throw new StoreError(provRes.error, "invalid provenance");
          if (provRes.provenance === null) delete b.provenance;
          else if (provRes.provenance !== void 0) b.provenance = provRes.provenance;
        } else if (k !== "origin" && k !== "id" && k !== "hash") {
          b[k] = v;
        }
      }
      if (Array.isArray(b.dependsOn) && b.dependsOn.length > 0) {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        b.dependsOn = b.dependsOn.map((d) => {
          const origin = findBlock(p, d.id);
          return origin ? { id: d.id, sinceHash: origin.block.hash, at: now } : d;
        });
      }
      b.origin = "human";
      return proposal.targetBlockId;
    });
    const updated = this.setProposalStatus(id, proposalId, "accepted", { bumpRev: false });
    return updated;
  }
  acceptAllProposals(id) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const pending = this.listProposals(id).filter((p) => p.status === "pending");
    const accepted = [];
    const conflicted = [];
    for (const prop of pending) {
      try {
        this.applyProposal(id, prop.id);
        accepted.push(prop.id);
      } catch (err) {
        if (err instanceof StoreError && (err.code === "conflict" || err.code === "not_found")) {
          this.setProposalStatus(id, prop.id, "conflicted", { bumpRev: false });
          conflicted.push(prop.id);
        } else {
          throw err;
        }
      }
    }
    if (accepted.length === 0 && conflicted.length > 0) {
      this.bumpRev(id, "proposals conflicted");
    }
    return { accepted, conflicted, rev: this.load(id).rev };
  }
  addAnnotation(id, annotation) {
    if (!this.load(id)) throw new StoreError("not_found", `packet ${id} not found`);
    let normalized = annotation;
    if (annotation.provenance !== void 0) {
      const provRes = validateProvenance(annotation.provenance);
      if (provRes.error || provRes.provenance === null) {
        throw new StoreError("invalid_op", "invalid annotation provenance");
      }
      normalized = { ...annotation, provenance: provRes.provenance };
    }
    const list = this.readJson(join5(this.dir(id), "annotations.json"), []);
    list.push(normalized);
    this.atomicWrite(join5(this.dir(id), "annotations.json"), JSON.stringify(list));
    this.bumpRev(id, `annotation ${normalized.id} on ${normalized.blockId} (${normalized.author})`, normalized.author);
    return normalized;
  }
  listAnnotations(id, blockId) {
    const list = this.readJson(join5(this.dir(id), "annotations.json"), []);
    return blockId ? list.filter((a) => a.blockId === blockId) : list;
  }
  setAnnotationResolved(id, annotationId, resolved, actor = "human") {
    const list = this.listAnnotations(id);
    const a = list.find((x) => x.id === annotationId);
    if (!a) return null;
    a.resolved = resolved;
    this.atomicWrite(join5(this.dir(id), "annotations.json"), JSON.stringify(list));
    this.bumpRev(id, `annotation ${annotationId} ${resolved ? "resolved" : "unresolved"} (${actor})`, actor);
    return a;
  }
  /**
   * In-place edit of an annotation's `body` (and optional `provenance`), preserving
   * `id`, `blockId`, `createdAtRev`, `author`, and `resolved`.
   */
  updateAnnotation(id, annotationId, patch, actor = "human") {
    const list = this.listAnnotations(id);
    const a = list.find((x) => x.id === annotationId);
    if (!a) return null;
    if (patch.body !== void 0) a.body = patch.body;
    if (patch.provenance !== void 0) {
      if (patch.provenance === null) {
        delete a.provenance;
      } else {
        const provRes = validateProvenance(patch.provenance);
        if (provRes.error || !provRes.provenance) {
          throw new StoreError("invalid_op", "invalid annotation provenance");
        }
        a.provenance = provRes.provenance;
      }
    }
    this.atomicWrite(join5(this.dir(id), "annotations.json"), JSON.stringify(list));
    this.bumpRev(id, `annotation ${annotationId} edited (${actor})`, actor);
    return a;
  }
  removeAnnotation(id, annotationId, actor = "human") {
    const list = this.listAnnotations(id);
    const idx = list.findIndex((x) => x.id === annotationId);
    if (idx < 0) return false;
    list.splice(idx, 1);
    this.atomicWrite(join5(this.dir(id), "annotations.json"), JSON.stringify(list));
    this.bumpRev(id, `annotation ${annotationId} removed (${actor})`, actor);
    return true;
  }
  // ── assets (metadata in packet; bytes in assets/ dir) ─────────────────────
  addAsset(id, meta, bytes, opts) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const existing = packet.assets ?? {};
    if (!(meta.id in existing) && Object.keys(existing).length >= MAX_ASSETS_PER_PACKET) {
      throw new StoreError("asset_limit", `packet ${id} already holds ${MAX_ASSETS_PER_PACKET} assets`);
    }
    const assetsDir = join5(this.dir(id), "assets");
    mkdirSync2(assetsDir, { recursive: true });
    writeFileSync3(join5(assetsDir, basename(meta.path)), bytes);
    packet.assets = { ...existing, [meta.id]: meta };
    const mSeq = meta.id.match(/^a(\d+)$/);
    if (mSeq) packet.nextAssetSeq = Math.max(packet.nextAssetSeq ?? 1, Number(mSeq[1]) + 1);
    if (opts?.bumpRev !== false) {
      packet.rev += 1;
      packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    return meta;
  }
  /**
   * Read the raw bytes of a staged asset (M1.5 H4/H2.2). Returns null if the
   * asset is unknown or its file is missing. The arms use this to map asset
   * bytes into the compiler (native `mapShadow`) so media slots render offline.
   */
  readAsset(id, assetId) {
    const meta = this.load(id)?.assets?.[assetId];
    if (!meta) return null;
    const p = join5(this.dir(id), meta.path);
    return existsSync4(p) ? readFileSync4(p) : null;
  }
  /**
   * Remove an asset (CR-001): unlink its bytes, drop the metadata entry,
   * free the slot toward MAX_ASSETS_PER_PACKET. Refuses while any block on
   * any sheet still references it via `slot.asset` (live sheets must never
   * break). Returns true when removed, false when the asset did not exist.
   */
  removeAsset(id, assetId, opts) {
    const packet = this.load(id);
    if (!packet) throw new StoreError("not_found", `packet ${id} not found`);
    const assets = packet.assets ?? {};
    const meta = assets[assetId];
    if (!meta) return false;
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid]?.blocks ?? []) {
        if (b.slot?.asset?.id === assetId) {
          throw new StoreError("invalid_op", `asset ${assetId} is still referenced by block ${b.id}`);
        }
      }
    }
    const file = join5(this.dir(id), "assets", basename(meta.path));
    if (existsSync4(file)) unlinkSync(file);
    const rest = { ...assets };
    delete rest[assetId];
    packet.assets = rest;
    if (opts?.bumpRev !== false) {
      packet.rev += 1;
      packet.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    this.atomicWrite(this.packetPath(id), JSON.stringify(packet, null, 2));
    return true;
  }
  // ── atomic write (spec 01 §9): temp → fsync → rename ─────────────────────
  atomicWrite(path, data) {
    mkdirSync2(dirname4(path), { recursive: true });
    const tmp = `${path}.tmp-${process.pid}-${Date.now().toString(36)}`;
    const fd = openSync(tmp, "w");
    try {
      writeSync(fd, data, 0, "utf8");
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, path);
  }
  readJson(path, fallback) {
    if (!existsSync4(path)) return fallback;
    try {
      return JSON.parse(readFileSync4(path, "utf8"));
    } catch {
      return fallback;
    }
  }
};

// src/host/workspace.ts
import { join as join6 } from "node:path";
var WORKSPACE_SYM = Symbol.for("dsh-galley.workspace.v1");
var g = globalThis;
if (!g[WORKSPACE_SYM]) {
  g[WORKSPACE_SYM] = {
    storesByRoot: /* @__PURE__ */ new Map()
  };
}
var wsState = g[WORKSPACE_SYM];
var storesByRoot = wsState.storesByRoot;
function getOrCreateStoreByRoot(root) {
  let store = storesByRoot.get(root);
  if (!store) {
    store = new GalleyStore(root);
    storesByRoot.set(root, store);
  }
  return store;
}
function setSessionActivePacket(root, sessionId, packetId) {
  const sid = sessionId?.trim();
  const pid = packetId?.trim();
  if (sid && pid && root) {
    getOrCreateStoreByRoot(root).setSessionPacket(sid, pid);
  }
}
function getSessionActivePacket(root, sessionId) {
  const sid = sessionId?.trim();
  if (!sid || !root) return null;
  return getOrCreateStoreByRoot(root).getSessionPacket(sid);
}
function getPacketActiveSession(root, packetId) {
  const pid = packetId?.trim();
  if (!pid || !root) return null;
  return getOrCreateStoreByRoot(root).getPacketSessionId(pid);
}
function clearSessionActivePacket(packetId, root) {
  if (root) {
    getOrCreateStoreByRoot(root).pruneSessionPackets(packetId);
  }
  for (const store of storesByRoot.values()) {
    store.pruneSessionPackets(packetId);
  }
}
function noteGalleyCwd(_cwd) {
}
function getGalleyCwd() {
  return process.cwd();
}
function resolveGalleyCwd(explicitCwd, sessionCwd) {
  const fromSession = sessionCwd?.trim();
  if (fromSession) {
    return fromSession;
  }
  const fromExplicit = explicitCwd?.trim();
  if (fromExplicit) {
    return fromExplicit;
  }
  return getGalleyCwd();
}
function getStoreForCwd(cwd) {
  const resolvedCwd = resolveGalleyCwd(cwd);
  const root = process.env.GALLEY_ROOT ?? join6(resolvedCwd, ".dsh", "galley");
  const store = getOrCreateStoreByRoot(root);
  return { store, root, cwd: resolvedCwd };
}

// src/host/service.ts
var BUILTIN_TEMPLATES = [
  {
    id: "worksheet",
    title: "Problem Sheet + Answer Key",
    description: "Two linked sheets: Problem Sheet (A4, target 1 page) + Answer Key with stale-tracking dependencies",
    source: "builtin",
    sheets: [
      {
        id: "s1",
        title: "Problem Sheet",
        geometry: {
          paper: "a4",
          orientation: "portrait",
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
          targetPages: 1
        },
        starterBlocks: [
          { type: "header", fields: { titel: "Problem Sheet", fach: "", klasse: "", datum: "", name: "" } },
          { type: "task", body: "First task" }
        ]
      },
      {
        id: "s2",
        title: "Answer Key",
        geometry: {
          paper: "a4",
          orientation: "portrait",
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 }
        },
        starterBlocks: [
          { type: "heading", level: 1, body: "Answer Key" },
          { type: "answer", body: "Expected answer", dependsOn: ["b2"] }
        ]
      }
    ]
  },
  {
    id: "rfc",
    title: "Engineering RFC",
    description: "Single A4 sheet for technical architecture, design proposals, and specifications",
    source: "builtin",
    sheets: [
      {
        id: "s1",
        title: "Document",
        geometry: {
          paper: "a4",
          orientation: "portrait",
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 }
        },
        starterBlocks: []
      }
    ]
  },
  {
    id: "generic",
    title: "Blank Document",
    description: "Single blank A4 sheet with unbounded page count",
    source: "builtin",
    sheets: [
      {
        id: "s1",
        title: "Document",
        geometry: {
          paper: "a4",
          orientation: "portrait",
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 }
        },
        starterBlocks: []
      }
    ]
  }
];
var SOURCE_TEXT_MAX_CHARS = 8e3;
var SOURCE_TEXT_MAX_LINES = 150;
function measureInlinesPlainSize(inlines) {
  const parts = [];
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.t === "text" || node.t === "code" || node.t === "math") {
        parts.push(node.v);
      } else if (node.t === "newline") {
        parts.push("\n");
      } else if (node.t === "cloze") {
        parts.push(node.hint ?? "___");
      } else if (node.t === "strong" || node.t === "emph") {
        walk(node.c);
      }
    }
  };
  walk(inlines);
  const text = parts.join("");
  const trimmed = text.trim();
  if (!trimmed) return { chars: 0, lines: 0 };
  return {
    chars: trimmed.length,
    lines: trimmed.split(/\r?\n/).length
  };
}
function validateSourceTextSize(inlines) {
  const { chars, lines } = measureInlinesPlainSize(inlines);
  if (chars > SOURCE_TEXT_MAX_CHARS || lines > SOURCE_TEXT_MAX_LINES) {
    return {
      ok: false,
      chars,
      lines,
      message: `source_text block exceeds worksheet size budget (${chars} chars, ${lines} lines; max ${SOURCE_TEXT_MAX_CHARS} chars / ${SOURCE_TEXT_MAX_LINES} lines). Select a specific Fundus pas-* passage or excerpt/adapt the text instead of inserting a full document.`
    };
  }
  return { ok: true, chars, lines };
}
var VALID_SLOT_MODES = /* @__PURE__ */ new Set([
  "full",
  "two-column",
  "card-grid",
  "media-right",
  "media-left",
  "media-below"
]);
function isValidInlineNode(node, depth = 0) {
  if (depth > 8 || !node || typeof node !== "object" || Array.isArray(node)) return false;
  const n = node;
  switch (n.t) {
    case "text":
    case "code":
    case "math":
      return typeof n.v === "string";
    case "newline":
      return true;
    case "cloze":
      return (n.hint === void 0 || typeof n.hint === "string") && (n.widthMm === void 0 || typeof n.widthMm === "number" && Number.isFinite(n.widthMm));
    case "strong":
    case "emph":
      return Array.isArray(n.c) && n.c.every((child) => isValidInlineNode(child, depth + 1));
    default:
      return false;
  }
}
function validateLayoutSlotInput(rawSlot) {
  if (!rawSlot || typeof rawSlot !== "object" || Array.isArray(rawSlot)) return null;
  const s = rawSlot;
  if (typeof s.mode !== "string" || !VALID_SLOT_MODES.has(s.mode)) return null;
  const mode = s.mode;
  if (s.asset !== void 0) {
    if (!s.asset || typeof s.asset !== "object" || Array.isArray(s.asset)) return null;
    const a = s.asset;
    if (typeof a.id !== "string" || !a.id.trim() || typeof a.path !== "string" || !a.path.trim()) {
      return null;
    }
    const widthCm = typeof a.widthCm === "number" && Number.isFinite(a.widthCm) && a.widthCm > 0 ? a.widthCm : void 0;
    return {
      mode,
      asset: {
        id: a.id.trim(),
        path: a.path.trim(),
        alt: typeof a.alt === "string" ? a.alt : a.id.trim(),
        ...widthCm !== void 0 ? { widthCm } : {}
      }
    };
  }
  return { mode };
}
function insertBlockAtPosition(blocks, block, beforeId, afterId) {
  if (beforeId) {
    const idx = blocks.findIndex((b) => b.id === beforeId);
    if (idx >= 0) {
      blocks.splice(idx, 0, block);
      return;
    }
  }
  if (afterId) {
    const idx = blocks.findIndex((b) => b.id === afterId);
    if (idx >= 0) {
      blocks.splice(idx + 1, 0, block);
      return;
    }
  }
  blocks.push(block);
}
function computeDefaultImageWidthCm(widthPx, heightPx, mimeType, slotMode = "media-below") {
  if (slotMode !== "media-below") return void 0;
  if (mimeType === "image/svg+xml") return void 0;
  if (typeof widthPx !== "number" || typeof heightPx !== "number" || !Number.isFinite(widthPx) || !Number.isFinite(heightPx) || widthPx <= 0 || heightPx <= 0) {
    return void 0;
  }
  const aspect = widthPx / heightPx;
  if (aspect < 0.85) return 6.5;
  if (aspect < 1.25) return 8.5;
  if (aspect < 1.65) return 11.5;
  return void 0;
}
function extForStageMime(mimeType) {
  switch (mimeType.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/gif":
      return "gif";
    case "image/svg+xml":
      return "svg";
    case "image/webp":
      return "webp";
    default:
      return "png";
  }
}
var GalleyServiceRegistry = class {
  pluginTemplates = /* @__PURE__ */ new Map();
  preflightChecks = /* @__PURE__ */ new Map();
  assetResolvers = /* @__PURE__ */ new Map();
  passageResolvers = /* @__PURE__ */ new Map();
  registerAssetResolver(prefix, fn) {
    const key = prefix.trim();
    if (!key) throw new Error("asset resolver requires a non-empty prefix");
    this.assetResolvers.set(key, fn);
    return () => {
      if (this.assetResolvers.get(key) === fn) {
        this.assetResolvers.delete(key);
      }
    };
  }
  registerPassageResolver(prefix, fn) {
    const key = prefix.trim();
    if (!key) throw new Error("passage resolver requires a non-empty prefix");
    this.passageResolvers.set(key, fn);
    return () => {
      if (this.passageResolvers.get(key) === fn) {
        this.passageResolvers.delete(key);
      }
    };
  }
  async tryResolvePassage(passageId, ctx) {
    const id = passageId.trim();
    if (!id || this.passageResolvers.size === 0) return null;
    const matches = [...this.passageResolvers.entries()].filter(([prefix]) => id.startsWith(prefix)).sort(([a], [b]) => b.length - a.length);
    for (const [, fn] of matches) {
      try {
        const res = await fn(id, ctx);
        if (res && typeof res.body === "string" && res.body.length > 0 && typeof res.quoteSha256 === "string") {
          return res;
        }
      } catch {
      }
    }
    return null;
  }
  hasAssetResolverFor(assetOrRefId) {
    const id = assetOrRefId.trim();
    if (!id) return false;
    for (const prefix of this.assetResolvers.keys()) {
      if (id.startsWith(prefix)) return true;
    }
    return false;
  }
  async tryResolveAsset(assetOrRefId, ctx) {
    const id = assetOrRefId.trim();
    if (!id || this.assetResolvers.size === 0) return null;
    const matches = [...this.assetResolvers.entries()].filter(([prefix]) => id.startsWith(prefix)).sort(([a], [b]) => b.length - a.length);
    for (const [, fn] of matches) {
      try {
        const res = await fn(id, ctx);
        if (res && res.ok) return res;
      } catch {
      }
    }
    return null;
  }
  registerTemplate(blueprint) {
    const id = blueprint.id.trim();
    if (!id) throw new Error("template blueprint requires a non-empty id");
    const normalized = {
      ...blueprint,
      id,
      source: blueprint.source ?? "plugin"
    };
    this.pluginTemplates.set(id, normalized);
    return () => {
      if (this.pluginTemplates.get(id) === normalized) {
        this.pluginTemplates.delete(id);
      }
    };
  }
  registerPreflight(id, check) {
    const key = id.trim();
    if (!key) throw new Error("preflight check requires a non-empty id");
    this.preflightChecks.set(key, check);
    return () => {
      if (this.preflightChecks.get(key) === check) {
        this.preflightChecks.delete(key);
      }
    };
  }
  listTemplates(store) {
    const byId = /* @__PURE__ */ new Map();
    for (const t of BUILTIN_TEMPLATES) byId.set(t.id, t);
    for (const [id, t] of this.pluginTemplates) byId.set(id, t);
    if (store) {
      for (const t of store.listSavedTemplates()) {
        byId.set(t.id, { ...t, source: "workspace" });
      }
    }
    return [...byId.values()];
  }
  getTemplate(id, store) {
    const all = this.listTemplates(store);
    return all.find((t) => t.id === id) ?? null;
  }
  runPreflight(packet, proofs, cwd) {
    const warnings = [];
    const pf = getGalleyStrings("en").preflight;
    if (proofs) {
      for (const sid of packet.sheetOrder) {
        const pr = proofs[sid];
        if (pr?.compileError) {
          const errMsg = typeof pr.compileError === "string" ? pr.compileError : typeof pr.compileError.message === "string" ? pr.compileError.message : "Typst compile error";
          const errBlockId = typeof pr.compileError === "object" && pr.compileError.blockId ? pr.compileError.blockId : void 0;
          warnings.push({
            code: "GALLEY_TYPST_COMPILE_ERROR",
            severity: "error",
            sheetId: sid,
            ...errBlockId ? { blockId: errBlockId } : {},
            message: errMsg
          });
        }
      }
    }
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid];
      if (!sh) continue;
      for (const b of sh.blocks) {
        if (b.stale) {
          warnings.push({
            code: "GALLEY_STALE_BLOCK",
            severity: "warn",
            sheetId: sid,
            blockId: b.id,
            message: b.stale.state === "stale_missing_origin" ? pf.staleMissingOrigin(b.id, b.stale.origin) : pf.staleChangedOrigin(b.id, b.stale.origin)
          });
        }
      }
    }
    if (packet.sheetOrder.length >= 2) {
      const answeredTaskIds = /* @__PURE__ */ new Set();
      let hasAnyAnswerBlock = false;
      const coveringTypes = /* @__PURE__ */ new Set(["answer", "table", "prose", "callout"]);
      for (const sid of packet.sheetOrder) {
        for (const b of packet.sheets[sid]?.blocks ?? []) {
          if (b.type === "answer") hasAnyAnswerBlock = true;
          if (coveringTypes.has(b.type)) {
            for (const dep of b.dependsOn ?? []) answeredTaskIds.add(dep.id);
          }
        }
      }
      const sheetsToScan = hasAnyAnswerBlock || answeredTaskIds.size > 0 ? packet.sheetOrder : [packet.sheetOrder[0]];
      for (const sid of sheetsToScan) {
        for (const b of packet.sheets[sid]?.blocks ?? []) {
          if (b.type === "task" && !answeredTaskIds.has(b.id)) {
            warnings.push({
              code: "GALLEY_UNANSWERED_TASK",
              severity: "info",
              sheetId: sid,
              blockId: b.id,
              message: pf.unansweredTask(b.id)
            });
          }
        }
      }
    }
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid]?.blocks ?? []) {
        if (b.type === "header") {
          if (!(b.fields?.titel ?? "").trim()) {
            warnings.push({
              code: "GALLEY_EMPTY_HEADER_TITLE",
              severity: "warn",
              sheetId: sid,
              blockId: b.id,
              message: pf.emptyHeaderTitle(b.id)
            });
          }
          if (Array.isArray(b.fields?._unknownKeys) && b.fields._unknownKeys.length > 0) {
            warnings.push({
              code: "GALLEY_UNKNOWN_HEADER_FIELD",
              severity: "warn",
              sheetId: sid,
              blockId: b.id,
              message: pf.unknownHeaderFields(b.id, b.fields._unknownKeys)
            });
          }
        }
      }
    }
    if (proofs) {
      for (const sid of packet.sheetOrder) {
        const pr = proofs[sid];
        const target = packet.sheets[sid]?.geometry?.targetPages;
        if (pr && (pr.overflowLinesOnLastPage ?? 0) > 0) {
          warnings.push({
            code: "GALLEY_PAGE_OVERFLOW",
            severity: "warn",
            sheetId: sid,
            message: pf.pageOverflow(
              packet.sheets[sid]?.title ?? sid,
              target ?? "?",
              pr.overflowLinesOnLastPage ?? 0
            )
          });
        }
      }
    }
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid];
      if (!sh) continue;
      for (const b of sh.blocks) {
        if (b.type === "source_text" && b.lineNumbers) {
          const flat = (b.body ?? []).map((n) => n.t === "newline" ? "\n" : "v" in n && typeof n.v === "string" ? n.v : "").join("");
          const logicalLines = flat.split("\n");
          if (logicalLines.length > 1) {
            const overIdx = logicalLines.findIndex((l) => l.length > 92);
            if (overIdx >= 0) {
              warnings.push({
                code: "GALLEY_SOURCE_LINE_WRAP",
                severity: "info",
                sheetId: sid,
                blockId: b.id,
                message: pf.sourceLineWrap(b.id, overIdx + 1, logicalLines[overIdx].length)
              });
            }
          }
        }
      }
    }
    for (const [id, fn] of this.preflightChecks) {
      try {
        const extra = fn(packet, cwd);
        if (Array.isArray(extra)) warnings.push(...extra);
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        warnings.push({
          code: "GALLEY_PREFLIGHT_INTERNAL",
          severity: "warn",
          message: pf.preflightInternal(id, errMsg)
        });
      }
    }
    return warnings;
  }
  stageMedia(input, onGalleyAction) {
    const { store, root, cwd: resolvedCwd } = getStoreForCwd(input.cwd);
    const explicitPid = input.packetId?.trim() || null;
    const sid = input.sessionId?.trim() || null;
    const targetPacketId = explicitPid ?? (sid ? getSessionActivePacket(root, sid) : store.getActivePacket());
    if (!targetPacketId) {
      throw new StoreError("no_active_packet", "no active Galley packet for this session (call galley_open first)");
    }
    const packet = store.load(targetPacketId);
    if (!packet) {
      throw new StoreError("not_found", `packet ${targetPacketId} not found`);
    }
    if (!Buffer.isBuffer(input.bytes) || input.bytes.length === 0) {
      throw new StoreError("invalid_op", "stageMedia requires non-empty image bytes");
    }
    let prov;
    if (input.provenance !== void 0) {
      const provRes = validateProvenance(input.provenance);
      if (provRes.error || provRes.provenance === null) {
        throw new StoreError("invalid_op", "invalid stageMedia provenance (sourceId required)");
      }
      prov = provRes.provenance;
    }
    const normalized = normalizeWebpAsset(input.bytes, input.mimeType);
    const dims = normalized.widthPx && normalized.heightPx ? { widthPx: normalized.widthPx, heightPx: normalized.heightPx } : probeImageDimensions(normalized.bytes);
    const bytesSha256 = createHash2("sha256").update(normalized.bytes).digest("hex");
    const ext = extForStageMime(normalized.mimeType);
    let assetId = input.assetId?.trim() || "";
    if (!assetId) {
      const existingSameBytes = Object.values(packet.assets ?? {}).find((m) => m.bytesSha256 === bytesSha256);
      if (existingSameBytes) {
        assetId = existingSameBytes.id;
      } else {
        let n = packet.nextAssetSeq ?? Object.keys(packet.assets ?? {}).length + 1;
        while (packet.assets && `a${n}` in packet.assets) n++;
        assetId = `a${n}`;
      }
    }
    const relPath = `assets/${assetId}.${ext}`;
    store.addAsset(
      targetPacketId,
      {
        id: assetId,
        path: relPath,
        bytesSha256,
        mimeType: normalized.mimeType,
        widthPx: dims.widthPx,
        heightPx: dims.heightPx
      },
      normalized.bytes,
      { bumpRev: !input.insertBlock }
    );
    const slotMode = input.slotMode === "media-right" || input.slotMode === "media-left" ? input.slotMode : "media-below";
    const alt = (input.title || assetId).trim() || assetId;
    const bodyText = (input.caption ?? input.title ?? "").trim();
    const explicitWidthCm = typeof input.widthCm === "number" && Number.isFinite(input.widthCm) && input.widthCm > 0 ? input.widthCm : void 0;
    const resolvedWidthCm = explicitWidthCm ?? computeDefaultImageWidthCm(dims.widthPx, dims.heightPx, normalized.mimeType, slotMode);
    const assetRef = resolvedWidthCm !== void 0 ? { id: assetId, path: relPath, alt, widthCm: resolvedWidthCm } : { id: assetId, path: relPath, alt };
    const recommendedSlot = {
      mode: slotMode,
      asset: assetRef
    };
    const recommendedBlock = {
      type: "prose",
      body: bodyText,
      slot: recommendedSlot,
      ...prov ? { provenance: prov } : {}
    };
    const effectiveActor = input.actor === "human" ? "human" : "agent";
    let insertedBlockId = null;
    if (input.insertBlock === true) {
      let committedSheetId = "";
      const committed = store.commit(
        targetPacketId,
        null,
        (p) => {
          const targetSheetId = input.sheetId && p.sheets[input.sheetId] ? input.sheetId : p.sheetOrder[0];
          const sh = p.sheets[targetSheetId];
          if (!sh) throw new StoreError("invalid_op", `sheet ${targetSheetId} not found`);
          const id = allocateBlockId(p);
          const now = (/* @__PURE__ */ new Date()).toISOString();
          const block = {
            id,
            type: "prose",
            hash: "",
            dependsOn: [],
            slot: {
              mode: slotMode,
              asset: { ...assetRef }
            },
            ...prov ? { provenance: prov } : {},
            origin: effectiveActor,
            updatedAt: now,
            stale: null,
            body: parseInlines(bodyText)
          };
          block.hash = hashBlock(block);
          insertBlockAtPosition(sh.blocks, block, input.beforeId, input.afterId);
          p.nextBlockSeq += 1;
          insertedBlockId = id;
          committedSheetId = targetSheetId;
          return id;
        },
        {
          actor: effectiveActor,
          note: () => `stageMedia insert ${insertedBlockId ?? "?"} (${assetId}) (${effectiveActor})`
        }
      );
      try {
        onGalleyAction?.({
          cwd: resolvedCwd,
          ...sid ? { sessionId: sid } : {},
          actor: effectiveActor,
          kind: "block-committed",
          packetId: targetPacketId,
          rev: committed.rev,
          sheetId: committedSheetId,
          blockId: insertedBlockId,
          op: "insert"
        });
      } catch {
      }
    }
    return {
      ok: true,
      packetId: targetPacketId,
      assetId,
      path: relPath,
      mimeType: normalized.mimeType,
      widthPx: dims.widthPx,
      heightPx: dims.heightPx,
      insertedBlockId,
      recommendedSlot,
      recommendedBlock
    };
  }
  insertBlock(input, onGalleyAction) {
    const raw = input?.block;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, code: "INVALID_BLOCK", message: "insertBlock requires a block object" };
    }
    const validTypes = [
      "header",
      "heading",
      "prose",
      "source_text",
      "task",
      "table",
      "callout",
      "answer"
    ];
    const type = String(raw.type ?? "");
    if (!validTypes.includes(type)) {
      return {
        ok: false,
        code: "INVALID_BLOCK",
        message: `Unknown block.type "${String(raw.type ?? "")}"`
      };
    }
    const { store, root, cwd: resolvedCwd } = getStoreForCwd(input.cwd);
    const explicitPid = input.packetId?.trim() || null;
    const sid = input.sessionId?.trim() || null;
    let targetPacketId = explicitPid;
    if (!targetPacketId && sid) {
      const sessionPid = getSessionActivePacket(root, sid);
      if (sessionPid && store.load(sessionPid)) {
        targetPacketId = sessionPid;
      }
    }
    if (!targetPacketId) {
      const activePid = store.getActivePacket();
      if (activePid && store.load(activePid)) {
        targetPacketId = activePid;
      }
    }
    if (!targetPacketId) {
      return {
        ok: false,
        code: "NO_ACTIVE_PACKET",
        message: "no active Galley packet for this session (call galley_open first)"
      };
    }
    if (!store.load(targetPacketId)) {
      return {
        ok: false,
        code: "PACKET_NOT_FOUND",
        message: `packet ${targetPacketId} not found`
      };
    }
    let prov;
    if (raw.provenance !== void 0 && raw.provenance !== null) {
      const provRes = validateProvenance(raw.provenance);
      if (provRes.error || !provRes.provenance) {
        return {
          ok: false,
          code: "INVALID_BLOCK",
          message: "invalid block provenance (sourceId required)"
        };
      }
      prov = provRes.provenance;
    }
    let bodyInlines = [];
    if (typeof raw.body === "string") {
      bodyInlines = parseInlines(raw.body);
    } else if (Array.isArray(raw.body)) {
      if (!raw.body.every((node) => isValidInlineNode(node))) {
        return {
          ok: false,
          code: "INVALID_BLOCK",
          message: "insertBlock received malformed Inline[] node(s) in block.body"
        };
      }
      bodyInlines = raw.body;
    }
    if (type === "source_text") {
      const sizeCheck = validateSourceTextSize(bodyInlines);
      if (!sizeCheck.ok) {
        return {
          ok: false,
          code: "INVALID_BLOCK",
          message: sizeCheck.message
        };
      }
    }
    let slot = { mode: "full" };
    if (raw.slot !== void 0 && raw.slot !== null) {
      const validatedSlot = validateLayoutSlotInput(raw.slot);
      if (!validatedSlot) {
        return {
          ok: false,
          code: "INVALID_BLOCK",
          message: "insertBlock received invalid block.slot"
        };
      }
      slot = validatedSlot;
    }
    const effectiveActor = input.actor === "human" ? "human" : "agent";
    let insertedBlockId = "";
    let committedSheetId = "";
    const committed = store.commit(
      targetPacketId,
      null,
      (p) => {
        const targetSheetId = input.sheetId && p.sheets[input.sheetId] ? input.sheetId : p.sheetOrder[0];
        const sh = p.sheets[targetSheetId];
        if (!sh) throw new StoreError("invalid_op", `sheet ${targetSheetId} not found`);
        const id = allocateBlockId(p);
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const base = {
          id,
          type,
          hash: "",
          dependsOn: [],
          slot,
          ...raw.pageBreakBefore === true ? { pageBreakBefore: true } : {},
          ...prov ? { provenance: prov } : {},
          origin: effectiveActor,
          updatedAt: now,
          stale: null
        };
        switch (type) {
          case "source_text": {
            if (typeof raw.title === "string" && raw.title.trim()) base.title = raw.title.trim();
            base.body = bodyInlines;
            if (raw.lineNumbers && typeof raw.lineNumbers === "object") {
              base.lineNumbers = raw.lineNumbers;
            }
            break;
          }
          case "heading": {
            base.level = raw.level === 2 || raw.level === 3 ? raw.level : 1;
            base.numbered = Boolean(raw.numbered);
            base.body = bodyInlines;
            break;
          }
          case "callout": {
            base.tone = raw.tone === "hint" || raw.tone === "warning" ? raw.tone : "info";
            if (typeof raw.title === "string" && raw.title.trim()) base.title = raw.title.trim();
            base.body = bodyInlines;
            break;
          }
          case "header": {
            const f = raw.fields && typeof raw.fields === "object" ? raw.fields : {};
            base.fields = { ...f, titel: String(f.titel ?? f.title ?? "").trim() };
            break;
          }
          case "table": {
            base.headers = Array.isArray(raw.headers) ? raw.headers.map((h) => typeof h === "string" ? parseInlines(h) : h) : [];
            base.rows = Array.isArray(raw.rows) ? raw.rows.map(
              (r) => Array.isArray(r) ? r.map((c) => typeof c === "string" ? parseInlines(c) : c) : []
            ) : [];
            if (Array.isArray(raw.colWidths)) base.colWidths = raw.colWidths;
            break;
          }
          default: {
            base.body = bodyInlines;
            break;
          }
        }
        const block = base;
        block.hash = hashBlock(block);
        insertBlockAtPosition(sh.blocks, block, input.beforeId, input.afterId);
        p.nextBlockSeq += 1;
        insertedBlockId = id;
        committedSheetId = targetSheetId;
        return id;
      },
      {
        actor: effectiveActor,
        note: () => `insertBlock ${insertedBlockId || "?"} (${type}) (${effectiveActor})`
      }
    );
    try {
      onGalleyAction?.({
        cwd: resolvedCwd,
        ...sid ? { sessionId: sid } : {},
        actor: effectiveActor,
        kind: "block-committed",
        packetId: targetPacketId,
        rev: committed.rev,
        sheetId: committedSheetId,
        blockId: insertedBlockId,
        op: "insert"
      });
    } catch {
    }
    return {
      ok: true,
      packetId: targetPacketId,
      sheetId: committedSheetId,
      blockId: insertedBlockId,
      rev: committed.rev
    };
  }
  runHousekeeping(cwd, opts) {
    const { store } = getStoreForCwd(cwd);
    const nowMs = opts?.nowMs ?? Date.now();
    const maxAgeMs = opts?.maxEmptyAgeMs ?? 60 * 60 * 1e3;
    const dryRun = Boolean(opts?.dryRun);
    const pinned = store.getPinnedPacketIds();
    const removedPackets = [];
    for (const summary2 of store.list()) {
      if (pinned.has(summary2.id)) continue;
      const packet = store.load(summary2.id);
      if (!packet) continue;
      const totalBlocks = packet.sheetOrder.reduce(
        (acc, sid) => acc + (packet.sheets[sid]?.blocks.length ?? 0),
        0
      );
      if (totalBlocks > 0) continue;
      const pendingProps = store.listProposals(packet.id).some((p) => p.status === "pending");
      if (pendingProps) continue;
      const ts = Date.parse(packet.updatedAt || packet.createdAt || "");
      if (!Number.isFinite(ts) || nowMs - ts < maxAgeMs) continue;
      removedPackets.push(packet.id);
      if (!dryRun) {
        store.delete(packet.id);
      }
    }
    return { removedPackets, count: removedPackets.length, dryRun };
  }
  toCordisService(opts) {
    const onGalleyAction = opts?.onGalleyAction;
    return {
      registerTemplate: (bp) => this.registerTemplate(bp),
      listTemplates: (cwd) => {
        const { store } = getStoreForCwd(cwd);
        return this.listTemplates(store);
      },
      registerPreflight: (id, check) => this.registerPreflight(id, check),
      runPreflight: (packet, proofs, cwd) => {
        const resolvedCwd = cwd ?? getStoreForCwd(void 0).cwd;
        return this.runPreflight(packet, proofs, resolvedCwd);
      },
      stageMedia: (input) => this.stageMedia(input, onGalleyAction),
      insertBlock: (input) => this.insertBlock(input, onGalleyAction),
      registerAssetResolver: (prefix, fn) => this.registerAssetResolver(prefix, fn),
      registerPassageResolver: (prefix, fn) => this.registerPassageResolver(prefix, fn),
      runHousekeeping: (cwd, opts2) => this.runHousekeeping(cwd, opts2),
      getStore: (cwd) => getStoreForCwd(cwd).store,
      getSessionPacketId: (cwd, sessionId) => {
        const { root } = getStoreForCwd(cwd);
        return getSessionActivePacket(root, sessionId);
      },
      getPacketSessionId: (cwd, packetId) => {
        const { root } = getStoreForCwd(cwd);
        return getPacketActiveSession(root, packetId);
      },
      setSessionPacketId: (cwd, sessionId, packetId) => {
        const { store, root } = getStoreForCwd(cwd);
        if (!store.load(packetId)) {
          throw new StoreError("not_found", `packet ${packetId} not found`);
        }
        setSessionActivePacket(root, sessionId, packetId);
      },
      getSessionExportFolder: (cwd, sessionId) => {
        const { store } = getStoreForCwd(cwd);
        return store.getSessionExportFolder(sessionId);
      }
    };
  }
  _resetForTests() {
    this.pluginTemplates.clear();
    this.preflightChecks.clear();
    this.assetResolvers.clear();
    this.passageResolvers.clear();
  }
};
var defaultGalleyRegistry = new GalleyServiceRegistry();

// src/host/tools.ts
import { createHash as createHash4, randomBytes as randomBytes2 } from "node:crypto";
import { existsSync as existsSync6, mkdirSync as mkdirSync3, readFileSync as readFileSync6, statSync as statSync3, writeFileSync as writeFileSync4 } from "node:fs";
import { homedir } from "node:os";
import { basename as basename3, join as join7, resolve as resolve4, sep as sep2 } from "node:path";

// src/host/httpDispatch.ts
import { createHash as createHash3 } from "node:crypto";
import { existsSync as existsSync5, readFileSync as readFileSync5, statSync as statSync2 } from "node:fs";
import { basename as basename2, extname, resolve as resolve3, sep } from "node:path";
import { URL } from "node:url";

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
var BODY_LIMIT_BYTES = 6 * 1024 * 1024;
var MAX_ASSET_BYTES = 4 * 1024 * 1024;
function sendNotModified(res) {
  res.writeHead(304, { "cache-control": "no-store" });
  res.end();
}
function httpStatusForCode(code) {
  switch (code) {
    case Err.NO_ACTIVE_PACKET:
    case Err.PACKET_NOT_FOUND:
    case Err.SHEET_NOT_FOUND:
    case Err.BLOCK_NOT_FOUND:
    case Err.ASSET_NOT_FOUND:
    case Err.PROPOSAL_NOT_FOUND:
    case Err.ANNOTATION_NOT_FOUND:
      return 404;
    case Err.PROPOSAL_CONFLICT:
    case Err.EXPORT_BLOCKED_BY_PREFLIGHT:
      return 409;
    case Err.INVALID_PARAMS:
    case Err.BLOCK_TYPE_MISMATCH:
    case Err.DEPENDENCY_CYCLE:
    case Err.ASSET_LIMIT_EXCEEDED:
      return 400;
    default:
      return 500;
  }
}
function sendFailure(res, failure) {
  const fields = {};
  if (failure.baseHash) fields.baseHash = failure.baseHash;
  if (failure.currentHash) fields.currentHash = failure.currentHash;
  if (failure.diagnostics) fields.diagnostics = failure.diagnostics;
  sendJson(res, httpStatusForCode(failure.code), {
    ok: false,
    code: failure.code,
    message: failure.message,
    fields,
    ...failure.preflightWarnings ? { preflightWarnings: failure.preflightWarnings } : {}
  });
}
async function readJsonBody2(req, limit = BODY_LIMIT_BYTES) {
  try {
    return await readJsonBody(req, { maxBytes: limit, allowEmpty: true });
  } catch (err) {
    if (err instanceof JsonBodyError) {
      throw new StoreError("invalid_op", err.message);
    }
    throw err;
  }
}
function parseUrl(req) {
  const host = req.headers.host ?? "127.0.0.1";
  return new URL(req.url ?? "/", `http://${host}`);
}
function extractSessionId(url, body) {
  const fromBody = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
  if (fromBody) return fromBody;
  const fromQuery = url.searchParams.get("sessionId")?.trim() ?? "";
  return fromQuery || null;
}
function resolveHttpPacketId(root, store, explicitPid, sessionId, strictSession = false) {
  if (explicitPid !== void 0) return explicitPid;
  if (sessionId) {
    return getSessionActivePacket(root, sessionId);
  }
  if (strictSession) return null;
  return store.getActivePacket();
}
function extForMime(mimeType) {
  switch (mimeType.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    case "image/gif":
      return "gif";
    default:
      return "bin";
  }
}
function contentTypeForExt(ext) {
  switch (ext.toLowerCase()) {
    case ".pdf":
      return "application/pdf";
    case ".docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case ".typ":
    case ".tex":
    case ".md":
      return "text/plain; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}
async function compilePacketProofs(deps, packet) {
  const proofs = [];
  const assetBytes = assetBytesForPacket(deps, packet);
  for (const sid of packet.sheetOrder) {
    const sheet = packet.sheets[sid];
    if (!sheet) continue;
    const tp = sheet.geometry.targetPages;
    if (!deps.render) {
      proofs.push({
        sheetId: sid,
        pages: 0,
        perPage: [],
        lastPageLineCount: 0,
        overflowLinesOnLastPage: 0,
        targetPages: tp ?? null,
        targetPagesMet: tp !== void 0 ? false : null,
        blockToPage: {},
        hitBands: [],
        compiledAtRev: packet.rev,
        svgPages: [],
        compileError: null
      });
      continue;
    }
    try {
      const sr = await deps.render(sheet, packet, assetBytes);
      const svgPages = (sr.svgPages ?? []).map(
        (buf) => `data:image/svg+xml;base64,${Buffer.from(buf).toString("base64")}`
      );
      proofs.push({
        sheetId: sid,
        pages: sr.pages,
        perPage: sr.perPage,
        lastPageLineCount: sr.lastPageLineCount,
        overflowLinesOnLastPage: sr.overflowLinesOnLastPage,
        targetPages: tp ?? null,
        targetPagesMet: tp !== void 0 ? sr.pages <= tp : null,
        blockToPage: sr.blockToPage ?? {},
        hitBands: sr.hitBands ?? [],
        compiledAtRev: packet.rev,
        svgPages,
        compileError: null
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const cs = compileSheet(sheet, packet.assets, packet.locale, { colophon: packet.colophon });
      const mapped = mapDiagnosticsToBlocks(cs.typ, [{ message: msg }]);
      proofs.push({
        sheetId: sid,
        pages: 0,
        perPage: [],
        lastPageLineCount: 0,
        overflowLinesOnLastPage: 0,
        targetPages: tp ?? null,
        targetPagesMet: tp !== void 0 ? false : null,
        blockToPage: {},
        hitBands: [],
        compiledAtRev: packet.rev,
        svgPages: [],
        compileError: { message: msg, blockId: mapped[0]?.blockId ?? null }
      });
    }
  }
  return proofs;
}
function createGalleyHttpDispatcher(hostDeps) {
  const proofCache = /* @__PURE__ */ new Map();
  const registry = hostDeps.registry ?? defaultGalleyRegistry;
  async function getCachedProofs(root, deps, packet) {
    const key = `${root}::${packet.id}`;
    const hit = proofCache.get(key);
    if (hit && hit.rev === packet.rev) return hit.proofs;
    const proofs = await compilePacketProofs(deps, packet);
    proofCache.set(key, { rev: packet.rev, proofs });
    if (proofCache.size > 32) {
      const oldest = proofCache.keys().next().value;
      if (oldest) proofCache.delete(oldest);
    }
    return proofs;
  }
  async function handleState(req, res, url) {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, code: Err.INVALID_PARAMS, message: "method not allowed", fields: {} });
      return;
    }
    const cwdParam = url.searchParams.get("cwd")?.trim() || null;
    if (cwdParam) noteGalleyCwd(cwdParam);
    const { deps, root, cwd } = await hostDeps.getDepsForCwd(cwdParam);
    const { store } = deps;
    const packets = store.list();
    const explicitPid = url.searchParams.get("packetId")?.trim() || void 0;
    if (explicitPid && !store.load(explicitPid)) {
      sendFailure(res, { ok: false, code: Err.PACKET_NOT_FOUND, message: `packet ${explicitPid} not found` });
      return;
    }
    const sessionId = extractSessionId(url);
    const strictSession = url.searchParams.get("strictSession") === "1";
    const activePid = resolveHttpPacketId(root, store, explicitPid, sessionId, strictSession);
    const packet = activePid ? store.load(activePid) : null;
    const templates = registry.listTemplates(store);
    if (!packet) {
      const empty = {
        ok: true,
        activePacket: false,
        cwd,
        packets,
        templates,
        rev: 0,
        packetId: null
      };
      sendJson(res, 200, empty);
      return;
    }
    const revParam = url.searchParams.get("rev");
    const knownPacket = url.searchParams.get("knownPacket")?.trim();
    if (revParam !== null && revParam !== "" && Number(revParam) === packet.rev && (!knownPacket || knownPacket === packet.id)) {
      sendNotModified(res);
      return;
    }
    const allAnnotations = store.listAnnotations(packet.id);
    const allProposals = store.listProposals(packet.id);
    const sheets = [];
    const staleDependents = [];
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid];
      if (!sh) continue;
      const blockIds = new Set(sh.blocks.map((b) => b.id));
      for (const b of sh.blocks) {
        if (b.stale) {
          staleDependents.push({
            id: b.id,
            origin: b.stale.origin,
            sinceHash: b.stale.sinceHash,
            state: b.stale.state
          });
        }
      }
      sheets.push({
        id: sh.id,
        title: sh.title,
        geometry: sh.geometry,
        blocks: sh.blocks,
        annotations: allAnnotations.filter((a) => blockIds.has(a.blockId)),
        proposals: allProposals.filter(
          (p) => p.op === "insert" ? (p.sheetId ?? packet.sheetOrder[0]) === sh.id : blockIds.has(p.targetBlockId)
        )
      });
    }
    const proofs = await getCachedProofs(root, deps, packet);
    const proofMap = {};
    for (const pr of proofs) proofMap[pr.sheetId] = pr;
    const preflight = registry.runPreflight(packet, proofMap, cwd);
    const payload = {
      ok: true,
      activePacket: true,
      cwd,
      packets,
      templates,
      rev: packet.rev,
      packetId: packet.id,
      template: packet.template,
      title: packet.title,
      ...packet.locale ? { locale: packet.locale } : {},
      ...packet.colophon !== void 0 ? { colophon: packet.colophon } : {},
      reviewMode: packet.reviewMode ?? "auto",
      activeSheetId: packet.sheetOrder[0] ?? "s1",
      sheetOrder: packet.sheetOrder,
      assets: packet.assets ?? {},
      undoDepth: store.undoDepth(packet.id),
      redoDepth: store.redoDepth(packet.id),
      sheets,
      staleDependents,
      preflight,
      proofs
    };
    sendJson(res, 200, payload);
  }
  async function handleEdit(req, res, url) {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false, code: Err.INVALID_PARAMS, message: "method not allowed", fields: {} });
      return;
    }
    let body;
    try {
      body = await readJsonBody2(req);
    } catch (error) {
      sendFailure(res, mapError(error));
      return;
    }
    const cwdParam = (typeof body.cwd === "string" ? body.cwd : url.searchParams.get("cwd"))?.trim() || null;
    if (cwdParam) noteGalleyCwd(cwdParam);
    const { deps, root, cwd } = await hostDeps.getDepsForCwd(cwdParam);
    const { store } = deps;
    const sessionId = extractSessionId(url, body);
    const emitAction = (ev) => {
      try {
        hostDeps.onGalleyAction?.({
          cwd,
          ...sessionId ? { sessionId } : {},
          ...ev
        });
      } catch {
      }
    };
    const op = typeof body.op === "string" ? body.op : "";
    const source = body.source === "agent" || body.origin === "agent" || body.actor === "agent" ? "agent" : "human";
    const packetIdArg = typeof body.packetId === "string" ? body.packetId : void 0;
    try {
      if (op === "open" || op === "packet-open") {
        const result = await galleyOpen(
          { ...deps, registry, ...sessionId ? { sessionId } : {} },
          {
            id: typeof body.id === "string" ? body.id : void 0,
            template: typeof body.template === "string" ? body.template : void 0,
            title: typeof body.title === "string" ? body.title : void 0,
            locale: body.locale === "de" ? "de" : body.locale === "en" ? "en" : void 0,
            ...body.colophon === null || typeof body.colophon === "boolean" || typeof body.colophon === "string" ? { colophon: body.colophon } : {},
            orientation: body.orientation === "landscape" ? "landscape" : body.orientation === "portrait" ? "portrait" : void 0,
            targetPages: typeof body.targetPages === "number" ? body.targetPages : void 0,
            blocks: Array.isArray(body.blocks) ? body.blocks : void 0,
            origin: source
          }
        );
        if (!result.ok) {
          sendFailure(res, result);
          return;
        }
        if (sessionId) {
          setSessionActivePacket(root, sessionId, result.packetId);
        }
        emitAction({
          actor: source,
          kind: "packet-opened",
          packetId: result.packetId,
          rev: result.rev,
          title: result.title,
          template: result.template,
          colophon: result.colophon,
          blocks: result.blocks
        });
        sendJson(res, 200, result);
        return;
      }
      if (op === "template-delete") {
        const tid = typeof body.templateId === "string" ? body.templateId.trim() : "";
        if (!tid) {
          sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: "templateId required" });
          return;
        }
        const removed = store.deleteSavedTemplate(tid);
        sendJson(res, 200, { ok: true, deleted: removed, templates: registry.listTemplates(store) });
        return;
      }
      if (op === "packet-delete") {
        const targetId = resolveHttpPacketId(root, store, packetIdArg, sessionId);
        if (!targetId) {
          sendFailure(res, { ok: false, code: Err.NO_ACTIVE_PACKET, message: "no packet to delete" });
          return;
        }
        store.delete(targetId);
        clearSessionActivePacket(targetId, root);
        sendJson(res, 200, {
          ok: true,
          deletedId: targetId,
          activePacketId: resolveHttpPacketId(root, store, void 0, sessionId),
          packets: store.list()
        });
        return;
      }
      const pid = resolveHttpPacketId(root, store, packetIdArg, sessionId);
      if (!pid) {
        sendFailure(res, { ok: false, code: Err.NO_ACTIVE_PACKET, message: "no active packet" });
        return;
      }
      const packet = store.load(pid);
      if (!packet) {
        sendFailure(res, { ok: false, code: Err.PACKET_NOT_FOUND, message: `packet ${pid} not found` });
        return;
      }
      if (op === "packet-rename") {
        const updated = store.renamePacket(pid, typeof body.title === "string" ? body.title : "", source);
        emitAction({
          actor: source,
          kind: "packet-updated",
          packetId: pid,
          rev: updated.rev,
          title: updated.title
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: updated.rev, title: updated.title });
        return;
      }
      if (op === "packet-duplicate") {
        const dup = store.duplicatePacket(pid, typeof body.title === "string" ? body.title : void 0);
        if (sessionId) {
          setSessionActivePacket(root, sessionId, dup.id);
        }
        emitAction({
          actor: source,
          kind: "packet-opened",
          packetId: dup.id,
          rev: dup.rev,
          title: dup.title,
          template: dup.template,
          colophon: dup.colophon
        });
        sendJson(res, 200, { ok: true, packetId: dup.id, rev: dup.rev, title: dup.title });
        return;
      }
      if (op === "packet-set-review-mode") {
        const mode = body.reviewMode;
        const updated = store.setReviewMode(pid, mode, source);
        emitAction({
          actor: source,
          kind: "review-mode-updated",
          packetId: pid,
          rev: updated.rev,
          reviewMode: updated.reviewMode ?? "auto"
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: updated.rev, reviewMode: updated.reviewMode ?? "auto" });
        return;
      }
      if (op === "packet-update") {
        const result = await galleyEditBlock(
          { ...deps, registry, ...sessionId ? { sessionId } : {} },
          {
            packetId: pid,
            op: "packet-update",
            origin: source,
            ...typeof body.title === "string" ? { title: body.title } : {},
            ...body.locale === "de" ? { locale: "de" } : body.locale === "en" ? { locale: "en" } : {},
            ..."colophon" in body ? { colophon: body.colophon } : {}
          }
        );
        if (!result.ok) {
          sendFailure(res, result);
          return;
        }
        if ("colophon" in body) {
          emitAction({
            actor: source,
            kind: "colophon-updated",
            packetId: pid,
            rev: result.rev,
            colophon: result.colophon,
            title: result.title
          });
        } else {
          emitAction({
            actor: source,
            kind: "packet-updated",
            packetId: pid,
            rev: result.rev,
            title: result.title,
            ...result.locale !== void 0 ? { locale: result.locale } : {}
          });
        }
        sendJson(res, 200, result);
        return;
      }
      if (op === "packet-set-colophon") {
        const rawColophon = body.colophon;
        if (rawColophon !== null && rawColophon !== void 0 && typeof rawColophon !== "boolean" && typeof rawColophon !== "string") {
          sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: "colophon must be boolean, string, or null" });
          return;
        }
        const updated = store.setColophon(pid, rawColophon, source);
        emitAction({
          actor: source,
          kind: "colophon-updated",
          packetId: pid,
          rev: updated.rev,
          colophon: updated.colophon ?? false
        });
        sendJson(res, 200, {
          ok: true,
          packetId: pid,
          rev: updated.rev,
          colophon: updated.colophon ?? false
        });
        return;
      }
      if (op === "template-save") {
        const bp = store.saveAsTemplate(pid, {
          id: typeof body.templateId === "string" ? body.templateId : void 0,
          title: typeof body.title === "string" ? body.title : void 0,
          description: typeof body.description === "string" ? body.description : void 0
        });
        sendJson(res, 200, { ok: true, template: bp, templates: registry.listTemplates(store) });
        return;
      }
      if (op === "sheet-add") {
        const out = store.addSheet(pid, {
          title: typeof body.title === "string" ? body.title : void 0,
          orientation: body.orientation === "landscape" ? "landscape" : "portrait",
          targetPages: typeof body.targetPages === "number" ? body.targetPages : void 0,
          paper: body.paper === "letter" ? "letter" : "a4",
          actor: source
        });
        emitAction({
          actor: source,
          kind: "sheet-updated",
          packetId: pid,
          rev: out.packet.rev,
          op: "sheet-add",
          sheetId: out.sheetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: out.packet.rev, sheetId: out.sheetId, sheetOrder: out.packet.sheetOrder });
        return;
      }
      if (op === "sheet-rename") {
        const sheetId = String(body.sheetId ?? "");
        const out = store.renameSheet(pid, sheetId, typeof body.title === "string" ? body.title : "", source);
        emitAction({
          actor: source,
          kind: "sheet-updated",
          packetId: pid,
          rev: out.rev,
          op: "sheet-rename",
          sheetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: out.rev });
        return;
      }
      if (op === "sheet-remove") {
        const sheetId = String(body.sheetId ?? "");
        const out = store.removeSheet(pid, sheetId, source);
        emitAction({
          actor: source,
          kind: "sheet-updated",
          packetId: pid,
          rev: out.rev,
          op: "sheet-remove",
          sheetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: out.rev, sheetOrder: out.sheetOrder });
        return;
      }
      if (op === "sheet-reorder") {
        const sheetId = String(body.sheetId ?? "");
        const dir = body.direction === "left" ? "left" : "right";
        const out = store.reorderSheet(pid, sheetId, dir);
        emitAction({
          actor: source,
          kind: "sheet-updated",
          packetId: pid,
          rev: out.rev,
          op: "sheet-reorder",
          sheetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: out.rev, sheetOrder: out.sheetOrder });
        return;
      }
      if (op === "undo" || op === "redo") {
        const out = op === "undo" ? store.undo(pid) : store.redo(pid);
        const after = store.load(pid);
        const humanBlockIds = [];
        const agentBlockIds = [];
        for (const sid of after.sheetOrder) {
          for (const b of after.sheets[sid]?.blocks ?? []) {
            if (b.origin === "human") humanBlockIds.push(b.id);
            else if (b.origin === "agent") agentBlockIds.push(b.id);
          }
        }
        emitAction({
          actor: source,
          kind: "history-stepped",
          packetId: pid,
          rev: out.rev,
          op,
          humanBlockIds: humanBlockIds.join(","),
          agentBlockIds: agentBlockIds.join(",")
        });
        sendJson(res, 200, {
          ok: true,
          packetId: pid,
          rev: out.rev,
          undoDepth: store.undoDepth(pid),
          redoDepth: store.redoDepth(pid)
        });
        return;
      }
      if (op === "annotate-add" || op === "annotate-edit" || op === "annotate-remove" || op === "annotate-resolve" || op === "annotate-unresolve") {
        const action = op === "annotate-add" ? "add" : op === "annotate-edit" ? "edit" : op === "annotate-remove" ? "remove" : op === "annotate-resolve" ? "resolve" : "unresolve";
        const annRes = await galleyAnnotate(deps, {
          packetId: pid,
          blockId: String(body.blockId ?? ""),
          action,
          author: source,
          ...body.body !== void 0 ? { body: body.body } : op === "annotate-add" ? { body: "" } : {},
          ...body.provenance !== void 0 ? { provenance: body.provenance } : {},
          annotationId: typeof body.annotationId === "string" ? body.annotationId : void 0
        });
        if (!annRes.ok) {
          sendFailure(res, annRes);
          return;
        }
        const reloaded = store.load(pid);
        if (op === "annotate-add" || op === "annotate-edit" || op === "annotate-remove" || op === "annotate-resolve" || op === "annotate-unresolve") {
          emitAction({
            actor: source,
            kind: op === "annotate-add" ? "annotation-added" : op === "annotate-edit" ? "annotation-edited" : op === "annotate-remove" ? "annotation-removed" : op === "annotate-resolve" ? "annotation-approved" : "annotation-reopened",
            packetId: pid,
            rev: reloaded.rev,
            blockId: String(body.blockId ?? ""),
            annotationId: annRes.created?.id ?? (typeof body.annotationId === "string" ? body.annotationId : void 0)
          });
        }
        sendJson(res, 200, { ...annRes, packetId: pid, rev: reloaded.rev });
        return;
      }
      if (op === "update-geometry" || op === "sheet-update") {
        const sheetId = typeof body.sheetId === "string" ? body.sheetId : packet.sheetOrder[0];
        if (!packet.sheets[sheetId]) {
          sendFailure(res, { ok: false, code: Err.SHEET_NOT_FOUND, message: `sheet ${sheetId} not found` });
          return;
        }
        const patch = {};
        if (typeof body.title === "string") patch.title = body.title;
        if ("targetPages" in body) {
          const tp = body.targetPages;
          if (tp === null || tp === void 0 || tp === "" || tp === 0) patch.targetPages = null;
          else if (typeof tp === "number" && Number.isFinite(tp) && tp >= 1) patch.targetPages = Math.floor(tp);
          else throw new StoreError("invalid_op", "targetPages must be positive integer or null");
        }
        if (body.paper === "a4" || body.paper === "letter") patch.paper = body.paper;
        if (body.orientation === "portrait" || body.orientation === "landscape") patch.orientation = body.orientation;
        const updated = store.updateSheet(pid, sheetId, patch, source);
        emitAction({
          actor: source,
          kind: "sheet-updated",
          packetId: pid,
          rev: updated.rev,
          op: op === "update-geometry" ? "update-geometry" : "sheet-update",
          sheetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: updated.rev, sheetId });
        return;
      }
      if (op === "insert-asset") {
        const mimeType = typeof body.mimeType === "string" ? body.mimeType.trim() : "";
        const rawB64 = typeof body.dataBase64 === "string" ? body.dataBase64.trim() : "";
        if (!mimeType || !rawB64) {
          sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: "insert-asset requires mimeType and dataBase64" });
          return;
        }
        const stripped = rawB64.replace(/^data:[^;]+;base64,/, "");
        const rawBytes = Buffer.from(stripped, "base64");
        if (rawBytes.length === 0 || rawBytes.length > MAX_ASSET_BYTES) {
          sendFailure(res, {
            ok: false,
            code: Err.INVALID_PARAMS,
            message: `asset size must be between 1 B and ${MAX_ASSET_BYTES} B`
          });
          return;
        }
        const normalizedAsset = normalizeWebpAsset(rawBytes, mimeType);
        const bytes = normalizedAsset.bytes;
        const finalMime = normalizedAsset.mimeType;
        const probedDims = normalizedAsset.widthPx && normalizedAsset.heightPx ? { widthPx: normalizedAsset.widthPx, heightPx: normalizedAsset.heightPx } : probeImageDimensionsOrNull(bytes);
        const seq = packet.nextAssetSeq ?? Object.keys(packet.assets ?? {}).length + 1;
        let n = seq;
        while (packet.assets && `a${n}` in packet.assets) n++;
        const assetId = `a${n}`;
        const ext = extForMime(finalMime);
        const relPath = `assets/${assetId}.${ext}`;
        const meta = {
          id: assetId,
          path: relPath,
          bytesSha256: createHash3("sha256").update(bytes).digest("hex"),
          mimeType: finalMime,
          widthPx: typeof body.widthPx === "number" ? body.widthPx : probedDims?.widthPx,
          heightPx: typeof body.heightPx === "number" ? body.heightPx : probedDims?.heightPx
        };
        store.addAsset(pid, meta, bytes);
        const targetBlockId = typeof body.blockId === "string" ? body.blockId : void 0;
        if (targetBlockId) {
          const slotMode = body.slotMode === "media-left" ? "media-left" : body.slotMode === "media-below" ? "media-below" : "media-right";
          const alt = typeof body.alt === "string" && body.alt.trim() ? body.alt.trim() : assetId;
          const explicitWidthCm = typeof body.widthCm === "number" && Number.isFinite(body.widthCm) && body.widthCm > 0 ? body.widthCm : void 0;
          const widthCm = explicitWidthCm ?? computeDefaultImageWidthCm(meta.widthPx, meta.heightPx, finalMime, slotMode);
          const slot = {
            mode: slotMode,
            asset: widthCm !== void 0 ? { id: assetId, path: relPath, alt, widthCm } : { id: assetId, path: relPath, alt }
          };
          const found = findBlock(store.load(pid), targetBlockId);
          if (!found) {
            sendFailure(res, { ok: false, code: Err.BLOCK_NOT_FOUND, message: `block ${targetBlockId} not found` });
            return;
          }
          const editRes = await galleyEditBlock(deps, {
            packetId: pid,
            sheetId: found.sheet.id,
            op: "patch",
            origin: source,
            blockId: targetBlockId,
            patch: { slot }
          });
          if (!editRes.ok) {
            sendFailure(res, editRes);
            return;
          }
          sendJson(res, 200, { ...editRes, asset: meta });
          return;
        }
        if (body.insertBlock === true && !targetBlockId) {
          const staged = registry.stageMedia({
            cwd: deps.cwd,
            ...sessionId ? { sessionId } : {},
            packetId: pid,
            assetId,
            bytes,
            mimeType: finalMime,
            title: typeof body.alt === "string" && body.alt.trim() ? body.alt.trim() : assetId,
            ...typeof body.caption === "string" ? { caption: body.caption } : {},
            slotMode: body.slotMode === "media-left" ? "media-left" : body.slotMode === "media-right" ? "media-right" : "media-below",
            ...typeof body.widthCm === "number" && Number.isFinite(body.widthCm) && body.widthCm > 0 ? { widthCm: body.widthCm } : {},
            insertBlock: true,
            ...typeof body.sheetId === "string" ? { sheetId: body.sheetId } : {},
            actor: source
          });
          const reloaded2 = store.load(pid);
          if (staged.insertedBlockId) {
            emitAction({
              actor: source,
              kind: "block-committed",
              packetId: pid,
              rev: reloaded2.rev,
              blockId: staged.insertedBlockId,
              op: "insert"
            });
          } else {
            emitAction({
              actor: source,
              kind: "asset-staged",
              packetId: pid,
              rev: reloaded2.rev,
              assetId
            });
          }
          sendJson(res, 200, { ...staged, rev: reloaded2.rev, asset: meta });
          return;
        }
        const reloaded = store.load(pid);
        emitAction({
          actor: source,
          kind: "asset-staged",
          packetId: pid,
          rev: reloaded.rev,
          assetId
        });
        sendJson(res, 200, { ok: true, packetId: pid, rev: reloaded.rev, asset: meta });
        return;
      }
      if (op === "batch") {
        const explicitSheetId = typeof body.sheetId === "string" ? body.sheetId : void 0;
        const result = await galleyEditBlock(
          { ...deps, registry, ...sessionId ? { sessionId } : {} },
          {
            packetId: pid,
            ...explicitSheetId !== void 0 ? { sheetId: explicitSheetId } : {},
            op: "batch",
            origin: source,
            ops: Array.isArray(body.ops) || typeof body.ops === "string" ? body.ops : void 0
          }
        );
        if (!result.ok) {
          sendFailure(res, result);
          return;
        }
        if ((result.appliedCount ?? 0) > 0 || (result.blocks?.length ?? 0) > 0) {
          emitAction({
            actor: source,
            kind: "block-committed",
            packetId: pid,
            rev: result.rev,
            sheetId: result.sheetId,
            op: "batch",
            committedBlockIds: (result.blocks ?? []).map((b) => b.id).join(",")
          });
        }
        sendJson(res, 200, result);
        return;
      }
      if (op === "insert" || op === "patch" || op === "move" || op === "remove") {
        const blockId = typeof body.blockId === "string" ? body.blockId : void 0;
        const explicitSheetId = typeof body.sheetId === "string" ? body.sheetId : void 0;
        const located = blockId ? findBlock(packet, blockId) : null;
        const previewSheetId = explicitSheetId ?? located?.sheet.id ?? packet.sheetOrder[0];
        if (explicitSheetId && !packet.sheets[explicitSheetId]) {
          sendFailure(res, { ok: false, code: Err.SHEET_NOT_FOUND, message: `sheet ${explicitSheetId} not found` });
          return;
        }
        const sheetForIndex = packet.sheets[previewSheetId];
        let beforeId = typeof body.beforeId === "string" ? body.beforeId : void 0;
        const afterId = typeof body.afterId === "string" ? body.afterId : typeof body.afterBlockId === "string" ? body.afterBlockId : void 0;
        if (!beforeId && !afterId && op === "insert" && sheetForIndex) {
          if (typeof body.index === "number" && body.index >= 0 && body.index < sheetForIndex.blocks.length) {
            beforeId = sheetForIndex.blocks[body.index].id;
          }
        }
        let toBeforeId = typeof body.toBeforeId === "string" ? body.toBeforeId : void 0;
        let toAfterId = typeof body.toAfterId === "string" ? body.toAfterId : void 0;
        if (op === "move" && !toBeforeId && !toAfterId) {
          const targetSh = packet.sheets[typeof body.toSheetId === "string" ? body.toSheetId : previewSheetId] ?? sheetForIndex;
          if (typeof body.afterBlockId === "string") {
            toAfterId = body.afterBlockId;
          } else if (typeof body.index === "number" && targetSh) {
            const without = targetSh.blocks.filter((b) => b.id !== blockId);
            if (body.index <= 0 && without.length > 0) toBeforeId = without[0].id;
            else if (body.index > 0 && body.index <= without.length) toAfterId = without[Math.min(body.index, without.length) - 1].id;
          }
        }
        let patchObj = body.patch && typeof body.patch === "object" ? { ...body.patch } : void 0;
        if (op === "patch" && !patchObj) {
          patchObj = {};
          if (body.content && typeof body.content === "object") {
            Object.assign(patchObj, body.content);
          }
          if (body.slot !== void 0) patchObj.slot = body.slot;
          if (body.dependsOn !== void 0) patchObj.dependsOn = body.dependsOn;
          if (body.provenance !== void 0) patchObj.provenance = body.provenance;
          if (body.pageBreakBefore !== void 0) patchObj.pageBreakBefore = body.pageBreakBefore;
        }
        const result = await galleyEditBlock(
          { ...deps, registry, ...sessionId ? { sessionId } : {} },
          {
            packetId: pid,
            ...explicitSheetId !== void 0 ? { sheetId: explicitSheetId } : {},
            op,
            origin: source,
            beforeId,
            afterId,
            block: body.block,
            blockId,
            baseHash: typeof body.baseHash === "string" ? body.baseHash : void 0,
            patch: patchObj,
            toSheetId: typeof body.toSheetId === "string" ? body.toSheetId : void 0,
            toBeforeId,
            toAfterId
          }
        );
        if (!result.ok) {
          sendFailure(res, result);
          return;
        }
        if (result.applied) {
          emitAction({
            actor: source,
            kind: "block-committed",
            packetId: pid,
            rev: result.rev,
            sheetId: result.sheetId,
            blockId: result.block?.id ?? blockId,
            op
          });
        }
        sendJson(res, 200, result);
        return;
      }
      sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: `unsupported edit op '${op}'` });
    } catch (error) {
      sendFailure(res, mapError(error));
    }
  }
  async function handleProposalDecide(req, res, url, proposalId) {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false, code: Err.INVALID_PARAMS, message: "method not allowed", fields: {} });
      return;
    }
    let body;
    try {
      body = await readJsonBody2(req);
    } catch (error) {
      sendFailure(res, mapError(error));
      return;
    }
    const cwdParam = (typeof body.cwd === "string" ? body.cwd : url.searchParams.get("cwd"))?.trim() || null;
    if (cwdParam) noteGalleyCwd(cwdParam);
    const { deps, root, cwd } = await hostDeps.getDepsForCwd(cwdParam);
    const { store } = deps;
    const sessionId = extractSessionId(url, body);
    const emitProposalAction = (ev) => {
      try {
        hostDeps.onGalleyAction?.({
          cwd,
          ...sessionId ? { sessionId } : {},
          ...ev
        });
      } catch {
      }
    };
    const pid = resolveHttpPacketId(
      root,
      store,
      typeof body.packetId === "string" ? body.packetId : void 0,
      sessionId
    );
    if (!pid) {
      sendFailure(res, { ok: false, code: Err.NO_ACTIVE_PACKET, message: "no active packet" });
      return;
    }
    if (!store.load(pid)) {
      sendFailure(res, { ok: false, code: Err.PACKET_NOT_FOUND, message: `packet ${pid} not found` });
      return;
    }
    const action = typeof body.action === "string" ? body.action : "";
    const wantsReExport = body.reExport === true;
    const runOptionalReExport = async (reloadedPacket) => {
      if (!wantsReExport) return void 0;
      const exportFormat = typeof body.exportFormat === "string" && (body.exportFormat === "pdf" || body.exportFormat === "docx" || body.exportFormat === "typ" || body.exportFormat === "tex" || body.exportFormat === "md") ? body.exportFormat : "pdf";
      const sessionTitle = typeof body.sessionTitle === "string" ? body.sessionTitle.trim() : "";
      const exportSubdir = sessionId ? deps.store.resolveSessionExportFolder(sessionId, sessionTitle || null) ?? void 0 : void 0;
      const force = body.force === true;
      const exportRes = await galleyExport(
        { ...deps, registry },
        {
          packetId: pid,
          format: exportFormat,
          outDir: cwd,
          ...exportSubdir ? { exportSubdir } : {},
          origin: "human",
          force
        }
      );
      if (!exportRes.ok) {
        return {
          ok: false,
          code: exportRes.code,
          message: exportRes.message
        };
      }
      emitProposalAction({
        actor: "human",
        kind: "document-exported",
        packetId: pid,
        rev: reloadedPacket.rev,
        colophon: reloadedPacket.colophon,
        format: exportRes.format,
        files: exportRes.files ?? [],
        preflightWarnings: exportRes.preflightWarnings,
        forced: force
      });
      return {
        ok: true,
        format: exportRes.format,
        files: exportRes.files ?? [],
        preflightWarnings: exportRes.preflightWarnings
      };
    };
    if (proposalId === "_all" || action === "accept-all") {
      const summary2 = store.acceptAllProposals(pid);
      const reloaded = store.load(pid);
      const proofs = await getCachedProofs(root, deps, reloaded);
      if (summary2.accepted.length > 0) {
        emitProposalAction({
          actor: "human",
          kind: "proposal-accepted",
          packetId: pid,
          rev: summary2.rev,
          acceptedProposalIds: summary2.accepted.join(",")
        });
      }
      const exported = summary2.accepted.length > 0 ? await runOptionalReExport(reloaded) : void 0;
      sendJson(res, 200, {
        ok: true,
        accepted: summary2.accepted,
        conflicted: summary2.conflicted,
        rev: summary2.rev,
        proofs,
        ...exported ? { exported } : {}
      });
      return;
    }
    if (action !== "accept" && action !== "revert" && action !== "reject") {
      sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: "action must be accept, revert, or accept-all" });
      return;
    }
    if (action === "revert" || action === "reject") {
      const updated = store.setProposalStatus(pid, proposalId, "rejected");
      if (!updated) {
        sendFailure(res, { ok: false, code: Err.PROPOSAL_NOT_FOUND, message: `proposal ${proposalId} not found` });
        return;
      }
      const reloaded = store.load(pid);
      const proofs = await getCachedProofs(root, deps, reloaded);
      const located = findBlock(reloaded, updated.targetBlockId);
      emitProposalAction({
        actor: "human",
        kind: "proposal-rejected",
        packetId: pid,
        rev: reloaded.rev,
        sheetId: located?.sheet.id,
        proposalId,
        blockId: updated.targetBlockId,
        op: updated.op ?? "patch"
      });
      sendJson(res, 200, {
        ok: true,
        proposal: updated,
        block: located ? blockOutline(located.block) : null,
        rev: reloaded.rev,
        proof: located ? proofs.find((p) => p.sheetId === located.sheet.id) ?? null : null
      });
      return;
    }
    try {
      const accepted = store.applyProposal(pid, proposalId);
      const reloaded = store.load(pid);
      const proofs = await getCachedProofs(root, deps, reloaded);
      const located = findBlock(reloaded, accepted.targetBlockId);
      emitProposalAction({
        actor: "human",
        kind: "proposal-accepted",
        packetId: pid,
        rev: reloaded.rev,
        sheetId: located?.sheet.id,
        proposalId,
        blockId: accepted.targetBlockId,
        op: accepted.op ?? "patch"
      });
      const exported = await runOptionalReExport(reloaded);
      sendJson(res, 200, {
        ok: true,
        proposal: accepted,
        block: located ? blockOutline(located.block) : null,
        rev: reloaded.rev,
        proof: located ? proofs.find((p) => p.sheetId === located.sheet.id) ?? null : null,
        ...exported ? { exported } : {}
      });
    } catch (error) {
      if (error instanceof StoreError && error.code === "conflict") {
        store.setProposalStatus(pid, proposalId, "conflicted");
      }
      sendFailure(res, mapError(error));
    }
  }
  async function handleExport(req, res, url) {
    if (req.method !== "POST") {
      sendJson(res, 405, { ok: false, code: Err.INVALID_PARAMS, message: "method not allowed", fields: {} });
      return;
    }
    let body;
    try {
      body = await readJsonBody2(req);
    } catch (error) {
      sendFailure(res, mapError(error));
      return;
    }
    const cwdParam = (typeof body.cwd === "string" ? body.cwd : url.searchParams.get("cwd"))?.trim() || null;
    if (cwdParam) noteGalleyCwd(cwdParam);
    const { deps, root, cwd } = await hostDeps.getDepsForCwd(cwdParam);
    const sessionId = extractSessionId(url, body);
    const format = typeof body.format === "string" ? body.format : "pdf";
    const sheetIds = Array.isArray(body.sheetIds) && body.sheetIds.length > 0 ? body.sheetIds.filter((s) => typeof s === "string") : void 0;
    const sheetId = typeof body.sheetId === "string" ? body.sheetId : void 0;
    const explicitPacketId = typeof body.packetId === "string" ? body.packetId : void 0;
    const hasSession = Boolean(sessionId);
    const resolvedPacketId = resolveHttpPacketId(root, deps.store, explicitPacketId, sessionId);
    if (hasSession && !resolvedPacketId) {
      sendFailure(res, { ok: false, code: Err.NO_ACTIVE_PACKET, message: "no active packet bound to this session" });
      return;
    }
    const source = body.source === "agent" || body.origin === "agent" ? "agent" : "human";
    const force = body.force === true;
    const sessionTitle = typeof body.sessionTitle === "string" ? body.sessionTitle.trim() : "";
    const exportSubdir = sessionId ? deps.store.resolveSessionExportFolder(sessionId, sessionTitle || null) ?? void 0 : void 0;
    const result = await galleyExport(
      { ...deps, registry },
      {
        packetId: resolvedPacketId ?? void 0,
        sheetId,
        sheetIds,
        format,
        outDir: cwd,
        ...exportSubdir ? { exportSubdir } : {},
        origin: source,
        force
      }
    );
    if (!result.ok) {
      sendFailure(res, result);
      return;
    }
    const finalPid = resolvedPacketId ?? deps.store.getActivePacket();
    const exportedPacket = finalPid ? deps.store.load(finalPid) : null;
    try {
      hostDeps.onGalleyAction?.({
        cwd,
        ...sessionId ? { sessionId } : {},
        actor: source,
        kind: "document-exported",
        packetId: finalPid,
        rev: exportedPacket?.rev,
        colophon: exportedPacket?.colophon,
        format: result.format,
        files: result.files ?? [],
        preflightWarnings: result.preflightWarnings,
        forced: force
      });
    } catch {
    }
    sendJson(res, 200, {
      ok: true,
      packetId: finalPid,
      format: result.format,
      files: result.files ?? [],
      preflightWarnings: result.preflightWarnings
    });
  }
  async function handleDownload(req, res, url) {
    if (req.method !== "GET") {
      sendJson(res, 405, { ok: false, code: Err.INVALID_PARAMS, message: "method not allowed", fields: {} });
      return;
    }
    const cwdParam = url.searchParams.get("cwd")?.trim() || null;
    if (cwdParam) noteGalleyCwd(cwdParam);
    const { cwd } = await hostDeps.getDepsForCwd(cwdParam);
    const relPath = url.searchParams.get("path")?.trim() ?? "";
    if (!relPath) {
      sendFailure(res, { ok: false, code: Err.INVALID_PARAMS, message: "path query parameter required" });
      return;
    }
    const exportsRoot = resolve3(cwd, "galley-exports");
    const targetAbs = resolve3(cwd, relPath);
    if (!targetAbs.startsWith(exportsRoot + sep)) {
      sendFailure(res, {
        ok: false,
        code: Err.INVALID_PARAMS,
        message: "download path must reside inside galley-exports/"
      });
      return;
    }
    if (!existsSync5(targetAbs) || !statSync2(targetAbs).isFile()) {
      sendFailure(res, { ok: false, code: Err.EXPORT_FAILED, message: `exported file '${relPath}' not found` });
      return;
    }
    const bytes = readFileSync5(targetAbs);
    const safeName = basename2(targetAbs).replace(/[^A-Za-z0-9._-]/g, "_");
    res.writeHead(200, {
      "content-type": contentTypeForExt(extname(targetAbs)),
      "content-length": String(bytes.length),
      "content-disposition": `attachment; filename="${safeName}"`,
      "cache-control": "no-store"
    });
    res.end(bytes);
  }
  return async function dispatch(req, res) {
    const url = parseUrl(req);
    const pathname = url.pathname;
    if (pathname === STATE_ROUTE) {
      await handleState(req, res, url);
      return true;
    }
    if (pathname === EDIT_ROUTE) {
      await handleEdit(req, res, url);
      return true;
    }
    if (pathname === EXPORT_ROUTE) {
      await handleExport(req, res, url);
      return true;
    }
    if (pathname === DOWNLOAD_ROUTE) {
      await handleDownload(req, res, url);
      return true;
    }
    if (pathname.startsWith(PROPOSAL_ROUTE_PREFIX + "/")) {
      const rest = pathname.slice(PROPOSAL_ROUTE_PREFIX.length + 1);
      const m = rest.match(/^([^/]+)\/decide$/);
      if (m) {
        await handleProposalDecide(req, res, url, decodeURIComponent(m[1]));
        return true;
      }
      sendJson(res, 404, { ok: false, code: Err.PROPOSAL_NOT_FOUND, message: "route not found", fields: {} });
      return true;
    }
    return false;
  };
}

// src/host/tools.ts
var Err = {
  NO_ACTIVE_PACKET: "GALLEY_NO_ACTIVE_PACKET",
  PACKET_NOT_FOUND: "GALLEY_PACKET_NOT_FOUND",
  SHEET_NOT_FOUND: "GALLEY_SHEET_NOT_FOUND",
  BLOCK_NOT_FOUND: "GALLEY_BLOCK_NOT_FOUND",
  BLOCK_TYPE_MISMATCH: "GALLEY_BLOCK_TYPE_MISMATCH",
  DEPENDENCY_CYCLE: "GALLEY_DEPENDENCY_CYCLE",
  ASSET_NOT_FOUND: "GALLEY_ASSET_NOT_FOUND",
  ASSET_LIMIT_EXCEEDED: "GALLEY_ASSET_LIMIT_EXCEEDED",
  PROPOSAL_NOT_FOUND: "GALLEY_PROPOSAL_NOT_FOUND",
  PROPOSAL_CONFLICT: "GALLEY_PROPOSAL_CONFLICT",
  ANNOTATION_NOT_FOUND: "GALLEY_ANNOTATION_NOT_FOUND",
  TYPST_COMPILE_ERROR: "GALLEY_TYPST_COMPILE_ERROR",
  EXPORT_FAILED: "GALLEY_EXPORT_FAILED",
  EXPORT_BLOCKED_BY_PREFLIGHT: "GALLEY_EXPORT_BLOCKED_BY_PREFLIGHT",
  INVALID_PARAMS: "GALLEY_INVALID_PARAMS"
};
function fail(code, message) {
  return { ok: false, code, message };
}
function toStoreCode(code) {
  switch (code) {
    case "conflict":
      return Err.PROPOSAL_CONFLICT;
    case "cycle":
      return Err.DEPENDENCY_CYCLE;
    case "no_undo":
    case "no_redo":
      return Err.INVALID_PARAMS;
    case "asset_limit":
      return Err.ASSET_LIMIT_EXCEEDED;
    case "asset_not_found":
      return Err.ASSET_NOT_FOUND;
    case "proposal_not_found":
      return Err.PROPOSAL_NOT_FOUND;
    case "not_found":
      return Err.BLOCK_NOT_FOUND;
    case "invalid_op":
    case "inline_limit":
    case "invalid_slot":
      return Err.INVALID_PARAMS;
    case "invalid_block":
      return Err.BLOCK_TYPE_MISMATCH;
    default:
      return code;
  }
}
function mapError(error) {
  if (error instanceof StoreError) {
    const t = fail(toStoreCode(error.code), error.message);
    if (t.code === Err.PROPOSAL_CONFLICT && /base hash mismatch/.test(error.message)) {
      t.diagnostics = error.message;
    }
    return t;
  }
  if (error instanceof Error) {
    if (error.message.startsWith("COMPILE")) return fail(Err.TYPST_COMPILE_ERROR, error.message);
    return fail(Err.EXPORT_FAILED, error.message);
  }
  return fail(Err.EXPORT_FAILED, String(error));
}
function inlineText(inlines) {
  if (!inlines) return "";
  if (!Array.isArray(inlines)) {
    return isInlineObject(inlines) ? inlineText([inlines]) : typeof inlines === "string" ? inlines : "";
  }
  return inlines.map((i) => {
    switch (i.t) {
      case "text":
        return i.v;
      case "strong":
        return inlineText(i.c);
      case "emph":
        return inlineText(i.c);
      case "code":
        return i.v;
      case "cloze":
        return i.hint ?? "";
      case "math":
        return i.v;
      case "newline":
        return "\n";
      default:
        return "";
    }
  }).join("");
}
function blockText(block) {
  const b = block;
  switch (block.type) {
    case "header": {
      const f = block.fields ?? { titel: "" };
      return [f.titel, f.subtitle, f.fach, f.klasse, f.datum, f.name].filter(Boolean).join(" \xB7 ");
    }
    case "table": {
      const cell = (c) => inlineText(c);
      const t = block;
      const head = (t.headers ?? []).map(cell).join(" | ");
      const body = (t.rows ?? []).map((r) => r.map(cell).join(" | ")).join("\n");
      return [head, body].filter(Boolean).join("\n");
    }
    case "callout": {
      const bodyTxt = inlineText(b.body ?? void 0);
      return block.title ? [block.title, bodyTxt].filter(Boolean).join(": ") : bodyTxt;
    }
    default:
      return inlineText(b.body ?? void 0);
  }
}
function blockOutline(block) {
  const text = blockText(block).replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  return {
    id: block.id,
    type: block.type,
    hash: block.hash,
    origin: block.origin,
    words,
    preview: text.slice(0, 60),
    stale: block.stale != null
  };
}
function staleBlockIds(packet) {
  const out = [];
  for (const sid of packet.sheetOrder) {
    for (const b of packet.sheets[sid].blocks) {
      if (b.stale != null) out.push(b.id);
    }
  }
  return out;
}
function resolvePacketId(deps, packetId) {
  const pid = packetId ?? deps.store.getActivePacket();
  if (!pid) return fail(Err.NO_ACTIVE_PACKET, "no active packet (packetId required)");
  if (!deps.store.load(pid)) return fail(Err.PACKET_NOT_FOUND, `packet ${pid} not found`);
  return pid;
}
function assetBytesForPacket(deps, packet) {
  const out = {};
  for (const id of Object.keys(packet.assets ?? {})) {
    const bytes = deps.store.readAsset(packet.id, id);
    if (bytes && bytes.length > 0) out[id] = bytes;
  }
  return out;
}
var MAX_INLINE_NODES = 5e3;
var MAX_INLINE_DEPTH = 3;
function coerceWidthCm(rawAsset) {
  const cand = rawAsset.widthCm ?? rawAsset.width;
  if (typeof cand === "number" && Number.isFinite(cand) && cand > 0) {
    return Math.min(18, Math.max(0.8, Math.round(cand * 100) / 100));
  }
  if (typeof cand === "string") {
    const trimmed = cand.trim().toLowerCase();
    const cmMatch = /^(\d+(?:\.\d+)?)\s*(?:cm)?$/.exec(trimmed);
    if (cmMatch) {
      const v = Number(cmMatch[1]);
      if (Number.isFinite(v) && v > 0) return Math.min(18, Math.max(0.8, Math.round(v * 100) / 100));
    }
    const mmMatch = /^(\d+(?:\.\d+)?)\s*mm$/.exec(trimmed);
    if (mmMatch) {
      const v = Number(mmMatch[1]) / 10;
      if (Number.isFinite(v) && v > 0) return Math.min(18, Math.max(0.8, Math.round(v * 100) / 100));
    }
  }
  return void 0;
}
function normalizeSlotInput(rawSlot) {
  if (!rawSlot || typeof rawSlot !== "object") return { mode: "full" };
  if (rawSlot.asset && typeof rawSlot.asset === "object") {
    const coerced = coerceWidthCm(rawSlot.asset);
    if (coerced !== void 0) {
      return {
        ...rawSlot,
        asset: {
          id: rawSlot.asset.id,
          path: rawSlot.asset.path,
          alt: rawSlot.asset.alt ?? "",
          widthCm: coerced
        }
      };
    }
  }
  return rawSlot;
}
function isRawAbsoluteAssetPath(rawPath) {
  if (typeof rawPath !== "string") return false;
  const p = rawPath.trim();
  if (!p) return false;
  return p.startsWith("/") || p.startsWith("\\") || /^[A-Za-z]:[\\/]/.test(p) || /^\$(?:DSH_HOME|HOME)\b/.test(p) || /^~[\\/]/.test(p);
}
function rawAbsoluteAssetPathHint(rawPath) {
  return `Raw host path "${rawPath}" cannot be referenced directly in slot.asset; stage the image first via studio_call_tool(name="fundus_stage_media", args={ sourceId: "src-...", insertBlock: true }) so Galley copies it into packet assets.`;
}
function validateSlot(slot) {
  if (!slot || typeof slot !== "object") return "invalid_slot";
  if (slot.mode === "full" && slot.asset) return "invalid_slot";
  if ((slot.mode === "media-right" || slot.mode === "media-left" || slot.mode === "media-below") && !slot.asset) {
    return "invalid_slot";
  }
  if (slot.mode === "card-grid" && slot.columns !== void 0 && ![2, 3, 4].includes(slot.columns)) {
    return "invalid_slot";
  }
  return null;
}
function validateInline(inlines) {
  let count = 0;
  const walk = (node, depth) => {
    count++;
    if (count > MAX_INLINE_NODES) return "inline_limit";
    if (depth > MAX_INLINE_DEPTH) return "inline_limit";
    if (node.t === "strong" || node.t === "emph") {
      for (const c of node.c) {
        const e = walk(c, depth + 1);
        if (e) return e;
      }
    }
    return null;
  };
  for (const i of inlines) {
    const e = walk(i, 1);
    if (e) return e;
  }
  return null;
}
function toInline(body) {
  if (typeof body === "string") return parseInlines(body);
  if (Array.isArray(body)) return body;
  if (isInlineObject(body)) return [body];
  return parseInlines(body === void 0 || body === null ? "" : String(body));
}
function isInlineObject(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false;
  const t = x.t;
  return t === "text" || t === "strong" || t === "emph" || t === "code" || t === "cloze" || t === "math" || t === "newline";
}
function normalizeTableCell(rawCell) {
  if (rawCell === null || rawCell === void 0) return { cell: [], error: null };
  if (typeof rawCell === "string") {
    const parsed = parseInlines(rawCell);
    const e = validateInline(parsed);
    return e ? { cell: [], error: e } : { cell: parsed, error: null };
  }
  if (isInlineObject(rawCell)) {
    const e = validateInline([rawCell]);
    return e ? { cell: [], error: e } : { cell: [rawCell], error: null };
  }
  if (Array.isArray(rawCell)) {
    const out = [];
    for (const item of rawCell) {
      if (typeof item === "string") out.push({ t: "text", v: item });
      else if (isInlineObject(item)) out.push(item);
      else return { cell: [], error: "invalid_block" };
    }
    if (out.length > 0) {
      const e = validateInline(out);
      if (e) return { cell: [], error: e };
    }
    return { cell: out, error: null };
  }
  return { cell: [], error: "invalid_block" };
}
function normalizeTableHeaders(rawHeaders) {
  if (rawHeaders === void 0 || rawHeaders === null) return { headers: [], error: null };
  if (!Array.isArray(rawHeaders)) return { headers: [], error: "invalid_block" };
  const headers = [];
  for (const c of rawHeaders) {
    const res = normalizeTableCell(c);
    if (res.error) return { headers: [], error: res.error };
    headers.push(res.cell);
  }
  return { headers, error: null };
}
function normalizeTableRows(rawRows) {
  if (rawRows === void 0 || rawRows === null) return { rows: [], error: null };
  if (!Array.isArray(rawRows)) return { rows: [], error: "invalid_block" };
  const rows = [];
  for (const rawRow of rawRows) {
    if (!Array.isArray(rawRow)) return { rows: [], error: "invalid_block" };
    const row = [];
    for (const c of rawRow) {
      const res = normalizeTableCell(c);
      if (res.error) return { rows: [], error: res.error };
      row.push(res.cell);
    }
    rows.push(row);
  }
  return { rows, error: null };
}
function normalizeTableColWidths(rawWidths) {
  if (rawWidths === void 0 || rawWidths === null) return { colWidths: void 0, error: null };
  if (!Array.isArray(rawWidths)) return { colWidths: void 0, error: "invalid_block" };
  const out = [];
  for (const w of rawWidths) {
    if (typeof w === "number" && Number.isFinite(w) && w > 0) {
      out.push(w);
    } else if (typeof w === "string" && /^(\d+(\.\d+)?(%|fr|pt|cm|mm|em)|auto)$/.test(w.trim())) {
      out.push(w.trim());
    } else {
      return { colWidths: void 0, error: "invalid_block" };
    }
  }
  return { colWidths: out.length > 0 ? out : void 0, error: null };
}
function normalizeDependsOn(packet, rawDeps, now) {
  if (rawDeps === void 0 || rawDeps === null) return { deps: [], error: null };
  if (!Array.isArray(rawDeps)) return { deps: [], error: "invalid_op" };
  const deps = [];
  for (const item of rawDeps) {
    if (typeof item === "string") {
      const target = findBlock(packet, item);
      deps.push({ id: item, sinceHash: target ? target.block.hash : "", at: now });
    } else if (item && typeof item === "object" && typeof item.id === "string") {
      const d = item;
      const target = findBlock(packet, d.id);
      const sinceHash = typeof d.sinceHash === "string" && d.sinceHash.length > 0 ? d.sinceHash : target ? target.block.hash : "";
      deps.push({ id: d.id, sinceHash, at: typeof d.at === "string" ? d.at : now });
    } else {
      return { deps: [], error: "invalid_op" };
    }
  }
  return { deps, error: null };
}
var KNOWN_HEADER_KEYS = /* @__PURE__ */ new Set([
  "titel",
  "title",
  "subtitle",
  "untertitel",
  "fach",
  "subject",
  "klasse",
  "group",
  "meta",
  "datum",
  "date",
  "name",
  "_unknownKeys"
]);
function normalizeHeaderFields(rawFields) {
  if (!rawFields || typeof rawFields !== "object" || Array.isArray(rawFields)) return { titel: "" };
  const f = rawFields;
  const str = (v) => typeof v === "string" ? v : void 0;
  const out = {
    titel: str(f.titel) ?? str(f.title) ?? ""
  };
  const subtitle = str(f.subtitle) ?? str(f.untertitel);
  if (subtitle !== void 0 && subtitle !== "") out.subtitle = subtitle;
  const fach = str(f.fach) ?? str(f.subject);
  if (fach !== void 0) out.fach = fach;
  const klasse = str(f.klasse) ?? str(f.group);
  if (klasse !== void 0) out.klasse = klasse;
  const meta = str(f.meta);
  if (meta !== void 0 && meta !== "") out.meta = meta;
  const datum = str(f.datum) ?? str(f.date);
  if (datum !== void 0) out.datum = datum;
  if ("name" in f && f.name !== void 0 && f.name !== null) {
    out.name = String(f.name);
  }
  const unknown = Object.keys(f).filter(
    (k) => !KNOWN_HEADER_KEYS.has(k) && f[k] !== void 0 && f[k] !== null && f[k] !== ""
  );
  if (unknown.length > 0) {
    out._unknownKeys = unknown.sort();
  }
  return out;
}
function extractHeaderTitleFallback(raw) {
  if (typeof raw.titel === "string" && raw.titel.trim()) return raw.titel.trim();
  if (typeof raw.title === "string" && raw.title.trim()) return raw.title.trim();
  if (raw.body !== void 0 && raw.body !== null) {
    const flat = inlineText(toInline(raw.body)).replace(/\s+/g, " ").trim();
    if (flat) return flat;
  }
  return "";
}
function isEmptyBlockBody(body) {
  if (body === void 0 || body === null || body === "") return true;
  if (typeof body === "string") return !body.trim();
  if (Array.isArray(body)) return body.length === 0;
  return false;
}
function coerceHeadingTitleToBody(raw) {
  if (!isEmptyBlockBody(raw.body)) return raw;
  if (typeof raw.title !== "string" || !raw.title.trim()) return raw;
  const { title: _drop, ...rest } = raw;
  return { ...rest, body: raw.title.trim() };
}
function coerceAgentColophonValue(value, origin) {
  if (origin !== "agent") return value;
  if (value === "eu-ai-reviewed") return "eu-ai-draft";
  return value;
}
var HEADER_SHORTHAND_PATCH_KEYS = /* @__PURE__ */ new Set([
  "titel",
  "title",
  "subtitle",
  "untertitel",
  "fach",
  "subject",
  "klasse",
  "group",
  "meta",
  "datum",
  "date",
  "name",
  "body"
]);
function resolveHeaderPatchFields(existingFields, patchInput) {
  const prev = existingFields ?? { titel: "" };
  if ("fields" in patchInput && patchInput.fields && typeof patchInput.fields === "object" && !Array.isArray(patchInput.fields)) {
    const rf = patchInput.fields;
    const norm2 = normalizeHeaderFields(rf);
    if (!String(norm2.titel ?? "").trim()) {
      const fb = extractHeaderTitleFallback(patchInput);
      const explicitEmptyTitle = "titel" in rf || "title" in rf;
      if (fb) {
        norm2.titel = fb;
      } else if (!explicitEmptyTitle && typeof prev.titel === "string" && prev.titel.trim()) {
        norm2.titel = prev.titel;
      }
    }
    return norm2;
  }
  const hasShorthand = Object.keys(patchInput).some((k) => HEADER_SHORTHAND_PATCH_KEYS.has(k));
  if (!hasShorthand) return null;
  const mergedRaw = { ...prev };
  if ("title" in patchInput || "titel" in patchInput) {
    delete mergedRaw.titel;
    delete mergedRaw.title;
  }
  if ("subtitle" in patchInput || "untertitel" in patchInput) {
    delete mergedRaw.subtitle;
    delete mergedRaw.untertitel;
  }
  if ("subject" in patchInput || "fach" in patchInput) {
    delete mergedRaw.fach;
    delete mergedRaw.subject;
  }
  if ("group" in patchInput || "meta" in patchInput || "klasse" in patchInput) {
    delete mergedRaw.klasse;
    delete mergedRaw.group;
    delete mergedRaw.meta;
  }
  if ("date" in patchInput || "datum" in patchInput) {
    delete mergedRaw.datum;
    delete mergedRaw.date;
  }
  for (const [k, v] of Object.entries(patchInput)) {
    if (k !== "body" && HEADER_SHORTHAND_PATCH_KEYS.has(k)) {
      mergedRaw[k] = v;
    }
  }
  if ("body" in patchInput && !("title" in patchInput) && !("titel" in patchInput)) {
    const bodyTitle = extractHeaderTitleFallback({ body: patchInput.body });
    if (bodyTitle) mergedRaw.titel = bodyTitle;
  }
  const norm = normalizeHeaderFields(mergedRaw);
  if (!String(norm.titel ?? "").trim()) {
    const fb = extractHeaderTitleFallback(patchInput);
    if (fb) norm.titel = fb;
  }
  return norm;
}
var VALID_BLOCK_TYPES = [
  "header",
  "heading",
  "prose",
  "source_text",
  "task",
  "table",
  "callout",
  "answer"
];
var ALLOWED_INSERT_BLOCK_KEYS = /* @__PURE__ */ new Set([
  "id",
  "type",
  "body",
  "caption",
  "title",
  "titel",
  "subtitle",
  "untertitel",
  "fach",
  "subject",
  "klasse",
  "group",
  "meta",
  "datum",
  "date",
  "name",
  "fields",
  "level",
  "numbered",
  "tone",
  "lineNumbers",
  "headers",
  "rows",
  "colWidths",
  "pageBreakBefore",
  "dependsOn",
  "provenance",
  "slot",
  "origin",
  "updatedAt",
  "hash",
  "stale"
]);
var ALLOWED_BASE_PATCH_KEYS = /* @__PURE__ */ new Set([
  "body",
  "title",
  "fields",
  "level",
  "numbered",
  "tone",
  "lineNumbers",
  "headers",
  "rows",
  "colWidths",
  "pageBreakBefore",
  "dependsOn",
  "provenance",
  "slot"
]);
var ALLOWED_PATCH_KEYS_LIST = [
  "body",
  "title",
  "fields",
  "level",
  "numbered",
  "tone",
  "lineNumbers",
  "headers",
  "rows",
  "colWidths",
  "pageBreakBefore",
  "dependsOn",
  "provenance",
  "slot"
].join(", ");
function normalizeCalloutTone(rawTone) {
  if (rawTone === void 0 || rawTone === null || rawTone === "") {
    return { tone: "info", error: null };
  }
  const s = String(rawTone).trim().toLowerCase();
  if (s === "info" || s === "merksatz" || s === "note") return { tone: "info", error: null };
  if (s === "hint" || s === "tip") return { tone: "hint", error: null };
  if (s === "warning" || s === "danger" || s === "caution") return { tone: "warning", error: null };
  return {
    tone: "info",
    error: "invalid_block",
    message: `Unknown callout.tone "${String(rawTone)}". Valid tones: info, hint, warning (aliases: tip, merksatz, danger).`
  };
}
function normalizeSourceLineNumbers(rawLn) {
  if (rawLn === void 0 || rawLn === null || rawLn === false) {
    return { lineNumbers: void 0, error: null };
  }
  if (rawLn === true) {
    return { lineNumbers: { every: 5, start: 1 }, error: null };
  }
  if (typeof rawLn === "object" && !Array.isArray(rawLn)) {
    const obj = rawLn;
    const every = obj.every === void 0 ? 5 : Number(obj.every);
    const start = obj.start === void 0 ? void 0 : Number(obj.start);
    if (!Number.isFinite(every) || every < 1) return { lineNumbers: void 0, error: "invalid_block" };
    if (start !== void 0 && (!Number.isFinite(start) || start < 1)) {
      return { lineNumbers: void 0, error: "invalid_block" };
    }
    return {
      lineNumbers: {
        every: Math.floor(every),
        ...start !== void 0 ? { start: Math.floor(start) } : {}
      },
      error: null
    };
  }
  return { lineNumbers: void 0, error: "invalid_block" };
}
function summarizeCompileError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const firstLine = raw.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? raw.trim();
  return firstLine.length > 280 ? `${firstLine.slice(0, 277)}...` : firstLine || "Typst compile failed";
}
function buildBlock(packet, raw, origin, opts) {
  const unknownBlockKeys = Object.keys(raw).filter((k) => !ALLOWED_INSERT_BLOCK_KEYS.has(k));
  if (unknownBlockKeys.length > 0) {
    return {
      block: null,
      error: "invalid_op",
      message: `Unknown block field(s): ${unknownBlockKeys.join(", ")}. Allowed block fields: type, body, title, fields, level, numbered, tone, lineNumbers, headers, rows, colWidths, pageBreakBefore, dependsOn, provenance, slot.`
    };
  }
  const rawTypeStr = String(raw.type ?? "");
  const type = rawTypeStr === "figure" ? "prose" : rawTypeStr;
  const effectiveRawBody = rawTypeStr === "figure" && raw.body === void 0 ? raw.caption ?? "" : raw.body;
  if (!VALID_BLOCK_TYPES.includes(type)) {
    return {
      block: null,
      error: "invalid_block",
      message: `Unknown block.type "${rawTypeStr}". Valid types: ${VALID_BLOCK_TYPES.join(", ")}.`
    };
  }
  if (raw.pageBreakBefore !== void 0 && raw.pageBreakBefore !== null && typeof raw.pageBreakBefore !== "boolean") {
    return {
      block: null,
      error: "invalid_op",
      message: "pageBreakBefore must be boolean or null"
    };
  }
  const slot = normalizeSlotInput(raw.slot);
  const slotErr = validateSlot(slot);
  if (slotErr) return { block: null, error: slotErr };
  if (type === "heading" && slot.mode !== "full") {
    return {
      block: null,
      error: "invalid_block",
      message: 'heading blocks only support slot.mode="full"; attach media slots to header (media-right/media-left), prose, task, callout, source_text, table, or answer.'
    };
  }
  if (type === "header" && slot.mode !== "full" && slot.mode !== "media-right" && slot.mode !== "media-left") {
    return {
      block: null,
      error: "invalid_block",
      message: 'header blocks only support slot.mode="full", "media-right", or "media-left".'
    };
  }
  if (slot.asset) {
    if (!(packet.assets && slot.asset.id in packet.assets)) {
      if (isRawAbsoluteAssetPath(slot.asset.path)) {
        return {
          block: null,
          error: "asset_not_found",
          message: rawAbsoluteAssetPathHint(slot.asset.path)
        };
      }
      return {
        block: null,
        error: "asset_not_found",
        message: opts?.omitPacketIdInAssetError ? `Asset "${slot.asset.id}" is not staged yet. Open packet first via galley_open({ title, locale, targetPages }) without media blocks, stage assets via fundus_stage_media / plates_*, then insert blocks.` : `Asset "${slot.asset.id}" is not staged in packet ${packet.id}; stage media first via fundus_stage_media or plates_render.`
      };
    }
    slot.asset.path = packet.assets[slot.asset.id].path;
  }
  const headingRaw = type === "heading" ? coerceHeadingTitleToBody({ ...raw, body: effectiveRawBody }) : null;
  const bodyInlines = toInline(headingRaw ? headingRaw.body : effectiveRawBody);
  if (bodyInlines.length > 0) {
    const e = validateInline(bodyInlines);
    if (e) return { block: null, error: e };
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const normDeps = normalizeDependsOn(packet, raw.dependsOn, now);
  if (normDeps.error) return { block: null, error: normDeps.error };
  const normProv = validateProvenance(raw.provenance);
  if (normProv.error) return { block: null, error: normProv.error };
  const id = raw.id || allocateBlockId(packet);
  const base = {
    id,
    type,
    hash: "",
    dependsOn: normDeps.deps,
    slot,
    ...raw.pageBreakBefore === true ? { pageBreakBefore: true } : {},
    ...normProv.provenance ? { provenance: normProv.provenance } : {},
    origin,
    updatedAt: now,
    stale: null
  };
  switch (type) {
    case "header": {
      const normFields = normalizeHeaderFields(raw.fields);
      if (!String(normFields.titel ?? "").trim()) {
        const fb = extractHeaderTitleFallback(raw);
        if (fb) normFields.titel = fb;
      }
      base.fields = normFields;
      break;
    }
    case "heading":
      base.level = raw.level ?? 1;
      base.numbered = raw.numbered ?? false;
      base.body = bodyInlines;
      break;
    case "prose":
    case "task":
    case "answer":
      base.body = bodyInlines;
      break;
    case "source_text": {
      const sizeCheck = validateSourceTextSize(bodyInlines);
      if (!sizeCheck.ok) {
        return { block: null, error: Err.INVALID_PARAMS, message: sizeCheck.message };
      }
      if (typeof raw.title === "string" && raw.title.trim()) {
        base.title = raw.title.trim();
      }
      base.body = bodyInlines;
      const lnRes = normalizeSourceLineNumbers(raw.lineNumbers);
      if (lnRes.error) return { block: null, error: lnRes.error };
      if (lnRes.lineNumbers) base.lineNumbers = lnRes.lineNumbers;
      break;
    }
    case "table": {
      const hRes = normalizeTableHeaders(raw.headers);
      if (hRes.error) return { block: null, error: hRes.error };
      const rRes = normalizeTableRows(raw.rows);
      if (rRes.error) return { block: null, error: rRes.error };
      const wRes = normalizeTableColWidths(raw.colWidths);
      if (wRes.error) return { block: null, error: wRes.error };
      base.headers = hRes.headers;
      base.rows = rRes.rows;
      if (wRes.colWidths) base.colWidths = wRes.colWidths;
      break;
    }
    case "callout": {
      const toneRes = normalizeCalloutTone(raw.tone);
      if (toneRes.error) {
        return { block: null, error: toneRes.error, message: toneRes.message };
      }
      base.tone = toneRes.tone;
      if (typeof raw.title === "string" && raw.title.trim()) {
        base.title = raw.title.trim();
      }
      base.body = bodyInlines;
      break;
    }
  }
  const block = base;
  block.hash = hashBlock(block);
  return { block, error: null };
}
function buildSheetsMeta(packet) {
  const out = {};
  for (const sid of packet.sheetOrder) {
    const sh = packet.sheets[sid];
    if (!sh) continue;
    out[sid] = {
      title: sh.title,
      orientation: sh.geometry.orientation ?? "portrait",
      targetPages: sh.geometry.targetPages ?? null
    };
  }
  return out;
}
function toReceipt(sr, packet, sheet) {
  const tp = sheet?.geometry?.targetPages;
  return {
    ...sheet?.id ? { sheetId: sheet.id } : {},
    ...sheet ? { title: sheet.title, orientation: sheet.geometry.orientation ?? "portrait" } : {},
    pages: sr.pages,
    perPage: sr.perPage,
    lastPageLineCount: sr.lastPageLineCount,
    overflowLinesOnLastPage: sr.overflowLinesOnLastPage,
    targetPages: tp ?? null,
    targetPagesMet: tp !== void 0 ? sr.pages <= tp : null,
    compiledAtRev: packet.rev
  };
}
async function computeProofs(deps, packet, sheetId) {
  const { render } = deps;
  const out = {};
  const ids = sheetId ? [sheetId] : packet.sheetOrder;
  const assetBytes = assetBytesForPacket(deps, packet);
  for (const sid of ids) {
    const sheet = packet.sheets[sid];
    if (!sheet) continue;
    if (!render) {
      out[sid] = null;
      continue;
    }
    try {
      const sr = await render(sheet, packet, assetBytes);
      out[sid] = toReceipt(sr, packet, sheet);
    } catch (err) {
      const tp = sheet.geometry.targetPages;
      out[sid] = {
        sheetId: sid,
        title: sheet.title,
        orientation: sheet.geometry.orientation ?? "portrait",
        pages: 0,
        perPage: [],
        lastPageLineCount: 0,
        overflowLinesOnLastPage: 0,
        targetPages: tp ?? null,
        targetPagesMet: tp !== void 0 ? false : null,
        compiledAtRev: packet.rev,
        compileError: summarizeCompileError(err)
      };
    }
  }
  return out;
}
async function maybeResolveSlotAsset(deps, packetId, rawSlot) {
  if (!rawSlot || typeof rawSlot !== "object" || Array.isArray(rawSlot)) return false;
  const assetObj = rawSlot.asset;
  if (!assetObj || typeof assetObj !== "object" || typeof assetObj.id !== "string") return false;
  const assetId = assetObj.id.trim();
  if (!assetId) return false;
  const current = deps.store.load(packetId);
  if (current?.assets && assetId in current.assets) {
    assetObj.path = current.assets[assetId].path;
    return false;
  }
  const registry = deps.registry ?? defaultGalleyRegistry;
  const staged = await registry.tryResolveAsset(assetId, {
    cwd: deps.cwd ?? process.cwd(),
    packetId,
    ...deps.sessionId ? { sessionId: deps.sessionId } : {}
  });
  if (staged && staged.ok) {
    assetObj.id = staged.assetId;
    assetObj.path = staged.path;
    if (typeof assetObj.alt !== "string" || !assetObj.alt.trim()) {
      assetObj.alt = staged.assetId;
    }
    return true;
  }
  return false;
}
async function maybeHydratePassageSource(deps, packetId, rawObj, isSourceTextContext = false) {
  if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) return { ok: true };
  const prov = rawObj.provenance;
  if (!prov || typeof prov !== "object" || Array.isArray(prov)) return { ok: true };
  const provRec = prov;
  if (provRec.mode === "adapted") return { ok: true };
  const explicitPassageId = typeof provRec.passageId === "string" && provRec.passageId.trim().length > 0 ? provRec.passageId.trim() : null;
  const isSourceText = rawObj.type === "source_text" || isSourceTextContext;
  const rawBodyEmpty = rawObj.body === void 0 || rawObj.body === null || typeof rawObj.body === "string" && rawObj.body.trim().length === 0 || Array.isArray(rawObj.body) && rawObj.body.length === 0;
  const fallbackPassageId = !explicitPassageId && isSourceText && rawBodyEmpty && typeof provRec.sourceId === "string" && provRec.sourceId.trim().startsWith("pas-") ? provRec.sourceId.trim() : null;
  const targetPassageId = explicitPassageId ?? fallbackPassageId;
  if (!targetPassageId) return { ok: true };
  const registry = deps.registry ?? defaultGalleyRegistry;
  const resolved = await registry.tryResolvePassage(targetPassageId, {
    cwd: deps.cwd ?? process.cwd(),
    packetId,
    ...deps.sessionId ? { sessionId: deps.sessionId } : {}
  });
  if (!resolved) {
    if (explicitPassageId) {
      return {
        ok: false,
        message: `Passage "${targetPassageId}" could not be resolved from archive (ensure Fundus is mounted and the passage ID exists).`
      };
    }
    return { ok: true };
  }
  rawObj.body = resolved.body;
  provRec.sourceId = resolved.passageId;
  provRec.quoteSha256 = resolved.quoteSha256;
  if ((typeof provRec.citation !== "string" || !provRec.citation.trim()) && resolved.citation) {
    provRec.citation = resolved.citation;
  }
  if ((typeof provRec.locator !== "string" || !provRec.locator.trim()) && resolved.locator) {
    provRec.locator = resolved.locator;
  }
  delete provRec.passageId;
  return { ok: true };
}
function isPathInsideRoot(candidatePath, allowedRoot) {
  const rel = resolve4(candidatePath);
  const root = resolve4(allowedRoot);
  return rel === root || rel.startsWith(root.endsWith(sep2) ? root : root + sep2);
}
function extFromOpenMime(mimeType) {
  switch (mimeType.toLowerCase()) {
    case "image/png":
      return "png";
    case "image/jpeg":
    case "image/jpg":
      return "jpg";
    case "image/gif":
      return "gif";
    case "image/svg+xml":
      return "svg";
    case "image/webp":
      return "webp";
    default:
      return "png";
  }
}
function resolveOpenAssetPayload(deps, a) {
  const wsRoot = resolve4(deps.cwd ?? process.cwd());
  const fundusBlobsRoot = resolve4(
    process.env.IVORY_FUNDUS_DIR ? join7(process.env.IVORY_FUNDUS_DIR, "blobs") : join7(homedir(), ".ivory-tower", "fundus", "blobs")
  );
  const rawInputPath = String(a.path ?? "").trim();
  let diskBytes = null;
  if (rawInputPath) {
    const candidate = resolve4(wsRoot, rawInputPath);
    if ((isPathInsideRoot(candidate, wsRoot) || isPathInsideRoot(candidate, fundusBlobsRoot)) && existsSync6(candidate)) {
      try {
        const st = statSync3(candidate);
        if (st.isFile() && st.size <= 12 * 1024 * 1024) {
          diskBytes = readFileSync6(candidate);
        }
      } catch {
        diskBytes = null;
      }
    }
  }
  if (diskBytes !== null && diskBytes.length > 0) {
    const normalized = normalizeWebpAsset(diskBytes, a.mimeType);
    const dims = normalized.widthPx && normalized.heightPx ? { widthPx: normalized.widthPx, heightPx: normalized.heightPx } : probeImageDimensionsOrNull(normalized.bytes);
    const ext = extFromOpenMime(normalized.mimeType);
    const storedPath = rawInputPath.startsWith("assets/") && !normalized.converted ? `assets/${basename3(rawInputPath)}` : `assets/${a.id}.${ext}`;
    return {
      bytes: normalized.bytes,
      meta: {
        id: a.id,
        path: storedPath,
        bytesSha256: createHash4("sha256").update(normalized.bytes).digest("hex"),
        mimeType: normalized.mimeType,
        ...dims ? { widthPx: dims.widthPx, heightPx: dims.heightPx } : {}
      }
    };
  }
  if (isRawAbsoluteAssetPath(rawInputPath)) {
    return {
      error: rawAbsoluteAssetPathHint(rawInputPath)
    };
  }
  const fallbackBytes = Buffer.alloc(Math.max(0, a.size ?? 0));
  return {
    bytes: fallbackBytes,
    meta: {
      id: a.id,
      path: rawInputPath,
      bytesSha256: createHash4("sha256").update(fallbackBytes).digest("hex"),
      mimeType: a.mimeType
    }
  };
}
async function galleyOpen(deps, args) {
  const { store } = deps;
  if (args.id !== void 0) {
    if (args.template || args.title || args.orientation || args.blocks || args.targetPages !== void 0 || args.assets) {
      return fail(Err.INVALID_PARAMS, "id is exclusive with packet creation fields");
    }
    let existing = store.load(args.id);
    if (!existing) return fail(Err.PACKET_NOT_FOUND, `packet ${args.id} not found`);
    if (args.colophon !== void 0) {
      const colNorm = normalizeColophonInput(args.colophon);
      if (!colNorm.ok) {
        return fail(Err.INVALID_PARAMS, "colophon must be a boolean, string, or null");
      }
      const switchOrigin = args.origin ?? "agent";
      const coerced = coerceAgentColophonValue(
        colNorm.value === void 0 ? false : colNorm.value,
        switchOrigin
      );
      existing = store.updatePacket(
        existing.id,
        { colophon: coerced === void 0 ? false : coerced },
        switchOrigin
      );
    }
    store.setActivePacket(existing.id);
    const blocks = {};
    for (const sid of existing.sheetOrder) blocks[sid] = existing.sheets[sid].blocks.map(blockOutline);
    return {
      ok: true,
      packetId: existing.id,
      rev: existing.rev,
      title: existing.title,
      template: existing.template,
      ...existing.locale ? { locale: existing.locale } : {},
      ...existing.colophon !== void 0 ? { colophon: existing.colophon } : {},
      reviewMode: existing.reviewMode ?? "auto",
      sheetOrder: existing.sheetOrder,
      sheets: buildSheetsMeta(existing),
      blocks,
      active: true,
      proofs: await computeProofs(deps, existing)
    };
  }
  const template = args.template ?? "generic";
  const seedOrigin = args.origin ?? "human";
  const registry = deps.registry ?? defaultGalleyRegistry;
  const isLegacyFastPath = template === "rfc" || template === "generic";
  const customBlueprint = !isLegacyFastPath ? registry.getTemplate(template, store) : null;
  if (!isLegacyFastPath && !customBlueprint) {
    return fail(Err.INVALID_PARAMS, `unknown template '${template}'`);
  }
  const colophonCheck = normalizeColophonInput(args.colophon);
  if (!colophonCheck.ok) {
    return fail(Err.INVALID_PARAMS, "colophon must be a boolean, string, or null");
  }
  let createdOnDisk = false;
  let createdId = "";
  try {
    const id = "p-" + base32(randomBytes2(8), 8);
    createdId = id;
    const packetLocale = args.locale ?? customBlueprint?.locale;
    const isDeWorksheet = customBlueprint?.id === "worksheet" && customBlueprint?.source === "builtin" && packetLocale === "de";
    const packetTitle = args.title ?? (isDeWorksheet ? "Arbeitsblatt" : customBlueprint ? customBlueprint.title : "Document");
    let normalizedColophon;
    if (args.colophon !== void 0) {
      const rawCol = colophonCheck.value === false || colophonCheck.value === void 0 ? void 0 : colophonCheck.value;
      const coerced = coerceAgentColophonValue(rawCol, args.origin);
      normalizedColophon = coerced === false || coerced === void 0 || coerced === null ? void 0 : coerced;
    } else if (customBlueprint?.colophon !== void 0) {
      const bpNorm = normalizeColophonInput(customBlueprint.colophon);
      const bpVal = bpNorm.ok && bpNorm.value !== false ? bpNorm.value : void 0;
      const coerced = coerceAgentColophonValue(bpVal, args.origin);
      normalizedColophon = coerced === false || coerced === void 0 || coerced === null ? void 0 : coerced;
    } else if (args.origin === "agent") {
      normalizedColophon = "eu-ai-draft";
    }
    const packet = {
      id,
      template,
      title: packetTitle,
      ...packetLocale ? { locale: packetLocale } : {},
      ...normalizedColophon !== void 0 ? { colophon: normalizedColophon } : {},
      reviewMode: "auto",
      rev: 0,
      createdAt: "",
      updatedAt: "",
      sheetOrder: [],
      sheets: {},
      nextBlockSeq: 1,
      nextProposalSeq: 1,
      nextAnnotationSeq: 1,
      nextAssetSeq: 1,
      assets: {}
    };
    const preparedAssets = [];
    for (const a of args.assets ?? []) {
      const prepared = resolveOpenAssetPayload(deps, a);
      if (prepared.error) {
        return fail(Err.INVALID_PARAMS, prepared.error);
      }
      preparedAssets.push(prepared);
      if (Object.keys(packet.assets).length < 20 || a.id in packet.assets) {
        packet.assets[a.id] = prepared.meta;
      }
    }
    if (customBlueprint) {
      const bpSheets = customBlueprint.sheets.length > 0 ? customBlueprint.sheets : [{ id: "s1", title: packetTitle, geometry: { paper: "a4", margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 } }, starterBlocks: [] }];
      for (let idx = 0; idx < bpSheets.length; idx++) {
        const bs = bpSheets[idx];
        const sid = bs.id || `s${idx + 1}`;
        const localizedSheetTitle = isDeWorksheet && idx === 0 ? "Arbeitsblatt" : isDeWorksheet && idx === 1 ? "Musterl\xF6sung" : bs.title || `Sheet ${idx + 1}`;
        packet.sheetOrder.push(sid);
        packet.sheets[sid] = {
          id: sid,
          title: idx === 0 && args.title ? args.title : localizedSheetTitle,
          geometry: {
            ...JSON.parse(JSON.stringify(bs.geometry)),
            ...idx === 0 && args.orientation ? { orientation: args.orientation } : {},
            ...idx === 0 && args.targetPages !== void 0 ? { targetPages: args.targetPages } : {}
          },
          blocks: []
        };
        for (const raw of bs.starterBlocks ?? []) {
          const clonedRaw = JSON.parse(JSON.stringify(raw));
          if (clonedRaw.type === "header" && clonedRaw.fields && typeof clonedRaw.fields === "object") {
            if (args.title) {
              ;
              clonedRaw.fields.titel = args.title;
            } else if (isDeWorksheet) {
              ;
              clonedRaw.fields.titel = "Arbeitsblatt";
            }
          } else if (isDeWorksheet && clonedRaw.type === "task" && clonedRaw.body === "First task") {
            clonedRaw.body = "Erste Aufgabe";
          } else if (isDeWorksheet && clonedRaw.type === "heading" && clonedRaw.body === "Answer Key") {
            clonedRaw.body = "Musterl\xF6sung";
          } else if (isDeWorksheet && clonedRaw.type === "answer" && clonedRaw.body === "Expected answer") {
            clonedRaw.body = "Erwartete L\xF6sung";
          }
          const blockOrigin = seedOrigin === "human" && (customBlueprint.source === "builtin" || customBlueprint.source === "plugin") ? "agent" : seedOrigin;
          const { block, error, message } = buildBlock(packet, clonedRaw, blockOrigin);
          if (error) return fail(toStoreCode(error), message ?? `template starter block: ${error}`);
          packet.sheets[sid].blocks.push(block);
          packet.nextBlockSeq += 1;
        }
      }
    } else {
      const sheetId = "s1";
      const sheet = {
        id: sheetId,
        title: packetTitle,
        geometry: {
          paper: "a4",
          ...args.orientation ? { orientation: args.orientation } : {},
          margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
          ...args.targetPages !== void 0 ? { targetPages: args.targetPages } : {}
        },
        blocks: []
      };
      packet.sheetOrder = [sheetId];
      packet.sheets[sheetId] = sheet;
    }
    const hasResolvableExternalAsset = (args.blocks ?? []).some((raw) => {
      const slot = raw?.slot;
      const aid = slot?.asset?.id;
      return typeof aid === "string" && !(aid in packet.assets) && registry.hasAssetResolverFor(aid);
    });
    if (hasResolvableExternalAsset) {
      packet.assets = {};
      store.create(packet);
      createdOnDisk = true;
      for (const item of preparedAssets) {
        store.addAsset(id, item.meta, item.bytes, { bumpRev: false });
      }
      const normalizedBlocks = [];
      for (const raw of args.blocks ?? []) {
        const cloned = JSON.parse(JSON.stringify(raw));
        const hydrated = await maybeHydratePassageSource(deps, id, cloned);
        if (!hydrated.ok) {
          store.delete(id);
          createdOnDisk = false;
          return fail(Err.INVALID_PARAMS, hydrated.message);
        }
        await maybeResolveSlotAsset(deps, id, cloned.slot);
        normalizedBlocks.push(cloned);
      }
      const withAssets = store.load(id);
      const targetSheet = withAssets.sheets[withAssets.sheetOrder[0]];
      for (const normalizedRaw of normalizedBlocks) {
        const rawSlot = normalizedRaw.slot;
        if (rawSlot?.asset?.id && withAssets.assets[rawSlot.asset.id]) {
          rawSlot.asset.path = withAssets.assets[rawSlot.asset.id].path;
        }
        const { block, error, message } = buildBlock(withAssets, normalizedRaw, seedOrigin, {
          omitPacketIdInAssetError: true
        });
        if (error) {
          store.delete(id);
          createdOnDisk = false;
          return fail(toStoreCode(error), message ?? `block ${normalizedRaw.id ?? "?"}: ${error}`);
        }
        targetSheet.blocks.push(block);
        withAssets.nextBlockSeq += 1;
      }
      withAssets.rev = 1;
      const now = (/* @__PURE__ */ new Date()).toISOString();
      withAssets.updatedAt = now;
      store.atomicWrite(join7(store.root, id, "packet.json"), JSON.stringify(withAssets, null, 2));
      store.atomicWrite(join7(store.root, id, "undo.json"), JSON.stringify([JSON.parse(JSON.stringify(withAssets))]));
    } else {
      const firstSheet = packet.sheets[packet.sheetOrder[0]];
      for (const raw of args.blocks ?? []) {
        const normalizedRaw = JSON.parse(JSON.stringify(raw));
        const hydrated = await maybeHydratePassageSource(deps, id, normalizedRaw);
        if (!hydrated.ok) return fail(Err.INVALID_PARAMS, hydrated.message);
        const rawSlot = normalizedRaw.slot;
        if (rawSlot?.asset?.id && packet.assets[rawSlot.asset.id]) {
          rawSlot.asset.path = packet.assets[rawSlot.asset.id].path;
        }
        const { block, error, message } = buildBlock(packet, normalizedRaw, seedOrigin, {
          omitPacketIdInAssetError: true
        });
        if (error) return fail(toStoreCode(error), message ?? `block ${raw.id ?? "?"}: ${error}`);
        firstSheet.blocks.push(block);
        packet.nextBlockSeq += 1;
      }
      packet.assets = {};
      store.create(packet);
      createdOnDisk = true;
      for (const item of preparedAssets) {
        store.addAsset(id, item.meta, item.bytes, { bumpRev: false });
      }
    }
    const loaded = store.load(id);
    store.setActivePacket(id);
    const blocks = {};
    for (const sid of loaded.sheetOrder) blocks[sid] = loaded.sheets[sid].blocks.map(blockOutline);
    return {
      ok: true,
      packetId: id,
      rev: loaded.rev,
      title: loaded.title,
      template: loaded.template,
      ...loaded.locale ? { locale: loaded.locale } : {},
      ...loaded.colophon !== void 0 ? { colophon: loaded.colophon } : {},
      reviewMode: loaded.reviewMode ?? "auto",
      sheetOrder: loaded.sheetOrder,
      sheets: buildSheetsMeta(loaded),
      blocks,
      active: true,
      proofs: await computeProofs(deps, loaded)
    };
  } catch (e) {
    if (createdOnDisk && createdId) {
      try {
        store.delete(createdId);
      } catch {
      }
    }
    return mapError(e);
  }
}
async function galleyStatus(deps, args) {
  const pid = resolvePacketId(deps, args.packetId);
  if (typeof pid !== "string") return pid;
  const packet = deps.store.load(pid);
  if (args.sheetId && !packet.sheets[args.sheetId]) return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`);
  const blocks = {};
  for (const sid of packet.sheetOrder) blocks[sid] = packet.sheets[sid].blocks.map(blockOutline);
  const proofs = await computeProofs(deps, packet, args.sheetId);
  const preflight = (deps.registry ?? defaultGalleyRegistry).runPreflight(
    packet,
    proofs,
    deps.cwd ?? process.cwd()
  );
  return {
    ok: true,
    packetId: pid,
    rev: packet.rev,
    title: packet.title,
    template: packet.template,
    ...packet.locale ? { locale: packet.locale } : {},
    ...packet.colophon !== void 0 ? { colophon: packet.colophon } : {},
    reviewMode: packet.reviewMode ?? "auto",
    sheetOrder: packet.sheetOrder,
    sheets: buildSheetsMeta(packet),
    blocks,
    proposals: deps.store.listProposals(pid).filter((p) => p.status === "pending"),
    annotations: deps.store.listAnnotations(pid).filter((a) => !a.resolved),
    recentChanges: deps.store.listJournal(pid),
    preflight,
    proofs
  };
}
async function galleyReadBlock(deps, args) {
  const pid = resolvePacketId(deps, args.packetId);
  if (typeof pid !== "string") return pid;
  const packet = deps.store.load(pid);
  const ids = args.blockIds ?? (args.blockId ? [args.blockId] : []);
  if (ids.length === 0) return fail(Err.INVALID_PARAMS, "blockId or blockIds required");
  const blocks = [];
  for (const id of ids) {
    const found = findBlock(packet, id);
    if (!found) return fail(Err.BLOCK_NOT_FOUND, `block ${id} not found`);
    const { sheet, index, block } = found;
    const dependencies = block.dependsOn.map((d) => d.id);
    const dependents = [];
    for (const sid of packet.sheetOrder) {
      for (const b of packet.sheets[sid].blocks) {
        if (b.dependsOn.some((d) => d.id === block.id)) dependents.push(b.id);
      }
    }
    const annotations = deps.store.listAnnotations(pid, block.id);
    const context = sheet.blocks.slice(Math.max(0, index - 2), index + 3).map((b) => (b.id === block.id ? `[${b.id}] ` : "") + summary(b)).join("\n");
    const rawBody = block.body;
    const bodyText = Array.isArray(rawBody) ? serializeInlines(rawBody) : blockText(block);
    blocks.push({ block, bodyText, context, dependencies, dependents, annotations });
  }
  return { ok: true, packetId: pid, blocks };
}
function summary(b) {
  if (b.type === "header") return `header: ${b.fields.titel ?? ""}`;
  const body = b.body;
  const text = body ? body.map((i) => i.t === "text" ? i.v : "").join("") : "";
  return `${b.type}: ${text.slice(0, 60)}`;
}
var MAX_BATCH_OPS = 25;
function extractAndValidatePatchInput(sub, targetType) {
  let rawObj = null;
  if (sub.patch !== void 0) {
    if (!sub.patch || typeof sub.patch !== "object" || Array.isArray(sub.patch)) {
      return {
        patchInput: {},
        failure: fail(Err.INVALID_PARAMS, `patch requires a non-empty patch object (allowed keys: ${ALLOWED_PATCH_KEYS_LIST})`)
      };
    }
    rawObj = { ...sub.patch };
  } else if (sub.block && typeof sub.block === "object" && !Array.isArray(sub.block)) {
    const { type: rawType, id: _dropId, caption, ...rest } = sub.block;
    if (rawType !== void 0) {
      const normType = rawType === "figure" ? "prose" : String(rawType);
      if (normType !== targetType) {
        return {
          patchInput: {},
          failure: fail(
            Err.BLOCK_TYPE_MISMATCH,
            `patch cannot change block.type from "${targetType}" to "${String(rawType)}" (remove + insert instead)`
          )
        };
      }
    }
    if (caption !== void 0 && rest.body === void 0) {
      rest.body = caption;
    }
    rawObj = rest;
  }
  if (!rawObj) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `patch requires a patch object with at least one allowed field (${ALLOWED_PATCH_KEYS_LIST})`
      )
    };
  }
  if (targetType === "heading") {
    rawObj = coerceHeadingTitleToBody(rawObj);
  }
  const keys = Object.keys(rawObj);
  if (keys.length === 0) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `patch object is empty; supply at least one allowed field (${ALLOWED_PATCH_KEYS_LIST})`
      )
    };
  }
  if (targetType === "source_text" && rawObj.body !== void 0) {
    const sizeCheck = validateSourceTextSize(toInline(rawObj.body));
    if (!sizeCheck.ok) {
      return {
        patchInput: {},
        failure: fail(Err.INVALID_PARAMS, sizeCheck.message)
      };
    }
  }
  const isHeader = targetType === "header";
  const unknownKeys = keys.filter(
    (k) => !ALLOWED_BASE_PATCH_KEYS.has(k) && !(isHeader && HEADER_SHORTHAND_PATCH_KEYS.has(k))
  );
  if (unknownKeys.length > 0) {
    return {
      patchInput: {},
      failure: fail(
        Err.INVALID_PARAMS,
        `Unknown patch field(s): ${unknownKeys.join(", ")}. Allowed patch fields: ${ALLOWED_PATCH_KEYS_LIST}.`
      )
    };
  }
  return { patchInput: rawObj, failure: null };
}
function planAndSimulateBlockOp(working, sub, ctx) {
  if (!["insert", "patch", "move", "remove"].includes(String(sub.op))) {
    return { kind: "fail", failure: fail(Err.INVALID_PARAMS, `unsupported block op '${String(sub.op)}'`) };
  }
  if (sub.sheetId !== void 0 && !working.sheets[sub.sheetId]) {
    return { kind: "fail", failure: fail(Err.SHEET_NOT_FOUND, `sheet ${sub.sheetId} not found`) };
  }
  const insertAfterId = sub.op === "insert" ? sub.afterId ?? sub.afterBlockId : void 0;
  const insertAnchorId = sub.op === "insert" ? sub.beforeId ?? insertAfterId : void 0;
  const locatedAnchor = insertAnchorId ? findBlock(working, insertAnchorId) : null;
  if (insertAnchorId && !locatedAnchor) {
    return { kind: "fail", failure: fail(Err.BLOCK_NOT_FOUND, `anchor block ${insertAnchorId} not found`) };
  }
  if (locatedAnchor && sub.sheetId !== void 0 && sub.sheetId !== locatedAnchor.sheet.id) {
    return {
      kind: "fail",
      failure: fail(
        Err.INVALID_PARAMS,
        `anchor block ${insertAnchorId} belongs to sheet ${locatedAnchor.sheet.id}, not ${sub.sheetId}`
      )
    };
  }
  let resolvedSheetId;
  if (sub.op === "insert") {
    if (sub.sheetId !== void 0) {
      resolvedSheetId = sub.sheetId;
    } else if (locatedAnchor) {
      resolvedSheetId = locatedAnchor.sheet.id;
    } else if (working.sheetOrder.length === 1) {
      resolvedSheetId = working.sheetOrder[0];
    } else {
      return {
        kind: "fail",
        failure: fail(
          Err.INVALID_PARAMS,
          `multi-sheet packet (${working.sheetOrder.join(", ")}): pass sheetId (or beforeId/afterId) on insert`
        )
      };
    }
  } else {
    const locatedPre2 = sub.blockId ? findBlock(working, sub.blockId) : null;
    resolvedSheetId = sub.sheetId ?? (locatedPre2 ? locatedPre2.sheet.id : working.sheetOrder[0]);
  }
  const locatedPre = sub.blockId ? findBlock(working, sub.blockId) : null;
  const sheet = working.sheets[resolvedSheetId];
  if (!sheet) {
    return { kind: "fail", failure: fail(Err.SHEET_NOT_FOUND, `sheet ${resolvedSheetId} not found`) };
  }
  let effectiveBeforeId = sub.beforeId;
  if (!effectiveBeforeId && insertAfterId) {
    const idx = sheet.blocks.findIndex((b) => b.id === insertAfterId);
    if (idx >= 0 && idx + 1 < sheet.blocks.length) {
      effectiveBeforeId = sheet.blocks[idx + 1].id;
    }
  }
  const targetOrigin = sub.op === "patch" || sub.op === "remove" || sub.op === "move" ? locatedPre?.block?.origin : void 0;
  const shouldPropose = ctx.origin === "agent" && (ctx.inReviewMode || targetOrigin === "human");
  if (shouldPropose) {
    if (sub.op === "insert") {
      if (!sub.block) return { kind: "fail", failure: fail(Err.INVALID_PARAMS, "insert requires a block") };
      const { block: built, error, message } = buildBlock(working, sub.block, "human");
      if (error) return { kind: "fail", failure: fail(toStoreCode(error), message ?? `invalid block: ${error}`) };
      if (built.type === "header" && !(built.fields?.titel ?? "").trim()) {
        return {
          kind: "fail",
          failure: fail(Err.INVALID_PARAMS, "header block requires fields.title (or title)")
        };
      }
      working.nextBlockSeq += 1;
      return {
        kind: "propose",
        sheetId: resolvedSheetId,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: "insert",
          sheetId: resolvedSheetId,
          targetBlockId: built.id,
          baseHash: "",
          proposedPatch: { block: built, beforeId: effectiveBeforeId },
          status: "pending",
          createdAtRev: ctx.createdAtRev
        }
      };
    }
    if (!sub.blockId) {
      return { kind: "fail", failure: fail(Err.INVALID_PARAMS, `${sub.op} requires blockId`) };
    }
    const target2 = locatedPre ?? findBlock(working, sub.blockId);
    if (!target2) {
      return { kind: "fail", failure: fail(Err.BLOCK_NOT_FOUND, `block ${sub.blockId} not found`) };
    }
    if (sub.baseHash && sub.baseHash !== target2.block.hash) {
      const t = fail(Err.PROPOSAL_CONFLICT, `block ${sub.blockId} changed (base hash mismatch)`);
      t.baseHash = sub.baseHash;
      t.currentHash = target2.block.hash;
      return { kind: "fail", failure: t };
    }
    if (sub.op === "patch") {
      const validated = extractAndValidatePatchInput(sub, target2.block.type);
      if (validated.failure) return { kind: "fail", failure: validated.failure };
      const rawPatch = validated.patchInput;
      const proposedPatch = {};
      if (target2.block.type === "header") {
        const hdrFields = resolveHeaderPatchFields(
          target2.block.fields,
          rawPatch
        );
        if (hdrFields) proposedPatch.fields = hdrFields;
        for (const [k, v] of Object.entries(rawPatch)) {
          if (k !== "fields" && !HEADER_SHORTHAND_PATCH_KEYS.has(k)) {
            proposedPatch[k] = v;
          }
        }
      } else {
        Object.assign(proposedPatch, rawPatch);
      }
      if ("tone" in proposedPatch) {
        const toneRes = normalizeCalloutTone(proposedPatch.tone);
        if (toneRes.error) {
          return { kind: "fail", failure: fail(toStoreCode(toneRes.error), toneRes.message ?? "invalid tone") };
        }
        proposedPatch.tone = toneRes.tone;
      }
      if ("lineNumbers" in proposedPatch) {
        const lnRes = normalizeSourceLineNumbers(proposedPatch.lineNumbers);
        if (lnRes.error) {
          return { kind: "fail", failure: fail(toStoreCode(lnRes.error), "invalid lineNumbers") };
        }
        proposedPatch.lineNumbers = lnRes.lineNumbers;
      }
      if ("provenance" in proposedPatch) {
        const pRes = validateProvenance(proposedPatch.provenance);
        if (pRes.error) return { kind: "fail", failure: fail(toStoreCode(pRes.error), "invalid provenance") };
        proposedPatch.provenance = pRes.provenance;
      }
      if ("slot" in proposedPatch) {
        if (proposedPatch.slot === null) {
          proposedPatch.slot = { mode: "full" };
        } else {
          const sErr = validateSlot(proposedPatch.slot);
          if (sErr) return { kind: "fail", failure: fail(toStoreCode(sErr), "invalid slot") };
          const pSlot = proposedPatch.slot;
          if (pSlot.asset && !(working.assets && pSlot.asset.id in working.assets)) {
            if (isRawAbsoluteAssetPath(pSlot.asset.path)) {
              return {
                kind: "fail",
                failure: fail(Err.ASSET_NOT_FOUND, rawAbsoluteAssetPathHint(pSlot.asset.path))
              };
            }
          }
        }
      }
      if ("pageBreakBefore" in proposedPatch) {
        const pbb = proposedPatch.pageBreakBefore;
        if (pbb !== null && pbb !== void 0 && typeof pbb !== "boolean") {
          return { kind: "fail", failure: fail(Err.INVALID_PARAMS, "pageBreakBefore must be boolean or null") };
        }
        proposedPatch.pageBreakBefore = pbb === true ? true : null;
      }
      const beforePatch = {};
      const rawBlock = target2.block;
      for (const k of Object.keys(proposedPatch)) {
        if (k in rawBlock) beforePatch[k] = JSON.parse(JSON.stringify(rawBlock[k]));
      }
      return {
        kind: "propose",
        sheetId: target2.sheet.id,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: "patch",
          sheetId: target2.sheet.id,
          targetBlockId: target2.block.id,
          baseHash: target2.block.hash,
          beforePatch,
          proposedPatch,
          status: "pending",
          createdAtRev: ctx.createdAtRev
        }
      };
    }
    if (sub.op === "move") {
      const targetSheetId = sub.toSheetId ?? resolvedSheetId;
      if (!working.sheets[targetSheetId]) {
        return { kind: "fail", failure: fail(Err.INVALID_PARAMS, "target sheet not found") };
      }
      return {
        kind: "propose",
        sheetId: target2.sheet.id,
        proposal: {
          id: `prop-${ctx.propSeq}`,
          op: "move",
          sheetId: target2.sheet.id,
          targetBlockId: target2.block.id,
          baseHash: target2.block.hash,
          beforePatch: { sheetId: target2.sheet.id },
          proposedPatch: {
            toSheetId: targetSheetId,
            toBeforeId: sub.toBeforeId,
            toAfterId: sub.toAfterId
          },
          status: "pending",
          createdAtRev: ctx.createdAtRev
        }
      };
    }
    return {
      kind: "propose",
      sheetId: target2.sheet.id,
      proposal: {
        id: `prop-${ctx.propSeq}`,
        op: "remove",
        sheetId: target2.sheet.id,
        targetBlockId: target2.block.id,
        baseHash: target2.block.hash,
        beforePatch: { type: target2.block.type, preview: blockText(target2.block).slice(0, 80) },
        proposedPatch: { remove: true },
        status: "pending",
        createdAtRev: ctx.createdAtRev
      }
    };
  }
  if (sub.op === "insert") {
    if (!sub.block) return { kind: "fail", failure: fail(Err.INVALID_PARAMS, "insert requires a block") };
    const { block, error, message } = buildBlock(working, sub.block, ctx.origin);
    if (error) return { kind: "fail", failure: fail(toStoreCode(error), message ?? `invalid block: ${error}`) };
    if (block.type === "header" && !(block.fields?.titel ?? "").trim()) {
      return {
        kind: "fail",
        failure: fail(Err.INVALID_PARAMS, "header block requires fields.title (or title)")
      };
    }
    const simIdx = effectiveBeforeId ? sheet.blocks.findIndex((b) => b.id === effectiveBeforeId) : sheet.blocks.length;
    sheet.blocks.splice(simIdx < 0 ? sheet.blocks.length : simIdx, 0, JSON.parse(JSON.stringify(block)));
    working.nextBlockSeq += 1;
    const seqAfterInsert = working.nextBlockSeq;
    const beforeAnchor = effectiveBeforeId;
    const targetSid = resolvedSheetId;
    const note = `insert ${block.id} (${block.type}) on ${targetSid} (${ctx.origin})`;
    return {
      kind: "direct",
      sheetId: targetSid,
      changedId: block.id,
      note,
      applyTo: (p) => {
        const sh = p.sheets[targetSid];
        const copy = JSON.parse(JSON.stringify(block));
        if (Array.isArray(copy.dependsOn) && copy.dependsOn.length > 0) {
          copy.dependsOn = copy.dependsOn.map((d) => {
            const orig = findBlock(p, d.id);
            return orig ? { ...d, sinceHash: orig.block.hash } : d;
          });
        }
        copy.hash = hashBlock(copy);
        const idx = beforeAnchor ? sh.blocks.findIndex((b) => b.id === beforeAnchor) : sh.blocks.length;
        sh.blocks.splice(idx < 0 ? sh.blocks.length : idx, 0, copy);
        p.nextBlockSeq = Math.max(p.nextBlockSeq + 1, seqAfterInsert);
        return copy.id;
      }
    };
  }
  if (!sub.blockId) {
    return { kind: "fail", failure: fail(Err.INVALID_PARAMS, `${sub.op} requires blockId`) };
  }
  const target = findBlock(working, sub.blockId);
  if (!target) {
    return { kind: "fail", failure: fail(Err.BLOCK_NOT_FOUND, `block ${sub.blockId} not found`) };
  }
  if (sub.baseHash !== void 0 && sub.baseHash !== target.block.hash) {
    const t = fail(Err.PROPOSAL_CONFLICT, `block ${sub.blockId} changed (base hash mismatch)`);
    t.baseHash = sub.baseHash;
    t.currentHash = target.block.hash;
    return { kind: "fail", failure: t };
  }
  if (sub.op === "patch") {
    const validated = extractAndValidatePatchInput(sub, target.block.type);
    if (validated.failure) return { kind: "fail", failure: validated.failure };
    const patchInput = validated.patchInput;
    const applyPatchOnPacket = (p) => {
      const found = findBlock(p, sub.blockId);
      if (!found) throw new StoreError("not_found", `block ${sub.blockId} not found`);
      const b = found.block;
      let contentTouched = false;
      const isHeader = found.block.type === "header";
      if (found.block.type === "header") {
        const hdrFields = resolveHeaderPatchFields(
          found.block.fields,
          patchInput
        );
        if (hdrFields) {
          b.fields = hdrFields;
          contentTouched = true;
        }
      }
      for (const [k, v] of Object.entries(patchInput)) {
        if (isHeader && (k === "fields" || HEADER_SHORTHAND_PATCH_KEYS.has(k))) {
          continue;
        }
        if (k === "body") {
          const inlines = toInline(v);
          if (inlines.length > 0) {
            const e = validateInline(inlines);
            if (e) throw new StoreError(e, "inline limit");
          }
          b.body = inlines;
          contentTouched = true;
        } else if (k === "slot") {
          if (v === null) {
            b.slot = { mode: "full" };
            contentTouched = true;
          } else {
            const slotVal = normalizeSlotInput(v);
            const e = validateSlot(slotVal);
            if (e) throw new StoreError(e, "slot");
            if (found.block.type === "heading" && slotVal.mode !== "full") {
              throw new StoreError(
                "invalid_block",
                'heading blocks only support slot.mode="full"; attach media slots to header (media-right/media-left), prose, task, callout, source_text, table, or answer.'
              );
            }
            if (found.block.type === "header" && slotVal.mode !== "full" && slotVal.mode !== "media-right" && slotVal.mode !== "media-left") {
              throw new StoreError(
                "invalid_block",
                'header blocks only support slot.mode="full", "media-right", or "media-left".'
              );
            }
            if (slotVal.asset) {
              if (!(p.assets && slotVal.asset.id in p.assets)) {
                if (isRawAbsoluteAssetPath(slotVal.asset.path)) {
                  throw new StoreError("asset_not_found", rawAbsoluteAssetPathHint(slotVal.asset.path));
                }
                throw new StoreError(
                  "asset_not_found",
                  `Asset "${slotVal.asset.id}" is not staged in packet ${p.id}; stage media first via fundus_stage_media or plates_render.`
                );
              }
              slotVal.asset.path = p.assets[slotVal.asset.id].path;
            }
            b.slot = slotVal;
            contentTouched = true;
          }
        } else if (k === "pageBreakBefore") {
          if (v !== null && v !== void 0 && typeof v !== "boolean") {
            throw new StoreError("invalid_op", "pageBreakBefore must be boolean or null");
          }
          if (v === true) b.pageBreakBefore = true;
          else delete b.pageBreakBefore;
          contentTouched = true;
        } else if (k === "dependsOn") {
          const norm = normalizeDependsOn(p, v, ctx.now);
          if (norm.error) throw new StoreError(norm.error, "dependsOn must be a valid array");
          b.dependsOn = norm.deps;
        } else if (k === "headers") {
          const hRes = normalizeTableHeaders(v);
          if (hRes.error) throw new StoreError(hRes.error, "invalid table headers");
          b.headers = hRes.headers;
          contentTouched = true;
        } else if (k === "rows") {
          const rRes = normalizeTableRows(v);
          if (rRes.error) throw new StoreError(rRes.error, "invalid table rows");
          b.rows = rRes.rows;
          contentTouched = true;
        } else if (k === "colWidths") {
          const wRes = normalizeTableColWidths(v);
          if (wRes.error) throw new StoreError(wRes.error, "invalid table colWidths");
          if (wRes.colWidths) b.colWidths = wRes.colWidths;
          else delete b.colWidths;
          contentTouched = true;
        } else if (k === "fields") {
          b.fields = normalizeHeaderFields(v);
          contentTouched = true;
        } else if (k === "provenance") {
          const provRes = validateProvenance(v);
          if (provRes.error) throw new StoreError(provRes.error, "invalid provenance");
          if (provRes.provenance === null) delete b.provenance;
          else if (provRes.provenance !== void 0) b.provenance = provRes.provenance;
          contentTouched = true;
        } else if (k === "tone") {
          const toneRes = normalizeCalloutTone(v);
          if (toneRes.error) throw new StoreError(toneRes.error, toneRes.message ?? "invalid tone");
          b.tone = toneRes.tone;
          contentTouched = true;
        } else if (k === "lineNumbers") {
          const lnRes = normalizeSourceLineNumbers(v);
          if (lnRes.error) throw new StoreError(lnRes.error, "invalid lineNumbers");
          if (lnRes.lineNumbers) b.lineNumbers = lnRes.lineNumbers;
          else delete b.lineNumbers;
          contentTouched = true;
        } else if (k === "title") {
          if (found.block.type === "heading") {
            const titleText = v === void 0 || v === null ? "" : typeof v === "string" ? v.trim() : String(v).trim();
            if (titleText && isEmptyBlockBody(b.body) && !("body" in patchInput)) {
              const inlines = toInline(titleText);
              if (inlines.length > 0) {
                const e = validateInline(inlines);
                if (e) throw new StoreError(e, "inline limit");
              }
              b.body = inlines;
              contentTouched = true;
            }
          } else if (v === void 0 || v === null || typeof v === "string" && !v.trim()) {
            delete b.title;
            contentTouched = true;
          } else {
            b.title = typeof v === "string" ? v.trim() : String(v);
            contentTouched = true;
          }
        } else if (["level", "numbered"].includes(k)) {
          b[k] = v;
          contentTouched = true;
        }
      }
      if (contentTouched && !("dependsOn" in patchInput) && Array.isArray(b.dependsOn) && b.dependsOn.length > 0) {
        b.dependsOn = b.dependsOn.map((d) => {
          const originBlk = findBlock(p, d.id);
          return originBlk ? { id: d.id, sinceHash: originBlk.block.hash, at: ctx.now } : d;
        });
      }
      if (ctx.origin === "human") b.origin = "human";
      if (b.body) {
        const e = validateInline(b.body);
        if (e) throw new StoreError(e, "inline limit");
      }
      found.block.hash = hashBlock(found.block);
      return found.block.id;
    };
    try {
      applyPatchOnPacket(working);
    } catch (e) {
      return { kind: "fail", failure: mapError(e) };
    }
    const patchedKeys = Object.keys(patchInput).join(",") || "noop";
    const touchedSid = target.sheet.id;
    return {
      kind: "direct",
      sheetId: touchedSid,
      changedId: target.block.id,
      note: `patch ${target.block.id} (${target.block.type}:${patchedKeys}) on ${touchedSid} (${ctx.origin})`,
      applyTo: applyPatchOnPacket
    };
  }
  if (sub.op === "move") {
    const targetSheetId = sub.toSheetId ?? resolvedSheetId;
    if (!working.sheets[targetSheetId]) {
      return { kind: "fail", failure: fail(Err.INVALID_PARAMS, "target sheet not found") };
    }
    const fromSid = target.sheet.id;
    const applyMoveOnPacket = (p) => {
      const from = findBlock(p, sub.blockId);
      if (!from) throw new StoreError("not_found", `block ${sub.blockId} not found`);
      const dest = p.sheets[targetSheetId];
      if (!dest) throw new StoreError("invalid_op", "target sheet not found");
      from.sheet.blocks.splice(from.index, 1);
      let to = dest.blocks.length;
      if (sub.toBeforeId) to = dest.blocks.findIndex((b) => b.id === sub.toBeforeId);
      if (sub.toAfterId) {
        const i = dest.blocks.findIndex((b) => b.id === sub.toAfterId);
        to = i >= 0 ? i + 1 : dest.blocks.length;
      }
      dest.blocks.splice(to < 0 ? dest.blocks.length : to, 0, from.block);
      return from.block.id;
    };
    try {
      applyMoveOnPacket(working);
    } catch (e) {
      return { kind: "fail", failure: mapError(e) };
    }
    return {
      kind: "direct",
      sheetId: targetSheetId,
      changedId: sub.blockId,
      note: fromSid === targetSheetId ? `move ${sub.blockId} within ${targetSheetId} (${ctx.origin})` : `move ${sub.blockId} ${fromSid}\u2192${targetSheetId} (${ctx.origin})`,
      applyTo: applyMoveOnPacket
    };
  }
  const applyRemoveOnPacket = (p) => {
    const found = findBlock(p, sub.blockId);
    if (!found) throw new StoreError("not_found", `block ${sub.blockId} not found`);
    found.sheet.blocks.splice(found.index, 1);
    return found.block.id;
  };
  const removedType = target.block.type;
  const removedSid = target.sheet.id;
  try {
    applyRemoveOnPacket(working);
  } catch (e) {
    return { kind: "fail", failure: mapError(e) };
  }
  return {
    kind: "direct",
    sheetId: removedSid,
    changedId: sub.blockId,
    note: `remove ${sub.blockId} (${removedType}) from ${removedSid} (${ctx.origin})`,
    applyTo: applyRemoveOnPacket
  };
}
async function galleyEditBlock(deps, args) {
  const { store } = deps;
  const pid = resolvePacketId(deps, args.packetId);
  if (typeof pid !== "string") return pid;
  let packet = store.load(pid);
  const inReviewMode = (packet.reviewMode ?? "auto") === "review";
  if (args.op === "packet-update") {
    if (inReviewMode && args.origin === "agent") {
      return fail(Err.INVALID_PARAMS, "packet is locked in review mode; unlock auto mode before packet metadata edits");
    }
    if (args.title === void 0 && args.locale === void 0 && args.colophon === void 0) {
      return fail(Err.INVALID_PARAMS, "packet-update requires at least one of colophon, title, or locale");
    }
    const colCheck = normalizeColophonInput(args.colophon);
    if (!colCheck.ok) {
      return fail(Err.INVALID_PARAMS, "colophon must be boolean, string, or null");
    }
    try {
      const rawCol = args.colophon !== void 0 ? colCheck.value === void 0 ? false : colCheck.value : void 0;
      const coercedCol = rawCol !== void 0 ? coerceAgentColophonValue(rawCol, args.origin) : void 0;
      const updated = store.updatePacket(
        pid,
        {
          ...args.title !== void 0 ? { title: args.title } : {},
          ...args.locale !== void 0 ? { locale: args.locale } : {},
          ...args.colophon !== void 0 ? { colophon: coercedCol === void 0 || coercedCol === null ? false : coercedCol } : {}
        },
        args.origin
      );
      const targetSid = args.sheetId && updated.sheets[args.sheetId] ? args.sheetId : updated.sheetOrder[0];
      const sh = updated.sheets[targetSid];
      let pktCompileError;
      const proof = deps.render && sh ? await (async () => {
        try {
          return toReceipt(
            await deps.render(sh, updated, assetBytesForPacket(deps, updated)),
            updated,
            sh
          );
        } catch (err) {
          pktCompileError = summarizeCompileError(err);
          return null;
        }
      })() : null;
      return {
        ok: true,
        applied: true,
        packetId: pid,
        sheetId: targetSid,
        sheetOrder: updated.sheetOrder,
        rev: updated.rev,
        title: updated.title,
        locale: updated.locale ?? "en",
        colophon: updated.colophon ?? false,
        block: null,
        proposal: null,
        proof,
        ...pktCompileError ? { compileError: pktCompileError } : {},
        staleDependents: staleBlockIds(updated)
      };
    } catch (e) {
      return mapError(e);
    }
  }
  if (args.op === "sheet-add" || args.op === "sheet-update" || args.op === "sheet-remove") {
    if (inReviewMode && args.origin === "agent") {
      return fail(Err.INVALID_PARAMS, "packet is locked in review mode; unlock auto mode before sheet structure edits");
    }
    try {
      let targetSid;
      if (args.op === "sheet-add") {
        if (args.targetPages !== void 0 && args.targetPages !== null && (!Number.isFinite(args.targetPages) || args.targetPages < 0)) {
          return fail(Err.INVALID_PARAMS, "targetPages must be >= 1 (or 0/null for unbounded)");
        }
        if (args.orientation !== void 0 && args.orientation !== "portrait" && args.orientation !== "landscape") {
          return fail(Err.INVALID_PARAMS, `invalid orientation '${String(args.orientation)}'`);
        }
        if (args.paper !== void 0 && args.paper !== "a4" && args.paper !== "letter") {
          return fail(Err.INVALID_PARAMS, `invalid paper '${String(args.paper)}'`);
        }
        const added = store.addSheet(pid, {
          title: args.title,
          orientation: args.orientation,
          targetPages: args.targetPages && args.targetPages > 0 ? args.targetPages : void 0,
          paper: args.paper,
          actor: args.origin
        });
        targetSid = added.sheetId;
      } else if (args.op === "sheet-update") {
        const sid = args.sheetId ?? (packet.sheetOrder.length === 1 ? packet.sheetOrder[0] : void 0);
        if (!sid) {
          return fail(Err.INVALID_PARAMS, `multi-sheet packet (${packet.sheetOrder.join(", ")}): pass sheetId on sheet-update`);
        }
        if (!packet.sheets[sid]) return fail(Err.SHEET_NOT_FOUND, `sheet ${sid} not found`);
        if (args.title === void 0 && args.targetPages === void 0 && args.orientation === void 0 && args.paper === void 0) {
          return fail(Err.INVALID_PARAMS, "sheet-update requires at least one of title, targetPages, orientation, or paper");
        }
        store.updateSheet(
          pid,
          sid,
          {
            ...args.title !== void 0 ? { title: args.title } : {},
            ...args.targetPages !== void 0 ? { targetPages: args.targetPages } : {},
            ...args.orientation !== void 0 ? { orientation: args.orientation } : {},
            ...args.paper !== void 0 ? { paper: args.paper } : {}
          },
          args.origin
        );
        targetSid = sid;
      } else {
        if (!args.sheetId) return fail(Err.INVALID_PARAMS, "sheet-remove requires sheetId");
        if (!packet.sheets[args.sheetId]) return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`);
        const updated = store.removeSheet(pid, args.sheetId, args.origin);
        targetSid = updated.sheetOrder[0];
      }
      const loaded = store.load(pid);
      const sh = loaded.sheets[targetSid];
      let sheetCompileError;
      const proof = deps.render && sh ? await (async () => {
        try {
          return toReceipt(
            await deps.render(sh, loaded, assetBytesForPacket(deps, loaded)),
            loaded,
            sh
          );
        } catch (err) {
          sheetCompileError = summarizeCompileError(err);
          return null;
        }
      })() : null;
      return {
        ok: true,
        applied: true,
        packetId: pid,
        sheetId: targetSid,
        sheetOrder: loaded.sheetOrder,
        rev: loaded.rev,
        block: null,
        proposal: null,
        proof,
        ...sheetCompileError ? { compileError: sheetCompileError } : {},
        staleDependents: staleBlockIds(loaded)
      };
    } catch (e) {
      return mapError(e);
    }
  }
  if (args.op === "batch") {
    let rawOps = args.ops;
    if (typeof rawOps === "string") {
      try {
        rawOps = JSON.parse(rawOps);
      } catch {
        return fail(Err.INVALID_PARAMS, `batch ops string is not valid JSON; pass an array of 1..${MAX_BATCH_OPS} block operations`);
      }
    }
    if (!Array.isArray(rawOps) || rawOps.length === 0 || rawOps.length > MAX_BATCH_OPS) {
      return fail(Err.INVALID_PARAMS, `batch requires ops array of 1..${MAX_BATCH_OPS} block operations`);
    }
    const batchOps = JSON.parse(JSON.stringify(rawOps));
    if (args.sheetId !== void 0 && !packet.sheets[args.sheetId]) {
      return fail(Err.SHEET_NOT_FOUND, `sheet ${args.sheetId} not found`);
    }
    try {
      let stagedAnyAsset = false;
      for (const item of batchOps) {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          const bh = await maybeHydratePassageSource(deps, pid, item.block);
          if (!bh.ok) return fail(Err.INVALID_PARAMS, bh.message);
          const existingBlockType = item.blockId ? findBlock(packet, item.blockId)?.block.type : void 0;
          const ph = await maybeHydratePassageSource(deps, pid, item.patch, existingBlockType === "source_text");
          if (!ph.ok) return fail(Err.INVALID_PARAMS, ph.message);
          if (await maybeResolveSlotAsset(deps, pid, item.block?.slot)) stagedAnyAsset = true;
          if (await maybeResolveSlotAsset(deps, pid, item.patch?.slot)) stagedAnyAsset = true;
        }
      }
      if (stagedAnyAsset) {
        packet = store.load(pid);
      }
      const working = JSON.parse(JSON.stringify(packet));
      const now = deps.now ? deps.now() : (/* @__PURE__ */ new Date()).toISOString();
      let propSeq = store.listProposals(pid).length + 1;
      const directSteps = [];
      const stagedProposals = [];
      const touchedSheetSet = /* @__PURE__ */ new Set();
      let lastSheetId = args.sheetId ?? packet.sheetOrder[0];
      for (let i = 0; i < batchOps.length; i++) {
        const rawSub = batchOps[i];
        if (!rawSub || typeof rawSub !== "object" || Array.isArray(rawSub)) {
          return fail(Err.INVALID_PARAMS, `batch ops[${i}] must be an object`);
        }
        const rawSubRec = rawSub;
        if (!rawSubRec.op && typeof rawSubRec.type === "string") {
          return fail(
            Err.INVALID_PARAMS,
            `batch ops[${i}] missing "op": wrap as { op: "insert", sheetId, block: { ... } }`
          );
        }
        const sub = {
          ...rawSub,
          ...rawSub.sheetId === void 0 && args.sheetId !== void 0 ? { sheetId: args.sheetId } : {}
        };
        const planned = planAndSimulateBlockOp(working, sub, {
          origin: args.origin,
          inReviewMode,
          createdAtRev: packet.rev,
          propSeq,
          now
        });
        if (planned.kind === "fail") {
          return {
            ...planned.failure,
            message: `batch ops[${i}] (${String(sub?.op ?? "?")}): ${planned.failure.message}`
          };
        }
        touchedSheetSet.add(planned.sheetId);
        lastSheetId = planned.sheetId;
        if (planned.kind === "propose") {
          stagedProposals.push(planned.proposal);
          propSeq += 1;
        } else {
          directSteps.push(planned);
        }
      }
      if (directSteps.length > 0) {
        const summaryNote = directSteps.length <= 2 ? directSteps.map((s) => s.note).join("; ") : `batch (${directSteps.length} ops on ${[...touchedSheetSet].join(",")}) (${args.origin})`;
        store.commit(
          pid,
          null,
          (p) => {
            let lastId = null;
            for (const step of directSteps) {
              lastId = step.applyTo(p);
            }
            return lastId;
          },
          { actor: args.origin, note: summaryNote }
        );
        for (const prop of stagedProposals) {
          store.addProposal(pid, prop, { bumpRev: false });
        }
      } else if (stagedProposals.length > 0) {
        for (let i = 0; i < stagedProposals.length; i++) {
          store.addProposal(pid, stagedProposals[i], { bumpRev: i === stagedProposals.length - 1 });
        }
      }
      const loaded = store.load(pid);
      const proofsBySheet = {};
      const batchCompileErrors = [];
      if (deps.render) {
        const assetBytes = assetBytesForPacket(deps, loaded);
        for (const sid of loaded.sheetOrder) {
          if (!touchedSheetSet.has(sid)) continue;
          const sh = loaded.sheets[sid];
          if (!sh) continue;
          try {
            proofsBySheet[sid] = toReceipt(await deps.render(sh, loaded, assetBytes), loaded, sh);
          } catch (err) {
            proofsBySheet[sid] = null;
            const summaryErr = summarizeCompileError(err);
            batchCompileErrors.push(touchedSheetSet.size > 1 ? `${sid}: ${summaryErr}` : summaryErr);
          }
        }
      } else {
        for (const sid of touchedSheetSet) proofsBySheet[sid] = null;
      }
      const directOutlines = [];
      const seenIds = /* @__PURE__ */ new Set();
      for (const step of directSteps) {
        if (seenIds.has(step.changedId)) continue;
        const found = findBlock(loaded, step.changedId);
        if (found) {
          directOutlines.push(blockOutline(found.block));
          seenIds.add(step.changedId);
        }
      }
      const proposalSummaries = stagedProposals.map((p) => ({
        id: p.id,
        op: p.op ?? "patch",
        targetBlockId: p.targetBlockId,
        status: "pending"
      }));
      return {
        ok: true,
        applied: stagedProposals.length === 0,
        appliedCount: directSteps.length,
        proposedCount: stagedProposals.length,
        packetId: pid,
        sheetId: lastSheetId,
        rev: loaded.rev,
        block: directOutlines.length > 0 ? directOutlines[directOutlines.length - 1] : null,
        blocks: directOutlines,
        proposal: proposalSummaries[0] ?? null,
        proposals: proposalSummaries,
        proof: proofsBySheet[lastSheetId] ?? null,
        proofs: proofsBySheet,
        ...batchCompileErrors.length > 0 ? { compileError: batchCompileErrors.join(" | ") } : {},
        staleDependents: staleBlockIds(loaded)
      };
    } catch (e) {
      return mapError(e);
    }
  }
  try {
    const clonedBlock = args.block ? JSON.parse(JSON.stringify(args.block)) : void 0;
    const clonedPatch = args.patch ? JSON.parse(JSON.stringify(args.patch)) : void 0;
    const bh = await maybeHydratePassageSource(deps, pid, clonedBlock);
    if (!bh.ok) return fail(Err.INVALID_PARAMS, bh.message);
    const existingBlockType = args.blockId ? findBlock(packet, args.blockId)?.block.type : void 0;
    const ph = await maybeHydratePassageSource(deps, pid, clonedPatch, existingBlockType === "source_text");
    if (!ph.ok) return fail(Err.INVALID_PARAMS, ph.message);
    let stagedSingleAsset = false;
    if (clonedBlock && await maybeResolveSlotAsset(deps, pid, clonedBlock.slot)) stagedSingleAsset = true;
    if (clonedPatch && await maybeResolveSlotAsset(deps, pid, clonedPatch.slot)) stagedSingleAsset = true;
    if (stagedSingleAsset) {
      packet = store.load(pid);
    }
    const working = JSON.parse(JSON.stringify(packet));
    const now = deps.now ? deps.now() : (/* @__PURE__ */ new Date()).toISOString();
    const propSeq = store.listProposals(pid).length + 1;
    const planned = planAndSimulateBlockOp(
      working,
      {
        op: args.op,
        sheetId: args.sheetId,
        beforeId: args.beforeId,
        afterId: args.afterId,
        afterBlockId: args.afterBlockId,
        block: clonedBlock,
        blockId: args.blockId,
        baseHash: args.baseHash,
        patch: clonedPatch,
        toSheetId: args.toSheetId,
        toBeforeId: args.toBeforeId,
        toAfterId: args.toAfterId
      },
      {
        origin: args.origin,
        inReviewMode,
        createdAtRev: packet.rev,
        propSeq,
        now
      }
    );
    if (planned.kind === "fail") {
      return planned.failure;
    }
    if (planned.kind === "propose") {
      const prop = planned.proposal;
      store.addProposal(pid, prop);
      const loadedProp = store.load(pid);
      const propSheetId = prop.sheetId ?? planned.sheetId;
      let propCompileError;
      const proofProp = deps.render ? await (async () => {
        try {
          const propSheet = loadedProp.sheets[propSheetId];
          return toReceipt(
            await deps.render(propSheet, loadedProp, assetBytesForPacket(deps, loadedProp)),
            loadedProp,
            propSheet
          );
        } catch (err) {
          propCompileError = summarizeCompileError(err);
          return null;
        }
      })() : null;
      return {
        ok: true,
        applied: false,
        packetId: pid,
        sheetId: propSheetId,
        rev: loadedProp.rev,
        block: null,
        proposal: { id: prop.id, op: prop.op ?? "patch", targetBlockId: prop.targetBlockId, status: "pending" },
        proof: proofProp,
        proofs: { [propSheetId]: proofProp },
        ...propCompileError ? { compileError: propCompileError } : {},
        staleDependents: staleBlockIds(loadedProp)
      };
    }
    const needsExpect = (args.op === "patch" || args.op === "remove" || args.op === "move") && args.baseHash !== void 0;
    store.commit(
      pid,
      needsExpect ? { blockId: args.blockId ?? "", baseHash: args.baseHash } : null,
      (p) => planned.applyTo(p),
      { actor: args.origin, note: planned.note }
    );
    const loaded = store.load(pid);
    const touchedSheetId = planned.sheetId;
    let singleCompileError;
    const proof = deps.render ? await (async () => {
      try {
        const touchedSheet = loaded.sheets[touchedSheetId];
        return toReceipt(
          await deps.render(touchedSheet, loaded, assetBytesForPacket(deps, loaded)),
          loaded,
          touchedSheet
        );
      } catch (err) {
        singleCompileError = summarizeCompileError(err);
        return null;
      }
    })() : null;
    let block = null;
    const found = findBlock(loaded, planned.changedId);
    if (found) block = blockOutline(found.block);
    return {
      ok: true,
      applied: true,
      packetId: pid,
      sheetId: touchedSheetId,
      rev: loaded.rev,
      block,
      proposal: null,
      proof,
      proofs: { [touchedSheetId]: proof },
      ...singleCompileError ? { compileError: singleCompileError } : {},
      staleDependents: staleBlockIds(loaded)
    };
  } catch (e) {
    return mapError(e);
  }
}
async function galleyAnnotate(deps, args) {
  const { store } = deps;
  const pid = resolvePacketId(deps, args.packetId);
  if (typeof pid !== "string") return pid;
  const packet = store.load(pid);
  if (!findBlock(packet, args.blockId)) return fail(Err.BLOCK_NOT_FOUND, `block ${args.blockId} not found`);
  const actor = args.author ?? "human";
  switch (args.action) {
    case "add": {
      let prov;
      if (args.provenance !== void 0 && args.provenance !== null) {
        const provRes = validateProvenance(args.provenance);
        if (provRes.error || provRes.provenance === null) {
          return fail(Err.INVALID_PARAMS, "invalid provenance (sourceId required)");
        }
        prov = provRes.provenance;
      }
      const body = toInline(args.body ?? "");
      const annotation = {
        id: `ann-${store.listAnnotations(pid).length + 1}`,
        blockId: args.blockId,
        author: actor,
        body,
        ...prov ? { provenance: prov } : {},
        resolved: false,
        createdAtRev: packet.rev
      };
      const saved = store.addAnnotation(pid, annotation);
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: saved };
    }
    case "list":
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null };
    case "edit": {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, "edit requires annotationId");
      if (args.body === void 0 && args.provenance === void 0) {
        return fail(Err.INVALID_PARAMS, "edit requires body and/or provenance");
      }
      const patch = {};
      if (args.body !== void 0) patch.body = toInline(args.body);
      if (args.provenance !== void 0) patch.provenance = args.provenance;
      let updated;
      try {
        updated = store.updateAnnotation(pid, args.annotationId, patch, actor);
      } catch (e) {
        if (e instanceof StoreError) return fail(Err.INVALID_PARAMS, e.message);
        throw e;
      }
      if (!updated) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`);
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null };
    }
    case "remove": {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, "remove requires annotationId");
      const removed = store.removeAnnotation(pid, args.annotationId, actor);
      if (!removed) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`);
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null };
    }
    case "resolve":
    case "unresolve": {
      if (!args.annotationId) return fail(Err.INVALID_PARAMS, `${args.action} requires annotationId`);
      const updated = store.setAnnotationResolved(pid, args.annotationId, args.action === "resolve", actor);
      if (!updated) return fail(Err.ANNOTATION_NOT_FOUND, `annotation ${args.annotationId} not found`);
      return { ok: true, annotations: store.listAnnotations(pid, args.blockId), created: null };
    }
    default:
      return fail(Err.INVALID_PARAMS, `unknown action`);
  }
}
function exportSlug(title) {
  const de = title.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss");
  const s = de.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").toLowerCase();
  return s || "galley";
}
async function galleyExport(deps, args) {
  const pid = resolvePacketId(deps, args.packetId);
  if (typeof pid !== "string") return pid;
  const packet = deps.store.load(pid);
  if (!["typ", "md", "tex", "pdf", "docx"].includes(args.format)) {
    return fail(Err.INVALID_PARAMS, `unknown export format '${args.format}'`);
  }
  const targetIds = args.sheetIds && args.sheetIds.length > 0 ? args.sheetIds : args.sheetId ? [args.sheetId] : args.outDir ? packet.sheetOrder : [packet.sheetOrder[0]];
  for (const sid of targetIds) {
    if (!packet.sheets[sid]) return fail(Err.SHEET_NOT_FOUND, `sheet ${sid} not found`);
  }
  try {
    let firstText;
    let firstBytes;
    const slug = exportSlug(packet.title);
    const needAssets = args.format === "pdf" || args.format === "docx" || Boolean(deps.render);
    const packetAssetBytes = needAssets ? assetBytesForPacket(deps, packet) : {};
    const renderedBySheet = /* @__PURE__ */ new Map();
    const proofMap = {};
    if (deps.render) {
      for (const sid of packet.sheetOrder) {
        const sh = packet.sheets[sid];
        if (!sh) continue;
        if (args.format === "pdf" && targetIds.includes(sid)) {
          const sr = await deps.render(sh, packet, packetAssetBytes);
          renderedBySheet.set(sid, sr);
          proofMap[sid] = toReceipt(sr, packet, sh);
        } else {
          try {
            const sr = await deps.render(sh, packet, packetAssetBytes);
            renderedBySheet.set(sid, sr);
            proofMap[sid] = toReceipt(sr, packet, sh);
          } catch (err) {
            proofMap[sid] = {
              sheetId: sid,
              pages: 0,
              perPage: [],
              lastPageLineCount: 0,
              overflowLinesOnLastPage: 0,
              targetPages: sh.geometry.targetPages ?? null,
              targetPagesMet: sh.geometry.targetPages !== void 0 ? false : null,
              compiledAtRev: packet.rev,
              compileError: summarizeCompileError(err)
            };
          }
        }
      }
    }
    const preflightCwd = args.outDir ?? deps.cwd ?? process.cwd();
    const preflightWarnings = (deps.registry ?? defaultGalleyRegistry).runPreflight(
      packet,
      deps.render ? proofMap : void 0,
      preflightCwd
    );
    const blockingErrors = preflightWarnings.filter((w) => w.severity === "error");
    if (blockingErrors.length > 0) {
      const humanForceAllowed = args.origin === "human" && args.force === true;
      const headlessForceAllowed = args.origin === void 0 && args.force === true;
      if (!humanForceAllowed && !headlessForceAllowed) {
        const blocked = fail(
          Err.EXPORT_BLOCKED_BY_PREFLIGHT,
          `export blocked by ${blockingErrors.length} preflight error(s): ${blockingErrors.map((e) => `${e.code}: ${e.message}`).join(" | ")}`
        );
        blocked.preflightWarnings = preflightWarnings;
        return blocked;
      }
    }
    const prepared = [];
    for (let i = 0; i < targetIds.length; i++) {
      const sid = targetIds[i];
      const sheet = packet.sheets[sid];
      let text;
      let bytes;
      let pages = null;
      switch (args.format) {
        case "typ":
          text = compileSheet(sheet, packet.assets, packet.locale, { colophon: packet.colophon }).typ;
          bytes = Buffer.from(text, "utf8");
          break;
        case "md":
          text = toMarkdown(sheet, packet.locale);
          bytes = Buffer.from(text, "utf8");
          break;
        case "tex":
          text = toTex(sheet);
          bytes = Buffer.from(text, "utf8");
          break;
        case "docx":
          bytes = exportSheetDocx(sheet, packet, packetAssetBytes);
          break;
        case "pdf": {
          if (!deps.render) return fail(Err.TYPST_COMPILE_ERROR, "no render arm available for pdf");
          const sr = renderedBySheet.get(sid) ?? await deps.render(sheet, packet, packetAssetBytes);
          if (!sr.pdf || sr.pdf.length === 0) return fail(Err.EXPORT_FAILED, "render arm produced no pdf bytes");
          bytes = sr.pdf;
          pages = sr.pages;
          break;
        }
        default:
          return fail(Err.INVALID_PARAMS, "unknown format");
      }
      if (i === 0) {
        firstText = text;
        firstBytes = args.format === "pdf" || args.format === "docx" ? bytes : void 0;
      }
      prepared.push({ sid, text, bytes, pages });
    }
    const files = [];
    if (args.outDir) {
      const rawSubdir = typeof args.exportSubdir === "string" ? args.exportSubdir.trim() : "";
      if (rawSubdir && (!/^[a-z0-9][a-z0-9._-]{0,79}$/.test(rawSubdir) || rawSubdir.includes(".."))) {
        return fail(Err.INVALID_PARAMS, `invalid exportSubdir '${rawSubdir}'`);
      }
      const relBaseDir = rawSubdir ? `galley-exports/${rawSubdir}` : "galley-exports";
      mkdirSync3(join7(args.outDir, relBaseDir), { recursive: true });
      const omitSheetSuffix = packet.sheetOrder.length === 1;
      for (const item of prepared) {
        const filename = omitSheetSuffix ? `${slug}.${args.format}` : `${slug}-${item.sid}.${args.format}`;
        const relPath = `${relBaseDir}/${filename}`;
        writeFileSync4(join7(args.outDir, relPath), item.bytes);
        files.push({
          sheetId: item.sid,
          path: relPath,
          format: args.format,
          pages: item.pages,
          sizeBytes: item.bytes.length,
          sha256: createHash4("sha256").update(item.bytes).digest("hex")
        });
      }
    }
    return {
      ok: true,
      format: args.format,
      ...firstText !== void 0 ? { text: firstText } : {},
      ...firstBytes !== void 0 ? { bytes: firstBytes } : {},
      ...args.outDir ? { files } : {},
      preflightWarnings
    };
  } catch (e) {
    return mapError(e);
  }
}
function inlineToMarkdown(inlines) {
  return inlines.map((i) => {
    switch (i.t) {
      case "text":
        return i.v;
      case "strong":
        return `**${inlineToMarkdown(i.c)}**`;
      case "emph":
        return `*${inlineToMarkdown(i.c)}*`;
      case "code":
        return `\`${i.v}\``;
      case "cloze":
        return `_${(i.hint ?? "").padStart(Math.max(1, (i.hint ?? "").length + 1), "_")}_`;
      case "math":
        return `$${i.v}$`;
      case "newline":
        return "\n";
      default:
        return "";
    }
  }).join("");
}
function mdCell(inlines) {
  return inlineToMarkdown(inlines).replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>").trim();
}
function toMarkdown(sheet, locale) {
  const pStr = getGalleyStrings(locale).print;
  const isDe = locale === "de";
  const L = [`# ${sheet.title}`, ""];
  let taskNum = 0;
  for (const b of sheet.blocks) {
    if (b.type === "header") {
      const f = b.fields ?? { titel: "" };
      const meta = [];
      if (f.subtitle) meta.push(f.subtitle);
      if (f.fach) meta.push(isDe ? `Fach: ${f.fach}` : f.fach);
      if (f.klasse) meta.push(f.klasse.includes(":") ? f.klasse : `${pStr.groupPrefix}${f.klasse}`);
      if (f.meta) meta.push(f.meta);
      if (f.datum) meta.push(isDe ? `Datum: ${f.datum}` : f.datum);
      if (f.name !== void 0) {
        meta.push(f.name ? `${pStr.namePrefix}${f.name}` : `${pStr.namePrefix}________________________`);
      }
      L.push(`**${f.titel ?? ""}**${meta.length > 0 ? ` \xB7 ${meta.join(" \xB7 ")}` : ""}`);
    } else if (b.type === "heading") {
      L.push(`${"#".repeat(b.level)} ${inlineToMarkdown(b.body)}`);
    } else if (b.type === "source_text") {
      if (b.title) L.push(`### ${b.title}`);
      L.push(inlineToMarkdown(b.body));
      if (b.provenance) {
        const cite = formatProvenanceCitation(b.provenance, locale);
        if (cite) L.push(`*${cite}*`);
      }
    } else if (b.type === "task") {
      taskNum += 1;
      const bodyMd = inlineToMarkdown(b.body);
      const hasPrefix = /^\*{0,2}\s*(?:Task|Problem|Question|Exercise|Aufgabe)\s+\d+\b/i.test(bodyMd);
      if (hasPrefix) {
        L.push(bodyMd);
      } else {
        const stripped = bodyMd.replace(/^\s*:\s*/, "");
        L.push(`**${pStr.taskPrefix} ${taskNum}:** ${stripped}`);
      }
    } else if (b.type === "table") {
      const colCount = Math.max(
        b.headers.length,
        ...b.rows.map((r) => r.length),
        1
      );
      const headerCells = Array.from({ length: colCount }, (_, i) => {
        const text = b.headers[i] ? mdCell(b.headers[i]) : "";
        return text ? `**${text}**` : "";
      });
      L.push(`| ${headerCells.join(" | ")} |`);
      L.push(`| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`);
      for (const row of b.rows) {
        const rowCells = Array.from({ length: colCount }, (_, i) => row[i] ? mdCell(row[i]) : "");
        L.push(`| ${rowCells.join(" | ")} |`);
      }
    } else if (b.type === "callout") {
      const titlePrefix = b.title ? `**${b.title}** \u2014 ` : "";
      L.push(`> [${b.tone}] ${titlePrefix}${inlineToMarkdown(b.body).replace(/\n/g, "\n> ")}`);
    } else {
      const body = b.body;
      L.push(body ? inlineToMarkdown(body) : "");
    }
    L.push("");
  }
  return L.join("\n");
}
function toTex(sheet) {
  const esc = (s) => s.replace(/([&%$#_{}])/g, "\\$1");
  const inlineTex = (inlines) => inlines.map((i) => {
    switch (i.t) {
      case "text":
        return esc(i.v);
      case "strong":
        return `\\textbf{${inlineTex(i.c)}}`;
      case "emph":
        return `\\emph{${inlineTex(i.c)}}`;
      case "code":
        return `\\texttt{${esc(i.v)}}`;
      case "math":
        return `$${i.v}$`;
      case "newline":
        return "\\\\";
      default:
        return "";
    }
  }).join("");
  const L = [
    "\\documentclass[a4paper]{article}",
    `\\title{${esc(sheet.title)}}`,
    "\\begin{document}",
    "\\maketitle"
  ];
  for (const b of sheet.blocks) {
    if (b.type === "heading") L.push(`\\section{${inlineTex(b.body)}}`);
    else if (b.type === "table") {
      const cell = (c) => inlineTex(c);
      L.push(`\\begin{tabular}{${"l".repeat(Math.max(1, b.headers.length))}}`);
      L.push(b.headers.map((c) => `\\textbf{${cell(c)}}`).join(" & ") + " \\\\\\");
      for (const row of b.rows) L.push(row.map((c) => cell(c)).join(" & ") + " \\\\");
      L.push("\\end{tabular}");
    } else {
      const body = b.body;
      if (body) L.push(inlineTex(body));
    }
  }
  L.push("\\end{document}");
  return L.join("\n");
}
var B32 = "abcdefghijklmnopqrstuvwxyz234567";
function base32(buf, len) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = value << 8 | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[value >>> bits - 5 & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[value << 5 - bits & 31];
  return out.slice(0, len);
}

// src/host/inject.ts
var MAX_INJECT_CHARS = 740;
function deepFreeze(value) {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
function createGalleyUserMessage(content, source) {
  return deepFreeze(
    structuredClone({
      id: randomUUID(),
      role: "user",
      content: [...content],
      source
    })
  );
}
function estimateTokens(text) {
  if (!text) return 0;
  const byChars = Math.ceil(text.length / 3.8);
  const lexical = text.trim().split(/[\s.,;:()[\]"{}]+/).filter(Boolean).length;
  return Math.max(byChars, lexical);
}
function snapshotBlocks(packet) {
  const map = /* @__PURE__ */ new Map();
  for (const sid of packet.sheetOrder) {
    for (const b of packet.sheets[sid]?.blocks ?? []) {
      map.set(b.id, { hash: b.hash, type: b.type });
    }
  }
  return map;
}
function cleanSnippet(raw, maxLen) {
  if (maxLen <= 0) return "";
  const flat = raw.replace(/\s+/g, " ").replace(/"/g, "'").trim();
  if (!flat) return "";
  return flat.length <= maxLen ? flat : `${flat.slice(0, Math.max(1, maxLen - 1)).trimEnd()}\u2026`;
}
function formatBlockEntry(block, previewLen) {
  const tags = [];
  if (block.origin === "human") {
    tags.push("human");
  }
  for (const dep of block.dependsOn ?? []) {
    tags.push(`\u2192${dep.id}`);
  }
  if (block.stale) {
    tags.push("STALE");
  }
  const suffix = tags.length > 0 ? `(${tags.join(", ")})` : "";
  const snippet = cleanSnippet(blockText(block), previewLen);
  return snippet ? `${block.id} ${block.type}${suffix} "${snippet}"` : `${block.id} ${block.type}${suffix}`;
}
function formatGalleyDelta(input) {
  const {
    packet,
    prevRev,
    prevBlocks,
    proofs,
    proposals = [],
    annotations = [],
    recentJournal = [],
    preflight = []
  } = input;
  const mode = packet.reviewMode ?? "auto";
  const title = cleanSnippet(packet.title || packet.id, 36) || packet.id;
  let totalBlocks = 0;
  for (const sid of packet.sheetOrder) {
    totalBlocks += packet.sheets[sid]?.blocks.length ?? 0;
  }
  const changedItems = [];
  if (prevRev > 0) {
    if (prevBlocks) {
      const currentIds = /* @__PURE__ */ new Set();
      for (const sid of packet.sheetOrder) {
        for (const b of packet.sheets[sid]?.blocks ?? []) {
          currentIds.add(b.id);
          const prev = prevBlocks.get(b.id);
          if (!prev || prev.hash !== b.hash) {
            changedItems.push(`${b.id} (${b.type})`);
          }
        }
      }
      for (const [oldId] of prevBlocks) {
        if (!currentIds.has(oldId)) changedItems.push(`${oldId} (removed)`);
      }
    }
    for (const j of recentJournal) {
      if (j.rev > prevRev && /^(sheet|reviewMode|packet\.title|packet\.update|colophon)/.test(j.note)) {
        changedItems.push(cleanSnippet(j.note, 44));
      }
    }
  }
  const pfItems = [];
  for (const sid of packet.sheetOrder) {
    for (const b of packet.sheets[sid]?.blocks ?? []) {
      if (b.stale) {
        const why = b.stale.state === "stale_missing_origin" ? `origin ${b.stale.origin} missing` : `origin ${b.stale.origin} changed`;
        pfItems.push(`${b.id} stale (${why})`);
      }
    }
  }
  for (const p of proposals) {
    if (p.status === "pending") {
      const target = p.op === "insert" ? p.sheetId ?? packet.sheetOrder[0] ?? "sheet" : p.targetBlockId;
      pfItems.push(`${p.id} pending on ${target}`);
    }
  }
  for (const a of annotations) {
    if (!a.resolved && a.author === "human") {
      pfItems.push(`${a.id} human note on ${a.blockId}`);
    }
  }
  for (const w of preflight) {
    if (w.code === "GALLEY_STALE_BLOCK") continue;
    if (w.code === "GALLEY_UNANSWERED_TASK" && w.blockId) {
      pfItems.push(`${w.blockId} unanswered task`);
    } else if (w.code === "GALLEY_PAGE_OVERFLOW" && w.sheetId) {
      const ov = proofs?.[w.sheetId]?.overflowLinesOnLastPage;
      pfItems.push(`${w.sheetId} overflow${ov ? ` (+${ov} lines)` : ""}`);
    } else if (w.code === "GALLEY_SOURCE_LINE_WRAP" && w.blockId) {
      pfItems.push(`${w.blockId} long numbered line`);
    } else {
      const msg = cleanSnippet(w.message, 32);
      pfItems.push(`${w.blockId ? `${w.blockId}: ` : ""}${w.code}${msg ? ` (${msg})` : ""}`);
    }
  }
  const renderAttempt = (previewLen, maxBlocksPerSheet) => {
    const lines = [];
    lines.push(
      `[dsh-galley \xB7 Packet "${title}" \xB7 rev ${packet.rev} \xB7 mode ${mode}] (auto state delta \u2014 continue in user's prompt language)`
    );
    lines.push("Outline:");
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid];
      if (!sh) continue;
      const shTitle = cleanSnippet(sh.title || sid, 22) || sid;
      const pr = proofs?.[sid];
      let pageTag = "";
      if (pr && pr.pages > 0) {
        if (sh.geometry.targetPages !== void 0 || pr.overflowLinesOnLastPage > 0) {
          pageTag = ` (${pr.pages}p, +${pr.overflowLinesOnLastPage} overflow)`;
        } else {
          pageTag = ` (${pr.pages}p)`;
        }
      }
      const visible = sh.blocks.slice(0, maxBlocksPerSheet).map((b) => formatBlockEntry(b, previewLen));
      if (sh.blocks.length > maxBlocksPerSheet) {
        visible.push(`+${sh.blocks.length - maxBlocksPerSheet} more`);
      }
      const blockSummary = visible.length > 0 ? visible.join(", ") : "(empty)";
      lines.push(`  ${sid} "${shTitle}"${pageTag}: ${blockSummary}`);
    }
    if (prevRev > 0) {
      if (changedItems.length > 0) {
        const shown = changedItems.slice(0, 6);
        const extra = changedItems.length > 6 ? `, +${changedItems.length - 6} more` : "";
        lines.push(`Changed since rev ${prevRev}: ${shown.join(", ")}${extra}`);
      } else {
        lines.push(`Changed since rev ${prevRev}: metadata/proposals`);
      }
    }
    if (pfItems.length > 0) {
      const shown = pfItems.slice(0, 5);
      const extra = pfItems.length > 5 ? `; +${pfItems.length - 5} more` : "";
      lines.push(`Preflight: ${shown.join("; ")}${extra}`);
    }
    if (prevRev === 0) {
      lines.push(
        "Rules: galley_read_block origins verbatim; never edit .dsh/galley/ files directly; fix overflow/STALE before export."
      );
    }
    return lines.join("\n");
  };
  const initialPreview = totalBlocks > 14 ? 0 : totalBlocks > 8 ? 12 : 18;
  const candidates = [
    [initialPreview, 14],
    [10, 12],
    [0, 12],
    [0, 8],
    [0, 5],
    [0, 3]
  ];
  for (const [pLen, maxB] of candidates) {
    const text = renderAttempt(pLen, maxB);
    if (text.length <= MAX_INJECT_CHARS && estimateTokens(text) < 220) return text;
  }
  return renderAttempt(0, 3).slice(0, MAX_INJECT_CHARS);
}
function scanResumedGalleyState(session) {
  let lastPacketId = null;
  let globalMaxRev = 0;
  const revsByPacket = /* @__PURE__ */ new Map();
  const nodes = session.surface?.nodes;
  if (!nodes) return { lastPacketId, revsByPacket, globalMaxRev };
  for (const seq of [...nodes].reverse()) {
    const event = session.eventAt(seq);
    if (event?.type !== "user/message") continue;
    const src = event.data?.source;
    if (src?.kind !== "dsh-galley") continue;
    const rev = typeof src.rev === "number" && Number.isFinite(src.rev) ? src.rev : 0;
    const pid = typeof src.packetId === "string" && src.packetId ? src.packetId : null;
    if (lastPacketId === null && pid) {
      lastPacketId = pid;
    }
    if (rev > globalMaxRev) globalMaxRev = rev;
    if (pid) {
      const prev = revsByPacket.get(pid) ?? 0;
      if (rev > prev) revsByPacket.set(pid, rev);
    }
  }
  return { lastPacketId, revsByPacket, globalMaxRev };
}
function sessionIdOf(session) {
  const sid = session.id ?? session.header?.id;
  return typeof sid === "string" && sid.trim() ? sid.trim() : null;
}
function installGalleyInject(ctx, injectDeps = {}) {
  if (typeof ctx.on !== "function") {
    ctx.logger?.(PLUGIN)?.warn?.("ctx.on unavailable \u2014 skipping agent/pre-step galley inject");
    return () => {
    };
  }
  const bySession = /* @__PURE__ */ new WeakMap();
  const proofMiniCache = /* @__PURE__ */ new Map();
  const registry = injectDeps.registry ?? defaultGalleyRegistry;
  const recordFailure = (session, state, error) => {
    if (state) {
      state.failed = true;
    } else {
      bySession.set(session, {
        lastPacketId: null,
        revsByPacket: /* @__PURE__ */ new Map(),
        globalMaxRev: 0,
        snapshotsByPacket: /* @__PURE__ */ new Map(),
        failed: true
      });
    }
    try {
      ctx.logger?.(PLUGIN)?.warn?.(
        "galley pre-step inject skipped: %s",
        error instanceof Error ? error.message : String(error)
      );
    } catch {
    }
  };
  const resolveForCwd = async (cwd) => {
    if (injectDeps.getDepsForCwd) {
      const r = await injectDeps.getDepsForCwd(cwd);
      return { store: r.deps.store, root: r.root, cwd: r.cwd, deps: r.deps };
    }
    const { store, root, cwd: resolved } = getStoreForCwd(cwd);
    return { store, root, cwd: resolved };
  };
  const getProofMinis = async (root, packet, deps) => {
    if (!deps?.render) return void 0;
    const cacheKey = `${root}::${packet.id}`;
    const cached = proofMiniCache.get(cacheKey);
    if (cached && cached.rev === packet.rev) return cached.proofs;
    const proofs = {};
    const assetBytes = assetBytesForPacket(deps, packet);
    for (const sid of packet.sheetOrder) {
      const sh = packet.sheets[sid];
      if (!sh) continue;
      try {
        const sr = await deps.render(sh, packet, assetBytes);
        proofs[sid] = {
          pages: sr.pages,
          overflowLinesOnLastPage: sr.overflowLinesOnLastPage
        };
      } catch {
        proofs[sid] = null;
      }
    }
    proofMiniCache.set(cacheKey, { rev: packet.rev, proofs });
    return proofs;
  };
  const sub = ctx.on(
    "agent/pre-step",
    async (args, next) => {
      const decision = await next();
      if (decision.kind !== "enter" || decision.messages.length === 0) return decision;
      const session = args.agent?.session;
      if (!session) return decision;
      let state = bySession.get(session);
      if (state?.failed) return decision;
      try {
        const cwd = session.header?.cwd;
        if (typeof cwd !== "string" || !cwd.trim()) {
          return decision;
        }
        if (!state) {
          const resumed = scanResumedGalleyState(session);
          state = {
            lastPacketId: resumed.lastPacketId,
            revsByPacket: resumed.revsByPacket,
            globalMaxRev: resumed.globalMaxRev,
            snapshotsByPacket: /* @__PURE__ */ new Map(),
            failed: false
          };
          bySession.set(session, state);
        }
        const { store, root, cwd: resolvedCwd, deps } = await resolveForCwd(cwd);
        const sessionId = sessionIdOf(session);
        let activeId;
        if (sessionId) {
          const pinnedId = getSessionActivePacket(root, sessionId);
          const resumedId = !pinnedId && state.lastPacketId && store.load(state.lastPacketId) ? state.lastPacketId : null;
          activeId = pinnedId && store.load(pinnedId) ? pinnedId : resumedId;
        } else {
          activeId = store.getActivePacket();
        }
        if (!activeId) {
          return decision;
        }
        const packet = store.load(activeId);
        if (!packet) return decision;
        const prevPacketRev = state.revsByPacket.get(packet.id) ?? (state.lastPacketId === null ? state.globalMaxRev : 0);
        const switchedPacket = state.lastPacketId !== null && state.lastPacketId !== packet.id;
        if (!switchedPacket && packet.rev <= prevPacketRev) {
          return decision;
        }
        let prevBlocks = state.snapshotsByPacket.get(packet.id) ?? null;
        if (!prevBlocks && prevPacketRev > 0) {
          const snap = store.snapshotAtRev(packet.id, prevPacketRev);
          if (snap) prevBlocks = snapshotBlocks(snap);
        }
        const proofs = await getProofMinis(root, packet, deps);
        const proposals = store.listProposals(packet.id);
        const annotations = store.listAnnotations(packet.id);
        const recentJournal = store.listJournal(packet.id);
        const preflight = registry.runPreflight(packet, proofs, resolvedCwd);
        const text = formatGalleyDelta({
          packet,
          prevRev: switchedPacket ? 0 : prevPacketRev,
          prevBlocks,
          proofs,
          proposals,
          annotations,
          recentJournal,
          preflight
        });
        const message = createGalleyUserMessage(
          [{ type: "text", text }],
          {
            kind: "dsh-galley",
            form: "galley-delta",
            version: 1,
            packetId: packet.id,
            rev: packet.rev
          }
        );
        const lastClaimedIndex = decision.messages.findLastIndex((m) => args.messages.includes(m));
        const anchor = lastClaimedIndex < 0 ? 0 : lastClaimedIndex + 1;
        const messages = decision.messages.slice();
        messages.splice(anchor, 0, message);
        state.lastPacketId = packet.id;
        state.revsByPacket.set(packet.id, packet.rev);
        if (packet.rev > state.globalMaxRev) state.globalMaxRev = packet.rev;
        state.snapshotsByPacket.set(packet.id, snapshotBlocks(packet));
        return { ...decision, messages };
      } catch (error) {
        recordFailure(session, state, error);
        return decision;
      }
    }
  );
  return () => {
    if (typeof sub === "function") sub();
    else if (sub && typeof sub.dispose === "function") sub.dispose();
  };
}

// src/host/routes.ts
function safeWrap(ctx, dispatch) {
  return (req, res) => {
    dispatch(req, res).catch((error) => {
      const msg = error instanceof Error ? error.message : String(error);
      ctx.logger?.(PLUGIN)?.error?.("galley route handler error: %s", msg);
      try {
        if (!res.headersSent) {
          res.writeHead(500, { "content-type": "application/json", "cache-control": "no-store" });
          res.end(JSON.stringify({ ok: false, code: "GALLEY_EXPORT_FAILED", message: msg, fields: {} }));
        }
      } catch {
      }
    });
  };
}
function registerGalleyRoutes(ctx, deps) {
  const dispatch = createGalleyHttpDispatcher(deps);
  const handler = safeWrap(ctx, dispatch);
  const unregisterState = ctx.webServer.register({
    kind: "exact",
    path: STATE_ROUTE,
    handler
  });
  ctx.effect(() => unregisterState, "galley: /api/galley/state route");
  const unregisterEdit = ctx.webServer.register({
    kind: "exact",
    path: EDIT_ROUTE,
    handler
  });
  ctx.effect(() => unregisterEdit, "galley: /api/galley/edit route");
  const unregisterExport = ctx.webServer.register({
    kind: "exact",
    path: EXPORT_ROUTE,
    handler
  });
  ctx.effect(() => unregisterExport, "galley: /api/galley/export route");
  const unregisterDownload = ctx.webServer.register({
    kind: "exact",
    path: DOWNLOAD_ROUTE,
    handler
  });
  ctx.effect(() => unregisterDownload, "galley: /api/galley/download route");
  const unregisterProposal = ctx.webServer.register({
    kind: "prefix",
    path: PROPOSAL_ROUTE_PREFIX,
    handler
  });
  ctx.effect(() => unregisterProposal, "galley: /api/galley/proposal prefix route");
}

// src/host/index.ts
var name = PLUGIN;
var inject = ["tools"];
var SAMPLE_BLOCKS = [
  { id: "b1", kind: "header", text: "Galley Workbench \xB7 Typesetting Probe" },
  { id: "b2", kind: "heading", level: 1, text: "Galley Proof" },
  {
    id: "b3",
    kind: "prose",
    text: 'Hello from the native Typst arm. This paragraph contains markup metacharacters that must stay inert: # $ [ ] { } _ ^ | and a quote "here" plus a backslash here.'
  },
  { id: "b4", kind: "task", text: "Task: prove the dual face loads." },
  { id: "b5", kind: "answer", text: "Answer: the host compiled and the pane rendered the SVG." }
];
var nativeCompilerPromise = null;
function renderTypstNative(source) {
  const t0 = Date.now();
  if (!nativeCompilerPromise) {
    nativeCompilerPromise = import("@myriaddreamin/typst-ts-node-compiler");
  }
  return nativeCompilerPromise.then((mod) => {
    const { NodeCompiler } = mod;
    const fontBlobs = loadBundledFontBlobs();
    const c = NodeCompiler.create(fontBlobs.length > 0 ? { fontArgs: [{ fontBlobs }] } : void 0);
    const r = c.compile({ mainFileContent: source });
    if (r.hasError()) {
      const d = r.takeDiagnostics();
      const msg = (d?.shortDiagnostics ?? []).map((x) => x.message).join(" | ");
      throw new Error(`GALLEY_TYPST_COMPILE_ERROR: ${msg || "unknown"}`);
    }
    const pdf = c.pdf(r.result);
    const svg = c.svg(r.result);
    return {
      ok: true,
      arm: "native",
      typst: "0.14.2",
      pages: r.result.numOfPages,
      pdfBytes: pdf.length,
      svgBytes: typeof svg === "string" ? svg.length : svg.length,
      ms: Date.now() - t0
    };
  });
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}
function toolErrorResult(error) {
  return { ok: false, error: errorMessage(error) };
}
function renderJson(_args, value) {
  if (value && typeof value === "object" && !Array.isArray(value) && "bytes" in value) {
    const { bytes: _omit, ...compact } = value;
    return [{ type: "text", text: JSON.stringify(compact, null, 2) }];
  }
  return [{ type: "text", text: JSON.stringify(value, null, 2) }];
}
function sessionIdOf2(exec) {
  const sid = exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id;
  return typeof sid === "string" && sid.trim() ? sid.trim() : null;
}
function extractSessionTitleFromExec(exec) {
  const session = exec?.agent?.session;
  if (!session) return null;
  if (typeof session.eventAt === "function") {
    let maxKnownSeq = -1;
    if (session.surface?.nodes) {
      try {
        for (const seq of session.surface.nodes) {
          if (typeof seq === "number" && seq > maxKnownSeq) maxKnownSeq = seq;
        }
      } catch {
      }
    }
    const probeCap = Math.min(4096, Math.max(128, maxKnownSeq + 256));
    let upper = Math.max(0, maxKnownSeq);
    let consecutiveMisses = 0;
    for (let s = upper + 1; s <= probeCap; s++) {
      if (session.eventAt(s) !== void 0) {
        upper = s;
        consecutiveMisses = 0;
      } else {
        consecutiveMisses += 1;
        if (consecutiveMisses >= 64) break;
      }
    }
    for (let s = upper; s >= 0; s--) {
      const ev = session.eventAt(s);
      if (ev?.type !== "session/title" || !ev.data || typeof ev.data !== "object") continue;
      const data = ev.data;
      if (typeof data.title === "string" && data.title.trim()) {
        return {
          title: data.title.trim(),
          isFallback: data.source?.kind === "fallback"
        };
      }
    }
  }
  const directTitle = typeof session.title === "string" && session.title.trim() || typeof session.header?.title === "string" && session.header.title.trim() || "";
  if (directTitle) {
    return { title: directTitle, isFallback: false };
  }
  return null;
}
var armPromise = null;
function getArm() {
  if (!armPromise) armPromise = createPrimaryArm().then((r) => r.arm);
  return armPromise;
}
async function getDepsForCwd(cwdParam) {
  const arm = await getArm();
  const { store, root, cwd } = getStoreForCwd(cwdParam);
  return {
    root,
    cwd,
    deps: {
      store,
      cwd,
      registry: defaultGalleyRegistry,
      render: (sheet, packet, assetBytes) => arm.render(sheet, packet, assetBytes)
    }
  };
}
async function getToolContext(args, exec) {
  const explicitCwd = typeof args.cwd === "string" ? args.cwd : void 0;
  const sessionCwd = exec?.agent?.session?.header?.cwd;
  const resolved = resolveGalleyCwd(explicitCwd, sessionCwd);
  const { deps, root } = await getDepsForCwd(resolved);
  const sessionId = sessionIdOf2(exec);
  if (sessionId) deps.sessionId = sessionId;
  let effectivePacketId = typeof args.packetId === "string" ? args.packetId : void 0;
  let unpinnedSession = false;
  if (effectivePacketId === void 0 && sessionId) {
    const pinned = getSessionActivePacket(root, sessionId);
    if (pinned && deps.store.load(pinned)) {
      effectivePacketId = pinned;
    } else {
      unpinnedSession = true;
    }
  }
  return { deps, root, sessionId, effectivePacketId, unpinnedSession };
}
function unpinnedSessionFailure() {
  return {
    ok: false,
    code: Err.NO_ACTIVE_PACKET,
    message: "no active packet bound to this session (call galley_open first)"
  };
}
var PROVENANCE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  description: 'Optional source-grounding metadata (`{ sourceId, quoteSha256?, citation?, locator?, mode? }`). Set `mode: "adapted"` for paraphrased/simplified quotes (bypasses strict verbatim body enforcement; citation renders as "Adapted from:" / "Vereinfacht nach:").',
  properties: {
    sourceId: { type: "string" },
    quoteSha256: { type: "string" },
    citation: { type: "string" },
    locator: { type: "string" },
    mode: { type: "string", enum: ["verbatim", "adapted"] }
  },
  required: ["sourceId"]
};
var INLINE_BODY_SCHEMA = {
  oneOf: [
    { type: "string" },
    { type: "array", items: { type: "object", additionalProperties: true } }
  ]
};
var BLOCK_SCHEMA = {
  type: "object",
  additionalProperties: true,
  description: 'Block object (`{ type: "header"|"heading"|"prose"|"source_text"|"task"|"table"|"callout"|"answer"|"figure", body?, title?, fields?, level?, numbered?, tone?, lineNumbers?, headers?, rows?, colWidths?, pageBreakBefore?, dependsOn?, provenance?, slot? }`). Keys may appear in any order.'
};
var PATCH_SCHEMA = {
  type: "object",
  additionalProperties: true,
  description: "patch: fields to update (`{ body?, title?, fields?, level?, numbered?, tone?, lineNumbers?, headers?, rows?, colWidths?, pageBreakBefore?, dependsOn?, provenance?, slot? }` \u2014 pass `provenance: null`, `slot: null`, or `pageBreakBefore: null` to clear/reset). Keys may appear in any order."
};
var BATCH_OP_ITEM_SCHEMA = {
  type: "object",
  additionalProperties: true,
  description: 'Batch item (`{ op: "insert" | "patch" | "move" | "remove", sheetId?, block?, blockId?, patch?, beforeId?, afterId?, toSheetId?, toBeforeId?, toAfterId?, baseHash? }`).'
};
function registerGalleyTools(ctx) {
  const tools = ctx.tools;
  const disposers = [];
  const register = (def) => {
    try {
      disposers.push(tools.register(def));
    } catch (error) {
      ctx.logger?.(PLUGIN)?.warn?.("tool registration failed: %s", errorMessage(error));
    }
  };
  const toolOutput = {
    schema: { type: "object" },
    render: renderJson
  };
  register({
    name: "galley_open",
    description: "Open (create) a new galley packet or switch to an existing packet via `id`. It becomes the active packet and returns a compact receipt (packetId, rev, per-sheet block outlines, per-sheet proofs) \u2014 never the full block bodies.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        id: {
          type: "string",
          description: "Switch active packet to an existing packetId (exclusive with create fields, except optional `colophon` update)."
        },
        template: {
          type: "string",
          description: 'Built-in ("worksheet" | "rfc" | "generic") or domain-plugin / workspace template id.'
        },
        title: { type: "string" },
        locale: {
          type: "string",
          enum: ["en", "de"],
          description: 'Optional document print label locale ("en" default; "de" for German print labels).'
        },
        colophon: {
          oneOf: [{ type: "boolean" }, { type: "string" }, { type: "null" }],
          description: 'Optional bottom-margin footer disclosure. Agent opens default to `"eu-ai-draft"` (AI draft pending educator review); `"eu-ai-reviewed"` is reserved for human Setzerei UI sign-off and is coerced to `"eu-ai-draft"` on agent origin. Also accepts `true` (generic colophon), `false`/`null` (disable), or a custom string.'
        },
        orientation: { type: "string", enum: ["portrait", "landscape"] },
        targetPages: { type: "integer" },
        blocks: {
          type: "array",
          description: "Initial blocks on sheet s1 (type + body + optional fields/slot/level/provenance).",
          items: BLOCK_SCHEMA
        },
        assets: {
          type: "array",
          description: "Assets to stage for this packet (workspace or Fundus blob path, or metadata placeholder). Max 20.",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              id: { type: "string" },
              path: { type: "string" },
              mimeType: { type: "string" },
              size: { type: "integer" }
            },
            required: ["id", "path", "mimeType"]
          }
        }
      }
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, root, sessionId } = await getToolContext(args, exec);
        const a = args.id !== void 0 ? args : { ...args, origin: "agent" };
        const res = await galleyOpen(deps, a);
        if (res.ok && sessionId) {
          setSessionActivePacket(root, sessionId, res.packetId);
        }
        return res;
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  register({
    name: "galley_status",
    description: "Report a packet\u2019s current revision, block outlines (never full bodies), pending proposals, unresolved annotations, attributed recentChanges journal, preflight warnings, and per-sheet proofs (incl. sheetId & targetPagesMet). Never inspect or edit `.dsh/galley/*` files directly via filesystem tools.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        packetId: { type: "string", description: "Omit to use the active packet." },
        sheetId: { type: "string" }
      }
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, effectivePacketId, unpinnedSession } = await getToolContext(args, exec);
        if (unpinnedSession) return unpinnedSessionFailure();
        const a = effectivePacketId !== void 0 ? { ...args, packetId: effectivePacketId } : args;
        return await galleyStatus(deps, a);
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  register({
    name: "galley_read_block",
    description: "Read one or more blocks with their plain/markup `bodyText`, neighbors, dependency edges, dependents, and annotations. Pass blockId for a single block or blockIds (array) for a batch. Omit packetId to use the active packet.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        packetId: { type: "string", description: "Omit to use the active packet." },
        blockId: { type: "string" },
        blockIds: { type: "array", items: { type: "string" }, description: "Batch: several block ids at once." }
      }
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, effectivePacketId, unpinnedSession } = await getToolContext(args, exec);
        if (unpinnedSession) return unpinnedSessionFailure();
        const a = effectivePacketId !== void 0 ? { ...args, packetId: effectivePacketId } : args;
        return await galleyReadBlock(deps, a);
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  register({
    name: "galley_edit_block",
    description: `The single writer for blocks, sheets, AND packet metadata (never edit \`.dsh/galley/*\` files directly). Block ops: \`insert\` | \`patch\` | \`move\` | \`remove\` | \`batch\` (prefer \`op: "batch"\` with \`ops\` up to ${MAX_BATCH_OPS} items to apply multi-block edits in one atomic revision). Sheet ops: \`sheet-add\` | \`sheet-update\` | \`sheet-remove\`. Packet op: \`packet-update\` (\`colophon\`, \`title\`, \`locale\`). Agent edits default colophon to \`"eu-ai-draft"\`; \`"eu-ai-reviewed"\` is reserved for human Setzerei UI sign-off (agent-requested reviewed is coerced to draft). Conventions: (1) On multi-sheet packets, \`insert\` REQUIRES \`sheetId\` (or \`beforeId\`/\`afterId\`); omitting \`beforeId\`/\`afterId\` appends to the end of \`sheetId\`. (2) \`task\` auto-prepends "Task N" (or "Aufgabe N" when packet locale is "de") unless \`body\` already starts with a numbered prefix. (3) \`dependsOn: ["b2"]\` accepts block ID strings on both \`insert\` and \`patch\` (auto-snapshots \`sinceHash\`). (4) \`table\` accepts 2D strings with mini-markup (\`headers: ["Col A","Col B"]\`, \`rows: [["1", "**Bold**"]]\`) + optional \`colWidths\` (\`["20%","80%"]\`). (5) \`header.fields\`: accepts \`{ title, subtitle, subject, meta, date, name }\` (or \`{ titel, untertitel, fach, klasse, datum, name }\`); \`fields.title\` is required on \`header\` insert (\`name: ""\` renders a blank fill-in line; omit \`name\` when not needed); \`heading\` also accepts \`{ type: "heading", title: "\u2026" }\` as a shorthand for \`body\` when body is empty. (6) Block types (\`8\`): \`header | heading | prose | source_text | task | table | callout | answer\` (\`prose\` is unnumbered text/lead-in; \`callout\` renders an \`info | hint | warning\` box with optional \`title\` + \`body\` \u2014 aliases \`merksatz\u2192info\`, \`tip\u2192hint\`, \`danger\u2192warning\` canonicalize on save; \`pageBreakBefore: true\` on any block starts a new page cleanly before that block without manual height-guessing; \`op: "batch"\` accepts only block ops \`insert | patch | move | remove\`; staged images/plates attach via \`slot: { mode: "media-below" | "media-right" | "media-left", asset: { id, path, alt } }\`, and \`patch: { slot: null }\` resets to \`{ mode: "full" }\`). Inline \`$...$\` uses Typst math (\`eta\`, \`dot\`, \`frac(a, b)\`, \`P_("ein")\`; common LaTeX incl. \`\\stackrel\`/\`\\overset\`/\`\\longrightarrow\` is auto-normalized), and \`source_text.body\` must contain only the verbatim quote when \`provenance\` is set (prefer \`provenance: { passageId: "pas-..." }\` to auto-hydrate exact Fundus verbatim text & hash without manual transcription) unless \`provenance.mode\` is \`"adapted"\` (paraphrase / "Adapted from:" / "Vereinfacht nach:").`,
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        packetId: { type: "string", description: "Omit to use the session-sticky active packet." },
        sheetId: {
          type: "string",
          description: "Target sheet (`s1`, `s2`, \u2026). Required on `insert` for multi-sheet packets (unless `beforeId`/`afterId` is given) and on `sheet-remove` / multi-sheet `sheet-update`. Auto-resolved from `blockId` on `patch`/`move`/`remove`."
        },
        op: {
          type: "string",
          enum: [
            "insert",
            "patch",
            "move",
            "remove",
            "batch",
            "sheet-add",
            "sheet-update",
            "sheet-remove",
            "packet-update"
          ]
        },
        ops: {
          oneOf: [
            {
              type: "array",
              minItems: 1,
              maxItems: MAX_BATCH_OPS,
              items: BATCH_OP_ITEM_SCHEMA
            },
            {
              type: "string",
              description: "JSON-serialized array fallback for batch ops."
            }
          ],
          description: `batch: 1..${MAX_BATCH_OPS} block operations (\`{ op: "insert" | "patch" | "move" | "remove", sheetId?, block?, blockId?, patch?, beforeId?, afterId?, toSheetId?, toBeforeId?, toAfterId?, baseHash? }\`) applied in one atomic commit.`
        },
        beforeId: { type: "string", description: "insert: place before this block ID (omit `beforeId`/`afterId` to append to sheet end)." },
        afterId: { type: "string", description: "insert: place immediately after this block ID." },
        block: BLOCK_SCHEMA,
        blockId: { type: "string", description: "patch / move / remove: target block ID." },
        baseHash: { type: "string", description: "Optional optimistic-lock hash; checked when supplied." },
        patch: PATCH_SCHEMA,
        toSheetId: { type: "string", description: "move: target sheet ID for cross-sheet move." },
        toBeforeId: { type: "string", description: "move: place before this block ID." },
        toAfterId: { type: "string", description: "move: place after this block ID." },
        title: { type: "string", description: "sheet-add / sheet-update / packet-update: sheet or packet title." },
        locale: {
          type: "string",
          enum: ["en", "de"],
          description: 'packet-update: document print label locale ("en" | "de").'
        },
        colophon: {
          oneOf: [{ type: "boolean" }, { type: "string" }, { type: "null" }],
          description: 'packet-update: footer disclosure ("eu-ai-draft" | "eu-ai-reviewed" | true | false | null | custom string). Agent origin defaults/coerces to "eu-ai-draft"; "eu-ai-reviewed" is human Setzerei sign-off only.'
        },
        targetPages: {
          type: "integer",
          minimum: 0,
          description: "sheet-add / sheet-update: page budget (>= 1), or pass 0 to clear to unbounded."
        },
        orientation: {
          type: "string",
          enum: ["portrait", "landscape"],
          description: "sheet-add / sheet-update: page orientation."
        },
        paper: {
          type: "string",
          enum: ["a4", "letter"],
          description: "sheet-add / sheet-update: paper size."
        }
      },
      required: ["op"]
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, effectivePacketId, unpinnedSession } = await getToolContext(args, exec);
        if (unpinnedSession) return unpinnedSessionFailure();
        const a = {
          ...args,
          ...effectivePacketId !== void 0 ? { packetId: effectivePacketId } : {},
          origin: "agent"
        };
        return await galleyEditBlock(deps, a);
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  register({
    name: "galley_annotate",
    description: "Add / list / edit / remove / resolve / unresolve a non-printing margin note anchored to a block (shown in the Galley pane, never printed on the PDF). `edit` updates body/provenance in-place on annotationId (preserves id/blockId/createdAtRev); `remove` deletes annotationId.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        packetId: { type: "string", description: "Omit to use the active packet." },
        blockId: { type: "string" },
        action: { type: "string", enum: ["add", "list", "edit", "remove", "resolve", "unresolve"] },
        body: INLINE_BODY_SCHEMA,
        provenance: PROVENANCE_SCHEMA,
        annotationId: { type: "string" }
      },
      required: ["blockId", "action"]
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, effectivePacketId, unpinnedSession } = await getToolContext(args, exec);
        if (unpinnedSession) return unpinnedSessionFailure();
        const a = {
          ...args,
          ...effectivePacketId !== void 0 ? { packetId: effectivePacketId } : {},
          author: "agent"
        };
        return await galleyAnnotate(deps, a);
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  register({
    name: "galley_export",
    description: "Export sheets to pdf (via Typst arm), docx (deterministic OOXML Word document), or typ / md / tex (pure text), writing deliverables into <cwd>/galley-exports/ ready for `present`. The live Galley pane already previews every committed revision automatically; call `galley_export` ONLY when the user asks for final deliverable files (.pdf/.docx), not after every edit. Never export `.typ` just to inspect blocks \u2014 use `galley_status` / `galley_read_block` instead. Omit packetId to use the active packet.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        cwd: { type: "string", description: "Optional project working directory (defaults to session cwd)." },
        packetId: { type: "string", description: "Omit to use the active packet." },
        format: { type: "string", enum: ["typ", "md", "tex", "pdf", "docx"] },
        sheetId: { type: "string" },
        sheetIds: { type: "array", items: { type: "string" } }
      },
      required: ["format"]
    },
    output: toolOutput,
    async execute(args, exec) {
      try {
        const { deps, sessionId, effectivePacketId, unpinnedSession } = await getToolContext(args, exec);
        if (unpinnedSession) return unpinnedSessionFailure();
        const titleInfo = sessionId ? extractSessionTitleFromExec(exec) : null;
        const exportSubdir = sessionId ? deps.store.resolveSessionExportFolder(sessionId, titleInfo?.title ?? null, {
          isFallbackTitle: titleInfo?.isFallback
        }) ?? void 0 : void 0;
        const exportArgs = {
          ...args,
          ...effectivePacketId !== void 0 ? { packetId: effectivePacketId } : {},
          outDir: deps.cwd,
          ...exportSubdir ? { exportSubdir } : {},
          origin: "agent",
          force: false
        };
        const res = await galleyExport(deps, exportArgs);
        if (res.ok && "bytes" in res) {
          const { bytes: _omit, ...jsonSafe } = res;
          return jsonSafe;
        }
        return res;
      } catch (error) {
        return toolErrorResult(error);
      }
    }
  });
  return () => {
    for (const d of disposers) d();
  };
}
function registerHealthRoute(ctx) {
  const unregister = ctx.webServer.register({
    kind: "exact",
    path: HEALTH_ROUTE,
    handler: (req, res) => {
      if (req.method !== "GET") {
        send(res, 405, { ok: false, error: "method not allowed" });
        return;
      }
      renderTypstNative(renderTypstSource(SAMPLE_BLOCKS)).then((receipt) => {
        send(res, 200, {
          ok: true,
          name: PLUGIN,
          version: VERSION,
          arm: receipt.arm,
          typst: receipt.typst,
          sample: { pages: receipt.pages, pdfBytes: receipt.pdfBytes, svgBytes: receipt.svgBytes, ms: receipt.ms },
          time: (/* @__PURE__ */ new Date()).toISOString()
        });
      }).catch((error) => {
        send(res, 500, { ok: false, name: PLUGIN, version: VERSION, error: errorMessage(error) });
      });
    }
  });
  ctx.effect(() => unregister, "galley: /api/galley/health route");
}
function apply(ctx) {
  const emitGalleyAction = (ev) => {
    try {
      const emit = ctx.emit;
      if (typeof emit === "function") emit.call(ctx, "ivory:galley-action", ev);
    } catch {
    }
  };
  try {
    if (typeof ctx.provide === "function") {
      const withdraw = ctx.provide(
        "galley",
        defaultGalleyRegistry.toCordisService({ onGalleyAction: emitGalleyAction })
      );
      if (typeof withdraw === "function") {
        ctx.effect(() => withdraw, "galley: cordis service");
      }
    }
  } catch (error) {
    ctx.logger?.(PLUGIN)?.warn?.("galley service registration failed: %s", errorMessage(error));
  }
  try {
    const disposeTools = registerGalleyTools(ctx);
    ctx.effect(() => disposeTools, "galley: tools");
  } catch (error) {
    ctx.logger?.(PLUGIN)?.warn?.("tool registration failed (continuing without it): %s", errorMessage(error));
  }
  try {
    const disposeInject = installGalleyInject(ctx, { getDepsForCwd, registry: defaultGalleyRegistry });
    ctx.effect(() => disposeInject, "galley: pre-step inject");
  } catch (error) {
    ctx.logger?.(PLUGIN)?.warn?.("pre-step inject registration failed (continuing without it): %s", errorMessage(error));
  }
  ctx.inject(["regisseur"], (regCtx) => {
    try {
      const regisseur = regCtx.regisseur;
      if (regisseur && typeof regisseur.registerHousekeeper === "function") {
        const disposeHk = regisseur.registerHousekeeper(
          "galley",
          (cwd, opts) => defaultGalleyRegistry.runHousekeeping(cwd, opts)
        );
        regCtx.effect(() => disposeHk, "galley: regisseur housekeeper");
      }
    } catch (error) {
      regCtx.logger?.(PLUGIN)?.warn?.("regisseur housekeeper registration failed: %s", errorMessage(error));
    }
  });
  ctx.inject(["webServer"], (webCtx) => {
    try {
      registerHealthRoute(webCtx);
      registerGalleyRoutes(webCtx, {
        getDepsForCwd,
        registry: defaultGalleyRegistry,
        onGalleyAction: emitGalleyAction
      });
    } catch (error) {
      webCtx.logger?.(PLUGIN)?.error?.("route registration failed: %s", errorMessage(error));
    }
  });
}
export {
  BUNDLED_FONT_FILES,
  CliArm,
  DOWNLOAD_ROUTE,
  EDIT_ROUTE,
  EXPORT_ROUTE,
  GalleyServiceRegistry,
  HEALTH_ROUTE,
  MAX_BATCH_OPS,
  MAX_INJECT_CHARS,
  NativeArm,
  PLUGIN,
  PROPOSAL_ROUTE_PREFIX,
  STATE_ROUTE,
  VERSION,
  WasmArm,
  apply,
  createArm,
  createGalleyUserMessage,
  createPrimaryArm,
  defaultGalleyRegistry,
  estimateTokens,
  formatGalleyDelta,
  getSessionActivePacket,
  inject,
  installGalleyInject,
  loadBundledFontBlobs,
  name,
  registerGalleyTools,
  renderTypstNative,
  resolveBundledFontsDir,
  scanResumedGalleyState,
  setSessionActivePacket
};
//# sourceMappingURL=index.js.map
