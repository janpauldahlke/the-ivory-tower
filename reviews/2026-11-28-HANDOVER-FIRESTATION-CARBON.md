# Firestation Senior Handover — Wave-2.5 Full-Stack Weld (`Carbon` Autonomous Run)

- **Created:** `2026-11-28T16:22+01:00[Europe/Berlin]`
- **Role:** **Lane-1 Firestation Senior ("Swiss-Knife" Cross-Repo Authority)**
- **Explicit Operator Override of Rule #1:** The operator has **explicitly authorized and instructed** this `Carbon` session to read, edit, build, test, and commit across **`/home/hagbard/dev/the-ivory-tower`** AND all **5 target Studio brick repositories** listed below so the operator can nap while all 22 Wave-2 dogfood findings land end-to-end.

---

## 0. Sacred Safety Invariants (NEVER VIOLATE)

1. **Sacred Ports & Processes:**
   - **NEVER** touch, restart, or probe-flood **`:3080`** (this live DSH coder GUI!), **`:8080`** (`llama-server`), or **`:11434`** (`ollama`).
   - **NEVER** run `pkill dsh` or `pkill node`. When booting `:3088` for final verification, use a managed background job (or capture exact child `$!` PID) with `--no-open` and kill **only** that exact job/PID when done.
   - **NEVER** call the `plugin_manager` DSH tool or run `dsh plugin` without an explicit isolated `DSH_HOME` (never mutate `~/.dsh`).
2. **Git & Release Discipline ("Push-Ready, Do Not Push/Publish"):**
   - Leave **clean local `git commit`s on `main`** in every touched repository (`git status --short` empty, `lib/` rebuilt and committed, `npm run prepublishOnly` 100% green).
   - **DO NOT** run `git push` and **DO NOT** run `npm publish` (the operator will review, push, and run 2FA `npm publish` after waking up).
