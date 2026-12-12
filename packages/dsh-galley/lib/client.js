window.__ModuleLoader__.load({ id: "dsh-galley", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-galley";
var HEALTH_ROUTE = "/api/galley/health";
var STATE_ROUTE = "/api/galley/state";
var EDIT_ROUTE = "/api/galley/edit";
var EXPORT_ROUTE = "/api/galley/export";
var DOWNLOAD_ROUTE = "/api/galley/download";
var PROPOSAL_ROUTE_PREFIX = "/api/galley/proposal";
var TAB_ID = "galley";
var TAB_KIND = "galley";
var TAB_TITLE = "Galley";

// src/client/GalleyBody.tsx
var import_react5 = require("react");

// src/client/BlockTray.tsx
var import_react2 = require("react");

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
function getGalleyStrings(locale) {
  if (locale === "de") return GALLEY_I18N.de;
  return GALLEY_I18N.en;
}

// src/client/BlockEditor.tsx
var import_react = require("react");

// src/client/paneModel.ts
var WIDE_PANE_MIN_PX = 480;
var POLL_IDLE_MS = 2e3;
var POLL_POST_MUTATION_MS = 1e3;
var POLL_CATCHUP_MS = 150;
var POLL_HIDDEN_MS = 1e4;
var POLL_RETRY_MS = 2e3;
function computePaneMode(widthPx, override) {
  if (override === "wide") return "wide";
  if (override === "narrow") return "narrow";
  return widthPx >= WIDE_PANE_MIN_PX ? "wide" : "narrow";
}
function nextPollDelayMs(opts) {
  if (opts.hidden) return POLL_HIDDEN_MS;
  if (opts.hadError) return POLL_RETRY_MS;
  if (opts.revAdvanced) return POLL_CATCHUP_MS;
  if (opts.postMutation) return POLL_POST_MUTATION_MS;
  return POLL_IDLE_MS;
}
function withCwdQuery(path, cwd, sessionId) {
  const params = [];
  const trimmedCwd = cwd?.trim();
  if (trimmedCwd) params.push(`cwd=${encodeURIComponent(trimmedCwd)}`);
  const trimmedSid = sessionId?.trim();
  if (trimmedSid) params.push(`sessionId=${encodeURIComponent(trimmedSid)}`);
  if (params.length === 0) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${params.join("&")}`;
}
function shortCwdLabel(cwd) {
  const parts = cwd.split("/").filter(Boolean);
  if (parts.length <= 2) return cwd.startsWith("/") ? cwd : parts.join("/");
  return `\u2026/${parts.slice(-2).join("/")}`;
}
function decodeSvgDataUri(uriOrSvg) {
  if (!uriOrSvg) return "";
  const trimmed = uriOrSvg.trim();
  if (trimmed.startsWith("<svg")) return trimmed;
  const prefix = "data:image/svg+xml;base64,";
  if (trimmed.startsWith(prefix)) {
    const b64 = trimmed.slice(prefix.length);
    if (typeof globalThis.atob === "function") {
      const bin = globalThis.atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder("utf-8").decode(bytes);
    }
    return Buffer.from(b64, "base64").toString("utf8");
  }
  return "";
}
function formatOverflowBanner(overflowLines, targetPages, locale) {
  if (!overflowLines || overflowLines <= 0) return null;
  const ui = getGalleyStrings(locale).ui;
  if (targetPages && targetPages > 0) {
    return ui.overflowOverTarget(overflowLines, targetPages);
  }
  return ui.overflowGeneric(overflowLines);
}
function plainInlineText(inlines) {
  if (!inlines || inlines.length === 0) return "";
  return inlines.map((n) => {
    switch (n.t) {
      case "text":
      case "code":
      case "math":
        return n.v;
      case "strong":
      case "emph":
        return plainInlineText(n.c);
      case "cloze":
        return `[${n.hint ?? "___"}]`;
      case "newline":
        return " ";
      default:
        return "";
    }
  }).join("");
}
function flattenBlockPreview(block, maxChars = 60) {
  if (block.type === "header") {
    const f = block.fields ?? {};
    const joined = [f.titel, f.subtitle, f.fach, f.klasse, f.datum].filter(Boolean).join(" \xB7 ");
    return (joined || "Header").slice(0, maxChars);
  }
  if (block.type === "table") {
    const head = (block.headers ?? []).map((c) => plainInlineText(c)).join(" | ");
    return (head || `${block.rows?.length ?? 0} rows`).slice(0, maxChars);
  }
  const body = block.body;
  const raw = plainInlineText(body).replace(/\s+/g, " ").trim();
  return raw.slice(0, maxChars);
}
function createStarterBlockPayload(type) {
  switch (type) {
    case "header":
      return {
        type: "header",
        fields: { titel: "Document", fach: "", klasse: "", datum: "", name: "" }
      };
    case "heading":
      return {
        type: "heading",
        level: 2,
        numbered: false,
        body: [{ t: "text", v: "Section" }]
      };
    case "prose":
      return {
        type: "prose",
        body: [{ t: "text", v: "New paragraph." }]
      };
    case "source_text":
      return {
        type: "source_text",
        title: "Source Excerpt",
        lineNumbers: { every: 5, start: 1 },
        body: [{ t: "text", v: "First line of source text.\nSecond line." }]
      };
    case "task":
      return {
        type: "task",
        body: [{ t: "text", v: "Complete the following task." }]
      };
    case "table":
      return {
        type: "table",
        headers: [[{ t: "text", v: "Column 1" }], [{ t: "text", v: "Column 2" }]],
        rows: [[[{ t: "text", v: "Item" }], [{ t: "text", v: "Description" }]]]
      };
    case "callout":
      return {
        type: "callout",
        tone: "info",
        body: [{ t: "text", v: "Important note." }]
      };
    case "answer":
      return {
        type: "answer",
        body: [{ t: "text", v: "Expected answer." }]
      };
  }
}
function blockToDraftBuffer(block) {
  const base = {
    blockId: block.id,
    blockType: block.type,
    baseHash: block.hash,
    dirty: false,
    conflict: false,
    markup: "",
    headerFields: { titel: "", subtitle: "", fach: "", klasse: "", datum: "", name: "" },
    headerUsesNeutralMeta: false,
    headerShowNameLine: true,
    headingLevel: 1,
    headingNumbered: false,
    sourceTitle: "",
    lineEvery: 0,
    lineStart: 1,
    calloutTone: "info",
    calloutTitle: "",
    tableHeaders: ["Column 1", "Column 2"],
    tableRows: [["", ""]],
    slot: block.slot ? JSON.parse(JSON.stringify(block.slot)) : { mode: "full" },
    pageBreakBefore: Boolean(block.pageBreakBefore),
    dependsOnIds: (block.dependsOn ?? []).map((d) => d.id)
  };
  switch (block.type) {
    case "header":
      base.headerUsesNeutralMeta = !block.fields?.klasse && Boolean(block.fields?.meta);
      base.headerFields = {
        titel: block.fields?.titel ?? "",
        subtitle: block.fields?.subtitle ?? "",
        fach: block.fields?.fach ?? "",
        klasse: block.fields?.klasse ?? block.fields?.meta ?? "",
        datum: block.fields?.datum ?? "",
        name: block.fields?.name ?? ""
      };
      base.headerShowNameLine = block.fields?.name !== void 0;
      break;
    case "heading":
      base.headingLevel = block.level ?? 1;
      base.headingNumbered = Boolean(block.numbered);
      base.markup = serializeInlines(block.body);
      break;
    case "source_text":
      base.sourceTitle = block.title ?? "";
      base.lineEvery = block.lineNumbers?.every ?? 0;
      base.lineStart = block.lineNumbers?.start ?? 1;
      base.markup = serializeInlines(block.body);
      break;
    case "callout":
      base.calloutTone = block.tone ?? "info";
      base.calloutTitle = block.title ?? "";
      base.markup = serializeInlines(block.body);
      break;
    case "table":
      base.tableHeaders = block.headers && block.headers.length > 0 ? block.headers.map((c) => serializeInlines(c)) : ["Column 1"];
      base.tableRows = block.rows && block.rows.length > 0 ? block.rows.map((r) => r.map((c) => serializeInlines(c))) : [base.tableHeaders.map(() => "")];
      break;
    case "prose":
    case "task":
    case "answer":
      base.markup = serializeInlines(block.body);
      break;
  }
  return base;
}
function reconcileDraftBuffer(current, incoming) {
  if (!incoming) return null;
  if (!current || current.blockId !== incoming.id) {
    return blockToDraftBuffer(incoming);
  }
  if (!current.dirty) {
    return blockToDraftBuffer(incoming);
  }
  if (incoming.hash === current.baseHash) {
    return current.conflict ? { ...current, conflict: false, remoteHash: void 0 } : current;
  }
  return {
    ...current,
    conflict: true,
    remoteHash: incoming.hash
  };
}
function applyCommitOutcome(draft, outcome) {
  if (outcome.ok) {
    return { ...draft, dirty: false, conflict: false, remoteHash: void 0 };
  }
  if (outcome.status === 409) {
    return { ...draft, dirty: true, conflict: true };
  }
  return { ...draft, dirty: true };
}
function draftBufferToPatch(draft) {
  const patch = {};
  if (draft.blockType !== "header" && draft.blockType !== "heading") {
    patch.slot = draft.slot;
  }
  patch.pageBreakBefore = draft.pageBreakBefore ? true : null;
  patch.dependsOn = draft.dependsOnIds;
  switch (draft.blockType) {
    case "header": {
      const f = {
        titel: draft.headerFields.titel,
        fach: draft.headerFields.fach,
        datum: draft.headerFields.datum
      };
      if (draft.headerUsesNeutralMeta) {
        if (draft.headerFields.klasse.trim().length > 0) {
          f.meta = draft.headerFields.klasse;
        }
      } else {
        f.klasse = draft.headerFields.klasse;
      }
      if (draft.headerFields.subtitle.trim().length > 0) {
        f.subtitle = draft.headerFields.subtitle;
      }
      if (draft.headerShowNameLine) {
        f.name = draft.headerFields.name;
      }
      patch.fields = f;
      break;
    }
    case "heading":
      patch.level = draft.headingLevel;
      patch.numbered = draft.headingNumbered;
      patch.body = parseInlines(draft.markup);
      break;
    case "source_text":
      patch.title = draft.sourceTitle || void 0;
      patch.lineNumbers = draft.lineEvery > 0 ? { every: Math.max(1, Math.floor(draft.lineEvery)), start: Math.max(1, Math.floor(draft.lineStart || 1)) } : void 0;
      patch.body = parseInlines(draft.markup);
      break;
    case "callout":
      patch.tone = draft.calloutTone;
      patch.title = draft.calloutTitle.trim() || null;
      patch.body = parseInlines(draft.markup);
      break;
    case "table":
      patch.headers = draft.tableHeaders.map((h) => parseInlines(h));
      patch.rows = draft.tableRows.map((row) => row.map((cell) => parseInlines(cell)));
      break;
    case "prose":
    case "task":
    case "answer":
      patch.body = parseInlines(draft.markup);
      break;
  }
  return patch;
}
function hitBandToPercentRect(band, pageHeightPt) {
  const h = pageHeightPt > 0 ? pageHeightPt : 841.89;
  const rawTop = Math.max(0, Math.min(100, band.yTopPt / h * 100));
  const rawBottom = Math.max(rawTop + 1.2, Math.min(100, band.yBottomPt / h * 100));
  return {
    topPct: Math.round(rawTop * 100) / 100,
    heightPct: Math.round(Math.max(1.2, rawBottom - rawTop) * 100) / 100
  };
}
var PAPER_ZOOM_PRESETS = [75, 100, 125, 150, 175, 200];
function stepPaperZoom(current, direction) {
  if (current === "fit") return direction > 0 ? 100 : 75;
  const idx = PAPER_ZOOM_PRESETS.indexOf(current);
  if (idx < 0) return current;
  const next = PAPER_ZOOM_PRESETS[idx + direction];
  return next ?? current;
}
function paperZoomFromWheelDelta(current, deltaY) {
  if (deltaY === 0) return current;
  return stepPaperZoom(current, deltaY < 0 ? 1 : -1);
}
function paperPageWidthStyle(zoom, baseMaxWidth) {
  if (zoom === "fit") return { width: "100%", maxWidth: `${baseMaxWidth}px` };
  return { width: `${Math.round(baseMaxWidth * zoom / 100)}px`, maxWidth: "none" };
}
function paperZoomLabel(zoom, fitLabel = "Fit") {
  return zoom === "fit" ? fitLabel : `${zoom}%`;
}
var MAX_UPLOAD_IMAGE_EDGE_PX = 1600;
function computeDownscaledDimensions(width, height, maxEdge = MAX_UPLOAD_IMAGE_EDGE_PX) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: 0, height: 0, scaled: false };
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height), scaled: false };
  }
  const ratio = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
    scaled: true
  };
}
var IMAGE_WIDTH_PRESETS_BELOW = Object.freeze([
  Object.freeze({ id: "s", labelEn: "S", labelDe: "S", widthCm: 5 }),
  Object.freeze({ id: "m", labelEn: "M", labelDe: "M", widthCm: 8.5 }),
  Object.freeze({ id: "l", labelEn: "L", labelDe: "L", widthCm: 12 }),
  Object.freeze({ id: "full", labelEn: "Full", labelDe: "Voll", widthCm: void 0 })
]);
var IMAGE_WIDTH_PRESETS_SIDE = Object.freeze([
  Object.freeze({ id: "s", labelEn: "S", labelDe: "S", widthCm: 4 }),
  Object.freeze({ id: "m", labelEn: "M", labelDe: "M", widthCm: 5.5 }),
  Object.freeze({ id: "l", labelEn: "L", labelDe: "L", widthCm: 7 }),
  Object.freeze({ id: "full", labelEn: "Auto", labelDe: "Auto", widthCm: void 0 })
]);
function computeInsertGaps(hitBands, pageHeightPt, isFirstPage) {
  if (!hitBands || hitBands.length === 0) return [];
  const rects = hitBands.map((band) => {
    const r = hitBandToPercentRect(band, pageHeightPt);
    return { blockId: band.blockId, topPct: r.topPct, bottomPct: r.topPct + r.heightPct };
  }).sort((a, b) => a.topPct - b.topPct);
  const gaps = [];
  if (isFirstPage && rects.length > 0) {
    const first = rects[0];
    gaps.push({
      key: `before-${first.blockId}`,
      kind: "before",
      blockId: first.blockId,
      topPct: Math.round(Math.max(1.2, first.topPct - 0.8) * 100) / 100
    });
  }
  for (let i = 0; i < rects.length - 1; i++) {
    const cur = rects[i];
    const next = rects[i + 1];
    if (cur.blockId === next.blockId) continue;
    const mid = (cur.bottomPct + next.topPct) / 2;
    gaps.push({
      key: `after-${cur.blockId}`,
      kind: "after",
      blockId: cur.blockId,
      topPct: Math.round(Math.max(0, Math.min(99, mid)) * 100) / 100
    });
  }
  return gaps;
}

// src/client/BlockEditor.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  color: "inherit",
  background: "rgba(128,128,128,0.08)",
  border: "1px solid rgba(128,128,128,0.32)",
  borderRadius: 5,
  padding: "4px 7px",
  fontSize: 12,
  fontFamily: "inherit"
};
var smallBtn = {
  color: "inherit",
  background: "transparent",
  border: "1px solid rgba(128,128,128,0.32)",
  borderRadius: 4,
  padding: "2px 7px",
  fontSize: 11,
  cursor: "pointer",
  lineHeight: 1.4
};
function readRawFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });
}
async function readFileAsBase64(file) {
  const mimeType = file.type || "image/png";
  const name2 = file.name || "image.png";
  const dataUrl = await readRawFileAsDataUrl(file);
  const fallback = {
    mimeType,
    dataBase64: dataUrl.replace(/^data:[^;]+;base64,/, ""),
    name: name2
  };
  const canDownscale = (mimeType === "image/png" || mimeType === "image/jpeg" || mimeType === "image/webp") && typeof document !== "undefined" && typeof Image !== "undefined";
  if (!canDownscale || !dataUrl) return fallback;
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = dataUrl;
    });
    const dims = computeDownscaledDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      MAX_UPLOAD_IMAGE_EDGE_PX
    );
    if (!dims.scaled) return fallback;
    const canvas = document.createElement("canvas");
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return fallback;
    ctx2d.imageSmoothingEnabled = true;
    ctx2d.imageSmoothingQuality = "high";
    ctx2d.drawImage(img, 0, 0, dims.width, dims.height);
    const outMime = mimeType === "image/jpeg" ? "image/jpeg" : "image/png";
    const outUrl = outMime === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.88) : canvas.toDataURL("image/png");
    if (!outUrl || !outUrl.startsWith("data:")) return fallback;
    return {
      mimeType: outMime,
      dataBase64: outUrl.replace(/^data:[^;]+;base64,/, ""),
      name: name2
    };
  } catch {
    return fallback;
  }
}
function BlockEditor(props) {
  const { block, allBlockIds, assets, busy, locale, focusNonce, onCommitPatch, onUploadAsset, onDirtyChange } = props;
  const isDe = locale === "de" || typeof document !== "undefined" && Boolean(document.documentElement?.lang?.toLowerCase().startsWith("de"));
  const [draft, setDraft] = (0, import_react.useState)(() => blockToDraftBuffer(block));
  const [dropActive, setDropActive] = (0, import_react.useState)(false);
  const [showDeps, setShowDeps] = (0, import_react.useState)(() => (block.dependsOn?.length ?? 0) > 0);
  const containerRef = (0, import_react.useRef)(null);
  const textareaRef = (0, import_react.useRef)(null);
  const fileInputRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    if (!focusNonce) return;
    const frame = requestAnimationFrame(() => {
      containerRef.current?.scrollIntoView?.({ block: "nearest" });
      if (textareaRef.current) {
        const el = textareaRef.current;
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
        return;
      }
      const fallback = containerRef.current?.querySelector(
        'textarea, input[type="text"], input:not([type="checkbox"]):not([type="file"]):not([type="number"])'
      );
      fallback?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [focusNonce]);
  (0, import_react.useEffect)(() => {
    setDraft((prev) => reconcileDraftBuffer(prev, block) ?? blockToDraftBuffer(block));
  }, [block]);
  (0, import_react.useEffect)(() => {
    onDirtyChange?.(block.id, draft.dirty);
  }, [block.id, draft.dirty, onDirtyChange]);
  const updateDraft = (updater) => {
    setDraft((prev) => ({ ...updater(prev), dirty: true }));
  };
  const commitNow = async (ignoreBaseHash = false) => {
    if (!draft.dirty && !ignoreBaseHash) return;
    const patch = draftBufferToPatch(draft);
    const outcome = await onCommitPatch(block.id, patch, ignoreBaseHash ? void 0 : draft.baseHash);
    setDraft((prev) => applyCommitOutcome(prev, outcome));
  };
  const handleContainerBlur = (e) => {
    const nextTarget = e.relatedTarget;
    if (nextTarget && e.currentTarget.contains(nextTarget)) return;
    if (draft.dirty && !draft.conflict && !busy) {
      void commitNow(false);
    }
  };
  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void commitNow(false);
    }
  };
  const wrapSelection = (prefix, suffix, placeholder) => {
    const el = textareaRef.current;
    if (!el) {
      updateDraft((p) => ({ ...p, markup: `${p.markup}${prefix}${placeholder}${suffix}` }));
      return;
    }
    const start = el.selectionStart ?? draft.markup.length;
    const end = el.selectionEnd ?? draft.markup.length;
    const selected = draft.markup.slice(start, end) || placeholder;
    const nextMarkup = draft.markup.slice(0, start) + prefix + selected + suffix + draft.markup.slice(end);
    updateDraft((p) => ({ ...p, markup: nextMarkup }));
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };
  const ingestImageFile = async (file) => {
    if (!file.type.startsWith("image/")) return;
    const { mimeType, dataBase64, name: name2 } = await readFileAsBase64(file);
    const mode = draft.slot.mode === "media-left" || draft.slot.mode === "media-below" ? draft.slot.mode : "media-right";
    if (draft.dirty) {
      await commitNow(true);
    }
    await onUploadAsset({
      blockId: block.id,
      slotMode: mode,
      mimeType,
      dataBase64,
      alt: draft.slot.asset?.alt || name2.replace(/\.[^.]+$/, ""),
      widthCm: draft.slot.asset?.widthCm
    });
  };
  const handlePaste = (e) => {
    if (block.type === "header" || block.type === "heading") return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void ingestImageFile(file);
          return;
        }
      }
    }
  };
  const handleDrop = (e) => {
    if (block.type === "header" || block.type === "heading") return;
    e.preventDefault();
    setDropActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      void ingestImageFile(file);
    }
  };
  const supportsRichText = block.type === "heading" || block.type === "prose" || block.type === "source_text" || block.type === "task" || block.type === "callout" || block.type === "answer";
  const supportsSlot = block.type !== "header" && block.type !== "heading";
  const assetList = Object.values(assets);
  const lastAssetRef = (0, import_react.useRef)(block.slot?.asset);
  const lastAssetBlockIdRef = (0, import_react.useRef)(block.id);
  if (lastAssetBlockIdRef.current !== block.id) {
    lastAssetBlockIdRef.current = block.id;
    lastAssetRef.current = block.slot?.asset;
  } else if (draft.slot.asset) {
    lastAssetRef.current = draft.slot.asset;
  }
  const handleSlotModeChange = (nextMode) => {
    updateDraft((prev) => {
      if (prev.slot.asset) lastAssetRef.current = prev.slot.asset;
      if (nextMode === "full" || nextMode === "two-column") {
        return { ...prev, slot: { mode: nextMode } };
      }
      if (nextMode === "card-grid") {
        return {
          ...prev,
          slot: {
            mode: "card-grid",
            columns: prev.slot.columns ?? 3,
            cardHeightCm: prev.slot.cardHeightCm ?? 6
          }
        };
      }
      const remembered = lastAssetRef.current;
      const latestAsset = assetList[assetList.length - 1];
      const fallbackAsset = prev.slot.asset ?? (remembered && (!Object.keys(assets).length || assets[remembered.id]) ? remembered : void 0) ?? (latestAsset ? { id: latestAsset.id, path: latestAsset.path, alt: latestAsset.id } : void 0);
      return {
        ...prev,
        slot: {
          mode: nextMode,
          asset: fallbackAsset
        }
      };
    });
  };
  const mediaMissingAsset = (draft.slot.mode === "media-right" || draft.slot.mode === "media-left" || draft.slot.mode === "media-below") && !draft.slot.asset;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      ref: containerRef,
      "data-testid": `galley-editor-${block.id}`,
      onBlur: handleContainerBlur,
      onKeyDown: handleKeyDown,
      onPaste: handlePaste,
      onDragOver: (e) => {
        if (supportsSlot) {
          e.preventDefault();
          setDropActive(true);
        }
      },
      onDragLeave: () => setDropActive(false),
      onDrop: handleDrop,
      style: {
        marginTop: 6,
        padding: 8,
        borderRadius: 6,
        color: "var(--ivory-ink, inherit)",
        background: dropActive ? "rgba(59,130,246,0.1)" : "rgba(128,128,128,0.06)",
        border: dropActive ? "1px dashed #3b82f6" : "1px solid rgba(128,128,128,0.22)",
        display: "flex",
        flexDirection: "column",
        gap: 7
      },
      children: [
        draft.conflict && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            "data-testid": "galley-editor-conflict",
            style: {
              padding: "6px 8px",
              borderRadius: 5,
              background: "rgba(220,38,38,0.12)",
              border: "1px solid #dc2626",
              color: "#dc2626",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              flexWrap: "wrap"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Block was modified on the server meanwhile." }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { display: "inline-flex", gap: 4 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      void commitNow(true);
                    },
                    style: { ...smallBtn, borderColor: "#dc2626", color: "#dc2626", fontWeight: 600 },
                    children: "Keep mine"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => setDraft(blockToDraftBuffer(block)),
                    style: smallBtn,
                    children: "Take server"
                  }
                )
              ] })
            ]
          }
        ),
        block.type === "header" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { gridColumn: "1 / -1" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { style: { fontSize: 11, opacity: 0.75 }, children: "Title" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                "aria-label": "Header title",
                style: inputStyle,
                value: draft.headerFields.titel,
                onChange: (e) => updateDraft((p) => ({ ...p, headerFields: { ...p.headerFields, titel: e.target.value } }))
              }
            )
          ] }),
          [
            { key: "subtitle", label: "Subtitle" },
            { key: "fach", label: "Subject" },
            { key: "klasse", label: "Group / Meta" },
            { key: "datum", label: "Date" }
          ].map(({ key: fieldKey, label }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { style: { fontSize: 11, opacity: 0.75 }, children: label }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                "aria-label": `Header ${fieldKey}`,
                style: inputStyle,
                value: draft.headerFields[fieldKey],
                onChange: (e) => updateDraft((p) => ({
                  ...p,
                  headerFields: { ...p.headerFields, [fieldKey]: e.target.value }
                }))
              }
            )
          ] }, fieldKey)),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { fontSize: 11, opacity: 0.75, display: "inline-flex", alignItems: "center", gap: 4 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  style: { accentColor: "var(--ivory-verified, #3D6B4F)" },
                  checked: draft.headerShowNameLine,
                  onChange: (e) => updateDraft((p) => ({ ...p, headerShowNameLine: e.target.checked }))
                }
              ),
              "Name line"
            ] }),
            draft.headerShowNameLine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                "aria-label": "Header name",
                placeholder: "Blank = fill-in line (Name: ____)",
                style: inputStyle,
                value: draft.headerFields.name,
                onChange: (e) => updateDraft((p) => ({
                  ...p,
                  headerFields: { ...p.headerFields, name: e.target.value }
                }))
              }
            )
          ] })
        ] }),
        block.type === "heading" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 11 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Level:" }),
          [1, 2, 3].map((lvl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              onClick: () => updateDraft((p) => ({ ...p, headingLevel: lvl })),
              style: {
                ...smallBtn,
                background: draft.headingLevel === lvl ? "rgba(128,128,128,0.22)" : "transparent",
                fontWeight: draft.headingLevel === lvl ? 700 : 400
              },
              children: [
                "H",
                lvl
              ]
            },
            lvl
          )),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                type: "checkbox",
                style: { accentColor: "var(--ivory-verified, #3D6B4F)" },
                checked: draft.headingNumbered,
                onChange: (e) => updateDraft((p) => ({ ...p, headingNumbered: e.target.checked }))
              }
            ),
            "Numbered"
          ] })
        ] }),
        block.type === "source_text" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              "aria-label": "Source text title",
              placeholder: "Source title / citation (optional)",
              style: { ...inputStyle, flex: "1 1 140px" },
              value: draft.sourceTitle,
              onChange: (e) => updateDraft((p) => ({ ...p, sourceTitle: e.target.value }))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Line no. every" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                "aria-label": "Line number interval",
                type: "number",
                min: 0,
                max: 50,
                style: { ...inputStyle, width: 52 },
                value: draft.lineEvery,
                onChange: (e) => updateDraft((p) => ({ ...p, lineEvery: Math.max(0, Number(e.target.value) || 0) }))
              }
            )
          ] })
        ] }),
        block.type === "callout" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap", fontSize: 11 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tone:" }),
          ["info", "hint", "warning"].map((tone) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => updateDraft((p) => ({ ...p, calloutTone: tone })),
              style: {
                ...smallBtn,
                background: draft.calloutTone === tone ? "rgba(128,128,128,0.22)" : "transparent",
                fontWeight: draft.calloutTone === tone ? 600 : 400
              },
              children: tone
            },
            tone
          )),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              "aria-label": "Callout title",
              placeholder: "Title (optional)",
              style: { ...inputStyle, flex: "1 1 130px" },
              value: draft.calloutTitle,
              onChange: (e) => updateDraft((p) => ({ ...p, calloutTitle: e.target.value }))
            }
          )
        ] }),
        supportsRichText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", title: "Bold (**\u2026**)", style: smallBtn, onClick: () => wrapSelection("**", "**", "bold"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "B" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", title: "Italic (*\u2026*)", style: smallBtn, onClick: () => wrapSelection("*", "*", "italic"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "I" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", title: "Code (`\u2026`)", style: smallBtn, onClick: () => wrapSelection("`", "`", "code"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "<>" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", title: "Typst Math ($\u2026$)", style: smallBtn, onClick: () => wrapSelection("$", "$", "x^2"), children: "\u2211 Math" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                title: "Cloze blank ({{hint}})",
                style: smallBtn,
                onClick: () => wrapSelection("{{", "}}", "hint"),
                children: "___ Cloze"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "textarea",
            {
              ref: textareaRef,
              "aria-label": `Block ${block.id} content`,
              rows: block.type === "heading" ? 2 : block.type === "source_text" ? 5 : 3,
              style: { ...inputStyle, resize: "vertical", lineHeight: 1.45 },
              value: draft.markup,
              onChange: (e) => updateDraft((p) => ({ ...p, markup: e.target.value }))
            }
          )
        ] }),
        block.type === "table" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 6, overflowX: "auto" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 4, flexWrap: "wrap" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                style: smallBtn,
                onClick: () => updateDraft((p) => ({
                  ...p,
                  tableHeaders: [...p.tableHeaders, `Column ${p.tableHeaders.length + 1}`],
                  tableRows: p.tableRows.map((r) => [...r, ""])
                })),
                children: "+ Column"
              }
            ),
            draft.tableHeaders.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                style: smallBtn,
                onClick: () => updateDraft((p) => ({
                  ...p,
                  tableHeaders: p.tableHeaders.slice(0, -1),
                  tableRows: p.tableRows.map((r) => r.slice(0, -1))
                })),
                children: "\u2212 Column"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                style: smallBtn,
                onClick: () => updateDraft((p) => ({
                  ...p,
                  tableRows: [...p.tableRows, p.tableHeaders.map(() => "")]
                })),
                children: "+ Row"
              }
            ),
            draft.tableRows.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                style: smallBtn,
                onClick: () => updateDraft((p) => ({ ...p, tableRows: p.tableRows.slice(0, -1) })),
                children: "\u2212 Row"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: `repeat(${Math.max(1, draft.tableHeaders.length)}, minmax(90px, 1fr))`,
                gap: 4
              },
              children: [
                draft.tableHeaders.map((h, ci) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    "aria-label": `Table header ${ci + 1}`,
                    style: { ...inputStyle, fontWeight: 600 },
                    value: h,
                    onChange: (e) => updateDraft((p) => {
                      const nextH = [...p.tableHeaders];
                      nextH[ci] = e.target.value;
                      return { ...p, tableHeaders: nextH };
                    })
                  },
                  `th-${ci}`
                )),
                draft.tableRows.map(
                  (row, ri) => draft.tableHeaders.map((_, ci) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "input",
                    {
                      "aria-label": `Cell ${ri + 1},${ci + 1}`,
                      style: inputStyle,
                      value: row[ci] ?? "",
                      onChange: (e) => updateDraft((p) => {
                        const nextRows = p.tableRows.map((r) => [...r]);
                        while (nextRows[ri].length < p.tableHeaders.length) nextRows[ri].push("");
                        nextRows[ri][ci] = e.target.value;
                        return { ...p, tableRows: nextRows };
                      })
                    },
                    `td-${ri}-${ci}`
                  ))
                )
              ]
            }
          )
        ] }),
        supportsSlot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              gap: 5,
              paddingTop: 5,
              borderTop: "1px solid rgba(128,128,128,0.16)",
              fontSize: 11
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { opacity: 0.78 }, children: isDe ? "Layout:" : "Layout:" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "select",
                  {
                    "aria-label": `Block ${block.id} Layout-Slot`,
                    value: draft.slot.mode,
                    onChange: (e) => handleSlotModeChange(e.target.value),
                    style: {
                      color: "inherit",
                      background: "transparent",
                      border: "1px solid rgba(128,128,128,0.32)",
                      borderRadius: 4,
                      fontSize: 11,
                      padding: "2px 5px"
                    },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                        "optgroup",
                        {
                          label: isDe ? "Nur Text (ohne Bild)" : "Text only (no image)",
                          style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" },
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "full", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "Standard (nur Text)" : "Standard (text only)" }),
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "two-column", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "2 Spalten (nur Text)" : "2 columns (text only)" }),
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "card-grid", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "Ausschneidekarten (nur Text)" : "Cut-out cards (text only)" })
                          ]
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                        "optgroup",
                        {
                          label: isDe ? "Mit Bild" : "With image",
                          style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" },
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "media-below", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "Bild unter Text" : "Image below text" }),
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "media-right", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "Bild rechts neben Text" : "Image right of text" }),
                            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "media-left", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDe ? "Bild links neben Text" : "Image left of text" })
                          ]
                        }
                      )
                    ]
                  }
                ),
                draft.slot.mode === "card-grid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "inline-flex", alignItems: "center", gap: 4 }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Columns:" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "select",
                      {
                        "aria-label": "Card columns",
                        value: String(draft.slot.columns ?? 3),
                        onChange: (e) => updateDraft((p) => ({
                          ...p,
                          slot: { ...p.slot, mode: "card-grid", columns: Number(e.target.value) }
                        })),
                        style: {
                          color: "inherit",
                          background: "transparent",
                          border: "1px solid rgba(128,128,128,0.32)",
                          borderRadius: 4,
                          fontSize: 11,
                          padding: "1px 4px"
                        },
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "2", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: "2" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "3", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: "3" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "4", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: "4" })
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "inline-flex", alignItems: "center", gap: 4 }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Height (cm):" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "input",
                      {
                        "aria-label": "Card height cm",
                        type: "number",
                        min: 2,
                        max: 20,
                        step: 0.5,
                        style: { ...inputStyle, width: 54, padding: "2px 5px" },
                        value: draft.slot.cardHeightCm ?? 6,
                        onChange: (e) => updateDraft((p) => ({
                          ...p,
                          slot: { ...p.slot, mode: "card-grid", cardHeightCm: Number(e.target.value) || 6 }
                        }))
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    ref: fileInputRef,
                    type: "file",
                    accept: "image/*",
                    style: { display: "none" },
                    onChange: (e) => {
                      const file = e.target.files?.[0];
                      if (file) void ingestImageFile(file);
                      e.target.value = "";
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "button",
                  {
                    type: "button",
                    onClick: () => fileInputRef.current?.click(),
                    style: smallBtn,
                    title: isDe ? "Bild hochladen, ablegen oder mit Strg+V einf\xFCgen" : "Upload, drop, or Ctrl+V paste an image",
                    children: [
                      "\u{1F5BC} ",
                      isDe ? "Bild hochladen / ablegen" : "Upload / Drop Image"
                    ]
                  }
                ),
                draft.slot.mode !== "media-below" && draft.slot.mode !== "media-right" && draft.slot.mode !== "media-left" && lastAssetRef.current && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-restore-slot-asset",
                    onClick: () => handleSlotModeChange("media-below"),
                    style: {
                      ...smallBtn,
                      borderColor: "#3D6B4F",
                      color: "#3D6B4F",
                      fontWeight: 600
                    },
                    title: lastAssetRef.current.path,
                    children: [
                      "\u21A9 ",
                      isDe ? `Bild wiederherstellen (${lastAssetRef.current.id})` : `Restore image (${lastAssetRef.current.id})`
                    ]
                  }
                )
              ] }),
              (draft.slot.mode === "media-right" || draft.slot.mode === "media-left" || draft.slot.mode === "media-below") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 6 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: assetList.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Asset:" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "select",
                    {
                      "aria-label": "Media asset",
                      value: draft.slot.asset?.id ?? "",
                      onChange: (e) => {
                        const meta = assets[e.target.value];
                        if (meta) {
                          updateDraft((p) => ({
                            ...p,
                            slot: {
                              ...p.slot,
                              asset: {
                                id: meta.id,
                                path: meta.path,
                                alt: p.slot.asset?.alt || meta.id,
                                ...p.slot.asset?.widthCm !== void 0 ? { widthCm: p.slot.asset.widthCm } : {}
                              }
                            }
                          }));
                        }
                      },
                      style: {
                        color: "inherit",
                        background: "transparent",
                        border: "1px solid rgba(128,128,128,0.32)",
                        borderRadius: 4,
                        fontSize: 11,
                        padding: "1px 5px"
                      },
                      children: assetList.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: a.id, style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: [
                        a.id,
                        " (",
                        a.path,
                        ")"
                      ] }, a.id))
                    }
                  )
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { color: "#d97706" }, children: 'Drop, paste (Ctrl+V), or click "Upload / Drop Image" to populate this media slot.' }) }),
                draft.slot.asset && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "div",
                  {
                    "data-testid": "galley-image-presets",
                    style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 }, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { opacity: 0.72 }, children: isDe ? "Position:" : "Position:" }),
                        [
                          { mode: "media-left", label: isDe ? "Links" : "Left" },
                          { mode: "media-below", label: isDe ? "Unten" : "Below" },
                          { mode: "media-right", label: isDe ? "Rechts" : "Right" }
                        ].map((pos) => {
                          const active = draft.slot.mode === pos.mode;
                          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                            "button",
                            {
                              type: "button",
                              "data-testid": `galley-image-pos-${pos.mode}`,
                              "data-active": active ? "true" : "false",
                              onClick: () => handleSlotModeChange(pos.mode),
                              style: {
                                ...smallBtn,
                                padding: "1px 6px",
                                background: active ? "var(--ivory-ink, #1C1917)" : "transparent",
                                color: active ? "var(--ivory-paper, #FAF7F2)" : "inherit",
                                borderColor: active ? "var(--ivory-ink, #1C1917)" : "rgba(128,128,128,0.32)"
                              },
                              children: pos.label
                            },
                            pos.mode
                          );
                        })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 }, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { opacity: 0.72 }, children: isDe ? "Gr\xF6\xDFe:" : "Size:" }),
                        (draft.slot.mode === "media-below" ? IMAGE_WIDTH_PRESETS_BELOW : IMAGE_WIDTH_PRESETS_SIDE).map((preset) => {
                          const curW = draft.slot.asset?.widthCm;
                          const active = preset.widthCm === void 0 ? curW === void 0 : curW !== void 0 && Math.abs(curW - preset.widthCm) < 0.25;
                          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                            "button",
                            {
                              type: "button",
                              "data-testid": `galley-image-size-${preset.id}`,
                              "data-active": active ? "true" : "false",
                              title: preset.widthCm !== void 0 ? `${preset.widthCm} cm` : draft.slot.mode === "media-below" ? "100%" : "35%",
                              onClick: () => updateDraft((p) => {
                                if (!p.slot.asset) return p;
                                const nextAsset = {
                                  id: p.slot.asset.id,
                                  path: p.slot.asset.path,
                                  alt: p.slot.asset.alt,
                                  ...preset.widthCm !== void 0 ? { widthCm: preset.widthCm } : {}
                                };
                                return {
                                  ...p,
                                  slot: { ...p.slot, asset: nextAsset }
                                };
                              }),
                              style: {
                                ...smallBtn,
                                padding: "1px 6px",
                                background: active ? "var(--ivory-ink, #1C1917)" : "transparent",
                                color: active ? "var(--ivory-paper, #FAF7F2)" : "inherit",
                                borderColor: active ? "var(--ivory-ink, #1C1917)" : "rgba(128,128,128,0.32)"
                              },
                              children: isDe ? preset.labelDe : preset.labelEn
                            },
                            preset.id
                          );
                        })
                      ] })
                    ]
                  }
                )
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              flexWrap: "wrap",
              paddingTop: 4,
              borderTop: "1px solid rgba(128,128,128,0.16)",
              fontSize: 11
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "label",
                  {
                    style: { display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer", opacity: 0.9 },
                    title: "Emit #pagebreak(weak: true) before this block",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "input",
                        {
                          type: "checkbox",
                          style: { accentColor: "var(--ivory-verified, #3D6B4F)" },
                          "data-testid": `galley-pagebreak-toggle-${block.id}`,
                          checked: draft.pageBreakBefore,
                          onChange: (e) => updateDraft((p) => ({ ...p, pageBreakBefore: e.target.checked }))
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                        "\u2913 ",
                        isDe ? "Neue Seite vor diesem Block beginnen" : "Start new page before this block"
                      ] })
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "button",
                  {
                    type: "button",
                    onClick: () => setShowDeps((v) => !v),
                    style: { ...smallBtn, opacity: 0.85 },
                    children: [
                      isDe ? "Verkn\xFCpft" : "Depends on",
                      " (",
                      draft.dependsOnIds.length,
                      ") ",
                      showDeps ? "\u25B4" : "\u25BE"
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 6 }, children: [
                draft.dirty && !mediaMissingAsset && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 10, opacity: 0.7 }, children: isDe ? "Ungespeichert \xB7 Strg+Enter" : "Unsaved \xB7 Ctrl+Enter" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    disabled: !draft.dirty || mediaMissingAsset || busy,
                    onClick: () => {
                      void commitNow(false);
                    },
                    style: {
                      ...smallBtn,
                      fontWeight: 600,
                      opacity: !draft.dirty || mediaMissingAsset || busy ? 0.45 : 1,
                      background: draft.dirty && !mediaMissingAsset ? "rgba(61,107,79,0.16)" : "transparent",
                      borderColor: draft.dirty && !mediaMissingAsset ? "#3D6B4F" : "rgba(128,128,128,0.32)",
                      color: draft.dirty && !mediaMissingAsset ? "#3D6B4F" : "inherit"
                    },
                    children: isDe ? "\xDCbernehmen" : "Apply"
                  }
                )
              ] })
            ]
          }
        ),
        showDeps && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", gap: 4, flexWrap: "wrap", fontSize: 11 }, children: allBlockIds.filter((id) => id !== block.id).map((id) => {
          const linked = draft.dependsOnIds.includes(id);
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => updateDraft((p) => ({
                ...p,
                dependsOnIds: linked ? p.dependsOnIds.filter((x) => x !== id) : [...p.dependsOnIds, id]
              })),
              style: {
                ...smallBtn,
                padding: "1px 6px",
                background: linked ? "rgba(59,130,246,0.2)" : "transparent",
                borderColor: linked ? "#3b82f6" : "rgba(128,128,128,0.32)"
              },
              children: linked ? `\u2713 ${id}` : `+ ${id}`
            },
            id
          );
        }) })
      ]
    }
  );
}

// src/client/BlockTray.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var ALL_BLOCK_TYPES = [
  { type: "header", label: "Header (header)", icon: "\u25A4" },
  { type: "heading", label: "Heading (heading)", icon: "\xA7" },
  { type: "prose", label: "Prose (prose)", icon: "\xB6" },
  { type: "source_text", label: "Source Text (source_text)", icon: "\u275D" },
  { type: "task", label: "Task (task)", icon: "\u2611" },
  { type: "table", label: "Table (table)", icon: "\u229E" },
  { type: "callout", label: "Callout (callout)", icon: "\u25C8" },
  { type: "answer", label: "Answer (answer)", icon: "\u2713" }
];
function iconForType(type) {
  return ALL_BLOCK_TYPES.find((x) => x.type === type)?.icon ?? "\u25A1";
}
function summarizePatchSide(patch) {
  if (!patch) return "\u2014";
  if (patch.remove === true) return "Remove block";
  if (patch.block && typeof patch.block === "object") {
    const b = patch.block;
    return `[${b.type}] ${flattenBlockPreview(b, 80)}`;
  }
  if (Array.isArray(patch.body)) return serializeInlines(patch.body);
  if (typeof patch.body === "string") return patch.body;
  return JSON.stringify(patch);
}
var iconBtn = {
  color: "inherit",
  background: "transparent",
  border: "1px solid rgba(128,128,128,0.28)",
  borderRadius: 4,
  padding: "1px 6px",
  fontSize: 11,
  cursor: "pointer",
  lineHeight: 1.35
};
function insertComposerRefText(text) {
  if (typeof document !== "undefined") {
    const el = document.querySelector("[data-composer-input]");
    if (el) {
      el.focus();
      try {
        if (typeof document.execCommand === "function" && document.execCommand("insertText", false, text)) {
          return;
        }
      } catch {
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nextVal = el.value.slice(0, start) + text + el.value.slice(end);
        const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, nextVal);
        else el.value = nextVal;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.setSelectionRange(start + text.length, start + text.length);
        return;
      }
    }
  }
  void globalThis.navigator?.clipboard?.writeText?.(text);
}
function insertBlockRefInComposer(blockId) {
  insertComposerRefText(`[Block ${blockId}] `);
}
function insertNoteRefInComposer(blockId, annId) {
  insertComposerRefText(`[Block ${blockId} \xB7 Note ${annId}] `);
}
function BlockTray(props) {
  const {
    sheet,
    allBlockIds,
    assets,
    selectedBlockId,
    focusRequest,
    busy,
    locale,
    onSelectBlock,
    onInsertBlock,
    onPatchBlock,
    onMoveBlock,
    onRemoveBlock,
    onUploadAsset,
    onDecideProposal,
    onAddAnnotation,
    onResolveAnnotation,
    onUnresolveAnnotation
  } = props;
  const ui = getGalleyStrings(locale).ui;
  const [insertAfterTarget, setInsertAfterTarget] = (0, import_react2.useState)(null);
  const [noteOpenBlockId, setNoteOpenBlockId] = (0, import_react2.useState)(null);
  const [noteDraft, setNoteDraft] = (0, import_react2.useState)("");
  const [proposalOpenId, setProposalOpenId] = (0, import_react2.useState)(null);
  const pendingProposalsByBlock = /* @__PURE__ */ new Map();
  const pendingInsertProposals = [];
  for (const p of sheet.proposals) {
    if (p.status === "pending" || p.status === "conflicted") {
      if (p.op === "insert") {
        pendingInsertProposals.push(p);
      } else {
        const list = pendingProposalsByBlock.get(p.targetBlockId) ?? [];
        list.push(p);
        pendingProposalsByBlock.set(p.targetBlockId, list);
      }
    }
  }
  const openAnnotationsByBlock = /* @__PURE__ */ new Map();
  const resolvedAnnotationsByBlock = /* @__PURE__ */ new Map();
  for (const a of sheet.annotations) {
    if (!a.resolved) {
      const list = openAnnotationsByBlock.get(a.blockId) ?? [];
      list.push(a);
      openAnnotationsByBlock.set(a.blockId, list);
    } else {
      const list = resolvedAnnotationsByBlock.get(a.blockId) ?? [];
      list.push(a);
      resolvedAnnotationsByBlock.set(a.blockId, list);
    }
  }
  const renderProposalCard = (prop) => {
    const opLabel = prop.op === "insert" ? "Proposed new block" : prop.op === "remove" ? "Proposed block removal" : prop.op === "move" ? "Proposed block move" : "Proposed edit";
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "div",
      {
        "data-testid": `galley-proposal-card-${prop.id}`,
        style: {
          marginTop: 6,
          marginBottom: prop.op === "insert" ? 6 : 0,
          padding: "6px 8px",
          borderRadius: 5,
          border: `1px solid ${prop.status === "conflicted" ? "#dc2626" : "#d97706"}`,
          background: prop.status === "conflicted" ? "rgba(220,38,38,0.1)" : "rgba(217,119,6,0.1)",
          fontSize: 11,
          display: "flex",
          flexDirection: "column",
          gap: 4
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { fontWeight: 600 }, children: [
            "\u0394 Agent: ",
            opLabel,
            " (",
            prop.id,
            ")",
            prop.status === "conflicted" ? " \u2014 Conflict (block modified meanwhile)" : ""
          ] }),
          prop.beforePatch && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { opacity: 0.78 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { color: "#dc2626", fontWeight: 600 }, children: "\u2212 Before: " }),
            summarizePatchSide(prop.beforePatch)
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { color: "#16a34a", fontWeight: 600 }, children: "+ Proposed: " }),
            summarizePatchSide(prop.proposedPatch)
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", gap: 6, marginTop: 2 }, children: [
            prop.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  disabled: busy,
                  onClick: () => {
                    void onDecideProposal(prop.id, "accept");
                  },
                  style: { ...iconBtn, borderColor: "#3D6B4F", color: "#3D6B4F", fontWeight: 600 },
                  children: ui.accept
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  disabled: busy,
                  title: ui.acceptAndPdf,
                  onClick: () => {
                    void onDecideProposal(prop.id, "accept", { reExport: true });
                  },
                  style: { ...iconBtn, background: "#3D6B4F", borderColor: "#3D6B4F", color: "#FAF7F2", fontWeight: 600 },
                  children: ui.acceptAndPdf
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                disabled: busy,
                onClick: () => {
                  void onDecideProposal(prop.id, "revert");
                },
                style: iconBtn,
                children: ui.revert
              }
            )
          ] })
        ]
      },
      prop.id
    );
  };
  const renderInsertPicker = (afterId) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    {
      "data-testid": "galley-insert-menu",
      style: {
        display: "flex",
        flexWrap: "wrap",
        gap: 4,
        padding: 7,
        borderRadius: 6,
        background: "rgba(128,128,128,0.1)",
        border: "1px solid rgba(128,128,128,0.26)",
        marginBottom: 6
      },
      children: ALL_BLOCK_TYPES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          onClick: () => {
            setInsertAfterTarget(null);
            void onInsertBlock(sheet.id, createStarterBlockPayload(item.type), afterId);
          },
          style: { ...iconBtn, padding: "3px 8px" },
          children: [
            item.icon,
            " ",
            item.label
          ]
        },
        item.type
      ))
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "6px 10px",
              borderBottom: "1px solid rgba(128,128,128,0.2)",
              fontSize: 12
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { fontWeight: 600 }, children: [
                "Blocks \xB7 ",
                sheet.title,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { opacity: 0.65 }, children: [
                  "(",
                  sheet.blocks.length,
                  ")"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  "data-testid": "galley-add-block-btn",
                  onClick: () => setInsertAfterTarget((cur) => cur === "__end__" ? null : "__end__"),
                  style: { ...iconBtn, padding: "2px 8px", fontWeight: 600 },
                  children: "+ Add Block"
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 10px" }, children: [
          insertAfterTarget === "__end__" && sheet.blocks.length === 0 && renderInsertPicker(void 0),
          sheet.blocks.length === 0 && Object.keys(assets).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "div",
            {
              "data-testid": "galley-staged-assets-hint",
              style: {
                marginBottom: 8,
                padding: "6px 9px",
                borderRadius: 5,
                border: "1px solid rgba(59,130,246,0.35)",
                background: "rgba(59,130,246,0.08)",
                fontSize: 11,
                textAlign: "center"
              },
              children: [
                "0 blocks on sheet \xB7 ",
                Object.keys(assets).length,
                " staged",
                " ",
                Object.keys(assets).length === 1 ? "asset" : "assets",
                " (",
                Object.keys(assets).slice(0, 3).join(", "),
                Object.keys(assets).length > 3 ? "\u2026" : "",
                ") ready to insert"
              ]
            }
          ),
          sheet.blocks.length === 0 && pendingInsertProposals.length === 0 && insertAfterTarget !== "__end__" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { opacity: 0.7, fontSize: 12, padding: "16px 4px", textAlign: "center" }, children: 'No blocks on this sheet yet \u2014 click "+ Add Block" to start.' }),
          sheet.blocks.map((block, index) => {
            const expanded = selectedBlockId === block.id;
            const blockProposals = pendingProposalsByBlock.get(block.id) ?? [];
            const blockNotes = openAnnotationsByBlock.get(block.id) ?? [];
            const resolvedNotes = resolvedAnnotationsByBlock.get(block.id) ?? [];
            const preview = flattenBlockPreview(block);
            return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "div",
              {
                "data-testid": `galley-block-row-${block.id}`,
                style: {
                  marginBottom: 6,
                  padding: "6px 8px",
                  borderRadius: 6,
                  border: expanded ? "1px solid rgba(59,130,246,0.65)" : block.stale || blockNotes.length > 0 ? "1px solid rgba(217,119,6,0.55)" : "1px solid rgba(128,128,128,0.22)",
                  background: expanded ? "rgba(128,128,128,0.06)" : "transparent"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, justifyContent: "space-between" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                      "div",
                      {
                        role: "button",
                        tabIndex: 0,
                        onClick: () => onSelectBlock(expanded ? null : block.id),
                        onKeyDown: (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectBlock(expanded ? null : block.id);
                          }
                        },
                        style: {
                          flex: 1,
                          minWidth: 0,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          flexWrap: "wrap",
                          fontSize: 12
                        },
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontFamily: "monospace", fontWeight: 700 }, children: iconForType(block.type) }),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { style: { fontSize: 11, fontWeight: 700 }, children: block.id }),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "span",
                            {
                              style: {
                                fontSize: 10,
                                padding: "0 5px",
                                borderRadius: 4,
                                background: "rgba(128,128,128,0.15)"
                              },
                              children: block.type
                            }
                          ),
                          block.slot.mode !== "full" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "span",
                            {
                              style: {
                                fontSize: 10,
                                padding: "0 5px",
                                borderRadius: 4,
                                background: "rgba(59,130,246,0.14)"
                              },
                              children: block.slot.mode
                            }
                          ),
                          block.pageBreakBefore && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "span",
                            {
                              "data-testid": `galley-pagebreak-badge-${block.id}`,
                              style: {
                                fontSize: 10,
                                padding: "0 5px",
                                borderRadius: 4,
                                background: "rgba(139,92,246,0.14)",
                                border: "1px solid rgba(139,92,246,0.4)",
                                fontWeight: 600
                              },
                              children: "\u2913 Page break"
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 10, opacity: 0.62 }, children: block.origin }),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "span",
                            {
                              style: {
                                opacity: 0.85,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 220
                              },
                              children: preview || "\u2014"
                            }
                          ),
                          block.stale && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "span",
                            {
                              "data-testid": `galley-stale-${block.id}`,
                              style: {
                                fontSize: 10,
                                fontWeight: 600,
                                color: "#d97706",
                                background: "rgba(217,119,6,0.14)",
                                border: "1px solid #d97706",
                                borderRadius: 4,
                                padding: "0 5px"
                              },
                              children: [
                                "\u26A0 stale \u2190 ",
                                block.stale.origin
                              ]
                            }
                          ),
                          blockProposals.map((prop) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "button",
                            {
                              type: "button",
                              "data-testid": `galley-proposal-badge-${prop.id}`,
                              onClick: (e) => {
                                e.stopPropagation();
                                setProposalOpenId((cur) => cur === prop.id ? null : prop.id);
                              },
                              style: {
                                ...iconBtn,
                                fontSize: 10,
                                fontWeight: 600,
                                color: prop.status === "conflicted" ? "#dc2626" : "#d97706",
                                borderColor: prop.status === "conflicted" ? "#dc2626" : "#d97706",
                                background: "rgba(217,119,6,0.14)"
                              },
                              children: [
                                "\u0394 ",
                                prop.status === "conflicted" ? "Conflict" : "Proposal"
                              ]
                            },
                            prop.id
                          )),
                          blockNotes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "span",
                            {
                              "data-testid": `galley-ann-open-badge-${block.id}`,
                              style: {
                                fontSize: 10,
                                fontWeight: 600,
                                padding: "0 5px",
                                borderRadius: 4,
                                color: "#d97706",
                                border: "1px solid rgba(217,119,6,0.45)",
                                background: "rgba(217,119,6,0.14)"
                              },
                              children: [
                                "\u{1F4CC} ",
                                blockNotes.length
                              ]
                            }
                          ),
                          resolvedNotes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                            "span",
                            {
                              "data-testid": `galley-ann-resolved-badge-${block.id}`,
                              style: {
                                fontSize: 10,
                                fontWeight: 600,
                                padding: "0 5px",
                                borderRadius: 4,
                                color: "#16a34a",
                                border: "1px solid rgba(22,163,74,0.35)",
                                background: "rgba(22,163,74,0.10)"
                              },
                              children: [
                                "\u2713 ",
                                resolvedNotes.length
                              ]
                            }
                          )
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 3, flexShrink: 0 }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          "data-testid": `galley-ref-chat-${block.id}`,
                          title: "Reference block in chat",
                          onClick: () => insertBlockRefInComposer(block.id),
                          style: iconBtn,
                          children: "\u{1F4AC}"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          title: "Margin note",
                          onClick: () => setNoteOpenBlockId((cur) => cur === block.id ? null : block.id),
                          style: iconBtn,
                          children: "\u270E"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          title: "Insert block after",
                          onClick: () => setInsertAfterTarget((cur) => cur === block.id ? null : block.id),
                          style: iconBtn,
                          children: "+"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          title: "Move up",
                          disabled: index === 0 || busy,
                          onClick: () => {
                            void onMoveBlock(sheet.id, block.id, "up");
                          },
                          style: { ...iconBtn, opacity: index === 0 ? 0.35 : 1 },
                          children: "\u2191"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          title: "Move down",
                          disabled: index === sheet.blocks.length - 1 || busy,
                          onClick: () => {
                            void onMoveBlock(sheet.id, block.id, "down");
                          },
                          style: { ...iconBtn, opacity: index === sheet.blocks.length - 1 ? 0.35 : 1 },
                          children: "\u2193"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                        "button",
                        {
                          type: "button",
                          title: "Remove block",
                          disabled: busy,
                          onClick: () => {
                            void onRemoveBlock(sheet.id, block.id);
                          },
                          style: iconBtn,
                          children: "\u2715"
                        }
                      )
                    ] })
                  ] }),
                  blockProposals.filter((p) => proposalOpenId === p.id || blockProposals.length === 1).map((prop) => renderProposalCard(prop)),
                  (noteOpenBlockId === block.id || blockNotes.length > 0 || resolvedNotes.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "div",
                    {
                      style: {
                        marginTop: 6,
                        fontSize: 11,
                        display: "flex",
                        flexDirection: "column",
                        gap: 5
                      },
                      children: [
                        blockNotes.map((ann) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                          "div",
                          {
                            "data-testid": `galley-annotation-open-${ann.id}`,
                            style: {
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 6,
                              padding: "5px 8px",
                              borderRadius: 5,
                              border: "1px solid rgba(217,119,6,0.45)",
                              borderLeft: "3px solid #d97706",
                              background: "rgba(217,119,6,0.10)"
                            },
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("strong", { style: { color: "#d97706" }, children: [
                                  "[\u{1F4CC} ",
                                  ann.author,
                                  "]"
                                ] }),
                                " ",
                                serializeInlines(ann.body)
                              ] }),
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0 }, children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                                  "button",
                                  {
                                    type: "button",
                                    "data-testid": `galley-annotation-chat-${ann.id}`,
                                    title: "Reference note in chat",
                                    onClick: () => insertNoteRefInComposer(block.id, ann.id),
                                    style: iconBtn,
                                    children: "\u{1F4AC}"
                                  }
                                ),
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                                  "button",
                                  {
                                    type: "button",
                                    "data-testid": `galley-annotation-approve-${ann.id}`,
                                    disabled: busy,
                                    onClick: () => {
                                      void onResolveAnnotation(block.id, ann.id);
                                    },
                                    style: { ...iconBtn, borderColor: "#16a34a", color: "#16a34a", fontWeight: 600 },
                                    children: "\u2713 Approve"
                                  }
                                )
                              ] })
                            ]
                          },
                          ann.id
                        )),
                        resolvedNotes.map((ann) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                          "div",
                          {
                            "data-testid": `galley-annotation-resolved-${ann.id}`,
                            style: {
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 6,
                              padding: "4px 8px",
                              borderRadius: 5,
                              border: "1px solid rgba(22,163,74,0.35)",
                              borderLeft: "3px solid #16a34a",
                              background: "rgba(22,163,74,0.08)"
                            },
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { style: { color: "#16a34a" }, children: "\u2713 Approved" }),
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { opacity: 0.85 }, children: [
                                  "[",
                                  ann.author,
                                  "] ",
                                  serializeInlines(ann.body)
                                ] })
                              ] }),
                              onUnresolveAnnotation && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                                "button",
                                {
                                  type: "button",
                                  "data-testid": `galley-annotation-reopen-${ann.id}`,
                                  disabled: busy,
                                  onClick: () => {
                                    void onUnresolveAnnotation(block.id, ann.id);
                                  },
                                  style: iconBtn,
                                  children: "Reopen"
                                }
                              )
                            ]
                          },
                          ann.id
                        )),
                        noteOpenBlockId === block.id && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", gap: 4 }, children: [
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "input",
                            {
                              "aria-label": `Margin note for ${block.id}`,
                              placeholder: "Add margin note (max 800 chars)\u2026",
                              maxLength: 800,
                              value: noteDraft,
                              onChange: (e) => setNoteDraft(e.target.value),
                              style: {
                                flex: 1,
                                color: "inherit",
                                background: "transparent",
                                border: "1px solid rgba(128,128,128,0.32)",
                                borderRadius: 4,
                                padding: "3px 6px",
                                fontSize: 11
                              }
                            }
                          ),
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "button",
                            {
                              type: "button",
                              disabled: !noteDraft.trim() || busy,
                              onClick: () => {
                                const text = noteDraft.trim();
                                if (!text) return;
                                setNoteDraft("");
                                setNoteOpenBlockId(null);
                                void onAddAnnotation(block.id, text);
                              },
                              style: iconBtn,
                              children: "Add"
                            }
                          )
                        ] })
                      ]
                    }
                  ),
                  expanded && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                    BlockEditor,
                    {
                      block,
                      allBlockIds,
                      assets,
                      busy,
                      focusNonce: focusRequest?.blockId === block.id ? focusRequest.nonce : void 0,
                      onCommitPatch: onPatchBlock,
                      onUploadAsset
                    }
                  ),
                  insertAfterTarget === block.id && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { marginTop: 6 }, children: renderInsertPicker(block.id) })
                ]
              },
              block.id
            );
          }),
          pendingInsertProposals.map((prop) => renderProposalCard(prop)),
          insertAfterTarget === "__end__" && sheet.blocks.length > 0 && renderInsertPicker(void 0)
        ] })
      ]
    }
  );
}

// src/client/ProofView.tsx
var import_react4 = require("react");

// src/client/FundusSpotlight.tsx
var import_react3 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
var SPOTLIGHT_LIMIT = 6;
var cachedFundusAvailable = false;
async function probeFundusAvailable() {
  if (cachedFundusAvailable) return true;
  try {
    const res = await fetch("/api/fundus/health");
    if (!res.ok) return false;
    const json = await res.json().catch(() => null);
    if (json?.ok) {
      cachedFundusAvailable = true;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
function shortKindLabel(sourceKind, isDe) {
  switch (String(sourceKind || "").toLowerCase()) {
    case "pdf":
      return "PDF";
    case "docx":
      return "DOCX";
    case "odt":
      return "ODT";
    case "web-mission":
      return "Web";
    case "media":
      return isDe ? "Bild" : "Img";
    case "markdown":
      return "MD";
    default:
      return isDe ? "Text" : "Note";
  }
}
function truncateText(raw, max = 115) {
  const clean = String(raw || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.55 ? cut.slice(0, sp) : cut).trim()}\u2026`;
}
var smallBtn2 = {
  border: "1px solid var(--ivory-line, #E3DCD0)",
  background: "var(--ivory-desk, #EFE9DF)",
  color: "var(--ivory-ink, #1C1917)",
  borderRadius: 6,
  padding: "3px 7px",
  fontSize: 11,
  fontWeight: 500,
  cursor: "pointer",
  lineHeight: 1.3,
  whiteSpace: "nowrap"
};
var insertBtn = {
  ...smallBtn2,
  background: "#3D6B4F",
  borderColor: "#3D6B4F",
  color: "#FAF7F2",
  fontWeight: 600
};
function FundusSpotlight(props) {
  const {
    isDe,
    cwd,
    sessionId,
    packetId,
    sheetId,
    beforeBlockId,
    afterBlockId,
    onBack,
    onClose,
    onOpenFundus,
    onInserted
  } = props;
  const [query, setQuery] = (0, import_react3.useState)("");
  const [typeFilter, setTypeFilter] = (0, import_react3.useState)("all");
  const [items, setItems] = (0, import_react3.useState)([]);
  const [totalMatches, setTotalMatches] = (0, import_react3.useState)(0);
  const [loading, setLoading] = (0, import_react3.useState)(false);
  const [insertingKey, setInsertingKey] = (0, import_react3.useState)(null);
  const [errorMsg, setErrorMsg] = (0, import_react3.useState)(null);
  const [expandedSourceId, setExpandedSourceId] = (0, import_react3.useState)(null);
  const [expandedPassages, setExpandedPassages] = (0, import_react3.useState)({});
  const [loadingSourceId, setLoadingSourceId] = (0, import_react3.useState)(null);
  const inputRef = (0, import_react3.useRef)(null);
  const timerRef = (0, import_react3.useRef)(null);
  (0, import_react3.useEffect)(() => {
    inputRef.current?.focus();
  }, []);
  (0, import_react3.useEffect)(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    let cancelled = false;
    timerRef.current = setTimeout(() => {
      setLoading(true);
      setErrorMsg(null);
      const qs = new URLSearchParams();
      if (query.trim()) qs.set("q", query.trim());
      if (typeFilter !== "all") qs.set("type", typeFilter);
      qs.set("limit", String(SPOTLIGHT_LIMIT));
      fetch(`/api/fundus/library?${qs.toString()}`).then((res) => res.ok ? res.json() : null).then((json) => {
        if (cancelled) return;
        const next = Array.isArray(json?.items) ? json.items : [];
        setItems(next);
        setTotalMatches(typeof json?.totalMatches === "number" ? json.totalMatches : next.length);
      }).catch(() => {
        if (!cancelled) {
          setItems([]);
          setTotalMatches(0);
        }
      }).finally(() => {
        if (!cancelled) setLoading(false);
      });
    }, 120);
    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, typeFilter]);
  const toggleExpandSource = async (item) => {
    if (expandedSourceId === item.sourceId) {
      setExpandedSourceId(null);
      return;
    }
    setExpandedSourceId(item.sourceId);
    if (expandedPassages[item.sourceId] || item.matchedPassages && item.matchedPassages.length > 0) {
      return;
    }
    setLoadingSourceId(item.sourceId);
    try {
      const res = await fetch(
        `/api/fundus/item?id=${encodeURIComponent(item.sourceId)}&includePassages=1`
      );
      if (res.ok) {
        const json = await res.json();
        setExpandedPassages((prev) => ({
          ...prev,
          [item.sourceId]: Array.isArray(json.passages) ? json.passages.slice(0, 6) : []
        }));
      }
    } catch {
      setExpandedPassages((prev) => ({ ...prev, [item.sourceId]: [] }));
    } finally {
      setLoadingSourceId(null);
    }
  };
  const handleInsertPassage = async (passageId) => {
    setInsertingKey(passageId);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "insert_passage",
          passageId,
          sheetId,
          ...beforeBlockId ? { beforeId: beforeBlockId } : {},
          ...afterBlockId ? { afterId: afterBlockId } : {},
          ...packetId ? { packetId } : {},
          ...cwd ? { cwd } : {},
          ...sessionId ? { sessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setErrorMsg(json.message || `HTTP ${res.status}`);
        return;
      }
      await onInserted(json.blockId ?? null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Insert failed");
    } finally {
      setInsertingKey(null);
    }
  };
  const handleInsertMedia = async (sourceId) => {
    setInsertingKey(sourceId);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "stage_media",
          sourceId,
          insertBlock: true,
          sheetId,
          ...beforeBlockId ? { beforeId: beforeBlockId } : {},
          ...afterBlockId ? { afterId: afterBlockId } : {},
          ...packetId ? { packetId } : {},
          ...cwd ? { cwd } : {},
          ...sessionId ? { sessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setErrorMsg(json.message || `HTTP ${res.status}`);
        return;
      }
      await onInserted(json.insertedBlockId ?? null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Insert failed");
    } finally {
      setInsertingKey(null);
    }
  };
  const pills = [
    ["all", isDe ? "Alle" : "All"],
    ["documents", isDe ? "Dokumente" : "Docs"],
    ["images", isDe ? "Bilder" : "Images"]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      "data-testid": "galley-fundus-spotlight",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 7,
        width: "min(420px, calc(100vw - 48px))"
      },
      onKeyDown: (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 5 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              title: isDe ? "Zur\xFCck zu Blocktypen" : "Back to block types",
              onClick: onBack,
              style: { ...smallBtn2, padding: "4px 7px" },
              children: "\u2190"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              ref: inputRef,
              type: "text",
              "data-testid": "galley-spotlight-search",
              value: query,
              placeholder: isDe ? "Im Fundus suchen (z. B. Marx, Rhein)\u2026" : "Search library\u2026",
              onChange: (e) => setQuery(e.target.value),
              style: {
                flex: 1,
                minWidth: 0,
                border: "1px solid var(--ivory-line-strong, #CFC6B8)",
                borderRadius: 6,
                padding: "5px 8px",
                fontSize: 12,
                background: "var(--ivory-surface, #FFFFFF)",
                color: "var(--ivory-ink, #1C1917)",
                outline: "none"
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              onClick: onClose,
              title: isDe ? "Schlie\xDFen" : "Close",
              style: { ...smallBtn2, padding: "4px 7px" },
              children: "\u2715"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: { display: "inline-flex", gap: 4 }, children: pills.map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              onClick: () => setTypeFilter(id),
              style: {
                ...smallBtn2,
                padding: "2px 7px",
                ...typeFilter === id ? { background: "#3D6B4F", borderColor: "#3D6B4F", color: "#FAF7F2" } : {}
              },
              children: label
            },
            id
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { fontSize: 10.5, color: "var(--ivory-ink-muted, #57534E)" }, children: loading ? isDe ? "Suche\u2026" : "Searching\u2026" : totalMatches > items.length ? isDe ? `Top ${items.length} von ${totalMatches}` : `Top ${items.length} of ${totalMatches}` : `${items.length}` })
        ] }),
        errorMsg ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "div",
          {
            style: {
              fontSize: 11,
              color: "#B3402A",
              background: "var(--ivory-correction-soft, #F7EAE6)",
              padding: "4px 7px",
              borderRadius: 5
            },
            children: errorMsg
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              gap: 5,
              maxHeight: 270,
              overflowY: "auto",
              paddingRight: 2
            },
            children: [
              !loading && items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "div",
                {
                  style: {
                    padding: "14px 8px",
                    textAlign: "center",
                    fontSize: 11.5,
                    color: "var(--ivory-ink-muted, #57534E)"
                  },
                  children: isDe ? "Keine passenden Eintr\xE4ge gefunden." : "No matching library items found."
                }
              ) : null,
              items.map((item) => {
                const isMedia = item.kind === "media";
                const isExpanded = expandedSourceId === item.sourceId;
                const topMatch = item.matchedPassages?.[0];
                const passagesToShow = item.matchedPassages && item.matchedPassages.length > 0 ? item.matchedPassages.slice(0, 4).map((p) => ({
                  id: p.id,
                  label: p.sectionHeading || p.locator || "\u2014",
                  text: p.snippet
                })) : (expandedPassages[item.sourceId] ?? []).map((p) => ({
                  id: p.id,
                  label: p.sectionHeading || `#${p.ordinal + 1}`,
                  text: p.text
                }));
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "div",
                  {
                    style: {
                      border: "1px solid var(--ivory-line, #E3DCD0)",
                      borderRadius: 7,
                      padding: "6px 8px",
                      background: "var(--ivory-surface, #FFFFFF)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 5
                    },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                        "div",
                        {
                          style: {
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                            cursor: isMedia ? "default" : "pointer"
                          },
                          onClick: () => {
                            if (!isMedia) void toggleExpandSource(item);
                          },
                          children: [
                            isMedia ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                              "img",
                              {
                                src: `/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`,
                                alt: item.title,
                                style: {
                                  width: 34,
                                  height: 34,
                                  borderRadius: 4,
                                  objectFit: "cover",
                                  background: "var(--ivory-desk, #EFE9DF)",
                                  flexShrink: 0
                                }
                              }
                            ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                              "span",
                              {
                                style: {
                                  fontSize: 9.5,
                                  fontWeight: 700,
                                  padding: "1px 5px",
                                  borderRadius: 4,
                                  background: "var(--ivory-desk, #EFE9DF)",
                                  border: "1px solid var(--ivory-line, #E3DCD0)",
                                  color: "var(--ivory-ink-muted, #57534E)",
                                  flexShrink: 0
                                },
                                children: shortKindLabel(item.sourceKind, isDe)
                              }
                            ),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { minWidth: 0, flex: 1 }, children: [
                              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                "div",
                                {
                                  style: {
                                    fontSize: 12,
                                    fontWeight: 600,
                                    color: "var(--ivory-ink, #1C1917)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap"
                                  },
                                  title: item.title,
                                  children: item.title
                                }
                              ),
                              item.snippet ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                "div",
                                {
                                  style: {
                                    fontSize: 11,
                                    color: "var(--ivory-ink-muted, #57534E)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap"
                                  },
                                  children: truncateText(item.snippet, 90)
                                }
                              ) : null
                            ] }),
                            isMedia ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                              "button",
                              {
                                type: "button",
                                "data-testid": `galley-spotlight-insert-${item.sourceId}`,
                                disabled: insertingKey !== null,
                                onClick: (e) => {
                                  e.stopPropagation();
                                  void handleInsertMedia(item.sourceId);
                                },
                                style: insertBtn,
                                children: insertingKey === item.sourceId ? "\u2026" : isDe ? "+ Einf\xFCgen" : "+ Insert"
                              }
                            ) : topMatch ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { display: "inline-flex", gap: 4, flexShrink: 0 }, children: [
                              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                "button",
                                {
                                  type: "button",
                                  "data-testid": `galley-spotlight-insert-${topMatch.id}`,
                                  disabled: insertingKey !== null,
                                  onClick: (e) => {
                                    e.stopPropagation();
                                    void handleInsertPassage(topMatch.id);
                                  },
                                  style: insertBtn,
                                  children: insertingKey === topMatch.id ? "\u2026" : isDe ? "+ Einf\xFCgen" : "+ Insert"
                                }
                              ),
                              (item.matchCount ?? 0) > 1 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                "button",
                                {
                                  type: "button",
                                  onClick: (e) => {
                                    e.stopPropagation();
                                    void toggleExpandSource(item);
                                  },
                                  style: smallBtn2,
                                  title: isDe ? "Weitere Stellen zeigen" : "Show more matches",
                                  children: isExpanded ? "\u25B4" : `+${(item.matchCount ?? 1) - 1}`
                                }
                              ) : null
                            ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                              "button",
                              {
                                type: "button",
                                onClick: (e) => {
                                  e.stopPropagation();
                                  void toggleExpandSource(item);
                                },
                                style: smallBtn2,
                                children: isExpanded ? "\u25B4" : isDe ? "Stellen \u25BE" : "Quotes \u25BE"
                              }
                            )
                          ]
                        }
                      ),
                      !isMedia && isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                        "div",
                        {
                          style: {
                            borderTop: "1px solid var(--ivory-line, #E3DCD0)",
                            paddingTop: 5,
                            display: "flex",
                            flexDirection: "column",
                            gap: 4
                          },
                          children: loadingSourceId === item.sourceId ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { fontSize: 11, color: "var(--ivory-ink-muted, #57534E)" }, children: isDe ? "L\xE4dt Abschnitte\u2026" : "Loading passages\u2026" }) : passagesToShow.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { fontSize: 11, color: "var(--ivory-ink-muted, #57534E)" }, children: isDe ? "Keine Textabschnitte." : "No text passages." }) : passagesToShow.map((p) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                            "div",
                            {
                              style: {
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 6,
                                padding: "4px 6px",
                                borderRadius: 5,
                                background: "var(--ivory-desk, #EFE9DF)"
                              },
                              children: [
                                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { flex: 1, minWidth: 0, fontSize: 11, lineHeight: 1.35 }, children: [
                                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                    "span",
                                    {
                                      style: {
                                        fontWeight: 600,
                                        color: "var(--ivory-ink-muted, #57534E)",
                                        marginRight: 5
                                      },
                                      children: p.label
                                    }
                                  ),
                                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { color: "var(--ivory-ink, #1C1917)" }, children: truncateText(p.text, 120) })
                                ] }),
                                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                                  "button",
                                  {
                                    type: "button",
                                    "data-testid": `galley-spotlight-insert-${p.id}`,
                                    disabled: insertingKey !== null,
                                    onClick: () => void handleInsertPassage(p.id),
                                    style: { ...insertBtn, padding: "2px 6px", fontSize: 10.5 },
                                    children: insertingKey === p.id ? "\u2026" : "+"
                                  }
                                )
                              ]
                            },
                            p.id
                          ))
                        }
                      ) : null
                    ]
                  },
                  item.sourceId
                );
              })
            ]
          }
        ),
        onOpenFundus ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "div",
          {
            style: {
              display: "flex",
              justifyContent: "flex-end",
              paddingTop: 3,
              borderTop: "1px solid var(--ivory-line, #E3DCD0)"
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                "data-testid": "galley-spotlight-open-fundus",
                onClick: () => {
                  onClose();
                  onOpenFundus();
                },
                style: {
                  ...smallBtn2,
                  background: "transparent",
                  borderColor: "transparent",
                  color: "#3D6B4F",
                  fontWeight: 600,
                  padding: "2px 4px"
                },
                children: isDe ? "\u{1F3DB} Ganzen Fundus \xF6ffnen \u2192" : "\u{1F3DB} Open full Library \u2192"
              }
            )
          }
        ) : null
      ]
    }
  );
}

