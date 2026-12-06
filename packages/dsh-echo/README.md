# dsh-echo

> **Status:** `0.1.0` (`M1` Headless Engine + Real `node:sqlite` FTS5 Vault) — Opt-in Affirmative Craft & Preference Leaf for **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** / [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

`dsh-echo` is the **Attention & Workshop-Intuition Leaf** defined by **ADR-001 (The Four-Owner Cut)**:

- **Rule #1 — Affirmative Craft Only:** Strict 3-act M1 set (`explicit_preference`, `approved_principle`, `settled_canon`) — zero negative error scars or stack traces; proposal rejections route strictly to external `stethoscope.jsonl`.
- **4 Brass-Pin Boolean Admission Gates + Normalized BM25 Tie-Breaker:** Auditable `COLD → WARM (32+32) → HOT (4)` Petri-net scheduler with 3-turn sticky hysteresis and zero external npm dependencies (built-in Node 24 `node:sqlite` FTS5).
- **Append-Only Tail Delta KV-Cache Discipline:** Injects at most 1 compact `[dsh-echo]` message (`<= 400` tokens) only when `HOT` changes (`0` messages spliced on steady-state turns).
- **Hard Zero-PII & Opt-Out (`off | course-only | full`):** Rejects emails, phone numbers, API tokens, and student-grade PII at intake; every trace is inspectable via `echo_list` and one-click deletable via `echo_forget`.

## Development & Tests

```sh
pnpm --filter dsh-echo run build
pnpm --filter dsh-echo run test
```
