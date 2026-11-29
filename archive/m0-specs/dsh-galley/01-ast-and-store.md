# Spec 01 — AST, Block Model & Store (`dsh-galley`)

**Status:** decision-complete. Companion specs: [02 tools & inject](./02-tools-and-inject.md) · [03 typst & exporters](./03-typst-and-exporters.md) · [04 client pane & UX](./04-client-pane-and-ux.md) · [05 milestones & gates](./05-milestones-and-gates.md).
This file is the **type authority**: names/fields defined here are binding in all other specs.

---

## 1. Core types

```ts
type PacketId  = string   // `p-<base32 8>`; also the on-disk dir name
type SheetId   = string   // `s1`, `s2`, … — stable per packet
type BlockId   = string   // `b1`, `b2`, … — stable per sheet, never reused within a packet

interface GalleyPacket {
  id: PacketId
  template: string                 // built-in ('arbeitsblatt' | 'rfc' | 'generic') or custom/Cordis template id
  title: string                    // Mappe title (e.g. "Klasse 8 · Brüche")
  reviewMode?: 'auto' | 'review'   // default 'auto'; when 'review', ALL agent mutations stage proposals (§7)
  rev: number                      // monotonically increasing; +1 per committed change (incl. undo/redo/proposals)
  createdAt: string                // ISO-8601 UTC
  updatedAt: string
  sheetOrder: SheetId[]            // display order
  sheets: Record<SheetId, GalleySheet>
  nextBlockSeq: number             // per-packet block id allocator (ids unique across sheets)
  nextProposalSeq: number
  nextAnnotationSeq: number
  nextAssetSeq: number
}

interface GalleySheet {
  id: SheetId
  title: string                    // 'Arbeitsblatt', 'Erwartungshorizont', …
  geometry: PageGeometry
  blocks: Block[]                  // FLAT, ordered — guardrail 1, no nested trees
}

interface PageGeometry {
  paper: 'a4' | 'letter'
  orientation?: 'portrait' | 'landscape' // default 'portrait'; 'landscape' emits Typst `flipped: true`
  margin: { top: number; right: number; bottom: number; left: number }   // cm
  targetPages?: number             // fit target, e.g. 1 for a one-page worksheet; undefined = unbounded
}

interface GalleyTemplateBlueprint {
  id: string                       // slug, e.g. 'didaktischer-plan'
  title: string
  description?: string
  sheets: {
    id: SheetId
    title: string
    geometry: PageGeometry
    starterBlocks: Record<string, unknown>[] // block payloads materialized with fresh ids on open
  }[]
}
```

Packet templates are **scaffolding only**: `galley_open` (spec 02) materializes them into empty
sheets + a `header` block (arbeitsblatt) — the model then fills content with `galley_edit_block`.

## 2. Inline rich text (v1 subset — frozen)

```ts
type Inline =
  | { t: 'text';    v: string }                       // NFC-normalized; '\n' → space at ingest
  | { t: 'strong';  c: Inline[] }
  | { t: 'emph';    c: Inline[] }
  | { t: 'code';    v: string }                       // monospaced run
  | { t: 'cloze';   hint?: string }                   // Lückentext: underlined blank of hint length
  | { t: 'math';    v: string }                       // Typst math-mode source WITHOUT $…$ delimiters
  | { t: 'newline' }                                  // forced line break within a block
```

Rules: no nesting beyond the shapes above; `strong.c`/`emph.c` may contain any Inline except
`newline`; `math.v` is trusted math-mode syntax (compile errors are attributed, spec 03 §6);
max depth 3; max 5 000 nodes per block.

## 3. Block union

