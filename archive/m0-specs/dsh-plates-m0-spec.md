# `dsh-plates` — Specification (`v0.1.0`)

Decision-complete implementation spec for **`dsh-plates` (`v0.1.0`)** in The Ivory Tower studio stack (Target Worker: **Lane 2 — Cursor Auto**). Every `@deepseek-ai/deepseek-harness` (`dsh`), `dsh-galley`, `dsh-ivory-shell`, and `StudioTailToolProvider` contract required to build, typecheck, test, and verify this package is documented right here, in `agent/DSH_PLUGIN_CONTRACT.md`, and in `agent/STUDIO_CONTRACTS.d.ts` — **do not grep or read `../` sibling repositories**.

---

## 1. Purpose & Strict Brick Boundaries

Named after engraved letterpress plates (*Bildtafeln*) set alongside movable type in a galley tray, `dsh-plates` compiles compact declarative specs into **deterministic, print-grade, copier-safe vector SVGs** with zero runtime npm dependencies:

1. **Four Visual Plate Archetypes (`src/core/renderers/`):**
   - **`timeline`:** Historical & process timelines (horizontal alternating-card spine or vertical date-rail spine, optional era bands).
   - **`chart`:** Quantitative print charts (`bar`, `horizontal-bar`, `stacked-bar`, `line` — up to 4 dual-encoded series, Heckbert nice ticks, negative values, optional target reference line).
   - **`flow`:** Structured causal & conceptual schemas (`linear`, `layered` bounded DAG with column-port Béziers, `cause-effect` 3-column hub, `cycle` ellipse, `matrix-2x2` quadrants).
   - **`exercise`:** Spatial worksheet widgets that complement (never duplicate) Galley's native inline `cloze` and `table` blocks (`matching` with FNV-1a deterministic right-column shuffle + optional solution lines, `sequence-boxes` with handwriting baselines, `venn-2` diagram, and `word-bank` chip tray).
2. **Zero-Token Disk Tray (`PlateStore` in `<cwd>/.dsh/plates/`) + Housekeeping:**
   - Raw `<svg>` XML (`5–30 KiB`) is **never** returned in LLM tool receipts (saving thousands of KV-cache tokens).
   - Every plate persists on local disk under `<cwd>/.dsh/plates/` addressed by a stable `plateId` (`plt-<8hex>`) supporting full CRUD: create, in-place update (`plateId`), Galley packet staging (`addAsset` with in-place overwrite of the linked `a<N>` slot), standalone export (`<cwd>/plates-exports/`), delete, and **automatic TTL + LRU orphan garbage collection**.
3. **Pure `StudioTailToolProvider` Encapsulation (`ctx.plates`):**
   - Registers **zero** tools on `ctx.tools` (protecting Token-0 Prime-11 KV cache).
   - **Never** imports or mentions `dsh-regisseur` or Functional Gears (`sprechstunde | recherche | werkstatt | lektorat`).
   - Provides `ctx.plates` implementing `StudioTailToolProvider` (`category: 'plates'`, 5 closed flat-schema tail tools compatible with OpenRouter `strict: true` and `llama-server` GBNF) plus programmatic `renderPlate` and `getStore`.
4. **Lightweight `Plates` Right-Sidebar Board & Shelf Badge (`src/client/`):**
   - Registers companion shelf item `'plates-board'` on optional `ctx.ivoryShell` and a calm **`Plates`** (`Bildtafeln`) right-sidebar tab (`TAB_ID = 'plates'`, `order: 295`) rendering crisp native `<img src="/api/plates/svg?..." />` previews (`0` Typst overhead) with `[Stage to Document]`, `[Export .svg]`, `[Delete]`, and `[Clean drafts]`.

### Explicit Non-Goals & Anti-Trap Rules (`v0.1.0`)
- **ZERO runtime npm dependencies:** Do **not** install `d3`, `chart.js`, `dagre`, `elkjs`, `canvas`, `sharp`, or `puppeteer`. Use pure TypeScript math + Node built-ins (`node:crypto`, `node:fs`, `node:http`, `node:path`).
- **NO unconstrained Sugiyama arbitrary-graph router:** Follow the exact column/port Bézier formulas in §3.4.3 so arrows never slice through node boxes.
- **NO printer/color-profile settings UI:** Document-wide print profiles belong to `dsh-galley`. `dsh-plates` makes its single default house palette inherently B&W-copier-safe via dual encoding (color + luminance + line dash/marker shape + bar keyline/hatch).
- **NEVER `import` from `../../agent/*` inside `src/`:** `agent/` is gitignored and excluded from npm tarballs. Mirror required duck-typed interfaces inside `src/shared/types.ts` and `src/types.d.ts`.
- **Non-blocking compatibility with `dsh-galley` (`0.2.1` and `0.2.2+`):** Never hard-depend on `dsh-galley` at compile time. Guard optional methods (`galleyStore.removeAsset?.(...)`) so `dsh-plates` works standalone, with `0.2.1`, and with `0.2.2` (`mode: 'media-below'`).

---

## 2. Exact Upstream & Sibling Contracts (Do Not Guess)

### 2.1 Critical Cordis Runtime Rules
1. **Cordis Proxy Trap:** Never read `ctx.galley`, `ctx.webServer`, or `ctx.ivoryShell` directly unless injected — Cordis throws `Error: cannot get property "..." without inject`! Keep top-level `export const inject: string[] = []` in `src/host/index.ts`, provide `ctx.plates` synchronously in `apply(ctx)`, and attach optional peers via `ctx.inject(['webServer'], ...)`, `ctx.inject(['galley'], ...)`, and `ctx.inject(['ivoryShell'], ...)` (with safe unit-test helper fallback only via `typeof ctx.get === 'function' ? ctx.get('...') : undefined`).
2. **`ctx.effect` Disposer Return Trap:** `ctx.effect(fn, label)` runs `fn()` **immediately** on mount and treats its **return value** as the teardown disposer:
   ```ts
   const unregister = innerCtx.webServer.register({ kind: 'exact', path: '/api/plates/health', handler })
   innerCtx.effect(() => unregister, 'plates: /api/plates/health')
   // WRONG BUG: innerCtx.effect(() => { unregister() }) -> immediately unregisters on mount!
   ```
3. **No `.css` Sidecar Output:** `dsh-client-modules` loads only `lib/client.js`. Keep styles in a TypeScript string and mount `<style data-dsh-plates>` via `ctx.effect` in `src/client/index.tsx`.

