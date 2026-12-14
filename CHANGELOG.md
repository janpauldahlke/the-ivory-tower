# Changelog

All notable changes to **The Ivory Tower** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [0.3.0] — 2026-12-12

### Added
- **Affirmative Craft Memory (`dsh-echo@0.1.0`):** Opt-in cross-session author & course preference recall (`COLD → WARM → HOT` 4-Pin Petri net, built-in `node:sqlite` FTS5, strict zero-PII and anti-error-scar guards, KV-cache-safe `agent/pre-step` tail tip with full `id`/`timestamp` `session/history` compliance, persistent mode toggle, and resume deduplication).
- **Headless KV-Cache Companion & Runaway Circuit Breaker (`dsh-cache-pilot@0.2.0`):** External MIT companion wired via `STUDIO_EXTERNAL_PLUGINS` in calm `uiMode: 'headless'` mode (zero composer clutter) with real `uiMode: 'off'` opt-out, capability-aware compaction thinking control (respecting non-reasoning `reasoningEfforts: false` models such as `pauline-compact` and preferring `'off'` on reasoning models), 4-trigger Runaway Circuit Breaker (turn/session spend caps, `image/offload` prefix-shred trip, 2-step KV-cache-collapse trip, duplicate `read_image` loop trip with non-retryable `ABORTED` halt + 1-click turn override), active Autopilot (`agent/pre-step` compaction at EOQ threshold), and one-shot next-compaction steering.
- **Zero-History, Local-First Fundus Media Auto-Tagger (`dsh-fundus`):** Sequential 1-image-per-request vision captioner (`GET /api/fundus/vision/status`, `POST /api/fundus/media/auto-tag`, `POST /api/fundus/media/update`) with 0 conversation history and 0 tools, prioritizing local `$0` vision models (`llama-local`, `ollama`, `127.0.0.1`), FTS5 indexing of `vision_description` + `ocr_text` + `tags`, `AbortSignal` cancel, bulk-tagging guardrail on `fundus_tag_media`, and a 3-tier UI (Local `$0` 1-click button, Cloud explicit selector, and No-Vision inline Lightbox Title/Caption/Tags editor with 100% EN/DE parity).
- **Plane 3 Ivory Tower Drawer (`dsh-ivory-shell`):** Pixel-sprite Ivory Tower totem in the left sidebar opening a data-driven health & control drawer (`ctx.ivoryShell.registerLeaf`, `GET /api/ivory-shell/leaves`, Desk Protection Law), plain-language EN/DE module descriptions, dedicated Mist-Teal background-active leaf state, and real opt-out toggles for **Morgue** (`/api/morgue/mode`), **Echo** (`/api/echo/mode`), and **Cache Pilot** (`/api/cache-pilot/settings`).
- **Human Library Rewrite (`dsh-fundus`):** Source-first library view (`GET /api/fundus/library`) with grouped FTS5 + compound-substring search, Type pills (`All · Documents · Web · Images`), Sort options, multi-tag `AND`/`OR` chips, modular `SourceCard` + `MediaGrid` + native `<dialog>` lightbox, and lightbox-close + composer-focus jump on `💬 Cite`.
- **Bidirectional Galley ↔ Fundus 1-Click Craft (`dsh-galley` + `dsh-fundus`):**
  - `ctx.galley.insertBlock` seam + 1-click verbatim passage insertion using literal `Inline[]` (preventing `$`/`{{...}}` misparses) with automatic `dsh-morgue` provenance verification.
  - Inline **`FundusSpotlight`** quick-picker (`🏛 Aus Fundus…` / `🏛 From Library…`) inside Galley's `+ Block` popover with positional `beforeId`/`afterId` insertion from between-block `+` hairlines.
  - Aspect-aware default print widths, S/M/L/Full presets, `source_text` paper-budget size guard (`8,000` chars / `150` lines), remembered slot-asset preservation with 1-click *Restore image*, and Paper-Card overlay outside-click close + 90 ms block handoff.
