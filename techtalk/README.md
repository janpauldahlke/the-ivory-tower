# The Ivory Tower — Multi-Engine Engineering Telemetry (`techtalk/`)

Reproducible slice-level ledger (`ledger.jsonl`) tracking wall-clock time, incremental tests, seam defects caught in adversarial review, and cloud/local spend across the three-lane Studio build:

- **Lane 1 — Frontier Architect (`carbon`):** Cross-organ contracts, Cordis/GBNF seam architecture, pilot verification & adversarial diff review.
- **Lane 2 — Mechanical Welder (`cursor-auto`):** Path-fenced single-package TypeScript implementation & Wave-1 bulk package wiring.
- **Lane 3 — Local Dense / MoE (`qwen38-local` / `35b-a3b`):** Zero-cost local implementation slices & live `:3088` Studio dogfooding.

## Commands

```sh
# Print live Markdown summary tables:
node techtalk/log-slice.mjs --summary

# Append a completed slice:
node techtalk/log-slice.mjs \
  --brick <pkg-or-wave> --slice <id> --engine <carbon|cursor-auto|qwen38-local> \
  --wall-min <N> --tests <INCREMENTAL_N> --defects <N> --usd <0.00> --notes '...'
```

## Snapshot Summary (Through Wave-5 Hybrid Weld & `IvoryTower-0.2.1` Desktop Build)

| Engine Lane | Slices | Wall Min | Incremental Tests | Review/Seam Defects Caught | Actual / Est. USD |
|---|---:|---:|---:|---:|---:|
| `carbon` | 37 | 804.0 | 212 | 105 | $187.13 |
| `qwen38-local` | 3 | 50.0 | 5 | 5 | $0.00 |
| `cursor-auto` | 18 | 255.5 | 104 | 16 | $0.00 |
| `fable-5.2-max` | 1 | 12.0 | 0 | 6 | $5.00 |
| **Total** | **59** | **1121.5** | **321** | **132** | **$192.13 / $200.00** |
