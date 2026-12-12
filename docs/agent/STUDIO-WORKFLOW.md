# The Ivory Tower — Studio Workflow & Monorepo Packaging Rules

Canonical workflow rules for all `packages/dsh-*` modules inside `the-ivory-tower`. Pair with [`/AGENTS.md`](../../AGENTS.md) and [`DSH_PLUGIN_CONTRACT.md`](./DSH_PLUGIN_CONTRACT.md).

---

## 1. Architectural Invariants (The Ivory Tower Laws)

1. **English-First, Domain-Neutral Core (Two-Layer Law):**
   - Core modules (`dsh-galley`, `dsh-fundus`, `dsh-echo`, `dsh-regisseur`, `dsh-plates`, `dsh-ivory-shell`, `dsh-compaction-studio`, `dsh-web-missions`, `dsh-web-discovery`, `dsh-morgue`) use clean English UI chrome, tool names, and error codes, and stay provider-agnostic (`llama.cpp` local GBNF, fast MoE, *and* OpenRouter/cloud).
   - Domain-specific didactic blueprints (*Arbeitsblatt*, *Verlaufsplan*, *Quellensammlung*) belong strictly in selectable leaf packs (`dsh-galley-templates`).
2. **Acyclic Module Seams:**
   - Peer leaf modules (`dsh-plates`, `dsh-fundus`, `dsh-echo`, `dsh-galley-templates`, `dsh-morgue`) **never** import each other. They attach inward via optional `ctx.inject(['galley'], ...)` / `ctx.inject(['regisseur'], ...)` / `ctx.inject(['ivoryShell'], ...)`.
3. **KV-Cache Sacredness (`91%+` Prefix Hit Rate):**
   - Never mutate `systemPrompt` or `tools[]` mid-conversation. Dynamic context rides `agent/pre-step` tail deltas (`0` messages spliced when state is unchanged).
4. **Hermetic Testability (`node --test` in `< 500 ms`):**
   - Core engines (stores, SQLite FTS5, parsers, SVG compilers, HTTP dispatchers) compile as standalone `.mjs` modules in `build.mjs` (`modules: [...]`) with **zero `@deepseek-ai/*` runtime imports** so `pnpm --filter <pkg> test` runs in `< 500 ms` under plain `node --test` with real stores/compilers.
5. **Zero-Symlink Tarball & `lib/` Discipline:**
   - `packages/<pkg>/lib/` is tracked in git so git/tarball installs work cleanly, while hidden from Cursor search via `.cursorignore`.
   - Always rebuild (`pnpm --filter <pkg> run build`) before committing `src/` changes so `lib/` stays byte-synced with `src/`.
   - Always pack workspace packages via **`pnpm pack`** (`pnpm start` and `./scripts/boot-3090.sh` do this automatically).
6. **Shared Host Kit (`the-ivory-tower/host-kit`) & Fail-Open ≠ Fail-Silent:**
   - Never copy-paste `safeGet`, `withOptionalService`, `sendJson`, `readJsonBody`, or bare `catch { /* ignore */ }` observer blocks across modules. Import them from **`the-ivory-tower/host-kit`** (`lib/host-kit.{js,d.ts}`) via `devDependencies: { "the-ivory-tower": "workspace:*" }` (`esbuild` inlines them at build time so published npm tarballs stay zero-runtime-dep).
   - Passive Cordis observers and isolated peer hooks must stay fail-open while recording faults through `createObserverErrorTracker(ctx, PLUGIN)` and exposing `{ observerErrors, lastObserverError }` on `/api/*/health`.
7. **Desk Protection Law (Plane 3 Tower Drawer):**
   - Studio-wide health, diagnostics, and optional module toggles belong in `dsh-ivory-shell`'s Plane 3 Tower Drawer via `ctx.ivoryShell.registerLeaf(descriptor)` — **never** as extra pills on the composer dock or the bottom Status Bar. Keep the writing desk calm and reserved for active document work.

---

## 2. Creating & Publishing a Leaf Package Inside the Monorepo (No Separate Git Repo)

