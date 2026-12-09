# dsh-compaction-studio

> **Version:** `0.1.1` — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

Zero-fork, language-preserving editorial, research, and curriculum conversation compaction overlay for DeepSeek Harness (`dsh`).

---

## Architectural Seam: Zero-Fork `llm/stream` Compaction Overlay

DeepSeek Harness ships `@deepseek-ai/dsh-compaction-basic` to manage token-pressure accounting, balanced tool-call/result slicing, durable `compaction/start → compaction/summary → compaction/end` checkpoints, shadow-pricing replacement `user/message` events, `/compact` maintenance serialization, and `CONTEXT_WINDOW_EXCEEDED` overflow recovery.

When summarizing, `compaction-basic` replays the warm conversation prefix (`[...messages]` + `tools`), appends **one trailing `UserMessage`** carrying a software-engineering prompt (`## Files and Code`, `## Errors and Fixes`), and calls `ctx.llm.stream(options)` with `options.purpose === 'compaction'`.

`dsh-compaction-studio` mounts alongside `compaction-basic` and registers a global `llm/stream` listener (`{ global: true }`, observing isolated `cordis:group` compaction scopes):

1. **Zero-allocation fast path:** Any call with `enabled === false`, `options.purpose !== 'compaction'`, or already recorded in the `WeakSet` recursion guard passes straight through `next()`.
2. **Fail-open verification:** Confirms `options.messages` ends with a `user` message whose text blocks contain `<compacted-summary>`. If an unexpected caller ever uses `purpose: 'compaction'` without that shape, `dsh-compaction-studio` logs a guarded warning and passes through `next()` untouched.
3. **Warm KV-cache prefix guarantee:** Never mutates `options` in place. Constructs a detached `rewrittenOptions` where `messages.slice(0, -1)` and `tools` keep exact `===` object references, keeping local `llama.cpp` and cloud KV-caches 100% warm while replacing **only** `messages[messages.length - 1]` with a deep-frozen Studio Editorial Compaction instruction.
4. **`AbortSignal` & re-dispatch safety:** Never recursively freezes `options.signal` (`AbortSignal` EventTarget internals stay live) and re-invokes `runtime.stream(rewrittenOptions)` guarded by `WeakSet<object>` so `@deepseek-ai/dsh-llm`'s outer-bound terminal waterfall closure receives the rewritten prompt.
5. **Hermetic runtime:** Zero `@deepseek-ai/*` runtime value imports on both `./core` and `.` entrypoints.

---

## 7-Section Editorial Checkpoint Schema

Checkpoints always keep fixed English `##` headings so downstream studio tools can parse them deterministically while bullet content follows the configured language policy:

1. `## Editorial & Authoring Goal` — original and evolving document, research, or unit-planning intent.
2. `## Active Workbenches & Unit Spine` — active `galley` `packetId`s, `templateId`s, `blockId`s, review mode (`Auto` vs `Review`), `almanac` unit/lesson slots, and active gear or lens.
3. `## Vetted Sources, Quotes & Media` — exact `fundusId`s, `quoteSha256` hashes, citations/locators, vetted URLs, `mission_id`s, media asset IDs, and verbatim primary-source quotes.
4. `## Craft, Didactic & House-Style Constraints` — audience/grade targets, rubric/operator rules, page/layout budgets, tone rules, and explicit user corrections.
5. `## Open Reviews & Diagnostics` — unresolved margin annotations, stale `dependsOn` blocks, preflight/quote-hash warnings, or rejected proposals.
6. `## Pending Work` — requested work not yet completed, respecting staged-draft boundaries.
7. `## Next Step` — the single immediate next action aligned with the user's latest request, or `(none)`.

When a prior `<compacted-summary>` block is already present in the replayed prefix, the instruction directs the model to consolidate still-valid facts and newer developments rather than copying the old checkpoint verbatim.

---

## Configuration (`StudioCompactionConfig`)

```yaml
# Optional configuration under plugins in cordis.yml / cordis.patch.yml:
dsh-compaction-studio:
  enabled: true
  languagePolicy: preserve-conversation # 'preserve-conversation' | 'en' | 'de'
  extraPreserveRules:
    - Preserve exact AFB I-III operator annotations verbatim.
```

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `enabled` | `boolean` | `true` | Enable or disable the compaction prompt overlay. |
| `languagePolicy` | `'preserve-conversation' \| 'en' \| 'de'` | `'preserve-conversation'` | Bullet language policy (`##` headings always remain English). |
| `extraPreserveRules` | `readonly string[]` | `[]` | Up to `5` single-line rules (`≤ 200` chars each, `≤ 600` chars total) appended to `Rules:`. |

Unknown top-level keys, non-boolean `enabled`, unsupported `languagePolicy` values, CR/LF newlines, or over-cap `extraPreserveRules` fail fast at plugin load with a descriptive `StudioCompactionConfig: ...` error.

---

## Package Entrypoints & Development

- `dsh-compaction-studio` (`./lib/index.js`) — Cordis host plugin (`inject: ['llm']`) + re-exported core API.
- `dsh-compaction-studio/core` (`./lib/core.mjs`) — Hermetic pure-Node core for standalone testing.
- `dsh-compaction-studio/client` (`./lib/client.js`) — No-op web `__ModuleLoader__` face.
- `dsh-compaction-studio/locale/*.json` & `dsh-compaction-studio/icon` — Plugin Manager display metadata (`en`, `de`, SVG icon).

```sh
npm install
npm run build           # node build.mjs && tsc --noEmit
npm test                # node build.mjs && node --test "test/**/*.test.mjs"
npm run prepublishOnly  # full build + typecheck + test suite
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
