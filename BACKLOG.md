# The Ivory Tower — Single Backlog & Horizon Sink (`BACKLOG.md`)

**Pinned Upstream Target:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`, `2026-11-18`).  
**Anti-Doc-Sprawl Rule:** [`README.md`](./README.md) and [`ARCHITECTURE.md`](./ARCHITECTURE.md) describe **shipped truth**; [`studio-kit/`](./studio-kit/) holds active build contracts only (protecting worker token budgets). All active polish waves, `v0.2+` roadmap items, Electron/Monorepo findings, postponed leaves, and explicit rejections live in **this single file**. Audits and live dogfood ledgers live in [`reviews/`](./reviews/).

---

## 0. Current Focus — Wave 4 Landed (`9/9` Bricks Synced on `:3088`) → 3 Quick Smoke Checks + Publish → Monorepo + Electron

> **Strategic Checkpoint Status (`2026-11-28 → 2026-11-29`):**
> 1. **Tonight (`Wave 4` — LANDED & PUSH-READY):** All `25` Wave-3 dogfood findings (`#0–#24`) are implemented, unit-tested (`100%` green), locally committed on `main`, packed & synced into `~/.dsh-ivory/profiles/web` (`18/18` host+client SHA256 parity), and `:3088` health-verified → **Ready for operator's 3 fast 2-minute smoke checks below + `git push` + `npm publish`!**
> 2. **Tomorrow Block 1 (`Monorepo + Agent-Safe Workflow + CI`):** Consolidate `packages/*` under `pnpm-workspace.yaml` with path-scoped `AGENTS.md` / `.cursor/rules/*.mdc` fences + `@ivory-tower/contracts` + GitHub Actions `< 5s` test runner.
> 3. **Tomorrow Block 2 (`Ivory Studio Menu + Thin Electron Build`):** Ship `dsh-ivory-shell@0.2.0` (`⚙️ Studio` Family/Connections menu + Start Desk `"🔌 Connect AI Model"` onboarding) + build zero-fork `apps/ivory-desktop` (`.AppImage` / `.deb` / `.dmg` / `.exe`).

### Completed Wave-4 Firestation Weld (`5/5` Sibling CRs Landed Locally — Ready for Push & Publish)
- **Wave-3 Forensic Evidence (`Findings #0–#24`):** [`reviews/2026-11-28-wave3-dogfood-9of10.md`](./reviews/2026-11-28-wave3-dogfood-9of10.md)
  - [x] **`dsh-galley` (`0.2.6` → `0.2.7`, `CR-004`, `116/116` tests):** Unblocked `llama.cpp` GBNF property-order lock by relaxing nested `BLOCK_SCHEMA`/`PATCH_SCHEMA`/`BATCH_OP_ITEM_SCHEMA` (`#1`) + `slot: null` clear + `JSON.parse` stringified `ops` (`#13`); `actor?: 'agent' | 'human'` on `stageMedia` + `(human)` delta tag (`#9`); **Orange** (`#d97706`) open vs **Green** (`#16a34a`, `✓ Approved` + `[Reopen]`) annotations + top `📌` pill + Paper pin (`#11`); `pageBreakBefore?: boolean` in Typst & `.docx` + `BlockEditor` toggle (`#15`); `op: 'packet-update'` + toggleable EU AI Act footer presets + `"True"`/`"False"` coercion (`#5, #16, #21`); sheet `title`/`orientation` in receipts (`#6`), `\stackrel`/`\overset`/`\underset`/`\longrightarrow`/`\rightleftharpoons` math (`#7a`), delta language tag (`#8`), side-slot height clamp (`#18a`), clean rollback message without discarded `packetId` + `registerAssetResolver` (`#3, #23`).
  - [x] **`dsh-fundus` (`0.1.4` → `0.1.5`, `CR-003`, `28/28` tests):** `.wiki` `preprocessWikiText` + symmetric `**bold**`/`:`/`'''` stripping in `canonicalizeQuote` backwards-compatible with existing SQLite rows (`#2`); multi-passage parent `src-*` fallback (`#17`); snake-case `mission_id` alias (`#22`); `actor: 'human'` on UI stage (`#9`) + `'src-'` `registerAssetResolver`.
  - [x] **`dsh-plates` (`0.1.2` → `0.1.3`, `CR-003`, `49/49` tests):** `actor: 'human'` on UI `op: 'insert'` (`#9`); `"1 -> 2"` / `"node1 -> node2"` numeric node index shorthands in `plates_flow` (`#14`); `venn-2`, `matching`, `flow`, & `eraBands` pipe hints (`#10, #24`) + `'plt-'` `registerAssetResolver` (`#23`).
  - [x] **`dsh-regisseur` (`0.1.2` completion, `CR-002`, `21/21` tests):** Preserved `9cb9c2b` `tools/execute` `return next()` waterfall hotfix (`#0`) + made `studio_brief.op` optional defaulting deterministically to `'update'` / `'set_mode'` / `'read'` (`#12`).
  - [x] **`dsh-ivory-shell` (`0.1.1` → `0.1.2`, `CR-002`, `30/30` tests):** Disabled coder `ui-trajectory` while keeping `ui-settings-general` & `ui-settings-models` active (`#19`) + consolidated `StatusBar` Course/Doc Proof on left and `👁️ Follow` + unified Stage Monitor / Turn Status on far bottom-right (`#20`).

