# DeepSeek Harness (`dsh`) Plugin Contract (`the-ivory-tower` Monorepo)

**Pinned & Verified Upstream Target:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`, `2026-11-18`).

Single source of truth for building, typechecking, registering tools/routes/slots, and testing every `packages/dsh-*` bundle. **Do not grep sibling `packages/*` or `../deepseek-harness`** — every upstream runtime contract is documented here.

---

## 1. Dual-Face Build (`dsh-build-tools`)

Every plugin ships `packages/<pkg>/build.mjs`:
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

### CRITICAL Rule #3: Cordis 5 Proxy & Scoped Event Law
- Never read undeclared properties (`ctx.config`, `ctx.webServer`) on outer `ctx` when `export const inject = []` (Cordis 5 throws on uninjected property access); attach optional services inside `ctx.inject(['...'], inner => ...)`.
- Pass `{ global: true }` on root `agent/pre-step`, `tools/execute`, `tools/result`, `agent/turn-stopping`, and `llm/stream` listeners so events inside isolated preset scopes are observed.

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

## 3. Registering Model Tools (`ctx.tools.register`) & Two-Shape GBNF Law

- **CRITICAL JSON SCHEMA RULE:** `ctx.tools.register` passes `parameters` **raw onto the LLM wire** (it does **NOT** compile flat `{ key: { type: 'string', required: true } }` shorthands!) and validates return values against `output.schema`. Always use root `{ type: 'object', additionalProperties: false, properties: { ... }, required: [...] }` on `parameters` and `{ schema: { type: 'object' }, render }` on `output` (note `render` takes **`(args, value)`** — value is second!):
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

### The Two-Shape GBNF Schema Rule (`llama.cpp` + Cloud)
1. **Root `parameters` & small flat objects (`<= 8` keys):** Keep strictly closed (`type: 'object', additionalProperties: false, properties: { ... }, required: [...]`).
2. **Wide polymorphic nested bags (`10+` optional keys, such as `block` or `patch` in `galley_edit_block`):** **DO NOT close with `additionalProperties: false` on the wire!** `llama.cpp`'s `json-schema-to-grammar` compiles closed `properties` into a strict declaration-order sequence — masking earlier keys if a later key is emitted first. Type wide nested bags as `{ type: 'object', additionalProperties: true, description: '...' }` on the wire and validate exact allowed keys deterministically at the top of `execute()`.
3. **Tail Tool Gateway (`studio_call_tool`):** Accepts plain `args: { type: 'object', additionalProperties: true }` (with optional JSON-string fallback), validated inside `dsh-regisseur` against each tail tool's closed `StudioTailToolSchema`.

---

## 4. `agent/pre-step`, `tools/execute` Waterfall, `ctx.tools.guard` & `agent/turn-stopping`

- **CRITICAL `tools/execute` vs `tools/result` Distinction:**
  - `'tools/execute'` is an **around-dispatch waterfall wrapper**: `(exec, next) => Promise<ToolExecutionResult>`. Every listener on `'tools/execute'` **MUST** wrap observer logic in `try/catch` and **`return typeof next === 'function' ? next() : undefined`**. Omitting `return next()` aborts 100% of tool calls!
  - `'tools/result'` is a post-commit notification `(exec, result) => undefined` (no `next()`).
- **Append-Only Tail Delta Rule (`agent/pre-step`):** Never rewrite or remove earlier delta messages. Splice **zero** messages when state is unchanged; append at most **one** compact `UserMessage` when state transitions.
- **Deterministic Tool Gate (`ctx.tools.guard`):** Enforce posture (`plan | build | review`) and `.dsh/*` path blocks synchronously (`0 ms`, zero KV-cache invalidation).
- **Bounded Self-Repair Gate (`agent/turn-stopping`):** `dsh` has no built-in steer cap on `agent/turn-stopping`. Always cap automatic self-repair at **`maxRepairsPerTurn = 1`** per `(sessionId, turn)`; if still red on the 2nd check, hold packet in `🔒 Review` and return `void`.
- **Real Attachment & Session-Log Wire Shapes (Never Invent Synthetic Mocks):**
  - `user/message` attachment content parts carry an **object** `part.attachment = { attachmentId: "sha256:<64hex>", name, mediaType?, bytes? }` (resolved via `ctx.attachments.fileHostPath(part.attachment)` / `imageHostPath(part.attachment)`, stored at `$DSH_HOME/attachments/v1/{files,objects}/<2hex>/<64hex>`).
  - Session logs live **2 directory levels deep** under `$DSH_HOME/sessions/--<encoded-cwd>--/session-<uuid>/session.v4.jsonl.zstd` (decompressible via Node 24's built-in `zlib.zstdDecompressSync`).
  - Human UI actions over plugin HTTP routes (`/api/galley/*`, `/api/fundus/*`) do **not** trigger `'tools/result'`; emit/record explicit service hooks when compliance/audit modules need human UI visibility.

---

## 5. `llm/stream` Waterfall Contract (Auxiliary Request Interception)

1. **`options` is deep-frozen (`Object.isFrozen(options) === true`):** Never mutate `options` or `options.messages` in place.
2. **Terminal callback closes over outer `options`:** Calling `next()` always dispatches the original `options`. Construct a detached `rewrittenOptions`, guard with a `WeakSet<object>`, and return `(this ?? ctx.llm).stream(rewrittenOptions)` with `{ global: true }` on `ctx.on('llm/stream', ...)`.

---

## 6. Host `ctx.webServer` Routes, Client `ctx.slots` & Air-Gapped `:3090`

1. **`ctx.webServer.register`:** Always use Node `(req, res)` `handler` (`WebRoute`), never `resource` (`WebResourceRoute` rejects `POST`/`DELETE` with `405`).
2. **Client `ctx.slots`:** `slots.register(options, Component)` takes 2 arguments; wrap child slots (`'conversation.input.dock'`, `'sidebar.right.pane.tab'`) in `slots.inject` when available. Never place `position: fixed` descendants inside the sticky composer without portaling to `document.body`.
3. **Standard Slot Selector Hooks:** `useWorkspaces`, `useSessions`, and `useSessionStatus` are selector hooks `((snap) => T) => T`, never plain objects. **Never default `cwd` to `'/'`** (`activeSession?.cwd || activeWorkspace?.path || null`).
4. **Client Locale Service (`@deepseek-ai/dsh-client-locale`):** `LocaleRuntime` exposes the active UI language at **`ctx.locale.getSnapshot().active`** (NOT `ctx.locale.current` or `ctx.locale.locale`!). Declare `'locale'` in `inject` or resolve via `ctx.inject(['locale'], ...)` and subscribe via `ctx.locale.subscribe(cb)`.
5. **Monorepo Tarball Packing & `:3090` Verification:** Always pack via **`pnpm pack`** (so `"dsh-build-tools": "workspace:*"` rewrites to `"0.2.0"` inside `.tgz`), and test composition exclusively on `:3090` with an isolated `DSH_HOME` (`./scripts/boot-3090.sh packages/<brick>`).
