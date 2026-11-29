# `dsh-regisseur` — Specification (`v0.1.0`)

Decision-complete implementation spec for **`dsh-regisseur` (`v0.1.0`)** in The Ivory Tower studio stack (Target: **Lane 1 Lead + Lane 2**). Every `@deepseek-ai/deepseek-harness` (`dsh` `0.2.2-rc.5`, `9c2670d3bc`), `dsh-galley`, `dsh-plates`, `dsh-fundus`, `dsh-almanac`, and `dsh-ivory-shell` contract required to build, typecheck, test, and verify this package is documented right here, in `agent/DSH_PLUGIN_CONTRACT.md`, and in `agent/STUDIO_CONTRACTS.d.ts` — **do not grep or read `../` sibling repositories**.

---

## 1. Purpose & Strict Brick Boundaries

In a multi-organ co-authoring studio, two opposite failure modes ruin the experience:
1. **Unchecked Tool Churn & KV-Cache Thrashing:** Without posture guards, models prematurely fire 8 worksheet/SVG tool calls when the author only wanted to brainstorm, or overwrite `.dsh/*` internal JSON stores via `tool-fs`, while naive dynamic `tools[]` swapping invalidates 100% of the Token-0 KV prefix cache on every turn.
2. **The `eris` State-Machine Swamp:** Overly rigid 4-state gateways force multi-concern human prompts (*"Check bread prices from 1923 and update Task 2"*) into bureaucratic gear-switching loops or hidden extra LLM classifier calls.

`dsh-regisseur` solves both cleanly as a **cache-safe, low-friction Single-Agent Studio Orchestrator**:

1. **Pure-TypeScript Okapi BM25 Tail Tool Gateway (`studio_find_tool` + `studio_call_tool`):**
   - Discovers `StudioTailToolProvider` descriptors inward from optional peers (`ctx.plates`, `ctx.fundus`, `ctx.almanac`, plus `ctx.regisseur.registerTailProvider`) in `< 0.2 ms` using weighted Okapi BM25 (`k1 = 1.2, b = 0.75`).
   - **Zero `argsJson` Double-Escaping:** `studio_call_tool` accepts **`args: { type: 'object', additionalProperties: true }`** directly as a normal JSON object (with optional `argsJson?: string` fallback), validates `args` deterministically against the target tool's closed `StudioTailToolSchema`, and records hit/latency telemetry (`/api/regisseur/metrics`) for empirical benchmarking.
2. **Three Fluid Postures × Authority Bit (`mode: 'plan' | 'build' | 'review'` × `lockedBy: 'auto' | 'human'`):**
   - Starts every new session in **`mode: 'build', lockedBy: 'auto'`** — **100% free agentic flow** across search, planning, plates, and Galley blocks with zero state-switching ceremony.
   - **Visible Agent Self-Shift (`lockedBy === 'auto'`):** When the user asks in natural language to brainstorm first or critique without editing, the agent shifts `mode` via `studio_brief` (`0 ms`, zero extra classifier LLM calls), lighting up the composer pill (`◐ Plan · Auto` / `🔍 Review · Auto`).
   - **Unbreakable Human Pin (`lockedBy === 'human'`):** Clicking the UI Mode Pill pins `🔒 Plan` or `🔒 Review`; `studio_brief` deterministically refuses agent mode escapes until the human switches back to `Build` or unlocks `Auto`.
   - **Hard `.dsh/*` Store Shield (`ctx.tools.guard`):** Unconditionally denies `write` / `edit` calls targeting `/.dsh/galley/`, `/.dsh/plates/`, or `/.dsh/regisseur/` across all modes.
3. **Housekeeping-First `StudioBrief` & Federated Sweep (`<cwd>/.dsh/regisseur/state.json`):**
   - Stores per-session posture and compaction-proof `StudioBrief` notes (`goal`, `audience`, `constraints`, `decisions`, `pinnedRefs`, `openQuestions`) in **one bounded file per Course** (`maxSessions = 30` LRU — zero orphan per-session JSON files!).
   - Provides `registerHousekeeper(id, fn)` and `sweep(cwd, opts)` on `ctx.regisseur` (auto-wiring `plates.runHousekeeping` and its own LRU prune).
