# dsh-morgue

> **Status:** `0.1.0` — Headless Editorial Compliance Ledger & Redux Action-Replay Organ (*Redaktionsarchiv*) for **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`)
>
> **Authors:** **Jan "Hagbard" Dahlke** (`janpauldahlke`) & **Gemini 4 Carbon** (`2026-11-29`).

Tamper-evident **Editorial Compliance Ledger & Redux Action-Replay Organ** (*Redaktionsarchiv*) for DeepSeek Harness: SHA-256 hash-chained Studio event logs (`<cwd>/.dsh/morgue/ledger.jsonl`), pure `(state, action) => nextState` point-in-time replay, `morgue_audit` tail tool, and verifiable EU AI Act (Art. 50) / source-provenance certificates — with **zero LLM prompt injection (`0` tokens)**.

---

## Print-Shop Ontology (*Fachlichkeit* — Three-Owner Cut)

Newspapers call their permanent record and clipping vault **the morgue** (*das Redaktionsarchiv*): every printed sheet, human editorial sign-off, and source check is logged chronologically downstairs so the newsroom can prove *how* any published page came to be.

| Organ | Owner | Print-Shop Role | What Lives Here |
|---|---|---|---|
| `dsh-fundus` | **User-Owned** | **The Reference Library** (*Handbibliothek*) | Curated primary sources, document uploads, quotes (`quoteSha256`), and media blobs |
| `dsh-regisseur` | **Session-Owned** | **The Job Ticket** (*Regie & Laufzettel*) | Active session goal, audience, constraints (`StudioBrief`), and posture (`Plan · Build · Review`) |
| **`dsh-morgue`** | **Compliance-Owned** | **The Audit Morgue** (*Redaktionsarchiv*) | Append-only SHA-256 hash-chained Studio actions (`ledger.jsonl`) + pure Redux replay proving human authorship, proposal gatekeeping, *Lektorat* approvals, verified quotes, admitted attachments, and `.pdf`/`.docx` export hashes |

---

## What Ships in `0.1.0`

- **SHA-256 Hash-Chained Course Ledger (`<cwd>/.dsh/morgue/ledger.jsonl`):** Canonical sorted-key JSON (`GENESIS` → `seq N`), cloud-sync safe (no SQLite `.wal`/`.shm` lockfiles in `~/Documents`), symlink-guarded, and tamper-evident against any edit, deletion, or reorder (`verifyLedgerChain`).
- **Pure Associative Redux Replay (`morgueReducer` / `replayLedger`):** Reconstructs authorship ratios, human proposal gates, margin review status, Fundus quote checks, verified web missions, admitted attachments, Regisseur guard blocks, and deliverable SHA-256 hashes at any `upToSeq` or `upToRev`.
- **Zero-Prompt-Token Cordis Host (`ctx.morgue`):** Passively observes `'tools/result'`, `'ivory:attachment-admitted'`, `'ivory:galley-action'`, and `'ivory:guard-blocked'` (`{ global: true }`) without ever touching `agent/pre-step`, `llm/stream`, or KV prefix caches.
- **Inward Review Tail Tool (`morgue_audit`):** Registered on `ctx.regisseur` (`category: 'review'`, `0` Prime-tool overhead) for `verify_chain`, `replay_packet`, and `export_certificate` (EN/DE).
- **Read-Only HTTP Endpoints:** `GET /api/morgue/health`, `GET /api/morgue/replay`, and `GET /api/morgue/certificate` (`format=json|markdown`).

---

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

MIT — see [`LICENSE`](./LICENSE).
