# The Ivory Tower — Single Backlog & Horizon Sink (`BACKLOG.md`)

**Pinned Upstream Target:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`, `2026-11-18`).  
**Anti-Doc-Sprawl Rule:** [`README.md`](./README.md) and [`ARCHITECTURE.md`](./ARCHITECTURE.md) describe **shipped truth**; [`studio-kit/`](./studio-kit/) holds active build contracts only (protecting worker token budgets). All active polish waves, `v0.2+` roadmap items, postponed leaves, and explicit rejections live in **this single file**. Audits and live dogfood ledgers live in [`reviews/`](./reviews/).

---

## 0. Current Focus — Wave 2.5 Core Studio Hardening (`9/9` Core Bricks)

> **Strategic Decision (`2026-11-28`):** **`dsh-almanac` is postponed to `v0.3+`** (see **§4.1**). All engineering focus stays on making the **9-brick Core Studio** (`galley`, `galley-templates`, `fundus`, `plates`, `regisseur`, `ivory-shell`, `compaction-studio`, `web-discovery`, `web-missions`) effortless across local 27B, fast MoE, and cloud models.

### Active Execution Batch (Wave 2.5 — In Flight via Firestation Handover)
- **Master Evidence & Triage (`Findings #0–#22`):** [`reviews/2026-11-28-wave2-dogfood-9of10.md`](./reviews/2026-11-28-wave2-dogfood-9of10.md)
- **Mechanical & `eris` Schema Tightening Sheet:** [`reviews/2026-11-28-theme-a-mechanical-fixes.md`](./reviews/2026-11-28-theme-a-mechanical-fixes.md)
- **Autonomous Execution Brief:** [`reviews/2026-11-28-HANDOVER-FIRESTATION-CARBON.md`](./reviews/2026-11-28-HANDOVER-FIRESTATION-CARBON.md)
  1. **`dsh-galley` (`0.2.5` → `0.2.6`, `CR-003`):** Fix `output.schema` `"value.proof"` crash + surface `compileError`; `eris`-style closed `block`/`patch`/`slot` JSON Schemas; `normalizeMathForTypst` (`\eta`, `\cdot`, `\frac`, `_{ein}`, `\xrightarrow`); `source_text` `\n\n` fix; `callout.title`; loud empty-`patch` check + `batch ops[i]` index; `locale: 'de'` starter titles; canonical `ctx.galley.stageMedia` (`WebP → PNG` via `@resvg/resvg-js`); `'galley'` probe-packet housekeeper; `💬` block chat-ref.
  2. **`dsh-fundus` (`0.1.3` → `0.1.4`, `CR-002`):** `fundus_stage_media` tail tool (`10th` Studio tail tool); `.wiki`/`.csv` intake; `byKind`/`vaultStats` + true `hasMore`/`returnedCount` search counts; `computedQuoteSha256` on `FUNDUS_HASH_MISMATCH`; `FundusPane` `[+ Import]` bar (upload + folder path), `<dialog>` Lightbox, `[+ Insert]`, and `💬` chat-ref.
  3. **`dsh-plates` (`0.1.1` → `0.1.2`, `CR-002`):** `PlateReceipt.recommendedBlock`; widened `rx=165, ry=112` `venn-2` ellipses + `density: 'compact'` + `columnTitles` doc; `PlatesPane` 2-section grouping (`📌 In This Document` vs collapsed `🗂️ Course Library & Drafts`), `[Insert into document]` with confirmation toast, `<dialog>` SVG Lightbox, reactive DE/EN locale, and `💬` chat-ref.
  4. **`dsh-regisseur` (`0.1.0` → `0.1.1`, `CR-001`):** Structured `ToolGuardDenial` error codes + `lockedBy` (`auto` vs `🔒 human`) guidance; language-preservation cue; per-session `liveActivity` tracker (`'web-missions' | 'fundus' | 'plates' | 'galley'`); clickable **`📝 Brief`** inline card above composer.
  5. **`dsh-ivory-shell` (`0.1.0` → `0.1.1`, `CR-001`):** Strip `ui-plugin-manager`, `ui-settings-web-search`, `subagent`, `agent-loop` & idle `@deepseek-ai/dsh-web*` rows; anchor user prompt language & `.dsh/` prohibition in `persona.prefix`; unblock mid-turn Conversation/Document/Shelf navigation (`ctx.layout.selectPanel(null)`); add confined `POST /api/ivory-shell/reveal` (`📂`); wire bottom-right Stage Monitor + polite `👁️ Follow` toggle.

