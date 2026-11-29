# Spec 04 — Client Pane & UX (rightbar, polling editor) (`dsh-galley`)

**Status:** decision-complete. Routes/payload from [02 §5](./02-tools-and-inject.md); types from [01](./01-ast-and-store.md).
Sibling reference implementations: `dsh-web-missions` client (registration + polling), `dsh-gpu-monitor`
(inline-SVG rendering), `dsh-skill-office` (pane styling + light/dark). The pane is **CJS React via
`__ModuleLoader__`** (guardrail 6: the client never imports the core; no `import` of `@deepseek-ai/*`
in bundle output), registered like `dsh-web-missions/src/client/index.tsx`:

```tsx
export const name = 'dsh-galley'
export const inject = ['slots', 'sidebarRightTabs']

export function apply(ctx: {
  sidebarRightTabs: { register(d: unknown): void }
  slots: { inject(slot: string, el: unknown): void }
  effect(fn: () => void | (() => void), label: string): void
}) {
  ctx.sidebarRightTabs.register({ id: 'dsh-galley', title: 'Galley', icon: 'galley',
    content: <GalleyPane/> })
  ctx.slots.inject('sidebar.right.pane.tab', /* tab button el */)
  ctx.effect(() => disposePolling, 'dsh-galley: polling cleanup')
}
```

## 1. Client state model

```ts
interface GalleyViewState {
  payload: StatePayload | null        // §5.1 shape from 02 (last 200 response)
  rev: number | null                  // last rev we rendered
  polling: boolean
  paneMode: 'wide' | 'narrow'
  selectedSheetId: string | null
  selectedBlockId: string | null
  editorDirtyBlockId: string | null   // block with local (uncommitted) edits
  proposalFocus: string | null        // proposal id the diff overlay is showing
  exportBusy: boolean
}
```

Single source of truth = the last `200` payload (host rev-tagged). The client holds **no** block
content of its own except the in-progress editor buffer (per block, keyed by block id + base
hash — discarded if base hash mismatched, §4).

## 2. Polling protocol (no websockets — guardrail 4)

1. On mount: `GET /api/galley/health` (arm badge + version in the pane footer; `500`/missing →
   "host offline" state). Then `GET /api/galley/state?rev=<localRev>`.
2. `200` → replace `payload`, `localRev = rev`, re-render; schedule next poll **immediately
   (0 ms)** for one catch-up tick, then **2 s** interval.
3. `304` → no change; next poll in 2 s. After **any** POST the pane makes (edit/decide/export),
   poll **1 s** for one tick (tighter convergence), then back to 2 s.
4. Network error → retry with 2 s backoff, show a thin amber "reconnecting" strip (never an
   error page — the pane degrades, the host may be busy).
5. Tab hidden (`document.hidden`) → poll every 10 s (battery; data loss impossible, server owns truth).

## 3. Pane modes (resolves CONTEXT §4.2)

- **Wide mode** (sidebar ≥ 480 px, default on desktop): vertical split — top 55 % = **Fahnenabzug**
  (proof pages, stacked, zoom-to-fit), bottom 45 % = **block tray**.
- **Narrow mode** (sidebar < 480 px, or user toggle): segmented control at top
  `[Proof | Blocks]`; one at a time, full height.
- Both modes: 28 px header row with `Mappe <title> · rev <N> · arm badge · pages per sheet ·
  export button`. The mode is auto by width; the user toggle persists in `localStorage`.
- Proof pages render the host's `svgPages` data-URIs as inline `<svg>` (no `img`, no canvas —
  same technique as gpu-monitor; SVGs are host-produced, never re-rendered client-side).
  Page footer per page: `Seite <i> von <n> · <w>×<h> pt` and, when `overflowLinesOnLastPage > 0`
  and this is the last page, an amber strip: `+<n> Zeilen über <target> Seiten`.

## 4. Block tray & zero-latency editing

Each block = one tray row: `[type-icon] b3 · task · "Brüche: Addieren …" (60-char preview)
[stale-flag] [proposal-badge] [annotation-count]`. Click → expand to editor:

