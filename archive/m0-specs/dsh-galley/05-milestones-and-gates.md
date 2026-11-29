# Spec 05 — Milestones, Gates, Bounded Context & Definition of Done (`dsh-galley`)

**Status:** Revised post-M2 dogfooding (2026-11-26). Consumes [01](./01-ast-and-store.md),
[02](./02-tools-and-inject.md), [03](./03-typst-and-exporters.md), and [04](./04-client-pane-and-ux.md).

---

## 1. Bounded Context (*Fachlichkeit*) & Non-Goals

`dsh-galley` is a **leaf / foundation bundle** in the DeepSeek Harness studio ecosystem, never a
catch-all monolith.

- **What `dsh-galley` owns (*Setzerei*):**
  1. Flat, content-hashed block sheets (`GalleyPacket` / `GalleySheet` / `Block` union, 8 types × 5 layout slots).
  2. Human ↔ agent provenance, unified proposal gate (`🔓 Auto` vs `🔒 Review`), Randnotizen, and `dependsOn` staleness.
  3. Deterministic AST → `.typ` compilation, sub-millisecond native Typst A4/Letter (portrait & landscape) proofing, and `.pdf` / `.docx` / `.typ` / `.tex` / `.md` export.
  4. The **`ctx.galley` Cordis service** (`registerTemplate`, `registerPreflight`, `getStore`) so companion leaf bundles extend `dsh-galley` without coupling.
- **Explicitly OUT OF SCOPE for `dsh-galley` (owned by sibling Cordis leaf bundles):**
  - **2D Freeform / Spatial Canvas (*Sitzplan*, drag-placed diagrams, whiteboards):** belongs in a future spatial leaf plugin (e.g. `dsh-board`), which emits deterministic SVG/PNG assets consumed by `dsh-galley`'s existing `full` / `media-*` slots.
  - **RAG / Messy-Drive Corpus Indexing & Citation Retrieval:** belongs in `dsh-fundus` / `dsh-web-missions`, plugging citation/grounding checks into `ctx.galley.registerPreflight(...)`.
  - **Domain Template Packs & Non-English UI Jargon (ADR M3.2):**
    - `dsh-galley` core UI, tool contracts, preflight warnings, and built-in templates (`worksheet`, `rfc`, `generic`) are strictly **English-first and domain-neutral** (`src/shared/i18n.ts` keeps `en` active and `de` stubbed until studio-wide localization is decided; packets accept optional `locale: 'en' | 'de'` for printed labels only).
    - Teacher/school and academic/enterprise packs (`dsh-galley-templates` with `config.packs: ['teaching-de', 'academic']`) MUST live in separate Cordis leaf bundles calling `ctx.galley.registerTemplate(...)`.
    - `dsh-skills` (`ctx.skills`) is intentionally not used (context-waste avoidance); workflow rules live concisely in the 6 tool schemas and `src/host/inject.ts`.

---

## 2. Milestone Map (`M0 → M4`)

| Milestone | Name | Status | Exit Criterion |
|---|---|---|---|
| **M0** | Spike + dual-face skeleton | **DONE** | `npm run build` green; `/api/galley/health` native Typst 0.14.2 probe live on `:3090`; rightbar tab mounted |
| **M1 (+1.5/1.6)** | Core: AST → `.typ` → store → 6 tools | **DONE (`main`)** | 8 block types × 5 slots compile cleanly on NativeArm; SHA-256 hash/staleness/undo-50; 6 tools + 14 `GALLEY_*` codes |
| **M2** | Live Pane + rev-polling + human editing | **DONE (`main` `36294f3`)** | `/api/galley/*` `304` polling; per-page DOM-isolated inline SVGs; 55/45 split + narrow tabs; 8 structured editors; media upload; 64/64 tests + 5-step `:3090` Chromium gate green |
| **M2.5** | Workbench CRUD, Conflict Safety & `ctx.galley` | **NEXT** | `409` draft-wipe fix + `acceptProposal` keeps `origin='human'`; `🔓 Auto / 🔒 Review` lock; Mappe & Sheet CRUD + Landscape + Save-as-Template; optional `sheetId`; browser Download route; `ctx.galley` service + structural preflight |
| **M3** | Agent Loop (`inject.ts` + `SKILL.md`) | **PLANNED** | KV-cache-safe `agent/pre-step` whole-Mappe outline/delta + session-resume scan (`07-inject.test.mjs`); `galley-workflow` skill on `ctx.skills`; live co-authoring loop verified on `:3090` |
| **M4** | `.docx` Exporter, Offline Font Pair & `0.2.0` | **PLANNED** | Deterministic `.docx` OOXML exporter + `galley_export` file deliverables (`present`-ready); ~1 MB bundled sans/serif font pair (no `postinstall` network fetch); WASM fallback parity; full `boot-3090.sh` acceptance |

