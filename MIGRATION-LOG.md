# MIGRATION-LOG.md — Wave 1 Monorepo Execution Ledger

## Phase 0 — Baseline Receipts (`commit 5b7fcc8`)
- Captured read-only baselines (`head.txt`, `tree.txt`, `manifest.json`, `toolchain.json`, `pack.json`) across all 10 Studio packages in `/home/hagbard/dev/dsh-*`.
- All 10 standalone builds, test/smoke suites, and `npm pack --ignore-scripts --dry-run --json` snapshots passed green; all 10 originals verified `git status --porcelain` empty.

## Brick #1 — `dsh-build-tools@0.2.0` (`6327dc1`)
- **Import:** `wave1/dsh-build-tools-imported` — 6 commits preserved; git tree SHA `0cf5947764470010690881dc96781993103bce35` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-build-tools/`):**
  - `package.json#devDependencies`: pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"` (matching `<brick>.toolchain.json`).
  - Removed legacy standalone `packages/dsh-build-tools/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - Root `pnpm-workspace.yaml`: `pnpm 11.28.5` uses `allowBuilds: { esbuild: true }` (replacing pnpm 10's `onlyBuiltDependencies`).
  - Tarball note: `pnpm pack` inside a workspace automatically includes root MIT `LICENSE` when a sub-package lacked its own `LICENSE` file (`8` baseline files + workspace `LICENSE` = `9` files; all 8 baseline files match identically).
- **Receipts:** `tsc --noEmit` green; `28/28` tests green (`60 ms`); `compare-pack.mjs --brick dsh-build-tools` green.

## Brick #2 — `dsh-galley@0.2.7` (`8eb6c93`)
- **Import:** `wave1/dsh-galley-imported` — 26 commits preserved; git tree SHA `0a6815e12674fc0cce0b25f4dcdd43b1d8e92094` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-galley/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-galley/package-lock.json` (`-1,121` lines) in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-galley/lib` after `pnpm --filter dsh-galley run build` returned **`0` changed bytes** across all 10 files (`index.js`, `client.js`, `typst-render.mjs`, `galley-core.mjs`, `galley-pane.mjs` + `.map` files).
  - **`.tgz` Manifest Rewrite Check:** Verified `pnpm pack` rewrites `"dsh-build-tools": "workspace:*"` → `"0.2.0"` inside `dsh-galley-0.2.7.tgz`.
- **Receipts:** `build` + `tsc --noEmit` green; `116/116` tests green (`846 ms`, incl. NativeArm, WasmArm, Resvg, `.docx` OOXML, HTTP, Proposal Gate); `compare-pack.mjs --brick dsh-galley` green (`23` files exact match).

## Brick #3 — `dsh-fundus@0.1.5` (`f2ef444`)
- **Import:** `wave1/dsh-fundus-imported` — 10 commits preserved; git tree SHA `2a54d62cd891ed834b8da2cc4ba05e635255db25` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-fundus/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-fundus/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-fundus/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `28/28` tests green (`156 ms`); `compare-pack.mjs --brick dsh-fundus` green (`13` files exact match).

## Brick #4 — `dsh-plates@0.1.3` (`345a184`)
- **Import:** `wave1/dsh-plates-imported` — 7 commits preserved; git tree SHA `4e11019c89ca9f783459a9949714e5640a535015` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-plates/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-plates/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-plates/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `49/49` tests green (`118 ms`); `compare-pack.mjs --brick dsh-plates` green (`13` files exact match).

## Brick #5 — `dsh-compaction-studio@0.1.1` (`2cae1d5`)
- **Import:** `wave1/dsh-compaction-studio-imported` — 5 commits preserved; git tree SHA `2af1640632fb3ca1a01fb2447033c86475ca11d9` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-compaction-studio/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-compaction-studio/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-compaction-studio/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `28/28` tests green (`46 ms`); `compare-pack.mjs --brick dsh-compaction-studio` green (`13` files exact match).

## Brick #6 — `dsh-galley-templates@0.1.0` (`dc6cf24`)
- **Import:** `wave1/dsh-galley-templates-imported` — 3 commits preserved; git tree SHA `b6571c5224f594ddcac8066ae120668d6247618a` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-galley-templates/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-galley-templates/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-galley-templates/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `8/8` tests green (`148 ms`); `compare-pack.mjs --brick dsh-galley-templates` green (`10` files exact match).

## Brick #7 — `dsh-ivory-shell@0.1.2` (`c0b3229`)
- **Import:** `wave1/dsh-ivory-shell-imported` — 7 commits preserved; git tree SHA `9760e195ab5e1d1d408a26020deee90b923c31c9` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-ivory-shell/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-ivory-shell/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-ivory-shell/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `30/30` tests green (`112 ms`); `compare-pack.mjs --brick dsh-ivory-shell` green (`13` files exact match).

## Brick #8 — `dsh-regisseur@0.1.2` (`8d6bf9d`)
- **Import:** `wave1/dsh-regisseur-imported` — 5 commits preserved; git tree SHA `5f48ce070cae5cca6038bb177f03b87844d8418b` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-regisseur/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-regisseur/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-regisseur/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `21/21` tests green (`118 ms`); `compare-pack.mjs --brick dsh-regisseur` green (`13` files exact match).

## Brick #9 — `dsh-web-missions@1.0.0` (`ad252bc`)
- **Import:** `wave1/dsh-web-missions-imported` — 58 commits preserved; git tree SHA `bd5efb8d8870f0fa8007c6411d4f65497fdd9766` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-web-missions/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-web-missions/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - Runtime dep `@aquintanar/browser39@2.0.0` installed cleanly (no ignored-build-script approval required).
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-web-missions/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; smoke suites green (tool-face 10, untrusted 4, pane 61, r4 ALL GREEN, conclusion-md 7); `compare-pack.mjs --brick dsh-web-missions` green (`15` files exact match).

## Brick #10 — `dsh-web-discovery@1.1.0` (`ecc1753`)
- **Import:** `wave1/dsh-web-discovery-imported` — 24 commits preserved; git tree SHA `59adf66b3f70dcf810aa548e83b6e864d3515b08` matched Phase-0 baseline identically.
- **Workspace Wiring Deltas (`packages/dsh-web-discovery/`):**
  - `package.json#devDependencies`: `"dsh-build-tools": "^0.2.0"` → `"workspace:*"`; pinned `"esbuild": "0.25.12"` and `"typescript": "5.9.3"`.
  - Removed legacy standalone `packages/dsh-web-discovery/package-lock.json` in favor of root `pnpm-lock.yaml`.
  - **`lib/` Byte-Parity Check:** `git diff --stat -- packages/dsh-web-discovery/lib` after build returned **`0` changed bytes**.
