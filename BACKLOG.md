# The Ivory Tower — Single Backlog & Horizon Sink (`BACKLOG.md`)

**Pinned Upstream Target:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`, `2026-11-18`).  
**Anti-Doc-Sprawl Rule:** `README.md` describe shipped truth; `studio-kit/` holds active build contracts only (never roadmaps, to protect worker token budgets). All unbuilt work, audit fixes, fast-follow polish, and explicit rejections live in **this single file**. External audits live in `reviews/`.

---

## 0. Weekend Cold-Start Runbook (Zero Chat Re-Read Needed)

### Saturday — 4 Execution Blocks (`8/10` → `10/10` Live on `:3088`)
1. **Block 1 · Morning (`~60–75 min`, 3 Parallel Tabs — Drain Audit Queues):**
   - **Tab A (`~/dev/dsh-fundus` · Cursor Auto):** Execute `agent/reviews/2026-11-27-fable-audit.md` (JSON Schema wire fix, tri-state provenance, FTS5 `trigram` German compounds) → commit `0.1.1`.
   - **Tab B (`~/dev/dsh-compaction-studio` · Local Qwen / Cursor):** Execute `agent/reviews/2026-11-27-fable-audit.md` (`b1, b2…` block IDs) → commit `0.1.1`.
   - **Tab C (`~/dev/dsh-galley` · Carbon):** Execute `agent/reviews/2026-11-27-fable-audit.md` (unpinned-session leak fix, `"TITEL"` header fix, `remove`/`move` proposal gate, `op: 'batch'`, preflight on `galley_export`) → commit `0.2.3`.
2. **Block 2 · Late Morning / Midday (`~90 min` — Ship `dsh-regisseur` + Spec `dsh-almanac`):**
   - **Tab A (`~/dev/dsh-regisseur` · Carbon):** `agent/SPEC.md` is **100% frozen & ready**. Implement `M1 → M2 → M3` straight through → commit `0.1.0`.
   - **Tab B (`~/dev/dsh-almanac` · Rubberduck `~25 min`):** Co-author `dsh-almanac/agent/SPEC.md` (`Reihe.json`, SH holidays/ICS, cancellation shifter, *Stoffverteilungsplan* Galley export — `0%` blocked by `regisseur`).
3. **Block 3 · Early Afternoon (`~25 min` — Midday `:3088` Gate at `9/10` Bricks!):**
   - Add `dsh-regisseur` to `studio-kit/scripts/boot-ivory-3088.sh`, run `./studio-kit/scripts/boot-ivory-3088.sh --sync-packages`, boot `:3088`.
   - Run **Boss Prompt D** below once on `Local Qwen3.8-27B` and once on `Google Gemini 4 Carbon (OpenRouter)`; visually open exported `.pdf` + `.docx` to confirm zero `"TITEL"` / schema / slot bugs *before* adding `Almanac`.
4. **Block 4 · Afternoon (`~90 min`) & Evening — Ship `dsh-almanac@0.1.0` (`10/10`) + Full Dogfood:**
   - Implement `dsh-almanac` (`M1 → M2 → M3`, Cursor Auto + Carbon review), add `dsh-almanac` to `boot-ivory-3088.sh`, `--sync-packages`, and run Prompts A–D below (+ Pauline UX poke test).

### Sunday — Calm Consolidation, Publish & Monorepo Lab
1. **Morning:** Fix paper-cuts surfaced by Saturday evening's live `:3088` runs & visual PDF/DOCX inspection.
2. **Midday (2FA Ready):** `git push` + `npm publish` all verified bricks (`dsh-plates@0.1.0`, `dsh-galley@0.2.3`, `dsh-fundus@0.1.1`, `dsh-compaction-studio@0.1.1`, `dsh-ivory-shell@0.1.0`, `dsh-regisseur@0.1.0`, `dsh-almanac@0.1.0`).
3. **Afternoon (Optional Learning Lab):** Execute **§3.0 (`pnpm workspaces` + `@ivory-tower/contracts`)** once all 10 repos are green and tagged.

<details>
<summary><strong>Copy-Paste <code>:3088</code> Dogfood Prompts (Saved Here for Zero Token Re-Read)</strong></summary>

- **Prompt A (Geschichte 9b — Hyperinflation 1923 · Mission → Worksheet + Answer Key):**
  `Wir entwerfen für Geschichte Klasse 9b (45 Min.) ein druckfertiges Arbeitsblatt zum Krisenjahr 1923 (Ruhrkampf & Hyperinflation). Prüfe zuerst mit fundus_search bestehende Quellen, führe eine kurze Web-Mission (max. 3 seriöse Treffer wie LeMO/DHM oder bpb) für echte Zahlen und ein kurzes Quellenzitat durch, öffne in Galley ein Paket (locale: "de", Sheet 1 Arbeitsblatt targetPages: 1, Sheet 2 Erwartungshorizont mit dependsOn targetPages: 1), halte overflowLinesOnLastPage: 0 ein, exportiere .pdf + .docx und gib am Ende 5 Punkte technisches Integrations-Feedback.`
- **Prompt B (Physik EF — Photovoltaik & Wirkungsgrad · Typst Math + `dependsOn` Staleness):**
  `Erstelle für Physik EF (45 Min.) eine 2-seitige Galley-Mappe "Solarzelle, Bestrahlungsstärke & Wirkungsgrad" (locale: "de"): recherchiere reale Richtwerte zur Globalstrahlung in Deutschland, baue Sheet 1 mit Typst-Formelkasten (math-Inlines), Vergleichstabelle und 3 Aufgaben inkl. cloze, Sheet 2 Musterlösung mit dependsOn. Ändere danach in Aufgabe 2 die Modulfläche per patch, prüfe die stale-Markierung in Sheet 2, ziehe die Lösung nach bis stale: false und overflow: 0 gilt, exportiere .pdf + .docx und gib 5 Punkte Tool-Feedback.`
- **Prompt C (Politik Q1 — Kommunale Wärmewende · Landscape Verlaufsplan + `galley_annotate` Lektorat):**
  `Plane eine kontroverse Politik/Wirtschaft-Doppelstunde (Q1, 90 Min.) zur kommunalen Wärmeplanung: Sheet 1 im Querformat (landscape, targetPages: 1) als tabellarischer Verlaufsplan, Sheet 2 im Hochformat mit kontrastierenden Rollenkarten (card-grid oder two-column). Prüfe danach im Lektorats-Stil Zeitbudget und Beutelsbacher Konsens per galley_read_block und hänge mindestens 2 präzise Randnotizen via galley_annotate an. Exportiere .pdf + .docx + 5 Punkte Feedback.`
- **Prompt D (Wave-2 Boss Prompt — BM25 `Regisseur` + `Fundus` Intake + `Plates` `media-below` + `Galley`):**
  `Baue eine Unterrichtsmappe "Industrialisierung & Eisenbahnbau in Deutschland (1835–1913)" (Geschichte 9b, locale: "de"): 1. Entdecke via studio_find_tool die Archiv- und Bildtafel-Werkzeuge. 2. Führe eine kurze Web-Mission zu den Streckenkilometern (1835–1913) durch, importiere sie via studio_call_tool (fundus_import_mission) und binde ein Zitat mit echter provenance ein. 3. Erzeuge via studio_call_tool eine plates_timeline (1834–1871), ein plates_chart (Streckennetz) und eine plates_exercise (matching + Lösungs-Tafel) und binde sie mit slot mode "media-below" auf Sheet 1 & Sheet 2 ein. 4. Prüfe preflightWarnings = 0 und targetPagesMet = true, exportiere .pdf + .docx und berichte über BM25-Discovery, Plates-SVGs und media-below.`

</details>

---

## 1. Slice 0 — Shipped-Brick Audit Fixes (DO FIRST Tomorrow Before `Regisseur`!)
*(Surfaced by `reviews/2026-11-27-fable-5.2-max.md`; scoped task sheets sit in each brick's `agent/reviews/2026-11-27-fable-audit.md`.)*

1. **`dsh-fundus` (`0.1.1` — `:3088` Wire Blocker):**
   - Fix `fundus_search` & `fundus_read` `ctx.tools.register` `parameters` (`src/host/index.ts:99-140`) to real root JSON Schema `{ type: 'object', additionalProperties: false, properties: {...}, required: [...] }`.
   - Make `verifyQuote` / `checkQuotes` **tri-state**: flag malformed/hallucinated non-Fundus `sourceId`s (`severity: 'warn'`) instead of silently returning `ok: true`.
   - Add FTS5 **`trigram`** secondary index/fallback (or compound-substring search) so German compounds (`"Strompreis"` → `"Industriestrompreis"`) match without needing embeddings.
2. **`dsh-galley` (`0.2.3` — Real-Session Defects & Speed):**
   - **Kill cross-chat document leak (`src/host/inject.ts:472-473` & `src/host/index.ts:249-255`):** When `sessionId` is present and unpinned, active packet MUST be `null` (never fall back to workspace-global `store.getActivePacket()`); confine tool `cwd` to session `cwd` when `exec.agent.session.header.cwd` is set.
   - **Fix `"TITEL"` blank-header bug (`src/host/tools.ts:559-561`, `src/typst/index.ts:319`):** Map `raw.body` / `raw.title` into `fields.titel` when `raw.fields` is omitted; omit `"TITEL"`/`"DOCUMENT"` eyebrow when empty; emit preflight warning on empty header title.
   - **Protect human blocks on `remove` & `move` (`src/host/tools.ts:1137-1138`):** Trigger proposals in `auto` mode whenever `origin === 'agent'` and `preOpOrigin === 'human'` across `patch`, `remove`, AND `move`!
   - **Atomic `op: 'batch'` on `galley_edit_block`:** Collapse 8–15 single-block tool calls into `1` step + `1` `rev++` + `1` Typst compile; clarify tool descriptions so agents don't redundantly call `galley_export` + `present` on every intermediate turn.
   - **Preflight on `galley_export` + unsourced `source_text` warning:** Run `runPreflight` (catching thrown checker errors as warnings rather than swallowing) before agent `galley_export`; refuse agent export when `severity: 'error'` preflight items remain (unless `allowWithErrors: true`), and warn when a `source_text` block has no `provenance`.
3. **`dsh-compaction-studio` (`0.1.1`):**
   - Fix block ID examples in the 7-section compaction prompt from `h1, q1, t1` to real Galley block IDs (`b1, b2, …`).
4. **Live `:3088` Verification Gate (Both Local Qwen + OpenRouter Carbon):**
   - Sync fixed tarballs into `~/.dsh-ivory`, run 1 live prompt on `Qwen3.8-27B` and 1 on `Google Gemini 4 Carbon (OpenRouter)`, and inspect the actual rendered PDF visually (`human_inspected` + `live_session` columns in telemetry).

---

## 2. Wave-2 Endgame — `dsh-regisseur@0.1.0` & `dsh-almanac@0.1.0`

### 2.1 `dsh-regisseur@0.1.0` (BM25 Tail Gateway, `.dsh/*` Guard & Behavioral Modes)
- **Okapi BM25 Tail Tool Gateway (`studio_find_tool` + `studio_call_tool`):**
  - Pure-TS Okapi BM25 (`k1 = 1.2, b = 0.75`) indexing `StudioTailToolProvider` descriptors inward from `ctx.plates`, `ctx.fundus`, and `ctx.almanac` (benchmarking 2-step BM25 vs. `eris` top-k for tech-talk telemetry).
  - **Zero Double-Escaping:** `studio_call_tool` accepts **`args: { type: 'object', additionalProperties: true }`** directly (with JSON-string fallback if a model passes a string), validating against the target tool's closed `StudioTailToolSchema`.
- **Hard `ctx.tools.guard` Protections (`0 ms`):**
  - **Filesystem Guard:** Deterministically deny `tool-fs` (`write` / `edit`) targeting `<cwd>/.dsh/galley/*` or `<cwd>/.dsh/plates/*` so models never corrupt packet/plate stores behind tool APIs.
  - **Behavioral Modes (`Discuss & Plan` | `Research` | `Co-Author` | `Review`):** Composer pill + `ctx.tools.guard` blocking premature `galley_edit_block` / `plates_*` calls while rubberducking in `Discuss & Plan`, and enforcing *Randnotizen*-only (`galley_annotate`) in `Review`.
- **Compaction-Proof `StudioBrief` (`<cwd>/.dsh/regisseur/brief-{sessionId}.json`) & Bounded Exit Gate:**
  - Lightweight `studio_brief` scratchpad surviving compaction outside chat history + Turn-1 orientation card + `agent/turn-stopping` preflight repair capped at `maxRepairsPerTurn = 1`.

### 2.2 `dsh-almanac@0.1.0` (Zero-PII Unit Spine & Holiday/Timetable Mapper)
- *Note:* Sequence after the core worksheet + `plates` + `fundus` loop is verified live on `:3088`.
- **Unit Spine (`<course>/almanac/reihe-{id}.json`):** Sequence of lessons, *Leitfragen*, competencies, pinned `fundus` `sourceId`s, linked `galley` `packetId`s, and a 30-second post-lesson `reflectionNote` slot (zero PII schema; note free-text chat privacy still relies on operator/local-model routing).
- **Holiday/ICS + Weekday *Stundenplan* Mapper:** Shifts downstream lessons cleanly on cancellations (*Wandertag*, illness) and exports a *Stoffverteilungsplan* into `dsh-galley`.

---

## 3. `v0.2` Immediate Post-Wave-2 Hygiene & Fast-Follow Polish

### 3.0 `TODO(monorepo)` — `pnpm workspaces`, `@ivory-tower/contracts` & Conformance Harness (Do Right After Wave-2 `:3088` Gate!)
- Migrate the `dsh-*` Studio bricks under a single `pnpm-workspace.yaml` (`packages/*`) + shared compile-time `@ivory-tower/contracts` package (`"workspace:*"`, erased at bundle time, per-package `pnpm publish` preserved) so hand-mirrored duck-types are retired permanently before `v0.2` feature work begins.
- **Shared Plugin Conformance Runner (`dsh-build-tools/test/harness.mjs` / `@ivory-tower/test-kit`):** Add `verifyHostPlugin(apply)` + `verifyClientPlugin(apply)` validating real root JSON Schemas on `ctx.tools.register` (and `output.schema` subset), real callable `title()`/`guide` definitions on `sidebarRightTabs.register`, `sidebar.right.pane.tab` slot wiring, and real selector-hook invocations on UI slot components — catching 90% of Lane-2/Lane-3 mock hallucinations automatically in `npm test`.

### 3.1 `dsh-galley` (`0.2.4+`)
- **Direct-Manipulation Paper (`ProofView` Click-to-Block):** Retain `(pageIndex, yTopPt, yBottomPt, blockId)` hit-bands from `#010000..#ff0000` Typst SVG anchors → hover highlight + click-on-paper to focus block `<textarea>`.
- **Opt-In Studio / Transparency Footer Colophon:** Configurable `colophon?: boolean | string` (opt-in per packet/template) placing a subtle `7.5pt` `#8A8379` bottom-margin line in PDF & `.docx`.
- **Explicit `[👁️ Student-Eye Check]` Action (Button / Command Only):** User-triggered blind check reading `Sheet 1` *without* `Sheet 2` answer key → `galley_annotate`.
- **Multi-Level Differentiation (`G / M / E` Sheets), B&W Copier Profile & Optional `.docx` `<a14:svgBlip>` Dual-Blip.**

### 3.2 `dsh-ivory-shell` (`0.2.0`) & Website Onboarding Docs
- **Non-Dev "Studio Connections & Context Tier" Drawer:**
  - Masked key inputs writing straight to hot-reloading `ctx.credentials` (zero server restart; keys never enter chat) + boolean-only `studio_setup_status` check.
  - Auto-derived compaction ratios from simple **Context Tiers** (`Cloud Studio`, `Local 32k`, `Local 64k`, `Local 128k + Optional Compaction Sidecar`) + Website Setup Guide documenting the exact `contextWindow ↔ maxTokens ↔ headroomTokens ↔ retainTokens` formula.
- **Fail-Soft System Pulse & Federated *Hausmeister*:** Status-bar health dot (`/api/*/health`) + federated `organ.sweep(cwd, { dryRun })` cleanup across `plates`, `galley`, and `web-missions`.
- **Voice Dictation (STT-Only):** Inspect/adopt upstream `@deepseek-ai/dsh-client-ui-voice-input` (`packages/experimental/client-ui-voice-input`) first before writing any custom `MediaRecorder` UI; wire to local `whisper-server` / Whisper API → editable composer text.

### 3.3 `dsh-fundus` (`0.2.0`) & `dsh-plates` (`0.2.0`)
- **`.docx` / `.pdf` Deterministic Intake First:** Prioritize real teacher `.docx` and text-layer `.pdf` ingestion + realistic `example_fundus` fixtures before neural embeddings.
- **Optional SQLite `Float32` Embeddings + RRF (`nomic-embed` / `Qwen3-Embedding`) & One-Shot `FundusVisionAdapter`.**
- **Non-Destructive Image Callout Pins (`① ② ③` SVG overlay on `Fundus` media).**

---

## 4. `v0.3+` Horizon & Explicit Non-Goals
- **Classroom Smartboard Presenter (`Tafel-Ansicht` in `dsh-galley` `v0.3`):** `16:9` `28pt` browser presenter over the active Packet with tap-to-reveal solutions.
- **Overnight Unit Prep & Real Token/USD Telemetry (`v1.9`):** Wire actual `tok/s` + OpenRouter `/api/v1/key` spend into `ledger.jsonl` + runtime budget guard.
- **Undecided:** Guided 3-step Studio Recipes (human-gated checklists only); "Send to My Desk" export delivery (prefer OS share / Web Share / Resend HTTPS API over hand-rolled raw SMTP).
- **Rejected:** `dsh-memento` flat chat memory (use noun-scoped state); open-recipient agent email; student PII.
