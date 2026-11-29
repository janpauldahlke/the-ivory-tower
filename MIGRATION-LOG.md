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
