# Firestation Senior Handover — Wave-4 Full-Stack Polish Weld (`Carbon` Autonomous Run)

- **Created:** `2026-11-28T21:14+01:00[Europe/Berlin]`
- **Role:** **Lane-1 Firestation Senior ("Swiss-Knife" Cross-Repo Authority)**
- **Explicit Operator Override of Rule #1:** The operator has **explicitly authorized and instructed** this `Carbon` session to read, edit, build, test, and locally commit across **`/home/hagbard/dev/the-ivory-tower`** AND all **5 target Studio brick repositories** below so all **25 Wave-3 dogfood findings (`#0–#24`)** land cleanly tonight before tomorrow's Monorepo + Electron consolidation.

---

## 0. Sacred Safety Invariants (NEVER VIOLATE)

1. **Sacred Ports & Processes:**
   - **NEVER** touch, restart, or probe-flood **`:3080`** (live DSH coder GUI!), **`:8080`** (`llama-server`), or **`:11434`** (`ollama`).
   - **NEVER** run `pkill dsh` or `pkill node`. When booting `:3088` for the final 5-second smoke check, use a managed background job (or exact child `$!` PID) with `--no-open` and kill **only** that exact job/PID when done.
   - **NEVER** call the `plugin_manager` DSH tool or run `dsh plugin` without an explicit isolated `DSH_HOME` (never mutate `~/.dsh`).
2. **Git & Release Discipline ("Push-Ready, Do Not Push/Publish"):**
   - Leave **clean local `git commit`s on `main`** in every touched repository (`git status --short` empty, `lib/` rebuilt and committed, `npm run prepublishOnly` 100% green).
   - **DO NOT** run `git push` and **DO NOT** run `npm publish` (the operator will review, run 3 quick smoke checks, push, and publish).
3. **Hermetic Build & Offline Type Discipline:**
   - Every brick builds via `node build.mjs && tsc --noEmit` (`dsh-build-tools`) and tests via `node --test "test/**/*.test.mjs"` in `< 500 ms`.
   - **NEVER** `npm install` new runtime dependencies (`@resvg/resvg-js` is already in `dsh-galley`; zero `.css` sidecars on client bundles).
   - **NEVER** `import` from gitignored `agent/*` inside `src/*`; mirror duck-typed interfaces from `/home/hagbard/dev/the-ivory-tower/studio-kit/STUDIO_CONTRACTS.d.ts` into tracked `src/shared/types.ts` / `src/types.d.ts`.

---

## 1. Context & Ground Truth Before You Start

Wave 3 exercised the `9/9` Studio stack across `Qwen3.8-27B` (`llama.cpp` GBNF), `qwen3.6:35b-a3b` (`176 tok/s` MoE), and `Google Gemini 4 Carbon` (`OpenRouter`), including **6 live context compactions**, real-time human paper co-edits, Web-Missions → Fundus → Plates → 3-sheet Galley exports, and Lektorat margin reviews:
1. `/home/hagbard/dev/the-ivory-tower/reviews/2026-11-28-wave3-dogfood-9of10.md` *(master forensic ledger, Findings `#0–#24`)*
2. `/home/hagbard/dev/the-ivory-tower/studio-kit/DSH_PLUGIN_CONTRACT.md` *(updated with the **Two-Shape GBNF Schema Law** & **`tools/execute` Waterfall Law** — read once before coding!)*
3. `/home/hagbard/dev/the-ivory-tower/studio-kit/STUDIO_CONTRACTS.d.ts` *(frozen with `actor?: 'agent' | 'human'` on `GalleyStageMediaInputLike`, `pageBreakBefore?: boolean`, and `registerAssetResolver?`)*

> **Tip:** Call `create_goal` at the start of Turn 1 (`objective: "Implement, test, log tech-talk telemetry, and locally commit all 5 Wave-4 Studio CRs (dsh-galley@0.2.7, dsh-fundus@0.1.5, dsh-plates@0.1.3, dsh-regisseur@0.1.2, dsh-ivory-shell@0.1.2), verify synced :3088 health, and update ARCHITECTURE.md/BACKLOG.md"`) so your session runs end-to-end without stopping early.

---

## 2. Exact Execution Order (Foundation → Leaves → Orchestrator → Shell → `:3088` Gate)

