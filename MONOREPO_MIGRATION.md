# MONOREPO_MIGRATION.md — Wave 1: Ten Studio Packages → `pnpm` Monorepo (APPROVED BRIEF)

**Target repo:** `the-ivory-tower` (this repo is the monorepo root AND remains publishable as `the-ivory-tower@0.1.0`).  
**Co-Authored By:** Hagbard & Qwen4 Max (initial draft) → **Forensically Audited, Amended & Approved by Gemini 4 Carbon (Lane-1 Lead Architect, `2026-11-29`)**.  
**Executor:** `Cursor Auto` (Lane 2). **Reviewer:** `Gemini 4 Carbon` (Lane 1), max 2 sessions.  
**Operator:** Hagbard. Nothing pushes or publishes without his explicit order in that turn.  
**Status:** **APPROVED BY LEAD ARCHITECT (`CARBON`) — FROZEN FOR WAVE-1 EXECUTION.** Executor must not amend this brief. Ambiguity or STOP condition → append to `MIGRATION-LOG.md`, commit nothing on the failing step, wait for operator.

---

## 0. Mission & Non-Negotiable Invariants

Move all **10 shipped Studio packages** (`9` core runtime organs + `dsh-build-tools`) from `~/dev/dsh-*` into `packages/*` with **100% preserved git history**, **100% git tree SHA parity on import**, and **zero behavior or tarball drift**.

