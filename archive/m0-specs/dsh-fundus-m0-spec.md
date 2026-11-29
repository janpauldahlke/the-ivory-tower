# `dsh-fundus` — Specification (`v0.1.0`)

Decision-complete implementation spec for **`dsh-fundus` (`v0.1.0`)** in The Ivory Tower studio stack. Every `@deepseek-ai/deepseek-harness` (`dsh`), `dsh-galley`, `dsh-ivory-shell`, `dsh-web-missions`, and `dsh-regisseur` contract required to build, typecheck, test, and verify this package is documented right here, in `agent/DSH_PLUGIN_CONTRACT.md`, and in `agent/STUDIO_CONTRACTS.d.ts` — **do not grep or read `../` sibling repositories**.

---

## 1. Purpose & Strict Brick Boundaries

In a document and curriculum co-authoring studio, authors and agents rely on primary sources, verified web research receipts, and reusable media (maps, diagrams, historical images) across many courses and conversations. Tying an archive to `<cwd>` scatters sources across project folders, while stuffing full markdown files or images into chat context burns tokens and invites hallucinated quotes.

`dsh-fundus` is the **Tier-1 Unified Local Studio Archive** (`~/.ivory-tower/fundus/`) for DeepSeek Harness:

1. **Zero-Daemon SQLite FTS5 + Content-Addressed Vault (`node:sqlite`):**
   - Stores immutable original payloads once by SHA-256 (`blobs/sha256/<aa>/<sha256>.<ext>`).
   - Indexes **Sources** (`.md`, `.txt`, `.json` source packs, `dsh-web-missions` artifacts), chunked verbatim **`SourcePassage`s** (`pas-<12hex>`, `quoteSha256`, bibliographic metadata, `locator`), and **Tagged Media** (`src-<12hex>`, intrinsic pixel dimensions, caption, license, tags, and future-ready VLM columns) in a single `DatabaseSync` SQLite database (`fundus.sqlite`) using **FTS5 + `bm25()`** ranking.
2. **Prime-11 Core Read-Only Tools vs. Encapsulated Long-Tail Tools:**
   - Registers **only two read-only Prime-11 tools** directly on `ctx.tools`:
     1. **`fundus_search`** — `< 5 ms` FTS5/BM25 search across passages, sources, and media (`0` vision tokens).
     2. **`fundus_read`** — retrieves verbatim `SourcePassage` text + `quoteSha256` + ready-to-paste `provenance` object (`{ sourceId, quoteSha256, citation, locator }`) or full source/media metadata.
   - Exposes **four long-tail intake/admin tools** (`fundus_ingest`, `fundus_import_mission`, `fundus_tag_media`, `fundus_delete`) on **`ctx.fundus` (`StudioTailToolProvider`)** for inward discovery and dispatch by `dsh-regisseur`'s BM25 Gateway (`studio_find_tool` + `studio_call_tool`) AND via `/api/fundus/*` HTTP endpoints.
   - **Strict Organ Encapsulation:** `dsh-fundus` is a foundation knowledge organ. It **never** imports or mentions `dsh-regisseur` or Functional Gears (`sprechstunde | recherche | werkstatt | lektorat`). Each tail tool simply declares its domain-neutral `category` (`'archive-intake'` or `'archive-admin'`).
3. **Synchronous Quote-Drift Preflight on `ctx.galley` (`fundus-quotes`):**
   - Attaches inward to optional `ctx.galley` via `registerPreflight('fundus-quotes', checkQuotes)` and verifies synchronously (`< 1 ms`) that any block or annotation carrying a `pas-*` or `src-*` `SourceProvenance` matches either the exact `quoteSha256` or a verbatim canonical excerpt (including `[...]` / `[…]` omissions) — catching fabricated or altered primary-source quotes before export or turn close.
4. **Lightweight Read-Only Archive Inspector UI (`src/client/`):**
   - Registers a `SOURCES` (`Quellen & Medien`) shelf item with live count badge on optional `ctx.ivoryShell` and a compact, read-only **`Fundus`** right-sidebar tab (`TAB_ID = 'fundus'`) using Paper/Desk/Ink `--ivory-*` CSS variables so the human author can search and inspect indexed passages, mission imports, and media cards alongside the agent.

### Explicit Non-Goals & Parked `v0.2.0` Seams (Do Not Overbuild)
- **`TODO(v0.2-intake)` — NO `.docx` or `.pdf` AST Reverse Intake in `v0.1.0`:** Do **not** install `mammoth`, `jszip`, or `pdf-parse`, and do **not** build a `.docx → Galley` block converter in `v0.1.0`. `v0.1.0` ingests `.md`, `.txt`, `.json` source packs, `dsh-web-missions` directories, and image/SVG files (`.png`, `.jpg`/`.jpeg`, `.webp`, `.gif`, `.svg`) with **zero runtime npm dependencies**.
- **`TODO(v0.2-vision)` — NO live VLM calls in `v0.1.0`, Schema Ready Now:** Include `vision_status`, `vision_description`, `ocr_text`, and `vision_model` columns in `media_meta` + `fundus_fts` and expose `registerVisionAdapter(adapter)` on `ctx.fundus`, but do not make LLM/VLM network calls inside `v0.1.0`.
- **`TODO(v0.2-vector)` — NO external vector DB in `v0.1.0`:** `node:sqlite` FTS5 + `bm25()` is the 100% ship baseline.
- **NEVER `import` from `../../agent/*` inside `src/`:** `agent/` is gitignored and excluded from npm tarballs. Mirror required ambient/duck-typed interfaces inside `src/shared/types.ts` and `src/types.d.ts`.

---

## 2. Exact Upstream & Sibling Contracts (Do Not Guess)

### 2.1 Critical Cordis Runtime Rules
1. **Cordis Proxy Trap:** Never read `ctx.<optionalService>` directly unless `'optionalService'` is in `export const inject` — Cordis throws `Error: cannot get property "..." without inject`! Always attach to optional peer services via `ctx.inject(['galley'], (innerCtx) => ...)` and `ctx.inject(['ivoryShell'], (innerCtx) => ...)`, or guard via `typeof ctx.get === 'function' ? ctx.get('...') : undefined`.
2. **`ctx.effect` Disposer Return Trap:** `ctx.effect(fn, label)` executes `fn()` **immediately** on mount and treats its **return value** as the teardown disposer:
   ```ts
   const unregister = innerCtx.webServer.register({ kind: 'exact', path: '/api/fundus/health', handler })
   innerCtx.effect(() => unregister, 'fundus: /api/fundus/health')
   // WRONG: innerCtx.effect(() => { unregister() }) -> immediately unregisters on mount!
   ```