For each brick below:
1. Read its `agent/change-request/*.md` spec + target `src/` files in batched parallel `read` calls.
2. Implement cleanly, run `npm --prefix /home/hagbard/dev/<pkg> run prepublishOnly` AND `npm --prefix /home/hagbard/dev/<pkg> pack --dry-run` until 100% green.
3. Commit locally on `main` (`git -C /home/hagbard/dev/<pkg> add -A && git -C /home/hagbard/dev/<pkg> commit -m '...'`).
4. **Log Tech-Talk Telemetry After EACH Brick Commit** (single-quote `--notes`):
   ```sh
   node /home/hagbard/dev/the-ivory-tower/studio-kit/metrics/log-slice.mjs \
     --brick <pkg-name> --slice <version-cr-slug> --engine carbon \
     --wall-min <N> --tests <INCREMENTAL_NEW_TESTS_ADDED> --defects 0 --notes '...'
   ```

---

### Step 1 · `dsh-galley` (`0.2.6` → `0.2.7`)
- **Repo:** `/home/hagbard/dev/dsh-galley`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-galley/agent/change-request/004-wave3-dogfood-gbnf-schemas-annotations-pagebreak-and-colophon.md`
- **Core Highlights (`#1, #3–#9, #11, #13, #15, #16, #18a, #21, #23`):**
  1. **`[P0]` Unblock `llama.cpp` GBNF (`#1`, `#13`):** Relax nested `BLOCK_SCHEMA` & `PATCH_SCHEMA` (`src/host/index.ts`) to `{ type: 'object', additionalProperties: true, description: '...' }` while keeping root tool `parameters` closed (`additionalProperties: false`) + strict runtime validation in `tools.ts`; support `patch: { slot: null }` (resetting to `{ mode: 'full' }`) and `JSON.parse` stringified `ops` on `batch`.
  2. **Human Ownership on `stageMedia` (`#9`):** Support `actor?: 'agent' | 'human'` in `GalleyStageMediaInput` (`service.ts`), setting `origin: effectiveActor` on inserted blocks + `(human)` tag in `formatBlockEntry()` (`inject.ts`).
  3. **High-Salience Annotations (`#11`):** Distinct `📌` badge (stop colliding with `💬` chat-ref), clickable top-of-sheet `📌 N open margin note(s)` pill + paper pin, warm **Orange** (`#d97706`) open cards with `[✓ Approve]` + `[💬]`, and **keep resolved notes visible in compact Green (`#16a34a`, `✓ Approved` + `[Reopen]` via `annotate-unresolve`)**!
  4. **`pageBreakBefore?: boolean` (`#15`):** Emit `#pagebreak(weak: true)` in Typst + page-break XML in `.docx` + toggle in `BlockEditor`.
  5. **`op: 'packet-update'` + Toggleable EU AI Act Colophon Presets (`#5, #16, #21`):** Coerce `"True"`/`"False"` strings to booleans; allow updating `colophon`/`title`/`locale` on existing packets; add toolbar EU AI footer selector (`Off` · `AI-assisted & expert-reviewed` / DE `KI-gestützt erstellt & fachlich geprüft` · `Draft` · `Custom…`, careful to keep existing unit tests compatible).
  6. **Mechanical Bundle (`#3, #4, #6, #7a, #8, #18a, #23`):** Language-continuation tag in `formatGalleyDelta`; sheet `title` + `orientation` in `galley_open`/`galley_status` receipts; `\stackrel`/`\overset`/`\underset`/`\longrightarrow`/`\rightleftharpoons` in `normalizeMathForTypst`; side-slot height clamp; clean `galley_open` rollback message without discarded `packetId` + `ctx.galley.registerAssetResolver`.

### Step 2 · `dsh-fundus` (`0.1.4` → `0.1.5`)
- **Repo:** `/home/hagbard/dev/dsh-fundus`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-fundus/agent/change-request/003-wave3-dogfood-symmetric-quotes-multipassage-and-mission-alias.md`
- **Core Highlights (`#2, #3, #9, #17, #22, #23`):**
  1. `preprocessWikiText()` on `.wiki` intake (`==` headings → `sectionHeading`, strip `:` indents, `'''`, `[[target|label]]`) + **symmetric markup stripping in `canonicalizeQuote()`** (`quotes.ts`: strip `:`, `>`, `===`, `'''`, `**`, `*`, `#`) applied to *both* candidate and `expectedBody` so legacy SQLite `.wiki` and Mission `**bold**` passages verify immediately!
  2. Multi-passage parent `src-*` fallback in `verifyQuote()` (`#17`).
  3. Snake-case `mission_id` alias on `fundus_import_mission` (`#22`).
  4. Pass `actor: 'human'` from HTTP `op === 'stage_media'` + register optional `'src-'` resolver on `ctx.galley.registerAssetResolver`.

