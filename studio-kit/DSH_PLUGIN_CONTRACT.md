# DeepSeek Harness (`dsh`) Out-of-Tree Plugin Contract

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

- Note `output.render` takes **`(args, value)`** (2 parameters — value is second!):
```ts
const disposeTool = ctx.tools.register({
  name: 'fundus_search',
  description: 'Search indexed documents, verbatim source passages, and tagged media.',
  parameters: {
    query: { type: 'string', required: true, description: 'FTS5 / keyword query' },
    kind: { type: 'string', enum: ['all', 'passage', 'document', 'media'] },
    limit: { type: 'integer', description: 'Max hits (1..25, default 8)' },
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

### Strict Per-`op` Schema Discipline (`eris` Pattern)
When consolidating multiple operations behind one tool (`op: 'add' | 'remove' | ...`), avoid flat optional parameter soup where possible, and validate exact per-`op` required fields deterministically at the top of `execute()` returning structured `{ ok: false, code, message }` error receipts (never throwing uncaught exceptions that abort an agent turn). For gateway dispatchers (`studio_call_tool`), pass `argsJson: { type: 'string', required: true }` rather than free-form `{ type: 'object' }` so OpenAI/OpenRouter `strict: true` never rejects the tool catalog with HTTP 400.

---

## 4. KV-Cache-Safe `agent/pre-step`, `ctx.tools.guard` & Bounded `agent/turn-stopping`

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

## 5. Standard `package.json` Metadata (`janpauldahlke` Sibling Bar)

- `"type": "module"`, `"engines": { "node": ">=20" }`, `"license": "MIT"`, `"publishConfig": { "access": "public" }`
- `"author": { "name": "Jan (HagbardCeline)", "email": "janpauldahlke@gmail.com" }`
- `"scripts"`:
  - `"build": "node build.mjs && tsc --noEmit"`
  - `"prepare": "node build.mjs"` *(fail loud — never swallow build errors)*
  - `"test": "node build.mjs && node --test \"test/**/*.test.mjs\""`
  - `"prepublishOnly": "npm run build && npm test"`
- `"files"`: `["lib", "cordis.patch.yml", "README.md", "LICENSE"]` *(never ship `agent/`, `src/`, `test/`, `.dsh/`)*