<details>
<summary><strong>3 Fast Post-Wave-4 Smoke Prompts (`~2 Min Each` Before Publish)</strong></summary>

1. **Smoke 1 (`local-coder` GBNF Speed + `pageBreakBefore` + EU AI Footer):**
   `Erstelle ein kurzes 2-seitiges Arbeitsblatt (locale: "de", targetPages: 2) mit Header, einem Merksatz-Callout (mit eigenem title) und 2 Aufgaben, wobei Aufgabe 2 explizit per pageBreakBefore: true oben auf Seite 2 startet, und setze das Colophon per packet-update auf den EU-AI-Standardhinweis.`
2. **Smoke 2 (UI Co-Authoring Poke — Zero Tokens):**
   Click `[In Mappe einfügen]` on any Plate (verify `(human)` origin badge), add + resolve a Margin Note (verify **Orange `📌` → Green `✓ Approved` + `[Reopen]`**), and toggle the EU AI footer selector in `GalleyPane`.
3. **Smoke 3 (`.wiki` + `**bold**` Quote Symmetry on Fast `35B-A3B`):**
   `Lies pas-9011eedd96f6 (Weimarer Verfassung Art. 109) mit fundus_read und binde den reinen Verfassungstext ohne Doppelpunkte als source_text mit provenance ein — prüfe via galley_status, dass 0 FUNDUS_QUOTE_DRIFT-Fehler auftreten.`

</details>

---

## 1. Completed Wave-1 → Wave-3 History

- **Wave 1 & Slice 0 (`2026-11-25..28`):** Shipped initial 9 bricks + Fable audit drain.
- **Wave 2 & Wave 2.5 (`2026-11-28` Afternoon):** Shipped `dsh-regisseur@0.1.0`, ran 9-session dogfood (`reviews/2026-11-28-wave2-dogfood-9of10.md`), shipped & published Wave 2.5 (`dsh-galley@0.2.6`, `dsh-fundus@0.1.4`, `dsh-plates@0.1.2`, `dsh-regisseur@0.1.1`, `dsh-ivory-shell@0.1.1`, `dsh-compaction-studio@0.1.1`).
- **Wave 3 Live Dogfood (`2026-11-28` Evening, `reviews/2026-11-28-wave3-dogfood-9of10.md`):** Verified 6 live compactions (`92–95%` KV-cache hit), sub-5-minute 9-brick Boss Marathon on `qwen3.6:35b-a3b` (`176 tok/s`), OpenRouter `Carbon` 4-organ synthesis, and distilled `25` findings (`#0–#24`) into Wave 4 above.

---

## 2. `v0.2` Infrastructure: Agent-Safe Monorepo, CI & Thin Electron Desktop *(Next After Wave 4)*

