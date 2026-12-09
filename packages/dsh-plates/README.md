# dsh-plates

> **Status:** `0.1.4` — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

Deterministic vector plate & figure generator for DeepSeek Harness: declarative timelines, charts, causal schemas, and exercise boxes rendered to print-grade SVG.

## Bounded Context

Named after engraved letterpress plates (Bildtafeln): compiles compact declarative JSON specs into crisp, offline-font vector SVGs ready for dsh-galley media slots and Typst PDF/DOCX export.

- **English-first, domain-neutral core:** Tool schemas, error codes, and UI chrome stay domain-neutral and provider-agnostic (`llama.cpp` local *and* OpenRouter / cloud).
- **Zero runtime npm dependencies:** Pure TypeScript math + Node built-ins. No `d3`, `chart.js`, `canvas`, or `sharp`.
- **Token-safe tray:** Raw SVG never returns in LLM tool receipts; plates live under `<cwd>/.dsh/plates/` as `plt-<8hex>` with Galley staging + TTL/LRU GC.
- **Dual-face packaging:** `lib/index.js` (Cordis host) + `lib/client.js` (ModuleLoader sidebar board) + `lib/core.mjs` (hermetic `node --test`).

## Plate archetypes

| Kind | Variants |
|---|---|
| `timeline` | horizontal / vertical spines, optional era bands |
| `chart` | bar, horizontal-bar, stacked-bar, line (Heckbert ticks, dual-encoded series) |
| `flow` | linear, layered DAG, cause-effect, cycle, matrix-2x2 |
| `exercise` | matching, sequence-boxes, venn-2, word-bank |

## Tail tools (`StudioTailToolProvider`)

`plates_timeline` · `plates_chart` · `plates_flow` · `plates_exercise` · `plates_manage` — closed flat schemas (`additionalProperties: false`), category `plates`.

## Development

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test "test/**/*.test.mjs"
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
