window.__ModuleLoader__.load({ id: "dsh-regisseur", factory: (require) => {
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
  name: () => name,
  resolveSlotRuntime: () => resolveSlotRuntime
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-regisseur";
var VERSION = "0.1.4";
var API_ROUTES = Object.freeze({
  HEALTH: "/api/regisseur/health",
  STATE: "/api/regisseur/state",
  MODE: "/api/regisseur/mode",
  SWEEP: "/api/regisseur/sweep",
  METRICS: "/api/regisseur/metrics"
});

// src/client/ModePillBar.tsx
var import_react = require("react");

// src/shared/i18n.ts
var EN_MESSAGES = Object.freeze({
  modePlan: "Plan",
  modeBuild: "Write",
  modeReview: "Review (Proofread)",
  modePlanHint: "Brainstorm, search & outline (blocks document & plate edits)",
  modeBuildHint: "Free co-authoring across search, document blocks & plates",
  modeReviewHint: "Read-only review & margin notes (proofreading) without modifying content",
  lockAuto: "Auto",
  lockAutoHint: "Agent may shift posture automatically when asked",
  lockPinned: "\u{1F512} Pinned",
  lockPinnedHint: "Pinned by you \u2014 click to unlock Auto",
  briefBadge: "Brief",
  briefEmptyGoal: "Studio Brief saved",
  briefToggleHint: "Toggle Studio Brief card",
  briefGoal: "Goal",
  briefAudience: "Audience",
  briefConstraints: "Constraints",
  briefDecisions: "Decisions",
  briefRefs: "Pinned Refs",
  briefOpenQuestions: "Open Questions",
  briefClose: "Close brief",
  busyHint: "Turn in progress \u2014 posture locked until turn completes"
});
var DE_MESSAGES = Object.freeze({
  modePlan: "Planen",
  modeBuild: "Schreiben",
  modeReview: "Pr\xFCfen (Lektorat)",
  modePlanHint: "Ideen sammeln, recherchieren & gliedern (blockiert Dokument- & Tafel-Edits)",
  modeBuildHint: "Freies Schreiben & Co-Authoring \xFCber Quellen, Bl\xF6cke & Bildtafeln",
  modeReviewHint: "Pr\xFCfen / Lektorat & Randnotizen ohne Inhalts\xE4nderung",
  lockAuto: "Auto",
  lockAutoHint: "Agent darf Arbeitsmodus bei Bedarf automatisch wechseln",
  lockPinned: "\u{1F512} Fixiert",
  lockPinnedHint: "Manuell fixiert \u2014 klicken f\xFCr Auto-Freigabe",
  briefBadge: "Notiz",
  briefEmptyGoal: "Studio-Notiz gespeichert",
  briefToggleHint: "Studio-Notiz ein-/ausblenden",
  briefGoal: "Ziel",
  briefAudience: "Zielgruppe",
  briefConstraints: "Vorgaben",
  briefDecisions: "Entscheidungen",
  briefRefs: "Referenzen",
  briefOpenQuestions: "Offene Fragen",
  briefClose: "Notiz schlie\xDFen",
  busyHint: "Antwort l\xE4uft \u2014 Modus bis Rundenende gesperrt"
});
function normalizeLocale(raw) {
  if (typeof raw !== "string") return "en";
  const lower = raw.trim().toLowerCase();
  return lower === "de" || lower.startsWith("de-") || lower.startsWith("de_") ? "de" : "en";
}
function translate(locale, key) {
  const dict = locale === "de" ? DE_MESSAGES : EN_MESSAGES;
  return dict[key] ?? EN_MESSAGES[key];
}

// src/client/ModePillBar.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var EMPTY_WORKSPACES = { items: [], archivedSessionIds: [], phase: "ready" };
var EMPTY_SESSIONS = { ids: [], byId: {}, phase: "ready" };
var EMPTY_STATUS = /* @__PURE__ */ new Map();
var EMPTY_CLIENT_BRIEF = {
  goal: "",
  audience: "",
  constraints: [],
  decisions: [],
  pinnedRefs: [],
  openQuestions: []
};
var MODES = ["plan", "build", "review"];
var LABEL_KEY = { plan: "modePlan", build: "modeBuild", review: "modeReview" };
var HINT_KEY = { plan: "modePlanHint", build: "modeBuildHint", review: "modeReviewHint" };
var BRIEF_LIST_FIELDS = [
  ["constraints", "briefConstraints"],
  ["decisions", "briefDecisions"],
  ["pinnedRefs", "briefRefs"],
  ["openQuestions", "briefOpenQuestions"]
];
function getLocaleSvc(ctx) {
  try {
    return typeof ctx.get === "function" ? ctx.get("locale") : ctx.locale;
  } catch {
    return void 0;
  }
}
function readLocale(ctx, injectedSvc) {
  const svc = injectedSvc ?? getLocaleSvc(ctx);
  const snap = svc?.getSnapshot?.();
  const docLang = typeof document !== "undefined" && typeof document.documentElement?.lang === "string" && document.documentElement.lang.trim() ? document.documentElement.lang.trim() : void 0;
  const raw = snap?.active ?? snap?.locale ?? svc?.current ?? svc?.locale ?? svc?.getLocale?.() ?? docLang ?? (typeof navigator !== "undefined" ? navigator.language : "en");
  return normalizeLocale(raw);
}
function resolveSlotRuntime(props) {
  const workspaces = typeof props.useWorkspaces === "function" ? props.useWorkspaces((s) => s) : EMPTY_WORKSPACES;
  const sessions = typeof props.useSessions === "function" ? props.useSessions((s) => s) : EMPTY_SESSIONS;
  const statusMap = typeof props.useSessionStatus === "function" ? props.useSessionStatus((s) => s) : EMPTY_STATUS;
  let sessionId = typeof props.sessionId === "string" && props.sessionId ? props.sessionId : void 0;
  if (!sessionId) {
    sessionId = sessions.ids.find((id) => (sessions.byId[id]?.retainedBy?.mainView ?? 0) > 0);
  }
  const sessionEntry = sessionId ? sessions.byId[sessionId] : void 0;
  const isTurnBusy = Boolean(sessionId && (statusMap.get(sessionId)?.running === true || sessionEntry?.running === true));
  const ws = sessionId ? workspaces.items.find((w) => w.sessionIds.includes(sessionId)) ?? workspaces.items[0] : workspaces.items[0];
  const rawCwd = sessionEntry?.cwd || ws?.path || "";
  const cwd = rawCwd.trim() ? rawCwd.trim().replace(/[\\/]+$/, "") : null;
  return { sessionId, cwd, isTurnBusy };
}
function createModePillBar(ctx) {
  return function ModePillBar(props) {
    const [locale, setLocale] = (0, import_react.useState)(() => readLocale(ctx));
    const { sessionId, cwd, isTurnBusy } = resolveSlotRuntime(props);
    const [mode, setMode] = (0, import_react.useState)("build");
    const [lockedBy, setLockedBy] = (0, import_react.useState)("auto");
    const [briefRev, setBriefRev] = (0, import_react.useState)(0);
    const [brief, setBrief] = (0, import_react.useState)(EMPTY_CLIENT_BRIEF);
    const [briefOpen, setBriefOpen] = (0, import_react.useState)(false);
    (0, import_react.useEffect)(() => {
      setLocale(readLocale(ctx));
      const directUnsub = getLocaleSvc(ctx)?.subscribe?.(() => setLocale(readLocale(ctx)));
      let injectedUnsub;
      if (!directUnsub && typeof ctx.inject === "function") {
        ctx.inject(["locale"], (lCtx) => {
          const lSvc = getLocaleSvc(lCtx);
          setLocale(readLocale(lCtx, lSvc));
          injectedUnsub = lSvc?.subscribe?.(() => setLocale(readLocale(lCtx, lSvc)));
        });
      }
      return () => {
        directUnsub?.();
        injectedUnsub?.();
      };
    }, [ctx]);
    (0, import_react.useEffect)(() => {
      if (!sessionId || typeof globalThis.fetch !== "function") return void 0;
      let cancelled = false;
      const qs = new URLSearchParams({ sessionId, ...cwd ? { cwd } : {} });
      void globalThis.fetch(`${API_ROUTES.STATE}?${qs.toString()}`, { headers: { accept: "application/json" } }).then((r) => r.ok ? r.json() : null).then((data) => {
        if (cancelled || !data?.ok || !data.session) return;
        setMode(data.session.mode);
        setLockedBy(data.session.lockedBy);
        setBriefRev(data.session.briefRev);
        setBrief(data.session.brief ?? EMPTY_CLIENT_BRIEF);
      }).catch(() => void 0);
      return () => {
        cancelled = true;
      };
    }, [cwd, sessionId, isTurnBusy]);
    if (!sessionId) return null;
    const pushMode = (nextMode, nextLock) => {
      if (isTurnBusy || typeof globalThis.fetch !== "function") return;
      const resolvedLock = nextLock ?? (nextMode === "build" ? "auto" : "human");
      setMode(nextMode);
      setLockedBy(resolvedLock);
      void globalThis.fetch(API_ROUTES.MODE, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ ...cwd ? { cwd } : {}, sessionId, mode: nextMode, lockedBy: resolvedLock })
      }).catch(() => void 0);
    };
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-dock", "data-testid": "regisseur-mode-pill", "data-busy": isTurnBusy ? "true" : "false", children: [
      briefOpen && briefRev > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-brief-card", "data-testid": "regisseur-brief-card", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-brief-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
            "\u{1F4DD} ",
            translate(locale, "briefBadge"),
            " (rev ",
            briefRev,
            ")"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "regisseur-brief-close",
              "aria-label": translate(locale, "briefClose"),
              onClick: () => setBriefOpen(false),
              children: "\xD7"
            }
          )
        ] }),
        brief.goal ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-brief-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
            translate(locale, "briefGoal"),
            ":"
          ] }),
          " ",
          brief.goal
        ] }) : null,
        brief.audience ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-brief-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
            translate(locale, "briefAudience"),
            ":"
          ] }),
          " ",
          brief.audience
        ] }) : null,
        BRIEF_LIST_FIELDS.map(([field, labelKey]) => {
          const arr = brief[field];
          if (!arr?.length) return null;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-brief-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
              translate(locale, labelKey),
              ":"
            ] }),
            " ",
            arr.join(" \xB7 ")
          ] }, field);
        })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-pill-bar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "regisseur-pill-seg", role: "group", children: MODES.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            disabled: isTurnBusy,
            className: "regisseur-pill-btn",
            "data-active": mode === m ? "true" : "false",
            "data-mode": m,
            title: isTurnBusy ? translate(locale, "busyHint") : translate(locale, HINT_KEY[m]),
            onClick: () => pushMode(m),
            children: translate(locale, LABEL_KEY[m])
          },
          m
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "regisseur-pill-meta", children: [
          briefRev > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              className: "regisseur-brief-btn",
              "data-testid": "regisseur-brief-toggle",
              "data-open": briefOpen ? "true" : "false",
              title: brief.goal || translate(locale, "briefToggleHint"),
              onClick: () => setBriefOpen((v) => !v),
              children: [
                "\u{1F4DD} ",
                translate(locale, "briefBadge")
              ]
            }
          ) : null,
          lockedBy === "human" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              disabled: isTurnBusy,
              className: "regisseur-lock-btn",
              title: translate(locale, "lockPinnedHint"),
              onClick: () => pushMode(mode, "auto"),
              children: translate(locale, "lockPinned")
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "regisseur-lock-auto", title: translate(locale, "lockAutoHint"), children: translate(locale, "lockAuto") })
        ] })
      ] })
    ] });
  };
}

