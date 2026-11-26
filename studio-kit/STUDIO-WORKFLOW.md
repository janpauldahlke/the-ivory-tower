# The Ivory Tower — Studio Workflow & House Rules

Canonical operating rules symlinked into every `~/dev/dsh-*` Studio brick (`agent/STUDIO-WORKFLOW.md`).

---

## 1. Hard Scope & Anti-Token-Waste Rules (READ FIRST)
1. **NO SIBLING GREPPING (`../` IS OFF-LIMITS):**
   - **NEVER** run `rg`, `grep`, `find`, or `read` across `../dsh-*` or `../deepseek-harness` unless the operator explicitly instructs you to inspect an external repo.
   - All required `dsh` / Cordis / `dsh-build-tools` contracts live right next to this file in **`agent/DSH_PLUGIN_CONTRACT.md`**. Read that single file once instead of burning 30k tokens trawling sibling directories.
2. **Sacred Operator Ports:**
   - **NEVER** run `pkill dsh` or `pkill node`.
   - **NEVER** stop, restart, or probe-flood primary ports **`:3080`** (`dsh web`), **`:8080`** (`llama-server`), or **`:11434`** (`ollama`).
   - Isolated integration checks run exclusively on **`:3090`** (`./agent/scripts/boot-3090.sh`), killing only the exact child PID spawned.
3. **Never `git push` or `npm publish` autonomously** unless the operator explicitly orders it in that turn.
4. **Git & Tarball Hygiene:**
   - `lib/` IS tracked in git so git/tarball installs work cleanly.
   - `AGENTS.md`, `agent/`, `.dsh/`, `STATUS.md`, and `.env*` MUST remain gitignored and excluded from `package.json` `"files"`.

---

## 2. Architectural Invariants (The Ivory Tower Laws)
1. **English-First, Domain-Neutral Core (Two-Layer Law):**
   - Core plugins (`dsh-galley`, `dsh-fundus`, `dsh-regisseur`, `dsh-almanac`, `dsh-plates`, `dsh-ivory-shell`, `dsh-compaction-studio`) use clean English UI chrome, tool names, and error codes, and stay provider-agnostic (`llama.cpp` local *and* OpenRouter/cloud).
   - German school/didactic templates, *Operatoren*, and holiday tables belong in selectable packs/data modules (`dsh-galley-templates`, state holiday data).
2. **KV-Cache Sacredness:**
   - Never mutate `systemPrompt` or `tools[]` mid-conversation. Dynamic context rides `agent/pre-step` tail deltas (`0` messages spliced when state is unchanged).
3. **Hermetic Testability (`node --test`):**
   - Core engines (stores, SQLite FTS5, parsers, holiday math, SVG generators, HTTP dispatchers) MUST compile as standalone `.mjs` modules in `build.mjs` (`modules: [...]`) with **zero `@deepseek-ai/*` runtime imports** so `npm test` runs in `< 500 ms` under plain `node --test` with real stores/compilers (never fake mocks).

---

## 3. Three-Engine Division of Labor & Tech-Talk Telemetry
- **Lane 1 — Frontier (`Carbon`):** Freezes `src/shared/types.ts`, wires tricky `dsh` Cordis/UI-slot seams, writes concise task briefs (`agent/tasks/<slice>.md`), and runs adversarial `git diff` + `:3090` reviews.
- **Lane 2 — `Cursor Auto`:** Multi-file TypeScript modules + fast `npm test` inner loops against frozen `types.ts`.
- **Lane 3 — Local `Qwen3.8-27B`:** Self-contained pure-Node modules (`serper`, calendar math, SVG plates, fixtures) + live `:3090` tool dogfooding. Batch parallel reads/searches in single steps!
- **Log Completed Slices:** After a milestone commits cleanly, record telemetry via:
  ```bash
  node ../the-ivory-tower/studio-kit/metrics/log-slice.mjs \
    --brick <pkg-name> --slice <m1> --engine <carbon|cursor-auto|qwen38-local> \
    --wall-min <N> --tests <N> --usd <0.00> --notes "..."
  ```
