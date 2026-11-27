# The Ivory Tower — Single Backlog & Horizon Sink (`BACKLOG.md`)

**Anti-Doc-Sprawl Rule:** `README.md` and `ARCHITECTURE.md` describe **shipped truth only**; `studio-kit/` holds **active build contracts only** (never roadmaps, to protect worker token budgets). All unbuilt work, fast-follow polish, open design questions, and explicit rejections live in **this single file**. When a slice starts, cut its bullets out of here into that brick's `agent/SPEC.md` or `agent/change-request/` and delete them here.

---

## 0. Pending Release / 2FA Queue (Committed Locally, Ready to Push & Publish)
- [ ] `dsh-galley@0.2.2` — `git push` + `npm publish` (`CR-001`: `media-below` full-width slot, SVG `.docx` aspect ratio + `2×` `Resvg` PNG pinned to bundled SIL fonts, `store.removeAsset`).
- [ ] `dsh-plates@0.1.0` — `git push` + `npm publish` (`39/39` tests green, `13`-file tarball verified).
- [ ] Verify `npm view` / `git push` parity across `dsh-fundus@0.1.0`, `dsh-ivory-shell@0.1.0`, and `dsh-compaction-studio@0.1.0`.

---

## 1. Wave-2 Endgame — `v0.1` Studio Completion (Next Session · Lane 1 Lead)

### 1.1 `dsh-regisseur@0.1.0` (Single-Agent Orchestrator, Tail Gateway & Behavioral Modes)
- **BM25 Long-Tail Tool Gateway (`studio_find_tool` + `studio_call_tool`):**
  - Collects `StudioTailToolProvider` descriptors inward from `ctx.plates`, `ctx.fundus`, and `ctx.almanac` (`0 ms` in-memory BM25).
  - Passes `argsJson: { type: 'string' }` for OpenAI/OpenRouter `strict: true` compatibility, validating parsed args deterministically against the target tool's closed `StudioTailToolSchema` with actionable repair hints.
- **4 Behavioral Modes / Functional Gears + Composer Pill:**
  - `Discuss & Plan` (`sprechstunde`): conversational sparring; mutating `galley_edit_block` and `plates_*` blocked at `ctx.tools.guard` (`0 ms`) so models never spam premature worksheet compiles while brainstorming.
  - `Research` (`recherche`): `discovery_search`, `web-missions`, `fundus_*` open; `galley_edit_block` blocked.
  - `Co-Author` (`werkstatt`): full `galley_*` + `plates_*` + read-only `fundus_*` unlocked.
  - `Review` (`lektorat`): `galley_read_block` + `galley_annotate` (*Randnotizen*) only; `galley_edit_block` deterministically denied.
- **Compaction-Proof `StudioBrief` Scratchpad (`<cwd>/.dsh/regisseur/brief-{sessionId}.json`):**
  - Lightweight `studio_brief` tool (`goal`, `audience`, `constraints[]`, `decisions[]`, `pinnedSources[]`) persisted on disk outside the chat transcript so pure-chat `Discuss & Plan` decisions survive `dsh-compaction-studio` runs with zero amnesia.
- **Turn-1 Session-Start Desk Ritual & Bounded Exit Gate:**
  - Turn-1 append-only orientation card (`<= 90` tokens: Course, next `almanac` lesson slot/holiday distance, staged drafts, `fundus` stats); `0` messages spliced on subsequent steps unless `(gear, briefRev, galleyDigest)` transitions.
  - `agent/turn-stopping` preflight self-repair capped strictly at `maxRepairsPerTurn = 1` per `(sessionId, turn)` — holds packet in `🔒 Review` on second failure (never loops infinitely).

### 1.2 `dsh-almanac@0.1.0` (Zero-PII Unit Spine & Holiday/Timetable Mapper)
- **Unit Spine (`<course>/almanac/reihe-{id}.json`):**
  - Sequence of lessons, guiding questions (*Leitfragen*), competencies, pinned `fundus` `sourceId`s, linked `galley` `packetId`s, and a **30-second post-lesson echo note** (`reflectionNote`) attached to each slot for next-year reuse.
  - Hard schema invariant: rejects student/parent PII fields (`§ 30 SchulG`).