---

## 3. Completed Milestones (Recorded Evidence)

- **M0–M1.6 (`bb89f50..e7b4d20`):** Hermetic AST/store/tools (`lib/typst-render.mjs`, `lib/galley-core.mjs`), NativeArm warm compile `< 0.04 ms`, real-compiler gate `test/05-real-compile.test.mjs`, aligned with sibling npm packaging bar (`lib/` + `media/` tracked).
- **M2 (`d486bc9..36294f3`):** Pure HTTP dispatcher + Cordis routes (`/state` `200`/`304`, `/edit`, `/proposal/:id/decide`, `/export`), `splitSvgPages` CSS/ID isolation, `inlineMarkup` round-trip, `workspace.ts` active-chat `cwd` bridge, DSH `(args, value)` `output.render` fix, **64/64 tests passing (~310 ms)**, and live 5-step Chromium verification on `:3090` (63 ms open, 73 ms human edit → proof, overflow strip, PNG `<image>`, zero-reload reconnect recovery).

---

## 4. M2.5 — Workbench CRUD, Conflict Safety & Cordis Service Face

### Scope
1. **Concurrency & Review Gate Hardening:**
   - Fix `BlockEditor.tsx` `409` race: `onCommitPatch` returns `{ ok, status }`; `409` preserves `dirty: true` and shows the conflict banner without losing human keystrokes.
   - Fix `store.applyProposal`: accepting a proposal sets `block.origin = 'human'` (settled), never `'agent'`.
   - Add `packet.reviewMode: 'auto' | 'review'` + header **`🔓 Auto / 🔒 Review`** toggle + **Accept All** button: in `'review'` mode, *every* agent mutation (`insert`, `patch`, `move`, `remove`) stages a proposal.
2. **Low-Friction Userland CRUD (Route-only ops + Pane UI):**
   - **Mappe Browser / CRUD:** list all workspace Mappen with timestamps/revs, **Switch**, **Rename**, **Duplicate**, **Delete**, and **Save as Template** (`.dsh/galley/templates/<slug>.json`).
   - **Sheet CRUD & Orientation:** `+ Sheet`, **Rename Sheet**, **Delete Sheet**, **Reorder**, and `geometry.orientation: 'portrait' | 'landscape'` (Typst `flipped: true`).
3. **Tool & Export Ergonomics:**
   - Make `sheetId` optional on `galley_edit_block` (auto-resolved from `blockId` or defaulting to first sheet on `insert`).
   - Unify `galley_export` (tool) and `POST /api/galley/export` so both materialize files into `<cwd>/galley-exports/` with workspace-relative paths ready for DSH `present`, and add `GET /api/galley/download?path=…&cwd=…` (`Content-Disposition: attachment`, path-traversal-guarded) for 1-click browser downloads in the pane.
4. **Cordis Service Seam (`ctx.galley`) & Structural Preflight:**
   - Provide `ctx.galley` (`registerTemplate`, `registerPreflight`, `listTemplates`, `getStore`) with `ctx.effect` disposer support.
   - Built-in structural preflight checks surfaced in `galley_status`, `/api/galley/state`, and the pane: stale `dependsOn` blocks, `task` blocks on worksheet with no linked `answer` block when an *Erwartungshorizont* sheet exists, and `overflowLinesOnLastPage > 0`.