// src/client/ProofView.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function blockTypeLabel(type, isDe) {
  if (isDe) {
    switch (type) {
      case "header":
        return "Kopfbereich";
      case "heading":
        return "\xDCberschrift";
      case "prose":
        return "Absatz";
      case "source_text":
        return "Quellentext";
      case "task":
        return "Aufgabe";
      case "table":
        return "Tabelle";
      case "callout":
        return "Kasten";
      case "answer":
        return "L\xF6sung";
      default:
        return type;
    }
  }
  switch (type) {
    case "header":
      return "Header";
    case "heading":
      return "Heading";
    case "prose":
      return "Paragraph";
    case "source_text":
      return "Source Text";
    case "task":
      return "Task";
    case "table":
      return "Table";
    case "callout":
      return "Callout";
    case "answer":
      return "Answer";
    default:
      return type;
  }
}
var sheetStripStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 6,
  padding: "5px 10px",
  borderBottom: "1px solid var(--ivory-line, rgba(128,128,128,0.2))",
  background: "var(--ivory-paper, #FAF7F2)",
  fontSize: 12,
  flexShrink: 0
};
var pillBtn = (active) => ({
  color: active ? "var(--ivory-ink, #1C1917)" : "var(--ivory-ink-muted, #57534E)",
  background: active ? "var(--ivory-surface-hover, #E6DFD3)" : "transparent",
  border: active ? "1px solid var(--ivory-line-strong, #CFC6B8)" : "1px solid transparent",
  borderRadius: 6,
  padding: "3px 8px",
  fontSize: 11,
  fontWeight: active ? 600 : 500,
  cursor: "pointer",
  lineHeight: 1.35,
  whiteSpace: "nowrap",
  flexShrink: 0,
  transition: "background 120ms ease, border-color 120ms ease, color 120ms ease"
});
var floatingPillBtn = (active) => ({
  color: active ? "var(--ivory-ink, #1C1917)" : "var(--ivory-ink-muted, #57534E)",
  background: active ? "var(--ivory-surface-hover, #E6DFD3)" : "transparent",
  border: "1px solid transparent",
  borderRadius: 5,
  padding: "2px 7px",
  fontSize: 11,
  fontWeight: active ? 600 : 500,
  cursor: "pointer",
  lineHeight: 1.35,
  whiteSpace: "nowrap"
});
var overlayIconBtn = {
  color: "var(--ivory-ink-muted, #57534E)",
  background: "transparent",
  border: "1px solid var(--ivory-line, #E3DCD0)",
  borderRadius: 5,
  padding: "2px 7px",
  fontSize: 11,
  cursor: "pointer",
  lineHeight: 1.35
};
function ProofView(props) {
  const {
    sheets,
    proofs,
    selectedSheetId,
    selectedBlockId,
    busy,
    locale,
    assets,
    proposals,
    onSelectSheet,
    onSelectBlock,
    onUpdateTargetPages,
    onUpdateOrientation,
    onAddSheet,
    onRenameSheet,
    onRemoveSheet,
    onCommitPatch,
    onUploadAsset,
    onMoveBlock,
    onRemoveBlock,
    onInsertBlock,
    onDecideProposal,
    onResolveAnnotation,
    onUnresolveAnnotation,
    onReferenceInChat,
    onDirtyChange,
    cwd,
    sessionId,
    packetId,
    onAfterExternalInsert,
    onOpenFundus
  } = props;
  const ui = getGalleyStrings(locale).ui;
  const isDe = locale === "de";
  const [zoom, setZoom] = (0, import_react4.useState)("fit");
  const [renamingSheet, setRenamingSheet] = (0, import_react4.useState)(false);
  const [sheetTitleDraft, setSheetTitleDraft] = (0, import_react4.useState)("");
  const [hoveredBlockId, setHoveredBlockId] = (0, import_react4.useState)(null);
  const [hoveredGapKey, setHoveredGapKey] = (0, import_react4.useState)(null);
  const [overlayBlockId, setOverlayBlockId] = (0, import_react4.useState)(null);
  const [overlayFocusNonce, setOverlayFocusNonce] = (0, import_react4.useState)(0);
  const overlaySwitchTimerRef = (0, import_react4.useRef)(null);
  (0, import_react4.useEffect)(() => {
    return () => {
      if (overlaySwitchTimerRef.current) clearTimeout(overlaySwitchTimerRef.current);
    };
  }, []);
  const [sheetMenuOpen, setSheetMenuOpen] = (0, import_react4.useState)(false);
  const [insertPickerAnchor, setInsertPickerAnchor] = (0, import_react4.useState)(null);
  const [spotlightMode, setSpotlightMode] = (0, import_react4.useState)(false);
  const [fundusAvailable, setFundusAvailable] = (0, import_react4.useState)(false);
  (0, import_react4.useEffect)(() => {
    if (!insertPickerAnchor) {
      setSpotlightMode(false);
      return;
    }
    let cancelled = false;
    void probeFundusAvailable().then((ok) => {
      if (!cancelled) setFundusAvailable(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [insertPickerAnchor]);
  const activeSheet = sheets.find((s) => s.id === selectedSheetId) ?? sheets[0];
  const activeProof = proofs.find((p) => p.sheetId === activeSheet?.id);
  (0, import_react4.useEffect)(() => {
    if (!overlayBlockId) return;
    const exists = activeSheet?.blocks.some((b) => b.id === overlayBlockId);
    if (!exists) setOverlayBlockId(null);
  }, [activeSheet, overlayBlockId]);
  (0, import_react4.useEffect)(() => {
    if (!overlayBlockId || typeof window === "undefined") return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOverlayBlockId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayBlockId]);
  const openAnnotatedBlockIds = (0, import_react4.useMemo)(() => {
    const ids = /* @__PURE__ */ new Set();
    for (const ann of activeSheet?.annotations ?? []) {
      if (!ann.resolved) ids.add(ann.blockId);
    }
    return ids;
  }, [activeSheet]);
  const pendingProposalsByBlock = (0, import_react4.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const prop of proposals ?? []) {
      if (prop.status !== "pending") continue;
      const list = map.get(prop.targetBlockId) ?? [];
      list.push(prop);
      map.set(prop.targetBlockId, list);
    }
    return map;
  }, [proposals]);
  const decodedPages = (0, import_react4.useMemo)(() => {
    if (!activeProof?.svgPages) return [];
    return activeProof.svgPages.map((uri) => decodeSvgDataUri(uri));
  }, [activeProof]);
  const selectedBlockPage = selectedBlockId && activeProof?.blockToPage && selectedBlockId in activeProof.blockToPage ? activeProof.blockToPage[selectedBlockId] : null;
  const targetPages = activeSheet?.geometry?.targetPages;
  const orientation = activeSheet?.geometry?.orientation ?? "portrait";
  const overlayBlock = overlayBlockId ? activeSheet?.blocks.find((b) => b.id === overlayBlockId) ?? null : null;
  const overlayBlockIndex = overlayBlock ? activeSheet?.blocks.findIndex((b) => b.id === overlayBlock.id) ?? -1 : -1;
  const overlayProposals = overlayBlock ? pendingProposalsByBlock.get(overlayBlock.id) ?? [] : [];
  const overlayAnnotations = overlayBlock ? (activeSheet?.annotations ?? []).filter((a) => a.blockId === overlayBlock.id) : [];
  const allSheetBlockIds = (0, import_react4.useMemo)(
    () => (activeSheet?.blocks ?? []).map((b) => b.id),
    [activeSheet]
  );
  const onPaperWheel = (0, import_react4.useCallback)((e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom((z) => paperZoomFromWheelDelta(z, e.deltaY));
  }, []);
  const closeOverlayClean = () => {
    if (overlaySwitchTimerRef.current) {
      clearTimeout(overlaySwitchTimerRef.current);
      overlaySwitchTimerRef.current = null;
    }
    setOverlayBlockId(null);
  };
  const handlePaperBlockClick = (blockId) => {
    if (overlaySwitchTimerRef.current) {
      clearTimeout(overlaySwitchTimerRef.current);
      overlaySwitchTimerRef.current = null;
    }
    onSelectBlock(blockId, { focusEditor: true });
    if (onCommitPatch && onUploadAsset) {
      const openTarget = () => {
        setOverlayBlockId(blockId);
        setOverlayFocusNonce((n) => n + 1);
        if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
          try {
            window.dispatchEvent(new CustomEvent("ivory:focus-paper-edit"));
          } catch {
          }
        }
      };
      if (overlayBlockId && overlayBlockId !== blockId) {
        setOverlayBlockId(null);
        overlaySwitchTimerRef.current = setTimeout(() => {
          overlaySwitchTimerRef.current = null;
          openTarget();
        }, 90);
      } else {
        openTarget();
      }
    }
  };
  const activeSheetIndex = Math.max(
    0,
    sheets.findIndex((s) => s.id === activeSheet?.id)
  );
  const handleInsertNewBlock = async (type) => {
    if (!activeSheet || !onInsertBlock) return;
    const afterId = insertPickerAnchor?.kind === "after" ? insertPickerAnchor.blockId : void 0;
    const beforeId = insertPickerAnchor?.kind === "before" ? insertPickerAnchor.blockId : void 0;
    setInsertPickerAnchor(null);
    const starter = createStarterBlockPayload(type);
    const createdId = await onInsertBlock(activeSheet.id, starter, afterId, beforeId);
    if (createdId) {
      handlePaperBlockClick(createdId);
    }
  };
  const QUICK_BLOCK_TYPES = [
    { type: "heading", icon: "\xA7" },
    { type: "prose", icon: "\xB6" },
    { type: "task", icon: "\u2611" },
    { type: "table", icon: "\u229E" },
    { type: "callout", icon: "\u25C6" },
    { type: "source_text", icon: "\u275D" },
    { type: "answer", icon: "\u2713" },
    { type: "header", icon: "\u25A4" }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { position: "relative", display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { ...sheetStripStyle, position: "relative" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 4,
            minWidth: 0,
            flex: 1,
            overflow: "hidden"
          },
          children: sheets.length <= 3 ? sheets.map((sh) => {
            const pr = proofs.find((p) => p.sheetId === sh.id);
            const hasOverflow = (pr?.overflowLinesOnLastPage ?? 0) > 0;
            const active = sh.id === activeSheet?.id;
            return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                title: sh.title,
                "data-testid": `galley-sheet-tab-${sh.id}`,
                onClick: () => {
                  setRenamingSheet(false);
                  setOverlayBlockId(null);
                  setSheetMenuOpen(false);
                  onSelectSheet(sh.id);
                },
                style: {
                  ...pillBtn(active),
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  flex: "0 1 auto",
                  minWidth: 0,
                  maxWidth: 220,
                  overflow: "hidden",
                  borderColor: hasOverflow ? "#d97706" : active ? "var(--ivory-line-strong, #CFC6B8)" : "transparent"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }, children: sh.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { opacity: 0.62, fontWeight: 400, flexShrink: 0 }, children: [
                    "(",
                    pr?.pages ?? 0,
                    isDe ? " S." : "p",
                    ")"
                  ] }),
                  hasOverflow ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { color: "#d97706", flexShrink: 0 }, children: "\u26A0" }) : null
                ]
              },
              sh.id
            );
          }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 4, minWidth: 0, maxWidth: "100%", overflow: "hidden" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                title: isDe ? "Vorheriger Bogen" : "Previous sheet",
                disabled: activeSheetIndex <= 0,
                onClick: () => {
                  const prev = sheets[activeSheetIndex - 1];
                  if (prev) {
                    setOverlayBlockId(null);
                    setSheetMenuOpen(false);
                    onSelectSheet(prev.id);
                  }
                },
                style: { ...pillBtn(false), opacity: activeSheetIndex <= 0 ? 0.35 : 1, padding: "3px 6px" },
                children: "\u2039"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                title: activeSheet?.title ?? ui.sheet,
                "data-testid": "galley-sheet-dropdown-btn",
                onClick: () => setSheetMenuOpen((v) => !v),
                style: {
                  ...pillBtn(true),
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  flex: "0 1 auto",
                  minWidth: 0,
                  maxWidth: 340,
                  overflow: "hidden"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }, children: activeSheet?.title ?? ui.sheet }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { opacity: 0.65, fontWeight: 400, fontSize: 10, flexShrink: 0 }, children: [
                    activeSheetIndex + 1,
                    "/",
                    sheets.length,
                    " \xB7 ",
                    activeProof?.pages ?? 0,
                    isDe ? " S." : "p"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { opacity: 0.7, flexShrink: 0 }, children: sheetMenuOpen ? "\u25B4" : "\u25BE" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                title: isDe ? "N\xE4chster Bogen" : "Next sheet",
                disabled: activeSheetIndex >= sheets.length - 1,
                onClick: () => {
                  const next = sheets[activeSheetIndex + 1];
                  if (next) {
                    setOverlayBlockId(null);
                    setSheetMenuOpen(false);
                    onSelectSheet(next.id);
                  }
                },
                style: {
                  ...pillBtn(false),
                  opacity: activeSheetIndex >= sheets.length - 1 ? 0.35 : 1,
                  padding: "3px 6px"
                },
                children: "\u203A"
              }
            )
          ] })
        }
      ),
      sheetMenuOpen && sheets.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "div",
        {
          "data-testid": "galley-sheet-dropdown-menu",
          style: {
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 10,
            zIndex: 40,
            minWidth: 280,
            maxWidth: 420,
            maxHeight: 320,
            overflowY: "auto",
            padding: 6,
            borderRadius: 8,
            background: "var(--ivory-paper, #FAF7F2)",
            border: "1px solid var(--ivory-line-strong, #CFC6B8)",
            boxShadow: "0 10px 28px rgba(28, 25, 23, 0.16)",
            display: "flex",
            flexDirection: "column",
            gap: 3
          },
          children: sheets.map((sh, i) => {
            const pr = proofs.find((p) => p.sheetId === sh.id);
            const hasOverflow = (pr?.overflowLinesOnLastPage ?? 0) > 0;
            const active = sh.id === activeSheet?.id;
            return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                "data-testid": `galley-sheet-tab-${sh.id}`,
                onClick: () => {
                  setRenamingSheet(false);
                  setOverlayBlockId(null);
                  setSheetMenuOpen(false);
                  onSelectSheet(sh.id);
                },
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  width: "100%",
                  textAlign: "left",
                  padding: "6px 9px",
                  borderRadius: 6,
                  border: active ? "1px solid var(--ivory-line-strong, #CFC6B8)" : "1px solid transparent",
                  background: active ? "var(--ivory-surface-hover, #E6DFD3)" : "transparent",
                  color: "var(--ivory-ink, #1C1917)",
                  fontSize: 12,
                  fontWeight: active ? 600 : 400,
                  cursor: "pointer"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { opacity: 0.55, marginRight: 6 }, children: [
                      i + 1,
                      "."
                    ] }),
                    sh.title
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { fontSize: 11, opacity: 0.7, flexShrink: 0 }, children: [
                    pr?.pages ?? 0,
                    " ",
                    isDe ? "S." : "p",
                    hasOverflow ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { color: "#d97706", marginLeft: 4 }, children: "\u26A0" }) : null
                  ] })
                ]
              },
              sh.id
            );
          })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }, children: activeSheet && renamingSheet ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "input",
          {
            "aria-label": ui.renameSheet,
            value: sheetTitleDraft,
            autoFocus: true,
            onChange: (e) => setSheetTitleDraft(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter" && sheetTitleDraft.trim()) {
                setRenamingSheet(false);
                onRenameSheet(activeSheet.id, sheetTitleDraft.trim());
              } else if (e.key === "Escape") {
                setRenamingSheet(false);
              }
            },
            style: {
              color: "inherit",
              background: "var(--ivory-paper, #FAF7F2)",
              border: "1px solid var(--ivory-line-strong, #CFC6B8)",
              borderRadius: 5,
              padding: "2px 6px",
              fontSize: 11,
              width: 120
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            onClick: () => {
              if (sheetTitleDraft.trim()) {
                setRenamingSheet(false);
                onRenameSheet(activeSheet.id, sheetTitleDraft.trim());
              }
            },
            style: pillBtn(true),
            children: "\u2713"
          }
        )
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            "data-testid": "galley-add-sheet-btn",
            title: ui.addSheet,
            disabled: busy,
            onClick: () => onAddSheet(),
            style: { ...pillBtn(false), border: "1px solid var(--ivory-line, #E3DCD0)" },
            children: ui.addSheet
          }
        ),
        activeSheet && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            title: ui.renameSheet,
            onClick: () => {
              setSheetTitleDraft(activeSheet.title);
              setRenamingSheet(true);
            },
            style: pillBtn(false),
            children: "\u270E"
          }
        ),
        activeSheet && sheets.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            "data-testid": "galley-remove-sheet-btn",
            title: ui.removeSheet,
            disabled: busy,
            onClick: () => onRemoveSheet(activeSheet.id),
            style: pillBtn(false),
            children: "\u2715"
          }
        )
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "div",
      {
        "data-testid": "galley-proof-scroll",
        onWheel: onPaperWheel,
        onMouseDown: () => {
          if (sheetMenuOpen) setSheetMenuOpen(false);
          if (insertPickerAnchor) setInsertPickerAnchor(null);
        },
        onClick: () => {
          if (overlayBlockId) closeOverlayClean();
        },
        style: {
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "auto",
          padding: "16px 5% 76px",
          background: "var(--ivory-desk, #EFE9DF)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          scrollBehavior: "smooth"
        },
        children: [
          activeProof?.compileError && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "div",
            {
              "data-testid": "galley-compile-error",
              style: {
                width: "100%",
                maxWidth: 620,
                boxSizing: "border-box",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #B3402A",
                background: "var(--ivory-correction-soft, #F7EAE6)",
                fontSize: 12
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { fontWeight: 700, color: "#B3402A", marginBottom: 4 }, children: [
                  "Typst compile error \xB7 ",
                  activeSheet?.title ?? selectedSheetId
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("code", { style: { display: "block", whiteSpace: "pre-wrap", wordBreak: "break-word", fontSize: 11 }, children: activeProof.compileError.message }),
                activeProof.compileError.blockId && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => handlePaperBlockClick(activeProof.compileError.blockId),
                    style: { ...pillBtn(false), marginTop: 6, borderColor: "#B3402A", color: "#B3402A" },
                    children: activeProof.compileError.blockId
                  }
                )
              ]
            }
          ),
          !activeProof?.compileError && decodedPages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { opacity: 0.65, fontSize: 12, padding: 28 }, children: isDe ? "Noch kein Fahnenabzug vorhanden." : "No galley proof available." }),
          decodedPages.map((svgMarkup, idx) => {
            const total = activeProof?.pages ?? decodedPages.length;
            const dims = activeProof?.perPage?.[idx] ?? { wPt: 595, hPt: 842 };
            const isLandscapePage = dims.wPt > dims.hPt;
            const baseMaxWidth = isLandscapePage ? 1160 : 940;
            const isLastPage = idx === total - 1;
            const overflowText = isLastPage ? formatOverflowBanner(activeProof?.overflowLinesOnLastPage ?? 0, targetPages) : null;
            const isFocusedPage = selectedBlockPage === idx;
            const pageHitBands = (activeProof?.hitBands ?? []).filter((b) => b.pageIndex === idx);
            const widthStyle = paperPageWidthStyle(zoom, baseMaxWidth);
            return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "div",
              {
                "data-testid": `galley-proof-page-${idx + 1}`,
                style: {
                  ...widthStyle,
                  display: "flex",
                  flexDirection: "column",
                  gap: 5
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                    "div",
                    {
                      style: {
                        position: "relative",
                        background: "#ffffff",
                        color: "#000000",
                        borderRadius: 4,
                        overflow: "hidden",
                        boxShadow: isFocusedPage ? "0 0 0 1.5px rgba(61,107,79,0.55), 0 8px 28px rgba(28,25,23,0.12)" : "0 4px 20px rgba(28,25,23,0.10), 0 1px 3px rgba(28,25,23,0.06)",
                        border: overflowText ? "1.5px solid #d97706" : "1px solid rgba(28,25,23,0.08)"
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { dangerouslySetInnerHTML: { __html: svgMarkup } }),
                        pageHitBands.map((band) => {
                          const { topPct, heightPct } = hitBandToPercentRect(band, dims.hPt);
                          const isHovered = hoveredBlockId === band.blockId;
                          const isSelected = selectedBlockId === band.blockId || overlayBlockId === band.blockId;
                          const hasOpenNote = openAnnotatedBlockIds.has(band.blockId);
                          const blockProposals = pendingProposalsByBlock.get(band.blockId) ?? [];
                          const hasProposal = blockProposals.length > 0;
                          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                            "button",
                            {
                              type: "button",
                              "data-testid": `galley-hitband-${band.blockId}-p${idx + 1}`,
                              "aria-label": `Edit block ${band.blockId}`,
                              title: ui.clickToEditPaper,
                              onMouseEnter: () => setHoveredBlockId(band.blockId),
                              onMouseLeave: () => setHoveredBlockId((cur) => cur === band.blockId ? null : cur),
                              onClick: (ev) => {
                                ev.stopPropagation();
                                handlePaperBlockClick(band.blockId);
                              },
                              style: {
                                position: "absolute",
                                left: "2.5%",
                                right: "2.5%",
                                top: `${topPct}%`,
                                height: `${heightPct}%`,
                                padding: 0,
                                margin: 0,
                                cursor: "pointer",
                                borderRadius: 4,
                                background: hasProposal ? isHovered ? "rgba(61, 107, 79, 0.14)" : "rgba(61, 107, 79, 0.07)" : isHovered ? "rgba(61, 107, 79, 0.08)" : isSelected ? "rgba(61, 107, 79, 0.04)" : hasOpenNote ? "rgba(217, 119, 6, 0.05)" : "transparent",
                                border: isHovered ? "1px dashed rgba(61, 107, 79, 0.55)" : hasProposal ? "1px solid rgba(61, 107, 79, 0.35)" : "1px solid transparent",
                                borderLeft: hasProposal || isHovered || isSelected ? "3px solid #3D6B4F" : hasOpenNote ? "3px solid #d97706" : "3px solid transparent",
                                transition: "background 110ms ease, border-color 110ms ease"
                              },
                              children: [
                                hasOpenNote && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                                  "span",
                                  {
                                    "data-testid": `galley-hitband-pin-${band.blockId}`,
                                    style: {
                                      position: "absolute",
                                      top: 3,
                                      left: 4,
                                      fontSize: 9,
                                      fontWeight: 600,
                                      lineHeight: 1.2,
                                      padding: "1px 5px",
                                      borderRadius: 4,
                                      background: "#d97706",
                                      color: "#ffffff",
                                      pointerEvents: "none"
                                    },
                                    children: [
                                      "\u{1F4CC} ",
                                      ui.openNoteBadge
                                    ]
                                  }
                                ),
                                hasProposal && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                                  "span",
                                  {
                                    style: {
                                      position: "absolute",
                                      top: 3,
                                      right: 4,
                                      fontSize: 9,
                                      fontWeight: 600,
                                      lineHeight: 1.2,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background: "#3D6B4F",
                                      color: "#ffffff",
                                      pointerEvents: "none",
                                      boxShadow: "0 1px 3px rgba(0,0,0,0.16)"
                                    },
                                    children: [
                                      "\u2713 ",
                                      ui.proposalBadge
                                    ]
                                  }
                                ),
                                !hasProposal && (isHovered || isSelected) && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                                  "span",
                                  {
                                    style: {
                                      position: "absolute",
                                      top: 3,
                                      right: 4,
                                      fontSize: 9,
                                      fontWeight: 600,
                                      lineHeight: 1.2,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background: "rgba(28, 25, 23, 0.82)",
                                      color: "#FAF7F2",
                                      pointerEvents: "none"
                                    },
                                    children: [
                                      "\u270E ",
                                      ui.editBlock
                                    ]
                                  }
                                )
                              ]
                            },
                            `${idx}-${band.blockId}`
                          );
                        }),
                        onInsertBlock && computeInsertGaps(pageHitBands, dims.hPt, idx === 0).map((gap) => {
                          const isGapActive = insertPickerAnchor?.kind === gap.kind && insertPickerAnchor.blockId === gap.blockId || hoveredGapKey === gap.key;
                          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                            "button",
                            {
                              type: "button",
                              "data-testid": `galley-insert-gap-${gap.key}`,
                              "aria-label": gap.kind === "before" ? isDe ? `Block vor ${gap.blockId} einf\xFCgen` : `Insert block before ${gap.blockId}` : isDe ? `Block nach ${gap.blockId} einf\xFCgen` : `Insert block after ${gap.blockId}`,
                              title: gap.kind === "before" ? isDe ? "Neuen Block hier oben einf\xFCgen" : "Insert block above" : isDe ? "Neuen Block hier einf\xFCgen" : "Insert block here",
                              disabled: busy,
                              onMouseEnter: () => setHoveredGapKey(gap.key),
                              onMouseLeave: () => setHoveredGapKey((cur) => cur === gap.key ? null : cur),
                              onClick: (ev) => {
                                ev.stopPropagation();
                                setInsertPickerAnchor(
                                  (cur) => cur && cur.kind === gap.kind && cur.blockId === gap.blockId ? null : { kind: gap.kind, blockId: gap.blockId }
                                );
                              },
                              style: {
                                position: "absolute",
                                left: "2.5%",
                                right: "2.5%",
                                top: `${gap.topPct}%`,
                                height: 12,
                                transform: "translateY(-50%)",
                                zIndex: 6,
                                padding: 0,
                                margin: 0,
                                border: "none",
                                background: "transparent",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                opacity: isGapActive ? 1 : 0,
                                transition: "opacity 120ms ease"
                              },
                              children: [
                                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                                  "span",
                                  {
                                    "aria-hidden": "true",
                                    style: {
                                      position: "absolute",
                                      left: 0,
                                      right: 0,
                                      height: 1.5,
                                      background: "rgba(61, 107, 79, 0.72)",
                                      pointerEvents: "none"
                                    }
                                  }
                                ),
                                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                                  "span",
                                  {
                                    "aria-hidden": "true",
                                    style: {
                                      position: "relative",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      width: 18,
                                      height: 18,
                                      borderRadius: 999,
                                      background: "#3D6B4F",
                                      color: "#FAF7F2",
                                      fontSize: 12,
                                      fontWeight: 700,
                                      lineHeight: 1,
                                      boxShadow: "0 1px 4px rgba(28, 25, 23, 0.22)",
                                      pointerEvents: "none"
                                    },
                                    children: "+"
                                  }
                                )
                              ]
                            },
                            gap.key
                          );
                        })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "div",
                    {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 10,
                        color: "var(--ivory-ink-subtle, #8A8379)",
                        letterSpacing: "0.02em"
                      },
                      children: isDe ? `Seite ${idx + 1} von ${total}` : `Page ${idx + 1} of ${total}`
                    }
                  ),
                  overflowText && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                    "div",
                    {
                      "data-testid": "galley-overflow-strip",
                      style: {
                        padding: "6px 10px",
                        borderRadius: 6,
                        background: "rgba(217, 119, 6, 0.14)",
                        border: "1px solid #d97706",
                        color: "#92400e",
                        fontSize: 12,
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                          "\u26A0 ",
                          overflowText
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { fontSize: 11, fontWeight: 400, opacity: 0.9 }, children: ui.overflowHint })
                      ]
                    }
                  )
                ]
              },
              `${activeSheet?.id ?? "s"}-p${idx}`
            );
          })
        ]
      }
    ),
    insertPickerAnchor && onInsertBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      "div",
      {
        "data-testid": "galley-paper-insert-picker",
        style: {
          position: "absolute",
          bottom: overlayBlock ? "calc(min(54%, 440px) + 18px)" : 54,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 35,
          display: "flex",
          flexWrap: spotlightMode ? "nowrap" : "wrap",
          justifyContent: "center",
          gap: 5,
          padding: spotlightMode ? "10px 10px 8px" : "8px 10px",
          borderRadius: 10,
          background: "var(--ivory-paper, #FAF7F2)",
          color: "var(--ivory-ink, #1C1917)",
          border: "1px solid var(--ivory-line-strong, #CFC6B8)",
          boxShadow: "0 10px 28px rgba(28, 25, 23, 0.18)",
          maxWidth: "min(450px, calc(100% - 24px))"
        },
        children: spotlightMode && activeSheet ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          FundusSpotlight,
          {
            isDe,
            cwd,
            sessionId,
            packetId,
            sheetId: activeSheet.id,
            beforeBlockId: insertPickerAnchor.kind === "before" ? insertPickerAnchor.blockId : void 0,
            afterBlockId: insertPickerAnchor.kind === "after" ? insertPickerAnchor.blockId : void 0,
            onBack: () => setSpotlightMode(false),
            onClose: () => {
              setSpotlightMode(false);
              setInsertPickerAnchor(null);
            },
            onOpenFundus,
            onInserted: async (bid) => {
              await onAfterExternalInsert?.(bid);
            }
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          QUICK_BLOCK_TYPES.map((bt) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "button",
            {
              type: "button",
              disabled: busy,
              onClick: () => {
                void handleInsertNewBlock(bt.type);
              },
              style: {
                ...overlayIconBtn,
                background: "var(--ivory-desk, #EFE9DF)",
                color: "var(--ivory-ink, #1C1917)",
                fontWeight: 500,
                padding: "4px 9px"
              },
              children: [
                bt.icon,
                " ",
                blockTypeLabel(bt.type, isDe)
              ]
            },
            bt.type
          )),
          fundusAvailable && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "button",
            {
              type: "button",
              "data-testid": "galley-paper-from-fundus-btn",
              disabled: busy,
              onClick: () => setSpotlightMode(true),
              style: {
                ...overlayIconBtn,
                background: "rgba(61, 107, 79, 0.12)",
                borderColor: "#3D6B4F",
                color: "#3D6B4F",
                fontWeight: 600,
                padding: "4px 9px"
              },
              children: [
                "\u{1F3DB} ",
                isDe ? "Aus Fundus\u2026" : "From Library\u2026"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              type: "button",
              onClick: () => setInsertPickerAnchor(null),
              style: { ...overlayIconBtn, padding: "4px 8px" },
              children: "\u2715"
            }
          )
        ] })
      }
    ),
    !overlayBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "div",
      {
        "data-testid": "galley-floating-controls",
        style: {
          position: "absolute",
          bottom: 12,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 15,
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 8px",
          borderRadius: 999,
          background: "var(--ivory-paper-translucent, rgba(250, 247, 242, 0.94))",
          color: "var(--ivory-ink, #1C1917)",
          backdropFilter: "blur(8px)",
          border: "1px solid var(--ivory-line-strong, #CFC6B8)",
          boxShadow: "0 4px 16px rgba(28, 25, 23, 0.12)",
          fontSize: 11,
          maxWidth: "calc(100% - 24px)"
        },
        children: [
          activeSheet && onInsertBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                "data-testid": "galley-paper-add-block-btn",
                disabled: busy,
                onClick: () => setInsertPickerAnchor((cur) => cur?.kind === "end" ? null : { kind: "end" }),
                style: {
                  ...floatingPillBtn(insertPickerAnchor?.kind === "end"),
                  background: "#3D6B4F",
                  color: "#FAF7F2",
                  fontWeight: 600,
                  borderRadius: 999,
                  padding: "2px 9px"
                },
                children: ui.addBlock
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { width: 1, height: 14, background: "var(--ivory-line, #E3DCD0)" } })
          ] }),
          activeSheet && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                "data-testid": "galley-orientation-btn",
                title: orientation === "landscape" ? ui.landscape : ui.portrait,
                disabled: busy,
                onClick: () => onUpdateOrientation(
                  activeSheet.id,
                  orientation === "landscape" ? "portrait" : "landscape"
                ),
                style: floatingPillBtn(orientation === "landscape"),
                children: orientation === "landscape" ? `\u25AD ${ui.landscape}` : `\u25AF ${ui.portrait}`
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { width: 1, height: 14, background: "var(--ivory-line, #E3DCD0)" } }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "label",
              {
                style: { display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--ivory-ink-muted, #57534E)" },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
                    ui.targetLabel,
                    ":"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                    "select",
                    {
                      "aria-label": ui.targetLabel,
                      value: targetPages === void 0 ? "" : String(targetPages),
                      onChange: (e) => {
                        const v = e.target.value;
                        onUpdateTargetPages(activeSheet.id, v === "" ? null : Number(v));
                      },
                      style: {
                        color: "var(--ivory-ink, #1C1917)",
                        background: "transparent",
                        border: "none",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        padding: "1px 2px"
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: ui.targetUnbounded }),
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "1", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: ui.pageUnit(1) }),
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "2", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: ui.pageUnit(2) }),
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "3", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: ui.pageUnit(3) }),
                        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "4", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: ui.pageUnit(4) })
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { width: 1, height: 14, background: "var(--ivory-line, #E3DCD0)" } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "div",
            {
              "data-testid": "galley-paper-zoom",
              role: "group",
              "aria-label": "Paper zoom",
              style: { display: "inline-flex", gap: 2, alignItems: "center" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-zoom-out",
                    onClick: () => setZoom((z) => stepPaperZoom(z, -1)),
                    style: floatingPillBtn(false),
                    children: ui.zoomOut
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-zoom-label",
                    onClick: () => setZoom(100),
                    style: floatingPillBtn(zoom !== "fit"),
                    children: paperZoomLabel(zoom, ui.zoomFit)
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-zoom-in",
                    onClick: () => setZoom((z) => stepPaperZoom(z, 1)),
                    style: floatingPillBtn(false),
                    children: ui.zoomIn
                  }
                ),
                zoom !== "fit" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-zoom-fit",
                    onClick: () => setZoom("fit"),
                    style: floatingPillBtn(false),
                    children: ui.zoomFit
                  }
                )
              ]
            }
          )
        ]
      }
    ),
    overlayBlock && onCommitPatch && onUploadAsset && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "div",
      {
        "data-testid": "galley-paper-overlay",
        style: {
          position: "absolute",
          left: 12,
          right: 12,
          bottom: 12,
          zIndex: 30,
          maxHeight: "min(54%, 440px)",
          display: "flex",
          flexDirection: "column",
          borderRadius: 10,
          background: "var(--ivory-paper, #FAF7F2)",
          color: "var(--ivory-ink, #1C1917)",
          border: "1px solid var(--ivory-line-strong, #CFC6B8)",
          boxShadow: "0 12px 36px rgba(28, 25, 23, 0.22), 0 2px 8px rgba(28, 25, 23, 0.08)",
          overflow: "hidden"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
                padding: "7px 10px",
                background: "var(--ivory-desk, #EFE9DF)",
                borderBottom: "1px solid var(--ivory-line, #E3DCD0)",
                fontSize: 12
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "span",
                    {
                      style: {
                        fontWeight: 600,
                        color: "var(--ivory-ink, #1C1917)"
                      },
                      children: blockTypeLabel(overlayBlock.type, isDe)
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "span",
                    {
                      style: {
                        fontSize: 10,
                        padding: "1px 6px",
                        borderRadius: 999,
                        background: overlayBlock.origin === "human" ? "var(--ivory-verified-soft, #E8F0EB)" : "rgba(128,128,128,0.12)",
                        color: overlayBlock.origin === "human" ? "var(--ivory-verified, #3D6B4F)" : "var(--ivory-ink-muted, #57534E)",
                        fontWeight: 600
                      },
                      children: overlayBlock.origin === "human" ? isDe ? "Eigene Hand" : "Human" : "KI"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
                  onInsertBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "button",
                    {
                      type: "button",
                      disabled: busy,
                      title: isDe ? "Neuen Block darunter einf\xFCgen" : "Insert new block below",
                      onClick: () => setInsertPickerAnchor(
                        (cur) => cur?.kind === "after" && cur.blockId === overlayBlock.id ? null : { kind: "after", blockId: overlayBlock.id }
                      ),
                      style: { ...overlayIconBtn, borderColor: "#3D6B4F", color: "#3D6B4F", fontWeight: 600 },
                      children: "+"
                    }
                  ),
                  onMoveBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                      "button",
                      {
                        type: "button",
                        disabled: busy || overlayBlockIndex <= 0,
                        title: isDe ? "Nach oben" : "Move up",
                        onClick: () => {
                          void onMoveBlock(overlayBlock.id, "up");
                        },
                        style: { ...overlayIconBtn, opacity: overlayBlockIndex <= 0 ? 0.35 : 1 },
                        children: "\u2191"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                      "button",
                      {
                        type: "button",
                        disabled: busy || overlayBlockIndex < 0 || overlayBlockIndex >= (activeSheet?.blocks.length ?? 1) - 1,
                        title: isDe ? "Nach unten" : "Move down",
                        onClick: () => {
                          void onMoveBlock(overlayBlock.id, "down");
                        },
                        style: {
                          ...overlayIconBtn,
                          opacity: overlayBlockIndex >= (activeSheet?.blocks.length ?? 1) - 1 ? 0.35 : 1
                        },
                        children: "\u2193"
                      }
                    )
                  ] }),
                  onReferenceInChat && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "button",
                    {
                      type: "button",
                      title: isDe ? "Im Chat referenzieren" : "Reference in chat",
                      onClick: () => onReferenceInChat(overlayBlock.id),
                      style: overlayIconBtn,
                      children: "\u{1F4AC}"
                    }
                  ),
                  onRemoveBlock && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "button",
                    {
                      type: "button",
                      disabled: busy,
                      title: isDe ? "Block entfernen" : "Delete block",
                      onClick: () => {
                        void onRemoveBlock(overlayBlock.id);
                        setOverlayBlockId(null);
                      },
                      style: { ...overlayIconBtn, color: "#B3402A", borderColor: "rgba(179,64,42,0.3)" },
                      children: "\u2715"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-paper-overlay-close",
                      onClick: () => setOverlayBlockId(null),
                      style: {
                        ...overlayIconBtn,
                        background: "var(--ivory-ink, #1C1917)",
                        color: "var(--ivory-paper, #FAF7F2)",
                        borderColor: "var(--ivory-ink, #1C1917)",
                        fontWeight: 600
                      },
                      children: ui.closeOverlay
                    }
                  )
                ] })
              ]
            }
          ),
          overlayProposals.length > 0 && onDecideProposal && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "div",
            {
              style: {
                padding: "7px 10px",
                background: "var(--ivory-verified-soft, #E8F0EB)",
                borderBottom: "1px solid rgba(61, 107, 79, 0.25)",
                display: "flex",
                flexDirection: "column",
                gap: 5,
                fontSize: 11
              },
              children: overlayProposals.map((prop) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                "div",
                {
                  style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { fontWeight: 600, color: "#3D6B4F" }, children: isDe ? "KI-\xC4nderungsvorschlag liegt vor" : "Pending AI proposal" }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { display: "flex", gap: 5 }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => {
                            void onDecideProposal(prop.id, "accept");
                          },
                          style: { ...overlayIconBtn, borderColor: "#3D6B4F", color: "#3D6B4F", fontWeight: 600 },
                          children: ui.accept
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => {
                            void onDecideProposal(prop.id, "accept", { reExport: true });
                          },
                          style: { ...overlayIconBtn, background: "#3D6B4F", borderColor: "#3D6B4F", color: "#FAF7F2", fontWeight: 600 },
                          children: ui.acceptAndPdf
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => {
                            void onDecideProposal(prop.id, "revert");
                          },
                          style: overlayIconBtn,
                          children: ui.revert
                        }
                      )
                    ] })
                  ]
                },
                prop.id
              ))
            }
          ),
          overlayAnnotations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "div",
            {
              "data-testid": "galley-paper-overlay-notes",
              style: {
                padding: "7px 10px",
                background: "rgba(217, 119, 6, 0.08)",
                borderBottom: "1px solid rgba(217, 119, 6, 0.25)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 11.5
              },
              children: overlayAnnotations.map((ann) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 8,
                    opacity: ann.resolved ? 0.62 : 1
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { minWidth: 0, flex: 1, lineHeight: 1.4 }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                        "span",
                        {
                          style: {
                            fontWeight: 600,
                            color: ann.resolved ? "#3D6B4F" : "#b45309",
                            marginRight: 6
                          },
                          children: [
                            ann.resolved ? "\u2713" : "\u{1F4CC}",
                            " ",
                            ann.author === "human" ? isDe ? "Notiz" : "Note" : isDe ? "Lektorat" : "Review",
                            ":"
                          ]
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { color: "var(--ivory-ink, #1C1917)" }, children: serializeInlines(ann.body) })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { display: "flex", gap: 4, flexShrink: 0 }, children: [
                      !ann.resolved && onResolveAnnotation && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => {
                            void onResolveAnnotation(overlayBlock.id, ann.id);
                          },
                          style: { ...overlayIconBtn, borderColor: "#3D6B4F", color: "#3D6B4F", fontWeight: 600 },
                          children: isDe ? "\u2713 Erledigt" : "\u2713 Resolve"
                        }
                      ),
                      ann.resolved && onUnresolveAnnotation && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                        "button",
                        {
                          type: "button",
                          disabled: busy,
                          onClick: () => {
                            void onUnresolveAnnotation(overlayBlock.id, ann.id);
                          },
                          style: overlayIconBtn,
                          children: isDe ? "\u21BA \xD6ffnen" : "\u21BA Reopen"
                        }
                      )
                    ] })
                  ]
                },
                ann.id
              ))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { overflowY: "auto", padding: "10px 12px" }, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            BlockEditor,
            {
              block: overlayBlock,
              allBlockIds: allSheetBlockIds,
              assets: assets ?? {},
              busy: Boolean(busy),
              locale,
              focusNonce: overlayFocusNonce,
              onCommitPatch: async (blockId, patch, baseHash) => {
                const outcome = await onCommitPatch(blockId, patch, baseHash);
                return outcome;
              },
              onUploadAsset,
              onDirtyChange
            },
            overlayBlock.id
          ) })
        ]
      }
    )
  ] });
}

