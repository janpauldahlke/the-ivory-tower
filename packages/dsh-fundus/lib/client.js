window.__ModuleLoader__.load({ id: "dsh-fundus", factory: (require) => {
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
var PLUGIN = "dsh-fundus";

// src/shared/i18n.ts
var STRINGS = {
  en: {
    tabTitle: "Sources & Media",
    tabDescription: "Browse and search your local library of documents, web sources, and images.",
    sourcesLabel: "Sources & Media",
    refresh: "Refresh",
    searchPlaceholder: "Search your library\u2026",
    clearSearch: "Clear search",
    typeAll: "All",
    typeDocuments: "Documents",
    typeWeb: "Web",
    typeImages: "Images",
    sortLabel: "Sort",
    sortNewest: "Newest",
    sortRelevance: "Relevance",
    sortTitle: "Title A\u2013Z",
    sortType: "Type",
    sortLength: "Length",
    tagModeAll: "All (AND)",
    tagModeAny: "Any (OR)",
    moreTags: "+{count} more",
    fewerTags: "Less",
    resetFilters: "Clear filters",
    empty: "Your library is empty. Import files or web sources to get started.",
    emptyFiltered: "No items match your current search or filters.",
    stats: "{sources} sources \xB7 {media} images",
    importBtn: "+ Import",
    importFilesLabel: "Upload files",
    importPathPlaceholder: "Local file or folder path\u2026",
    importPathAction: "Import Path",
    importedCount: "Imported {count} file(s)",
    importFromWebMission: "Import from Web Mission",
    importAllMissions: "Import all {count}",
    unimportedMissionsHint: "{count} web mission(s) with pages ready to import",
    importedMissionCount: "Imported {sources} source(s) from web mission(s)",
    insertIntoDoc: "+ Insert",
    insertedNotice: "Inserted into document ({assetId})",
    insertedQuoteNotice: "Inserted quote into document",
    noActiveDocNotice: "Open a document first to insert quotes or media.",
    citeInChat: "Cite",
    citeInChatTitle: "Cite in chat",
    copyQuote: "Copy",
    copied: "Copied \u2713",
    chatUpload: "Chat upload",
    closeLightbox: "Close",
    passageOne: "1 passage",
    passagesCount: "{count} passages",
    matchingPassageOne: "1 matching passage",
    matchingPassages: "{count} matching passages",
    showAllPassages: "Read all ({count})",
    showMatchesOnly: "Show matches only",
    loadingPassages: "Loading\u2026",
    noPassages: "No text passages stored for this source.",
    loadMore: "Load more",
    openSourceUrl: "Open link",
    autoTagLocalBtn: "Auto-tag {count} image(s) (Local $0)",
    autoTagCloudBtn: "Auto-tag {count} image(s) (Cloud)",
    autoTagRunning: "Tagging {done}/{total}\u2026",
    autoTagCancel: "Cancel",
    autoTagDoneNotice: "Tagged {tagged} image(s)",
    autoTagNoVisionHint: "No vision model active \u2014 click an image to edit tags manually, or enable a local vision model for $0 auto-tagging.",
    editTags: "Edit tags",
    saveTags: "Save",
    cancelEdit: "Cancel",
    fieldTitle: "Title",
    fieldCaption: "Caption / Description",
    fieldTags: "Tags (comma-separated)",
    savedNotice: "Saved metadata \u2713"
  },
  de: {
    tabTitle: "Quellen & Medien",
    tabDescription: "Lokale Bibliothek aus Dokumenten, Web-Quellen und Bildern durchsuchen.",
    sourcesLabel: "Quellen & Medien",
    refresh: "Aktualisieren",
    searchPlaceholder: "Bibliothek durchsuchen\u2026",
    clearSearch: "Suche leeren",
    typeAll: "Alle",
    typeDocuments: "Dokumente",
    typeWeb: "Web",
    typeImages: "Bilder",
    sortLabel: "Sortierung",
    sortNewest: "Neueste",
    sortRelevance: "Relevanz",
    sortTitle: "Titel A\u2013Z",
    sortType: "Typ",
    sortLength: "Umfang",
    tagModeAll: "Alle (UND)",
    tagModeAny: "Beliebig (ODER)",
    moreTags: "+{count} weitere",
    fewerTags: "Weniger",
    resetFilters: "Filter zur\xFCcksetzen",
    empty: "Deine Bibliothek ist noch leer. Importiere Dateien oder Web-Quellen, um loszulegen.",
    emptyFiltered: "Keine Eintr\xE4ge passen zu deiner Suche oder den aktiven Filtern.",
    stats: "{sources} Quellen \xB7 {media} Bilder",
    importBtn: "+ Import",
    importFilesLabel: "Dateien w\xE4hlen",
    importPathPlaceholder: "Lokaler Datei- oder Ordnerpfad\u2026",
    importPathAction: "Pfad importieren",
    importedCount: "{count} Datei(en) importiert",
    importFromWebMission: "Aus Web-Mission \xFCbernehmen",
    importAllMissions: "Alle {count} \xFCbernehmen",
    unimportedMissionsHint: "{count} Web-Mission(en) mit \xFCbernahmef\xE4higen Seiten",
    importedMissionCount: "{sources} Quelle(n) aus Web-Mission(en) \xFCbernommen",
    insertIntoDoc: "+ Einf\xFCgen",
    insertedNotice: "In Dokument eingef\xFCgt ({assetId})",
    insertedQuoteNotice: "Zitat ins Dokument eingef\xFCgt",
    noActiveDocNotice: "\xD6ffne zuerst ein Dokument, um Zitate oder Medien einzuf\xFCgen.",
    citeInChat: "Zitieren",
    citeInChatTitle: "Im Chat zitieren",
    copyQuote: "Kopieren",
    copied: "Kopiert \u2713",
    chatUpload: "Chat-Upload",
    closeLightbox: "Schlie\xDFen",
    passageOne: "1 Abschnitt",
    passagesCount: "{count} Abschnitte",
    matchingPassageOne: "1 passende Stelle",
    matchingPassages: "{count} passende Stellen",
    showAllPassages: "Alle lesen ({count})",
    showMatchesOnly: "Nur Treffer zeigen",
    loadingPassages: "L\xE4dt\u2026",
    noPassages: "Keine Textabschnitte f\xFCr diese Quelle gespeichert.",
    loadMore: "Mehr laden",
    openSourceUrl: "Link \xF6ffnen",
    autoTagLocalBtn: "{count} Bild(er) automatisch taggen (Lokal 0 $)",
    autoTagCloudBtn: "{count} Bild(er) automatisch taggen (Cloud)",
    autoTagRunning: "Tagge {done}/{total}\u2026",
    autoTagCancel: "Abbrechen",
    autoTagDoneNotice: "{tagged} Bild(er) getaggt",
    autoTagNoVisionHint: "Kein Vision-Modell aktiv \u2014 Bild anklicken zum manuellen Taggen oder lokales Vision-Modell f\xFCr 0-$ Auto-Tagging aktivieren.",
    editTags: "Tags bearbeiten",
    saveTags: "Speichern",
    cancelEdit: "Abbrechen",
    fieldTitle: "Titel",
    fieldCaption: "Bildbeschreibung",
    fieldTags: "Tags (kommagetrennt)",
    savedNotice: "Metadaten gespeichert \u2713"
  }
};
function t(locale, key) {
  return STRINGS[locale][key] ?? STRINGS.en[key];
}
function formatStats(locale, stats) {
  return t(locale, "stats").replace("{sources}", String(stats.sources)).replace("{media}", String(stats.media));
}

// src/client/FundusIcon.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function FundusIcon(props) {
  const size = props.size ?? 18;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      className: props.className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2", stroke: "currentColor", strokeWidth: "1.5" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7 9h10M7 13h7M7 17h5", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })
      ]
    }
  );
}

// src/client/FundusPane.tsx
var import_react4 = require("react");

