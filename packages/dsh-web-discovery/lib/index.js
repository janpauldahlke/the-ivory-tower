// src/shared/types.ts
var PLUGIN = "dsh-web-discovery";
var VERSION = "1.0.0";

// src/host/tools.ts
import { existsSync as existsSync2 } from "node:fs";
import { join as join3 } from "node:path";

// src/host/config.ts
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// src/host/discovery-port.ts
var DISCOVERY_ENGINES = ["serper", "browser39", "searxng"];
var MAX_DISCOVERY_MS = 45e3;
var MAX_BROWSER39_MS = 25e3;
var DEFAULT_LIMIT = 5;
var MAX_LIMIT = 50;
var DiscoveryEngineError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "DiscoveryEngineError";
  }
};

// src/host/engines/serper.ts
var DEFAULT_SERPER_ENDPOINT = "https://google.serper.dev/search";
var DEFAULT_TIMEOUT_MS = 1e4;
function asString(v) {
  return typeof v === "string" && v.trim() !== "" ? v : void 0;
}
function mapSerperOrganic(row) {
  const url = asString(row.link);
  if (!url) return null;
  let isHttp = false;
  try {
    const u = new URL(url);
    isHttp = u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return null;
  }
  if (!isHttp) return null;
  const hit = { url };
  const title = asString(row.title);
  if (title) hit.title = title;
  const snippet = asString(row.snippet);
  if (snippet) hit.snippet = snippet;
  return hit;
}
function createSerperEngine(opts) {
  const apiKey = opts.apiKey.trim();
  const endpoint = (opts.endpoint ?? DEFAULT_SERPER_ENDPOINT).replace(/\/+$/, "") || DEFAULT_SERPER_ENDPOINT;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = opts.fetchImpl ?? fetch;
  return {
    kind: "serper",
    async search(query, searchOpts = {}) {
      if (!apiKey) {
        throw new DiscoveryEngineError("serper_auth", "serper API key is not configured");
      }
      const limit = searchOpts.limit ?? DEFAULT_LIMIT;
      const res = await fetchImpl(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "X-API-KEY": apiKey,
          "Content-Type": "application/json",
          accept: "application/json"
        },
        body: JSON.stringify({ q: query, num: limit })
      }).catch((error) => {
        throw new DiscoveryEngineError(
          "serper_unreachable",
          `serper unreachable: ${error instanceof Error ? error.message : String(error)}`
        );
      });
      if (res.status === 401 || res.status === 403) {
        throw new DiscoveryEngineError(
          "serper_auth",
          `serper auth failed (HTTP ${res.status})`
        );
      }
      if (!res.ok) {
        throw new DiscoveryEngineError("serper_failed", `serper HTTP ${res.status}`);
      }
      let body;
      try {
        body = await res.json();
      } catch (error) {
        throw new DiscoveryEngineError(
          "serper_failed",
          `serper replied non-JSON: ${error instanceof Error ? error.message : String(error)}`
        );
      }
      const organic = body?.organic;
      if (!Array.isArray(organic)) {
        throw new DiscoveryEngineError("serper_failed", "serper reply has no organic[]");
      }
      const hits = [];
      for (const row of organic) {
        const hit = mapSerperOrganic(row);
        if (hit) hits.push(hit);
        if (hits.length >= limit) break;
      }
      return hits;
    }
  };
}

