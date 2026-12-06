window.__ModuleLoader__.load({ id: "dsh-plates", factory: (require) => {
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
  PlatesIcon: () => PlatesIcon,
  PlatesPane: () => PlatesPane,
  TAB_ID: () => TAB_ID,
  TAB_KIND: () => TAB_KIND,
  apply: () => apply,
  inject: () => inject,
  name: () => name,
  partitionPlatesByDocument: () => partitionPlatesByDocument,
  resolvePlatesLocale: () => resolvePlatesLocale,
  usePlatesSlotContext: () => usePlatesSlotContext
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-plates";

// src/shared/i18n.ts
var EN = {
  tabLabel: "Plates",
  tabDescription: "Preview, stage into Galley, or export deterministic SVG vector plates.",
  shelfLabel: "Plates & Figures",
  stageToDocument: "Stage to Document",
  insertIntoDocument: "Insert into document",
  syncAsset: "\u21BB Sync asset",
  insertedNote: "Inserted into document ({assetId})",
  stagedNote: "Updated staged asset ({assetId})",
  inThisDocument: "\u{1F4CC} In This Document ({count})",
  courseLibrary: "\u{1F5C2}\uFE0F Course Library & Drafts ({count})",
  refInChat: "Reference in chat",
  copiedRefNote: "Copied reference to clipboard",
  zoomPlate: "Inspect full size",
  closeLightbox: "Close",
  exportSvg: "Export .svg",
  deletePlate: "Delete",
  cleanDrafts: "Clean drafts",
  refresh: "Refresh",
  mounted: "Mounted",
  draft: "Draft",
  noPlates: "No plates yet. Ask the agent to render a timeline, chart, flow, or exercise plate.",
  noActivePacket: "No active Galley packet",
  exportSaved: "Saved to plates-exports/",
  confirmDelete: "Delete this plate?",
  kindTimeline: "Timeline",
  kindChart: "Chart",
  kindFlow: "Flow",
  kindExercise: "Exercise"
};
var DE = {
  tabLabel: "Bildtafeln",
  tabDescription: "Vektor-Bildtafeln pr\xFCfen, ins Galley-Dokument einbinden oder als SVG exportieren.",
  shelfLabel: "Bildtafeln & Grafiken",
  stageToDocument: "Ins Dokument stellen",
  insertIntoDocument: "In Mappe einf\xFCgen",
  syncAsset: "\u21BB Grafik aktualisieren",
  insertedNote: "In Dokument eingef\xFCgt ({assetId})",
  stagedNote: "Eingebundene Grafik aktualisiert ({assetId})",
  inThisDocument: "\u{1F4CC} In diesem Dokument ({count})",
  courseLibrary: "\u{1F5C2}\uFE0F Kursbibliothek & Entw\xFCrfe ({count})",
  refInChat: "Im Chat referenzieren",
  copiedRefNote: "Referenz in Zwischenablage kopiert",
  zoomPlate: "Vollbild \xF6ffnen",
  closeLightbox: "Schlie\xDFen",
  exportSvg: "Export .svg",
  deletePlate: "L\xF6schen",
  cleanDrafts: "Entw\xFCrfe bereinigen",
  refresh: "Aktualisieren",
  mounted: "Eingebunden",
  draft: "Entwurf",
  noPlates: "Noch keine Bildtafeln. Bitten Sie den Agenten um eine Zeitleiste, ein Diagramm, ein Schema oder eine \xDCbungstafel.",
  noActivePacket: "Kein aktives Galley-Paket",
  exportSaved: "Gespeichert unter plates-exports/",
  confirmDelete: "Diese Bildtafel l\xF6schen?",
  kindTimeline: "Zeitleiste",
  kindChart: "Diagramm",
  kindFlow: "Schema",
  kindExercise: "\xDCbung"
};
var PLATES_I18N = {
  en: EN,
  de: DE
};
function platesUi(locale = "en") {
  return PLATES_I18N[locale] ?? EN;
}

// src/client/PlatesIcon.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function PlatesIcon({ size = 16, className, style } = {}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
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
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "1.5", y: "1.5", width: "13", height: "13", rx: "2", stroke: "currentColor", strokeWidth: "1.2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 11 L7 7 L9.5 9.5 L12 5", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" })
      ]
    }
  );
}

