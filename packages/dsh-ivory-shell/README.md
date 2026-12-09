# dsh-ivory-shell

> **Version:** `0.2.0` — part of **[The Ivory Tower](https://github.com/janpauldahlke/the-ivory-tower)** Studio suite for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`)

`dsh-ivory-shell` transforms DeepSeek Harness into a **calm, paper-first Document, Research & Curriculum Co-Authoring Studio** with **zero upstream fork**.

## Key Capabilities

1. **Zero-Fork Studio Mode (`cordis.patch.yml`):** Disables built-in software-engineering presets (`standard`, `ptc`, `minimal`, `cordis`), terminal/file-tree/shell chrome, and registers a single clean **`studio`** preset (`persona` + `time-context` + scoped `tool-fs` + `compaction` + `tool-ask-user` + `present`, inheriting host studio organs such as `dsh-galley`, `dsh-fundus`, and `dsh-web-discovery`). Enables lazy in-memory SQLite session FTS (`openAt: first-search`).
2. **Paper-First Editorial Theme (`ctx.theme.overrideTokens` + Embedded CSS):** Overrides `--dsw-*` tokens with warm `{ light, dark }` Paper/Desk/Ink pairs (`#FAF7F2` / `#EFE9DF` / `#1C1917` / `#E3DCD0` / `#B3402A` / `#3D6B4F`), publishes `--ivory-*` CSS custom properties, mounts a small-caps serif **`IVORY TOWER`** wordmark, and defaults `ui-chat` to `compact` transcript folding when unset.
3. **Tier-2 Course Directories (`~/IvoryTower/Courses/{slug}/`) ↔ `dsh` Workspaces:** Hermetic `CourseStore` scaffolds `{slug}/`, `galley-exports/`, `almanac/`, and `.ivory-course.json`, syncs Courses into `ctx.workspaceRegistry` on startup, and auto-seeds `general` (`General`) on empty cold starts so `dsh` never falls back to `~/Documents/deepseek-harness/default`.
4. **Seven Typed Client UI Slots (`priority: -10` / `order: -10`):**
   - `sidebar.brand.mark` & `sidebar.brand.name` — Architectural column emblem & **`IVORY TOWER`** serif wordmark.
   - `sidebar.workspaces` — **Noun-First Studio Shelf**: Course switcher (`+ New course`), `[+ New]`, live Galley **`DOCUMENTS`** (`○ draft · ◐ staged · ● clean · ▲ stale`), extensible companion sections (`SOURCES` / `UNIT PLAN`), and Course-scoped **`CONVERSATIONS`** disclosure — guarded by a **Turn-Busy Lock** (`◐ Working… · Stop to switch`) whenever a turn is streaming while keeping `Stop` unlocked.
   - `conversation.hero.brand.mark` & `conversation.hero.frame` — Centered **`720px` Paper Start Desk** with starter task cards (live `GalleyTemplateBlueprint` cards or 3 domain-neutral fallbacks) and a **Continue** row, preserving `{children}` in a stable Fiber slot across `hero === true ↔ false` so the composer `<textarea>` never remounts.
   - `conversation.input.dock` — **Staged Review Banner** (`◐ Nothing was overwritten. {count} drafts await your hand.` + `[Review]`) when the session's active Galley document holds pending proposals.
   - `shell.bottom` — **Quiet Bottom Status Bar** (`26px`) anchoring Course + active document proof state on the left and consolidating polite `👁️ Follow` + unified Stage Monitor / Turn Status at the far bottom-right.
5. **Bilingual EN / DE Support:** Complete key-matched English and German client dictionaries (`src/shared/i18n.ts`) plus Plugin Manager display manifests (`locale/en.json`, `locale/de.json`, `icon.svg`).

## Host Service (`ctx.ivoryShell`) & HTTP Routes

Companion bricks (`dsh-fundus`, `dsh-almanac`, `dsh-galley-templates`) can attach to `ctx.ivoryShell`:
- `ivoryShell.getCoursesRoot(): string`
- `ivoryShell.listCourses(): CourseRecord[]`
- `ivoryShell.ensureCourse({ title, slug? }): Promise<{ course, workspaceId?, created }>`
- `ivoryShell.registerShelfItem(item): () => void`
- `ivoryShell.registerTaskCard(card): () => void`

HTTP endpoints registered on `ctx.webServer` (`application/json; charset=utf-8`, `cache-control: no-store`):
- `GET /api/ivory-shell/status`
- `GET /api/ivory-shell/courses`
- `POST /api/ivory-shell/courses`
- `GET /api/ivory-shell/desk?cwd=<encoded>&sessionId=<optional>`
- `POST /api/ivory-shell/select-packet`

## Configuration

| Option | Type | Default | Description |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Enable studio routes and shell surfaces. |
| `coursesRoot` | `string` | `~/IvoryTower/Courses` | Root directory for Course workspaces (or `IVORY_COURSES_ROOT`). |
| `autoSeedGeneralCourse` | `boolean` | `true` | Auto-seed `general` Course when both `coursesRoot` and `workspaceRegistry` are empty. |
| `brandTitle` | `string` | `'IVORY TOWER'` | Small-caps brand title (`<= 40` chars). |
| `compactTranscriptDefault` | `boolean` | `true` | Seed `ui-chat` `transcriptView: 'compact'` when unset. |

## Development

```sh
npm run build           # node build.mjs && tsc --noEmit
npm test                # node build.mjs && node --test "test/**/*.test.mjs"
npm run prepublishOnly  # full build + typecheck + unit/HTTP/bundle test suite
```

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