// src/client/index.tsx
var name = PLUGIN;
var inject = ["slots"];
var STYLESHEET = `
.regisseur-dock{display:flex;flex-direction:column;gap:4px;margin-bottom:4px;color:var(--ivory-ink,#1C1917);font-size:11.5px;line-height:1.35}
.regisseur-pill-bar{display:flex;align-items:center;justify-content:space-between;height:24px;padding:0 8px;border-radius:6px;background:var(--ivory-paper,#FAF7F2);border:1px solid var(--ivory-line,#E3DCD0);line-height:1;user-select:none}
.regisseur-dock[data-busy="true"] .regisseur-pill-seg,.regisseur-dock[data-busy="true"] .regisseur-lock-btn{opacity:.55;pointer-events:none}
.regisseur-pill-seg{display:inline-flex;align-items:center;gap:2px}
.regisseur-pill-btn{height:18px;padding:0 8px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer;opacity:.72;transition:background .12s,opacity .12s}
.regisseur-pill-btn:hover:not(:disabled){opacity:1;background:rgba(28,25,23,.06)}
.regisseur-pill-btn[data-active="true"]{opacity:1;font-weight:600;background:rgba(28,25,23,.1)}
.regisseur-pill-btn[data-active="true"][data-mode="review"]{color:var(--ivory-accent,#B3402A)}
.regisseur-pill-meta{display:inline-flex;align-items:center;gap:6px;font-size:11px;opacity:.88}
.regisseur-brief-btn,.regisseur-lock-btn{height:18px;padding:0 6px;border:1px solid var(--ivory-line,#E3DCD0);border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:3px}
.regisseur-brief-btn[data-open="true"]{background:var(--ivory-desk,#EFE9DF);font-weight:600}
.regisseur-lock-btn{color:var(--ivory-accent,#B3402A)}
.regisseur-lock-auto{display:inline-flex;align-items:center;gap:3px}
.regisseur-brief-card{padding:7px 10px;border-radius:6px;background:var(--ivory-paper,#FAF7F2);border:1px solid var(--ivory-line,#E3DCD0);display:flex;flex-direction:column;gap:3px;font-size:11px;max-height:160px;overflow-y:auto}
.regisseur-brief-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:2px}
.regisseur-brief-close{border:0;background:transparent;color:inherit;cursor:pointer;font-size:13px;line-height:1;padding:0 3px;opacity:.7}
.regisseur-brief-row{word-break:break-word}
`.trim();
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined" || !document.head) return void 0;
    const styleEl = document.createElement("style");
    styleEl.setAttribute("data-dsh-regisseur", VERSION);
    styleEl.textContent = STYLESHEET;
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, "regisseur: stylesheet");
  const slots = ctx.slots;
  if (!slots || typeof slots.register !== "function") return;
  const ModePillBar = createModePillBar(ctx);
  const mount = () => slots.register({ name: "conversation.input.dock", id: "regisseur-mode-pill", order: -5 }, ModePillBar);
  const dispose = typeof slots.inject === "function" ? slots.inject("conversation.input.dock", mount) : mount();
  ctx.effect(() => dispose, "regisseur: slot conversation.input.dock");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
