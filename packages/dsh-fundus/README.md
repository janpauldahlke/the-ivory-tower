# dsh-fundus

> **Status:** `0.0.1` (M0 Dual-Face Skeleton — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))

Unified local studio archive for DeepSeek Harness: SQLite FTS5 + optional vector search, verbatim SourcePassage quote hashes, media tagger, and DOCX/MD intake.

## Bounded Context (*Fachlichkeit*)

Indexes documents, web-mission receipts, and uploaded media in ~/.ivory-tower/fundus/ (node:sqlite FTS5 baseline), verifies primary-source quote provenance via ctx.galley.registerPreflight, and lifts .docx/.md materials into normalized Galley blocks.

- **English-first, domain-neutral core:** All tool schemas, error codes, and UI chrome stay domain-neutral and provider-agnostic (`llama.cpp` local *and* OpenRouter / cloud).
- **Dual-face packaging:** Built with [`dsh-build-tools`](https://github.com/janpauldahlke/dsh-build-tools) (`lib/index.js` ESM host + `lib/client.js` CJS `__ModuleLoader__` client + `lib/core.mjs` hermetic core for `node --test`).

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

MIT — see [`LICENSE`](./LICENSE).