1. **Tarball Invariant:** Per brick, the packed `.tgz` file list (`pnpm pack --dry-run --json`), `exports`, `files`, `bin`, and runtime `dependencies` MUST match the Phase-0 baseline (`10/10` exact file-count parity already pre-verified by Architect). Allowed `package.json` deltas are **ONLY** those enumerated in §7, each logged in `MIGRATION-LOG.md`.
2. **Root Umbrella Invariant:** Root `package.json` (`the-ivory-tower@0.1.0`) stays publishable (`"private"` is **NOT** set; `"files": ["lib", "README.md", "ARCHITECTURE.md", "LICENSE"]` keeps `packages/*`, `migration/*`, `archive/*`, and `docs/*` out of the root npm tarball). `npm test` at root (`test/umbrella.test.mjs`) must stay 100% green.
3. **Zero `src/` or `tsconfig.json` Edits in Wave 1:** Config/manifest wiring in `packages/*/package.json` only (§7). Per-brick `tsconfig.json` files already pass `10/10` across `NodeNext` (`dsh-build-tools`), React/DOM (`galley`, `fundus`, `plates`, `ivory-shell`, `regisseur`, `web-missions`), and pure-Node organs — **do not touch `packages/*/src/**` or `packages/*/tsconfig.json` in Wave 1**. **Never overwrite `packages/dsh-build-tools/AGENTS.md`** (it is part of `dsh-build-tools`'s published `files` whitelist!).
4. **Originals Are Read-Only:** `~/dev/dsh-*` are the rollback. Never write, reset, re-tag, or run `filter-branch` inside `~/dev/dsh-*`. History surgery happens **exclusively** on throwaway clones under `/tmp/wave1/`.
5. **Waves 2 and 3 (§12, §13) Are PARKED:** Do not execute, scaffold, or "prepare" `@ivory-tower/contracts` or `apps/ivory-desktop` in Wave 1.

---

## 1. Lanes & Tech-Talk Telemetry (`$160.90 / $200.00` Sunday Start Baseline)

- **Sunday Morning Meter Baseline (`2026-11-29`):** **`$160.90` cumulative used** (`$39.10` remaining of the `$200.00` Tech-Talk cap).
- **Lane 1 (`Carbon` — Frontier Architect):**
  - Session #1 (this turn): Forensic audit of all 18 `~/dev/dsh-*` dirs, amendment + approval of this brief, and **Phase-1 Root Scaffold + Welder Context-Containment Fence** (`pnpm-workspace.yaml`, `.cursorignore`, `.cursor/rules/*.mdc`, `AGENTS.md`, `docs/agent/*`).
  - Session #2 (Close-Out): Adversarial review of `git diff wave1/root-green..HEAD`, `MIGRATION-LOG.md`, and `compare-pack.mjs` receipts. **Frontier decides and reviews; never debugs.**
- **Lane 2 (`Cursor Auto` — Mechanical Executor):**
  - Executes Phase 0 (baselines) → Phase 2 (10 history imports) → Phase 3 (10 workspace wirings) → Phase 4 (`compare-pack.mjs` + `:3090` tarball smoke + launcher path update) → Phase 5 (quarantined M0 spec archive).
- **Mandatory Telemetry After Each Completed Phase:**
  ```sh
  node studio-kit/metrics/log-slice.mjs \
    --brick monorepo --slice wave1-<phase> --engine <carbon|cursor-auto|qwen38-local> \
    --wall-min <N> --tests <INCREMENTAL_NEW_TESTS> --usd <0.00_for_auto_or_local> --notes '...'
  ```

---

## 2. Hard Bans (House Rules + Migration-Specific)

- **NEVER** `git push`, `npm publish`, `pnpm publish`, or archive originals without explicit operator order in that turn.
- **NEVER** mutate any original repo under `/home/hagbard/dev/dsh-*`.
- **NO** git submodules. **NO** `git subtree --squash` (destroys history).
- **NO** `shamefully-hoist`, **NO** `public-hoist-pattern`. Phantom deps (if any surface) get declared explicitly at baseline versions, never hoisted.
- **Sacred Ports & Processes:** **NEVER** touch `:3080` (live coder GUI), **`:3088`** (operator's Studio port), `:8080` (`llama-server`), or `:11434` (`ollama`). **NEVER** `pkill node` or `pkill dsh`. **NEVER** invoke `plugin_manager`. Smoke tests run **exclusively** on `:3090` with an isolated temp `DSH_HOME`, killing only the exact child PID spawned.
- **NO** version bumps, **NO** package renames, **NO** new cross-package runtime dependencies in Wave 1.
- **NEVER use `npm pack` on `workspace:*` packages in Phase 4:** Plain `npm pack` leaves `"workspace:*"` unrewritten inside `.tgz`, crashing `dsh plugin add` (`EUNSUPPORTEDPROTOCOL`). **Always use `pnpm pack`** in Phase 4 and launcher scripts (`pnpm pack` rewrites `"workspace:*"` → `"0.2.0"` cleanly).

---

## 3. Canonical 10-Package Wave-1 Manifest (Architect-Verified Post-Wave-4 Sync)

> **Scope Note (Do NOT False-STOP on Out-of-Scope `~/dev/dsh-*` Siblings):** `/home/hagbard/dev` also contains 2 parked/M0 Studio skeletons (`dsh-morgue`, `dsh-almanac`) and 6 non-Studio coder plugins (`dsh-local-long-horizon`, `dsh-local-endpoint-health`, `dsh-agent-processes`, `dsh-gpu-monitor-nvml`, `dsh-memento`, `dsh-preset-standard-akqui-compact`). Those **8 directories are intentionally OUT OF SCOPE** for Wave 1. Import **strictly the 10 packages below** in exact row order:

| # | Repo & Target (`packages/<repo>`) | npm Name | Version | Verified `origin/main` HEAD | Files in `.tgz` | Imported | Wiring | Receipts |
|---:|---|---|---:|---|---:|:---:|:---:|:---:|
| 1 | `dsh-build-tools` | `dsh-build-tools` | `0.2.0` | `6327dc1` | `8` (+root `LICENSE`) | ☑ | ☑ | ☑ |
| 2 | `dsh-galley` | `dsh-galley` | `0.2.7` | `8eb6c93` | `23` | ☑ | ☑ | ☑ |
| 3 | `dsh-fundus` | `dsh-fundus` | `0.1.5` | `f2ef444` | `13` | ☑ | ☑ | ☑ |
| 4 | `dsh-plates` | `dsh-plates` | `0.1.3` | `345a184` | `13` | ☑ | ☑ | ☑ |
| 5 | `dsh-compaction-studio` | `dsh-compaction-studio` | `0.1.1` | `2cae1d5` | `13` | ☑ | ☑ | ☑ |
| 6 | `dsh-galley-templates` | `dsh-galley-templates` | `0.1.0` | `dc6cf24` | `10` | ☑ | ☑ | ☑ |
| 7 | `dsh-ivory-shell` | `dsh-ivory-shell` | `0.1.2` | `c0b3229` | `13` | ☑ | ☑ | ☑ |
| 8 | `dsh-regisseur` | `dsh-regisseur` | `0.1.2` | `8d6bf9d` | `13` | ☑ | ☑ | ☑ |
| 9 | `dsh-web-missions` | `dsh-web-missions` | `1.0.0` | `ad252bc` | `15` | ☑ | ☑ | ☑ |
| 10 | `dsh-web-discovery` | `dsh-web-discovery` | `1.1.0` | `ecc1753` | `10` | ☑ | ☑ | ☑ |

---

## 4. Phase 0 — Baseline Receipts (Read-Only in Originals; One Tracked Commit in Root)

> **Three Architect Fixes Applied to Phase-0 Commands:**
> 1. `dsh-build-tools` uses `"typecheck"` (no `"build"` script) → run `npm run --if-present build && npm run --if-present typecheck`.
> 2. `dsh-web-missions` uses `"smoke"` (no `"test"` script) → run `npm test` when `scripts.test` exists, else `npm run smoke`.
> 3. **CRITICAL:** Pass **`--ignore-scripts`** to `npm pack --ignore-scripts --dry-run --json`! Without `--ignore-scripts`, `"prepare": "node build.mjs"` prints `[dsh-<pkg>] built ...` on line 1 of `stdout`, corrupting `<brick>.pack.json` into invalid JSON!

Run across the exact 10 manifest bricks:

```bash
mkdir -p /home/hagbard/dev/the-ivory-tower/migration/baseline

for brick in \
  dsh-build-tools \
  dsh-galley \
  dsh-fundus \
  dsh-plates \
  dsh-compaction-studio \
  dsh-galley-templates \
  dsh-ivory-shell \
  dsh-regisseur \
  dsh-web-missions \
  dsh-web-discovery
do
  cd "/home/hagbard/dev/$brick"
  test -z "$(git status --porcelain)" || { echo "STOP: dirty $brick"; exit 1; }
  git rev-parse HEAD > "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.head.txt"
  git rev-parse HEAD^{tree} > "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.tree.txt"

  node -e "const p=require('./package.json');console.log(JSON.stringify({name:p.name,version:p.version,dependencies:p.dependencies||{},devDependencies:p.devDependencies||{},peerDependencies:p.peerDependencies||{},exports:p.exports,files:p.files,bin:p.bin||null},null,2))" \
    > "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.manifest.json"

  npm ls esbuild typescript --json > "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.toolchain.json"

  npm run --if-present build
  if node -e "process.exit(require('./package.json').scripts?.test ? 0 : 1)"; then
    npm test
  else
    npm run smoke
  fi

  npm pack --ignore-scripts --dry-run --json > "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.pack.json"
  node -e "JSON.parse(require('fs').readFileSync('/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.pack.json','utf8'))"
done
```

Commit `migration/baseline/` on `main`: `wave1: record Phase-0 baselines for all 10 Studio packages`.

---

## 5. Phase 1 — Root Scaffold & Welder Context-Containment Fence *(Landed by Lane 1 `Carbon`)*

1. **`pnpm-workspace.yaml`:**
   ```yaml
   packages:
     - "packages/*"
     - "apps/*"
   allowBuilds:
     esbuild: true
   ```
   *(Verified live on `pnpm@11.28.5`: `allowBuilds` replaces pnpm 10's `onlyBuiltDependencies`.)*
2. **Root `package.json` (`the-ivory-tower@0.1.0` preserved!):**
   - Keep `name`, `version`, `exports`, `files` (`["lib", "README.md", "ARCHITECTURE.md", "LICENSE"]`), `publishConfig`, and `"test": "node --test \"test/**/*.test.mjs\""` unchanged.
   - Add `"packageManager": "pnpm@11.28.5"` and workspace scripts:
     - `"build:packages": "pnpm --filter \"./packages/*\" --if-present run build"`
     - `"test:packages": "pnpm --filter \"./packages/*\" --workspace-concurrency=1 --if-present run test && pnpm --filter dsh-web-missions run smoke"`
   - *(Why `--workspace-concurrency=1`? `dsh-galley-templates/test/01-packs.test.mjs` imports `../../dsh-galley/lib/galley-core.mjs`, while `dsh-galley`'s `test` script runs `node build.mjs`. Sequential test execution finishes in `< 2.5s` total and prevents build/import file races!)*
3. **`tsconfig.base.json`:** Tracked at root for future bricks; existing `packages/*/tsconfig.json` files stay untouched in Wave 1.
4. **Welder Survival & Context-Containment Architecture (Day-1 Guardrails):**
   - **Root `AGENTS.md` (`<= 70` lines, tracked):** Package map, sacred ports (`:3080`, `:3088`, `:8080`, `:11434`), and **Hard Monorepo Context Fence** (*never run repo-wide `glob`/`grep`; always pass `path: "packages/<target>"`; never read `archive/`, `reviews/`, or `migration/` during feature/bug work*).
   - **Canonical Active Contracts (`docs/agent/`):** Tracked single source of truth (`DSH_PLUGIN_CONTRACT.md`, `STUDIO-WORKFLOW.md`, `STUDIO_CONTRACTS.d.ts`).
   - **Path-Scoped `.cursor/rules/`:** `00-monorepo-fence.mdc` (`alwaysApply: true`, `<= 25` lines) + 10 per-brick `.cursor/rules/<brick>.mdc` files (`globs: ["packages/<brick>/**"]`) so `Cursor Auto` loads **only** the 15-line contract for the single brick being welded.
   - **Root `.cursorignore` (Tracked):** Excludes `archive/`, `reviews/`, `migration/`, `metrics/`, `packages/*/lib/*.map`, `packages/*/fonts/`, and `packages/*/media/` from background indexing so historical docs and sourcemaps never pollute welder token budgets!
5. **Commit & Tag:** `wave1: scaffold pnpm workspace root and welder context fences` → Tag `wave1/root-green`.

---

## 6. Phase 2 — History Import (Per Brick, 10 Merge Commits, Zero External Deps)

> **Architect Note:** `git-filter-repo` is not installed on this machine. Use the verified pure-git `git filter-branch --index-filter` rewrite on `/tmp/wave1/<brick>` below, which requires **zero external tools**, preserves 100% of commit authors/dates/messages so `git log -- packages/<brick>` works natively, and **mathematically verifies exact git tree-SHA parity** (`rewritten HEAD:packages/<brick> === original HEAD^{tree}`) before merging!

Execute for each remaining brick `#3..#10` in §3 order via the committed deterministic helper **`./migration/import-brick.sh <brick>`** (one merge commit per brick, zero edits inside the merge commit; automatically checks clean git worktrees, rewrites history in `/tmp/wave1/<brick>`, asserts `HEAD:packages/<brick>` tree SHA parity against `migration/baseline/<brick>.tree.txt`, merges, tags `wave1/<brick>-imported`, and cleans `/tmp/wave1/<brick>`):

```bash
rm -rf "/tmp/wave1/${brick:?}"
mkdir -p /tmp/wave1
git clone --no-hardlinks "/home/hagbard/dev/$brick" "/tmp/wave1/$brick"
cd "/tmp/wave1/$brick"

# Strip tags on throwaway clone so v0.1.0 tags across bricks never collide
git tag -l | xargs -r git tag -d
branch=$(git symbolic-ref --short HEAD)

FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch --index-filter \
  "git ls-files -s | sed \"s,\t\\\"*,&packages/$brick/,\" | GIT_INDEX_FILE=\$GIT_INDEX_FILE.new git update-index --index-info && mv \"\$GIT_INDEX_FILE.new\" \"\$GIT_INDEX_FILE\"" \
  HEAD

# HARD GATE: Verify 100% git tree-SHA parity against Phase-0 baseline!
expected_tree=$(cat "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.tree.txt")
actual_tree=$(git rev-parse "HEAD:packages/$brick")
test "$expected_tree" = "$actual_tree" || { echo "STOP: tree SHA mismatch on $brick ($actual_tree != $expected_tree)"; exit 1; }

orig_sha=$(cat "/home/hagbard/dev/the-ivory-tower/migration/baseline/$brick.head.txt" | cut -c1-7)
ver=$(node -p "require('./packages/$brick/package.json').version")

cd /home/hagbard/dev/the-ivory-tower
git remote add "import-$brick" "/tmp/wave1/$brick"
git fetch --no-tags "import-$brick"
git merge --allow-unrelated-histories --no-edit "import-$brick/$branch" \
  -m "import: $brick@$ver (full history, $orig_sha)"
git remote remove "import-$brick"
git tag "wave1/$brick-imported"
rm -rf "/tmp/wave1/${brick:?}"
```

Any merge conflict or tree mismatch → `git merge --abort`, log to `MIGRATION-LOG.md`, **STOP**.

---

## 7. Phase 3 — Workspace Wiring (Per Brick or Batched After Import, Tracked & Logged)

Allowed `package.json` deltas inside `packages/<brick>/package.json` (each recorded in `MIGRATION-LOG.md`):

1. **`dsh-build-tools` in `devDependencies` → `"workspace:*"`** (on bricks `#2..#10`). Never add any cross-package runtime dependency that was not in baseline.
2. **Pin exact `esbuild` and `typescript` versions in `devDependencies`** matching `<brick>.toolchain.json` (**verified across all 10 originals: `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`**) so fresh `pnpm` resolution produces **zero** byte drift in `lib/`.
3. **Phantom dependencies (if any surface under strict `pnpm`):** Declare explicitly in `devDependencies` at the exact version resolved in the original (`npm ls <pkg>` in `/home/hagbard/dev/<brick>`). Never add hoist workarounds.
4. **`scripts`, `exports`, `files`, `bin`, `dsh`, `publishConfig`, `dependencies`:** **100% UNCHANGED.**
5. **Remove legacy standalone `package-lock.json`:** Run `git rm -f --ignore-unmatch packages/<brick>/package-lock.json` so root `pnpm-lock.yaml` is the single lockfile. *(Note: if `pnpm install` flags an ignored build script on a new dep such as `@aquintanar/browser39`, run `pnpm approve-builds <pkg>` only if required — check stderr cleanly.)*

Verification per brick before committing `wave1: wire <brick> into workspace` (tag `wave1/<brick>-green`):
- `pnpm install`
- `pnpm --filter <brick> --if-present run build` (and `pnpm --filter dsh-build-tools run typecheck` for `#1`)
- `pnpm --filter <brick> --if-present run test` (and `pnpm --filter dsh-web-missions run smoke` for `#9`)
- **Byte-Drift Check on `lib/`:** Run `git diff --stat -- packages/<brick>/lib`. Ideally `0` files changed (or source-map path comments only); if any `.js`/`.mjs` runtime bundle drifts unexpectedly, investigate before committing!

---

## 8. Phase 4 — Whole-Workspace Acceptance Receipts & Launcher Update

Record all 5 receipts in `MIGRATION-LOG.md`:

1. **Whole-Workspace Build & Test:**
   - `npm test` (root `the-ivory-tower@0.1.0` umbrella test green)
   - `pnpm run build:packages && pnpm run test:packages` (`10/10` packages green!)
2. **Hermetic Tarball Verifier (`migration/compare-pack.mjs`):**
   - Pure Node (`zero` external deps). For each of the 10 bricks in §3:
     - Runs **`pnpm pack --dry-run --json`** in `packages/<brick>`.
     - **Parser rule:** Strip leading `prepare` build banner lines before parsing (`const m = stdout.match(/^[\[{]\s*$/m); JSON.parse(stdout.slice(m.index))`) and normalize `Array.isArray(parsed) ? parsed[0] : parsed` (because `npm pack` emits `[obj]` while `pnpm pack` emits `obj`!).
     - Asserts exact sorted `files[].path` match against `migration/baseline/<brick>.pack.json`.
     - Asserts `name`, `version`, `exports`, `files`, `bin`, and runtime `dependencies` in `packages/<brick>/package.json` match `migration/baseline/<brick>.manifest.json` identically, and `devDependencies` deltas are strictly within §7 (`dsh-build-tools: "workspace:*"`, exact `esbuild`/`typescript` pins, or logged phantom devDeps).
     - Exits non-zero on any drift. Include a unit test (`test/compare-pack.test.mjs` or `migration/compare-pack.test.mjs`) verifying that a mutated fixture fails loud!
3. **Launcher Script Monorepo Path Update (Do NOT Boot `:3088`!):**
   - Update `studio-kit/scripts/boot-ivory-3088.sh` so `sync_tarball_packages()` resolves `packages/$pkg` inside `the-ivory-tower` first (falling back to `$DEV_ROOT/$pkg`) and packs with **`pnpm pack --pack-destination "$TARBALL_DIR"`** (never `npm pack`, so `"workspace:*"` is rewritten inside `.tgz`!).
   - Update `studio-kit/scripts/boot-3090.sh` so it packs the target brick via `pnpm pack` into a temp `.tgz` before `dsh plugin --profile web add` (safe for `workspace:*` packages).
4. **Isolated `:3090` Full-Stack Smoke (Air-Gapped Temp `DSH_HOME`):**
   - Pack all 9 runtime Studio bundles (`#2..#10`) via **`pnpm pack`** into a temp directory under `/tmp/wave1-smoke/`, install into an isolated `DSH_HOME="/tmp/wave1-smoke/dsh-home"`, run `dsh --profile web --dump-config`, boot `dsh web --port 3090 --no-open` in background capturing exact `$!`, verify `200 OK` on `/api/ivory-shell/status`, `/api/regisseur/health` (`tailToolCount: 10`), `/api/fundus/health`, `/api/plates/health`, and `/api/galley/health`, kill **only** that exact `$!` PID, verify `:3090` is closed, and clean up `/tmp/wave1-smoke`.
5. **Native History Check:**
   - Verify `git log --oneline -n 3 -- packages/<brick>` shows pre-import commits for all 10 bricks.

---

## 9. Phase 5 — Quarantined Historical Spec Rescue (Zero Context Pollution)

Because `agent/` was `.gitignore`d in the standalone repos, rescue **only** the 7 canonical founding design records into **`archive/m0-specs/`** (which is listed in `.cursorignore` so future welders never confuse historical M0 specs with current code!):

1. Create `archive/README.md` (`<= 12` lines) stating in bold:
   > **FROZEN HISTORICAL ARCHIVE — DO NOT READ FOR ACTIVE WORK.**  
   > These founding M0/M1 specs were superseded by Waves 2–4. Active architectural truth lives in `/ARCHITECTURE.md`, `/docs/agent/DSH_PLUGIN_CONTRACT.md`, and each package's `src/shared/types.ts`.
2. Copy (read-only from `/home/hagbard/dev/<brick>/agent/...` → `archive/m0-specs/`):
   - `dsh-galley/agent/spec/*.md` → `archive/m0-specs/dsh-galley/`
   - `dsh-fundus/agent/SPEC.md` → `archive/m0-specs/dsh-fundus-m0-spec.md`
   - `dsh-plates/agent/SPEC.md` → `archive/m0-specs/dsh-plates-m0-spec.md`
   - `dsh-ivory-shell/agent/SPEC.md` → `archive/m0-specs/dsh-ivory-shell-m0-spec.md`
   - `dsh-regisseur/agent/SPEC.md` → `archive/m0-specs/dsh-regisseur-m0-spec.md`
   - `dsh-web-discovery/agent/DECISIONS.md` → `archive/m0-specs/dsh-web-discovery-decisions.md`
   - `dsh-web-missions/agent/PLAN.md` → `archive/m0-specs/dsh-web-missions-plan.md`
   - *(NEVER copy `ENV.md`, `.dsh-session`, `STATUS.md`, or ephemeral `HANDOVER-*`/`TASK-*` scratchpads!)*
3. Commit: `wave1: archive founding M0 specs behind .cursorignore fence`.

---

## 10. Phase 6 — Close-Out & Adversarial Review

1. **Lane-2 Handover Check:** `git status --porcelain` empty; `pnpm-lock.yaml` tracked; all 10 rows in §3 checked `[x]` (update §3 checkboxes in final commit); `MIGRATION-LOG.md` complete; Lane-2 telemetry logged via `studio-kit/metrics/log-slice.mjs`.
2. **Lane-1 (`Carbon`) Session #2:** Adversarial review of `git diff wave1/root-green..HEAD`, `compare-pack.mjs` output, `:3090` receipts, and `lib/` byte parity.
3. **Operator-Only Release Action (Only When Explicitly Ordered):** `git push` monorepo; optionally sync `:3088` via `./studio-kit/scripts/boot-ivory-3088.sh --sync-packages`; archive standalone GitHub repos read-only when satisfied.

---

## 11. Rollback

- Mid-merge conflict: `git merge --abort`.
- Bad brick step (unpushed): `git reset --hard wave1/<last-green-tag>`.
- Originals under `/home/hagbard/dev/dsh-*` remain 100% untouched on disk and on GitHub.

---

## 12. PARKED — Wave 2: Contracts Promotion *(DO NOT EXECUTE IN WAVE 1)*

Promote `studio-kit/STUDIO_CONTRACTS.d.ts` / `lib/index.d.ts` to `packages/contracts` (`@ivory-tower/contracts`, `import type` only, erased by `esbuild`) one brick per slice with `compare-pack.mjs` gate.

## 13. PARKED — Wave 3: Thin Zero-Fork `apps/ivory-desktop` Electron App *(DO NOT EXECUTE IN WAVE 1)*

See `BACKLOG.md` §2.2 (`ELECTRON_RUN_AS_NODE=1` spawning bundled `dsh web --port 0 --no-open`, `asarUnpack` for `@aquintanar`, `@myriaddreamin`, `@resvg`, and `dsh-ivory-shell@0.2.0` Start Desk onboarding).
