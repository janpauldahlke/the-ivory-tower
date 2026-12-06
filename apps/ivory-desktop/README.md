# Ivory Tower Desktop (`apps/ivory-desktop`)

Zero-fork Electron desktop wrapper (`v0.2.6`) packaging **`@deepseek-ai/dsh@0.2.2-rc.5`** together with all **10 Ivory Tower Studio organs** into a single self-contained desktop application (`.AppImage` on Linux, Apple Silicon `.dmg` on macOS; Windows `.exe` target configured for `v0.3`).

## Architecture

1. **Zero Upstream Fork & Zero Host ABI Collisions:**
   - The Electron main process (`src/main.mjs`) never loads native Studio modules in-process.
   - Instead, it spawns `process.execPath` with `ELECTRON_RUN_AS_NODE=1` (`Node 24.9+` embedded inside `electron@44.11.6`) running `@deepseek-ai/dsh` (`web --port 0 --no-open`) on an ephemeral localhost port, and loads the authenticated URL inside a `#FAF7F2` Paper-themed `BrowserWindow`.
2. **Pre-Seeded, Symlink-Free Studio Profile (`scripts/stage-runtime.mjs` + `src/profile-merge.mjs` + `scripts/after-pack.mjs`):**
   - At build time, `stage-runtime.mjs` materializes flat, hoisted copies of `@deepseek-ai/dsh` and all `10` packed `packages/dsh-*` Studio tarballs.
   - On first launch (zero Node, `pnpm`, Python, or Chrome required), `main.mjs` seeds `app.getPath('userData')/dsh-home` and opens `~/IvoryTower/Courses` (outside macOS TCC / iCloud `~/Documents`).
   - Curated default providers live inside mutable `profiles/web/cordis.patch.yml` (never locked by a home-patch override), and `src/profile-merge.mjs` preserves user-added providers (`Settings → Models`) across version upgrades.

## Commands (From Monorepo Root)

```sh
pnpm run desktop:stage                         # stage @deepseek-ai/dsh + all 10 Studio bundles
pnpm run desktop:smoke                         # automated headless E2E verification across all 6 Studio HTTP health organs
pnpm run desktop:dev                           # launch interactive Studio desktop window from staged source
pnpm run desktop:package:linux                 # build standalone IvoryTower-0.2.6-linux-x86_64.AppImage in apps/ivory-desktop/dist/
pnpm --filter ivory-desktop run package:mac    # build Apple Silicon IvoryTower-0.2.6-mac-arm64.dmg (run on macOS arm64)
```
