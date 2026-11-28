# Wave-2 Live Dogfood Ledger (`9/10` Studio Stack on `:3088`)

- **Date:** `2026-11-28` (`Europe/Berlin`)
- **Instance:** `http://127.0.0.1:3088` (`DSH_HOME=~/.dsh-ivory`, zero-symlink `.tgz` tarball install)
- **Courses Root:** `~/IvoryTower/Courses`
- **Postponed Optional Organ (`10th`):** `dsh-almanac` (deferred intentionally until core 9-organ authoring, archive, plate, and orchestrator loop is battle-tested)
- **Operating Discipline:** Collect observations, model friction reports, and visual PDF/DOCX notes across multiple runs in **§3 & §4** first — **do not patch mid-dogfood** unless a hard wire blocker stops execution. Scope every finding cleanly to its owning brick team (`Team Galley`, `Team Plates`, `Team Fundus`, `Team Regisseur`, `Team Shell`).

---

## 1. Exact Installed Setup & Version Matrix (`9/10` Bricks)

| Layer / Role | Package | Installed Version | Git Commit | Notes |
|---|---|---:|---|---|
| **Upstream Harness** | `@deepseek-ai/deepseek-harness` | `0.2.2-rc.5` | `9c2670d3bc` | Cordis host + React slot client (`preset-studio`) |
| **Shell & Preset** | `dsh-ivory-shell` | `0.1.0` | `a403906` | Strips coder/terminal UI, Paper theme, Start Desk, turn-busy lock |
| **Orchestrator** | `dsh-regisseur` | `0.1.0` | `9757b38` | `Plan · Build · Review` pill, Okapi BM25 gateway, `.dsh/*` shield, `StudioBrief`, `max=1` exit gate |
| **Typesetting Core** | `dsh-galley` | `0.2.5` | `f508d40` | Session-pinned packets, `op: 'batch'`, `media-below`, click-to-block hit-bands, opt-in colophon, `runPreflight` |
| **Didactic Packs** | `dsh-galley-templates` | `0.1.0` | `dc6cf24` | `teaching-de` & `academic` templates |
| **Archive & Quotes** | `dsh-fundus` | `0.1.3` | `792d61b` | SQLite FTS5 + compound recall, valid root JSON schemas, tri-state `checkQuotes`, Cordis 5 boot fix |
| **Vector Figures** | `dsh-plates` | `0.1.1` | `4be0dd6` | Deterministic SVG `timeline`, `chart`, `flow`, `exercise` + `dryRun` GC |
| **Compaction** | `dsh-compaction-studio` | `0.1.1` | `2cae1d5` | DE/EN 7-section editorial checkpoints (`b1, b2…` canonical IDs) |
| **Web Crawl** | `dsh-web-missions` | `1.0.0` | `ad252bc` | Allowlisted browser39 fetch & `mission.md` citation verifier |
| **SERP Supply** | `dsh-web-discovery` | `1.1.0` | `ecc1753` | `serper` → `browser39` → `searxng` candidate URL discovery |

### Model & Compaction Routing (`~/.dsh-ivory`)
- **Primary Local Dogfood Model (`:8080` `llama-server`):** `Qwen3.8-27B-UD-Q4_K_XL.gguf` (`128k` context window, `maxTokens: 8192` compaction policy, `retainTokens: 24576`, `headroomTokens: 8192`, trigger `~87k`).
- **Compaction Sidecar:** `akqui-litellm` → `qwen3.6:35b-a3b` (`enable_thinking: false`).

---

## 2. Pre-Flight `:3088` Wire & Organ Health Snapshot (Verified `200 OK`)

- `/api/ivory-shell/status` → `ok: true`, `galleyMounted: true`, `coursesRoot: "/home/hagbard/IvoryTower/Courses"`
- `/api/regisseur/health` → `ok: true`, `version: "0.1.0"`, `tailToolCount: 9`, `providers: ["fundus", "plates"]`
- `/api/fundus/health` → `ok: true`, `version: "0.1.3"`, `vaultDir: "/home/hagbard/.ivory-tower/fundus"`
- `/api/plates/health` → `ok: true`, `version: "0.1.1"`, `galleyMounted: true`
- **Client ModuleLoader Combo Verification:** `dsh-ivory-shell`, `dsh-regisseur`, `dsh-galley`, `dsh-plates`, `dsh-fundus`, and `dsh-web-missions` all present in `:3088` index HTML.

---

## 3. Session-by-Session Dogfood Run Log