3. **Top-Level Host `inject`:** Declare `export const inject: string[] = []` in `src/host/index.ts`, provide `ctx.fundus` synchronously in `apply(ctx)`, and attach `tools`, `webServer`, `galley`, and `ivoryShell` via `ctx.inject(['...'], ...)` blocks (with unit-test fallback if `ctx` in a minimal harness passes `tools` directly when `typeof ctx.get === 'function'`). That guarantees `dsh-fundus` never stalls headless CLI, test, or web boot regardless of plugin load order.

### 2.2 `ctx.galley` Quote-Preflight Contract (`dsh-galley@0.2.1`)
`dsh-galley` provides `ctx.galley` with:
```ts
export interface SourceProvenanceLike {
  readonly sourceId: string
  readonly quoteSha256?: string
  readonly citation?: string
  readonly locator?: string
}

export type GalleyInlineLike =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'strong'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'emph'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'code'; readonly v: string }
  | { readonly t: 'cloze'; readonly hint?: string }
  | { readonly t: 'math'; readonly v: string }
  | { readonly t: 'newline' }

export interface GalleyBlockLike {
  readonly id: string
  readonly type: string
  readonly body?: readonly GalleyInlineLike[]
  readonly provenance?: SourceProvenanceLike
}

export interface GalleyPacketLike {
  readonly id: string
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, {
    readonly id: string
    readonly title: string
    readonly blocks: readonly GalleyBlockLike[]
  }>>
}

export interface GalleyPreflightWarningLike {
  readonly code: string
  readonly severity: 'info' | 'warn' | 'error'
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export interface GalleyServiceLike {
  registerPreflight(
    id: string,
    check: (packet: GalleyPacketLike, cwd: string) => GalleyPreflightWarningLike[],
  ): () => void
  getStore(cwd?: string): {
    listAnnotations?(packetId: string): ReadonlyArray<{
      readonly id: string
      readonly blockId: string
      readonly body: readonly GalleyInlineLike[]
      readonly provenance?: SourceProvenanceLike
      readonly resolved: boolean
    }>
  }
}
```
- **CRITICAL SYNCHRONOUS CONTRACT:** Inside `dsh-galley`, `runPreflight` executes `const extra = fn(packet, cwd); if (Array.isArray(extra)) warnings.push(...extra)`. Your `checkQuotes(packet, cwd)` callback **MUST BE SYNCHRONOUS** (never `async`, never returning a `Promise`), using `node:sqlite`'s synchronous `DatabaseSync` queries directly!
- **Flattening `GalleyInlineLike[]` (`galleyInlinesToText`):**
  - `text` → `node.v`
  - `strong` / `emph` → recursively join `node.c`
  - `code` / `math` → `node.v`
  - `cloze` → `'[...]'` (so cloze gaps on worksheets act as valid `[...]` excerpt delimiters during quote verification!)
  - `newline` → `'\n'`

### 2.3 `dsh-web-missions` On-Disk Store Contract (`v1.0.0`)
`dsh-web-missions` writes research stores under `<cwd>/.dsh/web-missions/` (or a custom directory):
```text
<missionsRoot>/                         # default: <cwd>/.dsh/web-missions
├── index.json                          # Array<{ mission_id, note, status, started_at, updated_at }>
└── m-<8hex>/                           # e.g. m-4a91bc02
    ├── manifest.json                   # { mission_id, note, goal?, conclusion?, status, created_at, updated_at, fetched: FetchedRow[] }
    ├── mission.md                      # Markdown brief + ## Sources + ## Conclusion with [p-<8hex>](url) citations
    ├── discovery.json                  # Optional { updated_at, urls: [{ url, title?, snippet? }] }
    └── pages/
        └── p-<8hex>/                   # e.g. p-8f01cc19
            ├── page.json               # StoredPageRecord (exact shape below)
            ├── links.json              # Optional Array<{ url, text }>
            └── chunks/
                ├── 000.md
                └── 001.md
```
Exact `page.json` fields (`StoredPageRecord`):
```ts
export interface WebMissionPageJson {
  readonly artifact_id: string          // 'p-<8hex>'
  readonly mission_id: string           // 'm-<8hex>'
  readonly url: string
  readonly finalUrl: string
  readonly normalized_url: string
  readonly status: number
  readonly contentType: string
  readonly title: string
  readonly content: string              // Full fetched markdown/text body
  readonly fetchedAt: string            // ISO 8601 UTC
  readonly stored_at?: string
  readonly quality: 'full' | 'thin' | 'blocked'
  readonly qualitySignals?: readonly string[]
}
```
- **Honesty Gate Rule (`quality === 'full'`):** `dsh-web-missions` marks cookie walls, 403/404 pages, and `< 300`-char stubs as `'thin'` or `'blocked'` (`do not claim content from this page`). `fundus_import_mission` **MUST ONLY ingest artifacts where `page.quality === 'full'` and `page.content.trim().length > 0`** (unless `includeThin === true` is explicitly passed), counting skipped artifacts in `skippedNonFull`.

### 2.4 `ctx.ivoryShell` & Right-Sidebar Tab Contracts
1. **Host Shelf Registration (`ctx.inject(['ivoryShell'], ...)`):**
   Register item `'fundus-sources'` in section `'sources'` with `rightTabKind: 'fundus'` and `label: { en: 'Sources & Media', de: 'Quellen & Medien' }`. Provide a helper `refreshShelfBadge()` called after startup and after mutating operations (`ingest`, `import_mission`, `tag_media`, `delete`) that re-registers the item with `badge: stats.sources + stats.media` (or omits `badge` when `0`), cleanly disposing the previous shelf handle and registering teardown on `innerCtx.effect`.
2. **Client Right-Sidebar Tab (`src/client/index.tsx`):**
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
   In `src/client/index.tsx`:
   ```ts
   export const name = 'dsh-fundus'
   export const inject = ['slots', 'sidebarRightTabs']
   ```
   Register at the **top level** of `apply(ctx)` (never deferred inside a React `useEffect`):
   ```ts
   const disposeType = ctx.sidebarRightTabs.register({
     id: 'fundus',
     kind: 'fundus',
     title: () => getLocaleLabel(ctx, 'tabTitle'),
     guide: [
       {
         id: 'fundus',
         order: 290,
         title: () => getLocaleLabel(ctx, 'tabTitle'),
         description: () => getLocaleLabel(ctx, 'tabDescription'),
         icon: FundusIcon,
       },
     ],
   })
   const disposeBody = ctx.slots.inject('sidebar.right.pane.tab', () =>
     ctx.slots.register({ name: 'sidebar.right.pane.tab', key: 'fundus' }, FundusPane),
   )
   ctx.effect(() => () => {
     disposeBody()
     disposeType()
   }, 'fundus: rightbar tab')
   ```

