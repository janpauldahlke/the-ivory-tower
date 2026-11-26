# dsh-regisseur

> **Status:** `0.0.1` (M0 Dual-Face Skeleton — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness))

Cache-safe single-agent Studio orchestrator for DeepSeek Harness: Functional Gears, tail compass, exit gates, strict tool schemas, and BM25 Tail Tool Gateway.

## Bounded Context (*Fachlichkeit*)

Hooks into agent/pre-step, ctx.tools.guard, and agent/turn-stopping so Functional Gears (Sprechstunde, Recherche, Werkstatt, Lektorat) and 50+ long-tail BM25 studio tools operate without ever mutating token-0 system prompts or invalidating KV caches.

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