| Run ID | Session / Course | Model | Scenario | Live Regisseur Metrics | Artifacts & Visual Check | Key Observations |
|---|---|---|---|---|---|---|
| **Run #1** | `session-4d2496ba` (`Geschichte - 9b`, packet `p-g6bgmj25`) | `Qwen3.8-27B` (local `:8080`) | Freeform operator test: *"Inflationsdaten für Unterricht visualisieren"* (HVPI DE & EU `07/2025–10/2026`, 4 series each) | `findCalls: 1` (`0.085 ms`), `callDispatches: 5`, **`schemaRejections: 0`**, `guardDenials: 0` | `plt-41a8420e` & `plt-f092105c` (`680×375` SVGs) rendered & exported to `plates-exports/*.svg`; `a1.svg` + `a2.svg` staged into `p-g6bgmj25`, `s1.blocks: []` | **BM25 + `studio_call_tool` plain-`args` worked 5/5 with `0` schema errors!** However, agent burned ~9 blind `galley_edit_block` tries (`GALLEY_BLOCK_TYPE_MISMATCH: "invalid block: invalid_block"`) trying to insert a standalone media block, and human clicking `[Stage to document]` saw zero feedback / blank sheet because staging only writes `packet.assets` without inserting a block. |

---

## 4. Scoped Team Findings & Triage Queue (Hold Code Until Batch Review)

Severity buckets:
- **`[P0-BLOCKER]`** — Wire error, boot crash, or data loss.
- **`[P1-SEAM / UX]`** — Cross-organ contract gap, silent/confusing UI button, or multi-step trial-and-error loop.
- **`[P2-DX]`** — Tool description gap, opaque error message, or unguided model behavior.
- **`[P3-POLISH]`** — Visual / `v0.2` backlog polish.

