# Spec 02 — Tool Roster, HTTP Routes & `agent/pre-step` Inject (`dsh-galley`)

**Status:** decision-complete. Types from [01](./01-ast-and-store.md); render receipts from [03](./03-typst-and-exporters.md) §7; client behavior in [04](./04-client-pane-and-ux.md).

## 1. Roster — 6 tools (guardrail 3)

The README draft listed 9 tools. Consolidated to **6** because local 27B-class models degrade
past ~8 plugin tools; insert/patch/move/remove are one clean discriminated action with
op-specific required fields — no schema ambiguity remains.

| # | Tool | Role | Direct / Proposal |
|---|---|---|---|
| 1 | `galley_open` | Create/switch active Mappe from a template | direct |
| 2 | `galley_status` | Compact outline: sheets, block ids/types/hashes, pages, overflow, stale links, proposals | read |
| 3 | `galley_read_block` | Verbatim content of specific block ids | read |
| 4 | `galley_edit_block` | `op: insert \| patch \| move \| remove \| batch` (the only writer besides annotations) | insert direct; patch/move/remove → proposal iff `origin==='human'` (spec 01 §7) |
| 5 | `galley_annotate` | Attach/resolve/list margin notes (*Randnotizen*) — never touches block text | direct |
| 6 | `galley_export` | Compile packet to `.pdf` / `.docx` / `.typ` / `.tex` / `.md` | direct |

## 2. Common conventions

- Every tool runs against the **active packet** (spec 01 §8); none takes a packet id except
  `galley_open`. No active packet → `GALLEY_NO_ACTIVE_PACKET` (every tool, uniformly).
- Block/sheet resolution: `sheetId` optional → active sheet; block ids are packet-scoped,
  resolved same-sheet-first then any sheet.
- **Receipts end with proof state** whenever the touched sheet's proof is known:
  `type SheetProofReceipt = { pages: number; perPage: { wPt: number; hPt: number }[];
  lastPageLineCount: number; overflowLinesOnLastPage: number; compiledAtRev: number } | null`
  (field semantics: spec 03 §7; naming binding here).
- `overflowLinesOnLastPage` is `0` unless `geometry.targetPages` is set AND `pages > targetPages`.
- Error envelope (tools): `{ ok: false, code: '<GALLEY_…>', fields: Record<string,string>,
  hint?: string }` — `code` is the stable typed code (guardrail 5), `fields` carries structured
  detail for `en`/`de` localization, **no English sentences as codes**.
- All mutating receipts carry the new `rev`.

## 3. Typed error codes (complete v1 set)

`GALLEY_NO_ACTIVE_PACKET` · `GALLEY_PACKET_NOT_FOUND` · `GALLEY_SHEET_NOT_FOUND` ·
`GALLEY_BLOCK_NOT_FOUND` · `GALLEY_BLOCK_TYPE_MISMATCH` · `GALLEY_DEPENDENCY_CYCLE` ·
`GALLEY_ASSET_NOT_FOUND` · `GALLEY_ASSET_LIMIT_EXCEEDED` · `GALLEY_PROPOSAL_NOT_FOUND` ·
`GALLEY_PROPOSAL_CONFLICT` (fields: `baseHash`, `currentHash`) · `GALLEY_ANNOTATION_NOT_FOUND` ·
`GALLEY_TYPST_COMPILE_ERROR` (fields: `arm`, `diagnostics`: typst error text incl. block marker) ·
`GALLEY_EXPORT_FAILED` · `GALLEY_INVALID_PARAMS` (fields: `op`, `param`).

## 4. Tool contracts

### 4.1 `galley_open`

```json
{ "type": "object", "additionalProperties": false,
  "properties": {
    "id":       { "type": "string", "description": "switch to existing packet (exclusive with create fields)" },
    "template": { "enum": ["arbeitsblatt", "rfc", "generic"], "default": "generic" },
    "title":    { "type": "string" },
    "sheets":   { "type": "array", "items": { "type": "object", "properties": {
                   "id": { "type": "string" }, "title": { "type": "string" } },
                   "required": ["title"] } },
    "geometry": { "type": "object", "properties": {
                   "paper": { "enum": ["a4", "letter"] },
                   "margin": { "type": "object", "properties": {
                     "top": { "type": "number" }, "right": { "type": "number" },
                     "bottom": { "type": "number" }, "left": { "type": "number" } } } } }
  } }
```

