# dsh-morgue

> **Status:** `0.1.0` — Headless Editorial Activity Ledger & Redux Action-Replay Organ (*Redaktionsarchiv*) for **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`)
>
> **Authors:** **Jan "Hagbard" Dahlke** (`janpauldahlke`) & **Gemini 4 Carbon** (`2026-11-29`).

Local **Editorial Activity & Provenance Log** (*Bearbeitungs- und Herkunftsprotokoll*) for DeepSeek Harness: SHA-256 hash-chained Studio event logs (`<cwd>/.dsh/morgue/ledger.jsonl`), pure `(state, action) => nextState` point-in-time replay, read-only `morgue_audit` tail tool, and human-triggered provenance journals via `/api/morgue/certificate` — with **zero LLM prompt injection (`0` tokens)**.

The local checksum chain verifies **log consistency inside the course folder** (not external notarization).

---

## Print-Shop Ontology (*Fachlichkeit* — Three-Owner Cut)

Newspapers call their permanent record and clipping vault **the morgue** (*das Redaktionsarchiv*): every printed sheet, human editorial sign-off, and source check is logged chronologically downstairs so the newsroom can prove *how* any published page came to be.

| Organ | Owner | Print-Shop Role | What Lives Here |
|---|---|---|---|
| `dsh-fundus` | **User-Owned** | **The Reference Library** (*Handbibliothek*) | Curated primary sources, document uploads, quotes (`quoteSha256`), and media blobs |
| `dsh-regisseur` | **Session-Owned** | **The Job Ticket** (*Regie & Laufzettel*) | Active session goal, audience, constraints (`StudioBrief`), and posture (`Plan · Build · Review`) |
| **`dsh-morgue`** | **Compliance-Owned** | **The Audit Morgue** (*Redaktionsarchiv*) | Append-only SHA-256 hash-chained Studio actions (`ledger.jsonl`) + pure Redux replay of last-edited-by-human blocks, human-accepted AI proposals, *Lektorat* approvals, verified/adapted quotes, admitted attachments, and `.pdf`/`.docx` export hashes |

---

## What Ships in `0.1.0`

- **SHA-256 Hash-Chained Course Ledger (`<cwd>/.dsh/morgue/ledger.jsonl`):** Canonical sorted-key JSON (`GENESIS` → `seq N`), cloud-sync safe (no SQLite `.wal`/`.shm` lockfiles in `~/Documents`), symlink-guarded, with torn-final-line auto-recovery (`ledger.torn.bak`) while middle-line tampering still fails `verifyLedgerChain`.
- **Pure Associative Redux Replay (`morgueReducer` / `replayLedger`):** Reconstructs authorship (human-edited vs human-accepted AI proposals vs agent blocks), proposal gates, margin review status, Fundus quote checks (exact vs adapted), verified web missions, admitted attachments, Regisseur guard blocks, and deliverable SHA-256 hashes at any `upToSeq` or `upToRev`.
- **Zero-Prompt-Token Cordis Host (`ctx.morgue`):** Passively observes `'tools/result'`, `'ivory:attachment-admitted'`, `'ivory:galley-action'`, and `'ivory:guard-blocked'` (`{ global: true }`) without ever touching `agent/pre-step`, `llm/stream`, or KV prefix caches.
- **Read-Only Inward Review Tail Tool (`morgue_audit`):** `verify_chain` | `replay_packet` only (`0` file writes). Provenance Markdown is exported exclusively via human-triggered `GET /api/morgue/certificate`.
- **Read-Only HTTP Endpoints:** `GET /api/morgue/health` (incl. `recoveredTornCount`), `GET /api/morgue/replay`, and `GET /api/morgue/certificate` (`format=json|markdown`).

---

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