1. Editor renders the block's content as a small structured editor (not a free textarea):
   text runs inline-editable via `contenteditable` segments; `strong/emph` toggle buttons;
   `cloze` = underlined blank input; `math` = monospace input (placeholder `x^2`);
   `source_text.lineNumbers.every` = number input; `heading` = level select (1–3) +
   numbered toggle.
2. **0 ms local rule:** keystrokes mutate the **local** editor buffer only; no network per key.
   The tray row + proof stay on the last committed rev.
3. **Commit** on blur, `Ctrl/⌘+Enter`, or the "Apply" button: `POST /api/galley/edit`
   `{ op: 'patch', blockId, patch: <from buffer>, baseHash, source: 'human' }`.
4. **`409` Race Safety (M2.5 hard rule):** `onCommitPatch` returns `{ ok: boolean; status: number }`.
   Only when `ok === true` may the editor clear `dirty: false`. On `409 GALLEY_PROPOSAL_CONFLICT`
   (e.g. agent mutated the block between polls), `dirty` **must remain `true`**, `conflict` flips
   `true`, and the red conflict strip ("Block changed meanwhile — Keep mine / Take theirs") renders
   without ever clobbering uncommitted human text.
4b. **Header Review Lock (`🔓 Auto` vs `🔒 Review`):** 1-click toggle in the pane header sets
    `packet.reviewMode` (`'auto' | 'review'`). In `'review'` mode, *all* agent operations (`insert`,
    `patch`, `move`, `remove`) stage proposals; a header **Accept All** button applies all non-conflicting
    pending proposals in one click, and accepting a proposal always keeps `origin = 'human'`.
4c. **Low-Friction Mappe & Sheet CRUD (Userland Workbench):**
    - **Mappe Drawer (`Mappen ▾`):** instant switch between workspace packets, **Rename**, **Duplicate**,
      **Delete** (with confirmation), and **Save as Template** (`.dsh/galley/templates/<slug>.json`,
      immediately selectable alongside built-in and `ctx.galley`-registered templates).
    - **Sheet Bar:** `+ Sheet`, inline **Rename Sheet**, **Delete Sheet** (when >1 sheet), and
      **Orientation (`Portrait | Landscape`)** alongside `targetPages`.
5. Structural ops from the tray: `+` menu (insert block of chosen type after this row),
   `↑ ↓` (move), `✕` (remove) — each a single `POST /api/galley/edit` with the matching `op`.
6. Media: drag-drop or paste into a `media-*` slot card → `POST /api/galley/edit`
   `{ op: 'insert-asset', … }` (route-only op on the edit route — spec 05 M2; host stores bytes
   per spec 01 §10) → `slot.asset` set, `slot.mode` offered as `media-right|media-left`.
7. `two-column` / `card-grid`: slot controls in the editor header (mode select, columns 2/3/4,
   card height) — preview updates on next proof (client does not split/measure locally).

**Inline styling** (per skill-office convention, no Tailwind): all rules inline on elements;
`var(--color-…)` / `currentColor` only for text/borders so light & dark themes work unchanged;
one `<style>` tag at most for `@media` width queries (mode threshold) — no CSS files.

## 5. UX state machine — four scenarios (guardrail: each must work without the other face)

### S1 · Human edits, agent observes
Human types in tray → commit → proof re-renders ≤ 3 s (1 s poll + 2 compiles ≈ 9 ms). If the
edited block is a task with `dependsOn` answer blocks, those rows immediately show the **stale
flag** (from `staleDependents` in the payload) before any agent action — staleness is a host
fact, not an agent judgment (spec 01 §6).

### S2 · Agent proposes a patch
Model `galley_edit_block patch` on a human block → host creates `BlockProposal`, `applied: false`
→ poll delivers it → the target row shows an amber `Δ proposal` badge. Click badge → **diff
overlay** (before/after side-by-side for the changed fields, inline `+ −` for text; rendered
from `proposal.before/after`, spec 01 §4 — no client diffing of hashes). Buttons:
**Accept** / **Revert** → `POST /api/galley/proposal/<id>/decide { action }`. `409` (conflict —
block changed meanwhile) → overlay re-renders against the new base, status `conflicted`, banner:
"Content changed after this proposal — dismiss, or ask the agent to re-propose." Accept →
block text updates, origin flips to `agent` (row badge `agent`), stale dependents clear on next
edge refresh, proof updates.

