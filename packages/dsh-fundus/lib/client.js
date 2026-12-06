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
    tabDescription: "Search and inspect the local Fundus archive of passages, sources, and media.",
    sourcesLabel: "Sources & Media",
    refresh: "Refresh",
    searchPlaceholder: "Search passages, sources, media\u2026",
    filterAll: "All",
    filterPassages: "Passages",
    filterSources: "Sources",
    filterMedia: "Media",
    empty: "No results yet. Ingest sources or clear the search box to browse recent entries.",
    copyId: "Copy ID",
    stats: "{sources} sources \xB7 {passages} passages \xB7 {media} media",
    importBtn: "+ Import",
    importFilesLabel: "Upload files",
    importPathPlaceholder: "Local file or folder path\u2026",
    importPathAction: "Import Path",
    importedCount: "Imported {count} file(s)",
    importFromWebMission: "Import from Web Mission",
    unimportedMissionsHint: "{count} web mission(s) with pages ready to import",
    importedMissionCount: "Imported {sources} source(s) from web mission(s)",
    insertIntoDoc: "+ Insert",
    insertedNotice: "Inserted into document ({assetId})",
    refInChat: "Reference in chat",
    chatUpload: "Chat upload",
    closeLightbox: "Close",
    scopeCourse: "This course",
    scopeAll: "All courses",
    sortNewest: "Newest first",
    sortAlpha: "Title A\u2013Z"
  },
  de: {
    tabTitle: "Quellen & Medien",
    tabDescription: "Lokales Fundus-Archiv durchsuchen und Passagen, Quellen sowie Medien pr\xFCfen.",
    sourcesLabel: "Quellen & Medien",
    refresh: "Aktualisieren",
    searchPlaceholder: "Passagen, Quellen, Medien suchen\u2026",
    filterAll: "Alle",
    filterPassages: "Passagen",
    filterSources: "Quellen",
    filterMedia: "Medien",
    empty: "Noch keine Treffer. Quellen einspielen oder Suchfeld leeren, um aktuelle Eintr\xE4ge zu sehen.",
    copyId: "ID kopieren",
    stats: "{sources} Quellen \xB7 {passages} Passagen \xB7 {media} Medien",
    importBtn: "+ Import",
    importFilesLabel: "Dateien w\xE4hlen",
    importPathPlaceholder: "Lokaler Datei- oder Ordnerpfad\u2026",
    importPathAction: "Pfad importieren",
    importedCount: "{count} Datei(en) importiert",
    importFromWebMission: "Aus Web-Mission \xFCbernehmen",
    unimportedMissionsHint: "{count} Web-Mission(en) mit \xFCbernahmef\xE4higen Seiten",
    importedMissionCount: "{sources} Quelle(n) aus Web-Mission(en) \xFCbernommen",
    insertIntoDoc: "+ Einf\xFCgen",
    insertedNotice: "In Dokument eingef\xFCgt ({assetId})",
    refInChat: "Im Chat referenzieren",
    chatUpload: "Chat-Upload",
    closeLightbox: "Schlie\xDFen",
    scopeCourse: "Dieser Kurs",
    scopeAll: "Alle Kurse",
    sortNewest: "Neueste zuerst",
    sortAlpha: "Titel A\u2013Z"
  }
};
function t(locale, key) {
  return STRINGS[locale][key] ?? STRINGS.en[key];
}
function formatStats(locale, stats) {
  return t(locale, "stats").replace("{sources}", String(stats.sources)).replace("{passages}", String(stats.passages)).replace("{media}", String(stats.media));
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
var import_react = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function useNoopSessions(selector) {
  return selector({ byId: {} });
}
function useNoopWorkspaces(selector) {
  return selector({ items: [] });
}
function readLocaleCode(ctx, injectedLoc) {
  try {
    const loc = injectedLoc ?? (typeof ctx?.get === "function" ? ctx.get("locale") : void 0);
    const snap = loc?.getSnapshot?.();
    const docLang = typeof document !== "undefined" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() ? document.documentElement.lang.trim() : void 0;
    const raw = snap?.active ?? snap?.locale ?? loc?.current ?? loc?.locale ?? loc?.lang ?? loc?.getLocale?.() ?? docLang ?? (typeof navigator !== "undefined" ? navigator.language : "en");
    return String(raw).toLowerCase().startsWith("de") ? "de" : "en";
  } catch {
    return "en";
  }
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
function insertFundusRefInComposer(id, title) {
  const safeTitle = title.replace(/"/g, "'").trim();
  const token = `[Source ${id} "${safeTitle}"] `;
  if (typeof document !== "undefined") {
    const el = document.querySelector("[data-composer-input]");
    if (el) {
      el.focus();
      try {
        if (typeof document.execCommand === "function" && document.execCommand("insertText", false, token)) {
          return;
        }
      } catch {
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nextVal = el.value.slice(0, start) + token + el.value.slice(end);
        const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, nextVal);
        else el.value = nextVal;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.setSelectionRange(start + token.length, start + token.length);
        return;
      }
    }
  }
  void globalThis.navigator?.clipboard?.writeText?.(token);
}
function FundusPane(props = {}) {
  const {
    ctx,
    sessionId: rawSessionId,
    useSessions = useNoopSessions,
    useWorkspaces = useNoopWorkspaces
  } = props;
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
        ;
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
    const items = snap?.items ?? [];
    if (cleanSessionId) {
      const match = items.find((w) => w.sessionIds?.includes(cleanSessionId));
      if (match?.path && match.path.trim() && match.path.trim() !== "/") return match.path.trim();
    }
    const first = items[0]?.path;
    return typeof first === "string" && first.trim() && first.trim() !== "/" ? first.trim() : null;
  });
  const resolvedCwd = sessionCwd || workspaceCwd || null;
  const activeCourseTag = (() => {
    if (!resolvedCwd) return null;
    const leaf = resolvedCwd.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "";
    return leaf.replace(/ä/gi, "ae").replace(/ö/gi, "oe").replace(/ü/gi, "ue").replace(/ß/g, "ss").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || null;
  })();
  const [query, setQuery] = (0, import_react.useState)("");
  const [filter, setFilter] = (0, import_react.useState)("all");
  const [courseOnly, setCourseOnly] = (0, import_react.useState)(false);
  const [sortBy, setSortBy] = (0, import_react.useState)("newest");
  const [hits, setHits] = (0, import_react.useState)([]);
  const [stats, setStats] = (0, import_react.useState)({ sources: 0, passages: 0, media: 0 });
  const [expanded, setExpanded] = (0, import_react.useState)(null);
  const [detail, setDetail] = (0, import_react.useState)("");
  const [showImport, setShowImport] = (0, import_react.useState)(false);
  const [importPathDraft, setImportPathDraft] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [notice, setNotice] = (0, import_react.useState)(null);
  const [lightboxItem, setLightboxItem] = (0, import_react.useState)(null);
  const [unimportedMissions, setUnimportedMissions] = (0, import_react.useState)([]);
  const timer = (0, import_react.useRef)(null);
  const dialogRef = (0, import_react.useRef)(null);
  const prevSessionBusy = (0, import_react.useRef)(sessionBusy);
  const queryRef = (0, import_react.useRef)(query);
  const filterRef = (0, import_react.useRef)(filter);
  const courseTagRef = (0, import_react.useRef)(courseOnly ? activeCourseTag : null);
  queryRef.current = query;
  filterRef.current = filter;
  courseTagRef.current = courseOnly ? activeCourseTag : null;
  const load = (0, import_react.useCallback)(async (q, kind, tagFilter) => {
    try {
      const tagParam = tagFilter ? `&tag=${encodeURIComponent(tagFilter)}` : "";
      const res = await fetch(
        `/api/fundus/search?q=${encodeURIComponent(q || "*")}&kind=${kind}&limit=40${tagParam}`
      );
      const json = await res.json();
      setHits(json.hits ?? []);
      if (json.stats) setStats(json.stats);
    } catch {
      setHits([]);
    }
  }, []);
  const loadUnimportedMissions = (0, import_react.useCallback)(async (cwd) => {
    if (!cwd) {
      setUnimportedMissions([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/fundus/unimported-missions?cwd=${encodeURIComponent(cwd)}`
      );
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
  const refreshAll = (0, import_react.useCallback)(() => {
    void load(queryRef.current, filterRef.current, courseTagRef.current);
    void loadUnimportedMissions(resolvedCwd);
  }, [load, loadUnimportedMissions, resolvedCwd]);
  (0, import_react.useEffect)(() => {
    if (timer.current) clearTimeout(timer.current);
    const tagFilter = courseOnly ? activeCourseTag : null;
    timer.current = setTimeout(() => void load(query, filter, tagFilter), 150);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, filter, courseOnly, activeCourseTag, load]);
  (0, import_react.useEffect)(() => {
    void loadUnimportedMissions(resolvedCwd);
    void load(queryRef.current, filterRef.current, courseTagRef.current);
  }, [resolvedCwd, load, loadUnimportedMissions]);
  (0, import_react.useEffect)(() => {
    const wasBusy = prevSessionBusy.current;
    prevSessionBusy.current = sessionBusy;
    if (wasBusy && !sessionBusy) {
      refreshAll();
    }
  }, [sessionBusy, refreshAll]);
  (0, import_react.useEffect)(() => {
    const onFocus = () => refreshAll();
    const onVis = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        refreshAll();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("focus", onFocus);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVis);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", onFocus);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVis);
      }
    };
  }, [refreshAll]);
  const openLightbox = async (hit) => {
    setLightboxItem(hit);
    setTimeout(() => {
      try {
        dialogRef.current?.showModal?.();
      } catch {
      }
    }, 0);
    try {
      const res = await fetch(`/api/fundus/item?id=${encodeURIComponent(hit.sourceId)}`);
      if (res.ok) {
        const full = await res.json();
        setLightboxItem(
          (cur) => cur && cur.sourceId === hit.sourceId ? {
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
  const closeLightbox = () => {
    try {
      dialogRef.current?.close?.();
    } catch {
    }
    setLightboxItem(null);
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
      await load(query, filter);
      await loadUnimportedMissions(resolvedCwd);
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
        await load(query, filter);
        await loadUnimportedMissions(resolvedCwd);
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
        await load(query, filter);
        await loadUnimportedMissions(resolvedCwd);
        setNotice(
          t(locale, "importedMissionCount").replace(
            "{sources}",
            String(json.importedSources ?? 0)
          )
        );
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };
  const handleInsertMediaIntoGalley = async (hit) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/fundus/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          op: "stage_media",
          sourceId: hit.sourceId,
          insertBlock: true,
          ...resolvedCwd ? { cwd: resolvedCwd } : {},
          ...cleanSessionId ? { sessionId: cleanSessionId } : {}
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`);
      } else {
        setNotice(t(locale, "insertedNotice").replace("{assetId}", String(json.assetId ?? "a1")));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Stage failed");
    } finally {
      setBusy(false);
    }
  };
  const expand = async (hit) => {
    if (expanded === hit.id) {
      setExpanded(null);
      setDetail("");
      return;
    }
    setExpanded(hit.id);
    try {
      const extra = hit.kind === "source" ? "&includePassages=1" : "";
      const json = await (await fetch(`/api/fundus/item?id=${encodeURIComponent(hit.id)}${extra}`)).json();
      if (hit.kind === "passage") {
        setDetail(`${json.text ?? ""}

sha256: ${json.quoteSha256 ?? ""}`);
      } else if (hit.kind === "source") {
        setDetail((json.passages ?? []).map((p) => `[${p.id} \xB7 ${p.locator}] ${p.text}`).join("\n\n"));
      } else {
        setDetail(String(json.caption ?? hit.caption ?? ""));
      }
    } catch {
      setDetail("");
    }
  };
  const pills = [
    ["all", t(locale, "filterAll")],
    ["passage", t(locale, "filterPassages")],
    ["source", t(locale, "filterSources")],
    ["media", t(locale, "filterMedia")]
  ];
  const isDeUi = locale === "de";
  const openStudioOrgan = (organ) => {
    if (organ === "fundus") return;
    try {
      window.dispatchEvent(new CustomEvent("ivory:open-organ", { detail: { organ } }));
    } catch {
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-pane", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "span",
          {
            "data-testid": "fundus-organ-header-strip",
            style: {
              display: "inline-flex",
              alignItems: "center",
              gap: 2,
              padding: 2,
              borderRadius: 7,
              background: "var(--ivory-desk, #EFE9DF)",
              border: "1px solid var(--ivory-line, #E3DCD0)"
            },
            children: [
              { id: "galley", icon: "\u{1F4C4}", label: isDeUi ? "Setzerei" : "Galley" },
              { id: "fundus", icon: "\u{1F3DB}\uFE0F", label: "Fundus" },
              { id: "plates", icon: "\u{1F4D0}", label: isDeUi ? "Bildtafeln" : "Plates" }
            ].map((org) => {
              const active = org.id === "fundus";
              return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "button",
                {
                  type: "button",
                  onClick: () => openStudioOrgan(org.id),
                  style: {
                    color: active ? "var(--ivory-ink, #1C1917)" : "var(--ivory-ink-muted, #57534E)",
                    background: active ? "var(--ivory-paper, #FAF7F2)" : "transparent",
                    border: active ? "1px solid var(--ivory-line-strong, #CFC6B8)" : "1px solid transparent",
                    borderRadius: 5,
                    padding: "2px 6px",
                    fontSize: 11,
                    fontWeight: active ? 600 : 500,
                    cursor: active ? "default" : "pointer",
                    lineHeight: 1.25,
                    whiteSpace: "nowrap"
                  },
                  children: [
                    org.icon,
                    " ",
                    org.label
                  ]
                },
                org.id
              );
            })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: formatStats(locale, stats) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", gap: 4 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-btn",
            "data-testid": "fundus-import-toggle",
            onClick: () => setShowImport((v) => !v),
            children: t(locale, "importBtn")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
    unimportedMissions.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-import", "data-testid": "fundus-unimported-missions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { color: "var(--f-muted)", fontSize: 12 }, children: t(locale, "unimportedMissionsHint").replace(
        "{count}",
        String(unimportedMissions.length)
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }, children: [
        unimportedMissions.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: "dsh-fundus-btn",
            disabled: busy,
            style: { fontWeight: 600, borderColor: "#3D6B4F", color: "#3D6B4F" },
            onClick: () => void handleImportWebMission(void 0),
            children: isDeUi ? `Alle ${unimportedMissions.length} \xFCbernehmen` : `Import all ${unimportedMissions.length}`
          }
        ) : null,
        unimportedMissions.map((m) => {
          const shortTitle = m.title && m.title.length > 28 ? `${m.title.slice(0, 27)}\u2026` : m.title || m.missionId;
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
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
    showImport ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-import", "data-testid": "fundus-import-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { style: { display: "flex", flexDirection: "column", gap: 3 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontWeight: 600 }, children: t(locale, "importFilesLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", gap: 4 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
    notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-notice", "data-testid": "fundus-notice", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: notice }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "dsh-fundus-btn", onClick: () => setNotice(null), children: "\u2715" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "input",
      {
        className: "dsh-fundus-search",
        value: query,
        placeholder: t(locale, "searchPlaceholder"),
        onChange: (e) => setQuery(e.target.value)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-pills", style: { justifyContent: "space-between", alignItems: "center" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { display: "inline-flex", gap: 4, flexWrap: "wrap" }, children: [
        pills.map(([id, label2]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: filter === id ? "is-active" : "", onClick: () => setFilter(id), children: label2 }, id)),
        activeCourseTag ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: courseOnly ? "is-active" : "",
            onClick: () => setCourseOnly((v) => !v),
            title: activeCourseTag,
            children: courseOnly ? t(locale, "scopeCourse") : t(locale, "scopeAll")
          }
        ) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "select",
        {
          className: "dsh-fundus-btn",
          value: sortBy,
          onChange: (e) => setSortBy(e.target.value === "alpha" ? "alpha" : "newest"),
          style: { padding: "2px 6px" },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "newest", children: t(locale, "sortNewest") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "alpha", children: t(locale, "sortAlpha") })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-list", children: [
      !hits.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-fundus-empty", children: t(locale, "empty") }) : null,
      [...hits].sort((a, b) => {
        if (sortBy === "alpha") return String(a.title ?? "").localeCompare(String(b.title ?? ""));
        if (!query.trim()) {
          const aCourse = activeCourseTag && a.tags?.includes(activeCourseTag) ? 1 : 0;
          const bCourse = activeCourseTag && b.tags?.includes(activeCourseTag) ? 1 : 0;
          if (bCourse !== aCourse) return bCourse - aCourse;
        }
        const ta = String(a.updatedAt ?? "");
        const tb = String(b.updatedAt ?? "");
        if (ta && tb && tb !== ta) return tb.localeCompare(ta);
        return 0;
      }).map((hit) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "dsh-fundus-card", onClick: () => void expand(hit), children: [
        hit.kind === "media" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "img",
          {
            className: "dsh-fundus-media-preview",
            src: `/api/fundus/blob?sourceId=${encodeURIComponent(hit.sourceId)}`,
            alt: hit.title,
            onClick: (e) => {
              e.stopPropagation();
              void openLightbox(hit);
            }
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-card-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: hit.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "dsh-fundus-actions", children: [
              hit.kind === "media" && (resolvedCwd || cleanSessionId) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  disabled: busy,
                  onClick: (e) => {
                    e.stopPropagation();
                    void handleInsertMediaIntoGalley(hit);
                  },
                  children: t(locale, "insertIntoDoc")
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-btn",
                  title: t(locale, "refInChat"),
                  onClick: (e) => {
                    e.stopPropagation();
                    insertFundusRefInComposer(hit.id, hit.title);
                  },
                  children: "\u{1F4AC}"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                "button",
                {
                  type: "button",
                  className: "dsh-fundus-id",
                  title: t(locale, "copyId"),
                  onClick: (e) => {
                    e.stopPropagation();
                    void navigator.clipboard?.writeText(hit.id);
                  },
                  children: hit.id
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-meta", children: hit.kind === "passage" ? hit.locator : hit.kind === "source" ? `${hit.passageCount ?? 0} passages` : `${hit.widthPx ?? "?"}\xD7${hit.heightPx ?? "?"} \xB7 ${hit.mimeType}` }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: { margin: "4px 0" }, children: hit.kind === "media" ? hit.caption : hit.snippet }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { children: [
            hit.tags?.includes("chat-attachment") ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-fundus-chat-upload-pill", children: t(locale, "chatUpload") }) : null,
            hit.license,
            hit.tags?.length ? ` \xB7 ${hit.tags.filter((tag) => tag !== "chat-attachment").join(", ")}` : ""
          ] }),
          expanded === hit.id && detail ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "dsh-fundus-detail", children: detail }) : null
        ] })
      ] }, hit.id))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "dialog",
      {
        ref: dialogRef,
        className: "dsh-fundus-dialog",
        onClose: () => setLightboxItem(null),
        onClick: (e) => {
          if (e.target === e.currentTarget) closeLightbox();
        },
        children: lightboxItem ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: lightboxItem.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", className: "dsh-fundus-btn", onClick: closeLightbox, children: [
              "\u2715 ",
              t(locale, "closeLightbox")
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "img",
            {
              src: `/api/fundus/blob?sourceId=${encodeURIComponent(lightboxItem.sourceId)}`,
              alt: lightboxItem.title,
              style: { maxWidth: "86vw", maxHeight: "68vh", objectFit: "contain", background: "var(--f-desk)" }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-meta", children: [
            `${lightboxItem.widthPx ?? "?"}\xD7${lightboxItem.heightPx ?? "?"} \xB7 ${lightboxItem.mimeType ?? ""}`,
            lightboxItem.license ? ` \xB7 ${lightboxItem.license}` : "",
            lightboxItem.attribution ? ` \xB7 ${lightboxItem.attribution}` : ""
          ] }),
          lightboxItem.caption ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { fontSize: 12 }, children: lightboxItem.caption }) : null,
          lightboxItem.tags?.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-meta", children: lightboxItem.tags.join(", ") }) : null
        ] }) : null
      }
    )
  ] });
}