- **Receipts:** `build` + `tsc --noEmit` green; `89/89` smoke-m7 checks green; `compare-pack.mjs --brick dsh-web-discovery` green (`10` files exact match).

## Phase 4 — Whole-Workspace Acceptance & Isolated `:3090` Smoke

### 4.1 Launcher Script Updates
- `studio-kit/scripts/boot-ivory-3088.sh`: `sync_tarball_packages()` now resolves `packages/$pkg` inside `/home/hagbard/dev/the-ivory-tower` first (fallback `$DEV_ROOT/$pkg`) and packs via **`pnpm pack --pack-destination "$TARBALL_DIR"`** (never `npm pack`). Does **not** boot `:3088`.
- `studio-kit/scripts/boot-3090.sh`: packs the target brick via **`pnpm pack`** into `$IVORY_DSH_HOME/tarballs` before `dsh plugin --profile web add` (safe for `workspace:*`).

### 4.2 Whole-Workspace Gate
- `npm test` — `6/6` green (umbrella + compare-pack unit tests).
- `pnpm run build:packages` — `10/10` packages built green.
- `pnpm run test:packages` — all package tests + `dsh-web-missions` smoke green.
- `node migration/compare-pack.mjs --require-all-10` — **10/10** tarball & manifest parity verified.

### 4.3 Isolated `:3090` Full-Stack Tarball Smoke
- Packed `#2..#10` (`9` runtime Studio bundles) via `pnpm pack` into `/tmp/wave1-smoke/tarballs`.
- Installed into `DSH_HOME="/tmp/wave1-smoke/dsh-home"` (`dsh plugin --profile web add …/*.tgz`).
- `dsh --profile web --dump-config` listed all 9 studio plugins.
- Booted `dsh web --port 3090 --no-open` as PID `73284`; HTTP `200` health JSON:
  - `/api/ivory-shell/status` → `ok:true`, `version:"0.1.2"`, `galleyMounted:true`
  - `/api/regisseur/health` → `ok:true`, **`tailToolCount:10`**, `providers:["fundus","plates"]`
  - `/api/fundus/health` → `ok:true`, `version:"0.1.5"`
  - `/api/plates/health` → `ok:true`, `version:"0.1.3"`, `galleyMounted:true`
  - `/api/galley/health` → `ok:true`, `version:"0.2.7"`, `arm:"native"`
