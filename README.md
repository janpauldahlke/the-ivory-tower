# The Ivory Tower

> **Umbrella Contracts & Organ Manifest (`v0.1.0`)** — turning **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh` `0.2.2-rc.5`) into a **Document, Research & Visual Co-Authoring Studio** via nine composable, zero-fork Cordis (`dsh-*`) bundles.

- **Source repository:** **[`github.com/janpauldahlke/the-ivory-tower`](https://github.com/janpauldahlke/the-ivory-tower)**

### Monorepo Quickstart

```sh
pnpm install           # install & build all 10 Studio workspace packages
pnpm run test:packages # run all hermetic test & smoke suites (< 2.5s)
pnpm start             # pack fresh tarballs (if changed) into ~/.dsh-ivory & boot Studio on :3088
```

---

## Install & Contract Exports (`the-ivory-tower@0.1.0`)

`the-ivory-tower` publishes the canonical cross-organ Cordis TypeScript seam contracts (`ctx.galley`, `ctx.fundus`, `ctx.plates`, `ctx.regisseur`, `ctx.ivoryShell`, `StudioTailToolProvider`) alongside the frozen 9-organ Studio manifest and closed JSON Schema validator:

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

## Higher Purpose

DeepSeek Harness ships a strong single-agent loop, append-only session log, compaction pipeline, and slot-driven React shell — but out of the box every surface, tool, and compaction prompt assumes a software engineer inside a git repository (`tool-bash`, terminal panes, code diffs, and English code-summary checkpoints).

**The Ivory Tower** replaces coder chrome with calm, deterministic studio organs for structured knowledge work:

1. **Universal Open-Source Studio Core (`dsh` Builders, Academics & Writers):** Nine English-first, MIT-licensed, provider-agnostic (`llama.cpp` local, fast OpenAI-compatible MoE, *and* OpenRouter/cloud) packages for block typesetting (`Typst` + `.docx`), local source/media archives with verbatim quote verification, engraved vector plates, allowlisted web research, editorial compaction, and cache-safe single-agent orchestration.
2. **Domain Packs (*Werkstatt-Studio* for Educators & Seminar Leads):** Composing the 9 core bricks with shell-free `preset-studio` and selectable didactic packs (`dsh-galley-templates`: *Arbeitsblatt + Erwartungshorizont*, *Verlaufsplan*, *Quellensammlung*, *Seminar Handout*, *Literature Matrix*) so educators and researchers can investigate sources, draft, illustrate, critique (*Lektorat*), and export print-ready `.pdf` and `.docx` materials without fighting Word or unverified AI prose.

---

## Seven Non-Negotiable Studio Laws

1. ***Werkzeugkasten*, Never a Slop Factory (Human-Gated Craft):** Human-authored blocks are protected by reviewable proposals (`prop-*`); primary-source quotes are hash- and substring-checked against the local archive (`FUNDUS_QUOTE_DRIFT`); and unresolved preflight errors trigger at most **1** bounded self-repair step before holding the packet safely in `🔒 Review`.
2. **The Two-Layer Law (Domain-Neutral Core, Opinionated Leaf Packs):** Every core `dsh-*` brick stays strictly **English-first and domain-neutral** in schemas, error codes, and architecture. Domain-specific templates (*Arbeitsblatt, Verlaufsplan, Quellensammlung*) live in selectable leaf packs (`dsh-galley-templates`).
3. **Provider-Agnostic by Construction (Verified Across 3 Model Tiers):** Zero hard dependency on cloud SERPs, Docker sidecars, or proprietary APIs. `node:sqlite` FTS5 + pure-TS Okapi BM25 provide a `0 MB` external baseline — verified across local dense (`Qwen3.8-27B` `llama.cpp` GBNF), fast `3B`-active MoE (`Qwen3.6-35B-A3B`), and frontier cloud (`Gemini 4 Carbon`).
4. **KV-Cache Sacredness & Two-Shape GBNF Toolbelt:** Never mutate `systemPrompt` or `tools[]` mid-conversation (`91%+` measured KV-cache hit rate). Core studio tools stay pinned at Token `0` with closed root `parameters` (`additionalProperties: false`) and order-free nested block/patch bags; `dsh-regisseur` enforces fluid postures (`plan | build | review` × `auto | human`) and `.dsh/*` store shields in `0 ms` at `ctx.tools.guard`.
5. **Three-Tier Storage Separation (Zero `<cwd>` or Cross-Chat Collisions):**
   - **Tier 1 (`~/.ivory-tower/fundus/`):** Global Studio Archive (SQLite FTS5 + content-addressed SHA-256 blobs shared across all courses).
   - **Tier 2 (`~/IvoryTower/Courses/<slug>/`):** Course Workspace (`dsh` Workspace entity holding `.dsh/{galley,plates,regisseur}` and `galley-exports/`).
   - **Tier 3 (`sessionId → activePacketId`):** Strict per-session document binding (`.dsh/galley/sessions.json`) so parallel chats in the same course never leak or clobber each other's active document.
6. **Hard Privacy & Copyright Boundary:** Zero student/parent PII in schemas or cloud routes; public fixtures use public-domain, CC-BY, or synthetic material only.
7. **Acyclic Organ Seams & Zero-Fork Harness Composition:** Peer organs (`dsh-plates`, `dsh-fundus`, `dsh-galley-templates`) never import each other — they attach inward to `ctx.galley`, `ctx.regisseur`, and `ctx.ivoryShell` on top of upstream `@deepseek-ai/deepseek-harness`.

---

## Canonical Brick Map (`9/9` Core Bricks)

| Package | Organ | Layer | Version |
|---|---|---|---:|
| [`dsh-ivory-shell`](https://github.com/janpauldahlke/dsh-ivory-shell) | **Studio Surface & Preset:** Zero-fork `preset-studio`, Paper/Desk/Ink tokens, Course switcher, Start Desk, staged-proposals dock & unified Status Bar | Shell | `0.1.2` |
| [`dsh-regisseur`](https://github.com/janpauldahlke/dsh-regisseur) | **Single-Agent Studio Orchestrator:** `Plan · Build · Review` composer pill & `ctx.tools.guard`, `.dsh/*` store shield, sub-ms Okapi BM25 Tail Tool Gateway, `StudioBrief` & `max=1` self-repair exit gate | Control | `0.1.2` |
| [`dsh-compaction-studio`](https://github.com/janpauldahlke/dsh-compaction-studio) | **Editorial Compaction:** Global `llm/stream` compaction overlay preserving conversation language (DE/EN) across 7 structured editorial, source & block sections | Control | `0.1.1` |
| [`dsh-galley`](https://github.com/janpauldahlke/dsh-galley) | ***Setzerei* Workbench:** Block AST, atomic `op: 'batch'`, `pageBreakBefore`, human-block proposal protection, high-salience margin notes, EU AI Act colophon presets, native Typst proof, `.pdf`/`.docx` export & `ctx.galley` | Craft | `0.2.7` |
| [`dsh-galley-templates`](https://github.com/janpauldahlke/dsh-galley-templates) | **Domain Packs & Blueprints:** `teaching-de` & `academic` packs via `ctx.galley.registerTemplate` | Craft | `0.1.0` |
| [`dsh-plates`](https://github.com/janpauldahlke/dsh-plates) | **Engraved Vector Plates (*Bildtafeln*):** Deterministic print-grade SVGs (`timeline`, `chart`, `flow`, `exercise`), `.dsh/plates/` store + GC, Galley layout preflight & `Plates` rightbar board | Craft | `0.1.3` |
| [`dsh-fundus`](https://github.com/janpauldahlke/dsh-fundus) | **Unified Studio Archive:** `node:sqlite` FTS5 + SHA-256 vault over local docs (`.md`, `.txt`, `.wiki`, `.csv`, `.json`), `web-missions` receipts & media; symmetric `quoteSha256` preflight & `Sources & Media` pane | Knowledge | `0.1.5` |
| [`dsh-web-missions`](https://github.com/janpauldahlke/dsh-web-missions) | **Allowlisted Web Crawl:** Budgeted local crawl store & `mission_verify` citation/number checker | Knowledge | `1.0.0` |
| [`dsh-web-discovery`](https://github.com/janpauldahlke/dsh-web-discovery) | **Candidate URL Supply:** `serper.dev` → `browser39` → `searxng` search companion for `dsh-web-missions` | Knowledge | `1.1.0` |
| [`dsh-build-tools`](https://github.com/janpauldahlke/dsh-build-tools) | **Dual-Face Bundler:** `ESM` host + `CJS` `__ModuleLoader__` client bundler, standalone `.mjs` core emitter & plugin verifier | Shared Infra | `0.2.0` |

---

## License

MIT — see [`LICENSE`](./LICENSE).
