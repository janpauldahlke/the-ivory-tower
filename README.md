<p align="center">
  <img src="https://raw.githubusercontent.com/janpauldahlke/the-ivory-tower/main/media/tower_2.jpeg" width="210" alt="The Ivory Tower emblem" />
</p>

<h1 align="center">The Ivory Tower</h1>

<p align="center">
  <strong>A Human + Agent Document, Research &amp; Visual Co-Authoring Studio built on <a href="https://github.com/deepseek-ai/deepseek-harness">DeepSeek Harness</a></strong>
</p>

<p align="center">
  <a href="https://the-ivory-tower.app"><img src="https://img.shields.io/badge/Website-the--ivory--tower.app-3D6B4F?style=flat" alt="Website" /></a>
  <a href="https://github.com/janpauldahlke/the-ivory-tower/releases/latest"><img src="https://img.shields.io/github/v/release/janpauldahlke/the-ivory-tower?color=3D6B4F&amp;label=Desktop%20App" alt="Desktop Release" /></a>
  <a href="https://github.com/janpauldahlke/the-ivory-tower/actions/workflows/ci.yml"><img src="https://github.com/janpauldahlke/the-ivory-tower/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/the-ivory-tower"><img src="https://img.shields.io/npm/v/the-ivory-tower?color=3D6B4F&amp;label=npm" alt="npm version" /></a>
  <a href="https://ko-fi.com/janpauldahlke"><img src="https://img.shields.io/badge/Ko--fi-Support-57534E?style=flat" alt="Support on Ko-fi" /></a>
</p>

<p align="center">
  <a href="https://the-ivory-tower.app"><strong>Website &amp; Video Demos</strong></a> ·
  <a href="#download-desktop-app-v030"><strong>Download (macOS · Linux · Windows)</strong></a> ·
  <a href="#what-we-do-here">How It Works</a> ·
  <a href="#architecture-overview">Architecture</a> ·
  <a href="#the-monorepo-packages">Packages</a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#studio-laws">Studio Laws</a>
</p>

---

## What We Do Here

Standard AI chat interfaces treat serious writing, teaching, and research like disposable text streams: long threads lose the plot, silently paraphrase primary sources, invent numbers, overwrite paragraphs you carefully phrased yourself, and leave you copy-pasting fragments into Word at the end.