---

## 3. Vault Topology, SQLite Schema & Deterministic Algorithms (`src/core/`)

### 3.1 Configuration (`FundusConfig` in `src/core/config.ts`)
```ts
export interface FundusConfig {
  /** Enable plugin surfaces. Default: `true`. */
  readonly enabled?: boolean
  /** Tier-1 global archive root. Default: `process.env.IVORY_FUNDUS_DIR || '~/.ivory-tower/fundus'`. */
  readonly vaultDir?: string
  /** Target max characters per chunked SourcePassage (200..4000). Default: `900`. */
  readonly maxPassageChars?: number
}
```
- `resolveFundusConfig(rawConfig, env?)`:
  - Rejects unknown top-level keys with `Error('FundusConfig: unknown key "..."')`.
  - Expands leading `~/` against `os.homedir()`, requires `vaultDir` to resolve to a non-empty absolute path.
  - Validates `maxPassageChars` (when given) is a finite integer in `200..4000`.

### 3.2 On-Disk Vault Layout & Content-Addressed Blobs (`src/core/blobs.ts`)
```text
~/.ivory-tower/fundus/
├── fundus.sqlite                       # node:sqlite DatabaseSync (WAL mode)
├── fundus.sqlite-wal
├── fundus.sqlite-shm
└── blobs/
    └── sha256/
        └── <2-hex-prefix>/
            └── <64-hex-sha256>.<ext>   # Immutable raw bytes (written once via tmp + rename)
```
- **`BlobStore` invariants:**
  - `putBlob(bytes: Buffer, extHint?: string): { sha256: string; relPath: string; sizeBytes: number; deduplicated: boolean }`:
    - Normalizes `ext` to lowercase `[a-z0-9]{1,8}` (default `'bin'`, e.g. `'md'`, `'txt'`, `'json'`, `'png'`, `'jpg'`, `'webp'`, `'gif'`, `'svg'`).
    - Computes lowercase 64-char hex SHA-256.
    - If a file with prefix `<sha256>.` already exists under `blobs/sha256/<sha256.slice(0,2)>/`, returns `{ ..., deduplicated: true }` **without rewriting disk bytes**.
    - Otherwise writes atomically (`<target>.tmp-<pid>-<rand>` → `renameSync`) and returns `{ ..., deduplicated: false }`.
  - `readBlob(relPath: string): Buffer | null` — enforces path-traversal guard (`resolvedPath` must stay strictly inside `<vaultDir>/blobs/`).

### 3.3 SQLite Schema & FTS5 Index (`src/core/vault.ts`)
Open `new DatabaseSync(join(vaultDir, 'fundus.sqlite'))` and configure:
```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 3000;
```

Tables:
```sql
CREATE TABLE IF NOT EXISTS sources (
  source_id        TEXT PRIMARY KEY,              -- 'src-<12hex>' (deterministic from content key)
  source_kind      TEXT NOT NULL,                 -- 'markdown' | 'text' | 'json-pack' | 'web-mission' | 'media'
  title            TEXT NOT NULL,
  citation         TEXT NOT NULL DEFAULT '',      -- Ready-to-print bibliographic citation line
  author           TEXT NOT NULL DEFAULT '',
  published_date   TEXT NOT NULL DEFAULT '',      -- e.g. '1839-03-09' or '2025'
  language         TEXT NOT NULL DEFAULT 'en',    -- 'en', 'de', etc.
  license          TEXT NOT NULL DEFAULT '',      -- e.g. 'PD', 'CC-BY-4.0', '§ 5 UrhG'
  origin_url       TEXT NOT NULL DEFAULT '',
  origin_path      TEXT NOT NULL DEFAULT '',
  mission_id       TEXT NOT NULL DEFAULT '',      -- 'm-<8hex>' when imported from web-missions
  artifact_id      TEXT NOT NULL DEFAULT '',      -- 'p-<8hex>' when imported from web-missions
  tags_json        TEXT NOT NULL DEFAULT '[]',    -- Sorted deduplicated lowercase/trimmed tags array
  blob_sha256      TEXT NOT NULL,
  blob_rel_path    TEXT NOT NULL,
  byte_length      INTEGER NOT NULL,
  passage_count    INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS passages (
  passage_id       TEXT PRIMARY KEY,              -- 'pas-<12hex>'
  source_id        TEXT NOT NULL REFERENCES sources(source_id) ON DELETE CASCADE,
  ordinal          INTEGER NOT NULL,              -- 0-based index within source
  section_heading  TEXT NOT NULL DEFAULT '',
  locator          TEXT NOT NULL,                 -- e.g. '§1 ¶1' or 'p-8f01cc19 ¶2'
  body             TEXT NOT NULL,                 -- Verbatim passage text (UTF-8 NFC, LF newlines)
  canonical_body   TEXT NOT NULL,                 -- Output of canonicalizeQuote(body)
  quote_sha256     TEXT NOT NULL,                 -- sha256(canonical_body)
  char_count       INTEGER NOT NULL,
  UNIQUE(source_id, ordinal)
);

CREATE INDEX IF NOT EXISTS idx_passages_source ON passages(source_id, ordinal);
CREATE INDEX IF NOT EXISTS idx_passages_quote_hash ON passages(quote_sha256);

CREATE TABLE IF NOT EXISTS media_meta (
  source_id          TEXT PRIMARY KEY REFERENCES sources(source_id) ON DELETE CASCADE,
  mime_type          TEXT NOT NULL,
  width_px           INTEGER,
  height_px          INTEGER,
  caption            TEXT NOT NULL DEFAULT '',
  attribution        TEXT NOT NULL DEFAULT '',
  -- TODO(v0.2-vision): Populated when a FundusVisionAdapter runs on media items
  vision_status      TEXT NOT NULL DEFAULT 'none', -- 'none' | 'pending' | 'done' | 'failed'
  vision_description TEXT NOT NULL DEFAULT '',
  ocr_text           TEXT NOT NULL DEFAULT '',
  vision_model       TEXT NOT NULL DEFAULT ''
);

-- Unified FTS5 index over searchable entries ('passage' rows + 'media' rows + 0-passage 'source' rows)
CREATE VIRTUAL TABLE IF NOT EXISTS fundus_fts USING fts5(
  entry_id UNINDEXED,       -- 'pas-...' for passages, 'src-...' for media
  entry_kind UNINDEXED,     -- 'passage' | 'media'
  source_id UNINDEXED,      -- 'src-...'
  title,                    -- weight 5.0
  tags_text,                -- weight 4.0 (space-joined tags + license + author + published_date)
  caption_or_heading,       -- weight 3.0 (section_heading for passages; caption + attribution + vision_description for media)
  body,                     -- weight 1.0 (verbatim passage body; ocr_text for media)
  tokenize = 'unicode61 remove_diacritics 2'
);
```