// src/client/GalleyBody.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function useNoopSessions(selector) {
  return selector({ byId: {} });
}
var STORAGE_MODE_KEY = "dsh-galley:layout-override";
function readStoredOverride() {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_MODE_KEY);
    if (v === "wide" || v === "narrow" || v === "auto") return v;
  } catch {
  }
  return "auto";
}
var headerBtn = {
  color: "var(--ivory-ink, inherit)",
  background: "transparent",
  border: "1px solid var(--ivory-line, rgba(128,128,128,0.28))",
  borderRadius: 6,
  padding: "3px 8px",
  fontSize: 11,
  fontWeight: 500,
  cursor: "pointer",
  lineHeight: 1.35,
  whiteSpace: "nowrap",
  transition: "background 120ms ease, border-color 120ms ease"
};
function GalleyBody(props = {}) {
  const { sessionId, useSessions = useNoopSessions, onOpenFundus } = props;
  const cleanSessionId = typeof sessionId === "string" && sessionId.trim() ? sessionId.trim() : null;
  const sessionCwd = useSessions((sessions) => {
    if (!cleanSessionId) return null;
    const cwd = sessions.byId[cleanSessionId]?.cwd;
    return typeof cwd === "string" && cwd.trim() ? cwd.trim() : null;
  });
  const sessionTitle = useSessions((sessions) => {
    if (!cleanSessionId) return null;
    const title = sessions.byId[cleanSessionId]?.title;
    return typeof title === "string" && title.trim() ? title.trim() : null;
  });
  const rootRef = (0, import_react5.useRef)(null);
  const [paneWidth, setPaneWidth] = (0, import_react5.useState)(520);
  const [layoutOverride, setLayoutOverride] = (0, import_react5.useState)(() => readStoredOverride());
  const [narrowTab, setNarrowTab] = (0, import_react5.useState)("proof");
  const [health, setHealth] = (0, import_react5.useState)(null);
  const [payload, setPayload] = (0, import_react5.useState)(null);
  const [reconnecting, setReconnecting] = (0, import_react5.useState)(false);
  const [actionError, setActionError] = (0, import_react5.useState)(null);
  const [statusToast, setStatusToast] = (0, import_react5.useState)(null);
  const [busy, setBusy] = (0, import_react5.useState)(false);
  const [selectedSheetId, setSelectedSheetId] = (0, import_react5.useState)("s1");
  const [selectedBlockId, setSelectedBlockId] = (0, import_react5.useState)(null);
  const [focusRequest, setFocusRequest] = (0, import_react5.useState)(null);
  const [colophonDraft, setColophonDraft] = (0, import_react5.useState)("");
  const [editingCustomColophon, setEditingCustomColophon] = (0, import_react5.useState)(false);
  const [showMappenDrawer, setShowMappenDrawer] = (0, import_react5.useState)(false);
  const [renamingPacket, setRenamingPacket] = (0, import_react5.useState)(false);
  const [packetTitleDraft, setPacketTitleDraft] = (0, import_react5.useState)("");
  const [newTitleDraft, setNewTitleDraft] = (0, import_react5.useState)("");
  const [templateSaveDraft, setTemplateSaveDraft] = (0, import_react5.useState)("");
  const [showTemplateSaveInput, setShowTemplateSaveInput] = (0, import_react5.useState)(false);
  const [showExportMenu, setShowExportMenu] = (0, import_react5.useState)(false);
  const [exportedFiles, setExportedFiles] = (0, import_react5.useState)(null);
  const [showPreflightDetails, setShowPreflightDetails] = (0, import_react5.useState)(false);
  const [showStructureDrawer, setShowStructureDrawer] = (0, import_react5.useState)(false);
  const localRevRef = (0, import_react5.useRef)(null);
  const localPacketIdRef = (0, import_react5.useRef)(null);
  const postMutationFlagRef = (0, import_react5.useRef)(false);
  const pollTimerRef = (0, import_react5.useRef)(null);
  const healthOkRef = (0, import_react5.useRef)(false);
  (0, import_react5.useEffect)(() => {
    localRevRef.current = null;
    localPacketIdRef.current = null;
  }, [sessionCwd, cleanSessionId]);
  (0, import_react5.useEffect)(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let rafId = null;
    let lastW = 0;
    const measure = () => {
      rafId = null;
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0 && Math.abs(w - lastW) >= 4) {
        lastW = w;
        setPaneWidth(w);
      }
    };
    measure();
    const ro = new ResizeObserver(() => {
      if (rafId === null && typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(measure);
      } else if (typeof requestAnimationFrame !== "function") {
        measure();
      }
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);
  const pollOnce = (0, import_react5.useCallback)(async (forceFull = false) => {
    try {
      let url = withCwdQuery(STATE_ROUTE, sessionCwd, cleanSessionId);
      if (!cleanSessionId) {
        url += `${url.includes("?") ? "&" : "?"}strictSession=1`;
      }
      const knownRev = forceFull ? null : localRevRef.current;
      const knownPid = forceFull ? null : localPacketIdRef.current;
      if (knownRev !== null && knownRev > 0) {
        url += `${url.includes("?") ? "&" : "?"}rev=${knownRev}`;
        if (knownPid) url += `&knownPacket=${encodeURIComponent(knownPid)}`;
      }
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 304) {
        setReconnecting(false);
        return { hadError: false, revAdvanced: false };
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const prevRev = localRevRef.current;
      localRevRef.current = data.activePacket ? data.rev : 0;
      localPacketIdRef.current = data.activePacket ? data.packetId : null;
      setPayload(data);
      setReconnecting(false);
      if (data.activePacket) {
        setSelectedSheetId((cur) => data.sheetOrder.includes(cur) ? cur : data.activeSheetId);
      }
      return {
        hadError: false,
        revAdvanced: prevRev !== null && data.activePacket && data.rev > prevRev
      };
    } catch {
      setReconnecting(true);
      return { hadError: true, revAdvanced: false };
    }
  }, [sessionCwd, cleanSessionId]);
  (0, import_react5.useEffect)(() => {
    localRevRef.current = null;
    localPacketIdRef.current = null;
    setPayload(null);
  }, [sessionCwd, cleanSessionId]);
  (0, import_react5.useEffect)(() => {
    let disposed = false;
    const probeHealth = async () => {
      try {
        const res = await fetch(HEALTH_ROUTE, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const h = await res.json();
        healthOkRef.current = Boolean(h.ok);
        if (!disposed) setHealth(h);
      } catch (err) {
        healthOkRef.current = false;
        if (!disposed) setHealth({ ok: false, error: String(err) });
      }
    };
    void probeHealth();
    const scheduleNext = (delayMs) => {
      if (disposed) return;
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = window.setTimeout(runTick, delayMs);
    };
    const runTick = async () => {
      if (disposed) return;
      const hidden = typeof document !== "undefined" ? document.hidden : false;
      if (hidden) {
        scheduleNext(nextPollDelayMs({ hidden: true, hadError: false, postMutation: false, revAdvanced: false }));
        return;
      }
      const wasPostMutation = postMutationFlagRef.current;
      postMutationFlagRef.current = false;
      const { hadError, revAdvanced } = await pollOnce(false);
      if (hadError) {
        healthOkRef.current = false;
        if (!disposed) setHealth({ ok: false, error: "offline" });
      } else if (!healthOkRef.current) {
        void probeHealth();
      }
      const delay = nextPollDelayMs({
        hidden: false,
        hadError,
        postMutation: wasPostMutation,
        revAdvanced
      });
      scheduleNext(delay);
    };
    void runTick();
    const onVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        void runTick();
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      disposed = true;
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, [pollOnce]);
  const postJsonDetailed = (0, import_react5.useCallback)(
    async (path, body, refreshFull = false) => {
      setBusy(true);
      setActionError(null);
      try {
        const payloadWithCtx = {
          ...body,
          ...sessionCwd ? { cwd: sessionCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        };
        const res = await fetch(withCwdQuery(path, sessionCwd, cleanSessionId), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payloadWithCtx)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          const msg = typeof data.message === "string" ? data.message : `HTTP ${res.status}`;
          setActionError(`${data.code ?? "ERROR"}: ${msg}`);
          if (res.status === 409) {
            await pollOnce(true);
          }
          return { ok: false, status: res.status, data };
        }
        postMutationFlagRef.current = true;
        await pollOnce(refreshFull);
        return { ok: true, status: res.status, data };
      } catch (err) {
        setReconnecting(true);
        setActionError(err instanceof Error ? err.message : String(err));
        return { ok: false, status: 0, data: null };
      } finally {
        setBusy(false);
      }
    },
    [pollOnce, sessionCwd, cleanSessionId]
  );
  const postJson = (0, import_react5.useCallback)(
    async (path, body, refreshFull = false) => {
      const out = await postJsonDetailed(path, body, refreshFull);
      return out.ok ? out.data : null;
    },
    [postJsonDetailed]
  );
  const handleOpenTemplate = async (bp, customTitle) => {
    setShowMappenDrawer(false);
    const templateId = typeof bp === "string" ? bp : bp.id;
    const defaultTitle = typeof bp !== "string" ? bp.title : templateId === "worksheet" ? "Problem Sheet" : templateId === "rfc" ? "Engineering RFC" : "Document";
    const defaultColophon = typeof bp !== "string" && bp.colophon !== void 0 ? bp.colophon : "eu-ai-reviewed";
    localRevRef.current = null;
    const res = await postJson(
      EDIT_ROUTE,
      {
        op: "open",
        template: templateId,
        title: customTitle?.trim() || defaultTitle,
        colophon: defaultColophon
      },
      true
    );
    if (res) setNewTitleDraft("");
  };
  const handleSwitchPacket = async (packetId) => {
    setShowMappenDrawer(false);
    localRevRef.current = null;
    await postJson(EDIT_ROUTE, { op: "open", id: packetId }, true);
  };
  const handleDeletePacket = async (packetId) => {
    localRevRef.current = null;
    await postJson(EDIT_ROUTE, { op: "packet-delete", packetId }, true);
  };
  const activeData = payload && payload.activePacket ? payload : null;
  const activeSheet = (0, import_react5.useMemo)(() => {
    if (!activeData) return null;
    return activeData.sheets.find((s) => s.id === selectedSheetId) ?? activeData.sheets[0] ?? null;
  }, [activeData, selectedSheetId]);
  const allBlockIds = (0, import_react5.useMemo)(() => {
    if (!activeData) return [];
    const ids = [];
    for (const s of activeData.sheets) {
      for (const b of s.blocks) ids.push(b.id);
    }
    return ids;
  }, [activeData]);
  const pendingProposalCount = (0, import_react5.useMemo)(() => {
    if (!activeData) return 0;
    let n = 0;
    for (const s of activeData.sheets) {
      for (const p of s.proposals) {
        if (p.status === "pending") n += 1;
      }
    }
    return n;
  }, [activeData]);
  const openSheetAnnotations = (0, import_react5.useMemo)(() => {
    return (activeSheet?.annotations ?? []).filter((a) => !a.resolved);
  }, [activeSheet]);
  const activeFooterMode = (0, import_react5.useMemo)(() => {
    if (editingCustomColophon) return "custom";
    const c = activeData?.colophon;
    if (!c) return "off";
    if (c === true) return "default";
    const low = c.trim().toLowerCase();
    if (low === "eu-ai-reviewed" || low === "reviewed") return "eu-ai-reviewed";
    if (low === "eu-ai-draft" || low === "draft") return "eu-ai-draft";
    return "custom";
  }, [activeData?.colophon, editingCustomColophon]);
  const paneMode = computePaneMode(paneWidth, layoutOverride);
  const setOverridePersisted = (next) => {
    setLayoutOverride(next);
    try {
      globalThis.localStorage?.setItem(STORAGE_MODE_KEY, next);
    } catch {
    }
  };
  const handleMoveBlock = async (sheetId, blockId, direction) => {
    if (!activeData) return;
    const sh = activeData.sheets.find((s) => s.id === sheetId);
    if (!sh) return;
    const idx = sh.blocks.findIndex((b) => b.id === blockId);
    if (idx < 0) return;
    if (direction === "up" && idx > 0) {
      await postJson(EDIT_ROUTE, { op: "move", sheetId, blockId, toBeforeId: sh.blocks[idx - 1].id });
    } else if (direction === "down" && idx < sh.blocks.length - 1) {
      await postJson(EDIT_ROUTE, { op: "move", sheetId, blockId, toAfterId: sh.blocks[idx + 1].id });
    }
  };
  const handleExport = async (format) => {
    setShowExportMenu(false);
    const res = await postJson(EXPORT_ROUTE, {
      format,
      ...sessionTitle ? { sessionTitle } : {}
    });
    if (res && Array.isArray(res.files)) {
      setExportedFiles(res.files);
    }
  };
  const buildDownloadHref = (relPath) => {
    const q = withCwdQuery(`${DOWNLOAD_ROUTE}?path=${encodeURIComponent(relPath)}`, sessionCwd);
    return q;
  };
  const activePacketIdForCollapse = activeData?.packetId ?? null;
  (0, import_react5.useEffect)(() => {
    if (!activePacketIdForCollapse) return;
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      try {
        window.dispatchEvent(new CustomEvent("ivory:focus-paper-edit"));
      } catch {
      }
    }
  }, [activePacketIdForCollapse]);
  const isDeUi = activeData?.locale === "de" || typeof document !== "undefined" && Boolean(document.documentElement?.lang?.toLowerCase().startsWith("de"));
  const ui = getGalleyStrings(isDeUi ? "de" : "en").ui;
  const handleRevealExportFolder = async (relPath) => {
    const effectiveCwd = sessionCwd || activeData?.cwd || "";
    const lastSlash = relPath.lastIndexOf("/");
    const subpath = lastSlash > 0 ? relPath.slice(0, lastSlash) : "galley-exports";
    if (effectiveCwd && typeof fetch === "function") {
      try {
        const res = await fetch("/api/ivory-shell/reveal", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            cwd: effectiveCwd,
            subpath,
            ...cleanSessionId ? { sessionId: cleanSessionId } : {},
            ...sessionTitle ? { sessionTitle } : {}
          })
        });
        if (res.ok) return;
      } catch {
      }
    }
    if (typeof document !== "undefined") {
      const a = document.createElement("a");
      a.href = buildDownloadHref(relPath);
      a.download = "";
      a.click();
    }
  };
  const availableTemplates = payload?.templates ?? [];
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "div",
    {
      ref: rootRef,
      "data-testid": "galley-pane-root",
      style: {
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        width: "100%",
        fontFamily: "inherit",
        fontSize: 13,
        lineHeight: 1.45,
        color: "var(--ivory-ink, currentColor)",
        boxSizing: "border-box"
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              flexWrap: "wrap",
              padding: "7px 10px",
              background: "var(--ivory-paper, #FAF7F2)",
              borderBottom: "1px solid var(--ivory-line, rgba(128,128,128,0.22))",
              fontSize: 12
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, minWidth: 0, flexWrap: "wrap" }, children: [
                activeData && !renamingPacket && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "span",
                    {
                      title: ui.renamePacketHint,
                      onClick: () => {
                        setPacketTitleDraft(activeData.title);
                        setRenamingPacket(true);
                      },
                      style: {
                        fontWeight: 600,
                        fontSize: 13,
                        maxWidth: 210,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        cursor: "pointer",
                        color: "var(--ivory-ink, inherit)"
                      },
                      children: activeData.title
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                    "span",
                    {
                      title: `${activeData.packetId} \xB7 ${health?.ok ? health.arm ?? "native" : "offline"}${payload?.cwd ? ` \xB7 ${shortCwdLabel(payload.cwd)}` : ""}`,
                      style: {
                        fontSize: 10,
                        padding: "1px 6px",
                        borderRadius: 999,
                        background: "var(--ivory-desk, #EFE9DF)",
                        color: "var(--ivory-ink-muted, #57534E)",
                        border: "1px solid var(--ivory-line, #E3DCD0)",
                        fontWeight: 600,
                        cursor: "default"
                      },
                      children: [
                        "v",
                        activeData.rev
                      ]
                    }
                  )
                ] }),
                !activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { style: { fontSize: 13, color: "var(--ivory-ink, inherit)" }, children: isDeUi ? "Setzerei" : "Galley" }),
                activeData && renamingPacket && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "input",
                    {
                      "aria-label": ui.renamePacketHint,
                      value: packetTitleDraft,
                      autoFocus: true,
                      onChange: (e) => setPacketTitleDraft(e.target.value),
                      onKeyDown: (e) => {
                        if (e.key === "Enter" && packetTitleDraft.trim()) {
                          setRenamingPacket(false);
                          void postJson(EDIT_ROUTE, { op: "packet-rename", title: packetTitleDraft.trim() });
                        } else if (e.key === "Escape") {
                          setRenamingPacket(false);
                        }
                      },
                      style: {
                        color: "inherit",
                        background: "var(--ivory-paper, #FAF7F2)",
                        border: "1px solid var(--ivory-line-strong, #CFC6B8)",
                        borderRadius: 5,
                        padding: "2px 6px",
                        fontSize: 12,
                        width: 150
                      }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        if (packetTitleDraft.trim()) {
                          setRenamingPacket(false);
                          void postJson(EDIT_ROUTE, { op: "packet-rename", title: packetTitleDraft.trim() });
                        }
                      },
                      style: headerBtn,
                      children: "\u2713"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }, children: [
                activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-review-mode-btn",
                      title: activeData.reviewMode === "review" ? ui.reviewTooltip : ui.autoTooltip,
                      disabled: busy,
                      onClick: () => {
                        const nextMode = activeData.reviewMode === "review" ? "auto" : "review";
                        void postJson(EDIT_ROUTE, { op: "packet-set-review-mode", reviewMode: nextMode });
                      },
                      style: {
                        ...headerBtn,
                        borderColor: activeData.reviewMode === "review" ? "#d97706" : "var(--ivory-line, #E3DCD0)",
                        background: activeData.reviewMode === "review" ? "rgba(217,119,6,0.10)" : "transparent",
                        color: activeData.reviewMode === "review" ? "#b45309" : "var(--ivory-ink-muted, inherit)",
                        fontWeight: activeData.reviewMode === "review" ? 600 : 500
                      },
                      children: activeData.reviewMode === "review" ? ui.reviewLocked : ui.autoUnlocked
                    }
                  ),
                  pendingProposalCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                      "button",
                      {
                        type: "button",
                        "data-testid": "galley-accept-all-btn",
                        disabled: busy,
                        onClick: () => {
                          void postJson(`${PROPOSAL_ROUTE_PREFIX}/_all/decide`, { action: "accept-all" });
                        },
                        style: {
                          ...headerBtn,
                          borderColor: "#3D6B4F",
                          color: "#3D6B4F",
                          fontWeight: 600
                        },
                        children: ui.acceptAll(pendingProposalCount)
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                      "button",
                      {
                        type: "button",
                        "data-testid": "galley-accept-all-pdf-btn",
                        title: ui.acceptAllAndPdf,
                        disabled: busy,
                        onClick: () => {
                          void (async () => {
                            const res = await postJson(`${PROPOSAL_ROUTE_PREFIX}/_all/decide`, {
                              action: "accept-all",
                              reExport: true,
                              ...sessionTitle ? { sessionTitle } : {}
                            });
                            const exported = res?.exported;
                            if (exported?.ok && Array.isArray(exported.files)) {
                              setExportedFiles(exported.files);
                            }
                          })();
                        },
                        style: {
                          ...headerBtn,
                          background: "#3D6B4F",
                          borderColor: "#3D6B4F",
                          color: "#FAF7F2",
                          fontWeight: 600
                        },
                        children: ui.acceptAllAndPdf
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      title: ui.undoTitle,
                      disabled: activeData.undoDepth === 0 || busy,
                      onClick: () => {
                        void postJson(EDIT_ROUTE, { op: "undo" });
                      },
                      style: { ...headerBtn, opacity: activeData.undoDepth === 0 ? 0.35 : 1 },
                      children: "\u21B6"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      title: ui.redoTitle,
                      disabled: activeData.redoDepth === 0 || busy,
                      onClick: () => {
                        void postJson(EDIT_ROUTE, { op: "redo" });
                      },
                      style: { ...headerBtn, opacity: activeData.redoDepth === 0 ? 0.35 : 1 },
                      children: "\u21B7"
                    }
                  )
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-mappen-btn",
                    onClick: () => setShowMappenDrawer((v) => !v),
                    style: headerBtn,
                    children: [
                      ui.packets,
                      " (",
                      payload?.packets?.length ?? 0,
                      ") \u25BE"
                    ]
                  }
                ),
                activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                  "select",
                  {
                    "aria-label": ui.footerLabel,
                    "data-testid": "galley-footer-preset-select",
                    title: ui.footerLabel,
                    disabled: busy,
                    value: activeFooterMode,
                    onChange: (e) => {
                      const next = e.target.value;
                      if (next === "off") {
                        setEditingCustomColophon(false);
                        void postJson(EDIT_ROUTE, { op: "packet-update", colophon: false });
                      } else if (next === "eu-ai-reviewed" || next === "eu-ai-draft") {
                        setEditingCustomColophon(false);
                        void postJson(EDIT_ROUTE, { op: "packet-update", colophon: next });
                      } else if (next === "default") {
                        setEditingCustomColophon(false);
                        void postJson(EDIT_ROUTE, { op: "packet-update", colophon: true });
                      } else if (next === "custom") {
                        setEditingCustomColophon(true);
                        if (typeof activeData.colophon === "string" && activeData.colophon !== "eu-ai-reviewed" && activeData.colophon !== "eu-ai-draft") {
                          setColophonDraft(activeData.colophon);
                        }
                      }
                    },
                    style: {
                      color: activeFooterMode === "eu-ai-reviewed" ? "#3D6B4F" : activeFooterMode === "eu-ai-draft" ? "#92400e" : "var(--ivory-ink-muted, inherit)",
                      background: activeFooterMode === "eu-ai-reviewed" ? "var(--ivory-verified-soft, #E8F0EB)" : activeFooterMode === "eu-ai-draft" ? "rgba(217,119,6,0.09)" : "transparent",
                      border: "1px solid var(--ivory-line, #E3DCD0)",
                      borderRadius: 6,
                      padding: "3px 6px",
                      fontSize: 11,
                      fontWeight: 500,
                      maxWidth: 168,
                      cursor: "pointer"
                    },
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "off", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDeUi ? "Fu\xDFzeile: Aus" : "Footer: Off" }),
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "eu-ai-reviewed", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDeUi ? "\u2713 KI-gest\xFCtzt & gepr\xFCft" : "\u2713 AI-assisted & reviewed" }),
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "eu-ai-draft", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDeUi ? "KI-Entwurf (Pr\xFCfung offen)" : "AI Draft (unreviewed)" }),
                      activeFooterMode === "default" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "default", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: "dsh-galley" }),
                      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "custom", style: { background: "var(--ivory-paper, #FAF7F2)", color: "var(--ivory-ink, #1C1917)" }, children: isDeUi ? "Eigener Text\u2026" : "Custom\u2026" })
                    ]
                  }
                ),
                activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-export-btn",
                    onClick: () => setShowExportMenu((v) => !v),
                    style: {
                      ...headerBtn,
                      background: "var(--ivory-ink, #1C1917)",
                      color: "var(--ivory-paper, #FAF7F2)",
                      borderColor: "var(--ivory-ink, #1C1917)",
                      fontWeight: 600
                    },
                    children: [
                      ui.exportBtn,
                      " \u25BE"
                    ]
                  }
                ),
                activeData && activeSheet && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-structure-toggle",
                    title: ui.structure,
                    onClick: () => setShowStructureDrawer((v) => !v),
                    style: {
                      ...headerBtn,
                      background: showStructureDrawer ? "var(--ivory-surface-hover, #E6DFD3)" : "transparent",
                      borderColor: showStructureDrawer ? "var(--ivory-line-strong, #CFC6B8)" : "var(--ivory-line, #E3DCD0)",
                      fontWeight: showStructureDrawer ? 600 : 500
                    },
                    children: [
                      "\u2261 ",
                      ui.structure,
                      " (",
                      activeSheet.blocks.length,
                      ")"
                    ]
                  }
                )
              ] })
            ]
          }
        ),
        reconnecting && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "div",
          {
            "data-testid": "galley-reconnecting-strip",
            style: {
              padding: "4px 10px",
              background: "rgba(217, 119, 6, 0.16)",
              borderBottom: "1px solid #d97706",
              color: "#d97706",
              fontSize: 11,
              fontWeight: 600
            },
            children: "\u27F3 Reconnecting to host\u2026 (local edits are preserved)"
          }
        ),
        actionError && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-error-strip",
            style: {
              padding: "5px 10px",
              background: "rgba(220, 38, 38, 0.12)",
              borderBottom: "1px solid #dc2626",
              color: "#dc2626",
              fontSize: 11,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: actionError }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => setActionError(null), style: headerBtn, children: "\u2715" })
            ]
          }
        ),
        statusToast && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            style: {
              padding: "4px 10px",
              background: "rgba(22, 163, 74, 0.12)",
              borderBottom: "1px solid #16a34a",
              color: "#16a34a",
              fontSize: 11,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: statusToast }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => setStatusToast(null), style: headerBtn, children: "\u2715" })
            ]
          }
        ),
        activeData && activeFooterMode === "custom" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-custom-footer-bar",
            style: {
              padding: "4px 10px",
              borderBottom: "1px solid rgba(128,128,128,0.22)",
              background: "rgba(128,128,128,0.06)",
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "Custom footer:" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  "aria-label": "Custom footer disclosure",
                  placeholder: "Custom footer line\u2026",
                  value: colophonDraft || (typeof activeData.colophon === "string" && activeData.colophon !== "eu-ai-reviewed" && activeData.colophon !== "eu-ai-draft" ? activeData.colophon : ""),
                  onChange: (e) => setColophonDraft(e.target.value),
                  style: {
                    flex: 1,
                    color: "inherit",
                    background: "transparent",
                    border: "1px solid rgba(128,128,128,0.32)",
                    borderRadius: 4,
                    padding: "2px 6px",
                    fontSize: 11
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  disabled: busy || !colophonDraft.trim(),
                  onClick: () => {
                    const trimmed = colophonDraft.trim();
                    if (!trimmed) return;
                    setEditingCustomColophon(false);
                    void postJson(EDIT_ROUTE, { op: "packet-update", colophon: trimmed });
                  },
                  style: headerBtn,
                  children: "Set"
                }
              )
            ]
          }
        ),
        activeData && activeSheet && openSheetAnnotations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "div",
          {
            style: {
              padding: "5px 10px",
              borderBottom: "1px solid rgba(217, 119, 6, 0.45)",
              background: "rgba(217, 119, 6, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: 11
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "button",
              {
                type: "button",
                "data-testid": "galley-open-annotations-pill",
                onClick: () => {
                  const firstBid = openSheetAnnotations[0]?.blockId;
                  if (!firstBid) return;
                  setSelectedBlockId(firstBid);
                  if (paneMode === "narrow") setNarrowTab("blocks");
                  if (typeof document !== "undefined") {
                    requestAnimationFrame(() => {
                      document.querySelector(`[data-testid="galley-block-row-${firstBid}"]`)?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
                    });
                  }
                },
                style: {
                  color: "#d97706",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  fontWeight: 700,
                  fontSize: 11,
                  cursor: "pointer",
                  textAlign: "left"
                },
                children: [
                  "\u{1F4CC} ",
                  openSheetAnnotations.length,
                  " open margin",
                  " ",
                  openSheetAnnotations.length === 1 ? "note" : "notes",
                  " \u2014 click to jump"
                ]
              }
            )
          }
        ),
        activeData && activeData.preflight.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-preflight-strip",
            style: {
              padding: "4px 10px",
              borderBottom: "1px solid rgba(217, 119, 6, 0.35)",
              background: "rgba(217, 119, 6, 0.08)",
              fontSize: 11,
              display: "flex",
              flexDirection: "column",
              gap: 3
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { fontWeight: 600, color: "#d97706" }, children: [
                  "\u2691 ",
                  ui.preflightLabel(activeData.preflight.length)
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => setShowPreflightDetails((v) => !v),
                    style: { ...headerBtn, padding: "0 6px", fontSize: 10 },
                    children: showPreflightDetails ? `${ui.hideLabel} \u25B4` : `${ui.detailsLabel} \u25BE`
                  }
                )
              ] }),
              showPreflightDetails && activeData.preflight.map((w, idx) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                "div",
                {
                  style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
                      w.severity === "warn" || w.severity === "error" ? "\u26A0 " : "\u2139 ",
                      w.message
                    ] }),
                    (w.blockId || w.sheetId) && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          if (w.sheetId) setSelectedSheetId(w.sheetId);
                          if (w.blockId) setSelectedBlockId(w.blockId);
                        },
                        style: { ...headerBtn, padding: "0 5px", fontSize: 10 },
                        children: "Jump"
                      }
                    )
                  ]
                },
                `${w.code}-${w.blockId ?? idx}`
              ))
            ]
          }
        ),
        showMappenDrawer && payload && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-mappen-drawer",
            style: {
              padding: "8px 10px",
              borderBottom: "1px solid rgba(128,128,128,0.25)",
              background: "rgba(128,128,128,0.07)",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 12,
              maxHeight: 320,
              overflowY: "auto"
            },
            children: [
              activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { fontWeight: 600, fontSize: 11, opacity: 0.8 }, children: [
                  "Active packet: ",
                  activeData.title
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "inline-flex", gap: 4, flexWrap: "wrap" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-packet-rename-btn",
                      onClick: () => {
                        setPacketTitleDraft(activeData.title);
                        setRenamingPacket(true);
                        setShowMappenDrawer(false);
                      },
                      style: headerBtn,
                      children: "\u270E Rename"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-packet-duplicate-btn",
                      disabled: busy,
                      onClick: () => {
                        localRevRef.current = null;
                        void postJson(EDIT_ROUTE, { op: "packet-duplicate" }, true);
                      },
                      style: headerBtn,
                      children: "\u29C9 Duplicate"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-save-template-toggle",
                      onClick: () => {
                        setTemplateSaveDraft(`${activeData.title} Template`);
                        setShowTemplateSaveInput((v) => !v);
                      },
                      style: headerBtn,
                      children: "\u2605 Save as Template"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-packet-delete-active-btn",
                      disabled: busy,
                      onClick: () => {
                        void handleDeletePacket(activeData.packetId);
                      },
                      style: { ...headerBtn, color: "#dc2626", borderColor: "rgba(220,38,38,0.45)" },
                      children: "\u{1F5D1} Delete"
                    }
                  )
                ] })
              ] }),
              activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 11 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { style: { display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      "data-testid": "galley-colophon-toggle",
                      checked: Boolean(activeData.colophon),
                      disabled: busy,
                      onChange: (e) => {
                        const enabled = e.target.checked;
                        if (enabled && typeof activeData.colophon === "string") {
                          setColophonDraft(activeData.colophon);
                        } else if (!enabled) {
                          setColophonDraft("");
                        }
                        void postJson(EDIT_ROUTE, {
                          op: "packet-set-colophon",
                          colophon: enabled ? colophonDraft.trim() || true : false
                        });
                      }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "Footer colophon" })
                ] }),
                Boolean(activeData.colophon) && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "input",
                    {
                      "aria-label": "Custom colophon text",
                      "data-testid": "galley-colophon-input",
                      placeholder: "Default: Typeset with dsh-galley (or custom text)\u2026",
                      value: colophonDraft || (typeof activeData.colophon === "string" ? activeData.colophon : ""),
                      onChange: (e) => setColophonDraft(e.target.value),
                      style: {
                        flex: 1,
                        minWidth: 160,
                        color: "inherit",
                        background: "transparent",
                        border: "1px solid rgba(128,128,128,0.32)",
                        borderRadius: 4,
                        padding: "2px 6px",
                        fontSize: 11
                      }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-colophon-apply",
                      disabled: busy,
                      onClick: () => {
                        const trimmed = colophonDraft.trim();
                        void postJson(EDIT_ROUTE, {
                          op: "packet-set-colophon",
                          colophon: trimmed.length > 0 ? trimmed : true
                        });
                      },
                      style: headerBtn,
                      children: "Set"
                    }
                  )
                ] })
              ] }),
              showTemplateSaveInput && activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", gap: 4 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "input",
                  {
                    "aria-label": "Template name",
                    placeholder: "Reusable template name\u2026",
                    value: templateSaveDraft,
                    onChange: (e) => setTemplateSaveDraft(e.target.value),
                    style: {
                      flex: 1,
                      color: "inherit",
                      background: "transparent",
                      border: "1px solid rgba(128,128,128,0.35)",
                      borderRadius: 4,
                      padding: "3px 6px",
                      fontSize: 11
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "button",
                  {
                    type: "button",
                    "data-testid": "galley-save-template-confirm",
                    disabled: !templateSaveDraft.trim() || busy,
                    onClick: async () => {
                      const res = await postJson(
                        EDIT_ROUTE,
                        { op: "template-save", title: templateSaveDraft.trim() },
                        true
                      );
                      if (res) {
                        setShowTemplateSaveInput(false);
                        setStatusToast(`Saved template "${templateSaveDraft.trim()}"`);
                      }
                    },
                    style: { ...headerBtn, fontWeight: 600 },
                    children: "Save"
                  }
                )
              ] }),
              payload.packets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 3 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { fontSize: 11, opacity: 0.72 }, children: [
                  "Packets in workspace (",
                  payload.packets.length,
                  "):"
                ] }),
                payload.packets.map((p) => {
                  const isCurrent = activeData?.packetId === p.id;
                  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                    "div",
                    {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                        padding: "3px 6px",
                        borderRadius: 4,
                        background: isCurrent ? "rgba(59,130,246,0.12)" : "transparent"
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                          "button",
                          {
                            type: "button",
                            onClick: () => {
                              void handleSwitchPacket(p.id);
                            },
                            style: {
                              color: "inherit",
                              background: "transparent",
                              border: "none",
                              padding: 0,
                              cursor: "pointer",
                              textAlign: "left",
                              fontSize: 12,
                              fontWeight: isCurrent ? 700 : 400,
                              flex: 1
                            },
                            children: [
                              isCurrent ? "\u25CF " : "\u25CB ",
                              p.title,
                              " ",
                              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { opacity: 0.6, fontSize: 11 }, children: [
                                "(",
                                p.id,
                                " \xB7 rev ",
                                p.rev,
                                ")"
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                          "button",
                          {
                            type: "button",
                            title: `Delete packet ${p.title}`,
                            disabled: busy,
                            onClick: () => {
                              void handleDeletePacket(p.id);
                            },
                            style: { ...headerBtn, padding: "0 5px", fontSize: 10 },
                            children: "\u2715"
                          }
                        )
                      ]
                    },
                    p.id
                  );
                })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 5, paddingTop: 4, borderTop: "1px solid rgba(128,128,128,0.18)" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { fontSize: 11, opacity: 0.72 }, children: "Create new packet from template:" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "input",
                  {
                    "aria-label": "New packet title",
                    placeholder: "New packet title (optional)\u2026",
                    value: newTitleDraft,
                    onChange: (e) => setNewTitleDraft(e.target.value),
                    style: {
                      color: "inherit",
                      background: "transparent",
                      border: "1px solid rgba(128,128,128,0.32)",
                      borderRadius: 5,
                      padding: "4px 7px",
                      fontSize: 12
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { display: "flex", gap: 5, flexWrap: "wrap" }, children: availableTemplates.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 2 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                    "button",
                    {
                      type: "button",
                      "data-testid": `galley-drawer-tpl-${tpl.id}`,
                      onClick: () => {
                        void handleOpenTemplate(tpl, newTitleDraft);
                      },
                      style: headerBtn,
                      children: [
                        tpl.source === "workspace" ? "\u2605 " : tpl.source === "plugin" ? "\u25C6 " : "",
                        tpl.title
                      ]
                    }
                  ),
                  tpl.source === "workspace" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      title: "Delete saved template",
                      onClick: () => {
                        void postJson(EDIT_ROUTE, { op: "template-delete", templateId: tpl.id }, true);
                      },
                      style: { ...headerBtn, padding: "2px 5px", opacity: 0.7 },
                      children: "\u2715"
                    }
                  )
                ] }, tpl.id)) })
              ] })
            ]
          }
        ),
        showExportMenu && activeData && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            style: {
              padding: "6px 10px",
              borderBottom: "1px solid rgba(128,128,128,0.22)",
              background: "rgba(128,128,128,0.06)",
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexWrap: "wrap",
              fontSize: 11
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "Export format:" }),
              ["pdf", "docx", "typ", "md", "tex"].map((fmt) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", style: headerBtn, onClick: () => {
                void handleExport(fmt);
              }, children: [
                ".",
                fmt.toUpperCase()
              ] }, fmt))
            ]
          }
        ),
        exportedFiles && exportedFiles.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-export-receipt",
            style: {
              padding: "6px 10px",
              borderBottom: "1px solid rgba(22,163,74,0.45)",
              background: "rgba(22,163,74,0.1)",
              fontSize: 11,
              display: "flex",
              flexDirection: "column",
              gap: 4
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { style: { color: "#16a34a" }, children: isDeUi ? "\u2713 Im Kurs-Ordner gespeichert" : "\u2713 Saved in course folder" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 5 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      "data-testid": "galley-open-export-folder",
                      onClick: () => {
                        void handleRevealExportFolder(exportedFiles[0].path);
                      },
                      style: {
                        ...headerBtn,
                        fontWeight: 600,
                        borderColor: "#16a34a",
                        color: "#16a34a"
                      },
                      children: isDeUi ? "\u{1F4C2} Im Ordner zeigen" : "\u{1F4C2} Open folder"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => setExportedFiles(null), style: headerBtn, children: "\u2715" })
                ] })
              ] }),
              exportedFiles.map((f, idx) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("code", { children: [
                  f.path,
                  " (",
                  (f.sizeBytes / 1024).toFixed(1),
                  " KB)"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { display: "inline-flex", gap: 4 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        void navigator.clipboard?.writeText(f.path);
                      },
                      style: headerBtn,
                      children: isDeUi ? "Pfad kopieren" : "Copy path"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "a",
                    {
                      "data-testid": `galley-download-link-${idx}`,
                      href: buildDownloadHref(f.path),
                      download: true,
                      title: isDeUi ? "Zus\xE4tzliche Browser-Kopie herunterladen" : "Download separate browser copy",
                      style: {
                        ...headerBtn,
                        textDecoration: "none",
                        opacity: 0.72
                      },
                      children: "\u2B07"
                    }
                  )
                ] })
              ] }, f.path))
            ]
          }
        ),
        !payload && !reconnecting && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { padding: 24, opacity: 0.7, fontSize: 12 }, children: "Loading Galley state\u2026" }),
        !payload && reconnecting && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { padding: 24, opacity: 0.85, fontSize: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { fontWeight: 600, marginBottom: 4 }, children: "Galley host unreachable" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { opacity: 0.75 }, children: "Retrying automatically every 2 seconds\u2026" })
        ] }),
        payload && !payload.activePacket && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "div",
          {
            "data-testid": "galley-empty-state",
            style: {
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
              gap: 12,
              textAlign: "center",
              overflowY: "auto"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { fontWeight: 700, fontSize: 15 }, children: "Open Packet \xB7 Galley Workbench" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { fontSize: 12, opacity: 0.76, maxWidth: 340 }, children: "Choose a template for block-addressed co-authoring with instant Typst page proofs:" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  "aria-label": "Packet title",
                  placeholder: "Title (optional)\u2026",
                  value: newTitleDraft,
                  onChange: (e) => setNewTitleDraft(e.target.value),
                  style: {
                    width: "100%",
                    maxWidth: 320,
                    boxSizing: "border-box",
                    color: "inherit",
                    background: "transparent",
                    border: "1px solid rgba(128,128,128,0.34)",
                    borderRadius: 6,
                    padding: "6px 9px",
                    fontSize: 12
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: 6, width: "100%", maxWidth: 320 }, children: availableTemplates.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                "button",
                {
                  type: "button",
                  "data-testid": `galley-open-${tpl.id}`,
                  onClick: () => {
                    void handleOpenTemplate(tpl, newTitleDraft);
                  },
                  style: {
                    ...headerBtn,
                    padding: "8px 12px",
                    fontWeight: tpl.id === "worksheet" || tpl.source === "plugin" ? 600 : 400
                  },
                  children: [
                    tpl.source === "workspace" ? "\u2605 " : tpl.source === "plugin" ? "\u25C6 " : "",
                    tpl.title
                  ]
                },
                tpl.id
              )) }),
              payload.packets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { marginTop: 8, width: "100%", maxWidth: 320, textAlign: "left", fontSize: 12 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { opacity: 0.7, marginBottom: 4 }, children: "Existing packets in workspace:" }),
                payload.packets.map((p) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", gap: 4, marginBottom: 4 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        void handleSwitchPacket(p.id);
                      },
                      style: { ...headerBtn, flex: 1, textAlign: "left", padding: "5px 8px" },
                      children: [
                        p.title,
                        " ",
                        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { style: { opacity: 0.65 }, children: [
                          "(",
                          p.id,
                          " \xB7 rev ",
                          p.rev,
                          ")"
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                    "button",
                    {
                      type: "button",
                      title: "Delete packet",
                      onClick: () => {
                        void handleDeletePacket(p.id);
                      },
                      style: { ...headerBtn, padding: "5px 8px" },
                      children: "\u2715"
                    }
                  )
                ] }, p.id))
              ] })
            ]
          }
        ),
        activeData && activeSheet && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "div",
            {
              style: {
                flex: showStructureDrawer ? "0 0 58%" : "1 1 auto",
                minHeight: 0,
                borderBottom: showStructureDrawer ? "1px solid var(--ivory-line, #E3DCD0)" : void 0
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                ProofView,
                {
                  sheets: activeData.sheets,
                  proofs: activeData.proofs,
                  selectedSheetId: activeSheet.id,
                  selectedBlockId,
                  busy,
                  locale: isDeUi ? "de" : "en",
                  assets: activeData.assets,
                  proposals: activeSheet.proposals,
                  onSelectSheet: (sid) => setSelectedSheetId(sid),
                  onSelectBlock: (bid, opts) => {
                    setSelectedBlockId(bid);
                    if (opts?.focusEditor) {
                      setFocusRequest((prev) => ({ blockId: bid, nonce: (prev?.nonce ?? 0) + 1 }));
                    }
                  },
                  onUpdateTargetPages: (sid, tp) => {
                    void postJson(EDIT_ROUTE, { op: "update-geometry", sheetId: sid, targetPages: tp });
                  },
                  onUpdateOrientation: (sid, orientation) => {
                    void postJson(EDIT_ROUTE, { op: "update-geometry", sheetId: sid, orientation });
                  },
                  onAddSheet: (title) => {
                    void (async () => {
                      const res = await postJson(EDIT_ROUTE, { op: "sheet-add", title });
                      if (res && typeof res.sheetId === "string") setSelectedSheetId(res.sheetId);
                    })();
                  },
                  onRenameSheet: (sid, title) => {
                    void postJson(EDIT_ROUTE, { op: "sheet-rename", sheetId: sid, title });
                  },
                  onRemoveSheet: (sid) => {
                    void postJson(EDIT_ROUTE, { op: "sheet-remove", sheetId: sid });
                  },
                  onCommitPatch: async (blockId, patch, baseHash) => {
                    const out = await postJsonDetailed(EDIT_ROUTE, {
                      op: "patch",
                      sheetId: activeSheet.id,
                      blockId,
                      patch,
                      baseHash
                    });
                    return { ok: out.ok, status: out.status };
                  },
                  onUploadAsset: async (uploadArgs) => {
                    await postJson(EDIT_ROUTE, {
                      op: "insert-asset",
                      ...uploadArgs
                    });
                  },
                  onMoveBlock: async (blockId, direction) => {
                    await handleMoveBlock(activeSheet.id, blockId, direction);
                  },
                  onRemoveBlock: async (blockId) => {
                    if (selectedBlockId === blockId) setSelectedBlockId(null);
                    await postJson(EDIT_ROUTE, { op: "remove", sheetId: activeSheet.id, blockId });
                  },
                  onInsertBlock: async (sid, block, afterBlockId, beforeBlockId) => {
                    const res = await postJson(EDIT_ROUTE, {
                      op: "insert",
                      sheetId: sid,
                      block,
                      ...afterBlockId ? { afterBlockId } : {},
                      ...beforeBlockId ? { beforeId: beforeBlockId } : {}
                    });
                    const created = res?.block;
                    if (created?.id) {
                      setSelectedBlockId(created.id);
                      return created.id;
                    }
                    return null;
                  },
                  cwd: sessionCwd || activeData.cwd,
                  sessionId: cleanSessionId,
                  packetId: activeData.packetId,
                  onOpenFundus,
                  onAfterExternalInsert: async (bid) => {
                    postMutationFlagRef.current = true;
                    await pollOnce(true);
                    if (bid) setSelectedBlockId(bid);
                  },
                  onDecideProposal: async (proposalId, action, opts) => {
                    const res = await postJson(
                      `${PROPOSAL_ROUTE_PREFIX}/${encodeURIComponent(proposalId)}/decide`,
                      {
                        action,
                        ...opts?.reExport ? { reExport: true, ...sessionTitle ? { sessionTitle } : {} } : {}
                      }
                    );
                    const exported = res?.exported;
                    if (exported?.ok && Array.isArray(exported.files)) {
                      setExportedFiles(exported.files);
                    }
                  },
                  onResolveAnnotation: async (blockId, annotationId) => {
                    await postJson(EDIT_ROUTE, { op: "annotate-resolve", blockId, annotationId });
                  },
                  onUnresolveAnnotation: async (blockId, annotationId) => {
                    await postJson(EDIT_ROUTE, { op: "annotate-unresolve", blockId, annotationId });
                  },
                  onReferenceInChat: (blockId) => insertBlockRefInComposer(blockId)
                }
              )
            }
          ),
          showStructureDrawer && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { flex: "1 1 42%", minHeight: 0 }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            BlockTray,
            {
              sheet: activeSheet,
              allBlockIds,
              assets: activeData.assets,
              selectedBlockId,
              focusRequest,
              busy,
              locale: isDeUi ? "de" : "en",
              onSelectBlock: (bid) => setSelectedBlockId(bid),
              onInsertBlock: async (sid, block, afterBlockId) => {
                const res = await postJson(EDIT_ROUTE, {
                  op: "insert",
                  sheetId: sid,
                  block,
                  afterBlockId
                });
                const created = res?.block;
                if (created?.id) setSelectedBlockId(created.id);
              },
              onPatchBlock: async (blockId, patch, baseHash) => {
                const out = await postJsonDetailed(EDIT_ROUTE, {
                  op: "patch",
                  sheetId: activeSheet.id,
                  blockId,
                  patch,
                  baseHash
                });
                return { ok: out.ok, status: out.status };
              },
              onMoveBlock: handleMoveBlock,
              onRemoveBlock: async (sid, blockId) => {
                if (selectedBlockId === blockId) setSelectedBlockId(null);
                await postJson(EDIT_ROUTE, { op: "remove", sheetId: sid, blockId });
              },
              onUploadAsset: async (uploadArgs) => {
                await postJson(EDIT_ROUTE, {
                  op: "insert-asset",
                  ...uploadArgs
                });
              },
              onDecideProposal: async (proposalId, action, opts) => {
                const res = await postJson(
                  `${PROPOSAL_ROUTE_PREFIX}/${encodeURIComponent(proposalId)}/decide`,
                  {
                    action,
                    ...opts?.reExport ? { reExport: true, ...sessionTitle ? { sessionTitle } : {} } : {}
                  }
                );
                const exported = res?.exported;
                if (exported?.ok && Array.isArray(exported.files)) {
                  setExportedFiles(exported.files);
                }
              },
              onAddAnnotation: async (blockId, body) => {
                await postJson(EDIT_ROUTE, { op: "annotate-add", blockId, body });
              },
              onResolveAnnotation: async (blockId, annotationId) => {
                await postJson(EDIT_ROUTE, { op: "annotate-resolve", blockId, annotationId });
              },
              onUnresolveAnnotation: async (blockId, annotationId) => {
                await postJson(EDIT_ROUTE, { op: "annotate-unresolve", blockId, annotationId });
              }
            }
          ) })
        ] })
      ]
    }
  );
}