**The Ivory Tower** turns **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh`) — normally a software-engineering harness — into a calm, paper-first **co-authoring studio** without forking a single line of upstream code. Instead of terminals and code diffs, human and agent share a real desk, a verified local library, and a live page workbench:

1. **Receipted Web Research (*Web Missions* & *Discovery*):**  
   When you need fresh facts or literature, the agent runs bounded **Web Missions** rather than opaque one-shot web summaries. Candidate URLs are discovered (`Serper`, local `browser39`, or `SearXNG`), fetched into a local project store (with default private-network SSRF protection), and checked deterministically so every cited source and number on screen actually appears in the retrieved pages before a mission closes.

2. **A Local Library With Cryptographic Quote Provenance (*Fundus*):**  
   Trusted mission pages, chat drag-and-drop uploads, your own folders of **`.docx`, `.odt`, text-layer `.pdf`**, `.md`, `.txt`, `.wiki`, and `.csv` documents, and historical or scientific images are indexed locally in **Fundus** (SQLite full-text search + content-addressed SHA-256 storage, zero external Office binaries). Primary-source quotes can be hydrated directly by **`passageId`** with zero manual transcription (or verified by SHA-256 hash and exact wording, with explicit `'adapted'` attribution support for simplified excerpts) — catching silent AI paraphrasing or quote drift automatically before you export.

3. **Paper-First Co-Authoring That Protects Your Hand (*Galley* & *Plates*):**  
   Front and center sits **Galley** (*Setzerei*), a live A4/Letter page workbench typeset locally via **Typst** (`70/30 · 50/50 · Full View`), paired with **Plates** (*Bildtafeln*) for crisp, deterministic vector timelines, charts, causal flows, and worksheet exercises.  
   - **Direct on paper:** click directly on any block on the A4 sheet to edit prose, tables, math, or read & resolve non-printing **`📌` margin notes** inside a floating Paper-Card overlay (`0 ms`, zero AI calls) — or add blocks directly from the floating paper bar.  
   - **Your words are protected:** any section authored or edited by you is locked to your hand. When the agent suggests revisions to your text, it stages a reviewable **draft proposal** right on the page with **1-click zero-LLM `Accept & PDF`** rather than overwriting your prose.  
   - Export anytime to print-ready **`.pdf`** or clean, editable **`.docx`** for Word and LibreOffice.

4. **Bring Any Model (BYOK) & Calm Editorial Control (*Ivory Shell*, *Regisseur* & *Compaction*):**  
   Coder chrome gives way to a warm Paper & Ink workspace organized by **Courses** (`~/IvoryTower/Courses/`), a lightweight **`Plan · Build · Review`** switch (separating open brainstorming, active drafting, and strict *Lektorat* margin critique), and language-preserving **Editorial Compaction** that keeps English or German threads coherent across long multi-hour sessions — running identically with **any model via BYOK** (local GPUs via `llama.cpp` / `Ollama`, institutional endpoints, or OpenRouter/cloud APIs).

5. **Honest Draft Transparency & Local Editorial Journal (*Morgue*):**  
   Agent-generated documents carry an honest **draft** disclosure (`eu-ai-draft`) until a human explicitly reviews and signs off in **Galley** (`eu-ai-reviewed`). Every course maintains a zero-prompt-token, SHA-256 checksum-chained **Editorial Activity Journal** (`.dsh/morgue/ledger.jsonl`) with pure Redux point-in-time replay (`morgue_audit`) tracking human edits, proposal gates, verified vs. adapted quotes, and exported deliverable hashes.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph Shell["Shell & Desktop Layer (Zero Upstream Fork)"]
        DESK["apps/ivory-desktop (Electron 44 · Update Notifier · EN/DE i18n)<br/>+ dsh-ivory-shell (Paper Theme · Course Shelf · Plane 3 Tower · Tier-1 Reporting)"]
    end

    subgraph Control["Control & Context Pipeline (91%+ KV-Cache Hit)"]
        REG["dsh-regisseur<br/>(Plan · Build · Review · APFS .dsh/* Shield · BM25 Gateway · StudioBrief)"]
        CS["dsh-compaction-studio<br/>(Language-Preserving 7-Section Editorial Checkpoints)"]
    end

    subgraph Craft["Page Workbench & Engraved Vector Figures"]
        GAL["dsh-galley<br/>(Block AST · Human Proposal Gate · Typst Proof · PDF/DOCX Export)"]
        GT["dsh-galley-templates<br/>(teaching-de & academic Blueprints)"]
        PLT["dsh-plates<br/>(Deterministic SVG Timelines, Charts, Flows & Exercises)"]
    end

    subgraph Knowledge["Receipted Research, Local Archive & Craft Memory"]
        WD["dsh-web-discovery<br/>(Serper → browser39 → SearXNG)"]
        WM["dsh-web-missions<br/>(Allowlisted / SSRF-Guarded Crawl & Claim Verifier)"]
        FUN["dsh-fundus<br/>(SQLite FTS5 · .docx/.odt/.pdf Intake · SHA-256 Quote Check)"]
        ECH["dsh-echo<br/>(Opt-in Affirmative Craft Memory · 4-Pin HOT/WARM/COLD · 0 PII)"]
    end

    subgraph Compliance["Editorial Journal & Provenance (0 Prompt Tokens)"]
        MOR["dsh-morgue<br/>(SHA-256 ledger.jsonl · Pure Redux Replay · morgue_audit)"]
    end

    DESK --> REG
    DESK -.-> CS
    WD --> WM --> FUN
    GT -->|"registerTemplate + preflight"| GAL
    FUN -->|"fundus-quotes + stageMedia + insertBlock + registerAssetResolver + registerPassageResolver"| GAL
    PLT -->|"plates-layout + stageMedia + registerAssetResolver"| GAL
    REG <-->|"Compass + Exit Gate + Housekeeper"| GAL
    REG -->|"studio_call_tool"| PLT
    REG -->|"studio_call_tool + admitAttachment"| FUN
    ECH -->|"echo_memory + agent/pre-step tail tip"| REG
    GAL -.->|"tools/result + ivory:galley-action"| MOR
    GAL -.->|"galley_export + annotation-approved"| ECH
    REG -.->|"attachment-admitted + guard-blocked"| MOR
    MOR -->|"morgue_audit (read-only review)"| REG
```