- **Deterministic IDs & Idempotent Re-Ingest:**
  - For file/text/media ingest: `sourceId = 'src-' + sha256Hex(sourceKind + ':' + blobSha256).slice(0, 12)`.
  - For `web-mission` page ingest: `sourceId = 'src-' + sha256Hex('web-mission:' + normalizedUrl + ':' + blobSha256).slice(0, 12)`.
  - For each passage `ordinal`: `passageId = 'pas-' + sha256Hex(sourceId + ':' + ordinal + ':' + quoteSha256).slice(0, 12)`.
  - **Upsert behavior:** Re-ingesting an existing `source_id` runs inside a single SQLite transaction (`BEGIN IMMEDIATE ... COMMIT`): merges new tags with existing tags, updates non-empty bibliographic metadata (`title`, `citation`, `license`, `author`, `published_date`), deletes prior `fundus_fts` rows `WHERE source_id = ?`, replaces `passages` / `media_meta`, and re-inserts fresh `fundus_fts` rows. Re-ingesting identical sources **never** creates duplicate `src-*` or `pas-*` records!

### 3.4 Quote Canonicalization & Two-Tier Verification (`src/core/quotes.ts`)
1. **`canonicalizeQuote(raw: string): string`:**
   - `.normalize('NFKC')`
   - Normalize line endings `\r\n` / `\r` → `\n`
   - Strip optional Markdown leading blockquote markers per line: `.replace(/^[ \t]*>[ \t]?/gm, '')`
   - Normalize quotation marks:
     - `[\u201C\u201D\u201E\u201F\u00AB\u00BB\u2039\u203A]` (`“ ” „ ‟ « » ‹ ›`) → `"`
     - `[\u2018\u2019\u201A\u201B]` (`‘ ’ ‚ ‛`) → `'`
   - Normalize dashes: `[\u2010\u2011\u2012\u2013\u2014\u2212]` → `-`
   - Normalize Unicode ellipsis `\u2026` (`…`) inside bracketed omissions `\[…\]` → `[...]` (and bare `…` → `...`)
   - Collapse all whitespace runs (`[\s\u00A0]+`) to a single ASCII `' '` and `.trim()`.
2. **`computeQuoteSha256(raw: string): string`:**
   - `sha256Hex(Buffer.from(canonicalizeQuote(raw), 'utf8'))`.
3. **`verifyQuote({ text, provenance })` (Synchronous `< 1 ms`):**
   - **Rule 0 (Ignore Non-Fundus IDs):** Trim `provenance.sourceId`. If it does **not** match `/^(?:pas|src)-[0-9a-f]{12}$/`, return `{ ok: true, code: 'NON_FUNDUS_ID', sourceId, canonicalSha256 }` (zero false positives when a human types `provenance: { sourceId: 'textbook-p42' }`).
   - **Rule 1 (Lookup):**
     - If `pas-*`: load that passage's `{ canonical_body, quote_sha256 }`.
     - If `src-*`: load all passages for `src-*` ordered by `ordinal` and join their `canonical_body` with `' '`.
     - If not found in SQLite: return `{ ok: false, code: 'FUNDUS_UNKNOWN_SOURCE', ... }`.
   - **Rule 2 (Tier-1 Exact Match):**
     - Let `canon = canonicalizeQuote(text)` and `actualHash = computeQuoteSha256(canon)`.
     - If `pas-*` and `actualHash === passage.quote_sha256`:
       - Check `provenance.quoteSha256`: if omitted OR equals `passage.quote_sha256` OR equals `actualHash`, return `{ ok: true, code: 'VERIFIED_EXACT', sourceId, canonicalSha256: actualHash, expectedSha256: passage.quote_sha256 }`.
       - Else return `{ ok: false, code: 'FUNDUS_HASH_MISMATCH', ... }`.
   - **Rule 3 (Tier-2 Verbatim Excerpt with Optional `[...]` Omissions):**
     - Split `canon` on `/\s*\[\.{3}\]\s*/g`, dropping empty parts.
     - Reject if `parts.length === 0` or any part has `part.length < 12` (prevents trivial 1-word matches).
     - Verify every `part` occurs as a **contiguous substring in strictly advancing character order** (`indexOf(part, searchFrom)`) inside the target `canonical_body`!
     - If all parts match in order:
       - If `provenance.quoteSha256` is omitted OR equals `actualHash` OR (for `pas-*`) equals `passage.quote_sha256`, return `{ ok: true, code: 'VERIFIED_EXCERPT', sourceId, canonicalSha256: actualHash }`.
       - Else return `{ ok: false, code: 'FUNDUS_HASH_MISMATCH', ... }`.
     - If any part fails to match verbatim in order: return `{ ok: false, code: 'FUNDUS_QUOTE_DRIFT', sourceId, canonicalSha256: actualHash, message: 'Quoted text diverges from verbatim archive source (segment not found: "...")' }`.
