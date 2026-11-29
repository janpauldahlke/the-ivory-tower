# The Ivory Tower — Studio Workflow & Monorepo House Rules

Canonical workflow rules for all `packages/dsh-*` organs inside `the-ivory-tower`. Pair with [`/AGENTS.md`](../../AGENTS.md) and [`DSH_PLUGIN_CONTRACT.md`](./DSH_PLUGIN_CONTRACT.md).

---

## 1. Architectural Invariants (The Ivory Tower Laws)

1. **English-First, Domain-Neutral Core (Two-Layer Law):**
   - Core organs (`dsh-galley`, `dsh-fundus`, `dsh-regisseur`, `dsh-plates`, `dsh-ivory-shell`, `dsh-compaction-studio`, `dsh-web-missions`, `dsh-web-discovery`) use clean English UI chrome, tool names, and error codes, and stay provider-agnostic (`llama.cpp` local GBNF, fast MoE, *and* OpenRouter/cloud).
   - Domain-specific didactic blueprints (*Arbeitsblatt*, *Verlaufsplan*, *Quellensammlung*) belong strictly in selectable leaf packs (`dsh-galley-templates`).
2. **Acyclic Organ Seams:**
   - Peer organs (`dsh-plates`, `dsh-fundus`, `dsh-galley-templates`) **never** import each other. They attach inward via optional `ctx.inject(['galley'], ...)` / `ctx.inject(['regisseur'], ...)` / `ctx.inject(['ivoryShell'], ...)`.
3. **KV-Cache Sacredness (`91%+` Prefix Hit Rate):**
   - Never mutate `systemPrompt` or `tools[]` mid-conversation. Dynamic context rides `agent/pre-step` tail deltas (`0` messages spliced when state is unchanged).
4. **Hermetic Testability (`node --test` in `< 500 ms`):**
   - Core engines (stores, SQLite FTS5, parsers, SVG compilers, HTTP dispatchers) compile as standalone `.mjs` modules in `build.mjs` (`modules: [...]`) with **zero `@deepseek-ai/*` runtime imports** so `pnpm --filter <pkg> test` runs in `< 500 ms` under plain `node --test` with real stores/compilers.
5. **Tarball & `lib/` Discipline:**
   - `packages/<pkg>/lib/` is tracked in git so git/tarball installs work cleanly, while hidden from Cursor search via `.cursorignore`.
   - Always rebuild (`pnpm --filter <pkg> run build`) before committing `src/` changes so `lib/` stays byte-synced with `src/`.
   - Always pack workspace packages via **`pnpm pack`** (rewrites `"dsh-build-tools": "workspace:*"` → concrete version inside `.tgz`).

---

## 2. Three-Engine Division of Labor & Telemetry

- **Lane 1 — Frontier (`Carbon`):** Freezes cross-organ contracts (`lib/index.d.ts` / `src/shared/types.ts`), designs tricky Cordis/UI-slot seams, authors scoped task briefs, and runs adversarial `git diff` reviews. **Decides and reviews; never loops on mechanical debugging.**
- **Lane 2 — `Cursor Auto`:** Scoped single-package TypeScript implementation + fast `pnpm --filter <pkg> test` inner loops inside path-fenced `.cursor/rules/<pkg>.mdc`.
- **Lane 3 — Local `Qwen3.8-27B` / `Qwen3.6-35B-A3B`:** Self-contained pure-Node modules, SVG/fixture generation, and live `:3088` / `:3090` tool dogfooding. Batch parallel reads/searches in single steps!
- **Record Telemetry After Every Landed Slice (Run from Monorepo Root):**
  ```sh
  node studio-kit/metrics/log-slice.mjs \
    --brick <pkg-name> --slice <slice-id> --engine <carbon|cursor-auto|qwen38-local> \
    --wall-min <N> --tests <INCREMENTAL_NEW_TESTS> --usd <0.00> --notes '...'
  ```