`id` XOR create-fields (else `GALLEY_INVALID_PARAMS`). Receipt:

```ts
{ ok: true, packetId: string, title: string, rev: number, activeSheetId: string,
  sheets: { id: string; title: string; targetPages: number | null;
            blocks: { id: string; type: BlockType }[] }[],
  proof: SheetProofReceipt | null }
```

### 4.2 `galley_status`

Params: `{ sheetId?: string }` (omit = all sheets). Receipt:

```ts
{ ok: true, packetId: string, rev: number, activeSheetId: string,
  sheets: { id: string; title: string; targetPages: number | null;
            blocks: { id: string; type: BlockType; hash: string; origin: 'human' | 'agent';
                      words: number; preview: string; stale: boolean }[] }[],   // preview: first 60 chars, inlines flattened
  proofs: { sheetId: string; pages: number; lastPageLineCount: number;
            overflowLinesOnLastPage: number; compiledAtRev: number }[],
  staleDependents: { id: string; origin: string; sinceHash: string }[],
  proposals: { id: string; targetBlockId: string; status: string; createdAtRev: number }[],
  annotations: { id: string; blockId: string; author: 'human' | 'agent'; resolved: boolean; preview: string }[] }
```

### 4.3 `galley_read_block`

Params: `{ sheetId?: string, blockIds: string[] }` — 1..8 ids. Receipt:

```ts
{ ok: true, blocks: { id: string; sheetId: string; type: BlockType;
                      content: Record<string, unknown>;   // full content fields (bodies verbatim)
                      hash: string; dependsOn: DepEdge[]; origin: 'human' | 'agent';
                      stale: StaleInfo | null }[] }
```

### 4.4 `galley_edit_block` (the writer)

```json
{ "type": "object", "additionalProperties": false, "required": ["op"],
  "properties": {
    "op":           { "enum": ["insert", "patch", "move", "remove"] },
    "sheetId":      { "type": "string" },
    "blockId":      { "type": "string" },
    "block":        { "type": "object",
      "description": "insert only — full new block minus id/hash; id auto-assigned (b<seq>)" },
    "afterBlockId": { "type": "string", "description": "insert/move: position after this block" },
    "index":        { "type": "integer", "minimum": 0, "description": "insert/move: 0-based absolute position (default: append)" },
    "content":      { "type": "object", "description": "patch only — partial content-fields update (deep-merged per type; body: replace whole Inline[] unless 'body' given as array)" },
    "slot":         { "type": "object", "description": "patch: new LayoutSlot" },
    "dependsOn":    { "type": "array", "items": { "type": "string" },
      "description": "patch: full replace of dependency edge target ids (sinceHash refreshed to current origin hashes)" },
    "toSheetId":    { "type": "string", "description": "move: cross-sheet target" } } }
```