4. **`GalleyPreflightWarningLike` mapping in `checkQuotes(packet, cwd, annotations?)` (Tri-State Preflight — Amended for `0.1.2`):**
   - **Keep `verifyQuote({ text, provenance })` Rule 0 unchanged:** non-`pas-*`/`src-*` IDs still return `{ ok: true, code: 'NON_FUNDUS_ID', sourceId, canonicalSha256 }` on direct API calls so programmatic callers distinguish valid external citations from corrupted Fundus quotes.
   - **Inside `checkQuotes(packet, cwd, annotations?)` (the Galley preflight hook):**
     1. If a block has `block.type === 'source_text'` and `!block.provenance`, emit `{ code: 'FUNDUS_UNSOURCED_QUOTE_BLOCK', severity: 'warn', sheetId, blockId: block.id, message: \`Block \${block.id} (source_text) has no provenance metadata attached.\` }`.
     2. For every block across `packet.sheetOrder` where `block.provenance` is set, and every unresolved annotation where `annotation.provenance` is set:
        - When `verifyQuote` returns `ok: false`, emit `severity: 'error'` with `code: res.code` (`'FUNDUS_UNKNOWN_SOURCE' | 'FUNDUS_QUOTE_DRIFT' | 'FUNDUS_HASH_MISMATCH'`), `sheetId`, `blockId`, and concise English `message` (blocks agent export & triggers `dsh-regisseur` self-repair).
        - When `verifyQuote` returns `res.code === 'NON_FUNDUS_ID'`, emit `severity: 'warn'` with `code: 'FUNDUS_UNVERIFIED_EXTERNAL_ID'`, `sheetId`, `blockId`, and concise English `message` (surfaces hallucinated/unimported external IDs visibly in preflight without blocking legitimate human textbook references like `'textbook-p42'`).

### 3.5 Deterministic Prose Chunker (`src/core/chunker.ts`)
`chunkTextIntoPassages(rawText: string, opts?: { maxPassageChars?: number; locatorPrefix?: string })`:
1. Normalize UTF-8 `NFC` and `\r\n` → `\n`. Strip optional YAML frontmatter (`---\n...\n---\n`) if parsed separately into metadata.
2. Track Markdown ATX headings (`^(#{1,4})\s+(.+)$`) to maintain `sectionSeq` (`1, 2, ...`, starting at `1` even before the first heading) and `currentHeading`.
3. Split section prose on blank lines (`/\n{2,}/`) into logical paragraphs (preserving fenced code blocks or Markdown tables intact as single paragraphs).
4. Greedily pack consecutive paragraphs within the **same** heading section separated by `\n\n` while `combined.length <= maxPassageChars` (default `900`).
5. If a single paragraph exceeds `maxPassageChars * 1.5` (`1350` chars), split cleanly on sentence boundaries (`/(?<=[.!?])\s+(?=[A-ZÄÖÜ"„0-9])/`) up to `maxPassageChars`, falling back to whitespace split at `maxPassageChars * 1.75` (`1575` chars) — **never** cutting mid-word unless an unbroken token exceeds `1575` chars.
6. Format `locator`:
   - Default: `§${sectionSeq} ¶${paraSeqInSection}` (or `${locatorPrefix} ¶${ordinal + 1}` for web-mission artifacts, e.g. `p-8f01cc19 ¶1`).

### 3.6 FTS5 Query Sanitizer & BM25 Ranker (`src/core/search.ts`)
Raw user or 27B-model search strings frequently contain colons, hyphens, parentheses, quotes, or slashes (e.g. `"Preußen: Kinder-Arbeit (1839)?"`, `"bpb.de/strompreise"`), which crash raw SQLite `MATCH` with `fts5: syntax error` or treat `-Arbeit` as `NOT Arbeit`!
- **`sanitizeFts5Query(raw: string): { andExpr: string; orExpr: string; tokens: string[] }`:**
  - Extract tokens matching `/[\p{L}\p{N}]{2,}/gu` (keep 1-char digits if numeric, cap at 12 tokens).
  - Escape double quotes and format each token as prefix match `"token"*`.
  - `andExpr = tokens.map(t => `"${t}"*`).join(' AND ')`
  - `orExpr = tokens.map(t => `"${t}"*`).join(' OR ')`
- **Two-pass `bm25()` execution:**
  - Rank via `bm25(fundus_fts, 0, 0, 0, 5.0, 4.0, 3.0, 1.0) AS rank` (note SQLite `bm25()` returns negative numbers where **more negative = better match**, so `ORDER BY rank ASC, entry_id ASC`).
  - Run `andExpr` first; if `0` rows returned and `tokens.length > 1`, automatically fall back to `orExpr`!
  - Apply structured SQL `WHERE` filters when provided (`kind`, `tag`, `language`).
  - If `query.trim() === ''` or `'*'`, list most recently updated entries (`ORDER BY s.updated_at DESC, entry_id ASC`) so UI browsing works with an empty search box!

### 3.7 Pure-Node Media Header Sniffer (`src/core/media.ts`)
Zero npm dependencies; inspects `Buffer` headers in `< 1 ms`:
- **PNG:** `\x89PNG\r\n\x1a\n` → `mimeType: 'image/png'`, `widthPx = readUInt32BE(16)`, `heightPx = readUInt32BE(20)`.
- **GIF:** `GIF87a` / `GIF89a` → `mimeType: 'image/gif'`, `widthPx = readUInt16LE(6)`, `heightPx = readUInt16LE(8)`.
- **JPEG:** `\xFF\xD8` → scan markers until SOF0..SOF3/SOF5..SOF7/SOF9..SOF11/SOF13..SOF15 → `mimeType: 'image/jpeg'`, `heightPx = readUInt16BE(off + 5)`, `widthPx = readUInt16BE(off + 7)`.
- **WebP:** `RIFF....WEBP` → `mimeType: 'image/webp'`:
  - `VP8X` chunk (`off 12`): 24-bit LE `(width - 1)` @ `24`, `(height - 1)` @ `27`.
  - `VP8L` chunk: signature `0x2f` @ `20`, 14-bit `(width - 1)` & `(height - 1)` packed in `readUInt32LE(21)`.
  - `VP8 ` chunk: frame tag + start code `9d 01 2a` @ `23`, 14-bit LE width @ `26`, height @ `28`.
- **SVG:** UTF-8 prefix (`<svg` or `<?xml` containing `<svg`) → `mimeType: 'image/svg+xml'`, extract numeric `width`/`height` attributes or `viewBox="minX minY W H"` floats rounded to integer `widthPx`/`heightPx`.
- Reject unsupported binary formats with structured `{ ok: false, code: 'UNSUPPORTED_MEDIA_TYPE', message }`.

---

## 4. Tools, `ctx.fundus` Service & HTTP Endpoints

### 4.1 Prime-11 Core Tools (`ctx.tools.register` — Read-Only, Always Safe)

