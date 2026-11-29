# Spec 03 — Typst Runtime, AST→`.typ` Compiler & Exporters (`dsh-galley`)

**Status:** decision-complete. The runtime evaluation is **already measured** — this spec cites
it, it does not re-derive it: [`../typst/02-runtime-evaluation.md`](../typst/02-runtime-evaluation.md)
(benchmark) and [`../typst/01-language-surface.md`](../typst/01-language-surface.md) (verified
0.14.2 language surface). Types from [01](./01-ast-and-store.md); receipts consumed by [02](./02-tools-and-inject.md) §2/§5.

## 1. Runtime: three arms, native primary (measured decision)

| Arm | Wraps | Package / binary | One-time | Cold compile (8p) | Warm recompile (8p) | Install |
|---|---|---|---|---:|---:|---|
| **Native N-API** (primary) | typst **0.14.2** | `@myriaddreamin/typst-ts-node-compiler@0.7.0` | **18.6 ms** (`NodeCompiler.create()`) | **4.5 ms** | **0.02–0.04 ms** (incremental cache) | ~51 MB (12 platform binaries via npm `optionalDependencies` — plain `npm install` picks the right one) |
| **WASM** (fallback) | typst **0.14.2** | `@myriaddreamin/typst.ts@0.7.0` + `typst-ts-web-compiler@0.7.0` | **~565 ms** (WASM instantiation, not font fetch) | **15–30 ms** | **2–7 ms** | ~30 MB (28 MB `.wasm`, all platforms) |
| **CLI** (reference/export) | typst **0.15.1** | vendored `typst-x86_64-unknown-linux-musl` static binary | 0 in-process (spawn per compile) | **~100 ms** | ~108 ms (no incremental cache) | ~53 MB/platform; only arm with `typst watch` |

Measured on this box, 2026-11-25, Node 24.22.3, 1/3/8-page A4 docs; pass/fail gate
satisfied (native 4.5/0.04 ms vs ≤10/≤1 ms; WASM 16–30/2–7 vs ≤50/≤10; CLI ~108 vs ≤150).
**Why native primary:** interactive proofing is the core UX — galley recompiles on every block
edit, and 0.02 ms warm makes the proof loop unthrottled; plus the only arm with a full
**synchronous** API (no `await` threading), in-memory sources (`mainFileContent`), and LRU
`evictCache`. WASM is a host-side fallback for sandboxes/exotic archs (the client pane never
compiles — it renders host-produced SVG). CLI stays the cross-version reference and the
`watch` arm.

**Selection:** default `native`; env-overridable `GALLEY_TYPST_ARM=native|wasm|cli`; on native
binary load failure the host logs and degrades to WASM automatically (no code change). Generated
`.typ` targets the **0.14.2 surface** (the intersection) so all arms compile it identically —
the CLI is one minor ahead (no `query` subcommand, `page` not locatable; see language-surface
§1/§8/§9) and is not the spec authority.

## 2. Renderer port (guardrail 6 — the only place arms are visible)

```ts
interface RenderDiagnostics { message: string; blockId: BlockId | null }
interface SheetRender {
  sheetId: SheetId
  pdf: Buffer
  svgPages: Buffer[]                 // one rich SVG per page (~170 KB/A4, measured)
  vector: string                     // vector format string (SVG-parseable)
  pages: number
  perPage: { wPt: number; hPt: number }[]   // A4 = 595×842 pt
  lastPageLineCount: number
  overflowLinesOnLastPage: number
  diagnostics: RenderDiagnostics[]
}
interface TypstArm {
  readonly id: 'native' | 'wasm' | 'cli'
  renderSheet(typ: string, assets: AssetFile[]): Promise<SheetRender>
  evict(): void
}
type AssetFile = { path: string; bytes: Buffer }   // resolved from the packet assets dir
```

The core (`src/typst/`, built standalone to `lib/typst-render.mjs` per guardrail 6) imports
**only** `node:` builtins and the
arm package — zero `@deepseek-ai/*` — so `node --test` runs it headless in < 2 s. Arm adapters:
native (sync API wrapped in async), wasm (`createTypstCompiler()`, vendored fonts, §9), cli
(write temp dir, spawn, parse outputs). The core also owns the **receipt derivation**
(§7) shared by all arms.

## 3. Document template

Each sheet compiles as its own document (per-sheet `targetPages` is only meaningful this way).
Generated preamble (0.14.2 surface, all blocks wrapped by §4.2):

