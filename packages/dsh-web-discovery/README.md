# dsh-web-discovery

**URL supply is the scarce resource.** That is the conclusion of this project!!!

Discovery companion for **[`dsh-web-missions`](https://github.com/janpauldahlke/dsh-web-missions)**
(npm: `dsh-web-missions`). Happy-path opener for web research missions:
the model gets candidate URLs from search engines behind a DiscoveryPort —
the mission core only sees **URLs in / URLs out**.

**Cordis cut:** sibling Loader plugin in the same profile as missions — not an
npm dependency of missions. Seam = `discovery_search` on the tools face +
one-way `discovery.json`. Publish/curate this package on npm and enable both
bundles side by side.

Three engines, all optional (D-M7.2 / P_08):

| Engine | Transport | Config |
| --- | --- | --- |
| **Serper.dev** | HTTP JSON — `POST https://google.serper.dev/search` → `organic[{title,link,snippet}]` | `SERPER_API_KEY` in profile/process env (`~/.dsh/.env`); optional cwd `serperApiKey` override; optional `serperEndpoint` / `SERPER_ENDPOINT` |
| **`browser39 search`** | CLI — npm `@aquintanar/browser39@2.0.0` `bin.js` (not PATH cargo) | `browser39Bin` / `BROWSER39_BIN` (default auto) |
| **SearXNG** | HTTP JSON — `GET {endpoint}/search?q=…&format=json` → `results[{url,title,content}]` | `searxngEndpoint` / `SEARXNG_ENDPOINT` (default `http://127.0.0.1:8888/searxng` — not :8080, that port is llama) |

**Missing discovery is a supported state** (D-M7.3): no Serper key + no SearXNG
+ no browser39 → the tool returns `no_engine` and the mission core degrades
to fixtures / human-supplied URLs. No DIY SERP scraping in our code (Eris
scar, D4). Serper credits are scarce — hermetic tests never call the live API.

## The one tool

```
discovery_search { query, engine?, limit?, mission_id?, cwd? }
  → { v:1, ok:true, query, engine, count, dropped, categorizer,
      urls: [{ i, url, host, title?, snippet?, flags, label }],
      notes?: ["serper: …"],   // prior engine failures on auto fall-through
      recorded?: "<mission_id>/discovery.json" }
  | { v:1, ok:false, error: "no_engine: …" | "search_failed: …" | "budget_exhausted: …" | … }
```

- `engine` pins `serper`, `browser39`, or `searxng`; omitted = auto
  (**serper → browser39 → searxng** — first engine that answers wins;
  earlier failures stay in `notes`). Wall-clock budget 45s (`budget_exhausted`).
- `limit` default **5** (clamped 1..50).
- With `mission_id`, lean hits are recorded into
  `<cwd>/.dsh/web-missions/<mission_id>/discovery.json` (one-way bridge:
  companion writes, the core surfaces it on `mission_status`). Discovered
  URLs are **not ledger rows** (D-M7.4) — they become rows only when the
  core fetches them, through the allowlist gate.

### Programmatic port (tests / non-Cordis)

```js
import { createDiscoveryPort } from 'dsh-web-discovery/discovery'
const port = createDiscoveryPort(cwd)
const hits = await port.search('query', { engine: 'auto' /* or pin */, limit: 5 })
```

Export for hermetic tests and non-Cordis callers. Under Cordis, the live
contract is the **sibling plugin** (`discovery_search` + `discovery.json`), not
missions importing this package. The agent still invokes `discovery_search` as
the first tool (no auto-search on `mission_start`).

## Config (per cwd, at tool-call time)

`<cwd>/.dsh/web-discovery/config.json` (optional; corrupt = fail loud).

| Knob | Default | Env |
| --- | --- | --- |
| `serperApiKey` | `""` | optional cwd override; prefer **`SERPER_API_KEY`** in `~/.dsh/.env` (profile — all plugins see it) |
| `serperEndpoint` | `https://google.serper.dev/search` | `SERPER_ENDPOINT` |
| `searxngEndpoint` | `http://127.0.0.1:8888/searxng` | `SEARXNG_ENDPOINT` |
| `browser39Bin` | `browser39` (npm resolve) | `BROWSER39_BIN` |
| `receiptCharBudget` | `6000` | `RECEIPT_CHAR_BUDGET` |
| `categorizerEndpoint` | `""` (off) | `CATEGORIZER_ENDPOINT` |
| `categorizerModel` | `local-categorizer` | `CATEGORIZER_MODEL` |
| `categorizerApiKeyEnv` | `""` | `CATEGORIZER_API_KEY_ENV` |
| `categorizerTimeoutMs` | `5000` | `CATEGORIZER_TIMEOUT_MS` |
| `aliasWebSearch` | `false` | `ALIAS_WEB_SEARCH` |

Empty string on an engine knob disables that engine. Put the Serper key in
**`~/.dsh/.env`** as `SERPER_API_KEY=…` (DSH `loadLayeredEnv` — shared by every
plugin in the profile). Never commit or log a real key; do not put it in a
workspace repo.

## LLM categorizer (opt-in, P_04)

Off unless `categorizerEndpoint` is set. OpenAI-compatible chat completions;
labels override heuristics; flags stay heuristic. Failures never fail the
search (`categorizer: "heuristic (llm unavailable)"`).

- Localhost endpoint → `llm-local`; anything else → `llm-remote`.
- **Remote endpoints break local-first / ISO** — only use if you accept query
  titles/snippets leaving the box to that host.
- Local recipe: a 1–2B Q4 model on **llama.cpp CPU** on its **own port** (not
  `:8080` — that is the 27B coding model). Measure p90 while the big model runs;
  kill if >5s average or &lt;15% gain (DECISIONS §9).

## Optional `web_search` alias (P_07)

Set `ALIAS_WEB_SEARCH=1` **and** disable the stock DSH web-search plugin so
names do not collide. Shape: `{ queries: string[] }` →
`{ content?, sources:[{url,title?,snippet?}], truncated }`. Thin wrapper over
the same core; v0 uses `queries[0]` only. Rollback = unset the env / re-enable
stock plugin.

## SearXNG (optional Docker)

```bash
# Operator-owned — no install script in this repo (DECISIONS §8 #7).
# Critical: enable JSON format or /search?format=json returns 403.
docker run -d --name searxng -p 8888:8080 \
  -e SEARXNG_SECRET="$(openssl rand -hex 16)" \
  -v "$PWD/searxng:/etc/searxng" \
  searxng/searxng:latest
# In settings.yml: search.formats: [html, json]
```

Queries still leave the box through upstream engines (Serper → Google; or
DDG/Google/Bing via SearXNG / browser39). The no-cloud-LLM claim is about the
agent loop, not SERP egress.

## Egress note (S6)

Serper / SearXNG / browser39 still egress to upstream engines. The allowlist
covers **fetch** only — discovery results are candidates, gated when fetched.

## Build / test

```
npm run build   # lib/index.js (host) + lib/discovery.mjs (core) + lib/client.js (no-op)
npm test        # hermetic smoke (stub Serper + stub SearXNG + fake browser39; no live Serper)
```