#### 1. `fundus_search`
- **Parameters (Strict, flat, closed):**
  - `query` (`string`, `required: true`): Keywords or phrase to search across source passages, titles, tags, and media captions (`'*'` lists recent items).
  - `kind` (`string`, `enum: ['all', 'passage', 'source', 'media']`, optional, default `'all'`).
  - `tag` (`string`, optional): Exact tag filter (case-insensitive).
  - `language` (`string`, optional): ISO language code filter (`'en'`, `'de'`, etc.).
  - `limit` (`integer`, optional): Max hits (`1..25`, default `8`).
- **Receipt (`< 2500` chars compact JSON):**
  ```ts
  {
    ok: true,
    query: string,
    totalMatches: number,
    hits: Array<
      | {
          kind: 'passage'
          id: string                 // 'pas-<12hex>' — pass to fundus_read!
          sourceId: string           // 'src-<12hex>'
          title: string
          citation: string
          locator: string
          quoteSha256: string
          license: string
          tags: string[]
          snippet: string            // <= 240 chars verbatim preview
        }
      | {
          kind: 'media'
          id: string                 // 'src-<12hex>' — pass to fundus_read!
          sourceId: string
          title: string
          mimeType: string
          widthPx: number | null
          heightPx: number | null
          caption: string
          license: string
          tags: string[]
        }
    >
  }
  ```

#### 2. `fundus_read`
- **Parameters:**
  - `id` (`string`, `required: true`): Passage ID (`pas-<12hex>`) or Source/Media ID (`src-<12hex>`).
  - `includePassages` (`boolean`, optional, default `false`): When `id` is a `src-*` document, whether to include its ordered `passages` list (capped at first `50` outlines/bodies).
- **Receipt for `pas-<12hex>`:**
  ```ts
  {
    ok: true,
    kind: 'passage',
    id: string,                      // 'pas-<12hex>'
    sourceId: string,                // 'src-<12hex>'
    title: string,
    author: string,
    publishedDate: string,
    language: string,
    license: string,
    originUrl: string,
    locator: string,
    text: string,                    // Full verbatim passage text
    quoteSha256: string,
    /** Ready to pass straight into `galley_edit_block` `block.provenance`! */
    provenance: {
      sourceId: string,              // 'pas-<12hex>'
      quoteSha256: string,
      citation: string,
      locator: string
    }
  }
  ```
- **Receipt for `src-<12hex>` (Document or Media):**
  Returns full bibliographic / media metadata (`mimeType`, `widthPx`, `heightPx`, `caption`, `attribution`, `blobPath` absolute path on local disk so local tools/Galley can stage media if needed, `passageCount`, plus `passages` summary/list).
- Unknown or malformed ID returns `{ ok: false, code: 'NOT_FOUND' | 'INVALID_ID', message }` (never throws!).

### 4.2 Long-Tail Tools on `ctx.fundus` (`StudioTailToolProvider`)
`ctx.fundus.listTailTools()` returns four `StudioTailToolDescriptor` objects with `additionalProperties: false` schemas (executed by `ctx.fundus.executeTailTool(name, args, exec)`):

1. **`fundus_ingest`** (`category: 'archive-intake'`):
   - Ingests either a local file/directory (`filePath` — `.md`, `.txt`, `.json` source-pack, or directory of `.md`/`.txt`/`.json`/media files!) OR inline text (`content` + `title`).
   - Optional metadata args: `title`, `citation`, `author`, `publishedDate`, `language`, `license`, `originUrl`, `tags` (`string[]`).
   - **`.json` Source-Pack Batch Format (Great for Corpus Seeding!):** If a `.json` file contains `{ "sources": [ { "title": "...", "content": "...", "citation"?: "...", "author"?: "...", "publishedDate"?: "...", "language"?: "...", "license"?: "...", "originUrl"?: "...", "tags"?: ["..."] } ] }` (or a top-level array of those objects), `fundus_ingest` ingests every item in a single fast SQLite transaction and returns `{ ok: true, ingestedSources, totalPassages, deduplicatedBlobs, sourceIds }`!
2. **`fundus_import_mission`** (`category: 'archive-intake'`):
   - Parameters: `missionId` (`string`, optional — `'m-<8hex>'`, defaults to all completed/active missions when `importAll: true`), `missionsDir` (`string`, optional — custom `.dsh/web-missions` or external corpus directory; defaults to `<cwd>/.dsh/web-missions`), `tags` (`string[]`, optional), `license` (`string`, optional), `includeThin` (`boolean`, optional, default `false`).
   - Imports every `quality === 'full'` `pages/p-*/page.json` artifact, preserving `url`/`finalUrl`, `fetchedAt`, `mission_id`, `artifact_id`, and chunking `page.content` into verbatim `SourcePassage`s (`locator: "${artifact_id} ¶1"`, etc.).
   - Returns `{ ok: true, importedMissions, importedSources, importedPassages, skippedNonFull, sourceIds }`.
3. **`fundus_tag_media`** (`category: 'archive-intake'`):
   - Parameters: `filePath` (`string`, optional — required on new media ingest unless updating an existing `sourceId`), `sourceId` (`string`, optional — `'src-<12hex>'` to update caption/tags/license on an already-indexed media item), `title` (`string`, required), `caption` (`string`, required), `tags` (`string[]`, optional), `license` (`string`, optional), `attribution` (`string`, optional), `originUrl` (`string`, optional), `language` (`string`, optional).
   - Sniffs dimensions (`PNG`/`JPEG`/`GIF`/`WebP`/`SVG`), stores deduplicated blob in `blobs/sha256/`, indexes in `media_meta` + `fundus_fts`, returns `{ ok: true, sourceId, sha256, mimeType, widthPx, heightPx, deduplicated }`.
4. **`fundus_delete`** (`category: 'archive-admin'`):
   - Parameters: `sourceId` (`string`, required — `'src-<12hex>'`).
   - Deletes `sources` row (`ON DELETE CASCADE` cleans `passages` + `media_meta`), removes `fundus_fts` entries `WHERE source_id = ?`, and garbage-collects the blob file **only** if zero remaining `sources` reference `blob_sha256`.

