# `dsh-compaction-studio` — Specification (`v0.1.1`)

Decision-complete implementation spec for **Brick #1 (`dsh-compaction-studio`)** in The Ivory Tower studio stack. Everything required from `@deepseek-ai/deepseek-harness` is documented right here and in `agent/DSH_PLUGIN_CONTRACT.md` — **do not grep or read `../` sibling repositories**.

---

## 1. Problem & Architectural Seam

DeepSeek Harness ships `@deepseek-ai/dsh-compaction-basic` (~1,500 lines) which owns critical, battle-tested machinery:
- Token-meter pressure & headroom math (`thresholdRatio`, `headroomTokens`, `retainRatio`, reserved output tokens),
- Balanced tool-call / tool-result span slicing (`toolPairingBalancedBefore` / `toolPairingBalancedAfter`),
- Durable `compaction/start` → `compaction/summary` → adjacent replacement `user/message` (`compactCheckpointSource`, required for shadow-pricing!) → `compaction/end` locking,
- `/compact` manual maintenance serialization (`agent.runMaintenance`) and `CONTEXT_WINDOW_EXCEEDED` overflow recovery.

Inside `compaction-basic/src/summarizer.ts`, **only 35 lines** are coder-specific: when compacting, it replays the warm conversation prefix (`[...input.messages]` + `input.tools`) and appends **one trailing `user` message** containing a hardcoded English software-engineering instruction (`## Files and Code`, `## Errors and Fixes`, `Write concise English engineering prose...`), then calls `ctx.llm.stream(options)` with **`options.purpose === 'compaction'`** (the *only* `purpose: 'compaction'` request in the entire `dsh` codebase).

### Our Design: Zero-Fork `llm/stream` Compaction Prompt Overlay
Instead of copy-forking 1,500 lines of delicate session-log locking and `@deepseek-ai/*` runtime classes, `dsh-compaction-studio` mounts alongside `compaction-basic` and intercepts **`llm/stream`** strictly when `options.purpose === 'compaction'`:
- Keeps **100%** of `compaction-basic`'s locking, shadow-pricing, `/compact`, overflow recovery, `<compacted-summary>` framing, and **warm KV-cache prefix reuse** (`messages.slice(0, -1)` and `tools` remain byte-identical).
- Replaces **only** the final trailing coder-instruction `UserMessage` (`messages[messages.length - 1]`) with a deep-frozen Studio Editorial Compaction instruction that preserves conversation language (e.g. DE or EN) and captures editorial goals, `galley` workbenches (`packetId`s, block IDs, `🔓 Auto` / `🔒 Review`), `almanac` unit slots, and `fundus` source provenance (`fundusId`s, `quoteSha256` hashes).
- **Zero runtime `@deepseek-ai/*` value imports** — built bundle imports only `node:*` builtins (if any) and passes pure-Node tests in `< 100 ms`.

---

## 2. Exact `dsh` Runtime Mechanics (Do Not Guess)

### 2.1 How `compaction-basic` Calls `ctx.llm.stream(options)`
`compaction-basic` invokes `ctx.llm.stream(options)` with:
```ts
export interface GenerateOptionsLike {
  readonly provider: string
  readonly model: string
  readonly messages: readonly RequestMessageLike[]
  readonly tools?: readonly unknown[]
  readonly toolHistory?: unknown
  readonly maxTokens?: number
  readonly sessionId?: string
  readonly purpose?: string
  readonly signal?: AbortSignal
  readonly [key: string]: unknown
}
```
Where `options.messages` is `[...replayedSurfaceMessages, trailingInstructionMessage]`, and `trailingInstructionMessage` has shape:
```ts
{
  role: 'user',
  content: [{ type: 'text', text: '... <compacted-summary> ...' }],
}
```
And `summarizer.ts` consumes the returned `AsyncIterable<StreamChunk>`:
- Rejects image output (`compaction summary cannot contain image output`).
- Requires non-empty text blocks.
- Wraps the returned text blocks inside:
  `This is an automatically generated checkpoint...\n\n<compacted-summary>` + `...summary` + `</compacted-summary>`.