```ts
interface BlockBase {
  id: BlockId
  type: BlockType
  hash: string                       // sha256 hex, §5
  dependsOn: DepEdge[]               // e.g. answer → task
  slot: LayoutSlot
  origin: 'human' | 'agent'          // provenance; drives proposal rule (spec 02 §4)
  updatedAt: string
  stale: StaleInfo | null            // derived, never persisted as input (§6)
}
type BlockType = 'header' | 'heading' | 'prose' | 'source_text' | 'task' | 'table' | 'callout' | 'answer'

interface HeaderBlock   extends BlockBase { type: 'header';
  fields: { titel: string; fach?: string; klasse?: string; datum?: string; name?: string } }
interface HeadingBlock  extends BlockBase { type: 'heading'; level: 1 | 2 | 3; numbered?: boolean; body: Inline[] }
interface ProseBlock    extends BlockBase { type: 'prose';       body: Inline[] }
interface SourceTextBlock extends BlockBase { type: 'source_text';
  title?: string; body: Inline[]; lineNumbers?: { every: number; start?: number } }  // 5,10,15 → { every: 5 }
interface TaskBlock     extends BlockBase { type: 'task';   body: Inline[] }          // number auto: position among tasks on sheet
interface TableBlock    extends BlockBase { type: 'table';  headers: Inline[][]; rows: Inline[][] }
interface CalloutBlock  extends BlockBase { type: 'callout'; tone: 'info' | 'hint' | 'warning'; body: Inline[] }
interface AnswerBlock   extends BlockBase { type: 'answer'; body: Inline[] }          // taskRef via dependsOn
type Block = HeaderBlock | HeadingBlock | ProseBlock | SourceTextBlock | TaskBlock | TableBlock | CalloutBlock | AnswerBlock

interface LayoutSlot {
  mode: 'full' | 'media-right' | 'media-left' | 'two-column' | 'card-grid'
  asset?: AssetRef                   // required for media-right/media-left
  columns?: 2 | 3 | 4                // card-grid only (default 3)
  cardHeightCm?: number              // card-grid only (default 6)
}

interface AssetRef { id: string; path: string; alt: string; widthCm?: number }
// path is packet-relative: 'assets/a1.png' (§10)

interface DepEdge { id: BlockId; sinceHash: string; at: string }
// edge means: "I was last synced when my dependency's hash was sinceHash"

interface StaleInfo { state: 'stale_dependency' | 'stale_missing_origin'; origin: BlockId; sinceHash: string }
```

**Slot constraints:** `header` and `heading` blocks are always `{ mode: 'full' }` (enforced at
ingest, `GALLEY_BLOCK_TYPE_MISMATCH`). `card-grid` cells are filled from the block's `body` items (one
top-level Inline text run/item per cell; extra items overflow to a second row). `two-column`
splits `body` into two balanced chunks at a whitespace boundary (spec 03 §5.4).

## 4. Proposals, annotations, undo

```ts
interface BlockProposal {
  id: string                          // `p-<seq>` packet-scoped
  sheetId: SheetId
  targetBlockId: BlockId
  baseHash: string                    // target's hash at proposal time
  before: Record<string, unknown>     // full content fields of target at proposal time (UI diff source)
  after: Record<string, unknown>      // proposed content fields
  slotAfter?: LayoutSlot
  dependsOnAfter?: DepEdge[]
  status: 'pending' | 'accepted' | 'reverted' | 'conflicted'
  createdAt: string
  createdAtRev: number
  decidedAt?: string
}

interface MarginAnnotation {          // Randnotiz — non-destructive
  id: string                          // `n-<seq>`
  sheetId: SheetId
  blockId: BlockId
  author: 'human' | 'agent'
  body: string                        // plain text, ≤ 800 chars
  resolved: boolean
  createdAt: string
}

interface UndoEntry {
  seq: number
  at: string
  source: 'human' | 'agent'
  op: 'insert' | 'patch' | 'move' | 'remove' | 'sheet-add' | 'sheet-remove'
  sheetId: SheetId
  blockId: BlockId | null             // null for structural ops
  before: Record<string, unknown> | null   // content fields (or null)
  after: Record<string, unknown> | null
}
```