### 4.3 HTTP Routes on `ctx.webServer` (`src/host/httpDispatch.ts`)
All routes return `application/json; charset=utf-8` with `cache-control: no-store` (except `GET /api/fundus/blob` which streams binary media with `content-type` + `x-content-type-options: nosniff`):
1. **`GET /api/fundus/health`** → `{ ok: true, plugin: 'dsh-fundus', version: '0.1.0', vaultDir, stats: { sources, passages, media, blobs } }`
2. **`GET /api/fundus/search?q=<query>&kind=<all|passage|source|media>&tag=<tag>&lang=<lang>&limit=<1..50>`** → `{ ok: true, stats, ...searchResult }`
3. **`GET /api/fundus/item?id=<pas-...|src-...>&includePassages=1`** → `fundus_read` JSON payload (`404` if `NOT_FOUND`).
4. **`GET /api/fundus/blob?sourceId=<src-...>`** → Streams media blob bytes (`image/png`, `image/jpeg`, `image/webp`, `image/gif`, `image/svg+xml` with CSP `sandbox` header on SVG!) so the right-sidebar `Fundus` tab renders crisp media thumbnails safely.
5. **`POST /api/fundus/ingest`** (JSON body `<= 8 MiB` supporting `{ op: 'ingest' | 'import_mission' | 'tag_media' | 'delete', ...args }`) → Dispatches directly to the corresponding core method and refreshes the `ivoryShell` shelf badge!

---

## 5. Lightweight Right-Sidebar Inspector UI (`src/client/`)

Keep `src/client/` **lean, calm, and read-only (`<= 220` lines total)** — the agent is the primary consumer; the pane lets the human see and verify what is inside their Fundus:
- Inline `<style data-dsh-fundus>` mounted via `ctx.effect` (zero `.css` sidecar output!). Uses `var(--ivory-paper, #FAF7F2)`, `var(--ivory-desk, #EFE9DF)`, `var(--ivory-ink, #1C1917)`, `var(--ivory-ink-muted, #57534E)`, `var(--ivory-line, #E3DCD0)`, `var(--ivory-verified, #3D6B4F)`.
- **Header strip:** Vault count summary (`{sources} sources · {passages} passages · {media} media`) + Refresh button (`↻`).
- **Search bar + 4 Filter Pills:** `All` | `Passages` | `Sources` | `Media` (debounced `150 ms` fetch to `/api/fundus/search`; empty query shows recent entries).
- **Result Cards:**
  - **Passage card:** Title, `locator`, `pas-…` ID badge (click copies `pas-…` to clipboard via `navigator.clipboard?.writeText`), verbatim snippet, license/tags footer; clicking expands full verbatim text + `quoteSha256` from `/api/fundus/item`.
  - **Media card:** `48×48` `<img>` thumbnail (`/api/fundus/blob?sourceId=...`), title, `{widthPx}×{heightPx}`, caption, license, `src-…` ID badge.
- **Bilingual Copy (`src/shared/i18n.ts` + `locale/{en,de}.json`):**
  - `locale/en.json`: `{ "meta": { "title": "Fundus studio archive", "description": "Local SQLite FTS5 source archive, verbatim quote provenance verifier, and media catalog for DeepSeek Harness." } }`
  - `locale/de.json`: `{ "meta": { "title": "Fundus Studio-Archiv", "description": "Lokales SQLite-FTS5-Quellenarchiv, Zitat-Provenienzprüfung und Medienkatalog für DeepSeek Harness." } }`

---

## 6. Repository Layout & Build Configuration

```text
dsh-fundus/
├── agent/                        # Gitignored studio-kit symlinks + SPEC.md
├── AGENTS.md                     # Gitignored house rules
├── README.md                     # English-first OSS documentation
├── LICENSE                       # MIT
├── icon.svg                      # Minimal archive box / index card SVG icon (<= 8 KiB)
├── locale/
│   ├── en.json                   # Plugin Manager metadata (English, sentence case)
│   └── de.json                   # Plugin Manager metadata (German)
├── cordis.patch.yml              # Inserts dsh-fundus
├── package.json                  # v0.1.0; zero runtime dependencies; exports ., ./core, ./client, ./locale/*.json, ./icon
├── build.mjs                     # buildDshPlugin({ modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }] })
├── tsconfig.json                 # target: es2024, lib: ["ES2024", "DOM", "DOM.Iterable"], jsx: "react-jsx", strict: true, types: ["node"]
├── src/
│   ├── types.d.ts                # Offline ambient types: @deepseek-ai/*, react, react/jsx-runtime (zero @types/react install!)
│   ├── shared/
│   │   ├── types.ts              # Public types, StudioTailToolProvider, Galley/IvoryShell duck-types, TODO(v0.2-vision) seam
│   │   └── i18n.ts               # EN + DE UI strings with 100% key parity
│   ├── core/
│   │   ├── index.ts              # Hermetic barrel (zero @deepseek-ai/* runtime imports -> lib/core.mjs)
│   │   ├── config.ts             # resolveFundusConfig(raw, env)
│   │   ├── blobs.ts              # SHA-256 content-addressed BlobStore + path-traversal guard
│   │   ├── quotes.ts             # canonicalizeQuote, computeQuoteSha256, galleyInlinesToText, verifyQuote
│   │   ├── chunker.ts            # Deterministic heading/paragraph chunker + §/¶ locators
│   │   ├── media.ts              # Pure-Node PNG/JPEG/GIF/WebP/SVG header dimension sniffer
│   │   ├── search.ts             # sanitizeFts5Query + 2-pass AND->OR bm25() builder
│   │   ├── missions.ts           # dsh-web-missions store reader (quality === 'full' honesty filter)
│   │   └── vault.ts              # FundusVault (node:sqlite DatabaseSync, CRUD, tailTools descriptors, preflight check)
│   ├── host/
│   │   ├── index.ts              # Cordis host face: ctx.provide('fundus'), Prime-11 tools, galley preflight, ivoryShell badge, routes
│   │   └── httpDispatch.ts       # Pure Node HTTP handler for /api/fundus/{health,search,item,blob,ingest}
│   └── client/
│       ├── index.tsx             # Top-level sidebarRightTabs + slot registration + <style data-dsh-fundus>
│       ├── FundusIcon.tsx        # Minimal SVG icon
│       └── FundusPane.tsx        # Read-only search + filter pills + passage/media inspector cards
└── test/
    ├── config-quotes-chunker.test.mjs  # Config validation, smart-quote/ellipsis canonicalization, Tier-1 & Tier-2 quote checks
    ├── media-blobs.test.mjs            # Binary header sniffing (PNG/JPEG/GIF/WebP/SVG), SHA-256 dedup, traversal rejection
    ├── vault-missions.test.mjs         # FTS5 punctuation safety, BM25 ranking, web-missions import (skips thin/blocked), delete GC
    ├── scale-dedup.test.mjs            # Broad multi-topic corpus + duplicated ingests + 600-passage BM25 < 25ms benchmark
    ├── host-galley-http.test.mjs       # Synchronous galley preflight integration, Prime-11 vs tailTools, /api/fundus/* HTTP server
    └── client-bundle.test.mjs          # Verifies ModuleLoader CJS output, no .css sidecar, only PLATFORM_EXTERNALS required
```

