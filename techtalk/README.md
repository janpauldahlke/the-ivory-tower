# The Ivory Tower — Complete 4-Lane Engineering Telemetry (`techtalk/`)

Complete, reproducible, PII-free engineering telemetry across **all four compute lanes** used to build **The Ivory Tower (`v0.2.4`)**:

1. **Lane 1 — Frontier Cloud (`carbon` via `dsh` + OpenRouter):** Cross-organ contracts, Cordis/GBNF architecture, Electron/CI release engineering & adversarial diff review (`$229.45` actual).
2. **Lane 2 — Parallel Mechanical Welders (`cursor-auto`):** Disjoint path-fenced TypeScript implementation across parallel Cursor tabs (`61.90M` tokens at `94.4%` KV cache, `$0.00` overage in `$20/mo` sub).
3. **Lane 3 — External Red-Team Prosecutor (`fable-5.2-max` in Cursor):** Read-only security, OS-portability & trust-boundary audits (`11.54M` tokens at `93.9%` KV cache, `$0.00` overage in `$20/mo` sub).
4. **Lane 4 — Local Bare-Metal CUDA (`:8080` RTX 4080 SUPER + RTX A4000) & ISO-27001 RZ (`pauline` / `akqui-litellm`):** **`23.77 hours` (`1,425.8 min`) of active local GPU compute (`138.37M` tokens at `93.3%` KV cache)** + `1.81 hours` ISO-27001 RZ (`15.56M` tokens) at `$0.00` incremental API cost.

---

## Methodology: Reconstructing Multi-Day `llama.cpp` Runtime Without Verbose Server Logs

`llama-server` (`llama-dsh` / `local-coder`) streams stdout to the interactive terminal and resets its `/metrics` Prometheus counters on every model switch/restart — it does **not** persist multi-day usage logs on disk.

However, DeepSeek Harness (`dsh`) persists every completed LLM turn and step across all local profiles (`~/.dsh`, `~/.dsh-ivory`, and `~/.config/Ivory Tower/dsh-home`) inside Zstandard-compressed `session.v4.jsonl.zstd` archives, recording:
- Millisecond epoch boundaries (`step/start.time` → `assistant/message.time`) = **exact active GPU inference wall-clock duration** (excluding idle human think/reading pauses), and
- Exact `llama-server` / provider token accounting (`inputTokens`, `cacheReadTokens`, `outputTokens`, `totalTokens`).

[`scan-dsh-telemetry.mjs`](./scan-dsh-telemetry.mjs) decompresses all completed archives in memory via Node 24's built-in `zlib.zstdDecompressSync` in `~400 ms` (skipping in-flight sessions modified `< 30s` ago and exporting **zero** prompts, paths, or session IDs into [`dsh-session-telemetry.json`](./dsh-session-telemetry.json)).

```sh
# Refresh local GPU / RZ / DSH session snapshot:
node techtalk/scan-dsh-telemetry.mjs --since 2026-11-25 --write

# Print unified 4-table Tech-Talk report (Ledger + Cursor CSV + Local GPU/DSH + Per-Brick):
node techtalk/log-slice.mjs --summary
```

---

## Snapshot Summary (`IvoryTower-0.2.4` Alpha Station — `> 0.96B` Verified Tokens Across All Lanes)

### 1. Slice-Level Division of Labor (`ledger.jsonl`)

| Engine Lane | Slices | Wall Min | Incremental Tests | Review/Seam Defects Caught | Out-of-Pocket / Sub Pool |
|---|---:|---:|---:|---:|---:|
| `carbon` | 42 | 1016.0 | 218 | 123 | `$229.45` (OpenRouter) |
| `cursor-auto` | 19 | 264.9 | 126 | 16 | `$0.00` (Cursor Pro Included) |
| `fable-5.2-max` | 2 | 45.2 | 0 | 38 | `$0.00` overage (`$16.80` of `$20` sub) |
| `qwen38-local` | 4 | 80.0 | 5 | 6 | `$0.00` (Local GPU / RZ) |
| **Total** | **67** | **1406.1** | **349** | **183** | **`$229.45` OpenRouter + `$20/mo` Cursor (`$0` overage)** |

### 2. Local Bare-Metal CUDA (`:8080`) Daily Duty-Cycle & Token Reconstruction (`scan-dsh-telemetry.mjs`)

