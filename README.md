# The Ivory Tower

Umbrella architecture, shared contracts (`studio-kit/`), cross-model review ledgers (`reviews/`), and single backlog (`BACKLOG.md`) for turning **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh` `0.2.2-rc.5`) into a **Document, Research & Visual Co-Authoring Studio** — built as composable, out-of-tree Cordis (`dsh-*`) leaf bundles rather than a monolith or premature fork.

- **Shipped system topology, protocol edges & storage layout:** **[`ARCHITECTURE.md`](./ARCHITECTURE.md)**
- **Active Wave-2.5 polish, `v0.2` hygiene & postponed leaves:** **[`BACKLOG.md`](./BACKLOG.md)**
- **Shared build/plugin contracts & launchers (`:3090` / `:3088`):** **[`studio-kit/`](./studio-kit/)**
- **Forensic audits & live multi-model dogfood ledgers:** **[`reviews/`](./reviews/)**

---

## Higher Purpose

DeepSeek Harness ships a strong single-agent loop, append-only session log, compaction pipeline, and slot-driven React shell — but out of the box every surface, tool, and compaction prompt assumes a software engineer inside a git repository (`tool-bash`, terminal panes, code diffs, and English code-summary checkpoints).

**The Ivory Tower** replaces coder chrome with calm, deterministic studio organs for structured knowledge work:

1. **Universal Open-Source Studio Core (Audience #1 — `dsh` Builders, Academics & Writers):** Nine English-first, MIT-licensed, provider-agnostic (`llama.cpp` local, `akqui-litellm` MoE, *and* OpenRouter/cloud) packages for block typesetting (`Typst` + `.docx`), local source/media archives with verbatim quote verification, engraved vector plates, allowlisted web research, editorial compaction, and cache-safe single-agent orchestration.
2. **Domain Packs & Calling Shot #1 (*Werkstatt-Studio* for German *Gymnasium* / *Gesamtschule* Teachers):** Composing the 9 core bricks with shell-free `preset-studio` and selectable didactic packs (`dsh-galley-templates`: *Arbeitsblatt + Erwartungshorizont*, *Verlaufsplan*, *Quellensammlung*) so a teacher can research, draft, illustrate, critique (*Lektorat*), and export print-ready `.pdf` and `.docx` materials without fighting Word or drowning in unverified AI prose. *(Calendar/timetable unit planning via `dsh-almanac` is intentionally postponed as an optional `v0.3+` leaf so core document, archive, and figure craft stays razor-sharp first.)*

---

## Seven Non-Negotiable Studio Laws

1. ***Werkzeugkasten*, Never a Slop Factory (Human-Gated Craft):** Human-authored blocks are protected by reviewable proposals (`prop-*`); primary-source quotes are hash- and substring-checked against the local archive (`FUNDUS_QUOTE_DRIFT`); and unresolved preflight errors trigger at most **1** bounded self-repair step before holding the packet safely in `🔒 Review`.
2. **The Two-Layer Law (Domain-Neutral Core, Opinionated Leaf Packs):** Every core `dsh-*` brick stays strictly **English-first and domain-neutral** in schemas, error codes, and architecture. German school/didactic templates (*Arbeitsblatt, Verlaufsplan, Quellensammlung*) live in selectable leaf packs (`dsh-galley-templates`).
3. **Provider-Agnostic by Construction (Proven Across 3 Model Tiers):** Zero hard dependency on cloud SERPs, Docker sidecars, or proprietary APIs. `node:sqlite` FTS5 + pure-TS Okapi BM25 provide the `0 MB` baseline — verified live across local dense (`Qwen3.8-27B`), fast `3B`-active MoE (`Qwen3.6-35B-A3B` @ `175 tok/s`), and frontier cloud (`Gemini 4 Carbon` via OpenRouter).
4. **KV-Cache Sacredness & Static Toolbelt:** Never mutate `systemPrompt` or `tools[]` mid-conversation (`91.3%+` measured KV-cache hit rate). Core studio tools stay pinned at Token `0`; `dsh-regisseur` enforces fluid postures (`plan | build | review` × `auto | human`) and `.dsh/*` store shields in `0 ms` at `ctx.tools.guard`, splices `0` messages when `(mode, briefRev)` is unchanged, and dispatches long-tail capabilities (`plates_*`, `fundus_*`) via `studio_find_tool` + plain-object `studio_call_tool`.
5. **Three-Tier Storage Separation (Zero `<cwd>` or Cross-Chat Collisions):**
   - **Tier 1 (`~/.ivory-tower/fundus/`):** Global Studio Archive (SQLite FTS5 + content-addressed SHA-256 blobs shared across all courses).
   - **Tier 2 (`~/IvoryTower/Courses/<slug>/`):** Course Workspace (`dsh` Workspace entity, e.g. `Geschichte - 9b`, holding `.dsh/{galley,plates,regisseur}` and `galley-exports/`).
   - **Tier 3 (`sessionId → activePacketId`):** Strict per-session document binding (`.dsh/galley/sessions.json`) so parallel chats in the same course never leak or clobber each other's active document.
6. **Hard Privacy & Copyright Boundary:** Zero student/parent PII (*Klassenlisten*, grades, contacts — `§ 30 SchulG SH`) in schemas or cloud routes. Zero copyrighted textbook scans (`§ 60a UrhG`) in git — public fixtures use public-domain / CC-BY / synthetic material only.
7. **Zero-Drift Studio Kit & Deferred Fork:** Every brick symlinks `agent/` contracts to `the-ivory-tower/studio-kit/` (forbidding wasteful `../` sibling grepping during normal lane work). Ride `dsh`'s native bundle + UI-slot engine (`dsh-ivory-shell`) without forking upstream `deepseek-harness`.

---

## Canonical Brick Map (`9/9` Core Bricks Shipped · `1` Optional Leaf Postponed)

| Package / Repo | Organ (*Fachlichkeit*) | Primary Lane | Status |
|---|---|---|---|
| [`dsh-build-tools`](https://github.com/janpauldahlke/dsh-build-tools) | Dual-face (`ESM` host + `CJS` `__ModuleLoader__` client) bundler, standalone `.mjs` core emitter & byte-diff verifier | Shared infra | **npm `0.2.0`** |
| [`dsh-local-long-horizon`](https://github.com/janpauldahlke/dsh-local-long-horizon) + [`dsh-memento`](https://github.com/janpauldahlke/dsh-memento) | Host-owned multi-step coder task board & bounded human-curated memory (coder forge `:3080`) | Shared infra | **Shipped** |
| **[`dsh-galley`](https://github.com/janpauldahlke/dsh-galley)** | ***Setzerei* Workbench:** Block AST, atomic `op: 'batch'`, human-block proposal protection (`🔓 Auto / 🔒 Review`), *Randnotizen*, `dependsOn` staleness, `SourceProvenance`, `media-below` figures, direct-manipulation paper hit-bands, opt-in colophon, native Typst proof, `.pdf`/`.docx`/`.typ`/`.tex`/`.md` export (`2×` Resvg SVG→PNG in Word), `ctx.galley` (`runPreflight`, `stageMedia`) | Frontier + Auto | **Shipped (`0.2.5`, `0.2.6` CR active)** |
| **[`dsh-galley-templates`](https://github.com/janpauldahlke/dsh-galley-templates)** | **Domain Packs & Blueprints:** `teaching-de` (*Arbeitsblatt + Erwartungshorizont*, *Verlaufsplan*, *Quellensammlung*) & `academic` packs via `ctx.galley.registerTemplate` | Local + Frontier | **npm `0.1.0`** |
| **[`dsh-web-discovery`](https://github.com/janpauldahlke/dsh-web-discovery)** + **[`dsh-web-missions`](https://github.com/janpauldahlke/dsh-web-missions)** | **External Research (Sole Web Stack):** `serper.dev` → `browser39` → `searxng` candidate supply + budgeted, allowlisted crawl store & `mission_verify` claim/number checker | Local Qwen + Frontier | **npm `1.1.0` / `1.0.0`** |
| **[`dsh-ivory-shell`](https://github.com/janpauldahlke/dsh-ivory-shell)** | **Studio Surface & Preset:** Zero-fork `preset-studio` stripping coder/bash/terminal/cloud-SERP UI, Paper/Desk/Ink tokens, Course switcher, Start Desk, staged-proposals dock & status bar | Frontier (`Carbon`) | **Shipped (`0.1.0`, `0.1.1` CR active)** |
| **[`dsh-compaction-studio`](https://github.com/janpauldahlke/dsh-compaction-studio)** | **Editorial Compaction:** Global `llm/stream` compaction overlay preserving conversation language (DE/EN) across 7 structured editorial, source & `b1…` block sections | Frontier + Auto | **Shipped (`0.1.1`)** |
| **[`dsh-fundus`](https://github.com/janpauldahlke/dsh-fundus)** | **Unified Studio Archive:** `node:sqlite` FTS5 + compound substring recall over local docs/folders, `web-missions` receipts, and tagged media; tri-state `quoteSha256` Galley preflight; `Sources & Media` rightbar pane | Cursor Auto + Frontier | **Shipped (`0.1.3`, `0.1.4` CR active)** |
| **[`dsh-plates`](https://github.com/janpauldahlke/dsh-plates)** | **Engraved Vector Plates (*Bildtafeln*):** Deterministic print-grade SVGs (`timeline`, `chart`, `flow`, `exercise` matching/sequence/Venn/word-bank), `.dsh/plates/` store + `dryRun` GC, Galley layout preflight & `Plates` rightbar board | Cursor Auto + Frontier | **Shipped (`0.1.1`, `0.1.2` CR active)** |
| **[`dsh-regisseur`](https://github.com/janpauldahlke/dsh-regisseur)** | **Single-Agent Studio Orchestrator:** `Plan · Build · Review` (`Auto` / `🔒`) composer pill & `ctx.tools.guard`, `.dsh/*` store shield, sub-ms Okapi BM25 Tail Tool Gateway (`studio_find_tool` + plain-`args` `studio_call_tool`), compaction-proof `StudioBrief` (`30`-session LRU), KV-safe compass & `max=1` self-repair exit gate | Frontier (`Carbon`) | **npm `0.1.0` (`0.1.1` CR active)** |
| [`dsh-almanac`](https://github.com/janpauldahlke/dsh-almanac) | ***Sekretariat* Optional Leaf (Zero-PII):** Curriculum Unit Spine (`Reihe.json`) & holiday/timetable slot shifter | Parked (`M0` `0.0.1`) | **Postponed (`v0.3+`)** |

---

## Multi-Engine Workflow & Measured Telemetry (`studio-kit/`)

Work splits across engines to maximize architectural rigor while keeping cloud spend lean (`$117.90 / $200.00` reserve used across all 9 core bricks + external audit + 9-session live dogfood, **`91.3%+` KV-cache hit rate**):
- **Lane 1 — Frontier (`Carbon`):** Freezes `STUDIO_CONTRACTS.d.ts` & `SPEC.md`, builds tricky `dsh` Cordis/slot/hook seams (`ivory-shell`, `regisseur`, `galley`), curates cross-model dogfood reviews, and runs adversarial `git diff` + `:3090`/`:3088` gates.
- **Lane 2 — `Cursor Auto` (`$0` marginal):** Multi-file TypeScript implementations + fast `< 150 ms` `node --test` loops against frozen specs (`fundus`, `plates`, mechanical CRs).
- **Lane 3 — Local `Qwen3.8-27B` (`:8080`) & `Qwen3.6-35B-A3B` (`175 tok/s`, `$0.00`):** Self-contained Node modules + realistic end-to-end `:3088` Studio dogfooding with structured self-reported tool friction reports.
- **Telemetry CLI (`metrics/ledger.jsonl`):**
  ```sh
  node studio-kit/metrics/log-slice.mjs --summary
  ```

## License

MIT — see [`LICENSE`](./LICENSE).
