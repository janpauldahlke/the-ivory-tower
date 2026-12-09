# dsh-regisseur

> **Version:** `0.1.3` — Cache-safe single-agent Studio orchestrator for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite.

`dsh-regisseur` coordinates Studio posture modes (`Plan · Build · Review`), a sub-millisecond **Okapi BM25 Tail Tool Gateway**, a compaction-proof **Studio Brief**, a `.dsh/*` internal store shield, and a bounded **Preflight Self-Repair Exit Gate** — without ever mutating token-`0` system prompts or invalidating KV prefix caches.

---

## Core Capabilities

1. **Weighted Okapi BM25 Tail Tool Gateway (`studio_find_tool` + `studio_call_tool`):**
   - Indexes `StudioTailToolProvider` descriptors inward from optional Studio peers (`ctx.plates`, `ctx.fundus`, `ctx.almanac`, and `ctx.regisseur.registerTailProvider`) in `< 0.2 ms` (`k1 = 1.2, b = 0.75`, snake_case compound splitting, German umlaut preservation, and DE→EN synonym expansion).
   - **Zero `argsJson` Double-Escaping:** `studio_call_tool` accepts a normal `args` JSON object directly (with `argsJson` string fallback) and validates arguments against the target tool's closed `StudioTailToolSchema` before dispatch.
2. **Fluid 3-Posture Matrix × Lock Authority (`plan | build | review` × `auto | human`):**
   - New sessions start in **`build` (`auto`)** — 100% open co-authoring flow across search, plates, and Galley blocks.
   - When `lockedBy === 'auto'`, the agent can shift posture via `studio_brief` when asked to brainstorm first (`plan`) or review without modifying blocks (`review`).
   - Clicking `Plan` or `Review` in the Composer Mode Pill pins `🔒 Pinned` (`lockedBy === 'human'`), deterministically refusing agent mode escapes until unlocked.
   - **Hard `.dsh/*` Store Shield (`ctx.tools.guard`):** Unconditionally denies direct `write` / `edit` / `apply_patch` calls targeting `.dsh/{galley,plates,regisseur}` across all modes.
3. **Compaction-Proof `StudioBrief` & Federated Housekeeping (`<cwd>/.dsh/regisseur/state.json`):**
   - Retains per-session posture and structured notes (`goal`, `audience`, `constraints`, `decisions`, `pinnedRefs`, `openQuestions`) in a single atomic file per Course (`maxSessions = 30` LRU — zero orphan session files).
   - Exposes `ctx.regisseur.registerHousekeeper(id, fn)` and `ctx.regisseur.sweep(cwd, { dryRun })`.
4. **KV-Cache-Safe Compass (`agent/pre-step`) & Bounded Self-Repair (`agent/turn-stopping`):**
   - Splices one compact Turn-1 Desk Card (`<= 560` chars) and **`0` messages** whenever `(mode, briefRev)` is unchanged, recovering prior state across restarts from `session.surface.nodes`.
   - On `build` turns that mutated a Galley packet (`touchedInTurn`), checks for page overflow, stale `dependsOn` blocks, and `severity === 'error'` preflight diagnostics — steering at most **`maxRepairsPerTurn = 1`** repair step before holding the packet safely in `🔒 Review`.
5. **Lightweight Composer Mode Pill (`conversation.input.dock`, `order: -5`):**
   - Sleek `24px` bilingual (`EN` / `DE`) segmented strip above the composer with turn-busy lock and `🔒 Pinned` ↔ `Auto` toggle.

---

## HTTP API (`/api/regisseur/*`)

| Method & Path | Description |
|---|---|
| `GET /api/regisseur/health` | Health probe, version, indexed tail-tool count, and active provider IDs |
| `GET /api/regisseur/state?cwd=...&sessionId=...` | Session posture, lock authority, and `StudioBrief` snapshot |
| `POST /api/regisseur/mode` | Update session `mode` (`plan \| build \| review`) and optional `lockedBy` (`auto \| human`) |
| `POST /api/regisseur/sweep` | Execute federated Course housekeeping (`{ cwd?, dryRun? }`) |
| `GET /api/regisseur/metrics` | Live BM25 latency, dispatch, schema-rejection, guard-denial, and repair counters |

---

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
