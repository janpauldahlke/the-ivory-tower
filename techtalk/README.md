# The Ivory Tower — Multi-Engine Engineering Telemetry (`techtalk/`)

Reproducible slice-level ledger (`ledger.jsonl`) paired with the verbatim, PII-free Cursor billing export (`cursor-usage-events-2026-11-29.csv`), tracking wall-clock time, incremental tests, seam/security defects caught in adversarial review, token cache efficiency, and exact spend across our **four-engine Studio build**:

- **Lane 1 — Frontier Architect & Integrator (`carbon` via `dsh` + OpenRouter):** Cross-organ contracts, Cordis/GBNF seam architecture, Electron/CI release engineering & adversarial diff review.
- **Lane 2 — Parallel Mechanical Welders (`cursor-auto`):** Disjoint path-fenced TypeScript implementation across parallel tabs (`operator/studio-kit/inbox/`).
- **Lane 3 — External Red-Team Prosecutor (`fable-5.2-max` in Cursor):** Read-only milestone security, OS-portability & trust-boundary audits (`Max Thinking`).
- **Lane 4 — Local Dense / MoE & Cross-Model Bench (`qwen38-local` / `35b-a3b` / `Inkling-2-Mini`):** Zero-cost local implementation slices, compaction sidecar, and live Studio dogfooding.

## Commands

```sh
# Print live Markdown summary tables (Slice Ledger + Cursor CSV Token Audit + Per-Brick):
node techtalk/log-slice.mjs --summary

# Append a completed slice:
node techtalk/log-slice.mjs \
  --brick <pkg-or-wave> --slice <id> --engine <carbon|cursor-auto|qwen38-local|fable-5.2-max> \
  --wall-min <N> --tests <INCREMENTAL_N> --defects <N> --usd <0.00> --notes '...'
```

---

## Snapshot Summary (Alpha Station `IvoryTower-0.2.4` — `$229.45` OpenRouter Closeout)

### 1. Slice-Level Division of Labor (`ledger.jsonl`)

| Engine Lane | Slices | Wall Min | Incremental Tests | Review/Seam Defects Caught | Out-of-Pocket / Sub Pool |
|---|---:|---:|---:|---:|---:|
| `carbon` | 42 | 1016.0 | 218 | 123 | `$229.45` (OpenRouter) |
| `cursor-auto` | 19 | 264.9 | 126 | 16 | `$0.00` (Cursor Pro Included) |
| `fable-5.2-max` | 2 | 45.2 | 0 | 38 | `$0.00` overage (`$16.80` of `$20` sub) |
| `qwen38-local` | 4 | 80.0 | 5 | 6 | `$0.00` (Local GPU / RZ) |
| **Total** | **67** | **1406.1** | **349** | **183** | **`$229.45` OpenRouter + `$20/mo` Cursor (`$0` overage)** |

### 2. Verified Cursor Pro Token & Cache Export (`cursor-usage-events-2026-11-29.csv`)

| Cursor Model Bucket | Events | Fresh Input | Cache Read | Output Tokens | Total Tokens | KV Cache Hit | Billed Overage |
|---|---:|---:|---:|---:|---:|---:|---:|
| `Cursor Auto` (Lane-2 Welders) | 84 | 3.41M | 57.82M | 664.6K | **61.90M** | **94.4%** | **`$0.00`** (`Included`) |
| `Claude Fable 5.2 Max` (2× Audits) | 7 | 0.68M | 10.57M | 283.6K | **11.54M** | **93.9%** | **`$0.00`** (`Included`) |
| `Gemini 4 Carbon` (Early Cursor Days 1–3) | 77 | 6.03M | 39.86M | 375.0K | **46.26M** | **86.9%** | **`$0.00`** (`Included`) |
| `grok-4.7-high` | 1 | 0.03M | 0.05M | 1.0K | **0.08M** | **63.6%** | **`$0.00`** (`Included`) |
| **Total (`Nov 23–29`)** | **169** | **10.15M** | **108.31M** | **1.32M** | **119.78M** | **91.4%** | **`$0.00`** (in `$20` sub) |