- **Deterministic Calendar & Slot Shifter:**
  - German state school-holiday tables (*Ferienordnung*, starting with SH) + optional `.ics` import + recurring weekday *Stundenplan* → maps lessons onto real calendar dates, shifts downstream lessons cleanly on cancellations (*Wandertag*, illness), and exports a *Stoffverteilungsplan* into `dsh-galley`.
- **UI Seam:** Companion shelf item (`UNIT PLAN` / `Reihenplanung`) on `ctx.ivoryShell` + lightweight read/inspect right-sidebar tab (`order: 292`).

---

## 2. `v0.2` Fast-Follow Polish (Inside Existing Bricks — Zero New Packages)

### 2.1 `dsh-galley` (`0.2.3+`)
- **Direct-Manipulation Paper (`ProofView` Click-to-Block):** Retain `(pageIndex, yTopPt, yBottomPt, blockId)` hit-bands from existing `#010000..#ff0000` Typst SVG anchors (`parseSvgPages`) → warm hover hairline on the A4 preview + click to select block and focus its `<textarea>` editor.
- **Atomic Batch Edits (`galley_edit_block` `op: 'batch'`):** Accept `ops: [...]` in a single tool call → `1` LLM round-trip, `1` `rev++`, and `1` Typst compile instead of 6 sequential spinners.
- **EU AI Act (`Art. 50`) & Studio Margin Colophon:** Subtle `7.5pt` `#8A8379` bottom-margin line in PDF (`#set page(footer: ...)`) and `.docx` (`<w:ftr>`), default `colophon: true` (`EN: "Typeset with Ivory Tower Studio · AI-assisted, human-reviewed"` / `DE: "Gesetzt mit Ivory Tower Studio · KI-gestützt erstellt, fachlich geprüft"`).
- **Explicit `[👁️ Student-Eye Check]` Action (Button / Command Only — Never Auto-Routine):** User-triggered blind check reading `Sheet 1` *without* `Sheet 2` answer key to flag unsolvable operators, missing data, or age-inappropriate phrasing via `galley_annotate`.
- **Multi-Level Differentiation Helper (`G / M / E` Sheets):** Derive scaffolded (`word-bank` plate + sentence starters) and extension sheets inside one Packet while keeping the primary `source_text` `quoteSha256` identical across levels.
- **Document-Wide B&W Copier Export Profile & Optional `.docx` Dual-Blip:** High-contrast grayscale export toggle for school digital presses; optional OOXML `<a14:svgBlip>` vector+PNG pair if >300% Word 365 zoom is ever needed.

### 2.2 `dsh-ivory-shell` (`0.2.0`) & Website Onboarding Docs
- **Non-Dev "Studio Connections & Context Tier" Drawer (Zero Raw YAML Math):**
  - Masked key inputs (`OPENROUTER_API_KEY`, `SERPER_API_KEY`) writing straight to hot-reloading `ctx.credentials` (`$DSH_HOME/.credentials.yaml`, `chmod 600` — zero server restart, keys **never** enter chat/LLM tokens), paired with a boolean-only `studio_setup_status` concierge check.
  - Auto-derived compaction ratios from simple **Hardware/Route Tiers** (`Cloud Studio`, `Local 32k`, `Local 64k`, `Local 128k + Optional Fast Compaction Sidecar`) using `maxTokens = min(16384, ctx * 0.15)`, `headroomTokens = min(16384, ctx * 0.08)`, `thresholdRatio = 0.75`, `retainTokens = ctx * 0.18` — preventing the `29k/23%` headroom crush by construction.
  - **Website Companion Guide:** Document the 3 turnkey setups (*Laptop Cloud*, *Single-GPU Local*, *Pro Hybrid + `akqui` Compaction Sidecar*) and publish the full `contextWindow ↔ maxTokens ↔ headroomTokens ↔ retainTokens` reference table for IT admins.