### 2.2 `StudioTailToolProvider` Contract (Mirror in `src/shared/types.ts`)
Notice `StudioTailToolPropertySchema` intentionally permits **only flat primitives and primitive arrays** (no nested `object`s or `anyOf` — because `studio_call_tool` already wraps arguments in `argsJson: string`!):
```ts
export type StudioToolCategory =
  | 'archive-intake'
  | 'archive-admin'
  | 'planning'
  | 'plates'
  | 'review'

export interface StudioTailToolPropertySchema {
  readonly type: 'string' | 'number' | 'integer' | 'boolean' | 'array'
  readonly description: string
  readonly enum?: readonly string[]
  readonly items?: {
    readonly type: 'string' | 'number' | 'integer' | 'boolean'
    readonly enum?: readonly string[]
  }
  readonly minimum?: number
  readonly maximum?: number
}

export interface StudioTailToolSchema {
  readonly type: 'object'
  readonly properties: Readonly<Record<string, StudioTailToolPropertySchema>>
  readonly required: readonly string[]
  readonly additionalProperties: false
}

export interface StudioTailToolExecContext {
  readonly cwd?: string
  readonly sessionId?: string
  readonly signal?: AbortSignal
}

export interface StudioTailToolDescriptor {
  readonly name: string
  readonly owner: string
  readonly category: StudioToolCategory
  readonly description: string
  readonly searchTerms: readonly string[]
  readonly parametersSchema: StudioTailToolSchema
  execute(
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> | Record<string, unknown>
}

export interface StudioTailToolProvider {
  listTailTools(): readonly StudioTailToolDescriptor[]
  executeTailTool(
    name: string,
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>>
}
```

### 2.3 Optional `ctx.galley` & `ctx.ivoryShell` Seams (Duck-Typed)
```ts
export interface GalleyAssetMetaLike {
  readonly id: string
  readonly path: string
  readonly bytesSha256: string
  readonly mimeType: string
  readonly widthPx?: number
  readonly heightPx?: number
}

export interface GalleyBlockSlotLike {
  readonly mode: string
  readonly asset?: { readonly id: string; readonly path: string; readonly alt: string; readonly widthCm?: number }
}

export interface GalleyBlockLike {
  readonly id: string
  readonly type: string
  readonly slot?: GalleyBlockSlotLike
}

export interface GalleyPacketLike {
  readonly id: string
  readonly title: string
  readonly rev: number
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, {
    readonly id: string
    readonly title: string
    readonly blocks: readonly GalleyBlockLike[]
  }>>
  readonly assets: Readonly<Record<string, GalleyAssetMetaLike>>
  readonly nextAssetSeq?: number
}

export interface GalleyPreflightWarningLike {
  readonly code: string
  readonly severity: 'info' | 'warn' | 'error'
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export interface GalleyStoreLike {
  load(packetId: string): GalleyPacketLike | null
  addAsset?(packetId: string, meta: GalleyAssetMetaLike, bytes: Buffer, opts?: { bumpRev?: boolean }): GalleyAssetMetaLike
  readAsset?(packetId: string, assetId: string): Buffer | null
  /** Present in `dsh-galley@0.2.2+`; always call via optional chaining `store.removeAsset?.(...)`. */
  removeAsset?(packetId: string, assetId: string, opts?: { bumpRev?: boolean }): boolean
}

export interface GalleyServiceLike {
  /** CRITICAL: `check` MUST be synchronous (returns array, NEVER a Promise!). */
  registerPreflight(id: string, check: (packet: GalleyPacketLike, cwd: string) => GalleyPreflightWarningLike[]): () => void
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
}

export interface IvoryShellServiceLike {
  registerShelfItem(item: {
    readonly id: string
    readonly section: 'sources' | 'unit-plan' | 'custom'
    readonly label: { readonly en: string; readonly de?: string }
    readonly badge?: string | number
    readonly rightTabKind?: string
  }): () => void
}
```
- **Exact `GalleyStore.addAsset` Mechanics:**
  - `MAX_ASSETS_PER_PACKET = 20` (`a1`..`a20`).
  - `addAsset(packetId, meta, svgBytes, { bumpRev: true })` writes `<packetDir>/assets/${assetId}.svg` (`meta.path = "assets/${assetId}.svg"`, `meta.mimeType = "image/svg+xml"`).
  - **In-Place Overwrite:** When `meta.id` already exists in `packet.assets`, `addAsset` overwrites that file in place without consuming an extra slot toward the `20`-asset cap!
  - **New Slot Allocation:** When staging a plate not yet mounted in `packetId`, compute next free `a<N>` starting at `packet.nextAssetSeq ?? 1` (`while (\`a\${n}\` in packet.assets) n++`). If `Object.keys(packet.assets).length >= 20`, return `{ ok: false, code: 'PLATES_GALLEY_ASSET_LIMIT', message: 'Packet already holds the maximum 20 assets; delete or reuse an existing plateId.' }`.

---

## 3. Visual Craft, Copier-Safe Palette, Metrics & SVG Compilers (`src/core/`)

### 3.1 Configuration (`PlatesConfig` in `src/core/config.ts`)
```ts
export interface PlatesConfig {
  /** Enable plugin surfaces. Default: `true`. */
  readonly enabled?: boolean
  /** Auto-prune unmounted draft plates older than N hours (`1..720`). Default: `24`. */
  readonly unmountedTtlHours?: number
  /** Max unmounted draft plates kept per Course (`4..200`, LRU by `updatedAt`). Default: `24`. */
  readonly maxUnmountedDrafts?: number
}
```
- `resolvePlatesConfig(rawConfig)`: rejects unknown top-level keys with `Error('PlatesConfig: unknown key "..."')` and validates numeric ranges.

### 3.2 Copier-Safe Palette & Typst Reserved-Hex Sanitizer (`src/core/palette.ts`)
1. **CRITICAL Typst Block-Anchor Hex Rule (`#010000..#ff0000` Forbidden!):**
   - `dsh-galley` emits `#place(rect(..., fill: rgb((i + 1) & 0xff, 0, 0)))` (`#010000` through `#ff0000`) to map blocks to pages.
   - Implement `isReservedTypstAnchorHex(hex: string): boolean` matching `/^#(?!000000)[0-9a-f]{2}0000$/i` (and 3-digit `#f00`..`#100` equivalents) and `assertSafeSvgMarkup(svg: string): void` verifying no `fill` or `stroke` in emitted SVG ever contains a reserved `#XX0000` hex!
2. **Engraved Ivory Palette (`PLATES_PALETTE`):**
   - Surface & Ink:
     - `bg`: `'#FAF7F2'` (warm Ivory paper background rect, `rx="6"`, `stroke="#E3DCD0"`)
     - `cardBg`: `'#FFFFFF'`
     - `subtleBg`: `'#F3EDE2'`
     - `ink`: `'#1C1917'`
     - `inkMuted`: `'#57534E'`
     - `gridLine`: `'#E3DCD0'`
     - `axisLine`: `'#78716C'`
     - `writeRule`: `'#CFC6B8'` (student handwriting rule lines)
   - **4 Dual-Encoded Data Series (`SERIES_STYLES[0..3]` — B&W Digital Copier Safe):**
     | Index | Name | Fill / Stroke Hex | Line `stroke-dasharray` | Point Marker | Multi-Series Bar Pattern |
     |---|---|---|---|---|---|
     | `0` | `ink` | `#1C1917` | *(solid)* | `circle` (`r=4`) | Solid `#2E2A27` + `1px #1C1917` |
     | `1` | `slate` | `#2B5B84` | `7,4` | `square` (`7×7`) | `#2B5B84` + diagonal white/25% hatch `<pattern id="plt-pat-1">` |
     | `2` | `vermilion` | `#B3402A` | `2.5,3.5` | `diamond` (`r=4.5`) | `#B3402A` + reverse-diagonal hatch `<pattern id="plt-pat-2">` |
     | `3` | `sage` | `#3D6B4F` | `9,3.5,2.5,3.5` | `triangle` (`r=5`) | `#3D6B4F` + horizontal stripe `<pattern id="plt-pat-3">` |
   - **Semantic Node Tones (`PlateTone = 'default' | 'accent' | 'verified' | 'info' | 'muted'`):**
     - `default`: fill `#FFFFFF`, border `#1C1917` (`1.2px`)
     - `accent` (aliases `warn`/`correction`): fill `#FDF3F1`, border `#B3402A` (`1.6px`)
     - `verified` (alias `positive`): fill `#EFF6F1`, border `#3D6B4F` (`1.5px`)
     - `info`: fill `#EEF4F9`, border `#2B5B84` (`1.5px`)
     - `muted`: fill `#F3EDE2`, border `#8A8379` (`1px`, dashed `4,3`)