### Release & Wave-2.5 Verification Gate (Next Operator Step)
1. Review commits across the 5 bumped bricks → `git push` + `npm publish` (`dsh-galley@0.2.6`, `dsh-fundus@0.1.4`, `dsh-plates@0.1.2`, `dsh-regisseur@0.1.1`, `dsh-ivory-shell@0.1.1`, plus `dsh-compaction-studio@0.1.1` if not yet on npm).
2. Run `./studio-kit/scripts/boot-ivory-3088.sh --sync-packages` and verify UX poke flows on `:3088` (Lightbox, `[+ Import]`, `[Insert into document]`, `💬` chat-ref, `📝 Brief` card, `📂` folder reveal, and `👁️ Follow`).

<details>
<summary><strong>Saved <code>:3088</code> Cross-Model Dogfood Prompts (Zero Token Re-Read)</strong></summary>

- **Prompt A (Geschichte 9b — Hyperinflation 1923 · Mission → Worksheet + Answer Key):**
  `Wir entwerfen für Geschichte Klasse 9b (45 Min.) ein druckfertiges Arbeitsblatt zum Krisenjahr 1923 (Ruhrkampf & Hyperinflation). Prüfe zuerst mit fundus_search bestehende Quellen, führe eine kurze Web-Mission (max. 3 seriöse Treffer wie LeMO/DHM oder bpb) für echte Zahlen und ein kurzes Quellenzitat durch, öffne in Galley ein Paket (locale: "de", Sheet 1 Arbeitsblatt targetPages: 1, Sheet 2 Erwartungshorizont mit dependsOn targetPages: 1), halte overflowLinesOnLastPage: 0 ein, exportiere .pdf + .docx und gib am Ende 5 Punkte technisches Integrations-Feedback.`
- **Prompt B (Physik EF — Photovoltaik & Wirkungsgrad · Math + `dependsOn` Staleness):**
  `Erstelle für Physik EF (45 Min.) eine 2-seitige Galley-Mappe "Solarzelle, Bestrahlungsstärke & Wirkungsgrad" (locale: "de"): recherchiere reale Richtwerte zur Globalstrahlung in Deutschland, baue Sheet 1 mit Formelkasten (math-Inlines), Vergleichstabelle und 3 Aufgaben inkl. cloze, Sheet 2 Musterlösung mit dependsOn. Ändere danach in Aufgabe 2 die Modulfläche per patch, prüfe die stale-Markierung in Sheet 2, ziehe die Lösung nach bis stale: false und overflow: 0 gilt, exportiere .pdf + .docx und gib 5 Punkte Tool-Feedback.`
- **Prompt C (Politik Q1 — Kommunale Wärmeplanung · Landscape `Verlaufsplan` + `plates_flow` + `Review` `galley_annotate`):**
  `Entwirf für Politik/Wirtschaft Q1 (90 Min., locale: "de") eine zweiteilige Unterrichtsmappe zum Thema "Kommunale Wärmeplanung – Konflikt zwischen Klimaziel, Mieterschutz und Stadtwerken": Sheet 1 im Querformat (landscape, targetPages: 1) als tabellarischer Verlaufsplan; Sheet 2 im Hochformat (portrait, targetPages: 1) mit 4 kontrastierenden Rollenkarten und einem plates_flow-Wirkungsgefüge (media-below). Wechsle danach via studio_brief in mode: "review", prüfe Zeitbudget und Kontroversitätsgebot per galley_read_block und hänge 2–3 Randnotizen via galley_annotate an. Wechsle zurück in "build", exportiere .pdf + .docx und gib Feedback.`