- **`eris`-Style Fail-Soft System Pulse & Federated *Hausmeister*:**
  - Single status-bar health dot (`● Ready` / `◐ Offline — Archive only`) backed by `/api/*/health`, ensuring Serper/compaction-proxy outages degrade gracefully without aborting turns.
  - Federated housekeeping (`organ.sweep(cwd, { dryRun })`): triggers `plates.runHousekeeping()`, `galley` old undo-ring compaction, and `web-missions` cleanup (for missions already ingested into `fundus`) without coupling `regisseur` or `shell` to private `.dsh/*` disk formats.
- **Push-to-Talk Voice Dictation (STT-Only → Composer Text):**
  - Mic button (`🎙️` / shortcut) in `conversation.input.dock` → `/api/ivory-shell/transcribe` (local `whisper-server` `large-v3-turbo` or Whisper API) → inserts editable text into composer `<textarea>` (no speaking-avatar TTS).
- **"Send to My Desk" (`[✉ Send Mappe to Me]` — Owner-Pinned Self-Dispatch):**
  - Sends exported `.pdf` + `.docx` via `eris-admin` Google Workspace SMTP (`node:tls`, zero npm deps, zero Cloudflare infra) strictly to the **single verified owner address** in `.credentials.yaml` (LLM cannot set `to:`).

### 2.3 `dsh-fundus` (`0.2.0`) & `dsh-plates` (`0.2.0`)
- **Zero-Daemon Hybrid Vector + BM25 Search (`dsh-fundus`):** Store `Float32` embeddings (`nomic-embed-text` / `Qwen3-Embedding-0.6B`) directly in SQLite (`10k × 768` = `~29 MB`, `< 3 ms` pure-Node cosine scan) fused with FTS5 `bm25()` via Reciprocal Rank Fusion (`RRF`) — zero Qdrant/Docker sidecar.
- **Deterministic `.docx` / `.md` Reverse Intake & One-Shot `FundusVisionAdapter`:** Convert legacy `.docx` worksheets into editable `Galley` blocks + `Fundus` passages; run optional one-time VLM caption/OCR on uploaded maps/caricatures (`0` chat vision tokens afterward).
- **Non-Destructive Image Callout Pins (`dsh-plates` + `dsh-fundus`):** Transparent vector overlay placing engraved `① ② ③` locator pins + legend strip over `Fundus` historical images/maps.

---

## 3. `v0.3+` Horizon & Architecture Hygiene
- **Classroom Smartboard Presenter (`Tafel-Ansicht` in `dsh-galley` `v0.3`):** `16:9` `28pt` high-contrast browser view over the active Galley Packet for `65"–86"` classroom touch panels (Promethean / Prowise / AirPlay) with tap-to-reveal `answer`, `cloze`, and `plates_exercise` solutions.
- **Overnight Unit Prep & `€` Budget Guard (`v1.9`):** "Spine Deep, Drafts Staged (`🔒 Review`)" autonomous prep bounded by `@deepseek-ai/dsh-token-meter` + OpenRouter `/api/v1/key` hard spend cap.
- **Workspace Monorepo Consolidation:** Promote `studio-kit/STUDIO_CONTRACTS.d.ts` to `@ivory-tower/contracts` once all 10 organs settle (`ARCHITECTURE.md` §7).

---

## 4. Open / Undecided & Explicit Non-Goals
- **Undecided — Guided Studio Recipes (`Playbooks`):** Avoid rigid, autonomous multi-agent pipelines (violates Law #1 *Werkzeugkasten, Never a Slop Factory*). Revisit only as lightweight, user-invoked 3-step checklists in `StudioBrief` with mandatory human pause-gates (e.g., pause after source selection).
- **Rejected — `dsh-memento` (Flat Chat Memory):** Excluded from Ivory Tower. Flat cross-session "memories" cause prompt drift; state belongs on explicit nouns (`Hausstil.md`, `.ivory-course.json`, `Fundus`, `StudioBrief`, `Almanac` slot notes).
- **Rejected — Open-Recipient Agent Email & Student PII (`§ 30 SchulG`).**
