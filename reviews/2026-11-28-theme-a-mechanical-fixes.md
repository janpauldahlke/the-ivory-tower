# Theme A — Pure Mechanical & Grammar/Schema Tightening Sheet (`2026-11-28`)

Extracted from **[2026-11-28-wave2-dogfood-9of10.md](./2026-11-28-wave2-dogfood-9of10.md)** (`Runs #1–#9` across `Qwen3.8-27B` local, `Google Gemini 4 Carbon` OpenRouter, and `qwen3.6:35b-a3b` `175 tok/s` MoE).

**Scope of this file:** Zero UX-design ambiguity — strictly deterministic wire fixes, `eris`-style JSON Schema / GBNF tightening, compiler normalization, and self-healing error/receipt fields ready to hand directly to brick lanes.

---

## 1. `dsh-galley` (`0.2.5` → `0.2.6` · Mechanical & Grammar Tightening)

1. **`[P0]` Fix `output.schema` Wire Crash & Surface `compileError` (`src/host/index.ts:285,490`, `src/host/tools.ts:1778,1870,1907`):**
   - Replace restrictive `output: out({ ..., proof: { type: 'object' } })` with `{ schema: { type: 'object' }, render: renderJson }` across all Galley tools so `proof: null` or `{ ok: false }` never crashes `dsh` with `"value.proof" must be an object"` after a commit (`Finding #9a`).
   - Instead of `catch { return null }` when Typst rendering fails on an edit, attach `compileError: err.message` on the receipt and emit `{ code: 'GALLEY_TYPST_COMPILE_ERROR', severity: 'error', sheetId, message }` in `runPreflight` (`Finding #9b`).
2. **`eris`-Style Closed Schema Tightening on `galley_edit_block` & `galley_open` (`src/host/index.ts:320-324, 421-489`):**
   - Stop leaving `block` and `patch` as untyped `{ type: 'object', additionalProperties: true }` bags:
     - Declare `block.properties` explicitly with **`type: { type: 'string', enum: ['header', 'heading', 'prose', 'source_text', 'task', 'table', 'callout', 'answer'] }`**, `required: ['type']`, `additionalProperties: false`, and explicit `body`, `title`, `fields`, `level`, `numbered`, `tone`, `lineNumbers`, `headers`, `rows`, `colWidths`, `dependsOn`, `provenance`, and `slot` (`mode: { enum: ['full', 'media-right', 'media-left', 'media-below', 'two-column', 'card-grid'] }`, `asset: { id, path, alt, widthCm? }`) so `llama-server` GBNF and OpenRouter grammars enforce valid block shapes at token-generation time (`Findings #1, #21`).
     - Do the same for `patch.properties` (`additionalProperties: false`) and `ops.items` (`required: ['op']`, `op: { enum: ['insert', 'patch', 'move', 'remove'] }`).
   - Remove `"per spec 01"` in `galley_open` and add Convention `(6)` to `galley_edit_block` documenting `prose`, `callout`, `slot`, and Typst math (`Finding #1`).
3. **Self-Healing Errors & No Silent No-Op `patch` (`src/host/tools.ts:616-625, 1408-1465, 1728`):**
   - Prefix `op: "batch"` failures with `batch ops[${i}] (${sub.op}): ...` (`Finding #1`).
   - Return explicit messages on unknown `block.type` (listing the 8 types; also accept friendly input aliases `figure` → `prose` when `slot` is set, `tip` → `hint`, `merksatz` → `info`) and on `header`/`heading` + non-`full` `slot` (`Findings #1, #20`).
   - On `op: "patch"`: accept `sub.block` fallback if `sub.patch` was omitted; if `0` recognized keys remain (or unknown keys are passed), return `GALLEY_INVALID_PARAMS` naming allowed `patch` keys instead of committing a silent no-op `rev++` (`Finding #21`).
   - Include `bodyText: serializeInlines(block.body)` alongside raw `block` AST in `galley_read_block` (`Finding #22b`).
4. **LaTeX→Typst Math Normalizer, `source_text` `\n\n` Fix & `callout.title` (`src/typst/index.ts:168, 348-403`, `src/host/docx.ts`, `src/host/tools.ts:695`):**
   - Add pure `normalizeMathForTypst(v)` translating common LaTeX math idioms (`\alpha`..`\Omega` → `alpha`..`Omega`, `\cdot` → `dot`, `\times` → `times`, `\pm` → `plus.minus`, `\frac{a}{b}` → `frac(a, b)`, `\sqrt{x}` → `sqrt(x)`, `\xrightarrow{x}` → `arrow.r^(#text("x"))`, `_{abc}` → `_("abc")`, `^{...}` → `^(...)`) (`Finding #9c`).
   - Handle blank lines (`\n\n` → empty `runs = []`) in `source_text` without emitting consecutive `\ \ ` in Typst, and normalize `lineNumbers: true` → `{ every: 5 }` (`Finding #22a`).
   - Preserve optional `title?: string` on `callout` blocks and render as a bold header line in Typst & `.docx` (`Finding #20`).