// src/core/libraryViewModel.ts
var INTERNAL_HIDDEN_TAGS = /* @__PURE__ */ new Set(["chat-attachment"]);
function formatKindBadge(sourceKind, locale = "en") {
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
      return locale === "de" ? "Bild" : "Image";
    case "markdown":
      return "MD";
    case "json-pack":
      return "Pack";
    default:
      return locale === "de" ? "Text" : "Note";
  }
}
function formatHumanSize(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function formatTagLabel(tag) {
  const clean = String(tag || "").trim();
  if (clean.toLowerCase().startsWith("course:")) {
    return clean.slice("course:".length) || clean;
  }
  return clean;
}
function isWorkspaceMatchingTag(tag, activeWorkspaceTag) {
  if (!activeWorkspaceTag) return false;
  const normTag = tag.trim().toLowerCase();
  const normWs = activeWorkspaceTag.trim().toLowerCase();
  if (!normWs) return false;
  return normTag === normWs || normTag === `course:${normWs}`;
}
function orderTagFacets(facets, opts) {
  const selectedSet = new Set(
    (opts?.selectedTags ?? []).map((t2) => t2.trim().toLowerCase()).filter(Boolean)
  );
  const filtered = facets.filter((f) => {
    const lower = f.tag.trim().toLowerCase();
    if (!lower) return false;
    if (INTERNAL_HIDDEN_TAGS.has(lower) && !selectedSet.has(lower)) return false;
    return true;
  });
  const seen = new Set(filtered.map((f) => f.tag.toLowerCase()));
  for (const sel of selectedSet) {
    if (!seen.has(sel)) {
      filtered.push({ tag: sel, count: 0 });
      seen.add(sel);
    }
  }
  return filtered.sort((a, b) => {
    const aWs = isWorkspaceMatchingTag(a.tag, opts?.activeWorkspaceTag) ? 1 : 0;
    const bWs = isWorkspaceMatchingTag(b.tag, opts?.activeWorkspaceTag) ? 1 : 0;
    if (bWs !== aWs) return bWs - aWs;
    const aSel = selectedSet.has(a.tag.toLowerCase()) ? 1 : 0;
    const bSel = selectedSet.has(b.tag.toLowerCase()) ? 1 : 0;
    if (bSel !== aSel) return bSel - aSel;
    if (b.count !== a.count) return b.count - a.count;
    return a.tag.localeCompare(b.tag);
  });
}

// src/client/locale.ts
var import_react = require("react");
function normalizeLocale(raw) {
  return String(raw ?? "").toLowerCase().startsWith("de") ? "de" : "en";
}
function readLocaleCode(ctx, injectedLoc) {
  try {
    const loc = injectedLoc ?? (typeof ctx?.get === "function" ? ctx.get("locale") : void 0);
    const active = loc?.getSnapshot?.()?.active;
    if (typeof active === "string" && active.trim()) {
      return normalizeLocale(active);
    }
    const docLang = typeof document !== "undefined" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() ? document.documentElement.lang.trim() : void 0;
    if (docLang) return normalizeLocale(docLang);
    if (typeof navigator !== "undefined" && navigator.language) {
      return normalizeLocale(navigator.language);
    }
    return "en";
  } catch {
    return "en";
  }
}
function useFundusLocale(ctx) {
  const [locale, setLocale] = (0, import_react.useState)(() => readLocaleCode(ctx));
  (0, import_react.useEffect)(() => {
    setLocale(readLocaleCode(ctx));
    let directUnsub;
    let injectedUnsub;
    try {
      const loc = typeof ctx?.get === "function" ? ctx.get("locale") : void 0;
      const u = loc?.subscribe?.(() => setLocale(readLocaleCode(ctx, loc)));
      if (typeof u === "function") directUnsub = u;
      if (!directUnsub && typeof ctx?.inject === "function") {
        ctx.inject(["locale"], (lCtx) => {
          const lSvc = lCtx?.locale ?? lCtx?.get?.("locale");
          setLocale(readLocaleCode(lCtx, lSvc));
          const iu = lSvc?.subscribe?.(() => setLocale(readLocaleCode(lCtx, lSvc)));
          if (typeof iu === "function") injectedUnsub = iu;
        });
      }
    } catch {
    }
    return () => {
      directUnsub?.();
      injectedUnsub?.();
    };
  }, [ctx]);
  return locale;
}

// src/client/MediaGrid.tsx
var import_react2 = require("react");

// src/client/composerRef.ts
function findComposerInput() {
  if (typeof document === "undefined") return null;
  const direct = document.querySelector("[data-composer-input]");
  if (direct) {
    if (direct instanceof HTMLTextAreaElement || direct instanceof HTMLInputElement || direct.isContentEditable) {
      return direct;
    }
    const nested = direct.querySelector(
      'textarea, input[type="text"], [contenteditable="true"]'
    );
    if (nested) return nested;
    return direct;
  }
  return document.querySelector(
    'textarea[placeholder], [contenteditable="true"][role="textbox"]'
  ) ?? null;
}
function focusAndInsert(el, token) {
  try {
    el.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  } catch {
  }
  el.focus();
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const needsSpaceBefore = start > 0 && !/\s$/.test(el.value.slice(0, start));
    const insertStr = needsSpaceBefore ? ` ${token}` : token;
    const nextVal = el.value.slice(0, start) + insertStr + el.value.slice(end);
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, nextVal);
    else el.value = nextVal;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    const caret = start + insertStr.length;
    el.setSelectionRange(caret, caret);
    el.focus();
    return true;
  }
  try {
    if (typeof document.execCommand === "function") {
      const sel = typeof window !== "undefined" ? window.getSelection?.() : null;
      if (sel && (!sel.rangeCount || !el.contains(sel.anchorNode))) {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (document.execCommand("insertText", false, token)) {
        el.focus();
        return true;
      }
    }
  } catch {
  }
  return false;
}
function insertFundusRefInComposer(id, title, opts) {
  const safeTitle = title.replace(/"/g, "'").trim();
  const token = `[Source ${id} "${safeTitle}"] `;
  const run = () => {
    const el = findComposerInput();
    if (el && focusAndInsert(el, token)) return;
    void globalThis.navigator?.clipboard?.writeText?.(token);
  };
  if (opts?.deferMs && opts.deferMs > 0) {
    setTimeout(run, opts.deferMs);
  } else {
    run();
  }
}

// src/client/MediaGrid.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function MediaRowCard({
  item,
  locale,
  canInsert,
  busy,
  selectedTags,
  onOpenLightbox,
  onInsertIntoGalley,
  onToggleTag
}) {
  const visibleTags = item.tags.filter((tg) => tg !== "chat-attachment");
  const isChatUpload = item.tags.includes("chat-attachment");
  const selectedSet = new Set(selectedTags.map((s) => s.toLowerCase()));
  const dims = item.widthPx && item.heightPx ? `${item.widthPx}\xD7${item.heightPx}` : null;
  const showCaption = item.caption && item.caption.trim().toLowerCase() !== item.title.trim().toLowerCase();
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "article",
    {
      className: "dsh-fundus-card dsh-fundus-media-row",
      "data-testid": `fundus-card-${item.sourceId}`,
      onClick: () => onOpenLightbox(item),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "img",
          {
            className: "dsh-fundus-media-thumb-sm",
            src: `/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`,
            alt: item.title,
            loading: "lazy"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-card-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "dsh-fundus-card-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-card-title-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-fundus-kind-badge", children: formatKindBadge("media", locale) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { className: "dsh-fundus-title", title: item.sourceId, children: item.title })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "dsh-fundus-actions", children: [
              canInsert ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  disabled: busy,
                  onClick: (e) => {
                    e.stopPropagation();
                    onInsertIntoGalley(item);
                  },
                  children: t(locale, "insertIntoDoc")
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  title: `${t(locale, "citeInChatTitle")} (${item.sourceId})`,
                  onClick: (e) => {
                    e.stopPropagation();
                    insertFundusRefInComposer(item.sourceId, item.title);
                  },
                  children: [
                    "\u{1F4AC} ",
                    t(locale, "citeInChat")
                  ]
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-meta", children: [
            dims ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: dims }) : null,
            item.mimeType ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
              dims ? " \xB7 " : "",
              item.mimeType.replace(/^image\//, "").toUpperCase()
            ] }) : null
          ] }),
          showCaption ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-fundus-snippet", children: item.caption }) : null,
          isChatUpload || visibleTags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { className: "dsh-fundus-card-foot", children: [
            isChatUpload ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-fundus-chat-upload-pill", children: t(locale, "chatUpload") }) : null,
            visibleTags.slice(0, 5).map((tg) => {
              const active = selectedSet.has(tg.toLowerCase());
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: `dsh-fundus-tag-mini${active ? " is-active" : ""}`,
                  onClick: (e) => {
                    e.stopPropagation();
                    onToggleTag(tg);
                  },
                  children: formatTagLabel(tg)
                },
                tg
              );
            })
          ] }) : null
        ] })
      ]
    }
  );
}
function MediaGrid({
  items,
  locale,
  canInsert,
  busy,
  onOpenLightbox,
  onInsertIntoGalley
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-media-grid", "data-testid": "fundus-media-grid", children: items.map((item) => {
    const dims = item.widthPx && item.heightPx ? `${item.widthPx}\xD7${item.heightPx}` : "";
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "article",
      {
        className: "dsh-fundus-media-tile",
        "data-testid": `fundus-tile-${item.sourceId}`,
        onClick: () => onOpenLightbox(item),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-media-tile-frame", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "img",
            {
              className: "dsh-fundus-media-tile-img",
              src: `/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`,
              alt: item.title,
              loading: "lazy"
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-media-tile-info", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { className: "dsh-fundus-media-tile-title", title: item.sourceId, children: item.title }),
            dims ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-fundus-meta", children: dims }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-actions", children: [
              canInsert ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  disabled: busy,
                  onClick: (e) => {
                    e.stopPropagation();
                    onInsertIntoGalley(item);
                  },
                  children: t(locale, "insertIntoDoc")
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  title: `${t(locale, "citeInChatTitle")} (${item.sourceId})`,
                  onClick: (e) => {
                    e.stopPropagation();
                    insertFundusRefInComposer(item.sourceId, item.title);
                  },
                  children: "\u{1F4AC}"
                }
              )
            ] })
          ] })
        ]
      },
      item.sourceId
    );
  }) });
}
function MediaLightbox({
  item,
  locale,
  canInsert,
  busy,
  onClose,
  onInsertIntoGalley,
  onSaveMedia
}) {
  const dialogRef = (0, import_react2.useRef)(
    null
  );
  const [editing, setEditing] = (0, import_react2.useState)(false);
  const [draftTitle, setDraftTitle] = (0, import_react2.useState)("");
  const [draftCaption, setDraftCaption] = (0, import_react2.useState)("");
  const [draftTags, setDraftTags] = (0, import_react2.useState)("");
  const [saving, setSaving] = (0, import_react2.useState)(false);
  (0, import_react2.useEffect)(() => {
    if (item) {
      setEditing(false);
      setDraftTitle(item.title);
      setDraftCaption(item.caption ?? "");
      setDraftTags(item.tags.filter((tg) => tg !== "chat-attachment").join(", "));
    }
  }, [item]);
  (0, import_react2.useEffect)(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (item) {
      if (!dlg.open) {
        try {
          dlg.showModal?.();
        } catch {
        }
      }
    } else if (dlg.open) {
      try {
        dlg.close?.();
      } catch {
      }
    }
  }, [item]);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "dialog",
    {
      ref: dialogRef,
      className: "dsh-fundus-dialog",
      onClose,
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      },
      children: item ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-dialog-inner", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-dialog-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { title: item.sourceId, children: item.title }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "dsh-fundus-actions", children: [
            canInsert ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-btn",
                disabled: busy,
                onClick: () => onInsertIntoGalley(item),
                children: t(locale, "insertIntoDoc")
              }
            ) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-btn",
                title: `${t(locale, "citeInChatTitle")} (${item.sourceId})`,
                onClick: () => {
                  onClose();
                  insertFundusRefInComposer(item.sourceId, item.title, { deferMs: 20 });
                },
                children: [
                  "\u{1F4AC} ",
                  t(locale, "citeInChat")
                ]
              }
            ),
            onSaveMedia ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-btn",
                onClick: () => setEditing((v) => !v),
                children: [
                  "\u270E ",
                  t(locale, "editTags")
                ]
              }
            ) : null,
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "dsh-fundus-btn", onClick: onClose, children: [
              "\u2715 ",
              t(locale, "closeLightbox")
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "img",
          {
            src: `/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`,
            alt: item.title,
            className: "dsh-fundus-dialog-img"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-meta", children: [
          `${item.widthPx ?? "?"}\xD7${item.heightPx ?? "?"} \xB7 ${item.mimeType ?? ""}`,
          item.license ? ` \xB7 ${item.license}` : "",
          item.attribution ? ` \xB7 ${item.attribution}` : ""
        ] }),
        editing && onSaveMedia ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "form",
          {
            style: { display: "flex", flexDirection: "column", gap: 6, marginTop: 6 },
            onSubmit: async (e) => {
              e.preventDefault();
              if (!draftTitle.trim()) return;
              setSaving(true);
              const preservedChat = item.tags.includes("chat-attachment") ? ["chat-attachment"] : [];
              const parsedTags = [
                ...preservedChat,
                ...draftTags.split(",").map((s) => s.trim()).filter(Boolean)
              ];
              const ok = await onSaveMedia({
                sourceId: item.sourceId,
                title: draftTitle.trim(),
                caption: draftCaption.trim(),
                tags: parsedTags
              });
              setSaving(false);
              if (ok) setEditing(false);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { style: { fontSize: 11 }, children: [
                t(locale, "fieldTitle"),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    type: "text",
                    value: draftTitle,
                    onChange: (e) => setDraftTitle(e.target.value),
                    style: { width: "100%", padding: "4px 6px", marginTop: 2, fontSize: 12 }
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { style: { fontSize: 11 }, children: [
                t(locale, "fieldCaption"),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "textarea",
                  {
                    rows: 2,
                    value: draftCaption,
                    onChange: (e) => setDraftCaption(e.target.value),
                    style: { width: "100%", padding: "4px 6px", marginTop: 2, fontSize: 12 }
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { style: { fontSize: 11 }, children: [
                t(locale, "fieldTags"),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "input",
                  {
                    type: "text",
                    value: draftTags,
                    onChange: (e) => setDraftTags(e.target.value),
                    style: { width: "100%", padding: "4px 6px", marginTop: 2, fontSize: 12 }
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", gap: 6 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "button",
                  {
                    type: "submit",
                    className: "dsh-fundus-btn dsh-fundus-btn-accent",
                    disabled: saving || !draftTitle.trim(),
                    children: t(locale, "saveTags")
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "dsh-fundus-btn",
                    onClick: () => setEditing(false),
                    children: t(locale, "cancelEdit")
                  }
                )
              ] })
            ]
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          item.caption && item.caption.trim().toLowerCase() !== item.title.trim().toLowerCase() ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-snippet", children: item.caption }) : null,
          item.tags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-meta", children: item.tags.filter((tg) => tg !== "chat-attachment").map(formatTagLabel).join(", ") }) : null
        ] })
      ] }) : null
    }
  );
}

