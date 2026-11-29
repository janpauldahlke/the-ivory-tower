<p align="center">
  <img src="https://raw.githubusercontent.com/janpauldahlke/the-ivory-tower/main/media/tower_2.jpeg" width="210" alt="The Ivory Tower emblem" />
</p>

<h1 align="center">The Ivory Tower</h1>

<p align="center">
  <strong>A Human + Agent Document, Research &amp; Visual Co-Authoring Studio built on <a href="https://github.com/deepseek-ai/deepseek-harness">DeepSeek Harness</a></strong>
</p>

<p align="center">
  <a href="https://github.com/janpauldahlke/the-ivory-tower/actions/workflows/ci.yml"><img src="https://github.com/janpauldahlke/the-ivory-tower/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/the-ivory-tower"><img src="https://img.shields.io/npm/v/the-ivory-tower?color=3D6B4F&amp;label=npm" alt="npm version" /></a>
</p>

<p align="center">
  <a href="#what-we-do-here">How It Works</a> ·
  <a href="#the-ten-monorepo-packages">Packages</a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#studio-laws">Studio Laws</a> ·
  <a href="#typescript-seam-contracts-the-ivory-tower020">SDK &amp; Contracts</a>
</p>

---

## What We Do Here

Standard AI chat interfaces treat serious writing, teaching, and research like disposable text streams: long threads lose the plot, silently paraphrase primary sources, invent numbers, overwrite paragraphs you carefully phrased yourself, and leave you copy-pasting fragments into Word at the end.