### Hard-Stop Gate M2.5
- `test/07-crud-review-and-service.test.mjs` green under `node --test`:
  - `409` commit response preserves dirty draft buffer; `acceptProposal` preserves `origin === 'human'`; `reviewMode: 'review'` intercepts all 4 agent ops (`insert`/`patch`/`move`/`remove`) into proposals + `accept-all` applies cleanly.
  - Mappe rename/duplicate/delete + Save-as-Template round-trip + Landscape sheet (`viewBox` `842×596`).
  - Optional `sheetId` on `galley_edit_block`; `/api/galley/download` serves exported PDF and rejects `../` traversal with `400`.
  - `ctx.galley.registerTemplate` & `registerPreflight` register and dispose cleanly.
- Live Chromium check on `:3090` verifying Mappe CRUD, Landscape sheet proof, `🔒 Review` mode proposal gate, and 1-click file download.

---

## 5. M3 — Agent Brain: `agent/pre-step` Inject & `galley-workflow` Skill

### Scope
1. **`src/host/inject.ts` (KV-cache-safe delta injection, Spec 02 §6):**
   - Splices **zero** messages when `rev === lastInjectedRev` (durable log untouched → prompt cache preserved).
   - When `rev > lastInjectedRev`, splices **one** `dsh-galley`-attributed `UserMessage` carrying the compact cross-sheet structural outline (preventing block tunnel-vision / teacher-fatal hallucinations), changed block IDs, pending proposals, and preflight warnings.
   - Backward session-surface scan on resume to recover `lastInjectedRev` without sidecar session files; fail-open on any store error.
2. **`skills/galley-workflow/SKILL.md` registered on `ctx.skills`:**
   - Teaches whole-document grounding: survey outline → `galley_read_block` linked `source_text` and `dependsOn` origins verbatim before authoring tasks/answers → respect `reviewMode` proposals → clear preflight & overflow warnings before `galley_export` + `present`.

### Hard-Stop Gate M3
- `test/08-inject-and-skill.test.mjs` green: delta-only law (`0` spliced messages when unchanged), token budget `< 220` tokens, resume scan from pre-seeded `source.rev`, fail-open resilience, and `SKILL.md` presence/registration check.
- Live `:3090` co-authoring check: human edits a task in the pane → next agent turn observes the `Stale` + `Changed` delta automatically without human copy-paste, updates the linked answer, and clears staleness.

---

## 6. M4 — `.docx` OOXML Exporter, Offline Font Pair & `0.2.0` Release Gate

### Scope
1. **In-process `.docx` Exporter (`src/host/docx.ts`, Spec 03 §8):**
   - Real Word `HeadingLevel` 1–3, borderless 2-column tables for `header` and `media-left`/`media-right` (zero floating-anchor drift in Word/LibreOffice), bordered `table`s, shaded left-accent `callout`s, `card-grid` cut tables, section line numbers on `source_text`, and AI-assistance custom properties (`AIAssistance: true` + agent block list).
2. **Offline Typography & WASM Fallback Parity:**
   - Vendor one compact (~1 MB) open-licensed sans/serif font pair in `fonts/` (included in `package.json` `"files"`, zero `postinstall` network downloads).
   - Verify WASM fallback arm (`GALLEY_TYPST_ARM=wasm`) compiles umlauts + math + multi-page sheets identically offline.
3. **Final Release Packaging (`0.2.0`):**
   - Update `README.md` + `CONTRIBUTING.md`, `npm pack --dry-run` audit, and full end-to-end `:3090` acceptance (open → co-edit → review/accept → export `.pdf` + `.docx` → LibreOffice headless validation).

### Hard-Stop Gate M4
- Exporter & WASM gate green under `node --test`: all 5 formats (`pdf`, `docx`, `typ`, `tex`, `md`) exported from a multi-sheet packet with media + table + math + umlauts; `.docx` verified via LibreOffice headless conversion / archive check; WASM arm parity green.
- Clean `git status`, all hermetic + `:3090` gates green, ready for maintainer `npm publish`.