// src/client/SourceCard.tsx
var import_react3 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
function formatShortDate(iso) {
  if (!iso || iso.length < 10) return "";
  return iso.slice(0, 10);
}
function SourceCard({
  item,
  locale,
  isSearch,
  expanded,
  selectedTags,
  canInsert = false,
  busy = false,
  onToggleExpand,
  onToggleTag,
  onInsertPassage
}) {
  const [passages, setPassages] = (0, import_react3.useState)(null);
  const [loading, setLoading] = (0, import_react3.useState)(false);
  const [showAllInSearch, setShowAllInSearch] = (0, import_react3.useState)(false);
  const [copiedId, setCopiedId] = (0, import_react3.useState)(null);
  const hasSearchMatches = isSearch && (item.matchedPassages?.length ?? 0) > 0;
  const needsFullPassages = expanded && (!hasSearchMatches || showAllInSearch);
  (0, import_react3.useEffect)(() => {
    if (!needsFullPassages || passages !== null) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/fundus/item?id=${encodeURIComponent(item.sourceId)}&includePassages=1`).then((res) => res.ok ? res.json() : null).then((json) => {
      if (!cancelled) {
        setPassages(Array.isArray(json?.passages) ? json.passages : []);
      }
    }).catch(() => {
      if (!cancelled) setPassages([]);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [needsFullPassages, passages, item.sourceId]);
  (0, import_react3.useEffect)(() => {
    if (!expanded) setShowAllInSearch(false);
  }, [expanded]);
  const copyText = (id, text) => {
    void globalThis.navigator?.clipboard?.writeText?.(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((cur) => cur === id ? null : cur);
    }, 1500);
  };
  const badge = formatKindBadge(item.sourceKind, locale);
  const sizeStr = formatHumanSize(item.byteLength);
  const dateStr = formatShortDate(item.publishedDate || item.updatedAt);
  const passageLabel = item.passageCount === 1 ? t(locale, "passageOne") : t(locale, "passagesCount").replace("{count}", String(item.passageCount));
  const matchLabel = item.matchCount && item.matchCount > 0 ? item.matchCount === 1 ? t(locale, "matchingPassageOne") : t(locale, "matchingPassages").replace("{count}", String(item.matchCount)) : null;
  const visibleTags = item.tags.filter((tg) => tg !== "chat-attachment");
  const isChatUpload = item.tags.includes("chat-attachment");
  const selectedSet = new Set(selectedTags.map((s) => s.toLowerCase()));
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "article",
    {
      className: `dsh-fundus-card${expanded ? " is-expanded" : ""}`,
      "data-testid": `fundus-card-${item.sourceId}`,
      onClick: () => onToggleExpand(item.sourceId),
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-card-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "dsh-fundus-card-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-card-title-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-kind-badge", children: badge }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { className: "dsh-fundus-title", title: item.sourceId, children: item.title })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-actions", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "button",
            {
              type: "button",
              className: "dsh-fundus-btn",
              title: `${t(locale, "citeInChatTitle")} (${item.sourceId})`,
              onClick: (e) => {
                e.stopPropagation();
                insertFundusRefInComposer(item.sourceId, item.title);
              },
              children: [
                "\u{1F4AC} ",
                t(locale, "citeInChat")
              ]
            }
          ) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-meta", children: [
          matchLabel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-match-pill", children: matchLabel }) : null,
          item.passageCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: passageLabel }) : null,
          sizeStr ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            "\xB7 ",
            sizeStr
          ] }) : null,
          dateStr ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            "\xB7 ",
            dateStr
          ] }) : null,
          item.author ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            "\xB7 ",
            item.author
          ] }) : null
        ] }),
        item.snippet ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dsh-fundus-snippet", children: item.snippet }) : null,
        isChatUpload || visibleTags.length > 0 || item.license ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("footer", { className: "dsh-fundus-card-foot", children: [
          isChatUpload ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-chat-upload-pill", children: t(locale, "chatUpload") }) : null,
          visibleTags.slice(0, 6).map((tg) => {
            const active = selectedSet.has(tg.toLowerCase());
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                className: `dsh-fundus-tag-mini${active ? " is-active" : ""}`,
                onClick: (e) => {
                  e.stopPropagation();
                  onToggleTag(tg);
                },
                children: formatTagLabel(tg)
              },
              tg
            );
          }),
          item.license ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-license", children: item.license }) : null
        ] }) : null,
        expanded ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "div",
          {
            className: "dsh-fundus-passages",
            "data-testid": `fundus-passages-${item.sourceId}`,
            onClick: (e) => e.stopPropagation(),
            children: hasSearchMatches && !showAllInSearch ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              (item.matchedPassages ?? []).map((mp) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-passage-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-passage-head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-passage-loc", title: mp.id, children: mp.sectionHeading || mp.locator || "\u2014" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "dsh-fundus-actions", children: [
                    canInsert && onInsertPassage ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        "data-testid": `fundus-insert-passage-${mp.id}`,
                        disabled: busy,
                        onClick: () => onInsertPassage(mp.id),
                        children: t(locale, "insertIntoDoc")
                      }
                    ) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        title: `${t(locale, "citeInChatTitle")} (${mp.id})`,
                        onClick: () => insertFundusRefInComposer(mp.id, item.title),
                        children: [
                          "\u{1F4AC} ",
                          t(locale, "citeInChat")
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        onClick: () => copyText(mp.id, mp.snippet),
                        children: copiedId === mp.id ? t(locale, "copied") : t(locale, "copyQuote")
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dsh-fundus-passage-text", children: mp.snippet })
              ] }, mp.id)),
              item.passageCount > (item.matchedPassages?.length ?? 0) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn dsh-fundus-expand-all",
                  onClick: () => setShowAllInSearch(true),
                  children: t(locale, "showAllPassages").replace("{count}", String(item.passageCount))
                }
              ) : null
            ] }) : loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-fundus-meta", children: t(locale, "loadingPassages") }) : passages && passages.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              hasSearchMatches ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn dsh-fundus-expand-all",
                  onClick: () => setShowAllInSearch(false),
                  children: t(locale, "showMatchesOnly")
                }
              ) : null,
              passages.map((p) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-passage-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-fundus-passage-head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-fundus-passage-loc", title: p.id, children: p.sectionHeading || `#${p.ordinal + 1}` }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "dsh-fundus-actions", children: [
                    canInsert && onInsertPassage ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        "data-testid": `fundus-insert-passage-${p.id}`,
                        disabled: busy,
                        onClick: () => onInsertPassage(p.id),
                        children: t(locale, "insertIntoDoc")
                      }
                    ) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        title: `${t(locale, "citeInChatTitle")} (${p.id})`,
                        onClick: () => insertFundusRefInComposer(p.id, item.title),
                        children: [
                          "\u{1F4AC} ",
                          t(locale, "citeInChat")
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "dsh-fundus-btn",
                        onClick: () => copyText(p.id, p.text),
                        children: copiedId === p.id ? t(locale, "copied") : t(locale, "copyQuote")
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dsh-fundus-passage-text", children: p.text })
              ] }, p.id))
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-fundus-meta", children: t(locale, "noPassages") })
          }
        ) : null
      ] })
    }
  );
}