### S3 · Agent mid-turn (pane alive)
Pre-step inject (spec 02 §6) fires on state change; the model edits; the pane is **read-only for
agent-attributed writes only in the proposal sense** — direct agent writes (agent-origin blocks,
inserts) land via polls exactly like human edits (same commit path, spec 01 §8). The tray shows a
thin "agent editing…" pulse on rows whose hash advanced with `source: agent` receipts, and
overflow on the proof sheet turns the last-page strip amber. No lock, no conflict: last commit
wins, `rev` total-orders everything.

### S4 · Annotation flow
Margin note = gutter button on a row → small composer (plain text ≤ 800 chars) →
`POST /api/galley/edit { op: 'annotate-add', … source: 'human' }` (route op, 05 M2) → note chips
appear in the row gutter; click chip → note card in the sheet header area with **Resolve**
(`/api/galley/edit { op: 'annotate-resolve', … }`). Agent notes (via `galley_annotate`) appear
identically, badged `agent`. Notes never mutate block content — Lektorat without diff noise.

## 6. Conflict rules (binding)

| Situation | Rule |
|---|---|
| Human commit while agent patch in flight | Last commit wins; the patch's `baseHash` check makes the *proposal* conflict (409), never the block |
| Proposal accept after block changed | 409 → status `conflicted` (terminal); re-propose required |
| Editor buffer vs new rev | Base-hash mismatch → S2/S4 §4.4 keep/take strip; never auto-merge |
| Two panes / two tabs | Both poll the same store; each commit is `rev`-ordered; no client-side merge (documented v1 limit) |
| Undo | Tray footer `↶ Undo / ↷ Redo` buttons → `POST /api/galley/edit { op: 'undo' | 'redo' }` (route ops, 05 M3); ring of 50 (spec 01 §4) |

## 7. Export, Browser Download & Preflight Strip

Header **Export** button → format menu (`PDF`/`DOCX`/`Typst`/`TeX`/`Markdown`) → `POST /api/galley/export`
materializes files under `<cwd>/galley-exports/` → receipt banner offers **1-click Browser Download**
(`GET /api/galley/download?path=…`) alongside **Copy path** (and the model's `galley_export` returns
those exact workspace-relative paths for DSH `present`). Above the export/sheet bar, a quiet
**Preflight strip** surfaces structural warnings (`stale` answers, tasks on `s1` missing a linked
answer on `s2`, `overflowLinesOnLastPage > 0`, plus any checks registered via `ctx.galley.registerPreflight`).

## 8. Empty & error states

- No active packet: centered "Open a Mappe" card + template picker (`arbeitsblatt`/`rfc`/`generic`)
  → `POST /api/galley/edit { op: 'open', … }` (route-only op mirroring `galley_open`, 05 M2).
- Host offline: full-pane gray card with health status; polling keeps retrying (S2 §5.4).
- Compile error on a sheet: proof area shows the diagnostic text + offending block id (link →
  scrolls/selects the tray row); tray unaffected.

## 9. Decision log

| Decision | Value |
|---|---|
| Pane shape | CJS React via `__ModuleLoader__`, `sidebarRightTabs.register` + slot tab, `ctx.effect` cleanup (sibling pattern) |
| Transport | rev-tagged GET/POST polling: 2 s idle / 1 s post-commit / 10 s hidden; `304` = no-op (guardrail 4) |
| Modes | wide split (55/45) ≥ 480 px ↔ narrow `Proof\|Blocks` toggle (resolves CONTEXT §4.2) |
| Editing | structured per-type editors, 0 ms local buffer, commit on blur/⌘Enter; base-hash conflict strip |
| Proof | host SVG inline, never client-recompiled; overflow strip from receipt |
| Proposals | diff overlay from `before/after`; Accept/Revert; 409 → conflicted + re-propose |
| Undo/redo, open, annotate routes | route ops on `/api/galley/edit` (kept to the 02 §5 route table; added in M2/M3) |
| Styling | inline only + `var(--color-…)`/`currentColor`, no CSS files |