// src/client/PlatesPane.tsx
var import_react = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function useNoopSessions(selector) {
  return selector({ ids: [], byId: {} });
}
function useNoopWorkspaces(selector) {
  return selector({ items: [] });
}
var boundClientCtx = null;
function setPlatesClientContext(ctx) {
  boundClientCtx = ctx;
}
function resolvePlatesLocale(ctx) {
  try {
    const target = ctx ?? boundClientCtx;
    const svc = typeof target?.get === "function" ? target.get("locale") : void 0;
    const docLang = typeof document !== "undefined" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() ? document.documentElement.lang.trim() : void 0;
    const snap = svc?.getSnapshot?.();
    const raw = snap?.active ?? snap?.locale ?? svc?.current ?? svc?.locale ?? svc?.lang ?? svc?.getLocale?.() ?? docLang ?? (typeof navigator !== "undefined" ? navigator.language : "");
    if (String(raw).toLowerCase().startsWith("de")) return "de";
  } catch {
  }
  return "en";
}
function partitionPlatesByDocument(plates, activePacketId) {
  if (!activePacketId) {
    return {
      inDoc: [],
      library: [...plates],
      defaultLibraryOpen: true
    };
  }
  const inDoc = [];
  const library = [];
  for (const p of plates) {
    if (p.mountedIn?.some((m) => m.packetId === activePacketId)) {
      inDoc.push(p);
    } else {
      library.push(p);
    }
  }
  return {
    inDoc,
    library,
    defaultLibraryOpen: inDoc.length === 0
  };
}
function usePlatesSlotContext(props) {
  const useSessions = typeof props.useSessions === "function" ? props.useSessions : useNoopSessions;
  const useWorkspaces = typeof props.useWorkspaces === "function" ? props.useWorkspaces : useNoopWorkspaces;
  const explicitSessionId = typeof props.sessionId === "string" && props.sessionId.trim() ? props.sessionId.trim() : void 0;
  const sessionId = useSessions((s) => {
    if (explicitSessionId) return explicitSessionId;
    const byId = s?.byId ?? {};
    const ids = s?.ids ?? Object.keys(byId);
    return ids.find((id) => (byId[id]?.retainedBy?.mainView ?? 0) > 0) ?? ids[0];
  });
  const sessionCwd = useSessions((s) => {
    if (!sessionId) return void 0;
    const raw = s?.byId?.[sessionId]?.cwd;
    return typeof raw === "string" && raw.trim() && raw.trim() !== "/" ? raw.trim() : void 0;
  });
  const sessionTitle = useSessions((s) => {
    if (!sessionId) return void 0;
    const raw = s?.byId?.[sessionId]?.title;
    return typeof raw === "string" && raw.trim() ? raw.trim() : void 0;
  });
  const workspaceCwd = useWorkspaces((w) => {
    const raw = w?.items?.[0]?.path;
    return typeof raw === "string" && raw.trim() && raw.trim() !== "/" ? raw.trim() : void 0;
  });
  const explicitCwd = typeof props.cwd === "string" && props.cwd.trim() && props.cwd.trim() !== "/" ? props.cwd.trim() : void 0;
  const cwd = sessionCwd ?? explicitCwd ?? workspaceCwd;
  return { cwd, sessionId, sessionTitle };
}
async function apiJson(url, init) {
  const res = await fetch(url, init);
  return await res.json();
}
function injectPlateComposerRef(plateId, title) {
  const cleanTitle = title.replace(/"/g, "'").trim();
  const token = `[Plate ${plateId} "${cleanTitle}"] `;
  if (typeof document !== "undefined") {
    const el = document.querySelector("[data-composer-input]");
    if (el) {
      el.focus();
      try {
        if (typeof document.execCommand === "function" && document.execCommand("insertText", false, token)) {
          return true;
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
        return true;
      }
    }
  }
  try {
    const clip = globalThis.navigator?.clipboard;
    void clip?.writeText?.(token);
  } catch {
  }
  return false;
}
function PlatesPane(props = {}) {
  const [locale, setLocale] = (0, import_react.useState)(() => resolvePlatesLocale(props.ctx));
  (0, import_react.useEffect)(() => {
    setLocale(resolvePlatesLocale(props.ctx));
    try {
      const target = props.ctx ?? boundClientCtx;
      const svc = typeof target?.get === "function" ? target.get("locale") : void 0;
      const unsub = svc?.subscribe?.(() => setLocale(resolvePlatesLocale(props.ctx)));
      return typeof unsub === "function" ? unsub : void 0;
    } catch {
      return void 0;
    }
  }, [props.ctx]);
  const ui = platesUi(locale);
  const { cwd, sessionId, sessionTitle } = usePlatesSlotContext(props);
  const [plates, setPlates] = (0, import_react.useState)([]);
  const [activePacketId, setActivePacketId] = (0, import_react.useState)(null);
  const [note, setNote] = (0, import_react.useState)("");
  const [libraryToggled, setLibraryToggled] = (0, import_react.useState)(null);
  const [lightboxPlate, setLightboxPlate] = (0, import_react.useState)(null);
  const dialogRef = (0, import_react.useRef)(null);
  const refresh = (0, import_react.useCallback)(async () => {
    const q = new URLSearchParams();
    if (cwd) q.set("cwd", cwd);
    if (sessionId) q.set("sessionId", sessionId);
    const qs = q.toString();
    const data = await apiJson(qs ? `/api/plates/list?${qs}` : "/api/plates/list");
    if (data.ok) {
      setPlates(data.plates ?? []);
      setActivePacketId(data.activePacketId ?? null);
    }
  }, [cwd, sessionId]);
  (0, import_react.useEffect)(() => {
    setLibraryToggled(null);
    void refresh();
  }, [cwd, sessionId, refresh]);
  (0, import_react.useEffect)(() => {
    const onFocus = () => {
      void refresh();
    };
    const onVisibility = () => {
      if (typeof document !== "undefined" && !document.hidden) void refresh();
    };
    const onTurnComplete = () => {
      void refresh();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("focus", onFocus);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
      document.addEventListener("dsh:turn-complete", onTurnComplete);
      document.addEventListener("agent:turn-complete", onTurnComplete);
    }
    return () => {
      if (typeof window !== "undefined") window.removeEventListener("focus", onFocus);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
        document.removeEventListener("dsh:turn-complete", onTurnComplete);
        document.removeEventListener("agent:turn-complete", onTurnComplete);
      }
    };
  }, [refresh]);
  const action = async (op, plateId) => {
    const payload = { op };
    if (cwd) payload.cwd = cwd;
    if (sessionId) payload.sessionId = sessionId;
    if (op === "export" && sessionTitle) payload.sessionTitle = sessionTitle;
    if (plateId) payload.plateId = plateId;
    const data = await apiJson("/api/plates/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (data.ok) {
      const stagedObj = data.staged;
      const assetId = String(stagedObj?.assetId ?? "a1");
      if (op === "export") {
        setNote(`${ui.exportSaved}${String(data.relativePath ?? "")}`);
      } else if (op === "insert") {
        setNote(ui.insertedNote.replace("{assetId}", assetId));
      } else if (op === "stage") {
        setNote(ui.stagedNote.replace("{assetId}", assetId));
      } else {
        setNote("");
      }
    } else if (typeof data.message === "string") {
      setNote(data.message);
    }
    await refresh();
  };
  const copyPlateId = (id) => {
    try {
      const clip = globalThis.navigator?.clipboard;
      void clip?.writeText?.(id);
    } catch {
    }
  };
  const handleChatRef = (p) => {
    const insertedInInput = injectPlateComposerRef(p.id, p.title);
    if (!insertedInInput) {
      setNote(ui.copiedRefNote);
    }
  };
  const openLightbox = (p) => {
    setLightboxPlate(p);
    setTimeout(() => {
      try {
        dialogRef.current?.showModal?.();
      } catch {
      }
    }, 0);
  };
  const closeLightbox = () => {
    try {
      dialogRef.current?.close?.();
    } catch {
    }
    setLightboxPlate(null);
  };
  const svgHref = (p) => {
    const svgParams = new URLSearchParams({ id: p.id, t: p.updatedAt });
    if (cwd) svgParams.set("cwd", cwd);
    return `/api/plates/svg?${svgParams.toString()}`;
  };
  const { inDoc, library, defaultLibraryOpen } = partitionPlatesByDocument(plates, activePacketId);
  const isLibraryOpen = libraryToggled ?? defaultLibraryOpen;
  const drafts = plates.filter((p) => !p.mountedIn?.length).length;
  const renderCard = (p) => {
    const activeMount = activePacketId ? p.mountedIn?.find((m) => m.packetId === activePacketId) : void 0;
    const anyMount = activeMount ?? p.mountedIn?.[0];
    const img = svgHref(p);
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "dsh-plates-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "img",
        {
          src: img,
          alt: p.title,
          title: ui.zoomPlate,
          onClick: () => openLightbox(p)
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-plates-title", children: p.title }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-sub", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-plates-kind", children: p.kind }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            p.widthPx,
            "\xD7",
            p.heightPx
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "code",
            {
              className: "dsh-plates-id",
              role: "button",
              tabIndex: 0,
              onClick: () => copyPlateId(p.id),
              children: p.id
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: anyMount ? "dsh-plates-mounted" : "dsh-plates-draft", children: anyMount ? `\u25CF ${ui.mounted} (${anyMount.assetId})` : `\u25CB ${ui.draft}` })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              disabled: !activePacketId,
              title: !activePacketId ? ui.noActivePacket : void 0,
              onClick: () => void action(activeMount ? "stage" : "insert", p.id),
              children: activeMount ? ui.syncAsset : ui.insertIntoDocument
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              title: ui.refInChat,
              onClick: () => handleChatRef(p),
              children: "\u{1F4AC}"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              title: ui.zoomPlate,
              onClick: () => openLightbox(p),
              children: "\u{1F50D}"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("export", p.id), children: ui.exportSvg }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("delete", p.id), children: ui.deletePlate })
        ] })
      ] })
    ] }, p.id);
  };
  const isDeUi = locale === "de";
  const openStudioOrgan = (organ) => {
    if (organ === "plates") return;
    try {
      window.dispatchEvent(new CustomEvent("ivory:open-organ", { detail: { organ } }));
    } catch {
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-pane", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "dsh-plates-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "span",
        {
          "data-testid": "plates-organ-header-strip",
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
            const active = org.id === "plates";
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
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-head-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void refresh(), title: ui.refresh, children: "\u21BB" }),
        drafts > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("gc"), children: ui.cleanDrafts }) : null
      ] })
    ] }),
    note ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-plates-note", children: note }) : null,
    plates.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-plates-empty", children: ui.noPlates }) : null,
    activePacketId && inDoc.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "dsh-plates-section", "data-testid": "plates-section-in-doc", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-plates-section-head", children: ui.inThisDocument.replace("{count}", String(inDoc.length)) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "dsh-plates-list", children: inDoc.map((p) => renderCard(p)) })
    ] }) : null,
    library.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "dsh-plates-section", "data-testid": "plates-section-library", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "dsh-plates-section-toggle",
          onClick: () => setLibraryToggled(!isLibraryOpen),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: ui.courseLibrary.replace("{count}", String(library.length)) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: isLibraryOpen ? "\u25BE" : "\u25B8" })
          ]
        }
      ),
      isLibraryOpen ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "dsh-plates-list", children: library.map((p) => renderCard(p)) }) : null
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "dialog",
      {
        ref: dialogRef,
        className: "dsh-plates-dialog",
        onClose: () => setLightboxPlate(null),
        onClick: (e) => {
          if (e.target === e.currentTarget) closeLightbox();
        },
        children: lightboxPlate ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-dialog-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: lightboxPlate.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", onClick: closeLightbox, children: [
              "\u2715 ",
              ui.closeLightbox
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "img",
            {
              src: svgHref(lightboxPlate),
              alt: lightboxPlate.title,
              className: "dsh-plates-dialog-img"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-sub", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
              lightboxPlate.widthPx,
              "\xD7",
              lightboxPlate.heightPx
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { className: "dsh-plates-id", onClick: () => copyPlateId(lightboxPlate.id), children: lightboxPlate.id })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                disabled: !activePacketId,
                title: !activePacketId ? ui.noActivePacket : void 0,
                onClick: () => {
                  const isMounted = activePacketId && lightboxPlate.mountedIn?.some((m) => m.packetId === activePacketId);
                  void action(isMounted ? "stage" : "insert", lightboxPlate.id);
                },
                children: activePacketId && lightboxPlate.mountedIn?.some((m) => m.packetId === activePacketId) ? ui.syncAsset : ui.insertIntoDocument
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", onClick: () => handleChatRef(lightboxPlate), children: [
              "\u{1F4AC} ",
              ui.refInChat
            ] })
          ] })
        ] }) : null
      }
    )
  ] });
}