// src/client/index.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
var STYLE = `[data-dsh-fundus],.dsh-fundus-pane{--f-paper:var(--ivory-paper,#FAF7F2);--f-desk:var(--ivory-desk,#EFE9DF);--f-ink:var(--ivory-ink,#1C1917);--f-muted:var(--ivory-ink-muted,#57534E);--f-line:var(--ivory-line,#E3DCD0);--f-ok:var(--ivory-verified,#3D6B4F);color:var(--f-ink);font:13px/1.45 ui-sans-serif,system-ui,sans-serif}.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px;background:var(--f-paper);box-sizing:border-box}.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--f-muted);font-size:12px}.dsh-fundus-refresh,.dsh-fundus-pills button,.dsh-fundus-id,.dsh-fundus-btn{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:4px;cursor:pointer;padding:2px 8px;font-size:11px}.dsh-fundus-search,.dsh-fundus-path-in{width:100%;box-sizing:border-box;border:1px solid var(--f-line);border-radius:4px;padding:6px 8px;background:#fff;color:var(--f-ink);font-size:12px}.dsh-fundus-import{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--f-line);border-radius:6px;background:var(--f-desk);font-size:12px}.dsh-fundus-pills{display:flex;gap:4px;flex-wrap:wrap}.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.dsh-fundus-card{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--f-line);padding-top:8px;cursor:pointer}.dsh-fundus-media-preview{max-height:160px;width:100%;object-fit:contain;background:var(--f-desk);border-radius:4px;cursor:zoom-in}.dsh-fundus-card-body{min-width:0;flex:1}.dsh-fundus-card header{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap}.dsh-fundus-actions{display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap}.dsh-fundus-meta,.dsh-fundus-card footer,.dsh-fundus-empty{color:var(--f-muted);font-size:12px}.dsh-fundus-chat-upload-pill{display:inline-block;margin-right:6px;padding:1px 6px;border:1px solid var(--f-line);border-radius:999px;background:rgba(61,107,79,0.08);color:var(--f-ok);font-size:10px;letter-spacing:0.02em;vertical-align:middle}.dsh-fundus-detail{white-space:pre-wrap;background:var(--f-desk);padding:8px;border-radius:4px;font-size:12px}.dsh-fundus-id{font-family:ui-monospace,monospace;font-size:11px}.dsh-fundus-notice{padding:4px 8px;border-radius:4px;border:1px solid var(--f-ok);background:rgba(61,107,79,0.1);color:var(--f-ok);font-size:11px;display:flex;justify-content:space-between;align-items:center}.dsh-fundus-dialog{max-width:90vw;max-height:85vh;border:1px solid var(--f-line);border-radius:8px;padding:12px;background:var(--f-paper);color:var(--f-ink);box-shadow:0 12px 36px rgba(0,0,0,0.28)}.dsh-fundus-dialog::backdrop{background:rgba(28,25,23,0.55)}`;
function resolveLocale(ctx) {
  try {
    const loc = typeof ctx.get === "function" ? ctx.get("locale") : void 0;
    const docLang = typeof document !== "undefined" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() ? document.documentElement.lang.trim() : void 0;
    const snap = loc?.getSnapshot?.();
    const raw = snap?.active ?? snap?.locale ?? loc?.current ?? loc?.locale ?? loc?.lang ?? loc?.getLocale?.() ?? docLang ?? "";
    return String(raw).toLowerCase().startsWith("de") ? "de" : "en";
  } catch {
    return "en";
  }
}
function label(ctx, key) {
  return t(resolveLocale(ctx), key);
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
  const ConnectedFundusPane = (slotProps = {}) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(FundusPane, { ...slotProps, ctx });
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