### 2.2 Critical `llm/stream` Waterfall Nuance (`WeakSet` + Re-Invoke `stream()`)
Inside `@deepseek-ai/dsh-llm`, `stream(options)` runs:
```ts
return this.ctx.waterfall(this, 'llm/stream', options, () => this.adapterStream(options, prepared))
```
Notice two critical facts:
1. **Terminal closure binds outer `options`:** Calling `next()` always dispatches the original `options`! To send `rewrittenOptions`, your listener MUST:
   - Maintain `const rewritten = new WeakSet<object>()`.
   - If `rewritten.has(options)` → immediately `return next()`.
   - Construct a detached, deep-frozen `rewrittenOptions`, add `rewritten.add(rewrittenOptions)`, and return `runtime.stream(rewrittenOptions)` where `runtime` is `(this && typeof (this as LlmRuntimeLike).stream === 'function' ? (this as LlmRuntimeLike) : ctx.llm)`.
2. **Global listener scope (`{ global: true }`):** In `dsh-web-app` presets (`standard`, `minimal`, `ivory`), `compaction-basic` runs inside an isolated `cordis:group` (`isolate: { compaction: true }`). Register the listener with:
   ```ts
   const dispose = ctx.on('llm/stream', handler, { global: true })
   ctx.effect(() => dispose, 'dsh-compaction-studio: llm/stream')
   ```
   (Ensure ambient `Context['on']` in `src/types.d.ts` accepts optional 3rd parameter `options?: { global?: boolean }`.)