```typ
// galley preamble — sheet s1 "Arbeitsblatt", A4, margins 2/2/2.5/2.5 cm, orientation portrait/landscape
#set page(paper: "a4", flipped: false, margin: (top: 2cm, bottom: 2cm, left: 2.5cm, right: 2.5cm))
#set text(size: 11pt, lang: "de")            // lang from packet; flipped: true when geometry.orientation === 'landscape'
#set par(justify: true, leading: 0.75em)
#set heading(numbering: none)
#show: default(catalog: false, tightness: 0)   // no orphaned headings
#let galley-b = elem(id: "", type: "")          // introspectable wrapper (§4.2)
#let galley-cloze = { hint: "" => box(width: calc.max((hint.len() + 2) * 1ch, 6ch), text(weight: "bold", "_"))) }
#let galley-callout = (tone, body) => { let (bg, bd) = (if tone == "info" (rgb("#e8f0fe"), blue)
  else if tone == "hint" (rgb("#e6f4ea"), green) else (rgb("#fce8e6"), red));
  box(inset: 8pt, fill: bg, stroke: (x: bd, width: 2pt), ..) }   // 18 named colors, no CSS names
#title[<sheet title>]                        // 0.14 metadata hook
```

Colors: the 18 named colors + constructors only (language-surface §4); every galley style uses
the constructor forms above, so user text can never smuggle a color name in.

## 4. AST → `.typ` compiler (deterministic; pure function `compileSheet(sheet, assets) → string`)

### 4.1 Block → construct mapping

| Block | Emits (preamble function `galley-b` wraps every block) |
|---|---|
| `header` | `#galley-b(id: "b1", type: "header")[ #table(columns: (auto, auto), stroke: none, … Fach/Klasse/Datum/Name rows …) \ <titel> ]` — label column 4 cm, value for `name` is underlined fill-in |
| `heading` | `#galley-b(id: "b9", type: "heading")[ #heading(level: <n>, numbering: <n or none>)[ <inline sequence> ] ]` — `numbering` from `numbered` (default true); catalog off (preamble §3) |
| `prose` | `#galley-b(id: "b2", type: "prose")[ <inline sequence> ]` |
| `source_text` | title (if any) as `#strong[…text…]`, then the inline sequence wrapped by the line-numbering construct §5.1 when `lineNumbers` is set |
| `task` | `#galley-b(id: "b5", type: "task")[ #galley-task(<n>)[ <inline sequence> ] ]` where `galley-task` prefixes the auto number (`<n>` = position among tasks on the sheet) |
| `table` | `#galley-b(…)[ #figure(#table(columns: (…), headers: (<header cells>), …rows…), caption: <title-if-any>) ]` — `figure` body is **positional** (language-surface §3) |
| `callout` | `#galley-b(…)[ #galley-callout(<tone>, <inline sequence>) ]` |
| `answer` | `#galley-b(…)[ <inline sequence> ]` (on the Erwartungshorizont sheet the sheet title already says "Erwartungshorizont"; no per-block prefix) |

`LayoutSlot` wrapping (applied **outside** `galley-b` so the block keeps its introspectable
identity): `full` → as-is; `media-right` →
`#grid(columns: (65%, 35%), columns-gutter: 12pt)[ <block>; #image("assets/a1.png", width: 35%) ]`;
`media-left` → reversed; `two-column` → `#grid(columns: (50%, 50%), columns-gutter: 12pt)[ <chunk1>; <chunk2> ]`
(chunk split at the balanced whitespace boundary, §5.4); `card-grid` → §5.2.

### 4.2 Block-ID attribution (errors & overflow map back to blocks)

Every block is wrapped: `#galley-b(id: "b3", type: "task")[ … ]` where
`galley-b = elem(id: "", type: "")` is a **custom element** (core Typst, verified 0.14.2).
Two attribution channels:

1. **Semantic:** `query(galley_b)` returns dicts with `id`, `type` and the element's position —
   the receipt (§7) maps each block to its page + offset natively (~0.02 ms, measured).
2. **Lexical:** before every block the compiler emits a marker comment `// @@g b3@@`; typst
   compile errors carry line numbers, which the compiler maps to the nearest preceding marker.
   `diagnostics = [{ message, blockId }]` — a math typo in `b6` reports `blockId: 'b6'`.

### 4.3 User-text escaping (the invariant: user input can NEVER break a compile)

**Rule: inline rich text is emitted in code mode as content blocks with string-literal text —
never as raw markup.** The inline compiler walks the `Inline[]` (spec 01 §2):

