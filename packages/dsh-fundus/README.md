# dsh-fundus

> **Status:** `0.2.0` — Tier-1 Unified Local Studio Archive for **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** / [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

Indexes documents (`.docx`, `.odt`, text-layer `.pdf` incl. `/ToUnicode` CIDFonts, `.md`, `.txt`, `.wiki`, `.csv`, `.json`), traceable chat-dropped attachments (`admitAttachment`), `dsh-web-missions` receipts, and tagged media in `~/.ivory-tower/fundus/` (`node:sqlite` FTS5 + BM25), verifies both `'verbatim'` and `'adapted'` primary-source quote provenance via `ctx.galley.registerPreflight('fundus-quotes')`, stages media into Galley (`fundus_stage_media`), and exposes a reactive **Sources & Media** right-sidebar workbench with 1-click web-mission import, course filtering, sorting, `<dialog>` lightbox, and composer reference injection.

## What ships in `0.2.0`

- **Hermetic vault:** content-addressed `blobs/sha256/…`, deterministic `src-*` / `pas-*` ids, idempotent re-ingest
- **Prime-11 tools:** `fundus_search`, `fundus_read` (read-only)
- **Long-tail via `ctx.fundus` (`5` tools):** `fundus_ingest`, `fundus_import_mission`, `fundus_tag_media`, `fundus_stage_media`, `fundus_delete`
- **HTTP:** `/api/fundus/{health,search,item,blob,ingest,unimported-missions}`
- **UI:** Reactive `Fundus` tab (`kind: 'fundus'`) with `[Dieser Kurs / Alle Kurse]` filter, `Neueste / A–Z` sort, 1-click mission import, and Paper/Desk/Ink CSS variables

Parked for `v0.3+`: live VLM captioning and optional vector embeddings.

## Development

```sh
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

Air-gapped composition check (isolated `DSH_HOME`, never touches `:3080`):

```sh
IVORY_FUNDUS_DIR="$PWD/.dsh/fundus-3090" ./agent/scripts/boot-3090.sh --dump-config
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
