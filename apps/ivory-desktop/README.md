# Ivory Tower Desktop (`apps/ivory-desktop`)

Zero-fork Electron desktop wrapper packaging **`@deepseek-ai/dsh@0.2.2-rc.5`** together with all **9 Ivory Tower Studio organs** into a single self-contained desktop application (`.AppImage`, Apple Silicon `.dmg`, Windows `.exe`).

## Architecture

1. **Zero Upstream Fork & Zero Host ABI Collisions:**
   - The Electron main process (`src/main.mjs`) never loads native Studio modules in-process.
   - Instead, it spawns `process.execPath` with `ELECTRON_RUN_AS_NODE=1` (`Node 24.9+` embedded inside `electron@44.11.6`) running `@deepseek-ai/dsh` (`web --port 0 --no-open`) on an ephemeral localhost port, and loads the authenticated URL inside a `#FAF7F2` Paper-themed `BrowserWindow`.
2. **Pre-Seeded, Symlink-Free Studio Profile (`scripts/stage-runtime.mjs` + `scripts/after-pack.mjs`):**
   - At build time, `stage-runtime.mjs` materializes flat, hoisted copies of `@deepseek-ai/dsh` and all 9 packed `packages/dsh-*` Studio tarballs.
   - On first launch on a user's machine (zero Node, `pnpm`, Python, or Chrome required), `main.mjs` seeds `app.getPath('userData')/dsh-home` and opens `~/Documents/IvoryTower/Courses` (or existing `~/IvoryTower/Courses`).

## Commands (From Monorepo Root)

```sh
pnpm run desktop:stage          # stage @deepseek-ai/dsh + all 9 Studio bundles
pnpm run desktop:smoke          # automated headless/ephemeral-port E2E verification of all 5 organs
pnpm run desktop:dev            # launch interactive Studio desktop window from staged source
pnpm run desktop:package:linux  # build standalone IvoryTower-0.2.0-linux-x86_64.AppImage in apps/ivory-desktop/dist/
```