```
text    v  →  ["<s>"]          // s = typString(v): escape \ → \\, " → \", \n → \n, control chars → \u{hhhh}
strong  c  →  #strong([<compile(c)>])
emph    c  →  #emph([<compile(c)>])
code    v  →  #raw("<s>")      // raw's text is a required positional in 0.14 (verified)
cloze   h? →  #galley-cloze(hint: "<s|''>")
math    v  →  ["$<v>$"]        // v is math-mode source (no delimiters); trusted syntax, errors attributed (§4.2)
newline  →  #linebreak()
```

Because user text only travels inside `"…"` string literals, markup specials (`# * _ $ [ ] ( )`
backticks, escapes) are **impossible to inject**; the only escape surface is the two-character
string-literal escape, which `typString` handles exhaustively. Markup-mode shortcuts (§2.1 of the
language surface) are used **only** for compiler-emitted literals (headings, sheet titles).
`math.v` is the single trusted-syntax exception: malformed math → `GALLEY_TYPST_COMPILE_ERROR`
with `blockId` (by design, the model sees exactly which block's math broke).

### 4.4 Determinism

`compileSheet` is a pure function of `(sheet, assets, geometry)` — no timestamps, no random ids
(makers use block ids), stable ordering. Same packet rev ⇒ byte-identical `.typ` ⇒ the `.typ`
export IS the proof source (spec 02 §4.6) and tests diff golden `.typ` output.

## 5. Layout constructs (the hard ones)

### 5.1 Marginal line numbers (`lineNumbers: { every, start? }`) — 2-pass, our code

There is no built-in (language-surface §13: no line-level selector; `parsup`/`margin` fn do not
exist). Algorithm (runs only when `lineNumbers` is set; single pass otherwise):

1. **Measure pass:** compile the sheet normally; from `query(galley_b)` get the block's page +
   offset/bbox; from the page's SVG text runs (already parsed for §7) collect all runs inside
   the block's y-range → sort by y, cluster (tolerance 2 pt) → the exact rendered line y's.
2. **Place pass:** re-emit the block as `#grid(columns: (1.2ch, auto), columns-gutter: 6pt)` rows,
   one row per measured line, line content = the measured line's text (run texts concatenated),
   number label = `start + (lineIdx - 1) * 1` shown iff `lineIdx % every == 0` (5, 10, 15…).
   Line height is pinned to the measured height, so pass 2 reflows identically (content is
   byte-identical; only the grid scaffolding wraps it).
3. Cost: 2 compiles ≈ 9 ms native cold (4.5 × 2, measured) — invisible at galley cadence.
   Fallback: if measure pass finds 0 lines (empty block) → emit plain block, no numbers.

### 5.2 Cut-out card grids

`#grid(columns: <n>, columns-gutter: 8pt, rows-gutter: 8pt)[ cells ]` where each cell =
`#box(inset: 6pt, width: <cellW>, height: <cardHeightCm>cm, stroke: dashed(stroke: 1pt))[ <cell content> ]`
(`dashed` stroke is 0.14-safe). Cell width = (text width − gutters) / n; body items fill cells in
row-major order; overflow items spill to extra rows (card count is content-driven, not capped).

### 5.3 Media slots

`image("assets/a<id>", width: <widthCm?>cm?)` inside the §4.1 grid; missing asset →
`GALLEY_ASSET_NOT_FOUND` before compile (host-side check, never a typst error).

### 5.4 Two-column split

Inline body split into two chunks at the whitespace boundary nearest 50 % of total character
length (min chunk 8 chars; unbalanced short bodies stay single-column). Deterministic, no
hyphenation dependence.

## 6. Math & symbols (0.14.2-safe)

No TeX escapes: `\int`, `\sqrt`, `\sum` do not exist — use `sym.int`, `sym.sqrt`, `sym.sum`,
or Unicode directly in `math.v` (language-surface §7). The compiler does **not** translate TeX:
`math.v` is authored in Typst math syntax (the skill teaches this); a model that emits `\int`
gets a clean attributed compile error and can self-correct.

## 7. Receipt derivation (shared by all arms; the Fahnenabzug contract)

From each render: `pages = svgPages.length`; `perPage` from each SVG root `width`/`height`
(pt); `lastPageLineCount` = y-clustering of the last page's SVG `<text>` runs (tolerance 2 pt,
distinct baselines); `overflowLinesOnLastPage = targetPages != null && pages > targetPages
? lastPageLineCount : 0`. Block→page map from `query(galley_b)` (§4.2). This is the
`{ pages, overflowLinesOnLastPage, staleDependents }` receipt the tools return (spec 02 §2) —
the model sees page overflow **without a vision model**.