// src/host/config.ts
var CONFIG_DIR = "web-discovery";
var CONFIG_FILENAME = "config.json";
var DEFAULT_SEARXNG_ENDPOINT = "http://127.0.0.1:8888/searxng";
var DEFAULT_BROWSER39_BIN = "browser39";
var DEFAULT_RECEIPT_CHAR_BUDGET = 6e3;
var DEFAULT_CATEGORIZER_ENDPOINT = "";
var DEFAULT_CATEGORIZER_MODEL = "local-categorizer";
var DEFAULT_CATEGORIZER_API_KEY_ENV = "";
var DEFAULT_CATEGORIZER_TIMEOUT_MS = 5e3;
var DEFAULT_CONFIG = {
  serperApiKey: "",
  serperEndpoint: DEFAULT_SERPER_ENDPOINT,
  searxngEndpoint: DEFAULT_SEARXNG_ENDPOINT,
  browser39Bin: DEFAULT_BROWSER39_BIN,
  receiptCharBudget: DEFAULT_RECEIPT_CHAR_BUDGET,
  categorizerEndpoint: DEFAULT_CATEGORIZER_ENDPOINT,
  categorizerModel: DEFAULT_CATEGORIZER_MODEL,
  categorizerApiKeyEnv: DEFAULT_CATEGORIZER_API_KEY_ENV,
  categorizerTimeoutMs: DEFAULT_CATEGORIZER_TIMEOUT_MS,
  aliasWebSearch: false
};
function resolveBrowser39Bin(configured) {
  const trimmed = configured.trim();
  if (trimmed === "") return null;
  if (trimmed !== DEFAULT_BROWSER39_BIN) {
    return { cmd: trimmed, prefixArgs: [] };
  }
  try {
    const require2 = createRequire(import.meta.url);
    const pkgJson = require2.resolve("@aquintanar/browser39/package.json");
    const binJs = join(dirname(pkgJson), "bin.js");
    if (existsSync(binJs)) {
      return { cmd: process.execPath, prefixArgs: [binJs] };
    }
  } catch {
  }
  for (const dir of (process.env.PATH ?? "").split(":")) {
    if (dir === "") continue;
    const candidate = join(dir, "browser39");
    try {
      if (statSync(candidate).mode & 73) {
        return { cmd: candidate, prefixArgs: [] };
      }
    } catch {
    }
  }
  return { cmd: "browser39", prefixArgs: [] };
}
var DiscoveryConfigError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "DiscoveryConfigError";
  }
};
var FIELDS = [
  { key: "serperApiKey", kind: "string" },
  { key: "serperEndpoint", kind: "string" },
  { key: "searxngEndpoint", kind: "string" },
  { key: "browser39Bin", kind: "string" },
  { key: "categorizerEndpoint", kind: "string" },
  { key: "categorizerModel", kind: "string" },
  { key: "categorizerApiKeyEnv", kind: "string" },
  { key: "receiptCharBudget", kind: "number" },
  { key: "categorizerTimeoutMs", kind: "number" },
  { key: "aliasWebSearch", kind: "boolean" }
];
function configPath(cwd) {
  return join(cwd, ".dsh", CONFIG_DIR, CONFIG_FILENAME);
}
function clampReceiptBudget(n) {
  return Math.min(1e5, Math.max(500, Math.round(n)));
}
function clampTimeoutMs(n) {
  return Math.min(6e4, Math.max(500, Math.round(n)));
}
function readDiscoveryConfig(cwd, env = process.env) {
  let file = {};
  const path = configPath(cwd);
  try {
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new DiscoveryConfigError("config_corrupt", `${path} must be a JSON object`);
    }
    file = parsed;
  } catch (error) {
    if (error.code === "ENOENT") {
    } else if (error instanceof DiscoveryConfigError) {
      throw error;
    } else {
      throw new DiscoveryConfigError(
        "config_corrupt",
        `${path} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  const config = { ...DEFAULT_CONFIG };
  for (const spec of FIELDS) {
    if (!(spec.key in file)) continue;
    const value = file[spec.key];
    if (spec.kind === "string") {
      if (typeof value !== "string") {
        throw new DiscoveryConfigError("config_corrupt", `${path}: ${spec.key} must be a string`);
      }
      ;
      config[spec.key] = value;
    } else if (spec.kind === "boolean") {
      if (typeof value !== "boolean") {
        throw new DiscoveryConfigError("config_corrupt", `${path}: ${spec.key} must be a boolean`);
      }
      config.aliasWebSearch = value;
    } else {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new DiscoveryConfigError("config_corrupt", `${path}: ${spec.key} must be a finite number`);
      }
      if (spec.key === "categorizerTimeoutMs") config.categorizerTimeoutMs = clampTimeoutMs(value);
      else config.receiptCharBudget = clampReceiptBudget(value);
    }
  }
  const serperEndpoint = env.SERPER_ENDPOINT;
  if (serperEndpoint !== void 0) config.serperEndpoint = serperEndpoint;
  const endpoint = env.SEARXNG_ENDPOINT;
  if (endpoint !== void 0) config.searxngEndpoint = endpoint;
  const bin = env.BROWSER39_BIN;
  if (bin !== void 0) config.browser39Bin = bin;
  const budgetEnv = env.RECEIPT_CHAR_BUDGET;
  if (budgetEnv !== void 0 && budgetEnv.trim() !== "") {
    const n = Number(budgetEnv);
    if (!Number.isFinite(n)) {
      throw new DiscoveryConfigError("config_corrupt", `RECEIPT_CHAR_BUDGET must be a finite number (got ${JSON.stringify(budgetEnv)})`);
    }
    config.receiptCharBudget = clampReceiptBudget(n);
  }
  if (env.CATEGORIZER_ENDPOINT !== void 0) config.categorizerEndpoint = env.CATEGORIZER_ENDPOINT;
  if (env.CATEGORIZER_MODEL !== void 0) config.categorizerModel = env.CATEGORIZER_MODEL;
  if (env.CATEGORIZER_API_KEY_ENV !== void 0) config.categorizerApiKeyEnv = env.CATEGORIZER_API_KEY_ENV;
  if (env.CATEGORIZER_TIMEOUT_MS !== void 0 && env.CATEGORIZER_TIMEOUT_MS.trim() !== "") {
    const n = Number(env.CATEGORIZER_TIMEOUT_MS);
    if (!Number.isFinite(n)) {
      throw new DiscoveryConfigError("config_corrupt", `CATEGORIZER_TIMEOUT_MS must be a finite number`);
    }
    config.categorizerTimeoutMs = clampTimeoutMs(n);
  }
  if (env.ALIAS_WEB_SEARCH !== void 0) {
    const v = env.ALIAS_WEB_SEARCH.trim().toLowerCase();
    config.aliasWebSearch = v === "1" || v === "true" || v === "yes" || v === "on";
  }
  return config;
}
function resolveSerperApiKey(config, env = process.env) {
  const fromConfig = config.serperApiKey.trim();
  if (fromConfig) return fromConfig;
  return (env.SERPER_API_KEY ?? "").trim();
}
function llmConfigFrom(config) {
  if (!config.categorizerEndpoint.trim()) return null;
  return {
    endpoint: config.categorizerEndpoint.trim(),
    model: config.categorizerModel.trim() || DEFAULT_CATEGORIZER_MODEL,
    apiKeyEnv: config.categorizerApiKeyEnv.trim(),
    timeoutMs: config.categorizerTimeoutMs
  };
}
function enginesForConfig(config, env = process.env) {
  return {
    serper: resolveSerperApiKey(config, env) !== "",
    searxng: config.searxngEndpoint.trim() !== "",
    browser39: config.browser39Bin.trim() !== ""
  };
}

// src/host/categorizer.ts
var LOGIN_RE = /login|signin|sign-in|auth|sso|paywall|subscribe|cookie/i;
var DOCS_HOST_RE = /^(docs|developer|dev|api|learn)\.|\.github\.io$/i;
var DOCS_PATH_RE = /\/docs?\/|\/reference\/|\/api\//i;
var FORUM_RE = /stackoverflow\.com|stackexchange\.com|reddit\.com|discourse\.|forum\./i;
var COMMERCIAL_RE = /\/pricing|\/cart|\/shop|amazon\.|ebay\./i;
var JUNK_RE = /pinterest\.|facebook\.com\/|twitter\.com\/|x\.com\//i;
function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}
function queryTokens(query) {
  return query.toLowerCase().split(/[^a-z0-9]+/i).filter((t) => t.length >= 3);
}
function labelFor(host, url, flags) {
  if (flags.includes("denylisted")) return "junk";
  if (JUNK_RE.test(host) || JUNK_RE.test(url)) return "junk";
  if (FORUM_RE.test(host)) return "forum";
  if (COMMERCIAL_RE.test(url) || COMMERCIAL_RE.test(host)) return "commercial";
  if (flags.includes("docs_cue") || host.endsWith(".org") || host === "github.com") return "primary";
  if (host.endsWith(".edu") || host.endsWith(".gov")) return "reference";
  return "reference";
}
var LABEL_RANK = {
  primary: 0,
  reference: 1,
  forum: 2,
  commercial: 3,
  junk: 4
};
function createHeuristicCategorizer() {
  return {
    categorize(query, hits, opts = {}) {
      const denylist = (opts.denylist ?? []).map((s) => s.toLowerCase());
      const priors = (opts.priors ?? []).map((s) => s.toLowerCase());
      const tokens = queryTokens(query);
      const seenHosts = /* @__PURE__ */ new Set();
      let dropped = 0;
      const kept = [];
      for (const hit of hits) {
        const host = hostOf(hit.url);
        const flags = [];
        if (denylist.some((d) => host.includes(d) || hit.url.toLowerCase().includes(d))) {
          dropped++;
          continue;
        }
        if (seenHosts.has(host)) flags.push("dup_host");
        else seenHosts.add(host);
        if (LOGIN_RE.test(hit.url) || LOGIN_RE.test(hit.title ?? "")) flags.push("login_cue");
        if (DOCS_HOST_RE.test(host) || DOCS_PATH_RE.test(hit.url)) flags.push("docs_cue");
        const blob = `${hit.title ?? ""} ${hit.snippet ?? ""}`.toLowerCase();
        if (tokens.length > 0 && tokens.every((t) => !blob.includes(t) && !hit.url.toLowerCase().includes(t))) {
          flags.push("token_miss");
        }
        const label = labelFor(host, hit.url, flags);
        kept.push({
          i: 0,
          url: hit.url,
          host,
          ...hit.title ? { title: hit.title } : {},
          ...hit.snippet ? { snippet: hit.snippet } : {},
          flags,
          label
        });
      }
      kept.sort((a, b) => {
        const fa = a.flags.length;
        const fb = b.flags.length;
        const pa = priors.some((p) => a.host.includes(p)) ? 0 : 1;
        const pb = priors.some((p) => b.host.includes(p)) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        if (LABEL_RANK[a.label] !== LABEL_RANK[b.label]) return LABEL_RANK[a.label] - LABEL_RANK[b.label];
        if (fa !== fb) return fa - fb;
        return 0;
      });
      return {
        rows: kept.map((r, i) => ({ ...r, i: i + 1 })),
        dropped,
        categorizer: "heuristic"
      };
    }
  };
}
var RECEIPT_CHAR_BUDGET = DEFAULT_RECEIPT_CHAR_BUDGET;
function fitReceiptChars(rows, budget = RECEIPT_CHAR_BUDGET) {
  const out = [];
  let used = 0;
  for (const row of rows) {
    const title = row.title?.slice(0, 120);
    const snippet = row.snippet?.slice(0, 180);
    const cost = (row.url?.length ?? 0) + (title?.length ?? 0) + (snippet?.length ?? 0) + 32;
    if (used + cost > budget && out.length > 0) break;
    out.push({
      ...row,
      ...title !== void 0 ? { title } : {},
      ...snippet !== void 0 ? { snippet } : {}
    });
    used += cost;
  }
  return out;
}

// src/host/llm-categorizer.ts
var LABELS = /* @__PURE__ */ new Set(["primary", "reference", "forum", "commercial", "junk"]);
function isLocalEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "::1";
  } catch {
    return false;
  }
}
function modeForEndpoint(endpoint) {
  return isLocalEndpoint(endpoint) ? "llm-local" : "llm-remote";
}
async function categorizeWithOptionalLlm(query, hits, llm, fetchImpl = fetch) {
  const base = createHeuristicCategorizer().categorize(query, hits);
  if (!llm || !llm.endpoint.trim()) {
    return { ...base, categorizer: "heuristic" };
  }
  const apiKey = llm.apiKeyEnv ? process.env[llm.apiKeyEnv] ?? "" : "";
  const url = llm.endpoint.replace(/\/$/, "") + "/chat/completions";
  const payload = {
    model: llm.model,
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: 'Classify search hits. Reply JSON only: {"rows":[{"i":number,"label":"primary"|"reference"|"forum"|"commercial"|"junk"}]}. Use 1-based i matching input. Never invent URLs. Never fetch.'
      },
      {
        role: "user",
        content: JSON.stringify({
          query,
          rows: base.rows.slice(0, 8).map((r) => ({
            i: r.i,
            url: r.url,
            host: r.host,
            title: r.title ?? "",
            snippet: r.snippet ?? ""
          }))
        })
      }
    ]
  };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(500, llm.timeoutMs));
    const headers = { "content-type": "application/json" };
    if (apiKey) headers.authorization = `Bearer ${apiKey}`;
    const res = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { ...base, categorizer: "heuristic (llm unavailable)" };
    }
    const body = await res.json();
    const text = body.choices?.[0]?.message?.content ?? "";
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.rows)) {
      return { ...base, categorizer: "heuristic (llm unavailable)" };
    }
    const byI = /* @__PURE__ */ new Map();
    for (const row of parsed.rows) {
      const i = typeof row.i === "number" ? row.i : Number(row.i);
      const label = typeof row.label === "string" ? row.label : "";
      if (Number.isFinite(i) && LABELS.has(label)) {
        byI.set(i, label);
      }
    }
    if (byI.size === 0) {
      return { ...base, categorizer: "heuristic (llm unavailable)" };
    }
    const rows = base.rows.map((r) => ({
      ...r,
      label: byI.get(r.i) ?? r.label
    }));
    return {
      rows,
      dropped: base.dropped,
      categorizer: modeForEndpoint(llm.endpoint)
    };
  } catch {
    return { ...base, categorizer: "heuristic (llm unavailable)" };
  }
}

// src/host/discovery-store.ts
import { mkdirSync, readFileSync as readFileSync2, renameSync, writeFileSync } from "node:fs";
import { dirname as dirname2, join as join2 } from "node:path";
var DISCOVERY_FILENAME = "discovery.json";
var DiscoveryStoreError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "DiscoveryStoreError";
  }
};
function discoveryPath(missionDir) {
  return join2(missionDir, DISCOVERY_FILENAME);
}
function readDiscoveryFile(missionDir) {
  const path = discoveryPath(missionDir);
  let raw;
  try {
    raw = readFileSync2(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new DiscoveryStoreError("discovery_unwritable", `cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || !Array.isArray(parsed.urls) || typeof parsed.updated_at !== "string") {
      throw new Error("bad shape");
    }
    return parsed;
  } catch (error) {
    throw new DiscoveryStoreError("discovery_corrupt", `${path} is not valid discovery.json: ${error instanceof Error ? error.message : String(error)}`);
  }
}
function recordDiscovery(missionDir, hits, via) {
  const at = via.at ?? (/* @__PURE__ */ new Date()).toISOString();
  if (typeof at !== "string" || at.length === 0) {
    throw new DiscoveryStoreError("bad_provenance", `via.at must be an ISO timestamp string (got ${String(via.at)})`);
  }
  const file = readDiscoveryFile(missionDir) ?? { updated_at: at, urls: [] };
  const seen = new Set(file.urls.map((u) => u.url.toLowerCase()));
  for (const hit of hits) {
    const key = hit.url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    file.urls.push({ ...hit, via: { ...via, at } });
  }
  file.updated_at = at;
  const path = discoveryPath(missionDir);
  const tmp = `${path}.tmp-${process.pid}`;
  mkdirSync(dirname2(path), { recursive: true });
  try {
    writeFileSync(tmp, JSON.stringify(file, null, 2) + "\n");
    renameSync(tmp, path);
  } catch (error) {
    throw new DiscoveryStoreError("discovery_unwritable", `cannot write ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return file;
}

// src/host/engines/browser39.ts
import { execFile } from "node:child_process";
function defaultRunner(timeoutMs) {
  return (bin, args) => new Promise((resolve) => {
    execFile(
      bin,
      args,
      { timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          const status = error.status;
          resolve({
            code: typeof status === "number" ? status : -1,
            stdout: String(stdout ?? ""),
            stderr: String(stderr ?? ""),
            spawnError: error.code ?? (error instanceof Error ? error.name : void 0)
          });
        } else {
          resolve({ code: 0, stdout: String(stdout ?? ""), stderr: String(stderr ?? "") });
        }
      }
    );
  });
}
var DEFAULT_TIMEOUT_MS2 = 25e3;
var SERP_CHROME_HOST = "duckduckgo.com";
function unwrapSerpHref(href) {
  let u;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.hostname.toLowerCase() !== SERP_CHROME_HOST) return u.toString();
  if (u.pathname !== "/l/") return null;
  const target = u.searchParams.get("uddg");
  if (!target) return null;
  let t;
  try {
    t = new URL(target);
  } catch {
    return null;
  }
  if (t.protocol !== "http:" && t.protocol !== "https:") return null;
  if (t.hostname.toLowerCase() === SERP_CHROME_HOST) return null;
  return t.toString();
}
function mapSerpPage(page, limit) {
  const links = Array.isArray(page.links) ? page.links : [];
  const seen = /* @__PURE__ */ new Set();
  const hits = [];
  for (const link of links) {
    if (hits.length >= limit) break;
    const href = typeof link.href === "string" ? link.href : "";
    const url = unwrapSerpHref(href);
    if (!url) continue;
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const hit = { url };
    const title = typeof link.text === "string" && link.text.trim() !== "" ? link.text.trim() : void 0;
    if (title) hit.title = title;
    hits.push(hit);
  }
  return hits;
}
function createBrowser39Engine(opts) {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS2;
  const runner = opts.runner ?? defaultRunner(timeoutMs);
  const prefix = opts.binPrefixArgs ?? [];
  return {
    kind: "browser39",
    async search(query, searchOpts = {}) {
      const limit = searchOpts.limit ?? DEFAULT_LIMIT;
      let result;
      try {
        result = await runner(opts.bin, [...prefix, "search", query, "--output", "json", "--no-persist"]);
      } catch (error) {
        throw new DiscoveryEngineError(
          "browser39_missing",
          `browser39 search failed to run: ${error instanceof Error ? error.message : String(error)}`
        );
      }
      const spawnError = result.spawnError;
      if (spawnError === "ENOENT" || spawnError === void 0 && result.code === -1 && result.stdout === "" && result.stderr !== "" && /ENOENT/.test(result.stderr)) {
        throw new DiscoveryEngineError("browser39_missing", `browser39 binary not found: ${opts.bin}`);
      }
      if (result.code !== 0) {
        const tail = result.stderr.trim().split("\n").slice(-3).join(" ");
        throw new DiscoveryEngineError("browser39_failed", `browser39 search exited ${result.code}: ${tail || "no stderr"}`);
      }
      let page;
      try {
        page = JSON.parse(result.stdout);
      } catch (error) {
        throw new DiscoveryEngineError(
          "browser39_failed",
          `browser39 search returned non-JSON: ${error instanceof Error ? error.message : String(error)}`
        );
      }
      if (page === null || typeof page !== "object") {
        throw new DiscoveryEngineError("browser39_failed", "browser39 search returned a non-object reply");
      }
      const status = typeof page.status === "number" ? page.status : 200;
      if (status === 202 || status < 200 || status >= 300) {
        throw new DiscoveryEngineError(
          "browser39_blocked",
          `browser39 search blocked by the search engine (HTTP ${status} \u2014 bot challenge or rate limit); retry later or use another engine`
        );
      }
      return mapSerpPage(page, limit);
    }
  };
}

// src/host/engines/searxng.ts
var DEFAULT_TIMEOUT_MS3 = 1e4;
function asString2(v) {
  return typeof v === "string" && v.trim() !== "" ? v : void 0;
}
function mapSearxngRow(row) {
  const url = asString2(row.url);
  if (!url) return null;
  let isHttp = false;
  try {
    const u = new URL(url);
    isHttp = u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return null;
  }
  if (!isHttp) return null;
  const hit = { url };
  const title = asString2(row.title);
  if (title) hit.title = title;
  const snippet = asString2(row.content);
  if (snippet) hit.snippet = snippet;
  return hit;
}
function createSearxngEngine(opts) {
  const endpoint = opts.endpoint.replace(/\/+$/, "");
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS3;
  const fetchImpl = opts.fetchImpl ?? fetch;
  return {
    kind: "searxng",
    async search(query, searchOpts = {}) {
      if (!endpoint) {
        throw new DiscoveryEngineError("searxng_unreachable", "searxng endpoint is not configured");
      }
      const limit = searchOpts.limit ?? DEFAULT_LIMIT;
      const qs = new URLSearchParams({ q: query, format: "json" });
      const res = await fetchImpl(`${endpoint}/search?${qs.toString()}`, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: "application/json" }
      }).catch((error) => {
        throw new DiscoveryEngineError(
          "searxng_unreachable",
          `searxng unreachable at ${endpoint}: ${error instanceof Error ? error.message : String(error)}`
        );
      });
      if (!res.ok) {
        throw new DiscoveryEngineError("searxng_unreachable", `searxng ${res.status} at ${endpoint}`);
      }
      let body;
      try {
        body = await res.json();
      } catch (error) {
        throw new DiscoveryEngineError(
          "searxng_unreachable",
          `searxng replied non-JSON from ${endpoint}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
      const results = body?.results;
      if (!Array.isArray(results)) {
        throw new DiscoveryEngineError("searxng_unreachable", `searxng reply has no results[] from ${endpoint}`);
      }
      const hits = [];
      for (const row of results) {
        const hit = mapSearxngRow(row);
        if (hit) hits.push(hit);
        if (hits.length >= limit) break;
      }
      return hits;
    }
  };
}