### 3.3 Bundled Fonts, XML Escaping & Offline Text Metrics (`src/core/xml.ts` & `src/core/metrics.ts`)
1. **Bundled Typst Font Stack Rule (Caught from `dsh-galley` `fonts.ts`):**
   - `dsh-galley` bundles `LiberationSans-Regular.ttf`, `LiberationSans-Bold.ttf`, `LiberationSans-Italic.ttf`, `LiberationSerif-Regular.ttf` *(Regular ONLY — no Bold Serif!)*, and `LiberationMono-Regular.ttf`.
   - Therefore:
     - `FONT_SANS = "'Liberation Sans', Arial, Helvetica, sans-serif"` — use for **all** bold titles, axis labels, node labels, numbers, and badges (`font-weight="400"` or `"700"`).
     - `FONT_SERIF = "'Liberation Serif', Georgia, serif"` — use **only** at `font-weight="400"` (e.g. optional italic/regular subtitle or caption; never `"700"`/`"bold"`).
     - `FONT_MONO = "'Liberation Mono', monospace"` — optional date/code badges at `font-weight="400"`.
2. **Root `<svg>` & XML Escaping (`xml.ts`):**
   - `escapeXml(raw: string): string` strips illegal XML 1.0 control chars (`[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]`) and escapes `&`, `<`, `>`, `"`, `'`.
   - Every generated SVG MUST start with exact numeric pixel `width`, `height`, and `viewBox` on `<svg>`:
     ```xml
     <svg xmlns="http://www.w3.org/2000/svg" width="680" height="264" viewBox="0 0 680 264" role="img" aria-label="...">
     ```
     (`width` and `height` MUST be positive integers `>= 80` so both Typst and `.docx` `probeImageDimensions` measure exact aspect ratios!)
3. **Canonical Canvas Sizes (`PlateSize = 'full' | 'side'`):**
   - `'full'` (default): `widthPx = 680` (~165 mm full A4 text column; outer padding `20px`).
   - `'side'`: `widthPx = 260` (~58 mm `media-right`/`media-left` 35% side column; outer padding `12px`, single-column layouts enforced).
4. **Offline Character-Width Table & Deterministic Line Wrapper (`metrics.ts`):**
   - `measureTextPx(text: string, fontSizePx: number, bold = false): number`:
     - Sum per-codepoint advance factors (`em` units calibrated to `Liberation Sans`):
       - Space `' '`: `0.28`
       - Narrow `i l j I ! | . , : ; ' \` () []`: `0.30`
       - Semi-narrow `f t r - / "`: `0.36`
       - Digits `0-9` + `+ = < > ~ ^`: `0.56`
       - Standard lowercase `a-e g h k n-q s u-z ä ö ü`: `0.54`
       - Wide lowercase `m w ß`: `0.80`
       - Standard uppercase `A-H J-L N-V X-Z Ä Ö Ü`: `0.69`
       - Wide uppercase & symbols `M W % @ & — …`: `0.90`
       - Any other char / CJK / emoji fallback: `0.75`
     - Multiply total by `fontSizePx * (bold ? 1.07 : 1.02)`.
   - `wrapTextLines(text: string, maxWidthPx: number, fontSizePx: number, opts?: { bold?: boolean; maxLines?: number }): string[]`:
     - Normalizes whitespace, splits into words, and packs greedily up to `maxWidthPx`.
     - **German Compound / Long-Token Split:** If a single token exceeds `maxWidthPx`, split first on existing `-` / `/` boundaries; if a segment still exceeds `maxWidthPx`, slice cleanly by character width appending `'-'` so long words (*Industrialisierungsphase*, *Reichsgründung*) never protrude outside card borders!
     - If `opts.maxLines` is exceeded, truncate the final kept line cleanly to fit with `'…'`.

---

### 3.4 Exact Micro-DSL Parsers & 4 Geometry Engines (`src/core/renderers/`)

Every plate supports common optional header/footer fields:
- `title: string` (required, `1..140` chars; wrapped bold `15px` `FONT_SANS` on `'full'`, `13px` on `'side'`)
- `subtitle?: string` (wrapped `11.5px` `#57534E`)
- `caption?: string` (bottom source/note line `10px` `#57534E`, e.g. `"Source: Destatis (2025)"`)
- `size?: 'full' | 'side'` (default `'full'`)

#### 3.4.1 `timeline` (`src/core/renderers/timeline.ts`)
- **Micro-DSL (`parseTimelineEvent`):**
  - `events: string[]` (`2..16` items). Format: `"DATE | TITLE | DETAIL? | TONE?"` (split on `|`, max 4 parts: if `> 4` pipes appear, join parts `2..last-1` or keep extra pipes in `detail` unless the final token matches a valid `PlateTone` `default|accent|verified|info|muted|warn`).
  - Validation: empty `DATE` or `TITLE` returns `PlateCompileError('PLATES_INVALID_EVENT', 'Event #2 must follow "DATE | TITLE | DETAIL? | TONE?".')`.
  - Optional `eraBands?: string[]` (`0..6` items): `"START_INDEX_OR_DATE | END_INDEX_OR_DATE | ERA_LABEL"`.
- **Orientation (`'auto' | 'horizontal' | 'vertical'`, default `'auto'`):**
  - `'auto'` resolves to `'horizontal'` **iff** `size === 'full' && events.length <= 6 && events.every(e => (e.detail?.length ?? 0) <= 90)`; otherwise `'vertical'` (`size === 'side'` **always** forces `'vertical'` so cards stay wide enough to read!).