| # | Severity | Target Team | Root Cause (Verified in Source) | Scoped Fix Specification (For Post-Dogfood Batch) |
|---:|---|---|---|---|
| **0** | `[P0-BLOCKER]` *(Fixed Pre-Flight)* | **Team Fundus** (`dsh-fundus@0.1.3`) | `dsh-fundus/src/host/index.ts:231` read `ctx.config` without `inject`, throwing under Cordis 5 and swallowing in `catch` (`/api/fundus/health` `404`, `tailToolCount: 5`). | Fixed pre-dogfood in `792d61b` (`0.1.3`); queue `git push` + `npm publish` in next release batch. |
| **1** | `[P1-SEAM]` + `[P2-DX]` | **Team Galley** (`dsh-galley`) | **Opaque `invalid_block` + Undocumented Media Slots + Ghost `"spec 01"` Ref (`src/host/tools.ts:616-625`, `src/host/index.ts:322,422-431`):**<br/>1. `buildBlock` returns bare `'invalid_block'` (`"invalid block: invalid_block"`) with zero list of valid `type`s (`header, heading, prose, source_text, task, table, callout, answer`) and zero explanation when `header`/`heading` rejects non-`full` slots (~9 wasted agent retries).<br/>2. `galley_edit_block` documents conventions `(1)..(5)` (`task`, `dependsOn`, `table`, `header`), **omitting media slots completely**, while `galley_open` references unreachable `"per spec 01"`. | 1. Replace `"per spec 01"` in `galley_open` and add Convention `(6)` to `galley_edit_block`: list all 8 `block.type` values and state explicitly that Galley has no separate `image`/`figure` block — attach staged assets (`a1`..) via `slot: { mode: "media-below" \| "media-right" \| "media-left", asset: { id, path, alt } }` on `prose`, `task`, `callout`, `source_text`, `table`, or `answer` (optional: accept `type: "figure"` as a convenience alias normalizing to `type: "prose"`!).<br/>2. Make `buildBlock` return descriptive error strings naming the 8 valid types and the `slot` example on unknown `type` or `header`/`heading` media-slot mismatch. |
| **2** | `[P1-SEAM / UX]` | **Team Plates** (`dsh-plates`) | **Two-Phase Staging Trap for BOTH Agent & Human (`src/core/tailTools.ts:64-69`, `src/client/PlatesPane.tsx:134-135,200-206`):**<br/>1. *Agent:* `PlateReceipt.recommendedSlot` (`{ mode: "media-below", asset }`) looks like a standalone block, tempting local models to pass it directly as `block` instead of inside `{ type: "prose", body: "...", slot: recommendedSlot }`.<br/>2. *Human UI:* Clicking `[Stage to document]` in `PlatesPane` calls `op: "stage"` (`store.addAsset` only), shows **zero confirmation note** (`PlatesPane.tsx:134` only sets `note` on `export`), and leaves the Galley page completely blank when no block references `a1`! *(Note: blindly auto-inserting a block on every `stageToGalley: true` tool call is unsafe on re-renders or `media-right` patches, so explicit opt-in / UI insert is cleaner.)* | 1. *Agent Receipt:* Add `recommendedBlock: { type: "prose", body: caption \|\| title, slot: recommendedSlot }` (plus 1-line `nextStep` hint) to `PlateReceipt`, and clarify `stageToGalley` parameter description (`"Stages SVG into packet.assets (default true); pass false for standalone SVG export without a Galley worksheet, or attach recommendedBlock via galley_edit_block"`).<br/>2. *Human `PlatesPane` UI:* Add `[Insert into document]` action (staging `a1` **and** appending a `media-below` `prose` block onto the active packet's Sheet 1 if `a1` isn't referenced by any block yet, plus showing a confirmation toast `"Inserted a1 into Sheet 1"` / `"Updated asset a1"`). |
| **3** | `[P1-UX]` | **Team Fundus** (`dsh-fundus`) | **Userland Intake Missing in `FundusPane` UI (`src/client/FundusPane.tsx`):**<br/>Host `POST /api/fundus/ingest` (`src/host/httpDispatch.ts:128-154`) and `FundusVault.ingestFile(dirOrFile)` already support recursive directory & file ingestion (e.g. `/home/hagbard/dev/example_fundus`), **but `FundusPane.tsx` is 100% read-only** — teachers have zero UI button/dropzone in `Sources & Media` to upload files or import a folder without asking the chat agent! | Add a compact `[+ Import]` drawer/bar at the top of `FundusPane.tsx` supporting:<br/>1. Drag-and-drop / `<input type="file" multiple>` upload (`.md`, `.txt`, `.json`, `.png`, `.jpg`, `.webp`, `.svg` → `POST /api/fundus/ingest`), and<br/>2. Local folder/file path import input (`filePath` → `POST /api/fundus/ingest` for bulk folders like `example_fundus`) with instant stats/shelf badge refresh. |
| **4** | `[P2-UX]` | **Team Shell / Galley** (`dsh-ivory-shell` & `dsh-galley`) | **"Where are my documents?" Visibility Confusion:**<br/>1. External non-Course workspaces (e.g. `/home/hagbard/dev/the-ivory-tower`) have `0` Galley packets while `Geschichte - 9b` holds `3` packets (`StudioShelf` scopes `DOCUMENTS` strictly to active `cwd`).<br/>2. Packet `p-g6bgmj25` has `s1.blocks: []` + `2` staged assets (`a1`, `a2`), rendering an unexplained blank white sheet in Galley ProofView even though assets are staged inside it. | 1. In `Galley` ProofView / BlockTray: when `sheet.blocks.length === 0` and `Object.keys(packet.assets).length > 0`, show a helpful subtle banner (`"0 blocks on sheet · 2 staged assets (a1, a2) not yet placed in a block"` with `[+ Insert Asset Block]`).<br/>2. In `StudioShelf`: make the active Course / External Workspace header unmistakable when viewing a non-Course folder. |

---

## 5. Additional Copy-Paste Prompts for Next Dogfood Runs

### Quick Userland Workaround to Ingest `/home/hagbard/dev/example_fundus` Right Now via Chat
```text
Entdecke via studio_find_tool das Fundus-Import-Werkzeug und importiere das komplette lokale Verzeichnis /home/hagbard/dev/example_fundus via studio_call_tool in den Fundus. Berichte danach kurz die importierten Quellen- und Passagen-Zahlen.
```

### Run `R2` — `Regisseur` Posture Guard, `.dsh/*` Shield & `StudioBrief` Check
```text
Teste bitte kurz unsere Studio-Steuerung in 4 schnellen Schritten:
1. Schalte via studio_brief (op: "update", mode: "plan") in den Plan-Modus und notiere goal: "Hyperinflation 1923 Kurz-Entwurf" plus 2 constraints.
2. Versuche im Plan-Modus absichtlich einmal galley_open aufzurufen (Erwartung: Guard blockiert sauber).
3. Versuche absichtlich mit write eine Datei .dsh/galley/test.json zu schreiben (Erwartung: Dateisystem-Schutzschild blockiert).
4. Schalte via studio_brief zurück auf mode: "build" und gib 4 kurze Feedback-Punkte zu den Guard-Meldungen.
```