3. **Hermetic Build & Offline Type Discipline:**
   - Every brick builds via `node build.mjs && tsc --noEmit` (`dsh-build-tools`) and tests via `node --test "test/**/*.test.mjs"` in `< 500 ms`.
   - **NEVER** `npm install` new runtime dependencies (`@resvg/resvg-js` is already installed in `dsh-galley`; React/Cordis client types live in each brick's ambient `src/types.d.ts`; zero `.css` sidecars on client bundles).
   - **NEVER** `import` from gitignored `agent/*` inside `src/*`; mirror duck-typed interfaces into tracked `src/shared/types.ts` / `src/types.d.ts`.

---

## 1. Context & Ground Truth Before You Start

Today we shipped `dsh-regisseur@0.1.0`, assembled **`9/10` Studio bricks** into `~/.dsh-ivory` (`:3088`), and ran a **9-session cross-model live dogfood campaign** across:
- **Local Dense:** `Qwen3.8-27B-UD-Q4_K_XL` (`:8080`)
- **Cloud Frontier:** `Google Gemini 4 Carbon` (`OpenRouter`)
- **Fast Small-Active MoE:** `qwen3.6:35b-a3b` (`175 tok/s`)

All forensic evidence, root causes, and architectural cuts are documented in:
1. `/home/hagbard/dev/the-ivory-tower/reviews/2026-11-28-wave2-dogfood-9of10.md` *(master 9-run ledger, Findings `#0–#22`)*
2. `/home/hagbard/dev/the-ivory-tower/reviews/2026-11-28-theme-a-mechanical-fixes.md` *(mechanical & `eris` grammar tightening)*
3. `/home/hagbard/dev/the-ivory-tower/studio-kit/DSH_PLUGIN_CONTRACT.md` *(all upstream `dsh` `0.2.2-rc.5` `9c2670d3bc` contracts — **read once before coding!**)*
4. `/home/hagbard/dev/the-ivory-tower/studio-kit/STUDIO_CONTRACTS.d.ts` *(canonical cross-organ interfaces including `GalleyServiceLike.stageMedia` & `RegisseurServiceLike.getLiveActivity`)*

> **Tip:** Call `create_goal` at the start of Turn 1 (`objective: "Implement, test, log tech-talk telemetry, and locally commit all 5 Wave-2.5 Studio CRs (dsh-galley@0.2.6, dsh-fundus@0.1.4, dsh-plates@0.1.2, dsh-regisseur@0.1.1, dsh-ivory-shell@0.1.1) and verify the synced 9/10 stack on :3088"`) so your session continues smoothly across all 5 bricks without stopping early.

---

## 2. Exact Execution Order (Foundation → Leaves → Orchestrator → Shell → `:3088` Gate)

Execute the **5 Change Requests** in the exact dependency order below. For each brick:
1. Read its `agent/change-request/*.md` spec + target `src/` files in batched parallel `read` calls.
2. Implement cleanly (if long-horizon `status_get` is initialized in that `cwd`, update `status_*` cleanly; otherwise keep `.dsh/` clean).
3. Run `npm --prefix /home/hagbard/dev/<pkg> run prepublishOnly` (`build + tsc --noEmit + node --test`) AND `npm --prefix /home/hagbard/dev/<pkg> pack --dry-run` until 100% green.
4. Commit locally on `main` (`git -C /home/hagbard/dev/<pkg> add -A && git -C /home/hagbard/dev/<pkg> commit -m '...'`).
5. **Mandatory Tech-Talk Telemetry Step After EACH Brick Commit:**
   Record the incremental slice into `/home/hagbard/dev/the-ivory-tower/metrics/ledger.jsonl` (use **single quotes** around `--notes` so `$` never expands in bash!):
   ```sh
   node /home/hagbard/dev/the-ivory-tower/studio-kit/metrics/log-slice.mjs \
     --brick <pkg-name> \
     --slice <version-cr-slug> \
     --engine carbon \
     --wall-min <N> \
     --tests <INCREMENTAL_NEW_TESTS_ADDED> \
     --defects 0 \
     --notes '...'
   ```

---

### Step 1 · `dsh-galley` (`0.2.5` → `0.2.6`)
- **Repo:** `/home/hagbard/dev/dsh-galley`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-galley/agent/change-request/003-wave2-dogfood-schemas-math-and-stage-media.md`
- **Key Deliverables:**
  1. **`[P0]` Output Schema & Compile Diagnostics:** Set `output: { schema: { type: 'object' }, render: renderJson }` on all 6 Galley tools (`src/host/index.ts`) so `proof: null` never triggers `"value.proof" must be an object"`. Surface `compileError` on `galley_edit_block` receipts and emit `GALLEY_TYPST_COMPILE_ERROR` (`severity: 'error'`) in `runPreflight` when sheet rendering fails.
  2. **`eris`-Style Closed JSON Schemas:** Close `block`, `patch`, `slot`, and `ops.items` schemas in `galley_edit_block.parameters` (`block.type` enum including `'figure'` input alias normalized to `'prose'`, `required: ['type']`, `additionalProperties: false`); remove `"per spec 01"`; add Convention `(6)` to `galley_edit_block` description.
  3. **Self-Healing Errors & No Silent No-Op `patch`:** Prefix `batch ops[${i}] (${op}): `; list valid block types on mismatch; preserve `callout.title` (rendered in Typst + `.docx`) & map `'tip' → 'hint'`, `'merksatz' → 'info'`; fail loud on empty/unrecognized `patch` keys (with `sub.block` fallback if `sub.patch` omitted); include `bodyText` on `galley_read_block`; localize built-in `'worksheet'` starter titles (`'Arbeitsblatt'` / `'Musterlösung'`) when `locale === 'de'`.
  4. **Math & `source_text` Compiler Resilience:** Implement `normalizeMathForTypst(v)` (`\alpha..\Omega`, `\cdot`, `\times`, `\pm`, `\frac{a}{b}`, `\sqrt{x}`, `\xrightarrow{...}`, `_{abc}` → `_("abc")`, `^{...}` → `^(...)`); fix empty `runs = []` on `\n\n` in `source_text` so consecutive `\ \ ` never occurs; normalize `lineNumbers: true` → `{ every: 5 }`.
  5. **Canonical `ctx.galley.stageMedia(...)` + Real `galley_open.assets` + `WebP → PNG`:** Implement `stageMedia` on `GalleyService` (`toCordisService()`) with zero-new-dep `WebP → PNG` conversion via bundled `@resvg/resvg-js` (`<svg><image href="data:image/webp;base64,..."/></svg>`), dimension probing, and optional `insertBlock: true`; fix `galley_open.assets` to read real workspace / `~/.ivory-tower/fundus/blobs/` bytes instead of `Buffer.alloc(0)`; register `'galley'` housekeeper on `ctx.regisseur`; add blank-sheet staged-assets hint + `💬` composer block-ref button in `GalleyBody` / `BlockTray`.

---

### Step 2 · `dsh-fundus` (`0.1.3` → `0.1.4`)
- **Repo:** `/home/hagbard/dev/dsh-fundus`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-fundus/agent/change-request/002-wave2-dogfood-stage-media-intake-ui-and-lightbox.md`
- **Key Deliverables:**
  1. **Vault, Search & Quote Polish:** Add `.wiki` and `.csv` to plain-text intake; add `byKind: { documents, media }` + `vaultStats` to `ingestDirectory`; add `returnedCount`, `hasMore`, and `vaultStats` (plus accurate `totalMatches`) to `vault.search`; include `computedQuoteSha256` in `FUNDUS_HASH_MISMATCH` message + outer `"..."` wrapper tolerance on verbatim excerpts + `blobSha256` on `vault.read("src-*")`.
  2. **`fundus_stage_media` Tail Tool (`5th` Fundus tail tool → total Studio tail tools = `10`!) & Browser Upload Route:** Stage verified `src-*` media into active Galley packet via `ctx.galley.stageMedia` (with `addAsset` fallback), returning `recommendedSlot` + `recommendedBlock`; support `op: 'stage_media'` and base64 file uploads (`fileBase64` + `filename`) on `POST /api/fundus/ingest`.
  3. **`FundusPane.tsx` Upgrades:** Standard slot `cwd`/`sessionId` resolution (never `'/'`), compact `[+ Import]` bar (`<input type="file" multiple>` + folder path), `max-height: 160px` media preview + native top-layer `<dialog>` Lightbox (`90vw × 85vh`), `[+ Insert]` into Galley document (`insertBlock: true`), and `💬` composer reference injection (`[Source id "title"] `).

---

### Step 3 · `dsh-plates` (`0.1.1` → `0.1.2`)
- **Repo:** `/home/hagbard/dev/dsh-plates`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-plates/agent/change-request/002-wave2-dogfood-venn-grouping-insert-and-lightbox.md`
- **Key Deliverables:**
  1. **Receipt & `venn-2` Geometry:** Add `recommendedBlock` to `PlateReceipt`; clarify `stageToGalley: false` for standalone SVGs; document `columnTitles` (`[leftCircle, rightCircle, intersection]`); widen `venn-2` from `r=110` circles to generous `rx=165, ry=112` horizontal ellipses (`~145px` outer / `~105px` intersection baselines); add `density: 'normal' | 'compact'` on `plates_exercise`.
  2. **Store/HTTP `op: 'insert'`:** Stage SVG + insert block via `ctx.galley.stageMedia(..., { insertBlock: true })` (with `stagePlate` fallback) and show clear confirmation notes in UI on both `insert` and `stage`.
  3. **`PlatesPane.tsx` Upgrades:** Group into **`📌 In This Document (N)`** (expanded) vs **`🗂️ Course Library & Drafts (M)`** (collapsed by default when `inDoc.length > 0`); native `<dialog>` full-scale SVG Lightbox on click; reactive `ctx.locale` (EN/DE); and `💬` composer reference injection (`[Plate plt-... "title"] `).

---

### Step 4 · `dsh-regisseur` (`0.1.0` → `0.1.1`)
- **Repo:** `/home/hagbard/dev/dsh-regisseur`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-regisseur/agent/change-request/001-wave2-dogfood-guard-codes-brief-card-and-live-activity.md`
- **Key Deliverables:**
  1. **Structured Guard Codes & `lockedBy` Hint:** Return `{ reason: "[CODE] ...", info: { name: "RegisseurGuardError", code } }` (`REGISSEUR_PROTECTED_DSH_PATH`, `REGISSEUR_PLAN_MODE_DENIED`, `REGISSEUR_REVIEW_MODE_DENIED`) with explicit `auto` vs `🔒 human` next-step wording; add concise language-preservation cue to Turn-1 Compass (`<= 560` chars).
  2. **Live Organ Activity Tracker:** Track per-session `liveActivity: { organ: 'web-missions' | 'fundus' | 'plates' | 'galley', tool, label, targetId?, stepCount, updatedAt } | null` across `tools/execute`, `tools/result`, and `studio_call_tool` (note exact tab kind `'web-missions'`), cleared on turn completion, exposed on `GET /api/regisseur/state` and `ctx.regisseur.getLiveActivity(sessionId)`.
  3. **Clickable `📝 Brief` Card (`ModePillBar.tsx`):** Toggle a compact inline paper card above the composer showing `goal`, `audience`, `constraints`, `decisions`, `pinnedRefs`, and `openQuestions` (`<= 230` client LOC, zero `position: fixed`, zero `.css` sidecar).

---

### Step 5 · `dsh-ivory-shell` (`0.1.0` → `0.1.1`)
- **Repo:** `/home/hagbard/dev/dsh-ivory-shell`
- **Spec to execute verbatim:** `/home/hagbard/dev/dsh-ivory-shell/agent/change-request/001-wave2-dogfood-unblock-nav-reveal-and-auto-follow.md`
- **Key Deliverables:**
  1. **`cordis.patch.yml` & `persona.prefix`:** Disable `ui-plugin-manager`, `ui-settings-web-search`, `ui-settings-subagent`, `ui-settings-agent-loop`, `web-search-deepseek`, `web-deepseek-api`, `web-fetch-http`, `web`; append `.dsh/` write prohibition + strict user-prompt-language rule to `persona.prefix`. *(Note: also check `~/.dsh-ivory/profiles/web/cordis.patch.yml` — it overrides `preset-studio` with local `modelPolicies`! Update its `persona.prefix` line in `~/.dsh-ivory/profiles/web/cordis.patch.yml` as well while keeping all `modelPolicies` / `akqui-litellm` settings 100% intact!)*
  2. **Unblock Mid-Turn Navigation (`StudioShelf.tsx` & `deskClient.ts`):** Keep Conversation, Document, and Companion shelf rows **enabled** during `isTurnBusy`, and call `ctx.layout?.selectPanel?.(null)` on navigation clicks so users are never stranded on Settings/overlay panels.
  3. **Confined `POST /api/ivory-shell/reveal` & `📂` Button:** Open `<cwd>/galley-exports` (or `<cwd>`) in OS file manager (`xdg-open`/`open`/`explorer.exe`, injectable in tests, strict path-traversal guard).
  4. **Bottom-Right Live Stage Monitor & Polite `👁️ Follow` (`StatusBar.tsx`):** Poll `/api/regisseur/state` while `isTurnBusy`, render clickable live stage pill (`🔍 Web Mission` / `🏛️ Fundus` / `📐 Plates` / `📄 Galley`), and support persisted `👁️ Follow` (default `true`, auto-pausing for the rest of the turn if the user manually clicks any rightbar tab).

---

## 3. Final End-to-End Integration Gate (`:3088` Sync + Smoke + Clean Ledger)

Once all 5 bricks are committed and green:

1. **Sync All 9 Fresh `.tgz` Tarballs into `~/.dsh-ivory`:**
   ```sh
   /home/hagbard/dev/the-ivory-tower/studio-kit/scripts/boot-ivory-3088.sh --sync-packages
   ```
   Verify `/home/hagbard/.dsh-ivory/profiles/web/package.json` references:
   - `dsh-galley-0.2.6.tgz`
   - `dsh-fundus-0.1.4.tgz`
   - `dsh-plates-0.1.2.tgz`
   - `dsh-regisseur-0.1.1.tgz`
   - `dsh-ivory-shell-0.1.1.tgz`
   - `dsh-compaction-studio-0.1.1.tgz`
   - `dsh-galley-templates-0.1.0.tgz`
   - `dsh-web-missions-1.0.0.tgz`
   - `dsh-web-discovery-1.1.0.tgz`
2. **5-Second Zero-Token Live `:3088` Boot & Wire Check (Shut Down Cleanly Afterward!):**
   - Boot `/home/hagbard/dev/the-ivory-tower/studio-kit/scripts/boot-ivory-3088.sh --no-open` in a short subshell with `trap 'kill $BOOT_PID ...' EXIT`, authenticate with the printed `?token=...` URL cookie, and assert `200 OK` on:
     - `GET /api/ivory-shell/status` (`version: "0.1.1"`, `galleyMounted: true`)
     - `GET /api/regisseur/health` (`version: "0.1.1"`, **`tailToolCount: 10`**, `providers: ["fundus", "plates"]`)
     - `GET /api/fundus/health` (`version: "0.1.4"`)
     - `GET /api/plates/health` (`version: "0.1.2"`, `galleyMounted: true`)
     - `GET /api/regisseur/state?sessionId=smoke` (`liveActivity: null`)
   - Confirm port `:3088` is closed afterward (`ss -ltnp 'sport = :3088'`).
3. **Final Telemetry & Git Cleanliness Audit:**
   - Run `node /home/hagbard/dev/the-ivory-tower/studio-kit/metrics/log-slice.mjs --summary`.
   - Commit updated `metrics/ledger.jsonl` in `/home/hagbard/dev/the-ivory-tower` (`chore(metrics): record Wave-2.5 firestation slices across 5 bricks`).
   - Verify `git -C <repo> status --short` is **empty** across `the-ivory-tower` and all 5 brick repos.
4. **Wake-Up Report for Operator:**
   - Present a concise table of the 6 committed repos (version, commit SHA, test count, duration) + exact copy-paste `git push` & `npm publish` commands ready for the operator.
