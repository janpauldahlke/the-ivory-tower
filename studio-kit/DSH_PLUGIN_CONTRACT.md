# DeepSeek Harness (`dsh`) Out-of-Tree Plugin Contract

**Pinned & Verified Upstream Target:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`, `2026-11-18`).

Self-contained reference for all Ivory Tower `dsh-*` plugins. **Do not grep `../` sibling repos** — everything needed to build, typecheck, register tools/routes/slots, and test a dual-face `dsh` plugin is documented below.

---

## 1. Dual-Face Build (`dsh-build-tools`)

Every plugin ships one `build.mjs`:
```js
import { buildDshPlugin } from 'dsh-build-tools'

await buildDshPlugin({
  // Export pure-Node logic without @deepseek-ai/* externals for fast `node --test`:
  modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }],
})
```
- `src/host/index.ts` → `lib/index.js` (ESM, Node `es2024`, `@deepseek-ai/*` external).
- `src/client/index.ts` (or `.tsx`) → `lib/client.js` (CJS, browser `es2022`, wrapped in `window.__ModuleLoader__.load({ id, factory })`). Host-only plugins still ship a minimal no-op `src/client/index.ts` (`export const name = '...'; export const inject: string[] = []; export function apply(): void {}`).

### CRITICAL Rule #1: NEVER Value-Import `@deepseek-ai/*` on the Host Face Unless Guaranteed in Runtime Resolution
- Use `import type { Context } from '@deepseek-ai/cordis'` (erased by esbuild at build time) backed by local ambient declarations in `src/types.d.ts`.
- Never construct messages or tools via runtime value helpers from unresolvable internal packages when plain frozen objects / `ctx.tools.register(...)` work directly.

### CRITICAL Rule #2: `ctx.effect` Disposer Return Trap
In Cordis, the callback passed to `ctx.effect(fn, label)` runs **immediately on mount**, and **its return value is the teardown disposer**:
```ts
// CORRECT — registers route now, unregisters on plugin unload/HMR:
const unregister = ctx.webServer.register({ kind: 'exact', path: '/api/foo', handler })
ctx.effect(() => unregister, 'plugin: /api/foo')

// WRONG BUG — immediately disposes on startup!
// ctx.effect(() => { unregister() }, 'plugin: /api/foo')
```

---

## 2. Cordis Service Provision & Injection (`ctx.provide` / `ctx.inject`)

### Providing a service (e.g. `ctx.fundus`, `ctx.galley`):
```ts
export const name = 'dsh-fundus'
export const inject = ['tools']

export function apply(ctx: Context): void {
  const svc = createFundusService()
  if (typeof ctx.provide === 'function') {
    const withdraw = ctx.provide('fundus', svc)
    if (typeof withdraw === 'function') ctx.effect(() => withdraw, 'fundus: service')
  } else {
    ;(ctx as Record<string, unknown>).fundus = svc
  }
}
```

### Consuming an optional peer service (acyclic leaf attachment):
```ts
ctx.inject(['galley'], (innerCtx) => {
  const galley = innerCtx.galley as GalleyService | undefined
  if (!galley) return
  const dispose = galley.registerPreflight('fundus-quotes', checkQuotes)
  innerCtx.effect(() => dispose, 'fundus: galley quote preflight')
})
```

---

## 3. Registering Model Tools (`ctx.tools.register`)

- **CRITICAL JSON SCHEMA RULE:** `ctx.tools.register` passes `parameters` **raw onto the LLM wire** (unlike internal `defineTool`, it does **NOT** compile flat `{ key: { type: 'string', required: true } }` shorthands!). `parameters` **MUST** be a valid root JSON Schema object (`{ type: 'object', additionalProperties: false, properties: { ... }, required: [...] }`), or OpenRouter / `llama-server` grammar builders will reject the request with HTTP 400!
- Note `output.render` takes **`(args, value)`** (2 parameters — value is second!):
```ts
const disposeTool = ctx.tools.register({
  name: 'fundus_search',
  description: 'Search indexed sources, verbatim source passages, and tagged media.',
  parameters: {
    type: 'object',
    additionalProperties: false,
    properties: {
      query: { type: 'string', description: 'FTS5 / keyword query' },
      kind: { type: 'string', enum: ['all', 'passage', 'source', 'media'] },
      limit: { type: 'integer', minimum: 1, maximum: 25, description: 'Max hits (1..25, default 8)' },
    },
    required: ['query'],
  },
  output: {
    schema: { type: 'object' },
    render: (_args: unknown, value: unknown) => [
      { type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) },
    ],
  },
  async execute(args: Record<string, unknown>, exec: { agent?: { sessionId?: string; session?: { header?: { cwd?: string } } }; signal?: AbortSignal }) {
    const cwd = exec?.agent?.session?.header?.cwd
    const sessionId = exec?.agent?.sessionId
    return runSearch(args, { cwd, sessionId, signal: exec?.signal })
  },
})
ctx.effect(() => disposeTool, 'fundus: tool fundus_search')
```

### Strict Per-`op` Schema Discipline & The Two-Shape GBNF Law (`llama.cpp` + Cloud)
1. **Root `parameters` & small flat objects (`<= 8` keys):** Keep strictly closed (`type: 'object', additionalProperties: false, properties: { ... }, required: [...]`).
2. **Wide polymorphic nested bags (`10+` optional keys, such as `block` or `patch` in `galley_edit_block`):** **DO NOT close with `additionalProperties: false` on the wire!** `llama.cpp`'s `json-schema-to-grammar` compiles closed `properties` into a strict declaration-order sequence — if property `#5` (`title`) is emitted before property `#3` (`body`), GBNF masks `"body"` out of the vocabulary for the rest of the object and forces trailing keys (`slot`)! Instead, type wide nested bags as `{ type: 'object', additionalProperties: true, description: '...' }` on the wire (which uses `llama.cpp`'s order-free JSON object rule and passes OpenRouter/Gemini with `0` HTTP 400s) and validate exact allowed keys deterministically at the top of `execute()` returning `{ ok: false, code, message }` receipts.
3. For gateway dispatchers (`studio_call_tool`), `dsh` supports `args: { type: 'object', additionalProperties: true }` directly on `ctx.tools.register` (accept an optional JSON-string fallback if a model passes a string, and validate against the target tool's closed `StudioTailToolSchema` inside `execute()`).

---

## 4. KV-Cache-Safe `agent/pre-step`, `tools/execute` Waterfall, `ctx.tools.guard` & `agent/turn-stopping`

- **CRITICAL `tools/execute` vs `tools/result` Distinction:**
  - `'tools/execute'` (`packages/core/tools/src/events.ts:29`) is an **around-dispatch waterfall wrapper**: `(exec, next) => Promise<ToolExecutionResult>`. Any listener on `'tools/execute'` **MUST** wrap observer logic in `try/catch` and **`return typeof next === 'function' ? next() : undefined`**. Returning `undefined` without calling `next()` short-circuits 100% of tool calls with `Cannot read properties of undefined (reading 'isError')`!
  - `'tools/result'` is a post-commit notification `(exec, result) => undefined` (no `next()`).

- **Append-Only Tail Delta Rule (`agent/pre-step`):** Messages spliced into `decision.messages` are committed to the durable `Session` log as `user/message` events. **Never rewrite or remove an earlier delta message** (doing so busts the KV prefix cache from that earlier turn onward). Splice **zero** messages when state hasn't changed since `lastInjectedDigest` for that `sessionId`, and append **one** new attributed `UserMessage` at the tail only when `(gear, unitGoalRev, galleyDigest)` transitions:
```ts
const disposePreStep = ctx.on(
  'agent/pre-step',
  async (payload: { agent: unknown; messages: unknown[]; turn: number; step: number }, next: () => Promise<{ kind: string; messages?: unknown[] }>) => {
    const decision = await next()
    if (decision.kind !== 'enter') return decision
    const deltaMsg = maybeBuildDelta(payload.agent) // null when unchanged!
    if (!deltaMsg) return decision
    return { ...decision, messages: [...(decision.messages ?? []), deltaMsg] }
  },
)
ctx.effect(() => disposePreStep, 'plugin: agent/pre-step')
```
- **Deterministic Tool Gate (`ctx.tools.guard`):** Enforce Functional Gear blocks here (`0 ms`, zero KV-cache invalidation). Returning a non-empty string short-circuits `tools` *before* `execute()` runs and returns a denied tool result to the model:
```ts
const disposeGuard = ctx.tools.guard((call: { name: string; agent?: unknown }) => {
  if (isBlockedInCurrentGear(call.agent, call.name)) {
    return `Tool "${call.name}" is disabled in Lektorat gear; use galley_annotate instead.`
  }
  return undefined // allow
})
ctx.effect(() => disposeGuard, 'regisseur: gear guard')
```
- **Bounded Self-Repair Gate (`agent/turn-stopping`):** `dsh` runs `agent/turn-stopping` serially (`Promise<void> | void`) right before closing a turn, and **has no built-in turn budget** if a listener calls `agent.steer(...)`. Always cap automatic self-repair at **`maxRepairsPerTurn = 1`** per `(sessionId, turn)`; if preflight is still red after `1` repair, hold the packet in `🔒 Review` / attach a warning and return `void` so the turn stops cleanly:
```ts
const repairsByTurn = new Map<string, number>() // key: `${sessionId}:${turn}`
const disposeStop = ctx.on(
  'agent/turn-stopping',
  async ({ agent, turn }: { agent: { session: { header: { id: string } }; steer: (msg: unknown) => void }; turn: number }) => {
    const issues = await checkPreflight(agent)
    if (issues.length === 0) return
    const key = `${agent.session.header.id}:${turn}`
    const used = repairsByTurn.get(key) ?? 0
    if (used >= 1) {
      await markPacketReviewHold(agent, issues) // never loop infinitely!
      return
    }
    repairsByTurn.set(key, used + 1)
    agent.steer(buildFrozenRepairUserMessage(issues))
  },
)
ctx.effect(() => disposeStop, 'regisseur: turn-stopping gate')
```

---

## 5. `llm/stream` Waterfall Contract (Auxiliary Request Interception)

`ctx.llm.stream(options)` dispatches through a Cordis waterfall `'llm/stream'`:
```ts
// Signature inside @deepseek-ai/dsh-llm:
// 'llm/stream'(this: LlmRuntime, options: GenerateOptions, next: () => AsyncIterable<StreamChunk>): AsyncIterable<StreamChunk>
```
**Two critical `dsh` runtime mechanics to respect:**
1. **`options` is deep-frozen (`Object.isFrozen(options) === true`):** Never mutate `options` or its `messages` array in place — doing so throws a `TypeError`.
2. **Terminal callback closes over the outer `options`:** Inside `LlmRuntime.streamWithRegistration(options)`, the terminal waterfall step is `() => this.adapterStream(options, prepared)` (zero arguments). Simply calling `next()` will **always** send the original `options`! To dispatch a rewritten auxiliary request (such as `options.purpose === 'compaction'`), construct a detached `rewrittenOptions` object, record `rewrittenOptions` in a `WeakSet<object>` recursion guard, and return `(this ?? ctx.llm).stream(rewrittenOptions)`. Also pass `{ global: true }` to `ctx.on('llm/stream', ..., { global: true })` so root-scope listeners observe calls originating inside isolated preset groups (`isolate: { compaction: true }`).

---

## 6. Bundle Display Metadata, Air-Gapped `:3090` & `:3080` Host Safety

- **When coding inside `dsh` on `:3080`:** **NEVER** invoke the `plugin_manager` tool (`install_bundle`, `remove_bundle`, etc.) and **NEVER** run `dsh plugin` without an explicit isolated `DSH_HOME`. Calling `plugin_manager` mutates the live `:3080` `~/.dsh/profiles/web` coder environment! Always verify composition and `:3090` boot via `./agent/scripts/boot-3090.sh --dump-config` or `./agent/scripts/boot-3090.sh` (which sets `DSH_HOME="$PWD/.dsh/dsh-home-3090"`).
- **Plugin Manager Display Metadata (`locale/*.json` + `icon.svg`):** Every installable bundle should ship `icon.svg` (valid SVG ≤ 256 KiB) and `locale/en.json` (+ `locale/de.json`) with `{ "meta": { "title": "...", "description": "..." } }` (English title in sentence case), exported in `package.json`:
  - `"exports"`: include `"./locale/*.json": "./locale/*.json"` and `"./icon": "./icon.svg"`
  - `"files"`: `["lib", "cordis.patch.yml", "locale/*.json", "icon.svg", "README.md", "LICENSE"]` *(never ship `agent/`, `src/`, `test/`, `SPEC.md`, `.dsh/`)*
- **Standard `package.json` Metadata (`janpauldahlke` Sibling Bar):**
  - `"type": "module"`, `"engines": { "node": ">=20" }`, `"license": "MIT"`, `"publishConfig": { "access": "public" }`
  - `"author": { "name": "Jan (HagbardCeline)", "email": "janpauldahlke@gmail.com" }`
  - `"scripts"`:
    - `"build": "node build.mjs && tsc --noEmit"`
    - `"prepare": "node build.mjs"` *(fail loud — never swallow build errors)*
    - `"test": "node build.mjs && node --test \"test/**/*.test.mjs\""`
    - `"prepublishOnly": "npm run build && npm test"`

---

## 7. Host `ctx.webServer` Routes & Client `ctx.slots` / `ctx.locale` Contracts

### 7.1 `ctx.webServer.register` — Always Use the Duck-Typed Node `(req, res)` Handler
Upstream `@deepseek-ai/dsh-host-webserver` accepts either `WebResourceRoute` (`resource: (req: Request) => Promise<Response>`, which **hard-rejects non-`GET`/`HEAD` requests with `405`**) or `WebRoute` (`handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>`). Always use `handler`:
- Supports `GET`, `POST`, `DELETE`, and streaming with **zero `@deepseek-ai/*` runtime imports**.
- Lets `node --test` verify `httpDispatch.ts` directly on an ephemeral `node:http.createServer` (`port: 0`) in `< 20 ms`.
```ts
const unregister = webServer.register({
  kind: 'exact',
  path: '/api/my-brick/state',
  handler: (req, res) => { void handleState(req, res) },
})
innerCtx.effect(() => unregister, 'my-brick: /api/my-brick/state')
```

### 7.2 Client `ctx.slots` (`slots.inject` + 2-Arg `slots.register`) & Composer Stacking Rule
- `slots.register(options, Component)` takes **two arguments**: `(options, Component)`.
- Child slots owned by lazy/reusable factories (such as `'conversation.input.dock'` in `ui-conversation` or `'sidebar.right.pane.tab'` in `ui-sidebar-right`) throw if registered before their parent declares them or across HMR reloads. Wrap registration in `slots.inject` when available, falling back to `slots.register` for minimal VM test harnesses:
```ts
const mount = () =>
  slots.register(
    { name: 'conversation.input.dock', id: 'my-pill', order: -5 },
    MyComponent,
  )
const dispose = typeof slots.inject === 'function'
  ? slots.inject('conversation.input.dock', mount)
  : mount()
ctx.effect(() => dispose, 'my-brick: slot conversation.input.dock')
```
- **Composer Compositor Trap (`conversation.input.*` / `conversation.composer.*`):** The sticky composer creates its own stacking/compositor layer, trapping `position: fixed` descendants inside the footer band. Keep dock strips inline or portal fixed overlays to `document.body`.

### 7.3 Standard Slot Selector Hooks (`SlotStandardPropsLike`) & `ctx.locale`
- Standard props injected into session/global slot components expose **selector hooks** (`(selector: (snap) => T) => T`), never plain objects:
  - `props.sessionId?: string`
  - `props.useWorkspaces?.((snap) => snap)` → `{ items: [{ workspaceId, path, title, sessionIds, updatedAt }], archivedSessionIds, phase }`
  - `props.useSessions?.((snap) => snap)` → `{ ids: string[], byId: Record<string, { id, cwd, title?, blank, running, updatedAt, retainedBy? }>, phase }`
  - `props.useSessionStatus?.((snap) => snap)` → `ReadonlyMap<string, { running?: boolean }>`
- **Never default `cwd` to `'/'`!** Resolve `activeSession?.cwd || activeWorkspace?.path || null`; when `null`, skip workspace-scoped fetches cleanly.
- **Reactive Locale (`ctx.locale`):** Read via `try { ctx.get?.('locale') } catch {}` (`loc?.current ?? loc?.locale ?? loc?.getLocale?.() ?? navigator.language`) and subscribe to changes via `loc?.subscribe?.(listener)`.