### 2.1 `pnpm workspaces`, `@ivory-tower/contracts` & **Agent-Safe Context Containment**
- **Consolidation:** Move standalone `dsh-*` repos under `the-ivory-tower/packages/*` (`pnpm-workspace.yaml`) + compile-time-only `packages/contracts` (`@ivory-tower/contracts`, `"workspace:*"`, erased by `esbuild` at bundle time so standalone `npm publish` per package keeps zero internal runtime deps).
- **CRITICAL Agent-Containment Workflow (Preventing `Cursor Auto` / `Qwen` Context Sprawl in Monorepo):**
  - Moving 9 repos (`~350+` files) into one directory creates a trap if `Cursor Auto` runs unguided `glob("**/*.ts")` or workspace-wide `grep`! Bake **3 hard guardrails** into the monorepo commit on Day 1:
    1. **Short Root `/AGENTS.md` (`<= 45` lines):** Package directory map + **Hard Monorepo Fence Rule**: *"Scope ALL `read`/`glob`/`grep` strictly to your target `packages/<pkg>/` + `packages/contracts/`! NEVER search sibling `packages/*` unless executing a root contract migration."*
    2. **Path-Scoped `.cursor/rules/<pkg>.mdc` (`globs: ["packages/<pkg>/**"]`) + `packages/<pkg>/AGENTS.md` (`<= 25` lines):** Auto-attaches *only* when an agent touches that package, naming its exact test command (`pnpm --filter dsh-<pkg> test`), public seam in `packages/contracts`, and forbidden imports.
    3. **Single Root GitHub Actions CI (`.github/workflows/ci.yml`):** Runs `pnpm -r build && pnpm -r test` (`< 5s` total across all 9 hermetic suites!) + `verifyHostPlugin` / `verifyClientPlugin` conformance checks (enforcing root JSON Schemas, Two-Shape GBNF bag rule, Cordis 5 Proxy safety, and **`tools/execute` / `agent/pre-step` waterfall `next()` delegation**!).