### 2.3 Strict Trigger & Fail-Open Invariants
1. **Fast path (`0` allocations):** If `config.enabled === false`, or `!options`, or `options.purpose !== 'compaction'`, or `rewritten.has(options)`, immediately `return next()`.
2. **Shape verification (Fail-Open):** Inspect `options.messages`:
   - Must be a non-empty array (`options.messages.length >= 1`).
   - Let `last = options.messages[options.messages.length - 1]`.
   - `last` must have `role === 'user'`, `Array.isArray(last.content)`, and its concatenated text blocks must contain `'<compacted-summary>'` (confirming it is `compaction-basic`'s trailing instruction message rather than an unknown future caller).
   - If any check fails: log a single warning via `ctx.logger?.('dsh-compaction-studio')?.warn(...)` (guarded in `try/catch` so logging never throws) and **`return next()` untouched** (fail open!).
3. **Immutability & Prefix Byte-Identity:**
   - Never mutate `options` or `options.messages` in place (`options` may be frozen).
   - `rewrittenOptions.messages.slice(0, -1)` MUST hold the exact same element references (`===`) in the exact same order as `options.messages.slice(0, -1)`.
   - `rewrittenOptions.tools` (when present) and all other top-level keys (`provider`, `model`, `toolHistory`, `maxTokens`, `sessionId`, `purpose`, `signal`, plus any unknown keys via object spread) MUST be preserved verbatim.
   - Deep-freeze only the newly created trailing `UserMessage` (do **not** recursively `deepFreeze` `AbortSignal` or `options.messages.slice(0, -1)` — freezing an `AbortSignal` breaks native event internals in Node!).

---

## 3. Studio Compaction Instruction & Config Schema

### 3.1 Configuration (`StudioCompactionConfig`)
 Plugin `apply(ctx: Context, rawConfig?: StudioCompactionConfig)` accepts optional config:
```ts
export type LanguagePolicy = 'preserve-conversation' | 'en' | 'de'

export interface StudioCompactionConfig {
  /** Enable the studio compaction prompt overlay. Defaults to `true`. */
  readonly enabled?: boolean
  /**
   * Output language policy for checkpoint bullet text (headings always remain fixed English Markdown).
   * - `'preserve-conversation'` (default): match the dominant human language of the conversation (e.g. German -> German, English -> English).
   * - `'en'`: write checkpoint bullet content in English.
   * - `'de'`: write checkpoint bullet content in German.
   */
  readonly languagePolicy?: LanguagePolicy
  /**
   * Optional extra 1-line preservation bullets appended to the Rules list (e.g. from a domain profile).
   * Max 5 items; each item trimmed, non-empty, single-line (no `\r`/`\n`), max 200 chars each (total ≤ 600 chars).
   */
  readonly extraPreserveRules?: readonly string[]
}
```
- Validate strictly at plugin load via `resolveStudioConfig(rawConfig)` in `src/core/`:
  - Reject unknown top-level keys with a descriptive `Error('StudioCompactionConfig: unknown key "..."')`.
  - Reject invalid types/enums or over-cap `extraPreserveRules` with clear `Error` messages.

### 3.2 Exact Studio Compaction Prompt (`buildStudioCompactionInstruction`)
All prompt scaffolding is written in clean, domain-neutral English (Two-Layer Law) and produces the **exact 7 Markdown sections** below:

```markdown
You are now acting as the context compaction engine for a document, research, and curriculum co-authoring studio. Condense the conversation ABOVE into a structured editorial checkpoint so work can resume seamlessly with zero loss of essential context, provenance, or constraints.

Output EXACTLY the Markdown structure below: keep every `##` section heading verbatim and in this exact order. Use concise, information-dense bullets rather than prose paragraphs. Write `(none)` for any empty section — never omit or rename a section.

## Editorial & Authoring Goal
- [the user's original and evolving document, research, or unit-planning intent; quote key user phrasing verbatim where wording matters]

## Active Workbenches & Unit Spine
- [active galley packetIds (e.g. p-…), templateIds, blockIds (e.g. b1, b2), sheetIds (e.g. s1), review mode (`Auto` vs `Review`), almanac unit/lesson slots, and active functional gear or subject lens]

## Vetted Sources, Quotes & Media
- [exact fundusIds (e.g. pas-…, src-…), quoteSha256 hashes, bibliographic citations/locators, vetted URLs, web-mission IDs, media asset IDs (e.g. a1), plateIds (e.g. plt-…), and key verbatim quotes or data points in play]

## Craft, Didactic & House-Style Constraints
- [audience/grade/reading-level targets, operator or rubric constraints, page/layout budgets (maxPages, overflow limits), tone rules, and explicit user corrections or "do not" instructions]

## Open Reviews & Diagnostics
- [unresolved annotations/Randnotizen, stale `dependsOn` blocks, preflight/quote-hash warnings, or rejected proposals]

## Pending Work
- [explicitly requested work not yet completed, respecting staged-draft boundaries]

## Next Step
- [the single immediate next action directly aligned with the user's most recent request, or `(none)`]

Rules:
- <LANGUAGE_RULE_LINE>
- Keep the exact English `##` headings above unchanged regardless of bullet language so tools can parse checkpoints deterministically.
- Preserve ALL exact identifiers verbatim: `packetId`s, `blockId`s, `fundusId`s, `quoteSha256` hashes, `mission_id`s, file paths, URLs, dates, numbers, citations, and quoted primary-source fragments. Never paraphrase away an ID or hash.
- Capture user feedback, rejections, and explicit corrections faithfully.
- Do NOT mention this summarization request or acknowledge that context was compacted.
- Output ONLY the Markdown checkpoint text: do NOT call any tools, do NOT emit images, and do NOT wrap the output in outer XML/code fences.
- If the conversation above already contains a <compacted-summary> block, it is a PRIOR checkpoint: do not copy it verbatim — keep still-valid facts, drop superseded ones, and merge newer developments into one consolidated checkpoint under the same headings.
```
*(Plus each validated `extraPreserveRules` entry appended as `- <rule>` at the end of `Rules:`.)*

Where `<LANGUAGE_RULE_LINE>` is:
- `'preserve-conversation'`: `Write bullet content in the dominant human language used by the user in the conversation (for example, German if the user writes in German, English if in English); preserve original-language source quotes verbatim.`
- `'en'`: `Write concise English bullet content; preserve non-English primary-source quotes and proper terms verbatim where relevant.`
- `'de'`: `Write concise German bullet content (präzise Stichpunkte auf Deutsch); preserve non-German primary-source quotes and technical identifiers verbatim.`

---

## 4. Repository Layout & Deliverables

```text
dsh-compaction-studio/
├── SPEC.md
├── AGENTS.md
├── README.md                 # Clear OSS documentation: seam, config, 7-section schema, KV-cache guarantee
├── LICENSE                   # MIT
├── icon.svg                  # Clean, minimal studio editorial checkpoint / bookmark SVG icon (≤ 8 KiB)
├── locale/
│   ├── en.json               # { "meta": { "title": "Studio compaction", "description": "..." } }
│   └── de.json               # { "meta": { "title": "Studio-Kompaktierung", "description": "..." } }
├── cordis.patch.yml          # Inserts dsh-compaction-studio entry
├── package.json              # Exports ., ./core, ./client, ./locale/*.json, ./icon; files array updated
├── build.mjs                 # buildDshPlugin({ modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }] })
├── tsconfig.json
├── src/
│   ├── types.d.ts            # Ambient @deepseek-ai/cordis shim (Context, llm, logger, on with { global?: boolean })
│   ├── shared/
│   │   └── types.ts          # StudioCompactionConfig, ResolvedStudioCompactionConfig, LanguagePolicy, minimal Llm shapes
│   ├── core/
│   │   ├── index.ts          # Barrel re-exporting config, prompt, interceptor
│   │   ├── config.ts         # resolveStudioConfig(raw) with strict validation
│   │   ├── prompt.ts         # SECTION_HEADINGS, buildStudioCompactionInstruction(config)
│   │   └── interceptor.ts    # isCompactionInstructionMessage, rewriteCompactionOptions, createCompactionStreamHandler
│   ├── host/
│   │   └── index.ts          # name = 'dsh-compaction-studio', inject = ['llm'], apply(ctx, config)
│   └── client/
│       └── index.ts          # Minimal no-op web client stub
└── test/
    ├── config.test.mjs       # Config defaults, languagePolicy variants, extraPreserveRules caps, unknown-key rejection
    ├── prompt.test.mjs       # All 7 headings in order, <compacted-summary> rule present, language rules, custom rules
    └── interceptor.test.mjs  # Pass-through on normal chat, exact prefix reference identity, AbortSignal survival, WeakSet recursion guard, fail-open on malformed compaction calls, end-to-end async generator chunk streaming
```

### `package.json` Updates Required
Ensure `package.json` includes:
- `"version": "0.1.1"`
- `"exports"`:
  ```json
  {
    ".": "./lib/index.js",
    "./core": "./lib/core.mjs",
    "./client": "./lib/client.js",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg",
    "./package.json": "./package.json"
  }
  ```
- `"files"`: `["lib", "cordis.patch.yml", "locale/*.json", "icon.svg", "README.md", "LICENSE"]`

---

## 5. Milestones & Acceptance Gates (Execute Sequentially)

### Milestone `M1` — Pure Core (`src/shared/` + `src/core/` + Unit Tests)
1. Implement `src/shared/types.ts` and `src/core/{config,prompt,interceptor,index}.ts`.
2. Double-check **AbortSignal safety**: `AbortController().signal` passed in `options.signal` must NOT be passed through recursive `Object.freeze` (only freeze the new trailing `UserMessage` and its `content` array/text block, plus shallow-freeze `rewrittenOptions` if desired, or leave `rewrittenOptions` shallowly cloned).
3. Write `test/{config,prompt,interceptor}.test.mjs` importing from `../lib/core.mjs`.
4. **Gate:** `npm run build && npm test` passes with `0` TypeScript errors and `100%` green tests.

### Milestone `M2` — Cordis Host Wiring, Bundle Metadata & Isolated Profile Verification
1. Implement `src/types.d.ts` and `src/host/index.ts` (`export const name = 'dsh-compaction-studio'`, `export const inject = ['llm']`, `apply(ctx, config)` registering `ctx.on('llm/stream', handler, { global: true })` and `ctx.effect(() => dispose, 'dsh-compaction-studio: llm/stream')`).
2. Add `icon.svg`, `locale/en.json` (`"title": "Studio compaction"` — sentence case!), `locale/de.json`, and update `package.json` (`0.1.0`, `exports`, `files`) + `README.md`.
3. Add a host-wiring test in `test/host.test.mjs` importing `../lib/index.js`, mounting `apply(mockCtx, config)` against a mock Cordis `Context` + mock `LlmRuntime`, verifying:
   - `{ global: true }` is passed to `ctx.on`,
   - `ctx.effect` receives a teardown disposer function (and **does NOT** invoke teardown on mount!),
   - Calling teardown unregisters the listener cleanly,
   - Streaming a `purpose: 'compaction'` request yields all chunks while delivering the Studio prompt to the underlying adapter, whereas normal conversation calls (`purpose: undefined`) hit `next()` directly without touching `runtime.stream`.
4. Verify bundle composition in the air-gapped `:3090` home (never touching `~/.dsh`):
   ```sh
   ./agent/scripts/boot-3090.sh --dump-config
   ```
   Confirm `dsh-compaction-studio` appears cleanly in the composed Cordis tree with zero schema/manifest warnings, and verify `lib/index.js` contains **zero** runtime `@deepseek-ai/*` imports (`node -e "import('./lib/index.js').then(m => console.log(Object.keys(m)))"` succeeds in plain Node!).
5. **Gate:** `npm run prepublishOnly` (`npm run build && npm test`) green, `git status` clean (`.dsh/` gitignored), ready for commit.