4. **KV-Cache-Safe `agent/pre-step` Compass & Bounded `agent/turn-stopping` Gate (`maxRepairsPerTurn = 1`):**
   - Splices a `≤ 110`-token Turn-1 Desk Ritual once at session start and **`0` messages** when `(mode, briefRev)` is unchanged (never duplicating `dsh-galley`'s block outlines).
   - Observes `galley_open` / `galley_edit_block` receipts via `tools/result`; **only on turns that actually mutated a Galley packet** (`touchedInTurn`), checks for sheet page overflow, `stale` `dependsOn` blocks, or `severity === 'error'` preflight warnings — steering at most **1** self-repair step before holding the packet in `🔒 Review`.
5. **Compact Composer Mode Pill (`src/client/`):**
   - Mounts a 24px `Plan · Build · Review` (`Auto` / `🔒`) pill bar in `conversation.input.dock` (`order: -5`, EN/DE via `ctx.locale`, disabled when `isTurnBusy === true`).

---

## 2. Exact Verified Upstream `dsh` (`0.2.2-rc.5`) & Sibling Contracts

### 2.1 Critical `dsh` Host Contracts (Verified Against `9c2670d3bc` — Do Not Guess!)
1. **Cordis Proxy & `ctx.effect` Trap:**
   - Top-level `export const inject: string[] = []` in `src/host/index.ts`. Attach `tools`, `webServer`, `galley`, `plates`, `fundus`, `almanac`, and `ivoryShell` via `ctx.inject(['...'], ...)` (with safe `try { ctx.get?.('...') } catch {}` fallback for minimal test harnesses).
   - `ctx.effect(fn)` runs `fn()` **immediately** on mount and uses its return value as teardown: `const unreg = ...; inner.effect(() => unreg, 'regisseur: ...')`.
2. **Real Root JSON Schema on `ctx.tools.register` (`packages/core/tools/src/index.ts:128-152`):**
   - `parameters` goes **raw onto the LLM wire** — NEVER pass `{ query: { type: 'string', required: true } }` shorthands! Always pass `{ type: 'object', additionalProperties: false, properties: { ... }, required: [...] }`.
   - `output` is **validated at registration** by `assertSupportedJsonSchema(output.schema)`, which **rejects** `minimum`/`maximum` keywords! Always use:
     ```ts
     output: {
       schema: { type: 'object' },
       render: (_args: unknown, value: unknown) => [
         { type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) },
       ],
     }
     ```
3. **`ctx.tools.guard(exec)` Exact Signature (`packages/core/tools/src/contracts.ts:175-203, 410`):**
   - **CRITICAL:** Parsed tool arguments live on **`exec.arguments`** (NOT `exec.args`!):
     ```ts
     export interface GuardExecLike {
       readonly name: string
       readonly arguments: unknown
       readonly agent?: {
         readonly session?: {
           readonly id?: string
           readonly header?: { readonly id?: string; readonly cwd?: string }
         }
       }
     }
     ```
   - Synchronous return: `undefined` allows; non-empty `string` (or `{ reason: string, info?: { name: string, code: string } }`) denies before `execute()` runs.
   - **Preset Child-Scope Rule:** Because `preset-studio` mounts inside a child scope over the host, `ctx.tools.guard(...)` registered on root `ctx.tools` automatically protects inherited Preset sessions (`this.guards.chainLayers(scope)`).
4. **Scoped Agent Events (`{ global: true }` Required on Root Listeners!):**
   - `agent/pre-step`, `tools/result`, and `agent/turn-stopping` use `@deepseek-ai/dsh-scope` filtering when fired inside an isolated preset scope (`preset-studio`). Register root listeners with **`{ global: true }`** as the 3rd argument (`ctx.on('...', handler, { global: true })`, falling back to 2-arg `ctx.on('...', handler)` if mock `ctx.on` in unit tests ignores extra args):
     - **`'agent/pre-step'` (waterfall):**
       `async (payload: { agent?: AgentLike; messages?: unknown[]; turn: number; step: number }, next: () => Promise<{ kind: string; messages?: unknown[] }>) => ...`
       Always `const decision = await next(); if (decision.kind !== 'enter') return decision`. Splice deep-frozen `UserMessage` at `[...(decision.messages ?? []), msg]`.
     - **`'tools/result'` (emit, synchronous):**
       `(exec: GuardExecLike, result: { readonly isError: boolean; readonly value?: unknown }) => void`
     - **`'agent/turn-stopping'` (serial async):**
       `async (payload: { agent: AgentLike & { steer: (msg: unknown) => void }; turn: number; signal: AbortSignal }) => Promise<void> | void`
5. **Canonical Frozen `UserMessage` Shape (for `agent/pre-step` & `agent.steer`):**
   ```ts
   function buildRegisseurUserMessage(
     text: string,
     meta: { form: 'compass' | 'repair-steer'; mode: RegisseurMode; briefRev: number; turn?: number },
   ) {
     return deepFreeze({
       id: randomUUID(),
       role: 'user' as const,
       timestamp: Date.now(),
       content: [{ type: 'text' as const, text }],
       source: {
         kind: 'dsh-regisseur' as const,
         version: 1 as const,
         ...meta,
       },
     })
   }
   ```

---

## 3. Core Architecture & Deterministic Algorithms (`src/core/`)

### 3.1 Configuration (`RegisseurConfig` in `src/core/config.ts`)
```ts
export type RegisseurMode = 'plan' | 'build' | 'review'
export type RegisseurLock = 'auto' | 'human'

export interface RegisseurConfig {
  /** Enable orchestrator hooks & tools. Default: `true`. */
  readonly enabled?: boolean
  /** Default mode for new uninitialized sessions. Default: `'build'`. */
  readonly defaultMode?: RegisseurMode
  /** Max session records retained per Course `state.json` (`5..200`). Default: `30`. */
  readonly maxSessions?: number
  /** Max automatic `agent/turn-stopping` repair steers per `(sessionId, turn)` (`0..2`). Default: `1`. */
  readonly maxRepairsPerTurn?: number
  /** Inject Turn-1 orientation Desk Card on session start. Default: `true`. */
  readonly deskRitual?: boolean
}
```
- `resolveRegisseurConfig(rawConfig)`: rejects non-plain-objects, unknown keys (`Error('RegisseurConfig: unknown key "..."')`), non-boolean booleans, and out-of-range integers.

### 3.2 Weighted Okapi BM25 Engine (`src/core/bm25.ts`)
Indexes `StudioTailToolDescriptor` records from all attached providers:
- **Tokenizer (`tokenizeBm25(text: string): string[]`):**
  - Lowercases, preserves German umlauts (`äöüß`), splits on `/[^a-z0-9äöüß]+/g`, drops single-char noise tokens (`len < 2`).
  - Also emits compound-stem splits on snake_case/hyphenated tool names (`plates_timeline` → `['plates', 'timeline', 'plates_timeline']`).
  - Built-in bilingual query synonym expansion (`zeitleiste|zeitstrahl -> timeline`, `diagramm|balken -> chart`, `schema|fluss -> flow`, `zuordnung|übung -> exercise`, `quelle|archiv -> fundus`, `reihe|ferien|stundenplan -> almanac`) so German prompts hit English tool descriptors at `1.0` recall!
- **Field-Weighted Document Bag (`k1 = 1.2, b = 0.75`):**
  - Construct pseudo-document per descriptor by repeating tokens with integer field weights:
    - `name` tokens × `3`
    - `searchTerms` tokens × `3`
    - `category` tokens × `2`
    - `owner` + `description` tokens × `1`
  - Standard Okapi IDF: `idf(t) = Math.log(1 + (N - df(t) + 0.5) / (df(t) + 0.5))`.
  - Score: sum over unique query tokens `q` of `idf(q) * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (dl / avgdl))))`.
- **Empty / Wildcard Query (`query.trim() === '' || query.trim() === '*'`):**
  - Returns all indexed tools sorted by `(category, name)` with compact `{ name, owner, category, description }` summaries (omitting full `parametersSchema` only when listing `> 12` tools on `*`; when `<= 12` tools or on keyword search `limit = 5`, include `parametersSchema` directly so the LLM can call `studio_call_tool` on the very next step!).

### 3.3 Closed `StudioTailToolSchema` Validator (`src/core/validator.ts`)
`validateTailToolArgs(schema: StudioTailToolSchema, rawArgs: unknown, rawArgsJson?: unknown)`:
1. Resolve candidate object:
   - If `rawArgs` is a plain object (`typeof rawArgs === 'object' && rawArgs !== null && !Array.isArray(rawArgs)`), use `rawArgs`.
   - Else if `typeof rawArgsJson === 'string' && rawArgsJson.trim() !== ''`, `JSON.parse(rawArgsJson)` (returning `REGISSEUR_INVALID_ARGS_JSON` on parse error).
   - Else if `rawArgs === undefined && schema.required.length === 0`, use `{}`.
   - Else return `{ ok: false, code: 'REGISSEUR_INVALID_TOOL_ARGS', violations: ['Expected args object'], expectedSchema: schema }`.
2. Validate against `StudioTailToolSchema`:
   - Reject any key not in `schema.properties` (`additionalProperties: false` → `'Unknown property "foo"; allowed: ...'`).
   - Check every key in `schema.required` is present (`!== undefined && !== null`).
   - Check each present property's `type` (`'string'`, `'number'` finite, `'integer'` `Number.isInteger`, `'boolean'`, `'array'` with element checks against `prop.items`), `enum`, `minimum`, and `maximum`.
3. Return `{ ok: true, value: Record<string, unknown> }` or `{ ok: false, code: 'REGISSEUR_INVALID_TOOL_ARGS', message, violations: string[], expectedSchema: schema }`.

### 3.4 Posture Matrix, `.dsh/*` Shield & Bounded `RegisseurStore` (`src/core/policy.ts` & `src/core/store.ts`)

#### 1. `.dsh/*` Internal Store Shield (`checkFilesystemGuard`):
- Applies when `toolName === 'write' || toolName === 'edit' || toolName === 'apply_patch'`.
- Extract candidate path from `args.file_path ?? args.path ?? args.filePath`.
- Normalize slashes (`\` → `/`) and resolve against `sessionCwd` when relative.
- If the normalized path contains `'/.dsh/galley/'`, `'/.dsh/plates/'`, `'/.dsh/regisseur/'`, or ends with `'/.dsh/galley' | '/.dsh/plates' | '/.dsh/regisseur'`, return:
  `"Direct file writes under .dsh/{galley,plates,regisseur} are forbidden; use dedicated studio tools (galley_edit_block, studio_call_tool, studio_brief) instead."`

#### 2. 3-Posture Permission Matrix (`checkModeGuard` & `checkTailCategoryGuard`):
| Posture (`mode`) | Direct `ctx.tools` Denied | `StudioToolCategory` Denied in `studio_call_tool` | Denial Guidance Returned to Model |
|---|---|---|---|
| **`plan`** | `galley_open`, `galley_edit_block`, `galley_annotate`, `galley_export` | `'plates'` | `"Session is in Plan mode: capture outline/decisions via studio_brief (or search sources). Switch to Build mode when ready to author blocks or plates."` |
| **`build`** *(Default)* | *(none)* | *(none)* | *(all allowed)* |
| **`review`** | `galley_open`, `galley_edit_block` | `'plates'`, `'archive-intake'`, `'archive-admin'`, `'planning'` | `"Session is in Review mode: read blocks with galley_read_block and attach margin notes via galley_annotate instead of modifying content."` |

*(Note: `galley_status`, `galley_read_block`, `fundus_search`, `fundus_read`, `discovery_search`, `mission_*`, `studio_find_tool`, and `studio_brief` are **always allowed** in all 3 modes!)*

#### 3. Single-File Bounded Store (`<cwd>/.dsh/regisseur/state.json` in `src/core/store.ts`):
```ts
export interface StudioBrief {
  readonly goal: string
  readonly audience: string
  readonly constraints: readonly string[]
  readonly decisions: readonly string[]
  readonly pinnedRefs: readonly string[]
  readonly openQuestions: readonly string[]
}

export interface SessionRegisseurRecord {
  readonly sessionId: string
  readonly mode: RegisseurMode
  readonly lockedBy: RegisseurLock
  readonly briefRev: number
  readonly brief: StudioBrief
  readonly createdAt: string
  readonly updatedAt: string
}
```
- **Zero-Orphan LRU Rule:** Whenever `<cwd>/.dsh/regisseur/state.json` is written (atomic `tmp` + `fsyncSync` + `renameSync`), if `Object.keys(sessions).length > config.maxSessions` (`30`), evict oldest sessions by `updatedAt` ascending (never evicting the currently mutated `sessionId`).
- **Mode Authority Rule (`setMode(sessionId, mode, actor: 'human' | 'agent')`):**
  - If `actor === 'human'`: sets `mode` and sets `lockedBy = (mode === 'build' ? 'auto' : 'human')` (or explicit `lock?: 'auto' | 'human'` override from UI pill so human can also click `Unlock Auto`!).
  - If `actor === 'agent'`:
    - If `current.lockedBy === 'human'`, refuses without mutating and returns `{ ok: false, code: 'REGISSEUR_MODE_LOCKED_BY_HUMAN', mode: current.mode, message: \`Mode is pinned to "\${current.mode}" by the user; ask the user to switch the Mode Pill when ready.\` }`.
    - Otherwise (`lockedBy === 'auto'`), updates `mode` keeping `lockedBy: 'auto'` and returns `{ ok: true, mode, lockedBy: 'auto' }`.

---

## 4. Host Service (`ctx.regisseur`), Tools, Lifecycle Hooks & HTTP API (`src/host/`)

### 4.1 The 3 Model Tools Registered on `ctx.tools`
All 3 use strict root JSON Schema (`type: 'object'`, `additionalProperties: false`) and `output: { schema: { type: 'object' }, render: renderJson }`:

1. **`studio_find_tool`:**
   - `description`: `'Search specialized Studio capabilities (SVG timelines/charts/flows/exercises, archive ingestion, unit planning) via BM25. Pass "*" to list all available tools.'`
   - `parameters`: `{ type: 'object', additionalProperties: false, properties: { query: { type: 'string', description: 'Keywords (e.g. "timeline", "bar chart", "import mission") or "*" for all' }, category: { type: 'string', enum: ['all', 'plates', 'archive-intake', 'archive-admin', 'planning', 'review'] }, limit: { type: 'integer', description: 'Max hits 1..15 (default 5)' } }, required: ['query'] }`
2. **`studio_call_tool`:**
   - `description`: `'Invoke a Studio tool discovered via studio_find_tool, passing its parameters as a normal JSON object in `args`.'`
   - `parameters`: `{ type: 'object', additionalProperties: false, properties: { name: { type: 'string', description: 'Exact snake_case tool name from studio_find_tool (e.g. "plates_timeline", "fundus_import_mission")' }, args: { type: 'object', additionalProperties: true, description: 'Tool arguments matching its parametersSchema' }, argsJson: { type: 'string', description: 'Optional JSON-encoded fallback if args object is omitted' } }, required: ['name'] }`
   - Forwards `{ cwd: sessionCwd, sessionId, signal: exec.signal }` to `provider.executeTailTool(name, validatedArgs, execCtx)`.
3. **`studio_brief`:**
   - `description`: `'Read or update this session’s compaction-proof Studio Brief (goal, audience, constraints, decisions, pinned source/plate IDs, open questions) or shift posture when unlocked.'`
   - `parameters`: `{ type: 'object', additionalProperties: false, properties: { op: { type: 'string', enum: ['read', 'update', 'clear', 'set_mode'], description: 'Operation' }, mode: { type: 'string', enum: ['plan', 'build', 'review'], description: 'Optional posture shift (allowed when not pinned by human)' }, goal: { type: 'string' }, audience: { type: 'string' }, constraints: { type: 'array', items: { type: 'string' } }, decisions: { type: 'array', items: { type: 'string' } }, pinnedRefs: { type: 'array', items: { type: 'string' } }, openQuestions: { type: 'array', items: { type: 'string' } } }, required: ['op'] }`

### 4.2 `agent/pre-step` Compass & `agent/turn-stopping` Gate (`src/host/hooks.ts`)
1. **`agent/pre-step` (`MAX_COMPASS_CHARS = 560`, `~135` tokens):**
   - Recover `(lastMode, lastBriefRev, ritualDone)` on first encounter of a resumed `session` by scanning `session.surface?.nodes` backwards for `source?.kind === 'dsh-regisseur'`.
   - **Turn 1 (`!ritualDone`):** Splices one Desk Card:
     `[Studio Compass | Mode: build (auto) | Course: <basename(cwd)> | Fundus: <N> sources | Plates: <M> | Tail tools: <K> via studio_find_tool]` (+ compact `StudioBrief` lines if non-empty).
   - **Subsequent steps:** If `current.mode === lastMode && current.briefRev === lastBriefRev`, splice **`0` messages** (preserving 100% of KV prefix cache!). Only splice a compact delta `UserMessage` when `mode` or `briefRev` changed.
2. **`tools/result` + `agent/turn-stopping` Bounded Repair (`maxRepairsPerTurn = 1`):**
   - On `'tools/result'`: when `exec.name === 'galley_open' || exec.name === 'galley_edit_block'` and `!result.isError`, inspect `result.value` (plain object): if `value.ok === true && typeof value.packetId === 'string'`, record `mutatedInTurn` (when `value.applied !== false` or `exec.name === 'galley_open'`) and merge `{ rev: value.rev, proofs: value.proofs ?? (value.sheetId && value.proof !== undefined ? { [value.sheetId]: value.proof } : undefined), preflightWarnings: value.preflightWarnings ?? value.preflight }` into `latestReceiptByPacket` for `value.packetId` (preserving cached per-sheet proofs from earlier ops at the same or prior rev for untouched sheets, and updating `latestReceiptByPacket` on `galley_status` / `galley_export`).
   - On `'agent/turn-stopping'` (`{ agent, turn }`):
     1. Check `sessionRecord.mode === 'build'`; if not `'build'`, return `void`.
     2. Check `mutatedInTurn.get(\`${sessionId}:${turn}\`)` (or if turn number wasn't known inside `tools/result`, track per-session `dirtySinceLastTurnStop: string | null`, cleared at the end of `agent/turn-stopping`!). **CRITICAL:** If no Galley mutation happened during this turn (`dirtySinceLastTurnStop === null`), return `void` immediately (never hijack pure Q&A turns!).
     3. Resolve session-pinned `packetId = galley?.getSessionPacketId(cwd, sessionId)` (never workspace-global!). Load `packet = galley.getStore(cwd).load(packetId)`.
     4. Collect red issues synchronously (`0` Typst compiles):
        - Any sheet in cached `proofs` (matching `packet.rev`) where `(overflowLinesOnLastPage ?? 0) > 0`,
        - Any block in `packet.sheets` with truthy `block.stale`,
        - Any item with `severity === 'error'` from `galley.runPreflight?.(packet, cachedProofs, cwd)` (falling back to cached `preflightWarnings` + live `plates?.checkPlatesLayout(packet, cwd)` + live `fundus?.verifyQuote(...)` over blocks/unresolved annotations when `galley.runPreflight` is absent).
     5. If `issues.length === 0`: clear `dirtySinceLastTurnStop`, return `void`.
     6. Key `repairKey = \`${sessionId}:${turn}\``; `used = repairsByTurn.get(repairKey) ?? 0`.
        - If `used < config.maxRepairsPerTurn` (`1`): `repairsByTurn.set(repairKey, used + 1)`, keep `dirtySinceLastTurnStop` cleared unless edited again, and call `agent.steer(buildRegisseurUserMessage(repairPrompt, ...))`!
        - If `used >= config.maxRepairsPerTurn`: call `galley.getStore(cwd).setReviewMode?.(packetId, 'review', 'agent')` to hold changes safely in `🔒 Review`, clear `dirtySinceLastTurnStop`, and return `void`!

### 4.3 `ctx.regisseur` Service & HTTP Routes (`src/host/httpDispatch.ts`)
Provide `ctx.regisseur`:
```ts
export interface RegisseurService {
  registerTailProvider(id: string, provider: StudioTailToolProvider): () => void
  registerHousekeeper(id: string, fn: (cwd: string, opts?: { dryRun?: boolean }) => Promise<Record<string, unknown>> | Record<string, unknown>): () => void
  getSessionState(cwd: string | undefined, sessionId: string): SessionRegisseurRecord
  setSessionMode(cwd: string | undefined, sessionId: string, mode: RegisseurMode, lock?: RegisseurLock): SessionRegisseurRecord
  sweep(cwd: string, opts?: { dryRun?: boolean }): Promise<{ ok: true; results: Record<string, unknown> }>
  getMetrics(): { findCalls: number; callDispatches: number; schemaRejections: number; guardDenials: number; repairSteers: number; avgFindMs: number }
}
```
Register 5 exact HTTP routes on `ctx.webServer` (`application/json; charset=utf-8`, `cache-control: no-store`, max body `64 KiB`):
1. **`GET /api/regisseur/health`** → `{ ok: true, plugin: 'dsh-regisseur', version: '0.1.0', tailToolCount: number, providers: string[] }`
2. **`GET /api/regisseur/state?cwd=<encoded>&sessionId=<id>`** → `{ ok: true, cwd, session: SessionRegisseurRecord, tailToolCount: number }`
3. **`POST /api/regisseur/mode`** (`{ cwd?: string, sessionId: string, mode: 'plan' | 'build' | 'review', lockedBy?: 'auto' | 'human' }`) → Updates mode (`default lockedBy = mode === 'build' ? 'auto' : 'human'`), returns `{ ok: true, session: SessionRegisseurRecord }`.
4. **`POST /api/regisseur/sweep`** (`{ cwd?: string, dryRun?: boolean }`) → Runs federated housekeeping across registered organs + LRU prune, returns `{ ok: true, results }`.
5. **`GET /api/regisseur/metrics`** → Returns live BM25/dispatch/guard/repair counters for telemetry & tech-talk inspection.

---

## 5. Lightweight Composer Mode Pill (`src/client/`)

Keep `src/client/` **crisp, calm, and `<= 190` lines total**:
1. **`package.json` `"dsh"` metadata:**
   ```json
   "dsh": {
     "bundle": { "patch": "./cordis.patch.yml" },
     "client": {
       "platform": "web",
       "inject": [
         "@deepseek-ai/dsh-client-ui-conversation",
         "@deepseek-ai/dsh-client-locale"
       ]
     }
   }
   ```
2. **Client Slot Registration (`src/client/index.tsx`):**
   - `export const name = 'dsh-regisseur'`
   - `export const inject = ['slots']` (read `locale` safely via `try { ctx.get?.('locale') } catch {}`).
   - Mount `<style data-dsh-regisseur>` guarded by `typeof document !== 'undefined'`, disposed via `ctx.effect`.
   - Register `ModePillBar` at top level of `apply(ctx)` on **`conversation.input.dock`** (`{ name: 'conversation.input.dock', id: 'regisseur-mode-pill', order: -5 }`).
3. **`ModePillBar.tsx` Behavior & Standard Slot Hooks:**
   - Uses real `dsh-client-ui-slots` selector hooks (`props.sessionId`, `props.useSessions`, `props.useWorkspaces`, `props.useSessionStatus` — **never** treating hook functions as plain objects, and **never** defaulting `cwd` to `'/'`!).
   - Resolves `isTurnBusy` (`statusMap.get(sessionId)?.running === true || sessions.byId[sessionId]?.running === true`).
   - Renders a sleek horizontal `24px` strip above the composer (`--ivory-paper` / `--ivory-ink` / `--ivory-line`):
     - Three segmented pills: **`Plan`** (`Planen`) · **`Build`** (`Werkstatt`) · **`Review`** (`Lektorat`).
     - Lock badge on the right: **`Auto`** (when `lockedBy === 'auto'`) vs clickable **`🔒 Pinned`** (`🔒 Fixiert`, clicking toggles `lockedBy` back to `'auto'`), plus an optional subtle `📝 Brief` dot when `briefRev > 0` (hover tooltip previews `brief.goal`).
     - Disabled with `opacity: 0.55` while `isTurnBusy === true` so modes never race an in-flight turn.
     - Polls `/api/regisseur/state` on `(cwd, sessionId)` change and when `isTurnBusy` transitions `true → false` (so agent `auto` mode shifts during a turn immediately reflect on the pill!).
4. **Plugin Manager Metadata (`icon.svg` + `locale/{en,de}.json`):**
   - `locale/en.json`: `{ "meta": { "title": "Regisseur studio orchestrator", "description": "Cache-safe posture modes, BM25 tail-tool gateway, compaction-proof brief, and preflight exit gates for DeepSeek Harness." } }`
   - `locale/de.json`: `{ "meta": { "title": "Regisseur Studio-Steuerung", "description": "Cache-sichere Arbeitsmodi, BM25-Werkzeugbrücke, komprimierungsfeste Notiz und Qualitäts-Gates für DeepSeek Harness." } }`

---

## 6. Repository Layout & Offline Build Rules

```text
dsh-regisseur/
├── agent/                        # Gitignored studio-kit symlinks, reviews/, SPEC.md
├── AGENTS.md                     # Gitignored house rules
├── README.md                     # English-first OSS documentation
├── LICENSE                       # MIT
├── icon.svg                      # Minimal conductor baton / compass dial SVG icon (<= 8 KiB)
├── locale/
│   ├── en.json                   # Plugin Manager metadata (English, sentence case)
│   └── de.json                   # Plugin Manager metadata (German)
├── cordis.patch.yml              # Inserts dsh-regisseur
├── package.json                  # v0.1.0; zero runtime deps; exports ., ./core, ./client, ./locale/*.json, ./icon
├── build.mjs                     # buildDshPlugin({ modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }] })
├── tsconfig.json                 # target: es2024, lib: ["ES2024", "DOM", "DOM.Iterable"], jsx: "react-jsx", strict: true, types: ["node"]
├── src/
│   ├── types.d.ts                # Offline ambient types: @deepseek-ai/cordis, react, react/jsx-runtime (DO NOT npm install!)
│   ├── shared/
│   │   ├── types.ts              # RegisseurMode, StudioBrief, StudioTailToolProvider, peer duck-types
│   │   └── i18n.ts               # Complete EN + DE UI strings with 100% key parity
│   ├── core/
│   │   ├── index.ts              # Hermetic barrel (zero @deepseek-ai/* runtime imports -> lib/core.mjs)
│   │   ├── config.ts             # resolveRegisseurConfig
│   │   ├── bm25.ts               # Weighted Okapi BM25 index + snake_case/DE-synonym tokenizer
│   │   ├── validator.ts          # Closed StudioTailToolSchema validator (object args + argsJson fallback)
│   │   ├── store.ts              # Single-file state.json (maxSessions=30 LRU) + federated sweep registry
│   │   └── policy.ts             # .dsh/* path shield, 3-posture matrix, <=135-token compass & repair formatters
│   ├── host/
│   │   ├── index.ts              # Cordis host face: ctx.provide('regisseur'), 3 tools, peer injection, hooks, routes
│   │   ├── hooks.ts              # tools.guard, agent/pre-step, tools/result observer, bounded agent/turn-stopping
│   │   └── httpDispatch.ts       # Pure Node HTTP handler for /api/regisseur/{health,state,mode,sweep,metrics}
│   └── client/
│       ├── index.tsx             # Top-level conversation.input.dock registration + <style data-dsh-regisseur>
│       └── ModePillBar.tsx       # Selector-hook cwd/session/busy resolver + Plan/Build/Review/Lock pill strip
└── test/
    ├── bm25-validator.test.mjs   # Weighted BM25 ranking, DE->EN synonyms, "*" catalog, strict schema repair errors
    ├── store-policy.test.mjs     # 30-session LRU eviction, auto vs human lock authority, .dsh/* path traversal guard
    ├── host-hooks-http.test.mjs  # Valid root JSON schemas, KV-cache 0-msg pre-step, touchedInTurn max=1 steer -> review hold, HTTP routes
    └── client-bundle.test.mjs    # VM-evaluated ModuleLoader CJS bundle, conversation.input.dock registration, selector hooks (never "/")
```

---

## 7. Milestones & Acceptance Gates (Execute Sequentially)

### Milestone `M1` — Hermetic BM25, Schema Validator, Bounded `state.json` Store & Policy Engine
1. Implement `src/shared/{types,i18n}.ts` and `src/core/{config,bm25,validator,store,policy,index}.ts` with **zero `@deepseek-ai/*` runtime imports**.
2. Write `test/{bm25-validator,store-policy}.test.mjs` against `../lib/core.mjs`:
   - **BM25 Precision:** Register realistic `plates_*` (5), `fundus_*` (4), and `almanac_*` (2) descriptors; assert `"timeline"` / `"zeitleiste"` ranks `plates_timeline` #1, `"import web mission"` ranks `fundus_import_mission` #1, `"*"` lists all 11 tools, and search completes in `< 2 ms`.
   - **Schema Validator:** Verify plain object `args` passes, `argsJson` fallback passes, unknown keys fail `additionalProperties: false`, missing `required` or wrong array item types return `REGISSEUR_INVALID_TOOL_ARGS` with exact violation paths.
   - **Authority & Store LRU:** Verify agent `setMode` succeeds when `lockedBy === 'auto'`, is refused with `REGISSEUR_MODE_LOCKED_BY_HUMAN` when `lockedBy === 'human'`, creating `35` sessions evicts oldest `5` down to `maxSessions = 30`, and `checkFilesystemGuard` blocks `write`/`edit` on `/course/.dsh/galley/p-1/packet.json` and `../course/.dsh/plates/index.json` while allowing `/course/notes.md`.
3. **Gate:** `npm run build && npm test` passes in `< 150 ms` with `0` TypeScript errors.

### Milestone `M2` — Cordis Host Face, 3 JSON-Schema Tools, Lifecycle Hooks & HTTP API
1. Implement `src/types.d.ts` and `src/host/{hooks,httpDispatch,index}.ts`:
   - Assert every tool passed to `ctx.tools.register` has root `{ type: 'object', additionalProperties: false, properties, required }` and `output.schema: { type: 'object' }` (zero `minimum`/`maximum` on `output.schema`!).
   - Wire `ctx.tools.guard` reading `exec.arguments`, `agent/pre-step` (`{ global: true }`), `tools/result` (`{ global: true }`), `agent/turn-stopping` (`{ global: true }`), inward `ctx.inject` for `plates`/`fundus`/`almanac`/`galley`, and `/api/regisseur/{health,state,mode,sweep,metrics}`.
2. Write `test/host-hooks-http.test.mjs`:
   - **JSON Schema Wire Gate:** Assert all 3 registered tools (`studio_find_tool`, `studio_call_tool`, `studio_brief`) have valid JSON Schema roots (`parameters.type === 'object'`, `Array.isArray(parameters.required)`).
   - **KV-Cache `agent/pre-step` Law:** Turn 1 injects 1 Desk Card (`<= 560` chars); Steps 2 & 3 with unchanged `(mode, briefRev)` splice **`0` messages**; updating `studio_brief` splices `1` delta; resuming from `session.surface.nodes` splices `0` duplicate messages.
   - **Bounded `agent/turn-stopping` (`touchedInTurn` + `max = 1`):**
     - Pure Q&A turn (no `galley_*` tool executed in turn) → **`0` steers** even if packet has an old warning!
     - Mutating `galley_edit_block` turn leaving `overflowLinesOnLastPage: 3` → **1st** `turn-stopping` calls `agent.steer(...)` once; **2nd** `turn-stopping` in the same turn **does NOT steer**, calls `galleyStore.setReviewMode(packetId, 'review', 'agent')`, and stops cleanly!
   - **HTTP & Teardown:** Verify `/api/regisseur/{health,state,mode,sweep,metrics}` on a real ephemeral `node:http` server (`port: 0`) and clean `ctx.effect` disposal on unload.
3. **Gate:** `npm run build && npm test` green; `node -e "import('./lib/index.js').then(m => console.log(Object.keys(m)))"` succeeds in plain Node.

### Milestone `M3` — Composer Mode Pill (`conversation.input.dock`), Metadata & `:3090` Verification
1. Update `tsconfig.json` (`"lib": ["ES2024", "DOM", "DOM.Iterable"]`, `"jsx": "react-jsx"`) and `package.json` (`"version": "0.1.0"`, `"exports"` adding `"./locale/*.json"` and `"./icon"`, `"files": ["lib", "cordis.patch.yml", "locale/*.json", "icon.svg", "README.md", "LICENSE"]`, `"dsh.client.inject"`).
2. Add `icon.svg`, `locale/en.json`, `locale/de.json`, and comprehensive `README.md`.
3. Implement `src/client/{ModePillBar,index}.tsx` (`<= 190` lines, inline `<style data-dsh-regisseur>`, zero `.css` sidecar).
4. Write `test/client-bundle.test.mjs` evaluating `lib/client.js` inside `node:vm`:
   - Verify `window.__ModuleLoader__.load({ id: "dsh-regisseur"`, zero `lib/client.css`, only `PLATFORM_EXTERNALS` required, top-level registration on `conversation.input.dock` (`order: -5`), clean `ctx.effect` teardown, and selector-hook `cwd`/`sessionId`/`isTurnBusy` resolution (**never** defaulting `cwd` to `'/'`).
5. Run air-gapped `:3090` config composition check (never touching `:3080`, `:8080`, `:11434`, or `~/.dsh`):
   ```sh
   ./agent/scripts/boot-3090.sh --dump-config
   ```
6. **Final Gate:** `npm run prepublishOnly` (`npm run build && npm test`) 100% green, `git status` clean of untracked temp artifacts.