**Undo ring:** bounded FIFO, **max 50 entries** per packet, one ring + cursor (undo walks
backwards, redo forwards; a new mutation truncates entries after the cursor). Undo/redo are
themselves committed changes (`rev++`, journaled). Every entry records `before`/`after` content
fields so the inverse op is pure data — no history of ops to replay.

## 5. Content hashing (binding rule)

```
hashable(block) = {
  type, slot, dependsOn,
  …contentFields(block.type)          // the type's payload fields (§3), recursively:
}                                     // header→fields, heading→{level,numbered?,body},
                                       // prose/task/callout/answer→body,
                                       // source_text→{title?,body,lineNumbers?}, table→{headers,rows}
hash = sha256( canonicalJson( hashable(block) ) )
```

`canonicalJson`: recursive key sort (string keys, lexicographic), no whitespace, `JSON.stringify`;
all strings **NFC-normalized** before hashing. Excluded (identity/metadata, never content):
`id`, `hash`, `stale`, `origin`, `updatedAt`. `dependsOn` IS content (structural). Recomputed on
every commit; a commit is rejected if the stored hash of a changed block doesn't match the
recomputed one (integrity invariant).

## 6. `dependsOn` staleness (deterministic, 0 tokens)

Pure function, re-run on load and after every commit (topological order; cycle →
`GALLEY_DEPENDENCY_CYCLE` rejects the commit):

```
for block B, for edge d in B.dependsOn:
  origin = block d.id on same sheet, else any sheet, else undefined
  B.stale =
    !origin                            ? { state: 'stale_missing_origin', origin: d.id, sinceHash: d.sinceHash }
    : origin.hash !== d.sinceHash      ? { state: 'stale_dependency',     origin: d.id, sinceHash: d.sinceHash }
    : (next edge or null)
```

Worked example: `sol-2` (answer) has edge `{ id: 'b7', sinceHash: '9f3a…' }`. Human edits task
`b7` → hash becomes `c41d…` → `sol-2.stale = { state: 'stale_dependency', origin: 'b7',
sinceHash: '9f3a…' }`. **Un-staling:** accepting a proposal on `sol-2`, or re-creating it,
rewrites its edges with `sinceHash = origin.hash` at that moment. Transitivity is free: recompute
runs over all edges every time (`sol-3` depending on `sol-2` goes stale when `sol-2`'s hash
changes). No LLM is involved anywhere (guardrail 2 prerequisite).

## 7. Provenance & the direct-vs-proposal rule (M2.5 revision — unified review gate)

Two complementary mechanisms protect human work without creating friction during blank-sheet drafting:

1. **Packet-level `reviewMode` (`'auto' | 'review'`, default `'auto'`, 1-click toggle in pane header):**
   - **`'review'` (Locked / Co-edit mode):** **Every** agent-attributed mutation (`insert`, `patch`, `move`, `remove`) stages a pending proposal (`applied: false`) for human approval (`Accept` / `Accept All` / `Revert`).
   - **`'auto'` (Drafting mode):** Agent `insert` and `patch`/`move`/`remove` on `origin === 'agent'` apply directly (`applied: true`); agent `patch`, `move`, or `remove` targeting an `origin === 'human'` block **stages a proposal** so settled human prose and layout order are never silently overwritten or deleted even in `auto` mode.