### Offline Build & Zero-Dependency Rule
Do **not** run `npm install` or add runtime packages to `package.json`:
- `node:sqlite`, `node:crypto`, `node:fs`, `node:http`, and `node:path` are built into Node `>= 22.5` (`v24.22.3` on host), and `node_modules/@types/node/sqlite.d.ts` is already present.
- Declare minimal React (`useState`, `useEffect`, `useCallback`, `useRef`, `CSSProperties`, `ReactNode`, `JSX.IntrinsicElements`) and `react/jsx-runtime` shims inside `src/types.d.ts` just like `dsh-ivory-shell`.

---

## 7. Milestones & Acceptance Gates (Execute Sequentially)

### Milestone `M1` — Hermetic SQLite FTS5 Vault, Quote Verifier, Media Sniffer & Scale Tests
1. Implement `src/shared/{types,i18n}.ts` and `src/core/{config,blobs,quotes,chunker,media,search,missions,vault,index}.ts` with **zero `@deepseek-ai/*` runtime imports**.
2. Write `test/{config-quotes-chunker,media-blobs,vault-missions,scale-dedup}.test.mjs` against `fs.mkdtempSync` temp vaults:
   - **Quote Verifier:** Exact `quoteSha256` match (`VERIFIED_EXACT`), curly-quote/dash/blockquote-prefix normalization, multi-segment `[...]` / `[…]` + Galley `cloze` inline excerpt verification (`VERIFIED_EXCERPT`), word-tamper detection (`FUNDUS_QUOTE_DRIFT`), non-Fundus `sourceId` passthrough (`NON_FUNDUS_ID`).
   - **FTS5 Punctuation & BM25:** Queries with colons, hyphens, parentheses, German umlauts (`"Preußen: Kinder-Arbeit (1839)?"`) never throw SQLite syntax errors and rank relevant passages #1.
   - **Web-Missions Honesty Gate:** Mock a `.dsh/web-missions/m-deadbeef/` store with `full`, `thin`, and `blocked` `page.json` artifacts; verify `importMission` imports **only** `full` pages and reports `skippedNonFull: 2`.
   - **Scale & Deduplication (`scale-dedup.test.mjs`):** Ingest a mixed multi-era corpus (60+ sources / 600+ passages) plus duplicate ingests of the exact same files/missions; assert `blobs` count equals unique payloads (`deduplicated: true`), `sources`/`passages` counts stay idempotent, and BM25 search completes in `< 25 ms`.
3. **Gate:** `npm run build && npm test` passes in `< 300 ms` with `0` TypeScript errors.

### Milestone `M2` — Cordis Host Face, Prime-11 Tools, Synchronous Galley Preflight & HTTP API
1. Implement `src/types.d.ts` and `src/host/{httpDispatch,index}.ts`:
   - `ctx.provide('fundus', fundusService)` exposing `search`, `read`, `verifyQuote`, `getStats`, `getVaultDir`, `listTailTools`, `executeTailTool`, and `registerVisionAdapter`.
   - Register **only** `fundus_search` and `fundus_read` on `ctx.tools` (verify `output.render` uses 2-arg `(_args, value)` signature!).
   - Attach synchronous `checkQuotes(packet, cwd)` to `ctx.galley.registerPreflight('fundus-quotes', ...)` via `ctx.inject(['galley'], ...)`.
   - Attach `SOURCES` shelf item + live count badge to `ctx.ivoryShell.registerShelfItem(...)` via `ctx.inject(['ivoryShell'], ...)`.
   - Register `/api/fundus/{health,search,item,blob,ingest}` on `ctx.webServer` with `ctx.effect(() => unregister)` disposal.
2. Write `test/host-galley-http.test.mjs` using a real ephemeral `node:http` server (`port: 0`) and a mock Cordis `ctx` (that throws on un-injected property reads to catch the Cordis Proxy Trap!):
   - Verify `ctx.tools` receives **only** `fundus_search` and `fundus_read` (`2` Prime-11 tools), while `ctx.fundus.listTailTools()` exposes all `4` strict-schema tail tools (`additionalProperties: false`).
   - Verify `checkQuotes` runs **synchronously** (`Array.isArray(result) === true`, not a `Promise`!) and flags tampered `source_text` blocks with `severity: 'error'` and `code: 'FUNDUS_QUOTE_DRIFT'`.
   - Verify `/api/fundus/*` routes + SVG `Content-Security-Policy: sandbox` header on `/api/fundus/blob`, and verify `ctx.effect` disposers tear down cleanly on unload (never on mount!).
3. **Gate:** `npm run build && npm test` green; `node -e "import('./lib/index.js').then(m => console.log(Object.keys(m)))"` succeeds in plain Node.

### Milestone `M3` — Lightweight `Fundus` Right-Sidebar Tab, Metadata & `:3090` Verification
1. Update `tsconfig.json` (`"lib": ["ES2024", "DOM", "DOM.Iterable"]`, `"jsx": "react-jsx"`) and `package.json` (`"version": "0.1.0"`, `"exports"` with `./locale/*.json` + `./icon`, `"files": ["lib", "cordis.patch.yml", "locale/*.json", "icon.svg", "README.md", "LICENSE"]`, `"dsh.client.inject"`).
2. Add `icon.svg`, `locale/en.json`, `locale/de.json`, and update `README.md`.
3. Implement `src/client/{FundusIcon,FundusPane,index}.tsx` (`<= 220` lines, inline `<style data-dsh-fundus>`, zero `.css` sidecar).
4. Add `test/client-bundle.test.mjs` verifying `lib/client.js` starts with `window.__ModuleLoader__.load({ id: "dsh-fundus"`, emits **no** `lib/client.css`, and only `require()`s `PLATFORM_EXTERNALS`.
5. Run air-gapped `:3090` config composition check (never touching `:3080`, `:8080`, `:11434`, or `~/.dsh`):
   ```sh
   IVORY_FUNDUS_DIR="$PWD/.dsh/fundus-3090" ./agent/scripts/boot-3090.sh --dump-config
   ```
6. **Final Gate:** `npm run prepublishOnly` (`npm run build && npm test`) 100% green, `git status` clean of untracked temp artifacts.