// src/client/GalleyIcon.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function GalleyIcon({ size = 16, className, style }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": "true",
      className,
      style,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("rect", { x: "3.5", y: "2", width: "9", height: "12", rx: "1", stroke: "currentColor" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M5.2 4.5H6", stroke: "currentColor", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M5.2 6.8H6", stroke: "currentColor", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M5.2 9.1H6", stroke: "currentColor", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M7 4.5H11", stroke: "currentColor", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M7 6.8H11", stroke: "currentColor", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M7 9.1H10", stroke: "currentColor", strokeLinecap: "round" })
      ]
    }
  );
}

// src/client/index.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
function openFundusTabSafe(ctx) {
  try {
    const maybeCtx = ctx;
    const right = typeof maybeCtx.get === "function" ? maybeCtx.get("sidebarRight") : void 0;
    right?.openTab?.("fundus", { destination: "sidebar" });
  } catch {
  }
}
function apply(ctx) {
  const definition = {
    id: TAB_ID,
    kind: TAB_KIND,
    title: () => TAB_TITLE,
    guide: [
      {
        id: "galley",
        order: 285,
        title: () => TAB_TITLE,
        description: () => "Document co-authoring & Typst page proofing: block packets, instant native render, deterministic PDF/DOCX export",
        icon: GalleyIcon
      }
    ]
  };
  const disposeType = ctx.sidebarRightTabs.register(definition);
  const ConnectedGalleyBody = (slotProps = {}) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(GalleyBody, { ...slotProps, onOpenFundus: () => openFundusTabSafe(ctx) });
  const disposeBody = ctx.slots.inject(
    "sidebar.right.pane.tab",
    () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: TAB_ID }, ConnectedGalleyBody)
  );
  ctx.effect(() => () => {
    disposeBody();
    disposeType();
  }, "galley: rightbar tab type");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