// src/client/index.tsx
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
var TAB_ID = "plates";
var TAB_KIND = "plates";
var STYLE = `
.dsh-plates-pane{display:flex;flex-direction:column;gap:8px;padding:8px 10px;height:100%;overflow:auto;background:var(--ivory-paper,#FAF7F2);color:var(--ivory-ink,#1C1917);font:12px/1.4 "Liberation Sans",system-ui,sans-serif}
.dsh-plates-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-plates-head-actions{display:flex;gap:6px}
.dsh-plates-head button,.dsh-plates-actions button,.dsh-plates-section-toggle{appearance:none;border:1px solid var(--ivory-line,#E3DCD0);background:var(--ivory-paper,#fff);color:var(--ivory-ink,#1C1917);border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit}
.dsh-plates-head button:hover,.dsh-plates-actions button:hover,.dsh-plates-section-toggle:hover{border-color:var(--ivory-ink,#1C1917)}
.dsh-plates-actions button:disabled{opacity:.45;cursor:not-allowed}
.dsh-plates-empty,.dsh-plates-note{margin:0;color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-note{padding:4px 8px;border-radius:4px;border:1px solid var(--ivory-verified,#3D6B4F);background:rgba(61,107,79,.1);color:var(--ivory-verified,#3D6B4F)}
.dsh-plates-section{display:flex;flex-direction:column;gap:6px}
.dsh-plates-section-head{font-weight:700;font-size:11px;color:var(--ivory-ink-muted,#57534E);padding:2px 0}
.dsh-plates-section-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;font-weight:700;font-size:11px;background:var(--ivory-desk,#EFE9DF)}
.dsh-plates-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.dsh-plates-card{border:1px solid var(--ivory-line,#E3DCD0);border-radius:6px;background:#fff;overflow:hidden}
.dsh-plates-card img{display:block;width:100%;max-height:220px;object-fit:contain;background:#FAF7F2;border-bottom:1px solid var(--ivory-line,#E3DCD0);cursor:zoom-in}
.dsh-plates-meta{padding:8px;display:flex;flex-direction:column;gap:6px}
.dsh-plates-title{font-weight:700}
.dsh-plates-sub{display:flex;flex-wrap:wrap;gap:6px 10px;color:var(--ivory-ink-muted,#57534E);align-items:center}
.dsh-plates-kind{text-transform:uppercase;letter-spacing:.04em;font-size:10px}
.dsh-plates-id{font:11px/1 "Liberation Mono",ui-monospace,monospace;background:#F3EDE2;padding:1px 4px;border-radius:3px;cursor:pointer}
.dsh-plates-mounted{color:var(--ivory-verified,#3D6B4F)}
.dsh-plates-draft{color:var(--ivory-ink-muted,#57534E)}
.dsh-plates-actions{display:flex;flex-wrap:wrap;gap:6px}
.dsh-plates-dialog{max-width:92vw;max-height:88vh;border:1px solid var(--ivory-line,#E3DCD0);border-radius:8px;padding:12px;background:#FAF7F2;color:var(--ivory-ink,#1C1917);box-shadow:0 12px 36px rgba(0,0,0,.28)}
.dsh-plates-dialog::backdrop{background:rgba(28,25,23,.55)}
.dsh-plates-dialog-body{display:flex;flex-direction:column;gap:8px}
.dsh-plates-dialog-img{display:block;width:min(86vw,960px);max-height:70vh;object-fit:contain;background:#FAF7F2;border:1px solid var(--ivory-line,#E3DCD0);border-radius:4px}
`;
function resolveClientLocale(ctx) {
  return resolvePlatesLocale(ctx);
}
function apply(ctx) {
  if (typeof document !== "undefined" && document.head) {
    const style = document.createElement("style");
    style.setAttribute("data-dsh-plates", "");
    style.textContent = STYLE;
    document.head.appendChild(style);
    ctx.effect(() => () => style.remove(), "plates: style");
  }
  const tabs = ctx.sidebarRightTabs;
  const slots = ctx.slots;
  if (!tabs?.register || !slots?.inject || !slots?.register) return;
  const definition = {
    id: TAB_ID,
    kind: TAB_KIND,
    title: () => platesUi(resolveClientLocale(ctx)).tabLabel,
    guide: [
      {
        id: TAB_ID,
        order: 295,
        title: () => platesUi(resolveClientLocale(ctx)).tabLabel,
        description: () => platesUi(resolveClientLocale(ctx)).tabDescription,
        icon: PlatesIcon
      }
    ]
  };
  setPlatesClientContext(ctx);
  const disposeType = tabs.register(definition);
  const disposeBody = slots.inject(
    "sidebar.right.pane.tab",
    () => slots.register({ name: "sidebar.right.pane.tab", key: TAB_ID }, PlatesPane)
  );
  ctx.effect(
    () => () => {
      setPlatesClientContext(null);
      disposeBody();
      disposeType();
    },
    "plates: rightbar tab"
  );
}
return module.exports; } });
//# sourceMappingURL=client.js.map