// src/host/discovery-tool.ts
function clampLimit(limit) {
  if (typeof limit !== "number" || !Number.isFinite(limit)) return DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.max(1, Math.round(limit)));
}
var FALL_THROUGH_CODES = /* @__PURE__ */ new Set([
  "serper_unreachable",
  "serper_auth",
  "serper_failed",
  "searxng_unreachable",
  "browser39_missing",
  "browser39_blocked",
  "budget_exhausted"
]);
function engineReason(kind, error) {
  switch (error.code) {
    case "serper_unreachable":
    case "serper_auth":
    case "serper_failed":
      return `serper: ${error.message}`;
    case "searxng_unreachable":
      return "searxng not running at the configured endpoint";
    case "browser39_missing":
      return "browser39 search binary not found";
    case "browser39_blocked":
      return "browser39 blocked by the search engine (bot challenge / rate limit)";
    case "budget_exhausted":
      return "discovery wall-clock budget exhausted";
    default:
      return `${kind} engine error (${error.code})`;
  }
}
function absentReason(kind) {
  switch (kind) {
    case "serper":
      return "serper key not set";
    case "searxng":
      return "searxng endpoint not configured";
    case "browser39":
      return "browser39 search not configured";
  }
}
async function runDiscoverySearch(deps, rawQuery, opts = {}) {
  const query = rawQuery.trim();
  if (!query) {
    return { ok: false, error: "query_required: pass a non-empty search query" };
  }
  const limit = clampLimit(opts.limit);
  const now = deps.nowMs ?? (() => Date.now());
  const started = now();
  const maxTotal = deps.maxDiscoveryMs ?? MAX_DISCOVERY_MS;
  const maxB39 = deps.maxBrowser39Ms ?? MAX_BROWSER39_MS;
  const candidates = opts.engine ? [opts.engine] : DISCOVERY_ENGINES.filter((k) => deps.engines[k] !== void 0);
  if (candidates.length === 0) {
    return {
      ok: false,
      error: "no_engine: no discovery engines configured (serper key not set; searxng endpoint not configured; browser39 search not configured) \u2014 missing discovery is a supported state; supply URLs directly (fixtures or manual)"
    };
  }
  const failures = [];
  for (const kind of candidates) {
    const elapsed = now() - started;
    if (elapsed >= maxTotal) {
      return {
        ok: false,
        error: `budget_exhausted: discovery exceeded ${maxTotal}ms across engines (${failures.join("; ") || "no engine answered in time"})`
      };
    }
    const engine = deps.engines[kind];
    if (!engine) {
      failures.push(absentReason(kind));
      continue;
    }
    if (kind === "browser39" && elapsed >= maxB39) {
      failures.push(`browser39 skipped (already ${elapsed}ms \u2265 ${maxB39}ms soft cap)`);
      continue;
    }
    try {
      const urls = await engine.search(query, { limit });
      const result = {
        ok: true,
        query,
        engine: engine.kind,
        count: urls.length,
        urls
      };
      if (failures.length > 0) result.notes = [...failures];
      return result;
    } catch (error) {
      if (error instanceof DiscoveryEngineError && FALL_THROUGH_CODES.has(error.code)) {
        failures.push(engineReason(engine.kind, error));
        continue;
      }
      if (error instanceof DiscoveryEngineError && error.code === "browser39_failed") {
        return { ok: false, error: `search_failed: ${error.message}` };
      }
      return {
        ok: false,
        error: `search_failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
  const reason = candidates.length === 1 && opts.engine ? `${opts.engine}: ${failures[0] ?? "unavailable"}` : failures.join("; ");
  return { ok: false, error: `no_engine: ${reason} \u2014 missing discovery is a supported state; supply URLs directly (fixtures or manual)` };
}
function enginesFromConfig(config, opts = {}) {
  const env = opts.env ?? process.env;
  const presence = enginesForConfig(config, env);
  const engines = {};
  if (presence.serper) {
    const apiKey = resolveSerperApiKey(config, env);
    engines.serper = createSerperEngine({
      apiKey,
      endpoint: config.serperEndpoint,
      ...opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}
    });
  }
  if (presence.searxng) {
    engines.searxng = createSearxngEngine({
      endpoint: config.searxngEndpoint,
      ...opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}
    });
  }
  if (presence.browser39) {
    const inv = resolveBrowser39Bin(config.browser39Bin);
    if (inv) engines.browser39 = createBrowser39Engine({ bin: inv.cmd, binPrefixArgs: inv.prefixArgs });
  }
  return engines;
}
function createDiscoveryPort(cwd) {
  const config = readDiscoveryConfig(cwd);
  const engines = enginesFromConfig(config);
  return {
    async search(query, opts) {
      const result = await runDiscoverySearch({ engines }, query, opts);
      if (!result.ok) {
        const code = result.error.startsWith("no_engine:") ? "no_engine" : result.error.startsWith("budget_exhausted:") ? "budget_exhausted" : "browser39_failed";
        throw new DiscoveryEngineError(code, result.error);
      }
      return result.urls;
    }
  };
}

// src/host/tools.ts
var MISSION_STORE_DIR = join3(".dsh", "web-missions");
function resolveCwd(args, exec) {
  const fromArg = args.cwd?.trim();
  if (fromArg) return fromArg;
  const fromAgent = exec.agent?.session?.header?.cwd?.trim();
  if (fromAgent) return fromAgent;
  throw new Error("cwd required (pass cwd or run from an agent session with a workspace cwd)");
}
var CWD_PARAM = {
  type: "string",
  description: "Working directory holding the .dsh store (defaults to the agent session cwd)."
};
function buildEngines(cwd) {
  const config = readDiscoveryConfig(cwd);
  return { engines: enginesFromConfig(config), config };
}
function renderJson(_args, value) {
  return [{ type: "text", text: JSON.stringify(value) }];
}
function registerDiscoveryTools(ctx) {
  const disposers = [];
  const unregisterSearch = ctx.tools.register({
    name: "discovery_search",
    description: "Discover candidate URLs (Serper.dev when keyed, else browser39 / SearXNG) \u2014 the mission core only sees URLs in / URLs out. Engines are optional: when none is available the result is no_engine (a supported state \u2014 supply URLs directly instead). Results are candidates: they pass the mission allowlist gate when fetched. With mission_id, hits are recorded into that mission\u2019s discovery.json (surfaced by mission_status; not ledger rows until fetched).",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: { type: "string", description: "Search query (non-empty)." },
        engine: {
          type: "string",
          enum: [...DISCOVERY_ENGINES],
          description: "Pin one engine; omit to auto-select (serper \u2192 browser39 \u2192 searxng)."
        },
        limit: { type: "number", description: `Max results (default ${DEFAULT_LIMIT}, clamped to 1..${MAX_LIMIT}).` },
        mission_id: {
          type: "string",
          description: "Mission id to record hits into (its discovery.json). Omit to search without recording."
        },
        cwd: CWD_PARAM
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: true,
        properties: {
          v: { type: "number" },
          ok: { type: "boolean" },
          error: { type: "string" },
          query: { type: "string" },
          engine: { type: "string" },
          count: { type: "number" },
          dropped: { type: "number" },
          categorizer: { type: "string" },
          urls: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
              properties: {
                i: { type: "number" },
                url: { type: "string" },
                host: { type: "string" },
                title: { type: "string" },
                snippet: { type: "string" },
                flags: { type: "array", items: { type: "string" } },
                label: { type: "string" }
              }
            }
          },
          recorded: { type: "string" },
          notes: { type: "array", items: { type: "string" } }
        }
      },
      render: renderJson
    },
    execute: async (args, exec) => {
      let cwd;
      try {
        cwd = resolveCwd(args, exec);
      } catch (error) {
        return { v: 1, ok: false, error: error instanceof Error ? error.message : String(error) };
      }
      const limit = clampLimit(args.limit);
      let result;
      let config;
      try {
        const built = buildEngines(cwd);
        config = built.config;
        result = await runDiscoverySearch({ engines: built.engines }, args.query ?? "", {
          engine: args.engine,
          limit
        });
      } catch (error) {
        return {
          v: 1,
          ok: false,
          error: `internal_error: ${error instanceof Error ? error.message : String(error)}`
        };
      }
      if (!result.ok) {
        return { v: 1, ok: false, error: result.error };
      }
      const categorized = await categorizeWithOptionalLlm(
        result.query,
        result.urls,
        llmConfigFrom(config)
      );
      const fitted = fitReceiptChars(categorized.rows, config.receiptCharBudget);
      const urls = fitted.map(({ i, url, host, title, snippet, flags, label }) => ({
        i,
        url,
        host,
        ...title ? { title } : {},
        ...snippet ? { snippet } : {},
        flags,
        label
      }));
      const bridgeHits = urls.map(({ url, title, snippet }) => ({
        url,
        ...title ? { title } : {},
        ...snippet ? { snippet } : {}
      }));
      if (!args.mission_id || !args.mission_id.trim()) {
        return {
          v: 1,
          ok: true,
          query: result.query,
          engine: result.engine,
          count: urls.length,
          dropped: categorized.dropped,
          categorizer: categorized.categorizer,
          urls,
          ...result.notes && result.notes.length > 0 ? { notes: result.notes } : {}
        };
      }
      const missionDir = join3(cwd, MISSION_STORE_DIR, args.mission_id.trim());
      if (!existsSync2(missionDir)) {
        return { v: 1, ok: false, error: `unknown_mission: no such mission: ${args.mission_id.trim()}` };
      }
      try {
        recordDiscovery(missionDir, bridgeHits, {
          query: result.query,
          engine: result.engine,
          at: (/* @__PURE__ */ new Date()).toISOString()
        });
      } catch (error) {
        if (error instanceof DiscoveryStoreError) {
          return { v: 1, ok: false, error: `${error.code}: ${error.message}` };
        }
        return { v: 1, ok: false, error: `record_failed: ${error instanceof Error ? error.message : String(error)}` };
      }
      return {
        v: 1,
        ok: true,
        query: result.query,
        engine: result.engine,
        count: urls.length,
        dropped: categorized.dropped,
        categorizer: categorized.categorizer,
        urls,
        recorded: join3(args.mission_id.trim(), "discovery.json"),
        ...result.notes && result.notes.length > 0 ? { notes: result.notes } : {}
      };
    }
  });
  disposers.push(unregisterSearch);
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}

// src/host/web-search-alias.ts
function renderJson2(_args, value) {
  return [{ type: "text", text: JSON.stringify(value) }];
}
function buildEngines2(cwd) {
  const config = readDiscoveryConfig(cwd);
  return { engines: enginesFromConfig(config), config };
}
function registerWebSearchAlias(ctx) {
  return ctx.tools.register({
    name: "web_search",
    description: "Local web search (dsh-web-discovery alias). Pass queries (1-4 strings); v0 runs the first query via discovery engines (serper / browser39 / SearXNG). Returns sources[{url,title?,snippet?}]. Untrusted external data.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["queries"],
      properties: {
        queries: {
          type: "array",
          items: { type: "string" },
          description: "1-4 search queries; v0 uses queries[0] only."
        },
        cwd: { type: "string", description: "Project cwd (defaults to session cwd)." }
      }
    },
    output: {
      schema: {
        type: "object",
        additionalProperties: true,
        properties: {
          content: { type: "string" },
          sources: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: true,
              properties: {
                url: { type: "string" },
                title: { type: "string" },
                snippet: { type: "string" }
              }
            }
          },
          truncated: { type: "boolean" }
        }
      },
      render: renderJson2
    },
    execute: async (args, exec) => {
      const queries = (args.queries ?? []).map((q) => String(q).trim()).filter(Boolean);
      if (queries.length === 0) {
        return { sources: [], truncated: false, content: "queries must contain at least one query" };
      }
      const cwd = typeof args.cwd === "string" && args.cwd.trim() || exec.agent?.session?.header?.cwd || "";
      if (!cwd) {
        return { sources: [], truncated: false, content: "cwd required" };
      }
      try {
        const { engines, config } = buildEngines2(cwd);
        const result = await runDiscoverySearch({ engines }, queries[0], { limit: clampLimit(void 0) });
        if (!result.ok) {
          return { sources: [], truncated: false, content: result.error };
        }
        const categorized = await categorizeWithOptionalLlm(result.query, result.urls, llmConfigFrom(config));
        const fitted = fitReceiptChars(categorized.rows, config.receiptCharBudget);
        const sources = fitted.map((r) => ({
          url: r.url,
          ...r.title ? { title: r.title } : {},
          ...r.snippet ? { snippet: r.snippet } : {}
        }));
        const truncated = queries.length > 1 || categorized.rows.length > fitted.length;
        const noteBit = result.notes && result.notes.length > 0 ? ` Notes: ${result.notes.join("; ")}.` : "";
        const content = queries.length > 1 ? `Used queries[0] only (${queries.length} supplied). Engine=${result.engine}; categorizer=${categorized.categorizer}.${noteBit}` : `Engine=${result.engine}; categorizer=${categorized.categorizer}.${noteBit}`;
        return { content, sources, truncated };
      } catch (error) {
        return {
          sources: [],
          truncated: false,
          content: `search_failed: ${error instanceof Error ? error.message : String(error)}`
        };
      }
    }
  });
}

// src/host/index.ts
var name = PLUGIN;
var inject = ["tools"];
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function toolAlreadyRegistered(ctx, toolName) {
  try {
    const tools = ctx.tools;
    return typeof tools?.get === "function" && !!tools.get(toolName);
  } catch {
    return false;
  }
}
function aliasWebSearchEnabled() {
  const v = (process.env.ALIAS_WEB_SEARCH ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}
function apply(ctx) {
  if (!toolAlreadyRegistered(ctx, "discovery_search")) {
    try {
      const disposeTools = registerDiscoveryTools(ctx);
      ctx.effect(() => disposeTools, "web-discovery: tools");
    } catch (error) {
      ctx.logger?.(PLUGIN).warn("tool registration failed (continuing without it): %s", errorMessage(error));
    }
  }
  if (aliasWebSearchEnabled() && !toolAlreadyRegistered(ctx, "web_search")) {
    try {
      const disposeAlias = registerWebSearchAlias(ctx);
      ctx.effect(() => disposeAlias, "web-discovery: web_search alias");
    } catch (error) {
      ctx.logger?.(PLUGIN).warn("web_search alias registration failed: %s", errorMessage(error));
    }
  }
}
export {
  PLUGIN,
  VERSION,
  apply,
  createDiscoveryPort,
  inject,
  name,
  registerDiscoveryTools,
  registerWebSearchAlias
};
//# sourceMappingURL=index.js.map
