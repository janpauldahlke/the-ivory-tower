# The Ivory Tower — Monorepo Agent Operating Rules (`AGENTS.md`)

## 0. Hard Context-Containment Fence (READ FIRST — DO NOT DROWN IN TOKENS)
1. **SCOPE EVERY SEARCH TO YOUR TARGET PACKAGE:**
   - **NEVER** run repo-wide `glob("**/*")` or unscoped `grep` at the monorepo root.
   - Always pass `path: "packages/<target-brick>"` to `glob`, `grep`, and `read`.
   - Do **NOT** trawl sibling `packages/*/src/` or `../deepseek-harness` unless the operator explicitly assigns a cross-package contract task.
2. **READ THE SINGLE CONTRACT DOC, NOT SIBLING CODE:**
   - Upstream `dsh` (`0.2.2-rc.5`) Cordis, tool schema, GBNF, waterfall, HTTP, and UI-slot rules: [`docs/agent/DSH_PLUGIN_CONTRACT.md`](./docs/agent/DSH_PLUGIN_CONTRACT.md)
   - Studio workflow, Two-Layer Law, KV-cache & hermetic test rules: [`docs/agent/STUDIO-WORKFLOW.md`](./docs/agent/STUDIO-WORKFLOW.md)
   - Cross-organ TypeScript seam contracts: [`lib/index.d.ts`](./lib/index.d.ts) (mirrored in [`docs/agent/STUDIO_CONTRACTS.d.ts`](./docs/agent/STUDIO_CONTRACTS.d.ts))
3. **HISTORICAL QUARANTINE (`DO NOT READ`):**
   - **NEVER** read `archive/`, `reviews/`, or `migration/baseline/` during feature/bug work — they are frozen historical artifacts superseded by shipped code and [`ARCHITECTURE.md`](./ARCHITECTURE.md).
   - **NEVER** grep inside `packages/*/lib/` (compiled bundles + sourcemaps tracked for git/tarball parity).

## 1. Sacred Ports, Processes & Release Bans
- **Sacred Ports:** **NEVER** stop, restart, or probe-flood **`:3080`** (live coder GUI), **`:3088`** (live Studio), **`:8080`** (`llama-server`), or **`:11434`** (`ollama`).
- **Process Safety:** **NEVER** run `pkill node` or `pkill dsh`. **NEVER** invoke the `plugin_manager` tool.
- **Air-Gapped Smoke Port:** Use **`:3090`** exclusively with an isolated `DSH_HOME`, killing only the exact child `$!` PID spawned.
- **No Autonomous Release:** **NEVER** run `git push`, `npm publish`, or `pnpm publish` without explicit operator instruction in that turn. Always pack workspace bricks with **`pnpm pack`** (never plain `npm pack`, which leaves `"workspace:*"` unrewritten).

## 2. Canonical Package Map & Inner-Loop Commands

| Package Path | Layer | Service Seam | Fast Inner-Loop Test (`< 500 ms`) |
|---|---|---|---|
| `packages/dsh-build-tools` | Infra | Dual-face esbuild bundler | `pnpm --filter dsh-build-tools run typecheck && pnpm --filter dsh-build-tools test` |
| `packages/dsh-galley` | Craft | `ctx.galley` | `pnpm --filter dsh-galley test` |
| `packages/dsh-galley-templates` | Craft | `galley.registerTemplate` | `pnpm --filter dsh-galley-templates test` *(requires `dsh-galley` built)* |
| `packages/dsh-plates` | Craft | `ctx.plates` | `pnpm --filter dsh-plates test` |
| `packages/dsh-fundus` | Knowledge | `ctx.fundus` | `pnpm --filter dsh-fundus test` |
| `packages/dsh-web-missions` | Knowledge | `mission_*` tools | `pnpm --filter dsh-web-missions run build && pnpm --filter dsh-web-missions run smoke` |
| `packages/dsh-web-discovery` | Knowledge | `discovery_search` | `pnpm --filter dsh-web-discovery test` |
| `packages/dsh-regisseur` | Control | `ctx.regisseur` | `pnpm --filter dsh-regisseur test` |
| `packages/dsh-compaction-studio` | Control | `llm/stream` compaction | `pnpm --filter dsh-compaction-studio test` |
| `packages/dsh-ivory-shell` | Shell | `ctx.ivoryShell` | `pnpm --filter dsh-ivory-shell test` |

- **Whole-Workspace Gate:** `npm test && pnpm run build:packages && pnpm run test:packages`

## 3. Long-Horizon State & Tech-Talk Telemetry
- If `.dsh/task-status-inject.md` exists in the active `cwd`, treat it as binding task state and update via `status_*` tools.
- After committing a completed slice, log actuals from repo root (single-quote `--notes`):
  ```sh
  node studio-kit/metrics/log-slice.mjs --brick <pkg> --slice <id> --engine <carbon|cursor-auto|qwen38-local> --wall-min <N> --tests <INCREMENTAL_N> --usd <N> --notes '...'
  ```
