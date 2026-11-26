# dsh-compaction-studio

> **Status:** `0.0.1` (M0 Dual-Face Skeleton — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))

Language-preserving editorial, research, and curriculum conversation compaction backend for DeepSeek Harness.

## Bounded Context (*Fachlichkeit*)

Replaces hardcoded English code-summary checkpoints with selectable studio compaction templates (editorial, research, unit-planning) that preserve the session's natural language, active Galley packets, and vetted source hashes while keeping warm KV-cache prefixes.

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