- **Prompt D (Boss Prompt — BM25 `Regisseur` + `Fundus` Mission Intake + 4× `Plates` + `Galley`):**
  `Baue eine Unterrichtsmappe "Industrialisierung & Eisenbahnbau in Deutschland (1835–1913)" (Geschichte 9b, locale: "de"): 1. Entdecke via studio_find_tool die Archiv- und Bildtafel-Werkzeuge. 2. Führe eine kurze Web-Mission zu den Streckenkilometern (1835–1913) durch, importiere sie via studio_call_tool (fundus_import_mission) und binde ein Zitat mit echter provenance ein. 3. Erzeuge via studio_call_tool eine plates_timeline (1834–1871), ein plates_chart (Streckennetz) und eine plates_exercise (matching + Lösungs-Tafel) und binde sie mit slot mode "media-below" auf Sheet 1 & Sheet 2 ein. 4. Prüfe preflightWarnings = 0 und targetPagesMet = true, exportiere .pdf + .docx und berichte.`
- **Prompt E (Biologie 8a — `StudioBrief` + `venn-2` `plates_exercise` + Differentiation `callout`):**
  `Wir konzipieren für Biologie Klasse 8a (45 Min., locale: "de") ein Übungsblatt "Fotosynthese & Zellatmung im Vergleich" (inkl. 1-seitigem Lösungsblatt, jeweils targetPages: 1): 1. Halte Ziel, Lerngruppe und 3 Entscheidungen in studio_brief fest. 2. Erzeuge mit plates_exercise ein "venn-2"-Diagramm als Schüler-Variante (showSolution: false) und Lehrer-Lösungstafel (showSolution: true). 3. Baue Sheet 1 (Header, prose-Einleitung, Venn-Tafel, callout-Tipp-Kasten, 2 Aufgaben inkl. Lückentext) und Sheet 2 (Musterlösung mit dependsOn + Lösungs-Tafel), exportiere .pdf + .docx.`

</details>

---

## 1. Completed Wave-1 & Wave-2 Baseline (Shipped History)

- **Wave 1 (`2026-11-25..27`):** Shipped `dsh-build-tools@0.2.0`, `dsh-galley@0.2.2`, `dsh-galley-templates@0.1.0`, `dsh-web-discovery@1.1.0`, `dsh-web-missions@1.0.0`, `dsh-fundus@0.1.0`, `dsh-plates@0.1.0`, `dsh-compaction-studio@0.1.0`, `dsh-ivory-shell@0.1.0`.
- **Slice 0 Audit Drain (`2026-11-28` Morning, from `reviews/2026-11-27-fable-5.2-max.md`):** Shipped `dsh-fundus@0.1.1–0.1.3` (root JSON Schemas, compound substring recall, tri-state `checkQuotes`, Cordis 5 `ctx.config` boot fix), `dsh-compaction-studio@0.1.1` (`b1…` IDs), `dsh-galley@0.2.3–0.2.5` (session packet isolation, `"TITEL"` fix, `remove`/`move` human proposals, `op: 'batch'`, export preflight gate, direct-manipulation paper hit-bands, opt-in `7.5pt` colophon, `ctx.galley.runPreflight`), and `dsh-plates@0.1.1` (`dryRun` GC).
- **Wave 2 Core Completion & 9-Run Dogfood (`2026-11-28` Midday/Afternoon):** Shipped & published `dsh-regisseur@0.1.0` (`npm` + GitHub), verified all `9/9` core bricks live on `:3088` across `Qwen3.8-27B` local, `Google Gemini 4 Carbon` OpenRouter, and `qwen3.6:35b-a3b` (`175 tok/s` MoE), and distilled all 22 findings into Wave 2.5 above.

---

## 2. `v0.2` Engineering Hygiene & Monorepo Lab (After Wave 2.5 Publish)

1. **`pnpm workspaces` & `@ivory-tower/contracts` Consolidation:**
   - Consolidate the standalone `dsh-*` repos under a single `pnpm-workspace.yaml` (`packages/*`) with a compile-time-only `@ivory-tower/contracts` package (`"workspace:*"`, erased by `esbuild` at bundle time, per-package `npm publish` preserved) to retire hand-mirrored duck-types permanently.
2. **Shared Plugin Conformance Runner (`@ivory-tower/test-kit` / `dsh-build-tools`):**
   - `verifyHostPlugin(apply)` + `verifyClientPlugin(apply)`: assert real root JSON Schemas on `ctx.tools.register`, `{ type: 'object' }` `output.schema`, Cordis 5 Proxy safety (`ctx.config` / `ctx.logger` object traps), callable `title()`/`guide` on `sidebarRightTabs.register`, and real selector-hook execution on UI slot components.