// src/client/FundusPane.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var PAGE_LIMIT = 50;
var DEFAULT_VISIBLE_TAGS = 8;
function useNoopSessions(selector) {
  return selector({ byId: {} });
}
function useNoopWorkspaces(selector) {
  return selector({ items: [] });
}
function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 32768;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return typeof globalThis.btoa === "function" ? globalThis.btoa(bin) : "";
}
async function readBrowserFileBase64(file) {
  if (typeof file.arrayBuffer === "function") {
    const buf = await file.arrayBuffer();
    return arrayBufferToBase64(buf);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      resolve(res.replace(/^data:[^;]+;base64,/, ""));
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}
function deriveWorkspaceTag(cwd) {
  if (!cwd) return null;
  const leaf = cwd.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "";
  return leaf.replace(/ä/gi, "ae").replace(/ö/gi, "oe").replace(/ü/gi, "ue").replace(/ß/gi, "ss").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || null;
}
function FundusPane(props = {}) {
  const {
    ctx,
    sessionId: rawSessionId,
    useSessions = useNoopSessions,
    useWorkspaces = useNoopWorkspaces
  } = props;
  const locale = useFundusLocale(ctx);
  const cleanSessionId = typeof rawSessionId === "string" && rawSessionId.trim() ? rawSessionId.trim() : null;
  const sessionCwd = useSessions((snap) => {
    if (!cleanSessionId) return null;
    const c = snap?.byId?.[cleanSessionId]?.cwd;
    return typeof c === "string" && c.trim() && c.trim() !== "/" ? c.trim() : null;
  });
  const sessionBusy = useSessions((snap) => {
    if (!cleanSessionId) return false;
    const s = snap?.byId?.[cleanSessionId];
    if (!s) return false;
    return Boolean(s.busy ?? s.isBusy ?? s.running);
  });
  const workspaceCwd = useWorkspaces((snap) => {
    const items2 = snap?.items ?? [];
    if (cleanSessionId) {
      const match = items2.find((w) => w.sessionIds?.includes(cleanSessionId));
      if (match?.path && match.path.trim() && match.path.trim() !== "/") return match.path.trim();
    }
    const first = items2[0]?.path;
    return typeof first === "string" && first.trim() && first.trim() !== "/" ? first.trim() : null;
  });
  const resolvedCwd = sessionCwd || workspaceCwd || null;
  const activeWorkspaceTag = (0, import_react4.useMemo)(() => deriveWorkspaceTag(resolvedCwd), [resolvedCwd]);
  const [query, setQuery] = (0, import_react4.useState)("");
  const [typeFilter, setTypeFilter] = (0, import_react4.useState)("all");
  const [selectedTags, setSelectedTags] = (0, import_react4.useState)([]);
  const [tagMode, setTagMode] = (0, import_react4.useState)("and");
  const [sortBy, setSortBy] = (0, import_react4.useState)("newest");
  const [userPickedSort, setUserPickedSort] = (0, import_react4.useState)(false);
  const [showAllTags, setShowAllTags] = (0, import_react4.useState)(false);
  const [items, setItems] = (0, import_react4.useState)([]);
  const [tagFacets, setTagFacets] = (0, import_react4.useState)([]);
  const [hasMore, setHasMore] = (0, import_react4.useState)(false);
  const [stats, setStats] = (0, import_react4.useState)({ sources: 0, passages: 0, media: 0 });
  const [expandedId, setExpandedId] = (0, import_react4.useState)(null);
  const [showImport, setShowImport] = (0, import_react4.useState)(false);
  const [importPathDraft, setImportPathDraft] = (0, import_react4.useState)("");
  const [busy, setBusy] = (0, import_react4.useState)(false);
  const [loadingMore, setLoadingMore] = (0, import_react4.useState)(false);
  const [notice, setNotice] = (0, import_react4.useState)(null);
  const [lightboxItem, setLightboxItem] = (0, import_react4.useState)(
    null
  );
  const [unimportedMissions, setUnimportedMissions] = (0, import_react4.useState)([]);
  const [visionStatus, setVisionStatus] = (0, import_react4.useState)(null);
  const [selectedVisionModelId, setSelectedVisionModelId] = (0, import_react4.useState)("");
  const [autoTagging, setAutoTagging] = (0, import_react4.useState)(false);
  const fetchVisionStatus = (0, import_react4.useCallback)(async () => {
    try {
      const res = await fetch("/api/fundus/vision/status");
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        setVisionStatus(data);
        setSelectedVisionModelId((cur) => {
          if (cur && data.models.some((m) => m.id === cur)) return cur;
          return data.preferredLocal?.id ?? data.preferredCloud?.id ?? "";
        });
      }
    } catch {
    }
  }, []);
  (0, import_react4.useEffect)(() => {
    if (typeFilter === "images") {
      void fetchVisionStatus();
    }
  }, [typeFilter, fetchVisionStatus]);
  const handleAutoTag = (0, import_react4.useCallback)(async () => {
    if (!visionStatus || autoTagging) return;
    const chosen = visionStatus.models.find((m) => m.id === selectedVisionModelId) ?? visionStatus.preferredLocal ?? visionStatus.preferredCloud;
    if (!chosen) return;
    setAutoTagging(true);
    const pollId = setInterval(() => {
      void fetchVisionStatus();
    }, 1500);
    try {
      const res = await fetch("/api/fundus/media/auto-tag", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: chosen.provider, model: chosen.model })
      });
      const data = await res.json();
      if (data?.ok) {
        setNotice(t(locale, "autoTagDoneNotice").replace("{tagged}", String(data.tagged ?? 0)));
      } else if (data?.message) {
        setNotice(data.message);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err));
    } finally {
      clearInterval(pollId);
      setAutoTagging(false);
      void fetchVisionStatus();
      void refreshNowRef.current?.();
    }
  }, [visionStatus, autoTagging, selectedVisionModelId, fetchVisionStatus, locale]);
  const handleCancelAutoTag = (0, import_react4.useCallback)(async () => {
    try {
      await fetch("/api/fundus/media/auto-tag", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cancel: true })
      });
    } catch {
    }
  }, []);
  const handleSaveMedia = (0, import_react4.useCallback)(
    async (input) => {
      try {
        const res = await fetch("/api/fundus/media/update", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input)
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setNotice(data?.message ?? "Failed to save metadata");
          return false;
        }
        setLightboxItem(
          (cur) => cur && cur.sourceId === input.sourceId ? { ...cur, title: input.title, caption: input.caption, tags: input.tags } : cur
        );
        setNotice(t(locale, "savedNotice"));
        void refreshNowRef.current?.();
        void fetchVisionStatus();
        return true;
      } catch {
        return false;
      }
    },
    [locale, fetchVisionStatus]
  );
  const refreshNowRef = (0, import_react4.useRef)(null);
  const isSearch = query.trim().length > 0 && query.trim() !== "*";
  const effectiveSort = isSearch && !userPickedSort ? "relevance" : !isSearch && sortBy === "relevance" ? "newest" : sortBy;
  const timerRef = (0, import_react4.useRef)(null);
  const prevSessionBusy = (0, import_react4.useRef)(sessionBusy);
  const stateRef = (0, import_react4.useRef)({
    query,
    typeFilter,
    selectedTags,
    tagMode,
    effectiveSort
  });
  stateRef.current = { query, typeFilter, selectedTags, tagMode, effectiveSort };
  const fetchLibrary = (0, import_react4.useCallback)(
    async (params) => {
      try {
        const qs = new URLSearchParams();
        if (params.query.trim()) qs.set("q", params.query.trim());
        if (params.typeFilter !== "all") qs.set("type", params.typeFilter);
        if (params.selectedTags.length > 0) {
          qs.set("tags", params.selectedTags.join(","));
          qs.set("tagMode", params.tagMode);
        }
        qs.set("sort", params.sort);
        qs.set("limit", String(PAGE_LIMIT));
        if (params.offset && params.offset > 0) qs.set("offset", String(params.offset));
        const res = await fetch(`/api/fundus/library?${qs.toString()}`);
        if (!res.ok) {
          if (!params.append) setItems([]);
          return;
        }
        const json = await res.json();
        const nextItems = Array.isArray(json.items) ? json.items : [];
        setItems((cur) => params.append ? [...cur, ...nextItems] : nextItems);
        if (Array.isArray(json.tagFacets)) setTagFacets(json.tagFacets);
        setHasMore(Boolean(json.hasMore));
        if (json.stats) setStats(json.stats);
      } catch {
        if (!params.append) setItems([]);
      }
    },
    []
  );
  const loadUnimportedMissions = (0, import_react4.useCallback)(async (cwd) => {
    if (!cwd) {
      setUnimportedMissions([]);
      return;
    }
    try {
      const res = await fetch(`/api/fundus/unimported-missions?cwd=${encodeURIComponent(cwd)}`);
      if (!res.ok) {
        setUnimportedMissions([]);
        return;
      }
      const json = await res.json();
      setUnimportedMissions(json.missions ?? []);
      if (json.stats) setStats(json.stats);
    } catch {
      setUnimportedMissions([]);
    }
  }, []);
  const refreshAll = (0, import_react4.useCallback)(() => {
    const s = stateRef.current;
    void fetchLibrary({
      query: s.query,
      typeFilter: s.typeFilter,
      selectedTags: s.selectedTags,
      tagMode: s.tagMode,
      sort: s.effectiveSort
    });
    void loadUnimportedMissions(resolvedCwd);
  }, [fetchLibrary, loadUnimportedMissions, resolvedCwd]);
  refreshNowRef.current = async () => {
    refreshAll();
  };
  (0, import_react4.useEffect)(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void fetchLibrary({
        query,
        typeFilter,
        selectedTags,
        tagMode,
        sort: effectiveSort
      });
    }, 140);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, typeFilter, selectedTags, tagMode, effectiveSort, fetchLibrary]);
  (0, import_react4.useEffect)(() => {
    void loadUnimportedMissions(resolvedCwd);
    refreshAll();
  }, [resolvedCwd, loadUnimportedMissions, refreshAll]);
  (0, import_react4.useEffect)(() => {
    const wasBusy = prevSessionBusy.current;
    prevSessionBusy.current = sessionBusy;
    if (wasBusy && !sessionBusy) refreshAll();
  }, [sessionBusy, refreshAll]);
  (0, import_react4.useEffect)(() => {
    const onFocus = () => refreshAll();
    const onVis = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        refreshAll();
      }
    };
    if (typeof window !== "undefined") window.addEventListener("focus", onFocus);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVis);
    return () => {
      if (typeof window !== "undefined") window.removeEventListener("focus", onFocus);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis);
    };
  }, [refreshAll]);
  const handleQueryChange = (val) => {
    const wasSearch = query.trim().length > 0;
    const nextSearch = val.trim().length > 0;
    setQuery(val);
    if (wasSearch !== nextSearch) {
      setUserPickedSort(false);
      if (!nextSearch && sortBy === "relevance") setSortBy("newest");
    }
  };
  const toggleTag = (tag) => {
    const norm = tag.trim().toLowerCase();
    if (!norm) return;
    setSelectedTags(
      (cur) => cur.some((c) => c.toLowerCase() === norm) ? cur.filter((c) => c.toLowerCase() !== norm) : [...cur, norm]
    );
  };
  const resetFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setSelectedTags([]);
    setTagMode("and");
    setSortBy("newest");
    setUserPickedSort(false);
  };
  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      await fetchLibrary({
        query,
        typeFilter,
        selectedTags,
        tagMode,
        sort: effectiveSort,
        offset: items.length,
        append: true
      });
    } finally {
      setLoadingMore(false);
    }
  };
  const openLightbox = async (item) => {
    setLightboxItem(item);
    try {
      const res = await fetch(`/api/fundus/item?id=${encodeURIComponent(item.sourceId)}`);
      if (res.ok) {
        const full = await res.json();
        setLightboxItem(
          (cur) => cur && cur.sourceId === item.sourceId ? {
            ...cur,
            caption: full.caption ?? cur.caption,
            license: full.license ?? cur.license,
            attribution: full.attribution ?? ""
          } : cur
        );
      }
    } catch {
    }
  };
  const handleUploadFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setNotice(null);
    let okCount = 0;
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        if (!file) continue;
        const fileBase64 = await readBrowserFileBase64(file);
        if (!fileBase64) continue;
        const res = await fetch("/api/fundus/ingest", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            op: "ingest",
            filename: file.name,
            fileBase64,
            ...resolvedCwd ? { cwd: resolvedCwd } : {},
            ...cleanSessionId ? { sessionId: cleanSessionId } : {}
          })
        });
        if (res.ok) okCount += 1;
      }
      refreshAll();
      setNotice(t(locale, "importedCount").replace("{count}", String(okCount)));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };
  const handleImportPath = async () => {
    const trimmed = importPathDraft.trim();
    if (!trimmed) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "ingest",
          filePath: trimmed,
          ...resolvedCwd ? { cwd: resolvedCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`);
      } else {
        const count = json.ingestedSources ?? (json.sourceId ? 1 : 0);
        setImportPathDraft("");
        refreshAll();
        setNotice(t(locale, "importedCount").replace("{count}", String(count)));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };
  const handleImportWebMission = async (missionId) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "import_mission",
          ...missionId ? { missionId } : { importAll: true },
          ...resolvedCwd ? { cwd: resolvedCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`);
      } else {
        refreshAll();
        setNotice(
          t(locale, "importedMissionCount").replace("{sources}", String(json.importedSources ?? 0))
        );
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };
  const handleInsertMediaIntoGalley = async (item) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "stage_media",
          sourceId: item.sourceId,
          insertBlock: true,
          ...resolvedCwd ? { cwd: resolvedCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setNotice(
          json.code === "NO_ACTIVE_PACKET" ? t(locale, "noActiveDocNotice") : json.message ?? `HTTP ${res.status}`
        );
      } else {
        setNotice(t(locale, "insertedNotice").replace("{assetId}", String(json.assetId ?? "a1")));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Stage failed");
    } finally {
      setBusy(false);
    }
  };
  const handleInsertPassageIntoGalley = async (passageId) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "insert_passage",
          passageId,
          ...resolvedCwd ? { cwd: resolvedCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setNotice(
          json.code === "NO_ACTIVE_PACKET" ? t(locale, "noActiveDocNotice") : json.message ?? `HTTP ${res.status}`
        );
      } else {
        setNotice(t(locale, "insertedQuoteNotice"));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Insert failed");
    } finally {
      setBusy(false);
    }
  };
  const orderedTags = (0, import_react4.useMemo)(
    () => orderTagFacets(tagFacets, { activeWorkspaceTag, selectedTags }),
    [tagFacets, activeWorkspaceTag, selectedTags]
  );
  const visibleTags = showAllTags ? orderedTags : orderedTags.slice(0, DEFAULT_VISIBLE_TAGS);
  const hiddenTagCount = Math.max(0, orderedTags.length - visibleTags.length);
  const selectedSet = (0, import_react4.useMemo)(
    () => new Set(selectedTags.map((s) => s.toLowerCase())),
    [selectedTags]
  );
  const hasActiveFilters = isSearch || typeFilter !== "all" || selectedTags.length > 0;
  const canInsertMedia = Boolean(resolvedCwd || cleanSessionId);
  const typePills = [
    ["all", t(locale, "typeAll")],
    ["documents", t(locale, "typeDocuments")],
    ["web", t(locale, "typeWeb")],
    ["images", t(locale, "typeImages")]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-pane", "data-dsh-fundus": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: formatStats(locale, stats) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "dsh-fundus-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-btn",
            "data-testid": "fundus-import-toggle",
            onClick: () => setShowImport((v) => !v),
            children: t(locale, "importBtn")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-refresh",
            title: t(locale, "refresh"),
            onClick: () => refreshAll(),
            children: "\u21BB"
          }
        )
      ] })
    ] }),
    unimportedMissions.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-import", "data-testid": "fundus-unimported-missions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "dsh-fundus-meta", children: t(locale, "unimportedMissionsHint").replace(
        "{count}",
        String(unimportedMissions.length)
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-actions", children: [
        unimportedMissions.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-btn dsh-fundus-btn-accent",
            disabled: busy,
            onClick: () => void handleImportWebMission(void 0),
            children: t(locale, "importAllMissions").replace(
              "{count}",
              String(unimportedMissions.length)
            )
          }
        ) : null,
        unimportedMissions.map((m) => {
          const shortTitle = m.title && m.title.length > 28 ? `${m.title.slice(0, 27)}\u2026` : m.title || m.missionId;
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "button",
            {
              type: "button",
              className: "dsh-fundus-btn",
              disabled: busy,
              "data-testid": `fundus-import-mission-${m.missionId}`,
              title: `${m.title} (${m.unimportedPageCount}/${m.fullPageCount})`,
              onClick: () => void handleImportWebMission(m.missionId),
              children: [
                "+ ",
                shortTitle,
                " (",
                m.unimportedPageCount,
                ")"
              ]
            },
            m.missionId
          );
        })
      ] })
    ] }) : null,
    showImport ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-import", "data-testid": "fundus-import-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("label", { className: "dsh-fundus-upload-label", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t(locale, "importFilesLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "input",
          {
            type: "file",
            multiple: true,
            disabled: busy,
            accept: ".md,.txt,.wiki,.csv,.json,.docx,.odt,.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg",
            onChange: (e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = "";
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-path-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "input",
          {
            className: "dsh-fundus-path-in",
            value: importPathDraft,
            placeholder: t(locale, "importPathPlaceholder"),
            disabled: busy,
            onChange: (e) => setImportPathDraft(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") void handleImportPath();
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-btn",
            disabled: busy || !importPathDraft.trim(),
            onClick: () => void handleImportPath(),
            children: t(locale, "importPathAction")
          }
        )
      ] })
    ] }) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-notice", "data-testid": "fundus-notice", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: notice }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dsh-fundus-btn", onClick: () => setNotice(null), children: "\u2715" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-search-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "input",
        {
          className: "dsh-fundus-search",
          value: query,
          placeholder: t(locale, "searchPlaceholder"),
          onChange: (e) => handleQueryChange(e.target.value)
        }
      ),
      query ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-fundus-search-clear",
          title: t(locale, "clearSearch"),
          onClick: () => handleQueryChange(""),
          children: "\u2715"
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-controls", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-fundus-pills", role: "tablist", children: typePills.map(([id, label2]) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": typeFilter === id,
          className: typeFilter === id ? "is-active" : "",
          onClick: () => setTypeFilter(id),
          children: label2
        },
        id
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "select",
        {
          className: "dsh-fundus-sort",
          "aria-label": t(locale, "sortLabel"),
          value: effectiveSort,
          onChange: (e) => {
            const v = e.target.value;
            setSortBy(v);
            setUserPickedSort(true);
          },
          children: [
            isSearch ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "relevance", children: t(locale, "sortRelevance") }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "newest", children: t(locale, "sortNewest") }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "title", children: t(locale, "sortTitle") }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "type", children: t(locale, "sortType") }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: "length", children: t(locale, "sortLength") })
          ]
        }
      )
    ] }),
    orderedTags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-tags-bar", "data-testid": "fundus-tags-bar", children: [
      visibleTags.map((f) => {
        const active = selectedSet.has(f.tag.toLowerCase());
        const isWs = isWorkspaceMatchingTag(f.tag, activeWorkspaceTag);
        return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: `dsh-fundus-tag-chip${active ? " is-active" : ""}${isWs ? " is-workspace" : ""}`,
            title: `${f.tag} (${f.count})`,
            onClick: () => toggleTag(f.tag),
            children: formatTagLabel(f.tag)
          },
          f.tag
        );
      }),
      hiddenTagCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-fundus-tag-chip dsh-fundus-tag-more",
          onClick: () => setShowAllTags(true),
          children: t(locale, "moreTags").replace("{count}", String(hiddenTagCount))
        }
      ) : showAllTags && orderedTags.length > DEFAULT_VISIBLE_TAGS ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-fundus-tag-chip dsh-fundus-tag-more",
          onClick: () => setShowAllTags(false),
          children: t(locale, "fewerTags")
        }
      ) : null,
      selectedTags.length >= 2 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-fundus-tag-mode",
          "data-testid": "fundus-tag-mode-toggle",
          onClick: () => setTagMode((m) => m === "and" ? "or" : "and"),
          children: tagMode === "and" ? t(locale, "tagModeAll") : t(locale, "tagModeAny")
        }
      ) : null
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-list", children: [
      typeFilter === "images" && visionStatus && (visionStatus.untaggedCount > 0 || autoTagging || visionStatus.progress.running) ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "div",
        {
          style: {
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 6,
            padding: "6px 8px",
            marginBottom: 6,
            borderRadius: 6,
            border: "1px solid var(--f-line)",
            background: "var(--f-desk)",
            fontSize: 11.5
          },
          children: autoTagging || visionStatus.progress.running ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t(locale, "autoTagRunning").replace("{done}", String(visionStatus.progress.done)).replace("{total}", String(visionStatus.progress.total || visionStatus.untaggedCount)) }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-btn",
                onClick: () => void handleCancelAutoTag(),
                children: t(locale, "autoTagCancel")
              }
            )
          ] }) : visionStatus.tier === "local" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "button",
            {
              type: "button",
              className: "dsh-fundus-btn dsh-fundus-btn-accent",
              onClick: () => void handleAutoTag(),
              children: [
                "\u2728 ",
                t(locale, "autoTagLocalBtn").replace("{count}", String(visionStatus.untaggedCount))
              ]
            }
          ) : visionStatus.tier === "cloud" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "select",
              {
                value: selectedVisionModelId,
                onChange: (e) => setSelectedVisionModelId(e.target.value),
                className: "dsh-fundus-sort",
                children: visionStatus.models.map((m) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("option", { value: m.id, children: m.label }, m.id))
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-btn",
                onClick: () => void handleAutoTag(),
                children: [
                  "\u2728 ",
                  t(locale, "autoTagCloudBtn").replace("{count}", String(visionStatus.untaggedCount))
                ]
              }
            )
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { opacity: 0.78 }, children: t(locale, "autoTagNoVisionHint") })
        }
      ) : null,
      items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dsh-fundus-empty-box", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "dsh-fundus-empty", children: hasActiveFilters ? t(locale, "emptyFiltered") : t(locale, "empty") }),
        hasActiveFilters ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dsh-fundus-btn", onClick: resetFilters, children: t(locale, "resetFilters") }) : null
      ] }) : typeFilter === "images" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        MediaGrid,
        {
          items,
          locale,
          canInsert: canInsertMedia,
          busy,
          onOpenLightbox: (it) => void openLightbox(it),
          onInsertIntoGalley: (it) => void handleInsertMediaIntoGalley(it)
        }
      ) : items.map(
        (item) => item.kind === "media" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          MediaRowCard,
          {
            item,
            locale,
            canInsert: canInsertMedia,
            busy,
            selectedTags,
            onOpenLightbox: (it) => void openLightbox(it),
            onInsertIntoGalley: (it) => void handleInsertMediaIntoGalley(it),
            onToggleTag: toggleTag
          },
          item.sourceId
        ) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          SourceCard,
          {
            item,
            locale,
            isSearch,
            expanded: expandedId === item.sourceId,
            selectedTags,
            canInsert: canInsertMedia,
            busy,
            onToggleExpand: (sid) => setExpandedId((cur) => cur === sid ? null : sid),
            onToggleTag: toggleTag,
            onInsertPassage: (pasId) => void handleInsertPassageIntoGalley(pasId)
          },
          item.sourceId
        )
      ),
      hasMore ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "dsh-fundus-load-more", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-fundus-btn",
          disabled: loadingMore,
          onClick: () => void handleLoadMore(),
          children: loadingMore ? t(locale, "loadingPassages") : t(locale, "loadMore")
        }
      ) }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      MediaLightbox,
      {
        item: lightboxItem,
        locale,
        canInsert: canInsertMedia,
        busy,
        onClose: () => setLightboxItem(null),
        onInsertIntoGalley: (it) => void handleInsertMediaIntoGalley(it),
        onSaveMedia: handleSaveMedia
      }
    )
  ] });
}