5. **Localize Built-in `'worksheet'` Starter Sheet Titles (`src/host/service.ts:20-55`, `src/host/tools.ts:870-910`):**
   - When `locale === 'de'`, seed starter titles as `"Arbeitsblatt"` / `"Musterlösung"` instead of `"Problem Sheet"` / `"Answer Key"` (`Finding #10`).
   - Register `'galley'` housekeeper on `ctx.regisseur` (when present) to prune `0`-block unpinned empty probe packets older than TTL (`Finding #4b`).

---

## 2. `dsh-fundus` (`0.1.3` → `0.1.4` · Mechanical Receipt & Quote Fixes)

*(Plus `git push` + `npm publish` incorporating `0.1.3` Cordis 5 `ctx.config` boot fix `Finding #0`.)*

1. **True Search Counts & `byKind` Ingest Receipt (`src/core/vault.ts:830, 1237, 1363`):**
   - In `ingestDirectory`: return `byKind: { documents, media }` and `vaultStats: this.getStats()` (`Finding #5`).
   - In `vault.search`: replace misleading post-`LIMIT` `totalMatches: rows.length` with true SQL match `totalMatches` (or `returnedCount: rows.length`, `hasMore: boolean`, `vaultStats: this.getStats()`) (`Finding #5`).
2. **Eliminate Hash-Oracle Workaround on `FUNDUS_HASH_MISMATCH` (`src/core/quotes.ts:119, 172`, `src/core/vault.ts:1401`):**
   - Include `computedQuoteSha256: "${actualHash}"` directly in the `FUNDUS_HASH_MISMATCH` message (noting `quoteSha256` may either match `computedQuoteSha256` or be omitted to verify verbatim substring against `sourceId`) (`Finding #8`).
   - Tolerate optional matching outer quotation marks (`"..."` / `„..."`) wrapping an otherwise verbatim excerpt in `verifyQuote` Tier-2 (`Finding #8`).
   - Rename/alias `sha256` → `blobSha256` (keeping `sha256` for back-compat with clear comment/field) on `fundus_read("src-*")` so models never confuse file `blobSha256` with passage `quoteSha256` (`Finding #8`).

---

## 3. `dsh-plates` (`0.1.1` → `0.1.2` · Mechanical Receipt & `venn-2` Geometry)

1. **Copy-Pasteable `recommendedBlock` in `PlateReceipt` (`src/core/tailTools.ts:54-71`):**
   - Alongside `recommendedSlot`, return `recommendedBlock: { type: 'prose', body: caption || title, slot: recommendedSlot }` so models never pass `recommendedSlot` bare as a block (`Finding #2a`).
   - Clarify `stageToGalley` description (`"Pass false when generating standalone SVG exports without a Galley packet"`).
2. **`venn-2` Geometry, `columnTitles` Doc & `density: "compact"` (`src/core/renderers/exercise.ts:262-340`, `src/core/tailTools.ts:422`):**
   - Document `columnTitles` explicitly in `parametersSchema` as `"[leftCircle, rightCircle, intersection]"` (`Finding #19a`).
   - Widen `venn-2` circles into generous horizontal ellipses (`rx = 165, ry = 112`) on the `680px` canvas so outer write-lines double from `80px` to `~145px` and intersection write-lines widen from `56px` to `~105px` (`Finding #19b`).
   - Add optional `density: { type: 'string', enum: ['normal', 'compact'] }` on `plates_exercise` trimming vertical padding/line-gap for tight 1-page A4 sheets (`Finding #19c`).

---

## 4. `dsh-regisseur` (`0.1.0` → `0.1.1` · Mechanical Guard Codes & Language Anchor)

1. **Structured `ToolGuardDenial` Codes & `lockedBy`-Aware Guidance (`src/host/hooks.ts:182-209`, `src/core/policy.ts`):**
   - Return `{ reason: "[CODE] ...", info: { name: "RegisseurGuardError", code } }` from `ctx.tools.guard` (`REGISSEUR_PROTECTED_DSH_PATH`, `REGISSEUR_PLAN_MODE_DENIED`, `REGISSEUR_REVIEW_MODE_DENIED`) (`Finding #6a`).
   - Include `lockedBy` (`auto` → `"call studio_brief({ op: 'set_mode', mode: 'build' }) when ready"` vs `human` → `"🔒 pinned by user — do NOT call set_mode; ask user to switch Mode Pill"`) in mode-guard denials (`Finding #6b`).
2. **Compact Language-Preservation Cue (`src/core/policy.ts`):**
   - Add `"Keep user's prompt language across all steps"` to Turn-1 Desk Compass (`Finding #14`).

---

## 5. `dsh-ivory-shell` (`0.1.0` → `0.1.1` · Mechanical `cordis.patch.yml` & Persona Polish)

1. **Strip Remaining Coder / Cloud-SERP Relics (`cordis.patch.yml`):**
   - Disable `ui-plugin-manager`, `ui-settings-web-search`, `ui-settings-subagent`, `ui-settings-agent-loop`, `web-search-deepseek`, `web-deepseek-api`, `web-fetch-http`, and `web` (`Finding #11b`).
2. **Static Token-0 `persona.prefix` Additions (`cordis.patch.yml:66-70`):**
   - Append two short rules: (1) *"Never write/edit inside `.dsh/` directly via filesystem tools"*, and (2) *"Always keep all intermediate step updates and final replies in the user's prompt language (never drift into English mid-turn when prompted in German)"* (`Findings #6, #14`).