Per-op required fields: `op` is the only schema-level `required` property (`sheetId` is **optional**
across all ops — resolved from `blockId`'s owning sheet on `patch`/`move`/`remove`, or defaulting to
the packet's first/active sheet on `insert`). `insert` → `block`; `patch` → `blockId` + ≥1 of
`patch|content|slot|dependsOn`; `move` → `blockId` + `toBeforeId|toAfterId|afterBlockId|index|toSheetId`;
`remove` → `blockId`. `block.type` must match its payload keys (`GALLEY_BLOCK_TYPE_MISMATCH`); `header`
and `heading` slots forced `full`; unknown `dependsOn` id → edge kept, block flagged
`stale_missing_origin` (spec 01 §6) — not an error (ids may be created later).

Receipt:

```ts
{ ok: true, applied: boolean,                    // false iff a proposal was created
  block: { id: string; type: BlockType; hash: string } | null,
  proposal: { id: string; targetBlockId: string; baseHash: string } | null,
  rev: number,
  proof: SheetProofReceipt | null,               // touched/created sheet
  staleDependents: string[] }                    // block ids newly stale by this change
```

**Proposal rule (spec 01 §7 restated for the model):** `patch` / `move` / `remove` on `origin==='human'` →
`applied: false`, `proposal` set; the model must tell the human to accept/revert in the pane or
ask for the edit to be re-issued. `insert` and mutations on `origin==='agent'` in `auto` mode apply directly (`applied: true`).

### 4.5 `galley_annotate`

```json
{ "type": "object", "additionalProperties": false, "required": ["op"],
  "properties": {
    "op":            { "enum": ["add", "resolve", "list"] },
    "blockId":       { "type": "string" },
    "body":          { "type": "string", "maxLength": 800, "description": "add only" },
    "annotationId":  { "type": "string", "description": "resolve only" },
    "includeResolved": { "type": "boolean", "default": false } } }
```

Receipt: `{ ok: true, rev, annotation?: MarginAnnotation, annotations?: MarginAnnotation[] }`.
`add` on a block with pending proposal → allowed (notes are orthogonal, spec 01 §4).

### 4.6 `galley_export`

```json
{ "type": "object", "additionalProperties": false,
  "properties": {
    "format":   { "enum": ["pdf", "docx", "typ", "tex", "md"] },
    "sheetIds": { "type": "array", "items": { "type": "string" } } } }   // default: all sheets
```

Receipt: `{ ok: true, files: { sheetId: string; path: string; format: string; pages: number | null;
sizeBytes: number; sha256: string }[] }` — paths under `<cwd>/galley-exports/` (workspace-relative
in the receipt). `typ` export = the deterministic `.typ` source (spec 03 §4) — the "print source".
`pdf` uses the active arm's PDF output; `docx` the in-process OOXML builder (spec 03 §8).
Compile failure → `GALLEY_TYPST_COMPILE_ERROR` with `diagnostics` naming the offending block id
(marker attribution, spec 03 §4.3).

## 5. HTTP routes (pane face, guardrail 4 — polling, no websockets)

Registered via `ctx.webServer.register({ kind: 'exact'|'prefix', path, handler })`, each wrapped
in `ctx.effect(() => unregister, label)` (sibling pattern, `dsh-web-missions` `routes.ts`);
dynamic suffixes matched in-handler (no pattern routes exist). JSON bodies ≤ 64 KB. All routes
answer `{ ok: true|false, … }`; errors `{ ok: false, code, fields }` with HTTP status
404-not-found / 400-bad / 409-conflict / 500-other.

| Route | Method | Semantics |
|---|---|---|
| `/api/galley/health` | GET | `{ ok, name: 'dsh-galley', version, arm: 'native'\|'wasm'\|'cli', typst: <arm version>, sample: { pages, pdfBytes, svgBytes, ms } \| null, time }` — `sample` = in-process arm probe |
| `/api/galley/state?rev=N&cwd=…` | GET | `304` if `N === store.rev`; else `200` full pane payload (§5.1, incl. `packets[]`, `templates[]`, `preflight[]`) |
| `/api/galley/edit` | POST | writer + pane CRUD ops (`source: 'human'\|'agent'`) |
| `/api/galley/proposal/:id/decide` | POST | `{ action: 'accept' \| 'revert' \| 'accept-all' }` → receipt `{ proposal, block, rev, proof }`; stale base → `409 GALLEY_PROPOSAL_CONFLICT` + status `conflicted` |
| `/api/galley/export` | POST | body = `galley_export` params → writes `<cwd>/galley-exports/…` + returns `{ ok: true, files }` |
| `/api/galley/download?path=…&cwd=…` | GET | streams a file strictly confined inside `<cwd>/galley-exports/` with `Content-Disposition: attachment` for 1-click browser download |

**Route-only ops on `/api/galley/edit`** (userland workbench CRUD — not LLM tools, keeping the model's tool count locked at 6):
- **Mappe CRUD:** `open` (create/switch), `packet-rename`, `packet-duplicate`, `packet-delete`, `packet-set-review-mode` (`'auto' | 'review'`), `template-save` (saves current packet structure into `.dsh/galley/templates/<slug>.json`), `template-delete`.
- **Sheet CRUD:** `sheet-add` (`title`, `geometry`), `sheet-rename`, `sheet-remove` (refused if last sheet), `sheet-reorder`, `update-geometry` (`targetPages`, `paper`, `orientation: 'portrait'|'landscape'`).
- **Assets, Notes & History:** `insert-asset` (base64 byte ingest + optional block slot bind), `annotate-add`, `annotate-resolve`, `annotate-unresolve`, `undo`, `redo`.

### 5.1 `GET /api/galley/state` payload (sent only when rev advanced)

```ts
{ ok: true, rev: number, packetId: string, title: string, activeSheetId: string,
  sheets: { id: string; title: string; geometry: PageGeometry;
            blocks: Block[];                     // full blocks incl. body inlines (editor source of truth)
            annotations: MarginAnnotation[];
            proposals: BlockProposal[] }[],      // pending + recently decided
  staleDependents: { id: string; origin: string; sinceHash: string }[],
  proofs: { sheetId: string; pages: number; perPage: { wPt: number; hPt: number }[];
            lastPageLineCount: number; overflowLinesOnLastPage: number;
            compiledAtRev: number;
            svgPages: string[] }[] }             // base64 data-URIs; shipped only on rev change
```

SVG rides the change event only (polls that return 304 ship nothing) — ~170 KB/page is fine at
that frequency (spec 03 §1). Human edits and agent tools converge on the same commit path
(spec 01 §8), so pane and model always observe the same `rev`.

## 6. `agent/pre-step` inject (KV-cache law, memento-adapted)

**Law (guardrail 2):** never mutate `systemPrompt` on block edits. On each `agent/pre-step`,
splice **one** plugin-attributed `UserMessage` **only when state changed since the last
injection**; otherwise splice nothing (bytes of the durable log stay fixed → KV-cache preserved).

```ts
declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    'dsh-galley': { kind: 'dsh-galley'; form: 'galley-delta'; version: 1;
                    packetId: string; rev: number }   // rev = packet rev AFTER this delta
  }
}
```

**Message text (≤ 200 tokens, en, whole-Mappe structural awareness to prevent block tunnel-vision):**

```
[dsh-galley · Mappe "<title>" · rev <rev> · mode <auto|review>]
Outline:
  s1 "<title>" (1p, +0 overflow): b1 header "…", b2 source_text "…", b3 task "…"
  s2 "<title>" (1p): b4 heading "…", b5 answer(→b3, STALE) "…"
Changed since rev <prev>: b3 (task)
Preflight: b5 stale (origin b3 changed); p-1 pending on b3
```

Why include the compact `Outline` lines on delta turns: in educational/technical authoring, mistakes
caused by editing one block without seeing sibling sheets/blocks are fatal. Giving the 1-line-per-sheet
structural map (~120–180 tokens) whenever `rev` advances ensures the model always sees cross-sheet
relationships while still calling `galley_read_block` for verbatim bodies (0 tokens spliced on turns
where `rev === lastInjectedRev` → KV-cache preserved).

**Dedup / resume rules** (memento `inject.ts` pattern, extended for repeatable deltas):

1. Per-session state in a `WeakMap<Session, { lastInjectedRev: number; failed: boolean }>`;
   `prepare` computes the delta for `rev > lastInjectedRev` (or `lastInjectedRev === 0` on a
   session whose packet became active).
2. No delta (no hash changes, no stale set change, no proposal set change, no proof-receipt
   change) → return the step decision **untouched**.
3. Splice anchor: after the last claimed message index (same as memento: direct prompt precedes,
   driver-appended context follows).
4. Resume detection: scan the session surface **backwards** for a `user/message` event with
   `source.kind === 'dsh-galley'`; the max `source.rev` found = `lastInjectedRev` (the rev lives
   in the durable `MessageSourceMap` entry — no separate bookkeeping file).
5. Fail-open: any error → log at most once per session, return the decision untouched; never
   break the step (memento `recordFailure` pattern).
6. Headless sessions (no pane) get the same inject — tools + inject must work without `dsh web`
   (host `inject = ['tools']`, webServer nested, sibling pattern).

## 7. Skill outline — `skills/galley-workflow/SKILL.md` (registered on `ctx.skills`)

Ritual taught to the model (host body, not host logic):

1. **Open:** `galley_open` (template `arbeitsblatt` for lesson packets; `rfc` for engineering
   docs). One Mappe per project; switch with `id`.
2. **Survey:** `galley_status` — read the outline (ids, types, pages, overflow, stale) before
   editing. Never dump whole documents into the prompt; read blocks on demand
   (`galley_read_block`, ≤ 8 ids/call).
3. **Build:** `galley_edit_block` insert sheet by sheet: `header` first, then `source_text`
   (set `lineNumbers: { every: 5 }` for texts with marginal numbers), `task` blocks, and
   mirrored `answer` blocks on the Erwartungshorizont sheet with
   `dependsOn: [task id]`.
4. **Check the receipt:** every edit returns `proof` — if `overflowLinesOnLastPage > 0`, fix
   (trim/reshape the block, change `slot`, or raise `targetPages` via re-open) and re-check.
5. **Respect proposals:** when `applied: false`, say so to the human ("proposal on block b3 —
   accept or revert in the Galley pane"); do not retry the same patch until they respond.
6. **Lektorat:** `galley_annotate` for curriculum/operator hints, pacing warnings, citation
   checks — never patch human text just to add a note.
7. **Export & present:** `galley_export` (format per request: `docx` for Word-editable,
   `pdf` for print, `typ` for the source), then surface the returned paths with `present`.

**German exemplar (Arbeitsblatt + Erwartungshorizont):** s1 = `header`
(Fach: Mathematik · Klasse: 8 · Datum · Name + title "Brüche: Addieren") → `prose` instructions →
`source_text` (the text, `lineNumbers: { every: 5 }`, `slot: { mode: 'media-right', asset: a1 }`)
→ tasks `b5..b8` → card-grid task (`slot: { mode: 'card-grid', columns: 3, cardHeightCm: 6 }`,
cut-out matching game). s2 = mirrored `answer` blocks `b9..b12`, each
`dependsOn: [b5..b8]`. Model keeps s1 at `targetPages: 1` (watch the overflow receipt) and
writes s2 as 1 page of `Lösung:` lines. **RFC workflow:** single sheet, `header` (title +
metadata fields), `prose` problem → `task`-style numbered sections → `table` for alternatives →
`callout` for open questions; no `targetPages`.

## 8. Cordis Service Face (`ctx.galley`) — Bounded Context & Leaf Composition

`dsh-galley` strictly owns **typesetting & block-sheet co-authoring** (*Setzerei*). It must never
grow into a monolith holding domain-specific template zoos, RAG/corpus indexers, or 2D freeform
canvas editors. Instead, the host face registers `ctx.provide('galley')` (`ctx.galley`) exposing
clean, `ctx.effect`-disposable extension seams for sibling leaf bundles:

```ts
export interface GalleyPreflightWarning {
  code: string                 // e.g. 'GALLEY_STALE_BLOCK' | 'GALLEY_UNANSWERED_TASK' | companion code
  severity: 'info' | 'warn' | 'error'
  sheetId?: SheetId
  blockId?: BlockId
  message: string
}

export interface GalleyService {
  /** Register a domain template blueprint (e.g. Didaktischer Plan, Notenliste, Akqui). Returns disposer. */
  registerTemplate(blueprint: GalleyTemplateBlueprint): () => void
  /** List built-in + Cordis-registered + workspace-saved templates. */
  listTemplates(cwd?: string): GalleyTemplateBlueprint[]
  /** Register a deterministic preflight checker (e.g. RAG citation check from dsh-fundus). Returns disposer. */
  registerPreflight(id: string, check: (packet: GalleyPacket, cwd: string) => GalleyPreflightWarning[]): () => void
  /** Programmatic store access for companion leaf plugins (e.g. a 2D Sitzplan/diagram plugin pushing an SVG asset). */
  getStore(cwd?: string): GalleyStore
}
```

## 9. Decision log

| Decision | Value |
|---|---|
| Tool count | 6 (consolidated from 9; justification §1; `sheetId` optional on `galley_edit_block`) |
| Writer | single `galley_edit_block` with `op` discriminator |
| Proposal trigger | `reviewMode==='review'` (all agent ops) OR (`op==='patch'` ∧ `origin==='human'`) — accept keeps `origin='human'` |
| Pane transport | rev-tagged polling, `304`/`200`, no websockets + `/api/galley/download` attachment stream |
| Inject | one plugin-attributed UserMessage, delta-only, compact cross-sheet structural outline + preflight |
| Skill | `galley-workflow` (ritual §7), registered on `ctx.skills` |
| Bounded context | `ctx.galley` Cordis service (`registerTemplate`, `registerPreflight`, `getStore`); no RAG or 2D canvas in core |