---

## The Monorepo Packages

All `11` runtime Studio modules and `1` shared build-tooling package live together under [`packages/`](./packages) in this repository and publish independently to npm:

| Package | Role in the Studio | Layer | Version |
|---|---|---|---:|
| [`dsh-ivory-shell`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-ivory-shell) | **Studio Desk & Theme:** Zero-fork `preset-studio`, Paper/Desk/Ink palette, reactive Course shelf (`studio_create_course`), Start Desk, UI zoom & silent diagnostic issue reporter | Shell | `0.2.2` |
| [`dsh-regisseur`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-regisseur) | **Editorial Conductor:** `Plan · Build · Review` posture pill & FS/tool guard, APFS-safe `.dsh/*` store shield, BM25 specialist tool gateway, traceable chat-attachment admission, `StudioBrief` & bounded self-repair gate | Control | `0.1.4` |
| [`dsh-compaction-studio`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-compaction-studio) | **Editorial Memory:** Language-preserving (EN/DE) 7-section session compaction retaining active document, source, and figure references | Control | `0.1.1` |
| [`dsh-galley`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-galley) | **Page Workbench (*Setzerei*):** Live human + agent page co-authoring, HiDPI paper zoom, human-edit proposal protection, editable margin notes, header crest slots, human-only `eu-ai-reviewed` sign-off (`eu-ai-draft` agent default), local Typst proofing & per-chat `.pdf`/`.docx` export | Craft | `0.2.11` |
| [`dsh-galley-templates`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-galley-templates) | **Domain Blueprints:** Selectable `teaching-de` (*Arbeitsblatt*, *Verlaufsplan*, *Quellensammlung*) & `academic` (*Seminar Handout*, *Literature Matrix*) packs | Craft | `0.1.0` |
| [`dsh-plates`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-plates) | **Engraved Vector Figures (*Bildtafeln*):** Deterministic print-grade SVGs for timelines (incl. highlighted stations), charts, causal flows, and worksheet exercises | Craft | `0.1.6` |
| [`dsh-fundus`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-fundus) | **Local Source & Media Vault:** SQLite FTS5 + SHA-256 archive over `.docx`/`.odt`/`.pdf`/`.md`/`.wiki`/`.csv`, web-mission imports & images, with verbatim/`adapted` quote verification & media staging | Knowledge | `0.2.0` |
| [`dsh-echo`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-echo) | **Affirmative Craft Memory:** Opt-in cross-session author & course preference recall (`COLD → WARM → HOT` 4-Pin Petri net, built-in `node:sqlite` FTS5, `0` PII, KV-cache-safe tail delta) | Knowledge | `0.1.0` |
| [`dsh-web-missions`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-web-missions) | **Receipted Web Research:** Budgeted, SSRF-guarded local `browser39` crawl store with deterministic citation and number verification (`mission_verify`) | Knowledge | `1.0.0` |
| [`dsh-web-discovery`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-web-discovery) | **Search URL Supply:** `serper.dev` → `browser39` → `searxng` candidate URL discovery companion feeding `dsh-web-missions` | Knowledge | `1.1.0` |
| [`dsh-morgue`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-morgue) | **Editorial Activity Journal (*Redaktionsarchiv*):** Zero-token SHA-256 checksum-chained course log (`ledger.jsonl`), torn-tail auto-recovery, pure Redux action replay (`morgue_audit`), and provenance logs | Compliance | `0.1.0` |
| [`dsh-build-tools`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-build-tools) | **Dual-Face Plugin Bundler:** Shared `ESM` host + `CJS` web-client bundler, hermetic `.mjs` test emitter & artifact byte-diff verifier | Infra | `0.2.0` |