3. **Read-Only Dogfood Session-Log Extractor (`studio-kit/metrics/summarize-ivory-sessions.mjs`):**
   - Parse `~/.dsh-ivory/sessions/` logs to extract exact turns, steps, tool-call distributions, retry counts, and token usage per dogfood run into `metrics/ledger.jsonl` automatically.

---

## 3. `v0.2` Core Brick Feature Backlog

1. **`dsh-fundus` (`0.2.0` — Real Teacher Document Formats & Optional Hybrid Search):**
   - **Deterministic `.docx` & Text-Layer `.pdf` Intake First:** Structural extraction of `.docx` (OOXML paragraphs, headings, tables, embedded images) and text-layer `.pdf` into `SourcePassage` chunks before neural embeddings.
   - **Optional SQLite `Float32` Embeddings + RRF (`nomic-embed` / `Qwen3-Embedding`) & One-Shot `FundusVisionAdapter` (OCR / captioning for historical scans & caricatures).**
   - **Non-Destructive Image Callout Pins (`① ② ③` SVG overlay on `Fundus` media).**
2. **`dsh-galley` (`0.3.0` — Didactic Review & Print Profiles):**
   - **Explicit `[👁️ Student-Eye Check]` Action (Button / Command Only):** Blind check passing `Sheet 1` *without* `Sheet 2` answer key to catch leaked hints (like Run #6's `Aufgabe 1c` parenthetical numbers!) → `galley_annotate`.
   - **Multi-Level Differentiation (`G / M / E` Sheets), B&W School-Copier Contrast Profile & Optional `.docx` `<asvg:svgBlip>` Dual-Blip.**
3. **`dsh-ivory-shell` (`0.2.0` — Zero-YAML Onboarding & Voice):**
   - **Non-Dev "Studio Connections & Context Tier" Drawer:** Masked API key inputs writing to hot-reloading `ctx.credentials` + simple Context Tier presets (`Cloud Studio`, `Local 32k`, `Local 64k`, `Local 128k + Sidecar`) auto-deriving compaction `headroomTokens` / `retainTokens`.
   - **System Pulse & 1-Click *Hausmeister*:** Status-bar health indicator + UI trigger for `ctx.regisseur.sweep(cwd, { dryRun })`.
   - **Voice Dictation (STT-Only):** Evaluate upstream `@deepseek-ai/dsh-client-ui-voice-input` (`packages/experimental/client-ui-voice-input`) wired to local `whisper-server` / Whisper API → editable composer text.

---

## 4. Postponed Optional Leaves, `v0.3+` Horizon & Explicit Rejections

### 4.1 Postponed Optional Leaf — `dsh-almanac` (`v0.3+`, Parked at `M0` `0.0.1`)
- **Decision (`2026-11-28`):** Postponed intentionally until the 9-brick Core Studio has seen sustained real-world authoring use.
- **Why safe to park:** `dsh-almanac` (`Reihe.json` Unit Spine, ICS/state school-holiday slot mapping, cancellation shifting, *Stoffverteilungsplan* Galley export) is a pure inward-attaching leaf (`StudioTailToolProvider` + `ctx.galley` consumer). Nothing in the 9 core bricks depends on it, and avoiding premature calendar/timetable/social edge cases keeps the Studio sharp and focused on material creation.

### 4.2 `v0.3+` Horizon & Undecided Ideas
- **Classroom Smartboard Presenter (`Tafel-Ansicht` in `dsh-galley` `v0.3+`):** `16:9` `28pt` browser presenter over the active Packet with tap-to-reveal answer blocks.
- **Runtime Monetary Budget Guard (`v1.9`):** Hook `@deepseek-ai/dsh-token-meter` + OpenRouter `/api/v1/key` balance sync for hard spend caps on batch runs.
- **Undecided:** Guided 3-step Studio Recipes (human-gated checklists); OS Share / Resend HTTPS export delivery.

### 4.3 Explicit Non-Goals / Rejections
- **Rejected:** Forking `@deepseek-ai/dsh-tool-fs` or `@deepseek-ai/deepseek-harness` core prematurely; `dsh-memento` flat chat memory in Studio (use noun-scoped `StudioBrief` + `Fundus`); hand-rolled raw SMTP client; open-recipient agent email; student/parent PII anywhere in Studio schemas.