- **Deterministic Geometry:**
  - **`horizontal` (`width = 680`, `2..6` events):**
    - Evenly spaced anchor x-positions `x_i` across `[margin + cardW/2 .. 680 - margin - cardW/2]` where `cardW = Math.min(196, Math.floor((640 - 16) / Math.ceil(N / 2)) - 12)` so two adjacent top-row cards (`i = 0, 2, 4`) or bottom-row cards (`i = 1, 3, 5`) have **strictly non-overlapping `[x_i - cardW/2, x_i + cardW/2]` intervals**!
    - Compute max wrapped card height for top-row events (`topCardMaxH`) and bottom-row events (`botCardMaxH`) *first*, place spine at `spineY = headerBottom + topCardMaxH + stemLen (22px)`, draw optional subtle shaded era band behind spine, draw horizontal spine + directional end arrow, vertical stems + circular tone markers (`r = 5.5`), and rounded event cards (`DATE` bold pill + wrapped `TITLE` + wrapped `DETAIL`). Total `heightPx = spineY + stemLen + botCardMaxH + footerH + 20`.
  - **`vertical` (`2..16` events):**
    - Left date column (`dateColW = size === 'full' ? 108 : 64`), spine at `spineX = pad + dateColW + 14`, card right of spine (`cardX = spineX + 16`, `cardW = widthPx - cardX - pad`).
    - Stack cards top-to-bottom (`gap = 10px`) with dynamic wrapped heights, connecting each card's top-aligned node circle on `spineX` to its right-aligned `DATE` label on the left rail.

#### 3.4.2 `chart` (`src/core/renderers/chart.ts`)
- **Micro-DSL (`parseChartSeries`):**
  - `chartType: 'bar' | 'horizontal-bar' | 'stacked-bar' | 'line'`
  - `xLabels: string[]` (`1..24` non-empty category labels)
  - `series: string[]` (`1..4` items). Format: `"Series Name: v1, v2, v3"` (split on **first** `:` — if no `:` is present and `series.length === 1`, name defaults to `""` and the whole string parses as comma-separated finite numbers).
  - Validation:
    - Each value parsed via `Number(tok.trim())`; `NaN` or `±Infinity` → `PLATES_INVALID_NUMBER`.
    - `values.length !== xLabels.length` → `PLATES_SERIES_LENGTH_MISMATCH` (`'Series "Exports" has 3 values, expected 4 to match xLabels.'`).
    - `stacked-bar` with mixed positive and negative values in the same category → allowed via separate positive/negative stack accumulators (or clamp/validate cleanly).
- **Heckbert Nice-Tick Scale (`computeNiceScale(minVal, maxVal, targetTicks = 5)`):**
  - Always include `0` in `[domainMin, domainMax]` for `bar`, `horizontal-bar`, and `stacked-bar` unless explicit `yMin` / `yMax` overrides it; for `line`, include `0` when `minVal >= 0 && minVal <= maxVal * 0.25`, else pad domain by `8%`.
  - If `domainMin === domainMax` (e.g. all zeros), expand to `[0, 10]` (or `[v - 1, v + 1]`).
  - Step = nice multiple `{1, 2, 2.5, 5, 10} × 10^floor(log10(span / targetTicks))`; emit crisp formatted tick labels (`formatNumber`: strips floating-point noise like `0.30000000000000004`, appends `unit` when provided).
- **Deterministic Geometry:**
  - Include `<defs>` hatch `<pattern>`s whenever `series.length > 1` on bar/stacked-bar charts.
  - Top legend row (`series.length > 1` or non-empty single series name) showing each series swatch + dash/marker preview.
  - Plot box with subtle `#E3DCD0` gridlines, `#1C1917` `1.2px` zero-baseline when `0` is inside domain, optional `goalValue` + `goalLabel` horizontal dashed reference line (`#B3402A`), and wrapped/staggered x-axis labels (if `xLabels` wrap exceeds horizontal slot on vertical `bar`/`line`, rotate labels `-30deg` around anchor with extra bottom margin so nothing clips!).
  - Direct value labels (`showValues?: boolean`, default `true` when `xLabels.length * series.length <= 12`).

#### 3.4.3 `flow` (`src/core/renderers/flow.ts` — Deterministic Port Geometry)
- **Micro-DSL (`parseFlowNode`, `parseFlowEdge`):**
  - `layout: 'linear' | 'layered' | 'cause-effect' | 'cycle' | 'matrix-2x2'`
  - `direction?: 'LR' | 'TB'` (default `'LR'`; forced `'TB'` when `size === 'side'` and `layout` is `'linear'` or `'layered'`).
  - `nodes: string[]` (`2..16` items): `"id | Label | Sublabel? | tone?"` (duplicate `id` → `PLATES_DUPLICATE_NODE`).
  - `edges?: string[]` (`0..24` items): `"fromId -> toId | label?"` (solid forward), `"fromId --> toId | label?"` (dashed forward), `"fromId <-> toId | label?"` (bidirectional). Unknown `fromId`/`toId` → `PLATES_UNKNOWN_NODE`.