| Date (`CET`) | `:8080` Active GPU Min | `:8080` Span Hrs | `:8080` Steps | `:8080` Tokens (Cache Read) | ISO-27001 RZ Min / Tokens | OpenRouter `dsh` Tokens |
|---|---:|---:|---:|---:|---:|---:|
| `2026-11-25` | **`952.0m`** (`15.9h`) | `16.4h` | `1,132` | **`74.33M`** (`67.48M`) | `0m` / `0.00M` | `22.77M` |
| `2026-11-26` | **`78.1m`** (`1.3h`) | `6.1h` | `200` | **`10.77M`** (`9.95M`) | `0m` / `0.00M` | `137.89M` |
| `2026-11-27` | **`101.6m`** (`1.7h`) | `13.7h` | `318` | **`17.54M`** (`16.46M`) | `0m` / `0.00M` | `112.85M` |
| `2026-11-28` | **`200.7m`** (`3.3h`) | `10.9h` | `522` | **`26.73M`** (`24.92M`) | `20.3m` / `9.82M` | `222.38M` |
| `2026-11-29` | **`74.4m`** (`1.2h`) | `21.9h` | `158` | **`7.70M`** (`7.12M`) | `76.2m` / `4.95M` | `169.70M` |
| `2026-11-30` | **`19.1m`** (`0.3h`) | `0.8h` | `30` | **`1.29M`** (`1.16M`) | `12.2m` / `0.79M` | *(active)* |
| **6-Day Total** | **`1,425.9m` (`23.8h`)** | — | **`2,360`** | **`138.37M`** (`127.09M` · **`93.3%`**) | **`108.7m` / `15.56M`** | **`665.60M+`** |

### 3. Per-Model DSH Session Breakdown (`98` Completed Session Archives)

| Lane | Provider | Model | Sessions | Steps | Active GPU/API Hrs | Total Tokens | KV Cache Hit |
|---|---|---|---:|---:|---:|---:|---:|
| `cloud-api` | `openrouter` | `google/gemini-4-carbon` | 18 | 1,820 | **19.61h** | **654.72M** | **91.2%** |
| `local-gpu` | `llama-local` | `Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-IQ4_XS.gguf` | 2 | 1,105 | **15.64h** | **73.49M** | **91.9%** |
| `local-gpu` | `llama-local` | `Qwen3.8-27B-UD-Q4_K_XL.gguf` (`local-coder` + `DFlash2`) | 38 | 1,244 | **8.01h** | **64.70M** | **95.0%** |
| `cloud-api` | `openrouter` | `qwen/qwen3.8-27b` | 1 | 101 | **0.21h** | **10.88M** | **96.2%** |
| `iso27001-rz` | `akqui-litellm` | `qwen3.6:35b-a3b` | 4 | 248 | **0.24h** | **9.80M** | **87.5%** |
| `iso27001-rz` | `pauline` | `qwen3.6:27b` | 12 | 177 | **1.47h** | **5.74M** | **85.4%** |
| `local-gpu` | `llama-local` | `Inkling-2-Mini-UD-Q4_K_XL.gguf` (`local-coder --ink`) | 1 | 11 | **0.12h** | **0.18M** | **90.7%** |

### 4. Verified Cursor Pro Export (`cursor-usage-events-2026-11-29.csv`)

| Cursor Model Bucket | Events | Fresh Input | Cache Read | Output Tokens | Total Tokens | KV Cache Hit | Billed Overage |
|---|---:|---:|---:|---:|---:|---:|---:|
| `Cursor Auto` (Lane-2 Welders) | 84 | 3.41M | 57.82M | 664.6K | **61.90M** | **94.4%** | **`$0.00`** (`Included`) |
| `Claude Fable 5.2 Max` (2× Audits) | 7 | 0.68M | 10.57M | 283.6K | **11.54M** | **93.9%** | **`$0.00`** (`Included`) |
| `Gemini 4 Carbon` (Early Cursor Days 1–3) | 77 | 6.03M | 39.86M | 375.0K | **46.26M** | **86.9%** | **`$0.00`** (`Included`) |
| `grok-4.7-high` | 1 | 0.03M | 0.05M | 1.0K | **0.08M** | **63.6%** | **`$0.00`** (`Included`) |
| **Total (`Nov 23–29`)** | **169** | **10.15M** | **108.31M** | **1.32M** | **119.78M** | **91.4%** | **`$0.00`** (in `$20` sub) |
