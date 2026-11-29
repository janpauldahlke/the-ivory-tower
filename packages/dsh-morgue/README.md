# dsh-morgue

> **Status:** `0.0.1` (`M0` Dual-Face Skeleton & Approved `v0.1.0` Compliance Spec — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))
>
> **Authors:** **Jan "Hagbard" Dahlke** (`janpauldahlke`) & **Gemini 4 Carbon** (`2026-11-29`).

Tamper-evident **Editorial Compliance Ledger & Redux Action-Replay Organ** (*Redaktionsarchiv*) for DeepSeek Harness: SHA-256 hash-chained Studio event logs, pure `(state, action) => nextState` point-in-time replay, and verifiable EU AI Act / source-provenance certificates — with **zero LLM prompt injection (`0` tokens)**.

---

## Print-Shop Ontology (*Fachlichkeit* — Three-Owner Cut)

Newspapers call their permanent record and clipping vault **the morgue** (*das Redaktionsarchiv*): every printed sheet, human editorial sign-off, and source check is logged chronologically downstairs so the newsroom can prove *how* any published page came to be.

| Organ | Owner | Print-Shop Role | What Lives Here |
|---|---|---|---|
| `dsh-fundus` | **User-Owned** | **The Reference Library** (*Handbibliothek*) | Curated primary sources, document uploads, quotes (`quoteSha256`), and media blobs |
| `dsh-regisseur` | **Session-Owned** | **The Job Ticket** (*Regie & Laufzettel*) | Active session goal, audience, constraints (`StudioBrief`), and posture (`Plan · Build · Review`) |
| **`dsh-morgue`** | **Compliance-Owned** | **The Audit Morgue** (*Redaktionsarchiv*) | Append-only SHA-256 hash-chained Studio actions (`ledger.jsonl`) + pure Redux replay proving human authorship, proposal gatekeeping, *Lektorat* approvals, verified quotes, and `.pdf`/`.docx` export hashes |

---

## Core Design Laws of `dsh-morgue`

1. **Compliance-Owned, Zero Prompt Footprint (`0` Tokens):**
   - `dsh-morgue` **never** injects messages into `agent/pre-step` and **never** mutates `systemPrompt` or `tools[]`. `100%` of the LLM's KV prefix cache remains untouched, and zero cross-course context can ever bleed between workspaces.
2. **Unfiltered Tamper-Evident Truth (`prevSha256 → entrySha256`):**
   - Because the LLM never reads the compliance ledger, `dsh-morgue` records every Studio governance event honestly — human block edits, staged/accepted/rejected AI proposals, open/approved margin notes, `Fundus` `quoteSha256` checks, `Regisseur` guard blocks, and exported file SHA-256 hashes — chained via deterministic SHA-256 digests.
3. **Pure Redux Time-Travel Replay (`reduce(actions, upToSeq)`):**
   - Replaying `ledger.jsonl` through a pure synchronous reducer reconstructs the exact authorship, review, and provenance state of any document packet at any historical revision in `< 5 ms`, emitting verifiable **EU AI Act & Provenance Audit Certificates**.
4. **Hard Zero-PII Boundary:**
   - Logs structural IDs, actor roles (`human | agent | system`), timestamps, and cryptographic hashes — never student or personal PII.

---

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

MIT — see [`LICENSE`](./LICENSE).