Inside this `pnpm` monorepo, **you never run `git init` or create separate GitHub repositories for new leaves.** Every leaf lives under `packages/dsh-<name>/`, shares the root `.git` repository, and publishes independently to npm.

### A. Scaffold a Brand-New Leaf (`packages/dsh-<name>`)
```sh
pnpm run new-brick dsh-my-leaf -- --desc "Short English description" --title "My leaf"
pnpm install
pnpm --filter dsh-my-leaf test
```
- Creates `packages/dsh-my-leaf/` wired to `"dsh-build-tools": "workspace:*"`, `"repository": { "url": "git+https://github.com/janpauldahlke/the-ivory-tower.git", "directory": "packages/dsh-my-leaf" }`, and `.cursor/rules/dsh-my-leaf.mdc`.
- Commit normally at the monorepo root: `git add packages/dsh-my-leaf .cursor/rules/dsh-my-leaf.mdc pnpm-lock.yaml && git commit -m "feat(my-leaf): scaffold M0 package"`.
- *(Optional)* To include the new leaf in the Studio runtime, register it once in `STUDIO_ORGANS` inside [`lib/index.js`](../../lib/index.js) — `scripts/start-studio.sh`, `apps/ivory-desktop/scripts/stage-runtime.mjs`, and `scripts/verify-conformance.mjs` all derive their module list directly from `lib/index.js`.

### B. Publish a New or Updated Leaf to npm (`pnpm --filter <pkg> publish`)
> **CRITICAL:** Always use **`pnpm --filter <pkg> publish`** (NEVER plain `npm publish`!). `pnpm publish` automatically rewrites `"dsh-build-tools": "workspace:*"` → `"0.2.0"` inside the published tarball manifest, whereas `npm publish` leaves `"workspace:*"` broken on npm!

1. Ensure the working tree at monorepo root is clean (`git status` empty — or pass `--no-git-checks` if intentionally testing with local notes).
2. Verify build, tests, and dry-run tarball contents:
   ```sh
   pnpm --filter dsh-my-leaf run prepublishOnly
   (cd packages/dsh-my-leaf && pnpm pack --dry-run)
   ```
3. Publish **only that single leaf** to npm (prompts for your npm 2FA OTP in terminal, or pass `--otp=123456`):
   ```sh
   pnpm --filter dsh-my-leaf publish --access public
   ```
   *(Works identically for both brand-new `0.1.0` first-time npm packages and version bumps like `0.1.3` → `0.1.4` on existing bricks — zero other packages in the monorepo are published or touched!)*

---

## 3. Desktop Packaging & Mandatory Pre-Release E2E Gate

- **Linux (`apps/ivory-desktop/electron-builder.yml`):** Keep `toolsets.appimage: "1.0.3"` (static FUSE3 runtime; zero legacy `libfuse.so.2` dependency on Ubuntu 24.04+) and build both `AppImage` and `deb` (which ships `/etc/apparmor.d/ivory-desktop`).
- **Pre-Release Electron E2E Gate (`< 20 s`):** Run `pnpm run desktop:stage && pnpm run desktop:e2e` before tagging a release (plus `pnpm run desktop:e2e:extended` for the 4-journey Sprint 3 + Track C UI suite). It boots the real Electron app via `playwright-core` (`_electron.launch` with isolated `--user-data-dir`, zero browser downloads, zero LLM calls, zero screenshots) and gates:
  1. All 8 Studio HTTP modules live (incl. `dsh-echo` & headless `dsh-cache-pilot`) + zero uncaught `pageerror`s.
  2. Direct-on-paper worksheet editing + Typst vector checkboxes (`☐ ☑ ☒`).
  3. Light & Dark mode (`body[data-ds-dark-theme]`) WCAG contrast ratio `>= 4.5:1`.
  4. 16:10 MacBook Pro (`1440×900`, `1280×800`) and `minWidth` (`960×640`) zero-overflow geometry.
  5. Zero failed `/api/*` responses and clean host teardown.
- [`.github/workflows/build-desktop.yml`](../../.github/workflows/build-desktop.yml) enforces `pnpm run desktop:e2e` automatically on both Linux (`xvfb-run`) and macOS before publishing any GitHub Release.
