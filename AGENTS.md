# The Ivory Tower — Monorepo Agent Operating Rules (`AGENTS.md`)

## 0. Hard Context-Containment Fence (READ FIRST — DO NOT DROWN IN TOKENS)
1. **SCOPE EVERY SEARCH TO YOUR TARGET PACKAGE:**
   - **NEVER** run repo-wide `glob("**/*")` or unscoped `grep` at the monorepo root.
   - Always pass `path: "packages/<target-brick>"` to `glob`, `grep`, and `read`.
   - Do **NOT** trawl sibling `packages/*/src/` or `../deepseek-harness` unless explicitly assigned a cross-package contract task.
2. **READ THE SINGLE CONTRACT DOC, NOT SIBLING CODE:**
   - Upstream `dsh` (`0.2.2-rc.5`) Cordis, tool schema, GBNF, waterfall, HTTP, and UI-slot rules: [`docs/agent/DSH_PLUGIN_CONTRACT.md`](./docs/agent/DSH_PLUGIN_CONTRACT.md)
   - Studio workflow, Two-Layer Law, new-leaf scaffolding & `pnpm publish` rules: [`docs/agent/STUDIO-WORKFLOW.md`](./docs/agent/STUDIO-WORKFLOW.md)
   - Cross-module TypeScript seam contracts: [`lib/index.d.ts`](./lib/index.d.ts)
3. **OFF-LIMITS DIRECTORIES (`DO NOT READ`):**
   - **NEVER** search inside `packages/*/lib/` (compiled bundles + sourcemaps tracked for git/tarball parity).
   - **NEVER** read gitignored `operator/` unless the operator explicitly references `@operator/...` in the prompt.

## 1. Sacred Ports, Processes & Release Bans
- **Sacred Ports:** **NEVER** stop, restart, or probe-flood **`:3080`** (live coder GUI), **`:3088`** (live Studio), **`:8080`** (`llama-server`), or **`:11434`** (`ollama`) unless explicitly asked by the operator.
- **Process Safety:** **NEVER** run `pkill node` or `pkill dsh`. **NEVER** invoke the `plugin_manager` tool.
- **Air-Gapped Smoke Port:** Use **`:3090`** exclusively via `./scripts/boot-3090.sh packages/<brick>`, killing only the exact child `$!` PID spawned.
- **No Autonomous Release:** **NEVER** run `git push`, `npm publish`, or `pnpm publish` without explicit operator instruction in that turn. Always pack workspace bricks with **`pnpm pack`** (never plain `npm pack`, which leaves `"workspace:*"` unrewritten).
- **Zero Agent Vision / Image Calls (`COST LAW`):** **NEVER** call `read_image` or render PDFs/UIs to PNGs for agent visual inspection (vision tokens re-bill on every subsequent turn!). Verify PDFs/SVGs strictly via text/XML/geometry (`pdftotext`, `.typ`, SVG attributes, `proofs` JSON); leave visual/UI smoke inspection to the human operator.

## 2. Canonical Package Map & Inner-Loop Commands

| Package Path | Layer | Service Seam | Fast Inner-Loop Test (`< 500 ms`) |
|---|---|---|---|
| `packages/dsh-build-tools` | Infra | Dual-face esbuild bundler | `pnpm --filter dsh-build-tools run typecheck && pnpm --filter dsh-build-tools test` |
| `packages/dsh-galley` | Craft | `ctx.galley` | `pnpm --filter dsh-galley test` |
| `packages/dsh-galley-templates` | Craft | `galley.registerTemplate` | `pnpm --filter dsh-galley-templates test` *(requires `dsh-galley` built)* |
| `packages/dsh-plates` | Craft | `ctx.plates` | `pnpm --filter dsh-plates test` |
| `packages/dsh-fundus` | Knowledge | `ctx.fundus` | `pnpm --filter dsh-fundus test` |
| `packages/dsh-echo` | Knowledge | `ctx.echo` | `pnpm --filter dsh-echo test` |
| `packages/dsh-web-missions` | Knowledge | `mission_*` tools | `pnpm --filter dsh-web-missions run build && pnpm --filter dsh-web-missions run smoke` |
| `packages/dsh-web-discovery` | Knowledge | `discovery_search` | `pnpm --filter dsh-web-discovery test` |
| `packages/dsh-regisseur` | Control | `ctx.regisseur` | `pnpm --filter dsh-regisseur test` |
| `packages/dsh-compaction-studio` | Control | `llm/stream` compaction | `pnpm --filter dsh-compaction-studio test` |
| `packages/dsh-ivory-shell` | Shell | `ctx.ivoryShell` | `pnpm --filter dsh-ivory-shell test` |
| `packages/dsh-morgue` | Compliance | `ctx.morgue` | `pnpm --filter dsh-morgue test` |
| `apps/ivory-desktop` | Desktop | Electron wrapper | `pnpm --filter ivory-desktop run test:unit` |

- **Whole-Workspace Gate:** `pnpm run ci` *(umbrella + desktop unit + 12 builds + 11/11 conformance + all package suites)*
- **Desktop Pre-Release E2E Gate (`< 20 s`):** `pnpm run desktop:stage && pnpm run desktop:e2e`
- **Desktop Extended E2E Gate (pre-release only, `< 40 s`):** `pnpm run desktop:e2e:extended`
- **Start / Sync Local Studio (`:3088`, Zero Symlinks):** `pnpm start` *(or `local-ivory`)*

## 3. Long-Horizon State & Tech-Talk Telemetry
- If `.dsh/task-status-inject.md` exists in the active `cwd`, treat it as binding task state and update via `status_*` tools.
- After committing a completed slice, if `operator/techtalk/log-slice.mjs` is present locally, record telemetry via `node operator/techtalk/log-slice.mjs --brick <pkg> --slice <id> --engine <carbon|cursor-auto|qwen38-local> --wall-min <N> --tests <INCREMENTAL_N> --usd <N> --notes '...'`.

## Long horizon
Before coding, read `.dsh/task-status-inject.md` if present — it is binding
current task state (DeepSeek Harness injects this AGENTS.md; the inject file is
the live board).
Use status_* tools to update Next (≤3), in-flight, done (with verify), and blocked.
Do not invent a parallel STATUS novel; the vault owns truth and STATUS.md is generated.