**The Ivory Tower** turns **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh`) — normally a software-engineering harness — into a calm, paper-first **co-authoring studio** without forking a single line of upstream code. Instead of terminals and code diffs, human and agent share a real desk, a verified local library, and a live page workbench:

1. **Receipted Web Research (*Web Missions* & *Discovery*):**  
   When you need fresh facts or literature, the agent runs bounded **Web Missions** rather than opaque one-shot web summaries. Candidate URLs are discovered (`Serper`, local `browser39`, or `SearXNG`), fetched into a local project store, and checked deterministically so every cited source and number on screen actually appears in the retrieved pages before a mission closes.

2. **A Local Library With Cryptographic Quote Provenance (*Fundus*):**  
   Trusted mission pages, chat drag-and-drop uploads, your own folders of **`.docx`, `.odt`, text-layer `.pdf`**, `.md`, `.txt`, `.wiki`, and `.csv` documents, and historical or scientific images are indexed locally in **Fundus** (SQLite full-text search + content-addressed SHA-256 storage, zero external Office binaries). Whenever a primary-source quote is placed onto a document page, its **SHA-256 hash and exact wording** are verified against the archived passage (with explicit `'adapted'` attribution support for simplified excerpts) — catching silent AI paraphrasing or quote drift automatically before you export.

3. **Side-by-Side Co-Authoring That Protects Your Hand (*Galley* & *Plates*):**  
   Beside the conversation sits **Galley** (*Setzerei*), a live page workbench typeset locally at true A4/Letter dimensions via **Typst**, paired with **Plates** (*Bildtafeln*) for crisp, deterministic vector timelines, charts, causal flows, and worksheet exercises.  
   - You can write, reorder sections, insert archive media, or pin margin notes directly on the page in `0 ms` with zero AI calls.  
   - **Your words are protected:** any section authored or edited by you is locked to your hand. When the agent suggests revisions to your text, it stages a reviewable **draft proposal** rather than overwriting your prose.  
   - Export anytime to print-ready **`.pdf`** or clean, editable **`.docx`** for Word and LibreOffice.

4. **Calm Editorial Control on Local GPUs or Cloud Models (*Ivory Shell*, *Regisseur* & *Compaction*):**  
   Coder chrome gives way to a warm Paper & Ink workspace organized by **Courses** (`~/IvoryTower/Courses/`), a lightweight **`Plan · Build · Review`** switch (separating open brainstorming, active drafting, and pure *Lektorat* margin critique), and language-preserving **Editorial Compaction** that keeps English or German threads coherent across long multi-hour sessions — running identically on local models (`llama.cpp`, `Ollama`), institutional proxies, or frontier cloud APIs.

---

## The Eleven Monorepo Packages

All Studio organs and shared build tooling live together under [`packages/`](./packages) in this repository and publish independently to npm:

| Package | Role in the Studio | Layer | Version |
|---|---|---|---:|
| [`dsh-ivory-shell`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-ivory-shell) | **Studio Desk & Theme:** Zero-fork `preset-studio`, Paper/Desk/Ink palette, reactive Course shelf (`studio_create_course`), Start Desk, UI zoom & diagnostic issue reporter | Shell | `0.2.0` |
| [`dsh-regisseur`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-regisseur) | **Editorial Conductor:** `Plan · Build · Review` posture pill & tool guard, `.dsh/*` store shield, BM25 specialist tool gateway, traceable chat-attachment admission, `StudioBrief` & bounded self-repair gate | Control | `0.1.3` |
| [`dsh-compaction-studio`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-compaction-studio) | **Editorial Memory:** Language-preserving (EN/DE) 7-section session compaction retaining active document, source, and figure references | Control | `0.1.1` |
| [`dsh-galley`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-galley) | **Page Workbench (*Setzerei*):** Live human + agent page co-authoring, HiDPI paper zoom, human-edit proposal protection, editable margin notes, header crest slots, EU AI Act footer presets, local Typst proofing & `.pdf`/`.docx` export | Craft | `0.2.8` |
| [`dsh-galley-templates`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-galley-templates) | **Domain Blueprints:** Selectable `teaching-de` (*Arbeitsblatt*, *Verlaufsplan*, *Quellensammlung*) & `academic` (*Seminar Handout*, *Literature Matrix*) packs | Craft | `0.1.0` |
| [`dsh-plates`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-plates) | **Engraved Vector Figures (*Bildtafeln*):** Deterministic print-grade SVGs for timelines (incl. highlighted stations), charts, causal flows, and worksheet exercises | Craft | `0.1.4` |
| [`dsh-fundus`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-fundus) | **Local Source & Media Vault:** SQLite FTS5 + SHA-256 archive over `.docx`/`.odt`/`.pdf`/`.md`/`.wiki`/`.csv`, web-mission imports & images, with verbatim/`adapted` quote verification & media staging | Knowledge | `0.2.0` |
| [`dsh-web-missions`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-web-missions) | **Receipted Web Research:** Budgeted, allowlisted local `browser39` crawl store with deterministic citation and number verification (`mission_verify`) | Knowledge | `1.0.0` |
| [`dsh-web-discovery`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-web-discovery) | **Search URL Supply:** `serper.dev` → `browser39` → `searxng` candidate URL discovery companion feeding `dsh-web-missions` | Knowledge | `1.1.0` |
| [`dsh-morgue`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-morgue) | **Editorial Audit Vault (*Redaktionsarchiv*):** Zero-token SHA-256 hash-chained Studio compliance log (`ledger.jsonl`), pure Redux action replay, `morgue_audit`, and EU AI Act Art. 50 provenance certificates | Compliance | `0.1.0` |
| [`dsh-build-tools`](https://github.com/janpauldahlke/the-ivory-tower/tree/main/packages/dsh-build-tools) | **Dual-Face Plugin Bundler:** Shared `ESM` host + `CJS` web-client bundler, hermetic `.mjs` test emitter & artifact byte-diff verifier | Infra | `0.2.0` |

---

## Quickstart

### Run the Full Studio From This Monorepo

Prerequisites: Node.js `>= 20` (`24+` recommended for `dsh` host), `pnpm` `11+`, and `dsh` (`@deepseek-ai/dsh` `0.2.2-rc.5`) on your `PATH`.

```sh
pnpm install           # install & build all 10 Studio workspace packages
pnpm run ci            # run umbrella tests + build + 9/9 bundle conformance + all 10 hermetic suites
pnpm start             # pack fresh tarballs into ~/.dsh-ivory (zero symlinks) & launch Studio on :3088
```

### Run or Package the Standalone Desktop App (`apps/ivory-desktop`)

[`apps/ivory-desktop`](./apps/ivory-desktop) packages `@deepseek-ai/dsh@0.2.2-rc.5` + all 9 Studio runtime bricks into a self-contained zero-fork Electron desktop app (`.AppImage` on Linux, `.dmg` on Apple Silicon macOS, `.exe` on Windows — zero local Node, Python, or CLI required for end users):

```sh
pnpm run desktop:stage         # stage hoisted dsh runtime + Studio brick tarballs
pnpm run desktop:dev           # launch standalone Electron window directly (~2s)
pnpm run desktop:smoke         # headless 5-organ live boot & HTTP verification
pnpm run desktop:package:linux # build self-contained IvoryTower-*.AppImage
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
  dsh-web-missions \
  dsh-web-discovery
```

---

## Studio Laws

1. ***Werkzeugkasten*, Never a Slop Factory:** Human-authored sections require explicit proposal approval; primary-source quotes are hash-checked against `Fundus`; and automated repair is capped at **1** bounded step before holding safely in `🔒 Review`.
2. **Domain-Neutral Core, Opinionated Leaf Packs:** Core organs stay strictly English-first and domain-neutral; curriculum or discipline-specific blueprints live in selectable leaf packs (`dsh-galley-templates`).
3. **Provider-Agnostic by Construction:** Zero hard dependency on proprietary cloud APIs or Docker containers — verified across local `llama.cpp` dense models, fast MoE gateways, and frontier cloud models.
4. **Prompt-Cache Discipline (`91%+` Prefix Hit Rate):** Tool definitions and persona headers stay frozen from Turn 1 so local KV caches and cloud prompt caches stay warm across mode shifts and compactions.
5. **Three-Tier Isolation:** Global archive (`~/.ivory-tower/fundus/`), per-Course workspaces (`~/IvoryTower/Courses/<slug>/`), and strict per-chat document pinning so parallel sessions never collide.
6. **Privacy & Clean Provenance:** Zero student or personal PII in Studio schemas; explicit opt-in EU AI Act footer colophon presets on exported documents.
7. **Acyclic Zero-Fork Composition:** Peer organs (`dsh-plates`, `dsh-fundus`, `dsh-galley-templates`) never import each other — they attach inward to `ctx.galley`, `ctx.regisseur`, and `ctx.ivoryShell`.

---

## TypeScript Seam Contracts (`the-ivory-tower@0.2.0`)

The root npm package `the-ivory-tower` publishes the canonical cross-organ Cordis TypeScript contracts (`ctx.galley`, `ctx.fundus`, `ctx.plates`, `ctx.regisseur`, `ctx.ivoryShell`, `StudioTailToolProvider`) alongside the frozen 9-organ Studio manifest:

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
  StudioTailToolProvider,
} from 'the-ivory-tower'
```

---

## License

MIT — see [`LICENSE`](./LICENSE).
