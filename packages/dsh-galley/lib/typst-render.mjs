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
    const nonEmpty = groups.filter((g) => g.length > 0);
    if (nonEmpty.length > 0) return nonEmpty.map((g) => inlineToContent(g));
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
  const g = sheet.geometry;
  const m = g.margin;
  const isLandscape = g.orientation === "landscape";
  const typstLang = getGalleyStrings(locale).print.typstLang;
  const L = [];
  L.push(
    `// galley preamble \u2014 sheet ${sheet.id} "${sheet.title}" (${g.paper}${isLandscape ? " landscape" : ""}, margins ${m.top}/${m.right}/${m.bottom}/${m.left} cm)`
  );
  const flippedArg = isLandscape ? ", flipped: true" : "";
  const footerArg = colophonText ? `, footer: align(left)[#text(size: 7.5pt, fill: rgb(138, 131, 121), ${typString(colophonText)})]` : "";
  L.push(
    `#set page(paper: ${typString(g.paper)}${flippedArg}, margin: (top: ${m.top}cm, bottom: ${m.bottom}cm, left: ${m.left}cm, right: ${m.right}cm)${footerArg})`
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
function parseSvgPositions(svg) {
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)\/?>/g;
  const stack = [];
  const textYs = [];
  const shapes = [];
  let m;
  while ((m = re.exec(svg)) !== null) {
    const closing = m[1] === "/";
    const name = m[2];
    const attrs = m[3] || "";
    const selfClose = /\/\s*>/.test(attrs.trimEnd());
    if (closing) {
      stack.pop();
      continue;
    }
    let x = 0;
    let y = 0;
    let sx = 1;
    let sy = 1;
    const tr = attrs.match(/transform="([^"]*)"/);
    if (tr) {
      const t = tr[1].match(/translate\(([-\d.]+)[,\s]+([-\d.]+)\)/);
      const sc = tr[1].match(/scale\(([-\d.]+)[,\s]+([-\d.]+)\)/);
      if (t) {
        x = +t[1];
        y = +t[2];
      }
      if (sc) {
        sx = +sc[1];
        sy = +sc[2];
      }
    }
    const p = stack[stack.length - 1];
    const ax = (p ? p.ax : 0) + (p ? p.sx : 1) * x;
    const ay = (p ? p.ay : 0) + (p ? p.sy : 1) * y;
    if (name === "g" && /class="typst-text"/.test(attrs)) {
      textYs.push(Math.round(ay * 100) / 100);
    } else if (name === "path" && /class="typst-shape"/.test(attrs)) {
      const fill = attrs.match(/fill="([^"]+)"/);
      if (fill) shapes.push({ hex: fill[1], ay: Math.round(ay * 100) / 100 });
    }
    if (!selfClose) stack.push({ ax, ay, sx, sy });
  }
  return { textYs, shapes };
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
    const name = m[2];
    const attrs = m[3] || "";
    const selfClose = /\/\s*>$/.test(m[0]);
    if (closing) {
      if (name === "g") stack.pop();
      continue;
    }
    let y = 0;
    let sy = 1;
    const isPageRoot = name === "g" && /\bclass="typst-page"/.test(attrs);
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
    if (name === "g") {
      if (/\bclass="typst-text"/.test(attrs)) {
        if (maxBodyYPt === void 0 || roundedY <= maxBodyYPt + 3) {
          textYs.push(roundedY);
          if (roundedY > maxContentYPt) maxContentYPt = roundedY;
        }
      }
      if (!selfClose) {
        stack.push({ ay, sy: curSy });
      }
    } else if (name === "image") {
      const hm = attrs.match(/\bheight="([\d.]+)"/);
      const imgBottom = roundedY + (hm ? Math.abs(curSy) * Number(hm[1]) : 0);
      if ((maxBodyYPt === void 0 || imgBottom <= maxBodyYPt + 6) && imgBottom > maxContentYPt) {
        maxContentYPt = Math.round(imgBottom * 100) / 100;
      }
    } else if (name === "path" && /\bclass="typst-shape"/.test(attrs)) {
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
export {
  PAPER_PT,
  PT_PER_CM,
  anchorHexFor,
  blockToTypst,
  blockTypst,
  clusterLines,
  compileSheet,
  deriveHitBands,
  deriveReceipt,
  mapDiagnosticsToBlocks,
  markerComment,
  normalizeMathForTypst,
  parseCliDiagnostics,
  parseSvgPages,
  parseSvgPositions,
  renderTypstSource,
  splitSvgPages,
  typString,
  typstStringLiteral
};
//# sourceMappingURL=typst-render.mjs.map