- Killed **only** PID `73284`; `ss -ltn 'sport = :3090'` empty; removed `/tmp/wave1-smoke`.

### 4.4 Native History Check (`git log --oneline -n 3 -- packages/<brick>`)
```
### packages/dsh-build-tools
dc43321 wave1: wire dsh-build-tools into workspace
24224e4 0.2.0: remove soft prepare fallback ...
470a9f8 Export ./package.json; document the dsh plugin zoo ...

### packages/dsh-galley
3b194ff wave1: wire dsh-galley into workspace and record pilot receipts
6de412c feat(0.2.7): open GBNF bag schemas ...
9104fa8 feat(0.2.6): close Wave-2 dogfood ...

### packages/dsh-fundus
419f311 wave1: wire dsh-fundus into workspace
dd115ce feat(0.1.5): preprocess .wiki intake ...
cf26ca5 feat(0.1.4): add fundus_stage_media ...

### packages/dsh-plates
465ffa7 wave1: wire dsh-plates into workspace
d7eec2c feat(0.1.3): forward human actor on UI insert ...
8389af0 feat(0.1.2): widen venn-2 ellipses ...

### packages/dsh-compaction-studio
463f6da wave1: wire dsh-compaction-studio into workspace
599ddfd fix(prompt): cite canonical studio IDs ... (0.1.1)
eb7e7cd feat(host): wire v0.1.0 Cordis global llm/stream ...

### packages/dsh-galley-templates
90e8ea6 wave1: wire dsh-galley-templates into workspace
92f486b fix: return disposer from Cordis ctx.effect ...
52fa0b6 feat(m1): template & preflight pack companion ...

### packages/dsh-ivory-shell
30dac39 wave1: wire dsh-ivory-shell into workspace
3b0e6d8 feat(0.1.2): hide coder trajectory chrome ...
def88e5 feat(0.1.1): unblock mid-turn nav ...

### packages/dsh-regisseur
026db0a wave1: wire dsh-regisseur into workspace
44df2f8 feat(0.1.2): make studio_brief op optional ...
2c29239 fix(0.1.2): delegate around-dispatch tools/execute waterfall ...

### packages/dsh-web-missions
c01e95d wave1: wire dsh-web-missions into workspace
437918e Add P_01 provenance ...
fe72cb8 docs hygiene

### packages/dsh-web-discovery
25c2586 wave1: wire dsh-web-discovery into workspace
d32efa9 release: 1.1.0 — Serper primary discovery engine.
932319e fix: prefer profile SERPER_API_KEY over cwd config.
```

## Phase 5 — Quarantined Historical M0 Specs & Close-Out
- Created `archive/README.md` (`FROZEN HISTORICAL ARCHIVE — DO NOT READ FOR ACTIVE WORK`).
- Copied only the 7 founding M0/M1 design records into `archive/m0-specs/` (never `ENV.md`, `STATUS.md`, or `HANDOVER-*`):
  - `dsh-galley/agent/spec/*.md` → `archive/m0-specs/dsh-galley/` (5 files)
  - `dsh-fundus/agent/SPEC.md` → `archive/m0-specs/dsh-fundus-m0-spec.md`
  - `dsh-plates/agent/SPEC.md` → `archive/m0-specs/dsh-plates-m0-spec.md`
  - `dsh-ivory-shell/agent/SPEC.md` → `archive/m0-specs/dsh-ivory-shell-m0-spec.md`
  - `dsh-regisseur/agent/SPEC.md` → `archive/m0-specs/dsh-regisseur-m0-spec.md`
  - `dsh-web-discovery/agent/DECISIONS.md` → `archive/m0-specs/dsh-web-discovery-decisions.md`
  - `dsh-web-missions/agent/PLAN.md` → `archive/m0-specs/dsh-web-missions-plan.md`
- Checked off `[x]` (`☑`) for bricks `#3..#10` in `MONOREPO_MIGRATION.md` §3 (all 10 rows complete).