## 8. `.docx` exporter (deterministic, in-process, `docx` npm package)

AST → OOXML rules (same block order as `.typ`):

| Block | Word construct |
|---|---|
| `header` | 2-column **borderless** table (4 cm label col): Fach/Klasse/Datum/Name rows, `name` value underlined |
| `heading` | real Word heading (`HeadingLevel` 1–3) → navigation pane + outline fidelity; numbering cosmetic (v1: unnumbered in Word, numbered in proof) |
| `prose` | paragraphs; `strong`→bold runs, `emph`→italic, `code`→monospace, `cloze`→underlined blank run, `math`→ `docx` `Math` run (v1 fallback: italic text if formula unsupported) |
| `source_text` | paragraph; `lineNumbers` → Word **section** line numbers (`w:lineNumbers`, `line: <every>`) — known documented divergence from the typst per-block proof |
| `task` | numbered paragraph ("1. …") via the library's numbering definition, same counter as `.typ` (position-based) |
| `table` | real `Table` with bold header row, all borders |
| `callout` | paragraph with left border (3 pt) + light shading (same tone colors as §3, converted to hex) |
| `answer` | paragraph, `Lösung:` prefix when `dependsOn` non-empty (prefix shows the task number) |
| `media-left/right` | **borderless 2-column table** `[[body, image]]` / `[[image, body]]`, widths 35/65 cm-split, `TableCellBorders` none — no floating anchors, Word can't scramble them |
| `two-column` | borderless 2-column table, §5.4 split |
| `card-grid` | n-column table, **thin single-line borders** (cut-guide approximation in print) |

**AI-assistance metadata** (core + custom properties): `title` = sheet title, `creator` /
`lastModifiedBy` = `dsh-galley`, `comments` = `Co-authored with DeepSeek Harness (dsh-galley);
AI-assisted blocks: <list of block ids with origin=agent>`, custom property `AIAssistance: true`.
Export is byte-deterministic for a fixed rev except ZIP timestamps (fixed to a constant).

## 9. `.typ` / `.tex` / `.md` exporters & fonts

- `.typ`: `compileSheet` output verbatim (the print source).
- `.md`: blocks → markdown (header → metadata table + `# title`; prose → paragraphs; task →
  numbered list; table → GFM; callout → blockquote; cloze → `____`; math → `$…$`), one file per sheet.
- `.tex`: header → metadata lines + `\title`-style block; prose/task/answer → sections/items;
  table → `tabular`; media → `\includegraphics` (side-by-side via `minipage` 65/35); v1 =
  "readable source", not typesetting fidelity.
- **Fonts (offline-first, compact bundle — M2.5/M4 revision):** never fetch fonts via `postinstall`
  or CDN at runtime (breaks offline/school networks and Electron notarization). Native arm
  (`@myriaddreamin/typst-ts-node-compiler`) already embeds New Computer Modern + Latin/German
  umlauts (`ÄÖÜß`) + math glyphs offline (verified on `:3090`). For clean sans/serif typography and
  WASM fallback parity, M4 ships **one compact (~1 MB) open-licensed font pair** inside `fonts/`
  loaded locally by Native/WASM/CLI (`TYPST_FONT_PATHS`) rather than a 30 MB asset pack.

## 10. Decision log

| Decision | Value |
|---|---|
| Primary arm | Native N-API 0.7.0 (typst 0.14.2) — 18.6 ms create / 4.5 ms cold / 0.02 ms warm (measured) |
| Fallback | WASM 0.7.0 (565 ms init / 15–30 ms cold) on native load failure; env override `GALLEY_TYPST_ARM` |
| Reference/export | vendored CLI 0.15.1 (only `watch` arm) |
| Language target | 0.14.2 surface (intersection), generated by a pure `compileSheet` |
| Block attribution | `galley-b` custom element (`query`) + `// @@g <id>@@` markers → `blockId` in diagnostics |
| Escaping | string-literal-only inline emission; `typString` exhaustive; `math.v` = trusted syntax |
| Line numbers | 2-pass measure/place (≈9 ms native), grid + counter, 0.14.2-safe |
| Receipt | pages/perPage/lastPageLineCount/overflowLinesOnLastPage from SVG + `query` |
| docx | `docx` package, borderless tables for media/headers, `heading` → real Word heading styles, AI metadata block |
| Fonts | vendored `typst-assets` text pack, offline-deterministic |