2. **Ownership rule (fixes M1 ownership-flip bug):**
   - Direct human pane edits always set `origin = 'human'`.
   - **`accept` on a proposal sets `origin = 'human'`** (human-approved / settled — *never* `'agent'`, because accepting a copy-editor's suggestion must not surrender ownership of the paragraph back to unguarded agent rewrites), and refreshes outgoing `dependsOn` `sinceHash` edges (§6).
   - Direct agent `insert` (in `'auto'` mode) sets `origin = 'agent'` so the agent can iterate on its own freshly drafted blocks until a human edits or locks them.

## 8. In-memory store model & template blueprints

One process-global **active packet** per cwd store (v1 single workbench). Store =
`{ packet: GalleyPacket | null, undo: Ring<UndoEntry>, proposals: Record<pid, BlockProposal>,
annotations: Record<nid, MarginAnnotation>, proof: Map<SheetId, SheetRender | null> }`
(`SheetRender` in spec 03 §7). All mutations go through **one commit path**:
validate → apply → recompute hashes → recompute staleness → `rev++` → push undo entry →
journal write (debounced) → invalidate proof for touched sheet. The commit path is the ONLY
place `rev` changes — tools (spec 02) and routes (spec 02 §5) share it.

## 9. Journal layout & crash safety

```
<cwd>/.dsh/galley/
  active.json                   # { packetId: PacketId }
  templates/
    <slug>.json                 # user-saved GalleyTemplateBlueprint ("Save Mappe as Template")
  <packetId>/
    packet.json                 # full GalleyPacket (sheets, blocks, geometry, reviewMode)
    proposals.json              # GalleyProposal[] (all statuses)
    annotations.json            # GalleyAnnotation[]
    undo.json                   # snapshot ring (≤ 50)
    redo.json                   # forward redo stack (cleared on new mutation)
    journal.json                # last 3 commit entries
    assets/
      a1.png  a2.jpg  …         # media (§10)
```

**Atomic writes:** every JSON write = serialize → `<name>.json.tmp-<rand6>` → `fsync` →
`rename()` over target. Crash mid-write → previous generation intact; orphan `.tmp-*` files are
swept on load. Autosave: debounced 500 ms after any commit + immediate on `galley_export` and
pane `beforeunload` ping. **Lifecycle (resolves CONTEXT §4.4):** the journal under
`.dsh/galley/` IS the persistence layer — always on, no "Save" needed to not lose work.
"Save/Export" (spec 02 `galley_export`) additionally materializes **deliverables** into
`<cwd>/galley-exports/` as workspace files the user can open or `present`. Volatile workbench ≠
ephemeral: nothing user-visible exists only in RAM.

## 10. Media asset store (resolves CONTEXT §4.3)

Pane paste/attach and (later) agent-provided bytes land in `<cwd>/.dsh/galley/<packetId>/assets/`
as `a<seq>.<ext>`, registered in a packet-scoped `assets: Record<AssetId, AssetMeta>`
(`{ id, path, bytesSha256, mimeType, widthPx, heightPx }`; metadata in `packet.json`, bytes in
`assets/`). Block `slot.asset` references by `id` only; `path` is derived. Limits: 20 MB per
asset, 100 MB per packet, extensions `png|jpg|jpeg|webp|svg` (svg rasterized on ingest).
Deletion: an asset is removed when no block references it (GC at journal write).

## 11. Error codes introduced here (full table in spec 02 §3)

`GALLEY_NO_ACTIVE_PACKET`, `GALLEY_PACKET_NOT_FOUND`, `GALLEY_SHEET_NOT_FOUND`,
`GALLEY_BLOCK_NOT_FOUND`, `GALLEY_BLOCK_TYPE_MISMATCH`, `GALLEY_DEPENDENCY_CYCLE`,
`GALLEY_ASSET_NOT_FOUND`, `GALLEY_ASSET_LIMIT_EXCEEDED`.

## 12. Decision log (open questions settled by this spec)

| CONTEXT §4 | Resolution |
|---|---|
| 3. v1 block union | §2–§3: 8 block types (incl. `heading` — carried from the existing M0 skeleton's kind list), frozen `Inline` subset (bold/italic/code/cloze/math/newline), `LayoutSlot` 5 modes |
| 3. media asset store | §10: `<packetId>/assets/`, id refs, GC at journal write |
| 4. persistence lifecycle | §9: always-on atomic journal (crash-safe) = persistence; exports = separate deliverables |
| — | hash rule §5, staleness §6, provenance §7, undo ring 50 §4 |
