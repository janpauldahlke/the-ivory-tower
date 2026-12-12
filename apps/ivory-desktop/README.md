# Ivory Tower Desktop (`apps/ivory-desktop`)

Zero-fork Electron desktop wrapper (`v0.3.0`) packaging **`@deepseek-ai/dsh@0.2.2-rc.5`** together with all **11 Ivory Tower Studio modules** (plus headless MIT `dsh-cache-pilot@0.1.0`) into a single self-contained desktop application (static-FUSE3 `.AppImage` & `.deb` on Linux, Apple Silicon `.dmg` on macOS, and `.exe` NSIS installer on Windows).

## Architecture

1. **Zero Upstream Fork & Zero Host ABI Collisions:**
   - The Electron main process (`src/main.mjs`) never loads native Studio modules in-process.
   - Instead, it spawns `process.execPath` with `ELECTRON_RUN_AS_NODE=1` (`Node 24.9+` embedded inside `electron@44.11.6`) running `@deepseek-ai/dsh` (`web --port 0 --no-open`) on an ephemeral localhost port, and loads the authenticated URL inside a `#FAF7F2` Paper-themed `BrowserWindow`.
2. **Pre-Seeded, Symlink-Free Studio Profile (`scripts/stage-runtime.mjs` + `src/profile-merge.mjs` + `scripts/after-pack.mjs`):**
   - At build time, `stage-runtime.mjs` materializes flat, hoisted copies of `@deepseek-ai/dsh`, all `11` packed `packages/dsh-*` Studio tarballs, and headless `dsh-cache-pilot@0.1.0`.
   - On first launch (zero Node, `pnpm`, Python, or Chrome required), `main.mjs` seeds `app.getPath('userData')/dsh-home` and opens `~/IvoryTower/Courses` (outside macOS TCC / iCloud `~/Documents`).
   - Curated default providers live inside mutable `profiles/web/cordis.patch.yml` (never locked by a home-patch override), and `src/profile-merge.mjs` preserves user-added providers (`Settings → Models`) across version upgrades.
   - Lightweight cross-OS update checks (`src/update-checker.mjs`) and coherent EN/DE shell localization (`src/i18n.mjs`) run with zero external dependencies.
3. **Ubuntu 24.04+ Ready Linux Packaging:**
   - Uses `electron-builder` static FUSE3 runtime (`toolsets.appimage: "1.0.3"`) so `.AppImage` launches on stock Ubuntu 24.04+ without legacy `libfuse2t64`, with automatic `--no-sandbox` fallback under restricted user namespaces.
   - Ships a native `.deb` alongside `.AppImage` with an automatic `/etc/apparmor.d/ivory-desktop` profile.

## Commands (From Monorepo Root)

```sh
pnpm run desktop:stage                         # stage @deepseek-ai/dsh + all 11 Studio bundles
pnpm run desktop:smoke                         # automated headless boot verification across all 8 Studio HTTP modules
pnpm run desktop:e2e                           # 5-gate Playwright Electron E2E smoke (<20s; mandatory pre-release gate)
pnpm run desktop:e2e:extended                  # 4-journey Sprint 3 & Track C Playwright UI suite (<40s; zero LLM)
pnpm run desktop:dev                           # launch interactive Studio desktop window from staged source
pnpm run desktop:package:linux                 # build static-FUSE3 IvoryTower-*.AppImage & .deb in apps/ivory-desktop/dist/
pnpm --filter ivory-desktop run package:mac    # build Apple Silicon IvoryTower-*.dmg (run on macOS arm64)
pnpm --filter ivory-desktop run package:win    # build Windows IvoryTower-*.exe NSIS installer
```
