# dsh-morgue

> **Status:** `0.0.1` (`M0` Dual-Face Skeleton & Architectural Blueprint — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))
>
> **Co-Authors & Lineage:** Conceived by **Jan "Hagbard" Dahlke** (`janpauldahlke`, building on his August 2026 Eris forgetting-curve postmortem); founding Petri-net & receipt-replay thesis drafted in dialogue with **Claude** (Anthropic, `2026-11-28`); Rule #1 Affirmative-Exemplar Law, studio valency frames, 4-pin boolean admission lock, transient-tip KV-cache seam, and `32+32` retrieval horizon co-designed with **Gemini 4 Carbon** (`2026-11-29`).

Craft-validated episodic memory & Petri-net desk scheduler for DeepSeek Harness: append-only valency traces, affirmative *Musterstück* recall, 4-pin boolean admission gates, transient-tip KV-safe injection, and replayable receipts — with **zero LLM in the loop on the hot path**.

---

## Print-Shop Ontology (*Fachlichkeit*)

Newspapers call their clipping archive **the morgue**: everything ever printed, retrievable with provenance, sitting quietly downstairs until today's story rhymes with an old one.

| Organ | Print-Shop Role | Curated By | What Lives Here |
|---|---|---|---|
| `dsh-fundus` | **The Reference Library** | Explicit intake | Verbatim primary sources, quotes (`quoteSha256`), and media blobs |
| `dsh-regisseur` (`StudioBrief`) | **The Job Ticket** | Session / Human | Current session's goal, audience, constraints, and posture (`Plan · Build · Review`) |
| `dsh-memento` | **The Brass Plaque** | Human-curated | Explicit standing rules pinned by the user |
| **`dsh-morgue`** | **The Clipping Archive** | **Mechanical (`0` curation)** | Settled affirmative craft traces (`[✎ Settled Exemplar]`, `[✓ Approved Principle]`, `[📌 Course Canon]`) scheduled onto a 4-seat `HOT` desk via replayable boolean gates |

---

## Core Design Laws of `dsh-morgue`

1. **Rule #1 — Affirmative Craft Only: Reward & Silence, Never Punishment (*Meisterstück*-Prinzip):**
   - **Inside the Agent's Mind (`HOT` Desk):** Feed the model **only settled positive exemplars, approved principles, and established canon** — never error logs, never broken *before*-drafts, and never `"Don't do X"` reverted scars (which stress model weights, prime "pink-elephant" tokens in attention heads, and induce rigid/defensive prose).
   - **Monotonic Reward + Lethe Silence:** Downstream craft success (`Galley` proposal accepted, margin note `✓ Approved`, clean export, settled human phrasing) grants **`strength++`**. Reverts or compile errors grant **`0` (`silence`)** — never `strength--` (avoiding collective punishment of innocent bystander seats); unvalidated traces simply stay at `strength = 0` and sink quietly into `COLD` via Lethe.
   - **Friction Stays on the Craftsman's Stethoscope:** Error/revert/rewrite-distance counters are tracked **strictly outside the prompt** in local read-only telemetry to evaluate whether a warm desk reduces human friction over time.
2. **Memory Is Policy Over an Append-Only Log:** Traces in `COLD` (`traces.jsonl`) are immutable. `morgue.sqlite` (FTS5) is a derived index that can be deleted and rebuilt on boot.
3. **Four Readable Brass-Pin Gates (No Mystery Decimal Soup):** Admission from `COLD → WARM (64: 32 All-Time Veterans + 32 Recent) → HOT (4 Seats)` fires through discrete, human-auditable boolean/integer pins (`Content Anchors`, `Course/Bridge Scope`, `Earned Strength / Probation`, `3-Turn Sticky Hysteresis`), logged in `receipts.jsonl`.
4. **Transient-Tip KV-Cache Sacredness:** The 4-seat `HOT` desk renders deterministically at the **transient prompt tip** without mutating `systemPrompt`, `tools[]`, or historical turns (`Turns 1..N-1` retain `91%+` KV-cache hit rate).
5. **Deterministic Replay Gate (Kill Criterion #1):** Folding `receipts.jsonl` reproduces the exact `HOT` desk byte-for-byte (`foldReceipts(log) === desk`).

---

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

MIT — see [`LICENSE`](./LICENSE).
