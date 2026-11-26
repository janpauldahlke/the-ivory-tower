# The Ivory Tower

Umbrella architecture, shared blueprint (`studio-kit/`), and roadmap for turning **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh`) into a **Document, Research & Curriculum Co-Authoring Studio** — built as composable, out-of-tree Cordis (`dsh-*`) leaf bundles rather than a monolith or premature fork.

Detailed system diagrams, Cordis service seams, storage topology, and lifecycle rules live in **[`ARCHITECTURE.md`](./ARCHITECTURE.md)**. Shared agent house rules, contracts, and the brick scaffolder live in **[`studio-kit/`](./studio-kit/)**.

---

## Higher Purpose

DeepSeek Harness ships a battle-tested single-agent loop, session log, compaction pipeline, and slot-driven React shell — but out of the box every surface, tool, and compaction prompt assumes a software engineer inside a git repository (`tool-bash`, `tool-fs`, terminal panes, and English code-summary checkpoints).

**The Ivory Tower** replaces coder chrome with calm, deterministic studio organs for structured knowledge work:

1. **Universal Open-Source Studio Bricks (Audience #1 — `dsh` Builders, Academics & Writers):** English-first, MIT-licensed, provider-agnostic (`llama.cpp` local *or* OpenRouter/cloud) packages for block typesetting (`Typst` + `.docx`), local source/media archives, provenance-verified quoting, engraved vector plates, and cache-safe single-agent orchestration.
2. **Domain Packs & Calling Shot #1 (*Werkstatt-Studio* for German *Gymnasium* Teachers):** Composing those bricks with shell-free presets, *Lehrplan / Operatoren* packs (`dsh-galley-templates`), and holiday-aware unit planning (`dsh-almanac`) so a teacher can research, plan, typeset, critique, and export house-style `.pdf` and `.docx` materials without fighting Word or drowning in AI slop.

---

## Seven Non-Negotiable Studio Laws

1. ***Werkzeugkasten*, Never a Slop Factory ("Spine Deep, Drafts Staged"):** Overnight autonomous runs plan the full 10–14 session Unit Spine, calendar slots, and vetted `SourcePassage` pack, but draft full worksheets **only for Sessions 1–2** (staged in `🔒 Review`). Human craft leads; tedious legwork runs overnight.
2. **The Two-Layer Law (Domain-Neutral Core, Opinionated Leaf Packs):** Every core `dsh-*` brick stays strictly **English-first and domain-neutral**. German school/didactic schemas (*Arbeitsblatt, Verlaufsplan, Operatoren AFB I–III, Ferienordnung SH*) and public *Muster-Mappen* live exclusively in selectable leaf packs (`dsh-galley-templates`, reference packs).
3. **Provider-Agnostic by Construction:** Never assume dual local GPUs or Docker sidecars. SQLite FTS5/BM25 is the `0 MB` baseline for search and tool discovery; local/cloud vector embeddings (`nomic-embed` / Qdrant / OpenRouter) and VLMs are optional accelerators.
4. **KV-Cache Sacredness & Prime-11/13 Toolbelt:** Never mutate `systemPrompt` or `tools[]` mid-conversation. Keep **11 (or 13) prime core tools** pinned in the header, enforce Gear permissions at `tools/pre-execute` (`ctx.tools.guard`), and expose all long-tail studio capabilities behind a `0 ms` **BM25 Tail Gateway** (`studio_find_tool` + `studio_call_tool`).
5. **Three-Tier Storage Separation (Kill `<cwd>` Collisions):**
   - **Tier 1 (`~/.ivory-tower/fundus/`):** Global Studio Archive (documents, verbatim source passages, tagged media, mission receipts).
   - **Tier 2 (`~/IvoryTower/Courses/<slug>/`):** Course / Project Workspace (`dsh` Workspace entity, e.g. `Geschichte 9b`).
   - **Tier 3 (`sessionId → activePacketId`):** Session-bound active workbench pointer so parallel chats in one course never clobber each other.
6. **Hard Privacy & Copyright Boundary:** Zero student/parent PII (*Klassenlisten*, grades, contacts — `§ 30 SchulG SH`) in *Secretariat* or near external LLM/compaction routes. Zero textbook scans (`§ 60a UrhG`) in git — public packs use synthetic + public-domain / CC-BY (`bpb`, `Destatis`, statutes) material only.
7. **Zero-Drift Studio Kit & Deferred Fork:** Every brick symlinks `agent/` orientation to `the-ivory-tower/studio-kit/` (forbidding wasteful `../` sibling repo greps). Ride `dsh`'s native bundle + UI-slot engine (`dsh-ivory-shell`) now; fork `dsh` core only when multi-user ACLs and hard data-egress locks demand it.

---

## Canonical Brick Map (npm & GitHub Verified)

| Package / Repo | Organ (*Fachlichkeit*) | Parallel Worker Lane | Status |
|---|---|---|---|
| [`dsh-build-tools`](https://github.com/janpauldahlke/dsh-build-tools) | Dual-face (`ESM` host + `CJS` `__ModuleLoader__` client) bundler & byte-diff verifier | Shared infra | **npm `0.2.0`** |
| [`dsh-local-long-horizon`](https://github.com/janpauldahlke/dsh-local-long-horizon) + [`dsh-memento`](https://github.com/janpauldahlke/dsh-memento) | Host-owned multi-step task status board & bounded human-curated memory | Shared infra | **Shipped** |
| **[`dsh-galley`](https://github.com/janpauldahlke/dsh-galley)** | ***Setzerei* Workbench:** Block AST, proposals (`🔓 Auto / 🔒 Review`), *Randnotizen*, `dependsOn` staleness, `SourceProvenance`, per-session `sessions.json`, native Typst proof, `.pdf`/`.docx`/`.typ`/`.tex`/`.md` export, `ctx.galley` service | Frontier + Local | **npm `0.1.0` (`0.2.1` landing)** |
| **[`dsh-galley-templates`](https://github.com/janpauldahlke/dsh-galley-templates)** | **Domain Packs & Gold Exemplars:** `teaching-de` (*Arbeitsblatt, Verlaufsplan, Quellensammlung*) & `academic` packs + vetted *Muster-Mappen* via `ctx.galley` | Local + Frontier review | **npm `0.1.0`** |
| **[`dsh-web-discovery`](https://github.com/janpauldahlke/dsh-web-discovery)** + [`dsh-web-missions`](https://github.com/janpauldahlke/dsh-web-missions) | **External Research:** `serper.dev` (`gl=de, hl=de`) → `browser39` → `searxng` URL supply + budgeted, allowlisted research receipts | **Lane 3 (Local Qwen)** | **npm `1.0.0` (`serper` next)** |
| **[`dsh-ivory-shell`](https://github.com/janpauldahlke/dsh-ivory-shell)** | **Studio Surface:** `dsh --profile ivory` bundle stripping coder/bash/terminal UI, custom brand & Studio Start Desk via `ctx.slots` | **Lane 1 (Carbon)** | **Scaffolded (`0.0.1`, npm free)** |
| **[`dsh-compaction-studio`](https://github.com/janpauldahlke/dsh-compaction-studio)** | **Editorial Compaction:** Replaces English coder compaction with language-preserving (DE/EN) editorial, source & Mappe checkpoints | **Lane 1 (Carbon)** | **Scaffolded (`0.0.1`, npm free)** |
| **[`dsh-fundus`](https://github.com/janpauldahlke/dsh-fundus)** | **Unified Studio Archive:** `node:sqlite` FTS5 + optional Vector index over local docs, `web-missions` receipts, **upload media categorizer/tagger**, verbatim `SourcePassage` quote hashes, and deterministic `DOCX/MD → Galley` intake | **Lane 2 (Cursor Auto)** | **Scaffolded (`0.0.1`, npm free)** |
| **[`dsh-regisseur`](https://github.com/janpauldahlke/dsh-regisseur)** | **Single-Agent Hook Orchestrator:** Cache-safe Functional Gears (*Sprechstunde / Recherche / Werkstatt / Lektorat*) + Subject Lenses, tail `agent/pre-step` compass, `agent/turn-stopping` quality gates, BM25 Tail Tool Gateway, strict `anyOf` schema compiler | **Lane 1 + Lane 2** | **Scaffolded (`0.0.1`, npm free)** |
| **[`dsh-almanac`](https://github.com/janpauldahlke/dsh-almanac)** | ***Sekretariat* (Zero-PII):** *Unterrichtsreihe* / Unit Spine (`Reihe.json`) + ICS/holiday/timetable slot mapper (*Stoffverteilungsplan*) linked to `dsh-galley` Mappen | **Lane 3 (Local Qwen)** | **Scaffolded (`0.0.1`, npm free)** |
| **[`dsh-plates`](https://github.com/janpauldahlke/dsh-plates)** | **Engraved Vector Plates (*Bildtafeln*):** Declarative specs (timelines, charts, schemas, matching/cloze boxes) → print-grade vector SVGs into `dsh-galley` media slots | **Lane 3 (Local Qwen)** | **Scaffolded (`0.0.1`, npm free)** |

---

## Multi-Engine Workflow & Telemetry (`studio-kit/`)

To build all 8+ studio packages within a lean **$200 OpenRouter reserve**, work splits across three engines without sibling-grep token waste:
- **Carbon (Architect & Gatekeeper):** Freezes `src/shared/types.ts`, writes Cordis/`dsh` slot & hook seams (`ivory-shell`, `compaction-studio`, `regisseur`), and performs adversarial `git diff` + `:3090` reviews.
- **Cursor Auto (Day-Shift Welder, $0 marginal):** Implements multi-file TypeScript modules (`dsh-fundus`, BM25 gateway) against frozen `types.ts`.
- **Local `Qwen3.8-27B` (`UD-Q4_K_XL + DFlash2`, $0.00):** Builds pure-Node hermetic modules (`serper` adapter, `dsh-almanac` calendar math, `dsh-plates` SVG renderers) and live-dogfoods every brick on `:3090`.
- **Engineering Telemetry (`metrics/ledger.jsonl`):** Log each slice via `node studio-kit/metrics/log-slice.mjs` to track `engine`, `wall_min`, `turns`, `steps`, `tok_s`, `est_usd`, `tests_added`, and `review_defects_found`.

## License

MIT — see [`LICENSE`](./LICENSE).