// src/client/index.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
var STYLE = `
[data-dsh-fundus],.dsh-fundus-pane{
  --f-paper:var(--ivory-paper,#FAF7F2);
  --f-desk:var(--ivory-desk,#EFE9DF);
  --f-surface:var(--ivory-surface,#FFFFFF);
  --f-ink:var(--ivory-ink,#1C1917);
  --f-muted:var(--ivory-ink-muted,#57534E);
  --f-line:var(--ivory-line,#E3DCD0);
  --f-ok:var(--ivory-verified,#3D6B4F);
  --f-ok-bg:rgba(61,107,79,0.12);
  color:var(--f-ink);
  font:13px/1.45 ui-sans-serif,system-ui,sans-serif;
}
body[data-ds-dark-theme] [data-dsh-fundus],body[data-ds-dark-theme] .dsh-fundus-pane{
  --f-paper:var(--ivory-paper,#1C1917);
  --f-desk:var(--ivory-desk,#262220);
  --f-surface:var(--ivory-surface,#2C2724);
  --f-ink:var(--ivory-ink,#F5F2EB);
  --f-muted:var(--ivory-ink-muted,#B5AEA4);
  --f-line:var(--ivory-line,#3D3732);
  --f-ok:var(--ivory-verified,#6EA884);
  --f-ok-bg:rgba(110,168,132,0.18);
}
.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px 10px;background:var(--f-paper);box-sizing:border-box}
.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--f-muted);font-size:12px}
.dsh-fundus-refresh,.dsh-fundus-btn,.dsh-fundus-sort{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:3px 8px;font-size:11px;line-height:1.35}
.dsh-fundus-btn:hover,.dsh-fundus-refresh:hover{border-color:var(--f-muted)}
.dsh-fundus-btn:disabled{opacity:.5;cursor:default}
.dsh-fundus-btn-accent{font-weight:600;border-color:var(--f-ok);color:var(--f-ok)}
.dsh-fundus-search-wrap{position:relative;display:flex;align-items:center}
.dsh-fundus-search,.dsh-fundus-path-in{width:100%;box-sizing:border-box;border:1px solid var(--f-line);border-radius:6px;padding:6px 26px 6px 9px;background:var(--f-surface);color:var(--f-ink);font-size:12px}
.dsh-fundus-search:focus,.dsh-fundus-path-in:focus{outline:1.5px solid var(--f-ok);border-color:var(--f-ok)}
.dsh-fundus-search-clear{position:absolute;right:6px;border:none;background:transparent;color:var(--f-muted);cursor:pointer;font-size:12px;padding:2px 4px;line-height:1}
.dsh-fundus-controls{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.dsh-fundus-pills{display:inline-flex;gap:4px;flex-wrap:wrap}
.dsh-fundus-pills button{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:3px 9px;font-size:11px;font-weight:500}
.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-tags-bar{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.dsh-fundus-tag-chip{border:1px solid var(--f-line);background:transparent;color:var(--f-muted);border-radius:12px;cursor:pointer;padding:2px 8px;font-size:11px;line-height:1.35}
.dsh-fundus-tag-chip:hover{color:var(--f-ink);border-color:var(--f-muted)}
.dsh-fundus-tag-chip.is-workspace{border-color:var(--f-ok);color:var(--f-ink)}
.dsh-fundus-tag-chip.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-tag-more{border-style:dashed}
.dsh-fundus-tag-mode{margin-left:auto;border:1px solid var(--f-ok);background:var(--f-ok-bg);color:var(--f-ink);border-radius:5px;cursor:pointer;padding:2px 7px;font-size:10.5px;font-weight:600}
.dsh-fundus-import{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--f-line);border-radius:6px;background:var(--f-desk);font-size:12px}
.dsh-fundus-upload-label{display:flex;flex-direction:column;gap:3px;font-weight:600}
.dsh-fundus-path-row{display:flex;gap:4px}
.dsh-fundus-notice{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--f-ok);border-radius:6px;background:var(--f-ok-bg);color:var(--f-ink);font-size:12px}
.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;padding-right:2px}
.dsh-fundus-card{display:flex;gap:10px;border:1px solid var(--f-line);border-radius:7px;padding:9px 10px;background:var(--f-surface);cursor:pointer;transition:border-color .12s ease}
.dsh-fundus-card:hover,.dsh-fundus-card.is-expanded{border-color:var(--f-muted)}
.dsh-fundus-card-body{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}
.dsh-fundus-card-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
.dsh-fundus-card-title-row{display:flex;align-items:baseline;gap:6px;min-width:0;flex:1}
.dsh-fundus-title{font-size:13px;font-weight:600;color:var(--f-ink);overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.dsh-fundus-kind-badge{flex-shrink:0;font-size:10px;font-weight:600;letter-spacing:.02em;padding:1px 5px;border-radius:4px;background:var(--f-desk);border:1px solid var(--f-line);color:var(--f-muted)}
.dsh-fundus-actions{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap;flex-shrink:0}
.dsh-fundus-meta{display:flex;flex-wrap:wrap;align-items:center;gap:5px;color:var(--f-muted);font-size:11.5px}
.dsh-fundus-match-pill{background:var(--f-ok-bg);color:var(--f-ok);font-weight:600;padding:1px 6px;border-radius:10px;font-size:11px}
.dsh-fundus-snippet{margin:2px 0 0;color:var(--f-ink);font-size:12.5px;line-height:1.45;opacity:.92}
.dsh-fundus-card-foot{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-top:2px}
.dsh-fundus-tag-mini{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-muted);border-radius:10px;padding:1px 7px;font-size:10.5px;cursor:pointer}
.dsh-fundus-tag-mini.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}
.dsh-fundus-license{margin-left:auto;font-size:10.5px;color:var(--f-muted)}
.dsh-fundus-chat-upload-pill{display:inline-block;padding:1px 6px;border-radius:10px;background:var(--f-desk);border:1px solid var(--f-line);color:var(--f-muted);font-size:10.5px}
.dsh-fundus-passages{margin-top:6px;padding-top:8px;border-top:1px solid var(--f-line);display:flex;flex-direction:column;gap:8px;cursor:default}
.dsh-fundus-passage-row{padding:7px 8px;border-radius:5px;background:var(--f-desk);display:flex;flex-direction:column;gap:4px}
.dsh-fundus-passage-head{display:flex;justify-content:space-between;align-items:center;gap:6px}
.dsh-fundus-passage-loc{font-size:11px;font-weight:600;color:var(--f-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-fundus-passage-text{margin:0;font-size:12.5px;line-height:1.5;color:var(--f-ink);white-space:pre-wrap;word-break:break-word}
.dsh-fundus-expand-all{align-self:flex-start}
.dsh-fundus-media-row{align-items:flex-start}
.dsh-fundus-media-thumb-sm{width:64px;height:64px;object-fit:cover;border-radius:5px;background:var(--f-desk);border:1px solid var(--f-line);flex-shrink:0;cursor:zoom-in}
.dsh-fundus-media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.dsh-fundus-media-tile{display:flex;flex-direction:column;border:1px solid var(--f-line);border-radius:7px;overflow:hidden;background:var(--f-surface);cursor:pointer}
.dsh-fundus-media-tile:hover{border-color:var(--f-muted)}
.dsh-fundus-media-tile-frame{aspect-ratio:4/3;background:var(--f-desk);display:flex;align-items:center;justify-content:center;overflow:hidden}
.dsh-fundus-media-tile-img{width:100%;height:100%;object-fit:contain;cursor:zoom-in}
.dsh-fundus-media-tile-info{padding:6px 8px;display:flex;flex-direction:column;gap:4px}
.dsh-fundus-media-tile-title{font-size:12px;font-weight:600;color:var(--f-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-fundus-empty-box{display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 12px;text-align:center}
.dsh-fundus-empty{margin:0;color:var(--f-muted);font-size:12.5px}
.dsh-fundus-load-more{display:flex;justify-content:center;padding:6px 0}
.dsh-fundus-dialog{border:1px solid var(--f-line);border-radius:8px;padding:12px;background:var(--f-paper);color:var(--f-ink);max-width:90vw;max-height:90vh}
.dsh-fundus-dialog::backdrop{background:rgba(0,0,0,.55)}
.dsh-fundus-dialog-inner{display:flex;flex-direction:column;gap:8px}
.dsh-fundus-dialog-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.dsh-fundus-dialog-img{max-width:86vw;max-height:68vh;object-fit:contain;background:var(--f-desk);border-radius:4px}
`;
function label(ctx, key) {
  return t(readLocaleCode(ctx), key);
}
function apply(ctx) {
  if (typeof document !== "undefined" && !document.querySelector("style[data-dsh-fundus]")) {
    const el = document.createElement("style");
    el.setAttribute("data-dsh-fundus", "");
    el.textContent = STYLE;
    document.head.appendChild(el);
    ctx.effect(() => () => el.remove(), "fundus: style");
  }
  const tabs = ctx.sidebarRightTabs;
  const slots = ctx.slots;
  const disposeType = tabs.register({
    id: "fundus",
    kind: "fundus",
    title: () => label(ctx, "tabTitle"),
    guide: [
      {
        id: "fundus",
        order: 290,
        title: () => label(ctx, "tabTitle"),
        description: () => label(ctx, "tabDescription"),
        icon: FundusIcon
      }
    ]
  });
  const ConnectedFundusPane = (slotProps = {}) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(FundusPane, { ...slotProps, ctx });
  const disposeBody = slots.inject(
    "sidebar.right.pane.tab",
    () => slots.register({ name: "sidebar.right.pane.tab", key: "fundus" }, ConnectedFundusPane)
  );
  ctx.effect(
    () => () => {
      disposeBody();
      disposeType();
    },
    "fundus: rightbar tab"
  );
}
return module.exports; } });
//# sourceMappingURL=client.js.map
