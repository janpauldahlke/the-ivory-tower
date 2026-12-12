# `dsh-echo` — Affirmative Craft & Preference Memory Leaf

> **Version:** `0.1.0` (`M1`) — Opt-in cross-session author craft & course preference memory for **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** / [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`). Zero external npm dependencies (built-in Node 24 `node:sqlite` FTS5).

---

## Why `dsh-echo` Exists (The Four-Owner Cut)

Most agent memory systems fail because they dump facts, error logs, and user habits into one noisy vector store. In The Ivory Tower (**ADR-001**), memory is strictly partitioned by **ownership** and **prompt footprint**:

| Studio Module | Owner | Prompt Budget | Responsibility |
|---|---|---:|---|
| `dsh-fundus` | **User Content** | On-demand via tools | Documents (`.docx`, `.odt`, `.pdf`, `.md`), media & verbatim `quoteSha256` ground truth |
| `dsh-morgue` | **Compliance** | **`0` tokens (never injects)** | Tamper-evident SHA-256 `ledger.jsonl` & pure Redux replay |
| `dsh-regisseur` | **Session Control** | `<= 560` chars | Single-session `Plan · Build · Review` posture, `.dsh/*` shield & active `StudioBrief` |
| **`dsh-echo`** | **Craft Intuition** | **`<= 400` tok (`0` when `off`)** | **Opt-in cross-session author craft & course preferences (`COLD → WARM → HOT`)** |

---

## Architecture & `COLD → WARM → HOT` Petri Net

```mermaid
flowchart LR
    subgraph Intake["Rule #1 Affirmative Intake (Zero-PII Gate)"]
        U["echo_memory(op='remember')<br/>explicit_preference"]
        REV["Galley annotation-approved<br/>approved_principle"]
        EXP["Galley galley_export<br/>settled_canon (1/packet)"]
        REJ["Galley proposal-rejected"]
    end

    subgraph Vault["~/.ivory-tower/echo/ (Append-Only Source of Truth)"]
        TJ["traces.jsonl<br/>(COLD Archive)"]
        RJ["receipts.jsonl<br/>(ADMIT · EVICT · STRENGTHEN · FORGET)"]
        ST["stethoscope.jsonl<br/>(Operator Telemetry Only — Never Injected)"]
        DB["echo.sqlite<br/>(Disposable Derived FTS5 Cache)"]
    end

    subgraph Scheduler["4 Brass-Pin Petri-Net Scheduler"]
        WARM["WARM Sweep (32 Veterans + 32 Recent)<br/>ROW_NUMBER() Diversity Cap"]
        PINS["4 Boolean Gates:<br/>1. Anchors  2. Course/Bridge Scope<br/>3. Vitality  4. 3-Turn Sticky Hysteresis<br/>+ Normalized BM25 r(d,q) Tie-Breaker"]
        HOT["HOT Desk (<= 4 Seats · <= 400 Tokens)<br/>Append-Only Tail Delta on agent/pre-step"]
    end

    U & REV & EXP -->|"Zero-PII & Anti-Scar Filter"| TJ
    REJ --> ST
    TJ & RJ -->|"foldReceipts() rebuild"| DB
    DB --> WARM --> PINS --> HOT
    HOT -.->|"ADMIT / EVICT receipts"| RJ
```

---

## Core Design Laws

1. **Rule #1 — Affirmative Craft Only (Strict 3-Act Anti-Bloat Set):**
   - `explicit_preference` — User explicitly pins a standing course/author habit via `echo_memory(op="remember")` (e.g., *"Klasse 7D: immer 45-Minuten-Stunden und nur Buntstifte"* or *"Nebelküste RPG: düsterer 1920er-Ton, strikt 1 Seite, 3 Gerüchte unten"*).
   - `approved_principle` — Human resolves/approves (`✓`) a constructive `📌` margin review note in Galley (`ivory:galley-action` → `annotation-approved`).
   - `settled_canon` — Compact deliverable record captured once per exported packet (`galley_export`), strictly fenced to its own course (`never` bridges).
   - Error logs, stack traces, and reverted drafts are **never** stored or injected into the prompt; proposal rejections route strictly to external `stethoscope.jsonl`.
2. **4 Brass-Pin Boolean Admission Gates + Normalized BM25 Tie-Breaker:**
   - **Pin 1 (Anchors):** Standing `explicit_preference` in the active course wakes up on Turn 1 automatically; topical traces require `>= 2` shared non-chrome anchors (preserving German umlauts & compound splits) or an exact Studio ID (`src-*`, `pas-*`, `plt-*`).
   - **Pin 2 (Scope):** `'course-only'` (default) enforces a hard per-Course fence (`0%` cross-course bleed). Optional `'full'` mode permits cross-course craft bridges only at `>= 3` shared anchors and **never** for `settled_canon`.
   - **Pin 3 (Vitality):** Validated traces (`strength >= 1`) have infinite horizon (`0` time decay).
   - **Pin 4 (3-Turn Sticky Hysteresis):** Seated traces survive up to `2` off-topic human turns before `EVICT` on the 3rd miss — evaluated once per human turn (never ticked by internal tool steps!).
   - Within equal `(pin, strength)` tiers, query-ceiling normalized Okapi BM25 ($r(d,q) \in [0,1]$) breaks ties deterministically.
3. **Zero Prefix KV-Cache Invalidation:**
   - `echo_memory` is frozen in `tools[]` from Turn 1.
   - On `agent/pre-step`, `dsh-echo` splices at most **1** compact `[dsh-echo]` message (`<= 400` tokens, sorted ascending by `traceId`) only when `HOT` changes, and **0** messages on steady-state turns or multi-step tool loops.
4. **Hard Zero-PII, Opt-Out & 1-Click Forget:**
   - Rejects emails, phone numbers, API keys (`sk-*`, `Bearer`), and student-grade patterns before a single byte hits `traces.jsonl`.
   - Operating modes: `'off'` (`0` tokens, `0` writes), `'course-only'` (default), `'full'`.
   - Every trace is inspectable via `echo_memory(op="list")` (or `GET /api/echo/state`) and tombstoned via `echo_memory(op="forget", traceId="...")` (or `POST /api/echo/forget`).

---

## Verified Live A/B Benchmark (`Qwen3.8-27B-UD-Q4_K_XL` @ `:8080`, `temperature = 0.2`)

Run the zero-mock live benchmark against any local OpenAI-compatible server:

```sh
node packages/dsh-echo/test/live-ab-benchmark.mjs
```

| Metric | Echo OFF | Echo ON | Target |
|---|---:|---:|---:|
| Zero-Shot Constraint Recall (`kunst-7a` cold session) | `1/4` | **`4/4`** (`~134 tok`) | `4/4` |
| Cross-Course Bleed (`rpg` negative control) | `0%` | **`0%`** (`0` chars) | `0%` |
| Turn-2 Steady-State KV-Cache Hit Rate (`llama-server`) | — | **`95.8%`** (`803/838`) | `>= 93%` |
| `echo.sqlite` Delete + `foldReceipts()` Rebuild Parity | — | **`100%`** | `100%` |

---

## Development & Tests

```sh
pnpm --filter dsh-echo run build
pnpm --filter dsh-echo run test
```

---

## License

Licensed under the **[GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)](./LICENSE)**.

Commercial licenses — for closed-source distribution, proprietary/enterprise white-labeling, hosted institutional deployments without AGPL copyleft obligations, or App Store distribution — are available on request. Contact **Jan Paul Dahlke** at **`jandareal@gmail.com`**.