### 2.2 Thin Zero-Fork `apps/ivory-desktop` Electron App *(Verified Upstream Reality — DO NOT RE-RESEARCH)*
- **Primary Real-World Target #1:** **`mac-arm64` (`.dmg` for Apple Silicon MacBook — Pauline) + `linux-x64` (`.AppImage` / `.deb` local dev) + `win-x64` (`.exe`)**, built cleanly via GitHub Actions matrix (`macos-14`, `ubuntu-latest`, `windows-latest`).
- **Verified Upstream Facts (`@deepseek-ai/deepseek-harness` `0.2.2-rc.5` & `@aquintanar/browser39@2.0.0` — Read Before Coding!):**
  1. **Why NOT to use upstream `apps/desktop` (`@deepseek-ai/dsh-desktop`):**
     - `apps/desktop/scripts/desktop-build-paths.mjs:7` hardcodes `SUPPORTED_TARGETS = new Set(['mac-arm64', 'mac-x64', 'win-x64'])` — it **throws `unsupported target linux-x64` on Linux**!
     - It is wired to DeepSeek Account sign-in, Tencent Cloud COS auto-updates, Windows EV token signing, and bundles a **500+ MB Python + NumPy + Pandas wheel archive (`primary-runtime`)** that Ivory Tower *never uses* (since `preset-studio` disables `bash` and Python Office skills).
  2. **`browser39` Bundling Is Already Solved on npm (Zero Side-Installer Needed!):**
     - Verified in `dsh-web-missions/node_modules/@aquintanar/browser39/package.json`: `@aquintanar/browser39@2.0.0` (Apache-2.0, single binary, zero external Chrome needed) **already ships prebuilt npm `optionalDependencies` for all 5 targets**: `darwin-arm64` (MacBook!), `darwin-x64`, `linux-x64`, `linux-arm64`, and `win32-x64`!
     - When GitHub Actions `macos-14` runs `pnpm install && electron-builder --mac arm64`, `pnpm` automatically pulls `@aquintanar/browser39-darwin-arm64`, `@myriaddreamin/typst-ts-darwin-arm64`, and `@resvg/resvg-js-darwin-arm64` straight into the `.dmg`! Only requirement: include `**/@aquintanar/**`, `**/@myriaddreamin/**`, and `**/@resvg/**` in `electron-builder`'s `asarUnpack` so child binaries & `.node` addons execute outside `app.asar`.
  3. **Clean Architecture of `apps/ivory-desktop` (`~250` LOC inside our monorepo, 100% Zero-Fork):**
     - Pure Node runtime (`node:sqlite` is built into Electron 44's Node 22.14+/24).
     - Pre-stages a self-contained Studio profile at build time with **all 9 `dsh-*` Studio bricks pre-installed** (seeded on first launch into `DSH_HOME = path.join(app.getPath('userData'), 'ivory-studio')` — **zero CLI, Node, or `pnpm` needed on Pauline's MacBook!**).
     - Spawns bundled `dsh web --port 0 --no-open` (`ELECTRON_RUN_AS_NODE=1`, `IVORY_COURSES_ROOT = path.join(app.getPath('documents'), 'IvoryTower', 'Courses')`), opens an `IVORY TOWER`-branded `BrowserWindow` (`#FAF7F2` Paper theme, native folder dialog, native `shell.showItemInFolder` for `📂`), and packages via `electron-builder`.

---

## 3. `v0.2` Core Brick Feature Backlog *(Wave 5 Priorities)*

### 3.1 `dsh-ivory-shell` (`0.2.0` — Ivory Studio Menu, First-Run Connection Card & Safe Compaction Inheritance)
- **Verified Upstream Fact (`@deepseek-ai/dsh-client-ui-settings-models` — DO NOT RE-IMPLEMENT):**
  - `ui-settings-models` is **already active** in `dsh-ivory-shell`! It writes masked write-only secrets via `credentials.set` (`.credentials.yaml`), supports OpenRouter/Anthropic/Gemini/OpenAI + Custom OpenAI-compatible endpoints (`:8080/v1`, `:11434/v1`, LiteLLM) with `[Fetch available models]`, and exposes two official extension slots: **`settings.models.provider-card`** and **`settings.models.footer`** (`packages/client/ui-settings-models/README.md:80`)!
- **What `dsh-ivory-shell@0.2.0` Adds for Non-Dev Desktop Users (Pauline / Teachers / Family, `~2h`):**
  1. **Safe Compaction Default (`CRITICAL`):** Ensure `preset-studio` in `dsh-ivory-shell` & `apps/ivory-desktop` defaults `summarizationProvider: ""` and `summarizationModel: ""` (inheriting whichever active model the user configured so compaction **never** crashes looking for an unconfigured `akqui-litellm` sidecar!), while letting power/enterprise users optionally pick a fast sidecar model in the `🏛️ Studio` menu.
  2. **First-Run Discoverability on `StartDeskFrame`:** When `0` reachable LLM models are configured, show a calm **"🔌 Connect AI Model"** card right on the Start Desk:
     - **`🏢 Enterprise / Akquinet LiteLLM (ISO-27001)`** (paste Gateway URL + API Key → auto-fetches models + configures optional fast compaction sidecar!),
     - **`☁️ OpenRouter / API Key`**,
     - **`💻 Local Ollama (:11434) / llama.cpp (:8080)`** (`1`-click local `/v1/models` probe).
  3. **Dedicated `🏛️ Studio` Preferences Menu (Button in Left Shelf Header + `settings.models.footer`):**
     - Context/Compaction Tier presets (`Cloud`, `Enterprise LiteLLM`, `Local 32k`, `Local 64k`, `Local 128k + Sidecar` → auto-deriving `headroomTokens` / `retainTokens`),
     - House-Style Defaults: UI & Document Language (`Deutsch` / `English`), Default EU AI Act Footer Policy (`Reviewed` / `Draft` / `Off` / `Custom institution`), Default Paper (`A4` / `Letter`),
     - Optional Web Search Key (`SERPER_API_KEY` / `SEARXNG_URL` written to `credentials` / `.env` alongside zero-key bundled `browser39`), and 1-Click *Hausmeister* (`ctx.regisseur.sweep`).
  4. **Optional Voice Dictation (STT-Only):** Evaluate `@deepseek-ai/dsh-client-ui-voice-input` wired to local/enterprise Whisper endpoint → composer text.

### 3.2 `dsh-fundus` (`0.2.0` — `.docx` / `.odt` / `.pdf` Chunker First, Adapted Quotes & Consent-Gated DSGVO Triage)
1. **#1 Wave-5 Unlock — Deterministic `.docx`, `.odt` (ODF) & Text-Layer `.pdf` Intake:**
   - Parse `.docx` (OOXML) and `.odt` (LibreOffice OpenDocument — both ZIP+XML via built-in `node:zlib`!) plus text-layer `.pdf` into structured `SourcePassage` chunks (`headings`, `paragraphs`, `tables`, embedded media) with **zero external office binaries**.
2. **Didactic Adaptation Provenance Mode (`provenance.mode?: 'verbatim' | 'adapted'`):**
   - Allow simplified/grade-adapted school excerpts (*„Vereinfacht nach: …“* / `"Adapted from: …"`) to carry honest `Fundus` `sourceId` attribution without blocking export on strict verbatim `indexOf`.
3. **Optional SQLite `Float32` Embeddings + RRF & One-Shot `FundusVisionAdapter` + Image Callout Pins (`① ② ③`).**

### 3.3 `dsh-galley` (`0.3.0` — Self-Extending Workspace Templates, Graceful Word Handoff & On-Demand Vision/Syntax Tools)
1. **Agent-Authored Workspace Templates & Skills (`.dsh/galley-templates/*.json`):**
   - Keep `Galley` flexible rather than rigid: expose a clean tail tool (`galley_save_template`) so the agent can capture a teacher's preferred custom layout as a reusable blueprint, while keeping `.docx` export rock-solid so users can always click-edit or finish edge-case layouts in Word / LibreOffice!
2. **On-Demand Token-Safe Tail Tools (Parked from Wave-3 Findings `#7b` & `#18b`):**
   - `galley_syntax_help` (`0` tokens at rest) & `galley_preview_page` (`max 768px`, `~280` tok/page via `@resvg/resvg-js`, never auto-injected) + preflight warning on untouched generic `"Sheet 2"` titles.
3. **Explicit `[👁️ Student-Eye Check]` Action**, Multi-Level Differentiation (`G / M / E` Sheets), and B&W Copier Profile.

---

## 4. Postponed Optional Leaves, `v0.3+` Governance Horizon & Explicit Rejections

### 4.1 Postponed Optional Leaf — `dsh-almanac` (`v0.3+`, Parked at `M0` `0.0.1`)
- **Decision (`2026-11-28`):** Postponed until Core Studio + Desktop app + `.docx`/`.odt`/`.pdf` intake are in daily use. Attaches strictly inward (`StudioTailToolProvider` + `ctx.galley` consumer).

### 4.2 `v0.3+` Horizon: Consent-Gated DSGVO / ISO-27001 Drive Classifier, Compliance Audit & Decider Petri-Net
1. **Consent-Gated 4-Bucket Drive Triage (`DSGVO` / `§ 30 SchulG` Safe-Harbor Intake):**
   - Strictly opt-in folder scan restricted to **Local LLM (`Ollama`/`llama.cpp`) or ISO-27001 certified RZ (`Akquinet LiteLLM`)** — never public unvetted cloud! Classifies pointed user folders before ingestion into 4 buckets:
     1. **`PII / Personenbezogene Daten`** (*Klassenlisten*, grades, parent/student data) → **Hard Quarantine (never index, never send to LLM)**,
     2. **`Teaching Material / Fachmaterial`** → `dsh-fundus`,
     3. **`Timetables / Ferien / Pläne`** → `dsh-almanac` region,
     4. **`Behördendokumente / Vorgaben / Kerncurricula`** → pinned institutional reference constraints.
2. **Verifiable EU AI Act / Institutional Audit Trail & Decider Petri-Net Evolution:**
   - Every run already records a deterministic, replayable provenance & tool-decision trail (`session.v4.jsonl.zstd` + `packet.json` journal + `quoteSha256` + `mission_verify`), providing built-in compliance evidence and a clean foundation for a future **Decider Petri-Net** workflow layer.
3. **Classroom Smartboard Presenter (`Tafel-Ansicht`)**, **Runtime Monetary Budget Guard (`@deepseek-ai/dsh-token-meter`)**, and OS Share / Resend delivery.

### 4.3 Explicit Non-Goals / Rejections
- **Rejected:** Forking `@deepseek-ai/dsh-tool-fs`, `@deepseek-ai/dsh-desktop`, or `@deepseek-ai/deepseek-harness` core prematurely; flat `ME.md`/`MEMORY.md` chat scratchpads in Studio (use noun-scoped `StudioBrief` + `Fundus` + episodic `Morgue`); hand-rolled raw SMTP client; open-recipient agent email; student/parent PII anywhere in Studio schemas.