- **5 Non-Colliding Layout Formulas:**
  1. **`linear`:** If `edges` is omitted, auto-chain `nodes[0] -> nodes[1] -> ... -> nodes[n-1]`. On `'LR'` (`full`), place up to `4` nodes per row (if `5..8`, wrap into a clean 2-row boustrophedon/snake grid with rounded turn arrow!); on `'TB'` or `'side'`, stack single-column vertically with `32px` arrow gaps.
  2. **`layered` (`2..12` nodes):**
     - Run Kahn's topological sort to assign `rank[u] = max(rank[pred] + 1)` (`0` for sources). If visited count `< nodes.length`, fail cleanly with `PLATES_FLOW_CYCLE` (`'Cycle detected in layered diagram; set layout="cycle" for feedback loops.'`).
     - Order nodes within each rank by 1-pass barycenter (average index of predecessors in `rank - 1`, preserving input order on ties).
     - Position ranks as columns (`LR`, `alleyGap = 68px`) or rows (`TB`, `alleyGap = 52px`).
     - **Arrow Routing:** Adjacent-rank edges (`rank[v] === rank[u] + 1`) connect `u`'s output port (staggered vertically by ±6px per outgoing edge) to `v`'s input port via cubic S-curve `M x1 y1 C mx y1, mx y2, x2 y2` (`mx = (x1 + x2) / 2`), rendering optional edge `label` inside a `#FAF7F2` rounded pill at `(mx, (y1 + y2) / 2)`. Long-span edges (`rank[v] > rank[u] + 1`) route over a dedicated `26px` top bypass lane above `minNodeY` (`M x1 topPortY C x1 laneY, x2 laneY, x2 topPortY`) so curves **never** cross intermediate node boxes!
  3. **`cause-effect` (`3..11` nodes):**
     - Central target node = node with both incoming and outgoing edges (or `nodes[0]` if none/edges omitted). Nodes with edges `-> center` go into Column 1 (*Causes*); nodes with edges `center ->` go into Column 3 (*Effects*); if `edges` is omitted, split `nodes[1..]` evenly between Causes and Effects! Renders subtle column headers (`Causes` / `Focus` / `Effects` or user `axisLabels`) and smooth S-curve connectors into/out of the central box.
  4. **`cycle` (`3..6` nodes):**
     - Arrange nodes evenly on an ellipse starting at `-90°` (12 o'clock) clockwise; if `edges` is omitted, connect `i -> (i + 1) % N`. Connect consecutive nodes via outward-bowed quadratic Bézier arcs along the perimeter with tangent `<marker>` arrowheads so arrows never cut across boxes.
  5. **`matrix-2x2` (exactly `4` nodes):**
     - Render a 2×2 framed grid (`nodes[0]=top-left`, `nodes[1]=top-right`, `nodes[2]=bottom-left`, `nodes[3]=bottom-right`) with optional axis labels (`axisLabels?: string[]` → `[xLeft, xRight, yTop, yBottom]` or `[xAxis, yAxis]`).

#### 3.4.4 `exercise` (`src/core/renderers/exercise.ts`)
- `variant: 'matching' | 'sequence-boxes' | 'venn-2' | 'word-bank'`
- `instruction?: string` (italic/muted prompt under header)
- `showSolution?: boolean` (default `false` — when `true`, renders teacher answer-key state!)
- **FNV-1a Deterministic Seeded Shuffle (`seededShuffle(items, seedStr)`):**
  - `fnv1a32(seedStr)` → `xorshift32` PRNG → Fisher-Yates shuffle. If `items.length >= 2` and the shuffle accidentally lands on the identity `[0, 1, ..., n-1]`, swap indices `0` and `1` so a student matching exercise is **always** genuinely shuffled yet **100% byte-identical** across repeated builds!
- **4 Variants:**
  1. **`matching` (`2..10` items `"Left Term <=> Right Match"`):**
     - Left column (`1..N` numbered cards + right-edge `r=4.5` `#1C1917` anchor dots), central `136px` drawing gutter (`48px` on `'side'`), right column (`A..N` lettered cards shuffled by `seedKey ?? title` unless `shuffle === false`, with left-edge anchor dots).
     - When `showSolution === true`, draw `#3D6B4F` (`1.6px`) S-curve solution connectors across the gutter linking each left item to its matching right card!
  2. **`sequence-boxes` (`2..8` items `"Step Label | Optional Solution Text"`):**
     - Numbered write-on boxes connected by directional arrows (`LR` 2-per-row or vertical stack), each containing `writeLines` (`1..4`, default `2`) horizontal `#CFC6B8` handwriting baselines spaced `26px` apart (printed with the solution text in `#3D6B4F` when `showSolution === true`).
  3. **`venn-2` (`0..14` items):**
     - `columnTitles?: string[]` (`[leftTitle, rightTitle, overlapTitle?]`, defaults `["Group A", "Group B", "Both"]`).
     - Two overlapping circles (`fill-opacity="0.35"`, `#EEF4F9` left, `#FDF3F1` right, `#1C1917` `1.3px` strokes; on `size: 'side'`, stacked vertically). If `items` are absent (or `showSolution === false` when items are tagged as answers), draws crisp `#CFC6B8` write-on baselines inside Left, Overlap, and Right zones; otherwise places wrapped bullet items (`"left | ..."`, `"both | ..."`, `"right | ..."`).
  4. **`word-bank` (`2..24` items `"Term"`):**
     - Engraved double-hairline box displaying shuffled (unless `shuffle === false`) pill chips (`☐ Term`) flowed across rows using `measureTextPx` so pills wrap neatly like movable type.

---

## 4. Course-Scoped `PlateStore` (`<cwd>/.dsh/plates/`), CRUD & Housekeeping (`src/core/store.ts`)

### 4.1 On-Disk Layout & Atomic Persistence
```text
<cwd>/.dsh/plates/
├── index.json                  # { version: 1, plates: Record<PlateId, PlateRecord> }
└── svg/
    └── plt-8f2a19c4.svg        # Deterministic UTF-8 SVG bytes
```
- **Valid `PlateId`:** `/^plt-[0-9a-f]{8}$/` (`generatePlateId()` uses `randomBytes(4).toString('hex')`). Any invalid ID passed to `get`/`update`/`delete`/`svg` returns `PLATES_INVALID_ID` (hard path-traversal protection!).
- **Atomic Writes:** Write `<target>.tmp-${pid}-${nonce}`, `fsyncSync`, `renameSync` so readers never observe half-written JSON or SVG.
- **`PlateRecord` Schema:**
  ```ts
  export interface PlateMountLink {
    readonly packetId: string
    readonly assetId: string
    readonly path: string
    readonly mountedAt: string
  }

  export interface PlateRecord {
    readonly id: string               // 'plt-<8hex>'
    readonly kind: 'timeline' | 'chart' | 'flow' | 'exercise'
    readonly title: string
    readonly size: 'full' | 'side'
    readonly widthPx: number
    readonly heightPx: number
    readonly bytesSha256: string
    readonly spec: PlateSpec
    readonly createdAt: string
    readonly updatedAt: string
    readonly mountedIn: readonly PlateMountLink[]
  }
  ```

### 4.2 Upsert, Galley Staging & Housekeeping (`runHousekeeping`)
1. **Create vs. In-Place Update (`plateId`):**
   - If `args.plateId` is omitted: allocate a new `plt-<8hex>`.
   - If `args.plateId` is provided: validate `/^plt-[0-9a-f]{8}$/`. If existing, preserve `createdAt` and `mountedIn` while replacing `spec`, `svg`, `widthPx`, `heightPx`, `bytesSha256`, and `updatedAt` (if not yet in `index.json`, create under that valid `plateId` for deterministic idempotency!).
2. **Automatic Galley Asset Staging (`stageToGalley`, default `true`):**
   - Resolve `targetPacketId = explicitPacketId ?? (sessionId ? galley?.getSessionPacketId(cwd, sessionId) : null)`.
   - If `stageToGalley === false` or `!galley` or `!targetPacketId`: keep plate safely in `.dsh/plates/` as an unmounted draft (`staged: null`) — **never fail** just because no Galley packet is open yet! (Only return `PLATES_PACKET_NOT_FOUND` if the caller *explicitly* passed a non-existent `packetId`!)
   - If `targetPacketId` loads via `galleyStore.load(targetPacketId)`:
     - Check if `record.mountedIn` already contains `{ packetId: targetPacketId, assetId }` AND `packet.assets[assetId]` exists → **reuse `assetId`** (in-place overwrite via `galleyStore.addAsset`!).
     - Otherwise allocate next free `a<N>` (`1..20`) and call `galleyStore.addAsset(targetPacketId, { id: assetId, path: \`assets/\${assetId}.svg\`, bytesSha256, mimeType: 'image/svg+xml', widthPx, heightPx }, svgBytes, { bumpRev: true })`, recording `{ packetId: targetPacketId, assetId, path: \`assets/\${assetId}.svg\`, mountedAt }` in `record.mountedIn`.
   - Furthermore, if an **already-mounted** `plateId` is updated (`args.plateId` existed with `mountedIn.length > 0`), re-push the updated `svgBytes` into **every** still-existing linked `(packetId, assetId)` in `record.mountedIn` so mounted figures never go stale on disk!
3. **Deterministic Housekeeping (`runHousekeeping(opts?: { nowMs?: number; galley?: GalleyServiceLike })`):**
   - Triggered automatically after `upsertPlate` and explicitly via `plates_manage({ op: 'gc' })` / `POST /api/plates/action`:
     1. **Dangling Mount Reconciliation:** If `galley` is provided, filter each plate's `mountedIn` to keep only links where `galley.getStore(cwd).load(link.packetId)?.assets?.[link.assetId]` still exists.
     2. **TTL Sweep:** Delete any unmounted plate (`mountedIn.length === 0`) where `nowMs - Date.parse(updatedAt) > unmountedTtlHours * 3_600_000`.
     3. **Cap Eviction:** If remaining unmounted plates (`mountedIn.length === 0`) exceed `maxUnmountedDrafts` (`24`), sort unmounted plates by `updatedAt` ascending and delete oldest extras (never evicting the plate just created in the current call).
     4. **Orphan File Sweep:** Scan `.dsh/plates/svg/*.svg` and unlink any file whose basename is not in `index.json`.
     5. Return `{ removedPlates: string[]; removedOrphanFiles: number; prunedMountLinks: number }`.
4. **Standalone `.svg` Export (`exportPlate(plateId, filename?)`):**
   - Writes `<cwd>/plates-exports/<sanitized-slug-or-filename>.svg` (strictly confined inside `<cwd>/plates-exports/`), returning `{ ok: true, plateId, exportPath, relativePath, bytesSha256 }`.
5. **Safe Delete (`deletePlate(plateId, { galley })`):**
   - Deletes `<plateId>` from `.dsh/plates/index.json` and `svg/<plateId>.svg`.
   - For each link in `record.mountedIn`: if `galley` is present and **zero** blocks across `packet.sheets` reference `block.slot?.asset?.id === link.assetId`, call `galleyStore.removeAsset?.(link.packetId, link.assetId)` to free the packet slot; if referenced by a block, leave the packet's `assets/a<N>.svg` untouched and increment `keptReferencedAssets`.

---

## 5. Tail Tools (`StudioTailToolProvider`), Galley Preflight & HTTP API (`src/host/`)

### 5.1 The 5 Tail Tools on `ctx.plates` (`category: 'plates'`, `owner: 'dsh-plates'`)
All 5 tools enforce `additionalProperties: false` and return structured `{ ok: true, ... }` or `{ ok: false, code, message }` (never throwing uncaught exceptions, and **never** returning raw SVG text in receipts):

1. **`plates_timeline`:**
   - `searchTerms`: `['timeline', 'chronology', 'history', 'epochs', 'dates', 'events', 'zeitstrahl', 'zeitleiste', 'svg', 'figure']`
   - `required`: `['title', 'events']`
   - `properties`: `title` (`string`), `subtitle` (`string`), `caption` (`string`), `orientation` (`enum: ['auto', 'horizontal', 'vertical']`), `events` (`array` of `string`), `eraBands` (`array` of `string`), `size` (`enum: ['full', 'side']`), `plateId` (`string`), `packetId` (`string`), `stageToGalley` (`boolean`).
2. **`plates_chart`:**
   - `searchTerms`: `['chart', 'bar', 'line', 'stacked', 'graph', 'statistics', 'plot', 'diagramm', 'balkendiagramm', 'liniendiagramm', 'svg']`
   - `required`: `['title', 'chartType', 'xLabels', 'series']`
   - `properties`: `title` (`string`), `subtitle` (`string`), `caption` (`string`), `chartType` (`enum: ['bar', 'horizontal-bar', 'stacked-bar', 'line']`), `xLabels` (`array` of `string`), `series` (`array` of `string`), `yLabel` (`string`), `unit` (`string`), `yMin` (`number`), `yMax` (`number`), `goalValue` (`number`), `goalLabel` (`string`), `showValues` (`boolean`), `size` (`enum: ['full', 'side']`), `plateId` (`string`), `packetId` (`string`), `stageToGalley` (`boolean`).
3. **`plates_flow`:**
   - `searchTerms`: `['flow', 'flowchart', 'causal', 'cause-effect', 'cycle', 'matrix', 'schema', 'diagram', 'concept', 'flusdiagramm', 'wirkungsgefüge', 'svg']`
   - `required`: `['title', 'layout', 'nodes']`
   - `properties`: `title` (`string`), `subtitle` (`string`), `caption` (`string`), `layout` (`enum: ['linear', 'layered', 'cause-effect', 'cycle', 'matrix-2x2']`), `direction` (`enum: ['LR', 'TB']`), `nodes` (`array` of `string`), `edges` (`array` of `string`), `axisLabels` (`array` of `string`), `size` (`enum: ['full', 'side']`), `plateId` (`string`), `packetId` (`string`), `stageToGalley` (`boolean`).
4. **`plates_exercise`:**
   - `searchTerms`: `['exercise', 'matching', 'venn', 'word-bank', 'sequence', 'worksheet', 'cloze', 'zuordnung', 'wortbank', 'venn-diagramm', 'svg']`
   - `required`: `['title', 'variant']`
   - `properties`: `title` (`string`), `instruction` (`string`), `caption` (`string`), `variant` (`enum: ['matching', 'sequence-boxes', 'venn-2', 'word-bank']`), `items` (`array` of `string`), `columnTitles` (`array` of `string`), `writeLines` (`integer`, `minimum: 1`, `maximum: 4`), `shuffle` (`boolean`), `showSolution` (`boolean`), `seedKey` (`string`), `size` (`enum: ['full', 'side']`), `plateId` (`string`), `packetId` (`string`), `stageToGalley` (`boolean`).
5. **`plates_manage`:**
   - `searchTerms`: `['plates', 'list', 'stage', 'mount', 'export', 'delete', 'gc', 'cleanup', 'assets', 'svg']`
   - `required`: `['op']`
   - `properties`: `op` (`enum: ['list', 'stage', 'export', 'delete', 'gc']`), `plateId` (`string`), `packetId` (`string`), `filename` (`string`).

- **Standard Compact Render Receipt (`<= 160` tokens):**
  ```ts
  {
    ok: true,
    plateId: 'plt-8f2a19c4',
    kind: 'chart',
    title: 'Coal & Steel Output (1871–1913)',
    size: 'full',
    widthPx: 680,
    heightPx: 296,
    bytesSha256: '...',
    staged: { packetId: 'p-abc12345', assetId: 'a1', path: 'assets/a1.svg' }, // or null
    recommendedSlot: {
      mode: 'media-below', // 'media-right' when size === 'side'
      asset: { id: 'a1', path: 'assets/a1.svg', alt: 'Coal & Steel Output (1871–1913)' }
    }
  }
  ```

### 5.2 Synchronous `ctx.galley` Preflight (`plates-layout`)
Register via `ctx.inject(['galley'], ...)` — **MUST be synchronous**:
- Walk `packet.sheetOrder` → `sheet.blocks`:
  1. If `block.slot?.asset?.id` is set and `!(block.slot.asset.id in (packet.assets ?? {}))`:
     emit `{ code: 'PLATES_MISSING_ASSET', severity: 'error', sheetId: sheet.id, blockId: block.id, message: \`Block \${block.id} references missing asset "\${block.slot.asset.id}".\` }`.
  2. If `(block.slot?.mode === 'media-right' || block.slot?.mode === 'media-left')` and `packet.assets?.[block.slot.asset.id]?.mimeType === 'image/svg+xml'` and `(packet.assets[block.slot.asset.id].widthPx ?? 0) >= 500`:
     emit `{ code: 'PLATES_WIDE_SVG_IN_SIDE_SLOT', severity: 'warn', sheetId: sheet.id, blockId: block.id, message: \`Block \${block.id} squeezes a wide vector plate (\${widthPx}px) into a 35% side slot; use slot mode "media-below" or re-render the plate with size="side".\` }`.

### 5.3 HTTP Routes on `ctx.webServer` (`src/host/httpDispatch.ts`)
All JSON endpoints send `content-type: application/json; charset=utf-8` and `cache-control: no-store` (max POST body `128 KiB`):
1. **`GET /api/plates/health`** → `{ ok: true, plugin: 'dsh-plates', version: '0.1.0', galleyMounted: boolean }`
2. **`GET /api/plates/list?cwd=<encoded>&sessionId=<optional>`** → `{ ok: true, cwd, activePacketId, plates: PlateRecord[] }` (sorted by `updatedAt` descending).
3. **`GET /api/plates/svg?cwd=<encoded>&id=<plt-...>`** → Streams raw SVG bytes with:
   - `Content-Type: image/svg+xml; charset=utf-8`
   - `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`
   - `X-Content-Type-Options: nosniff`
   - `Cache-Control: no-store`
4. **`POST /api/plates/action`** (`{ op: 'stage' | 'export' | 'delete' | 'gc', cwd: string, sessionId?: string, plateId?: string, packetId?: string, filename?: string }`) → Executes the action on `PlateStore`, refreshes the `ctx.ivoryShell` shelf badge, and returns JSON receipt.

---

## 6. Lightweight `Plates` Right-Sidebar Board & Shelf Badge (`src/client/`)

Keep `src/client/` **calm, crisp, and `<= 230` lines total**:
1. **`package.json` `"dsh"` metadata:**
   ```json
   "dsh": {
     "bundle": { "patch": "./cordis.patch.yml" },
     "client": {
       "platform": "web",
       "inject": [
         "@deepseek-ai/dsh-client-ui-sidebar-right",
         "@deepseek-ai/dsh-client-locale"
       ]
     }
   }
   ```
2. **Host Shelf Registration (`ctx.inject(['ivoryShell'], ...)`):**
   - Register `'plates-board'` in `section: 'custom'` with `rightTabKind: 'plates'` and `label: { en: 'Plates & Figures', de: 'Bildtafeln & Grafiken' }` (updating `badge` when plates are created/deleted in the active Course, omitting `badge` when `0`).
3. **Client Right-Sidebar Tab (`src/client/index.tsx`):**
   - `export const name = 'dsh-plates'`
   - `export const inject = ['slots', 'sidebarRightTabs']`
   - Register `TAB_ID = 'plates'` (`order: 295`, right beside `Galley` `285` and `Fundus` `290`) at the **top level** of `apply(ctx)` (never inside a React `useEffect`!), plus `<style data-dsh-plates>` via `ctx.effect`.
4. **`PlatesPane.tsx` Behavior:**
   - Resolves active `sessionId` and workspace `cwd` from standard slot props (`props.sessionId`, `props.useSessions`, `props.useWorkspaces`).
   - Polls/fetches `/api/plates/list?cwd=...&sessionId=...` on mount, `cwd`/`sessionId` change, and manual `↻` refresh.
   - Renders each plate card on `--ivory-paper` (`#FAF7F2`) with:
     - Crisp framed `<img src="/api/plates/svg?cwd=...&id=...&t=${updatedAt}" alt={title} />` vector preview (`max-height: 220px`, `width: 100%`, `object-fit: contain`),
     - Title, `kind` badge, `{widthPx}×{heightPx}`, `plt-…` copyable ID chip, and status pill (`● Mounted (a1)` in `#3D6B4F` vs `○ Draft` in `#57534E`),
     - Action row: **`Stage to Document`** (calls `POST /api/plates/action` `{ op: 'stage' }`, disabled when no active Galley packet), **`Export .svg`** (`{ op: 'export' }`, showing saved `plates-exports/…` confirmation), and **`Delete`** (`{ op: 'delete' }`), plus a header **`Clean drafts`** (`{ op: 'gc' }`) button when unmounted drafts exist.
5. **Bilingual Copy (`src/shared/i18n.ts` + `locale/{en,de}.json`):**
   - `locale/en.json`: `{ "meta": { "title": "Engraved vector plates", "description": "Deterministic SVG timelines, charts, causal schemas, and worksheet exercise plates for DeepSeek Harness." } }`
   - `locale/de.json`: `{ "meta": { "title": "Vektor-Bildtafeln", "description": "Deterministische SVG-Zeitleisten, Diagramme, Wirkungsschemata und Übungstafeln für DeepSeek Harness." } }`

---

## 7. Repository Layout & Offline Build Rules

```text
dsh-plates/
├── agent/                        # Gitignored studio-kit symlinks + SPEC.md
├── AGENTS.md                     # Gitignored house rules
├── README.md                     # English-first OSS documentation
├── LICENSE                       # MIT
├── icon.svg                      # Minimal engraved frame / chart-line SVG icon (<= 8 KiB)
├── locale/
│   ├── en.json                   # Plugin Manager metadata (English, sentence case)
│   └── de.json                   # Plugin Manager metadata (German)
├── cordis.patch.yml              # Inserts dsh-plates
├── package.json                  # v0.1.0; zero runtime deps; exports ., ./core, ./client, ./locale/*.json, ./icon
├── build.mjs                     # buildDshPlugin({ modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }] })
├── tsconfig.json                 # target: es2024, lib: ["ES2024", "DOM", "DOM.Iterable"], jsx: "react-jsx", strict: true, types: ["node"]
├── src/
│   ├── types.d.ts                # Offline ambient types: @deepseek-ai/*, react, react/jsx-runtime (DO NOT npm install!)
│   ├── shared/
│   │   ├── types.ts              # PlateSpec ASTs, PlateRecord, StudioTailToolProvider, Galley/IvoryShell duck-types
│   │   └── i18n.ts               # Complete EN + DE UI strings with 100% key parity
│   ├── core/
│   │   ├── index.ts              # Hermetic barrel (zero @deepseek-ai/* runtime imports -> lib/core.mjs)
│   │   ├── config.ts             # resolvePlatesConfig
│   │   ├── palette.ts            # Copier-safe palette, <pattern> defs, reserved #XX0000 anchor hex guard
│   │   ├── xml.ts                # escapeXml, <svg> root builder, FNV-1a + seededShuffle
│   │   ├── metrics.ts            # Liberation Sans character advance table + German-compound wrapTextLines
│   │   ├── dsl.ts                # Micro-DSL parsers for timeline, chart, flow, exercise with pinpoint error codes
│   │   ├── renderers/
│   │   │   ├── timeline.ts       # Horizontal staggered & vertical spine timelines + era bands
│   │   │   ├── chart.ts          # Heckbert nice ticks + bar / horizontal-bar / stacked-bar / line
│   │   │   ├── flow.ts           # linear / Kahn-barycenter layered DAG / cause-effect / cycle / matrix-2x2
│   │   │   └── exercise.ts       # matching (shuffle + solution key) / sequence-boxes / venn-2 / word-bank
│   │   ├── store.ts              # PlateStore (.dsh/plates/), CRUD, Galley addAsset/removeAsset sync, GC housekeeping
│   │   └── tailTools.ts          # 5 closed-schema StudioTailToolDescriptor definitions + preflight check
│   ├── host/
│   │   ├── index.ts              # Cordis host face: ctx.provide('plates'), galley preflight, ivoryShell badge, routes
│   │   └── httpDispatch.ts       # Pure Node HTTP handler for /api/plates/{health,list,svg,action}
│   └── client/
│       ├── index.tsx             # Top-level sidebarRightTabs + slot registration + <style data-dsh-plates>
│       ├── PlatesIcon.tsx        # Minimal SVG icon
│       └── PlatesPane.tsx        # Native <img> SVG preview cards + Stage / Export / Delete / GC actions
└── test/
    ├── metrics-palette-xml.test.mjs  # XML escaping, German compound wrapping, #010000..#ff0000 guard, seededShuffle
    ├── renderers.test.mjs            # All 4 archetypes & sub-variants: valid XML, dimensions, non-overlap, cycle error
    ├── store-gc.test.mjs             # PlateStore upsert, in-place Galley asset overwrite, TTL/cap GC, safe delete
    ├── host-tools-http.test.mjs      # 0 Prime-11 tools, 5 strict tailTools, sync preflight, /api/plates/* + CSP headers
    └── client-bundle.test.mjs        # Verifies ModuleLoader CJS wrapper, no .css sidecar, only PLATFORM_EXTERNALS
```

---

## 8. Milestones & Acceptance Gates (Execute Sequentially)

### Milestone `M1` — Hermetic SVG Compilers, Micro-DSL, `PlateStore` & Housekeeping (`src/shared/` + `src/core/`)
1. Implement `src/shared/{types,i18n}.ts` and `src/core/**` with **zero `@deepseek-ai/*` runtime imports**; remove `test/00-smoke.test.mjs` once superseded or update version assertion to `'0.1.0'`.
2. Write `test/{metrics-palette-xml,renderers,store-gc}.test.mjs` importing from `../lib/core.mjs`:
   - **XML & Hex Safety:** Inject adversarial `<script>&"'` strings + German umlauts/compounds (`"Donaudampfschifffahrtsgesellschaftskapitän"`) into every renderer; verify well-formed `<svg width="..." height="..." viewBox="...">`, zero unescaped `<`/`&`, `Liberation Sans` primary font stack (never bold `Liberation Serif`), and **zero** `#010000..#ff0000` colors across all generated SVGs.
   - **All 4 Renderers:**
     - `timeline`: horizontal (`4` events, non-overlapping card X bounds) + `auto` switch to `vertical` at `8` events + `size: 'side'` forced vertical.
     - `chart`: `bar`, `horizontal-bar`, `stacked-bar`, `line` (including negative values, all-zeros fallback, `goalValue`, and `PLATES_SERIES_LENGTH_MISMATCH` error).
     - `flow`: `linear`, `layered` (multi-rank + long-span bypass arc + cycle rejection `PLATES_FLOW_CYCLE`), `cause-effect`, `cycle`, `matrix-2x2`.
     - `exercise`: `matching` (verify deterministic non-identity right-column shuffle across two runs + `showSolution: true` connectors), `sequence-boxes`, `venn-2`, `word-bank`.
   - **`PlateStore` & GC:** Verify `plateId` in-place update overwrites the **same** `a1` slot in a mock `GalleyStoreLike` (never leaking `a2`, `a3`), TTL/LRU GC sweeps expired unmounted drafts while preserving mounted plates, and `deletePlate` calls `removeAsset` only when unreferenced by sheet blocks.
3. **Gate:** `npm run build && npm test` passes in `< 200 ms` with `0` TypeScript errors.

### Milestone `M2` — Cordis Host Service (`ctx.plates`), Galley Preflight & HTTP Routes (`src/host/`)
1. Implement `src/types.d.ts` and `src/host/{httpDispatch,index}.ts`:
   - `export const inject: string[] = []`; `ctx.provide('plates', platesService)`.
   - Verify **zero** calls to `ctx.tools.register` (pure `StudioTailToolProvider` with 5 strict schemas).
   - Attach synchronous `checkPlatesLayout` via `ctx.inject(['galley'], ...)` (`registerPreflight('plates-layout', ...)`).
   - Attach `'plates-board'` shelf item via `ctx.inject(['ivoryShell'], ...)`.
   - Register `/api/plates/{health,list,svg,action}` via `ctx.inject(['webServer'], ...)` with `ctx.effect(() => unregister)`.
2. Write `test/host-tools-http.test.mjs` with a real ephemeral `node:http` server (`port: 0`) and a strict proxy-guarded mock `ctx` (throwing on un-injected property reads!):
   - Verify `listTailTools()` schemas all have `additionalProperties: false`, primitive/primitive-array properties only, and `executeTailTool` receipts omit raw `<svg>` markup.
   - Verify `checkPlatesLayout` is synchronous (`Array.isArray(res)`) and catches both `PLATES_MISSING_ASSET` (`error`) and `PLATES_WIDE_SVG_IN_SIDE_SLOT` (`warn`).
   - Verify `/api/plates/svg` serves `image/svg+xml` with `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'` + `nosniff`, path-traversal IDs (`../etc/passwd`) return `400`, and `ctx.effect` teardown unregisters routes cleanly on unload (never on mount!).
3. **Gate:** `npm run build && npm test` green; `node -e "import('./lib/index.js').then(m => console.log(Object.keys(m)))"` succeeds in plain Node.

### Milestone `M3` — `Plates` Right-Sidebar Board, Package Metadata & `:3090` Verification (`src/client/`)
1. Update `tsconfig.json` (`"lib": ["ES2024", "DOM", "DOM.Iterable"]`, `"jsx": "react-jsx"`) and `package.json` (`"version": "0.1.0"`, `"exports"` adding `"./locale/*.json"` and `"./icon"`, `"files": ["lib", "cordis.patch.yml", "locale/*.json", "icon.svg", "README.md", "LICENSE"]`, `"dsh.client.inject"`).
2. Add `icon.svg`, `locale/en.json`, `locale/de.json`, and comprehensive `README.md`.
3. Implement `src/client/{PlatesIcon,PlatesPane,index}.tsx` (`<= 230` lines, inline `<style data-dsh-plates>`, zero `.css` sidecar).
4. Add `test/client-bundle.test.mjs` verifying `lib/client.js` starts with `window.__ModuleLoader__.load({ id: "dsh-plates"`, emits **no** `lib/client.css`, and only `require()`s allowed `PLATFORM_EXTERNALS`.
5. Run air-gapped `:3090` config composition check if `./agent/scripts/boot-3090.sh` is present (never touching `:3080`, `:8080`, `:11434`, or `~/.dsh`):
   ```sh
   ./agent/scripts/boot-3090.sh --dump-config
   ```
6. **Final Gate:** `npm run prepublishOnly` (`npm run build && npm test`) 100% green, `git status` clean of untracked temp artifacts.