> **External MIT Companion:** The Studio runtime also mounts standalone MIT [`dsh-cache-pilot`](https://github.com/janpauldahlke/dsh-cache-pilot) (`STUDIO_EXTERNAL_PLUGINS`, default `uiMode: 'headless'`) from npm alongside `dsh-compaction-studio` for silent KV-cache warmth metering and smart compaction routing with zero UI clutter on the Paper desk.

---

## Quickstart

### Download Desktop App (`v0.3.0`)

Self-contained installers for **macOS**, **Linux**, and **Windows** are published on [GitHub Releases](https://github.com/janpauldahlke/the-ivory-tower/releases/latest) — no Node.js, Python, or CLI required:

| Platform | Installer | Direct Download |
|---|---|---|
| **macOS** (Apple Silicon M1–M4) | `.dmg` | [IvoryTower-0.3.0-mac-arm64.dmg](https://github.com/janpauldahlke/the-ivory-tower/releases/download/v0.3.0/IvoryTower-0.3.0-mac-arm64.dmg) |
| **Linux** (x86_64) | `.AppImage` (static FUSE3, Ubuntu 24.04+) & `.deb` (Ubuntu/Debian w/ AppArmor) | [IvoryTower-0.3.0-linux-x86_64.AppImage](https://github.com/janpauldahlke/the-ivory-tower/releases/download/v0.3.0/IvoryTower-0.3.0-linux-x86_64.AppImage) · [IvoryTower-0.3.0-linux-amd64.deb](https://github.com/janpauldahlke/the-ivory-tower/releases/download/v0.3.0/IvoryTower-0.3.0-linux-amd64.deb) |
| **Windows** (Windows 10 & 11, x64) | `.exe` | [IvoryTower-0.3.0-win-x64.exe](https://github.com/janpauldahlke/the-ivory-tower/releases/download/v0.3.0/IvoryTower-0.3.0-win-x64.exe) |

Checksums: [SHA256SUMS.txt](https://github.com/janpauldahlke/the-ivory-tower/releases/download/v0.3.0/SHA256SUMS.txt) · Open **Settings → Models** inside the app to connect any cloud API key or local model (`Ollama` / `llama.cpp`).

### Run the Full Studio From This Monorepo

Prerequisites: Node.js `>= 20` (`24+` recommended for `dsh` host), `pnpm` `11+`, and `dsh` (`@deepseek-ai/dsh` `0.2.2-rc.5`) on your `PATH`.

```sh
pnpm install           # install & build all 12 Studio workspace packages
pnpm run ci            # run umbrella tests + build + 11/11 bundle conformance + all 12 hermetic suites
pnpm start             # pack fresh tarballs into ~/.dsh-ivory (zero symlinks) & launch Studio on :3088
```

### Run or Package the Standalone Desktop App (`apps/ivory-desktop`)

[`apps/ivory-desktop`](./apps/ivory-desktop) (`0.3.0`) packages `@deepseek-ai/dsh@0.2.2-rc.5` + all `11` Studio runtime modules (plus headless MIT `dsh-cache-pilot@0.1.1`) into a self-contained zero-fork Electron desktop app (`.dmg` on Apple Silicon macOS, static-FUSE3 `.AppImage` & `.deb` on Linux, and `.exe` NSIS installer on Windows — built across all 3 OSes via [`.github/workflows/build-desktop.yml`](./.github/workflows/build-desktop.yml)):

```sh
pnpm run desktop:stage         # stage hoisted dsh runtime + 11 Studio module tarballs
pnpm run desktop:dev           # launch standalone Electron window directly (~2s)
pnpm run desktop:smoke         # headless 8-module live boot & HTTP verification
pnpm run desktop:e2e           # 5-gate Playwright Electron E2E smoke (<20s; mandatory pre-release gate)
pnpm run desktop:e2e:extended  # 4-journey Sprint 3 & Track C Playwright UI suite (pre-release)
pnpm run desktop:package:linux # build static-FUSE3 IvoryTower-*.AppImage & .deb
```

### Or Install Individual Published Bundles Into Any `dsh` Profile

```sh
dsh plugin --profile web add \
  dsh-ivory-shell \
  dsh-regisseur \
  dsh-compaction-studio \
  dsh-galley \
  dsh-galley-templates \
  dsh-plates \
  dsh-fundus \
  dsh-echo \
  dsh-web-missions \
  dsh-web-discovery \
  dsh-morgue
```

---

## Studio Laws

1. ***Werkzeugkasten*, Never a Slop Factory:** Human-authored sections require explicit proposal approval; primary-source quotes are hash-checked against `Fundus`; and automated repair is capped at **1** bounded step before holding safely in `🔒 Review`.
2. **Domain-Neutral Core, Opinionated Leaf Packs:** Core modules stay strictly English-first and domain-neutral; curriculum or discipline-specific blueprints live in selectable leaf packs (`dsh-galley-templates`).
3. **Provider-Agnostic by Construction:** Zero hard dependency on proprietary cloud APIs or Docker containers — verified across local `llama.cpp` models (`Qwen 3.8`, `Inkling 2 Mini`), fast MoE gateways, and frontier cloud models.
4. **Prompt-Cache Discipline (`91%+` Prefix Hit Rate):** Tool definitions and persona headers stay frozen from Turn 1 (and `dsh-morgue` injects `0` prompt tokens) so local KV caches and cloud prompt caches stay warm across mode shifts and compactions.
5. **Three-Tier Isolation:** Global archive (`~/.ivory-tower/fundus/`), per-Course workspaces (`~/IvoryTower/Courses/<slug>/` — outside macOS TCC/iCloud `~/Documents`), and strict per-chat document pinning so parallel sessions never collide.
6. **Earned Human Sign-Off & Zero PII:** Zero student or personal PII in Studio schemas; agent-authored sheets default to `'eu-ai-draft'` until a human explicitly signs off (`'eu-ai-reviewed'`) in the workbench.
7. **Acyclic Zero-Fork Composition:** Peer leaf modules (`dsh-plates`, `dsh-fundus`, `dsh-galley-templates`, `dsh-morgue`) never import each other — they attach inward to `ctx.galley`, `ctx.regisseur`, and `ctx.ivoryShell`.

---

## TypeScript Seam Contracts (`the-ivory-tower@0.3.0`)

The root npm package `the-ivory-tower` publishes the canonical cross-module Cordis TypeScript contracts (`ctx.galley`, `ctx.fundus`, `ctx.echo`, `ctx.plates`, `ctx.regisseur`, `ctx.ivoryShell`, `ctx.morgue`, `StudioTailToolProvider`), the shared zero-dependency host helpers (`the-ivory-tower/host-kit`), and the frozen `11`-module Studio manifest:

```sh
npm install the-ivory-tower
```

```ts
import {
  STUDIO_ORGANS,
  STUDIO_MODES,
  STUDIO_TOOL_CATEGORIES,
  getStudioOrgan,
  isValidStudioTailToolSchema,
  probeStudioUmbrella,
} from 'the-ivory-tower'

import type {
  GalleyServiceLike,
  FundusServiceLike,
  PlatesServiceLike,
  RegisseurServiceLike,
  IvoryShellServiceLike,
  MorgueServiceLike,
  StudioTailToolProvider,
} from 'the-ivory-tower'
```

---

## License & Commercial Licensing

- **Open-Source License:**  
  **The Ivory Tower** (`the-ivory-tower`, `apps/ivory-desktop`, and all `11` runtime Studio modules) is licensed under the **[GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)](./LICENSE)**.  
  - The standalone build utility [`packages/dsh-build-tools`](./packages/dsh-build-tools) is **MIT**-licensed.
- **Commercial Licenses:**  
  Commercial licenses — for closed-source distribution, proprietary/enterprise white-labeling, hosted institutional deployments without AGPL copyleft obligations, or App Store distribution — are available on request. Contact **Jan Paul Dahlke** at **`jandareal@gmail.com`**.
- **Name & Emblem:**  
  The name **"The Ivory Tower"** and its emblem (`media/tower_2.jpeg`) are not granted by the code license. Third-party forks or redistributions must use a distinct name and must not imply official endorsement.
