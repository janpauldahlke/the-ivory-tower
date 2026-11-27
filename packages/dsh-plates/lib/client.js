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
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-plates";

// src/shared/i18n.ts
var EN = {
  tabLabel: "Plates",
  shelfLabel: "Plates & Figures",
  stageToDocument: "Stage to Document",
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
  shelfLabel: "Bildtafeln & Grafiken",
  stageToDocument: "Ins Dokument stellen",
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
function PlatesIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "1.5", y: "1.5", width: "13", height: "13", rx: "2", fill: "none", stroke: "currentColor", strokeWidth: "1.2" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 11 L7 7 L9.5 9.5 L12 5", fill: "none", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" })
  ] });
}

// src/client/PlatesPane.tsx
var import_react = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
function resolveCwdSession(props) {
  const sessionId = typeof props.sessionId === "string" && props.sessionId || props.useSessions?.activeId || void 0;
  const cwd = props.useWorkspaces?.active?.cwd || typeof props.cwd === "string" && props.cwd || "/";
  return { cwd, sessionId };
}
async function apiJson(url, init) {
  const res = await fetch(url, init);
  return await res.json();
}
function PlatesPane(props) {
  const ui = platesUi("en");
  const { cwd, sessionId } = resolveCwdSession(props);
  const [plates, setPlates] = (0, import_react.useState)([]);
  const [activePacketId, setActivePacketId] = (0, import_react.useState)(null);
  const [note, setNote] = (0, import_react.useState)("");
  const refresh = async () => {
    const q = new URLSearchParams({ cwd });
    if (sessionId) q.set("sessionId", sessionId);
    const data = await apiJson(`/api/plates/list?${q}`);
    if (data.ok) {
      setPlates(data.plates ?? []);
      setActivePacketId(data.activePacketId ?? null);
    }
  };
  (0, import_react.useEffect)(() => {
    void refresh();
  }, [cwd, sessionId]);
  const action = async (op, plateId) => {
    const data = await apiJson("/api/plates/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ op, cwd, sessionId, plateId })
    });
    if (op === "export" && data.ok) setNote(`${ui.exportSaved}${String(data.relativePath ?? "")}`);
    else setNote("");
    await refresh();
  };
  const drafts = plates.filter((p) => !p.mountedIn?.length).length;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-pane", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "dsh-plates-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: ui.tabLabel }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-head-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void refresh(), title: ui.refresh, children: "\u21BB" }),
        drafts > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("gc"), children: ui.cleanDrafts }) : null
      ] })
    ] }),
    note ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-plates-note", children: note }) : null,
    plates.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-plates-empty", children: ui.noPlates }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "dsh-plates-list", children: plates.map((p) => {
      const mount = p.mountedIn?.[0];
      const img = `/api/plates/svg?cwd=${encodeURIComponent(cwd)}&id=${p.id}&t=${encodeURIComponent(p.updatedAt)}`;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "dsh-plates-card", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { src: img, alt: p.title }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-meta", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-plates-title", children: p.title }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-sub", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dsh-plates-kind", children: p.kind }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
              p.widthPx,
              "\xD7",
              p.heightPx
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { className: "dsh-plates-id", children: p.id }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: mount ? "dsh-plates-mounted" : "dsh-plates-draft", children: mount ? `\u25CF ${ui.mounted} (${mount.assetId})` : `\u25CB ${ui.draft}` })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-plates-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                disabled: !activePacketId,
                title: !activePacketId ? ui.noActivePacket : void 0,
                onClick: () => void action("stage", p.id),
                children: ui.stageToDocument
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("export", p.id), children: ui.exportSvg }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void action("delete", p.id), children: ui.deletePlate })
          ] })
        ] })
      ] }, p.id);
    }) })
  ] });
}

// src/client/index.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
var TAB_ID = "plates";
var STYLE = `
.dsh-plates-pane{display:flex;flex-direction:column;gap:8px;padding:8px 10px;height:100%;overflow:auto;background:var(--ivory-paper,#FAF7F2);color:#1C1917;font:12px/1.4 "Liberation Sans",system-ui,sans-serif}
.dsh-plates-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dsh-plates-head-actions{display:flex;gap:6px}
.dsh-plates-head button,.dsh-plates-actions button{appearance:none;border:1px solid #E3DCD0;background:#fff;color:#1C1917;border-radius:4px;padding:3px 8px;cursor:pointer;font:inherit}
.dsh-plates-head button:hover,.dsh-plates-actions button:hover{border-color:#1C1917}
.dsh-plates-actions button:disabled{opacity:.45;cursor:not-allowed}
.dsh-plates-empty,.dsh-plates-note{margin:0;color:#57534E}
.dsh-plates-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.dsh-plates-card{border:1px solid #E3DCD0;border-radius:6px;background:#fff;overflow:hidden}
.dsh-plates-card img{display:block;width:100%;max-height:220px;object-fit:contain;background:#FAF7F2;border-bottom:1px solid #E3DCD0}
.dsh-plates-meta{padding:8px;display:flex;flex-direction:column;gap:6px}
.dsh-plates-title{font-weight:700}
.dsh-plates-sub{display:flex;flex-wrap:wrap;gap:6px 10px;color:#57534E;align-items:center}
.dsh-plates-kind{text-transform:uppercase;letter-spacing:.04em;font-size:10px}
.dsh-plates-id{font:11px/1 "Liberation Mono",ui-monospace,monospace;background:#F3EDE2;padding:1px 4px;border-radius:3px}
.dsh-plates-mounted{color:#3D6B4F}
.dsh-plates-draft{color:#57534E}
.dsh-plates-actions{display:flex;flex-wrap:wrap;gap:6px}
`;
function apply(ctx) {
  const style = document.createElement("style");
  style.setAttribute("data-dsh-plates", "");
  style.textContent = STYLE;
  document.head.appendChild(style);
  ctx.effect(() => () => style.remove(), "plates: style");
  const tabs = ctx.sidebarRightTabs;
  if (!tabs?.register) return;
  const ui = platesUi("en");
  const unregister = tabs.register({
    id: TAB_ID,
    order: 295,
    label: { en: ui.tabLabel, de: "Bildtafeln" },
    icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PlatesIcon, {}),
    render: (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PlatesPane, { ...props })
  });
  ctx.effect(() => unregister, "plates: sidebar tab");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
