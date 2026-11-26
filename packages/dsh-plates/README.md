# dsh-plates

> **Status:** `0.0.1` (M0 Dual-Face Skeleton — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))

Deterministic vector plate & figure generator for DeepSeek Harness: declarative timelines, charts, causal schemas, and exercise boxes rendered to print-grade SVG.

## Bounded Context (*Fachlichkeit*)

Named after engraved letterpress plates (Bildtafeln): compiles compact declarative JSON specs into crisp, offline-font vector SVGs ready for dsh-galley media slots and Typst PDF/DOCX export.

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