- **Cross-OS Update Notifier (`apps/ivory-desktop`):** Zero-dependency GitHub `releases/latest` SemVer notifier with OS/arch installer selection (`.dmg`, `.exe`, `.AppImage`/`.deb`), strict URL allowlist, `Help` / App menu item, calm Plane 3 Tower Drawer update row, and coherent EN/DE Electron shell i18n (`src/i18n.mjs`).
- **Tier-1 Opt-In Error Reporting (`dsh-ivory-shell`):** Completion card on the scrubbed `_diagnostics` reporter now offers explicit opt-in **Open GitHub Issue**, **Send via Email** (`support@the-ivory-tower.app`), **Copy Report** (webmail fallback), and **Open Report Folder** actions (zero automatic transmission).
- **Extended Desktop E2E Suite (`desktop:e2e:extended`):** 4 zero-LLM Playwright Electron journeys covering the Plane 3 Tower Drawer, Tier-1 reporting + URL allowlist, between-block `+` Fundus Spotlight insertion, and Paper-Card overlay handoff.

### Fixed
- **Electron Ephemeral-Port Cookie Accumulation (`apps/ivory-desktop`):** Cleared stale host-scoped `127.0.0.1` auth cookies before loading each fresh ephemeral-port `dsh` URL, preventing `HTTP 431 Request Header Fields Too Large` blank screens after repeated app launches.
- **Galley Sheet-Tab Collision at ~50/50 Split (`dsh-galley`):** Made sheet-tab pills and the 4+ sheet dropdown flex-shrink cleanly with ellipsis + hover tooltips inside `ProofView` so long sheet titles never collide with the right-hand toolbar.
- **Real WebP → PNG Decoding (`dsh-galley`):** Resolved host-bundled `sharp` across hoisted Electron & `pnpm` virtual stores with `ffmpeg` and macOS `sips` (32 MiB bounded) fallbacks, eliminating blank `Resvg` PNGs on uploaded WebP photos.
- **Morgue Compliance Precision (`dsh-morgue`):** Skipped non-`source_text` media `src-*` blocks in `verifyPacketQuotes` (zero false `QUOTE_DRIFT_FLAGGED`) and deduplicated `BLOCK_COMMITTED` entries across `ivory:galley-action` and `tools/result`.
- **Clip-04 Raw Attachment Path Guard (`dsh-galley`):** Rejected raw absolute `$DSH_HOME/attachments/...` host paths in `galley_open` assets and `slot.asset` with a direct recovery hint to call `fundus_stage_media`.
- **macOS Dock Re-Activation IPC Safety (`apps/ivory-desktop`):** Added new updater/external-URL channels to `ipcMain.removeHandler` teardown before re-registration.

---

## [0.2.9] — 2026-12-10

### Highlights
- **Sprint 2 Direct-on-Paper Co-Authoring:** Floating Paper-Card `BlockEditor` overlay on Typst A4 proofs, 2-row Galley chrome diet, unified EN/DE localization, rAF-throttled `ResizeObserver`, and 1-click `Paper-Focus` layout toggle.
- **Mac Provenance Bridge (`#S2-PROV`):** Deterministic `pas-*` passage hydration (`registerPassageResolver`) eliminating LLM transcription drift, plus `importedMap` on `fundus_import_mission`.
- **Zero-LLM `[✓ Accept & PDF]` (`#W6-7`):** Deterministic proposal acceptance + immediate PDF re-export with full human `dsh-morgue` audit trail.
- **AppImageHub Catalog Listing:** Automated boot & `screenshot-ok` acceptance into `appimage.github.io`.

## [0.2.7] & [0.2.8] — 2026-12-06

### Highlights
- Single source of truth for runtime modules (`STUDIO_ORGANS` in `lib/index.js`), shared `the-ivory-tower/host-kit` subpath export across host-bearing bricks, and `{ observerErrors, lastObserverError }` observability on `/health` routes.
- Relicense alignment to `AGPL-3.0-or-later` across the monorepo (keeping standalone external companions cleanly separated).

## [0.2.6] — 2026-12-01

### Highlights
- Non-destructive `profile-merge.mjs` preserving user-added `Settings → Models` providers across upgrades, per-chat `galley-exports/<chat-folder>/` isolation, silent `_diagnostics` issue bundles, and `85% / 90%` UI zoom step-down.
- Ubuntu 24.04+ static-FUSE3 `.AppImage` + `.deb` AppArmor profile alongside Apple Silicon `.dmg` and Windows `.exe` NSIS installers.