### Step 3 · `dsh-plates` (`0.1.2` → `0.1.3`)
- **Repo:** `/home/hagbard/dev/dsh-plates`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-plates/agent/change-request/003-wave3-dogfood-human-insert-origin-and-pipe-hints.md`
- **Core Highlights (`#9, #10, #14, #23, #24`):**
  1. Pass `actor: 'human'` on HTTP `POST /api/plates/mutate { op: 'insert' }`.
  2. Support 1-based numeric node shorthands (`"1 -> 2"`) in `plates_flow` when `nodes` omit explicit `"id | "` prefixes.
  3. Inline pipe-DSL format examples in `plates_exercise` (`venn-2`), `plates_flow`, and `plates_timeline` (`eraBands`) descriptions + optional `'plt-'` `registerAssetResolver` hook.

### Step 4 · `dsh-regisseur` (Keep `0.1.2` Unpublished Bump)
- **Repo:** `/home/hagbard/dev/dsh-regisseur`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-regisseur/agent/change-request/002-wave3-dogfood-waterfall-hotfix-and-optional-brief-op.md`
- **Core Highlights (`#0, #12`):**
  1. Preserve `9cb9c2b` (`tools/execute` around-dispatch `return next()` hotfix) and keep version at **`0.1.2`** (since `0.1.1` is on npm).
  2. Make `op` optional on `studio_brief` (`default: 'update'` when brief/mode fields supplied, `'read'` when `{}`).

### Step 5 · `dsh-ivory-shell` (`0.1.1` → `0.1.2`)
- **Repo:** `/home/hagbard/dev/dsh-ivory-shell`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-ivory-shell/agent/change-request/002-wave3-dogfood-statusbar-consolidation-and-trajectory-hide.md`
- **Core Highlights (`#19, #20`):**
  1. Disable coder `ui-trajectory` in `cordis.patch.yml` (keeping `ui-settings`, `ui-settings-general`, `ui-settings-models` active).
  2. Consolidate `StatusBar.tsx`: Course + Document Proof on the left; `👁️ Follow` + unified Stage Monitor / Turn Status pill on the far bottom-right (no duplicate `"Working…"` text alongside active organ pill).

---

## 3. Final `:3088` Sync, Smoke Verification & Shipped-Docs Update

1. Run `/home/hagbard/dev/the-ivory-tower/studio-kit/scripts/boot-ivory-3088.sh --sync-packages` and verify `/home/hagbard/.dsh-ivory/profiles/web/package.json` points to:
   `dsh-galley-0.2.7.tgz`, `dsh-fundus-0.1.5.tgz`, `dsh-plates-0.1.3.tgz`, `dsh-regisseur-0.1.2.tgz`, `dsh-ivory-shell-0.1.2.tgz`, `dsh-compaction-studio-0.1.1.tgz`, `dsh-galley-templates-0.1.0.tgz`, `dsh-web-missions-1.0.0.tgz`, `dsh-web-discovery-1.1.0.tgz` (and verify SHA256 parity of `lib/index.js` + `lib/client.js` in `node_modules`).
2. Boot `:3088` with `--no-open` in a managed background job, verify `200 OK` + updated version strings on `/api/ivory-shell/status` (`0.1.2`), `/api/regisseur/health` (`0.1.2`, `tailToolCount: 10`), `/api/fundus/health` (`0.1.5`), `/api/plates/health` (`0.1.3`), and `/api/galley/health` (`0.2.7`), **then cleanly stop `:3088`**.
3. Update `/home/hagbard/dev/the-ivory-tower/ARCHITECTURE.md` (§5: add Seam Law #6 — Two-Shape GBNF Schema Rule + `tools/execute` waterfall note) and `/home/hagbard/dev/the-ivory-tower/BACKLOG.md` (§0: mark Wave-4 CRs landed & ready for 3 quick smoke checks + `git push`/`npm publish` → Monorepo & Electron next), and commit locally in `the-ivory-tower`.
