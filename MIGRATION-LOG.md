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
