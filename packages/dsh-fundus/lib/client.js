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
    stats: "{sources} sources \xB7 {passages} passages \xB7 {media} media"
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
    stats: "{sources} Quellen \xB7 {passages} Passagen \xB7 {media} Medien"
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
function resolvePaneLocale(ctx) {
  try {
    const loc = typeof ctx?.get === "function" ? ctx.get("locale") : void 0;
    return loc?.lang === "de" ? "de" : "en";
  } catch {
    return "en";
  }
}
function FundusPane(props) {
  const locale = resolvePaneLocale(props.ctx);
  const [query, setQuery] = (0, import_react.useState)("");
  const [filter, setFilter] = (0, import_react.useState)("all");
  const [hits, setHits] = (0, import_react.useState)([]);
  const [stats, setStats] = (0, import_react.useState)({ sources: 0, passages: 0, media: 0 });
  const [expanded, setExpanded] = (0, import_react.useState)(null);
  const [detail, setDetail] = (0, import_react.useState)("");
  const timer = (0, import_react.useRef)(null);
  const load = (0, import_react.useCallback)(async (q, kind) => {
    try {
      const res = await fetch(`/api/fundus/search?q=${encodeURIComponent(q || "*")}&kind=${kind}&limit=20`);
      const json = await res.json();
      setHits(json.hits ?? []);
      if (json.stats) setStats(json.stats);
    } catch {
      setHits([]);
    }
  }, []);
  (0, import_react.useEffect)(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void load(query, filter), 150);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query, filter, load]);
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-pane", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: formatStats(locale, stats) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "dsh-fundus-refresh", onClick: () => void load(query, filter), children: "\u21BB" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "input",
      {
        className: "dsh-fundus-search",
        value: query,
        placeholder: t(locale, "searchPlaceholder"),
        onChange: (e) => setQuery(e.target.value)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-pills", children: pills.map(([id, label2]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: filter === id ? "is-active" : "", onClick: () => setFilter(id), children: label2 }, id)) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-list", children: [
      !hits.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "dsh-fundus-empty", children: t(locale, "empty") }) : null,
      hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { className: "dsh-fundus-card", onClick: () => void expand(hit), children: [
        hit.kind === "media" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { className: "dsh-fundus-thumb", src: `/api/fundus/blob?sourceId=${hit.sourceId}`, alt: "", width: 48, height: 48 }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-fundus-card-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: hit.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-fundus-id",
                onClick: (e) => {
                  e.stopPropagation();
                  void navigator.clipboard?.writeText(hit.id);
                },
                children: hit.id
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dsh-fundus-meta", children: hit.kind === "passage" ? hit.locator : hit.kind === "source" ? `${hit.passageCount ?? 0} passages` : `${hit.widthPx ?? "?"}\xD7${hit.heightPx ?? "?"} \xB7 ${hit.mimeType}` }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: hit.kind === "media" ? hit.caption : hit.snippet }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("footer", { children: [
            hit.license,
            hit.tags?.length ? ` \xB7 ${hit.tags.join(", ")}` : ""
          ] }),
          expanded === hit.id && detail ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "dsh-fundus-detail", children: detail }) : null
        ] })
      ] }, hit.id))
    ] })
  ] });
}

// src/client/index.tsx
var name = PLUGIN;
var inject = ["slots", "sidebarRightTabs"];
var STYLE = `[data-dsh-fundus],.dsh-fundus-pane{--f-paper:var(--ivory-paper,#FAF7F2);--f-desk:var(--ivory-desk,#EFE9DF);--f-ink:var(--ivory-ink,#1C1917);--f-muted:var(--ivory-ink-muted,#57534E);--f-line:var(--ivory-line,#E3DCD0);--f-ok:var(--ivory-verified,#3D6B4F);color:var(--f-ink);font:13px/1.45 ui-sans-serif,system-ui,sans-serif}.dsh-fundus-pane{display:flex;flex-direction:column;gap:8px;height:100%;padding:8px;background:var(--f-paper)}.dsh-fundus-head{display:flex;justify-content:space-between;align-items:center;color:var(--f-muted);font-size:12px}.dsh-fundus-refresh,.dsh-fundus-pills button,.dsh-fundus-id{border:1px solid var(--f-line);background:var(--f-desk);color:var(--f-ink);border-radius:4px;cursor:pointer;padding:2px 8px}.dsh-fundus-search{width:100%;border:1px solid var(--f-line);border-radius:4px;padding:6px 8px;background:#fff;color:var(--f-ink)}.dsh-fundus-pills{display:flex;gap:4px;flex-wrap:wrap}.dsh-fundus-pills button.is-active{background:var(--f-ok);color:#fff;border-color:var(--f-ok)}.dsh-fundus-list{overflow:auto;display:flex;flex-direction:column;gap:8px}.dsh-fundus-card{display:flex;gap:8px;border-top:1px solid var(--f-line);padding-top:8px;cursor:pointer}.dsh-fundus-thumb{width:48px;height:48px;object-fit:cover;background:var(--f-desk);flex:none}.dsh-fundus-card-body{min-width:0;flex:1}.dsh-fundus-card header{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.dsh-fundus-meta,.dsh-fundus-card footer,.dsh-fundus-empty{color:var(--f-muted);font-size:12px}.dsh-fundus-detail{white-space:pre-wrap;background:var(--f-desk);padding:8px;border-radius:4px;font-size:12px}.dsh-fundus-id{font-family:ui-monospace,monospace;font-size:11px}`;
function resolveLocale(ctx) {
  try {
    const loc = typeof ctx.get === "function" ? ctx.get("locale") : void 0;
    return loc?.lang === "de" ? "de" : "en";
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
  const disposeBody = slots.inject(
    "sidebar.right.pane.tab",
    () => slots.register({ name: "sidebar.right.pane.tab", key: "fundus" }, FundusPane)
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
