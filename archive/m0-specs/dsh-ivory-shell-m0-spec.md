# `dsh-ivory-shell` — Specification (`v0.1.0`)

Decision-complete implementation spec for **`dsh-ivory-shell` (`v0.1.0`)** in The Ivory Tower studio stack. Every `@deepseek-ai/deepseek-harness` (`dsh`) and `dsh-galley` contract required to build, typecheck, test, and verify this package is documented right here and in `agent/DSH_PLUGIN_CONTRACT.md` — **do not grep or read `../` sibling repositories**.

---

## 1. Purpose & Strict Brick Boundaries

Out of the box, DeepSeek Harness (`@deepseek-ai/dsh-web-app`) presents a software-engineering IDE shell: cool-blue/dark chrome, `bash` / `glob` / `grep` tools, right-hand file-tree and terminal tabs, a whale hero screen (`"Venture into the unknown [Preview]"`), and a raw chat-session sidebar.

`dsh-ivory-shell` transforms `dsh` into a **calm, paper-first Document, Research & Curriculum Co-Authoring Studio** with **zero upstream fork**:

1. **Clean Studio Mode Takeover (`cordis.patch.yml`):** Disables all four built-in coder presets (`standard`, `minimal`, `cordis`, `ptc`), strips terminal/file-tree/coder chrome, enables `session-query-sqlite` (`first-search`), and registers a single default **`studio`** agent preset (`persona` + `compaction` + scoped `tool-fs` + `tool-ask-user` + `present`, inheriting host-plane studio organs `dsh-galley`, `dsh-fundus`, `dsh-web-discovery`).
2. **Paper-First Editorial Theme & Typography (`ctx.theme.overrideTokens` + Embedded CSS):** Replaces the whale brand with a small-caps serif **`IVORY TOWER`** wordmark, applies the warm Paper/Desk/Ink palette (`#FAF7F2` / `#EFE9DF` / `#1C1917` / `#E3DCD0` / `#B3402A` / `#3D6B4F`), publishes `--ivory-*` CSS custom properties for sibling bricks, and seeds `ui-chat` to **`compact`** folding so intermediate `Think` + raw tool traces collapse behind `▸` on turn completion.
3. **Tier-2 Course Directories (`~/IvoryTower/Courses/{slug}/`) ↔ `dsh` Workspaces:** Provides a hermetic `CourseStore` (`src/core/courses.ts`), syncs Courses into `ctx.workspaceRegistry` on startup (auto-seeding `~/IvoryTower/Courses/general/` when empty so `dsh` never creates `~/Documents/deepseek-harness/default`), and exposes `/api/ivory-shell/*` HTTP routes.
4. **Noun-First Left Shelf, `720px` Paper Start Desk, Turn-Busy Lock & Quiet Status Bar (`src/client/`):**
   - **Left Shelf (`sidebar.workspaces` shadowed at `priority: -10`):** Course switcher (`+ New Course`), `[+ New]`, live **`DOCUMENTS`** list (delegated to `dsh-galley`), extensible companion shelf sections, and a quiet Course-scoped **`Conversations`** disclosure — all guarded by a **Turn-Busy Lock** (`◐ Working… · Stop to switch`) while an LLM turn is streaming so mid-turn clicks never race session/packet bindings, while `Stop` remains unlocked.
   - **Paper Start Desk (`conversation.hero.frame` when `hero === true`):** Centered `max-width: 720px` `#FAF7F2` paper card replacing the stock whale/preview hero with Course context, 3 starter task cards (live `GalleyTemplateBlueprint` cards from `ctx.galley` with 3 domain-neutral fallbacks), and a **Continue** row of recent Course documents.
   - **Staged Review Banner (`conversation.input.dock`):** Appears above the composer whenever the active Galley document holds pending staged proposals (`◐`): *"Nothing was overwritten. {count} drafts await your hand."* with one-click `[Review]` opening the Galley workbench.
   - **Quiet Status Bar (`shell.bottom`):** Full-width bottom strip showing truthful connection/turn state on the left (`● Ready` / `◐ Working…`) and active Course + Document proof summary on the right (`{Course} · ● {pages}pp`).

### Explicit Non-Goals & Anti-Scope-Leak Rules (`v0.1.0`)
- **NEVER parse `.dsh/galley/packets/*` files directly on disk:** `○ draft · ◐ staged · ● clean · ▲ stale` derivation belongs to `dsh-galley`. `dsh-ivory-shell` reads document summaries and templates exclusively through the live `ctx.galley` Cordis service (when mounted on host).
- **NO speculative vaporware UI:** Do **not** render unbacked `Night shift` buttons, fake `€41 / €100` budget counters, or dead `UNIT PLAN` / `SOURCES` links in `v0.1.0`. Instead, provide a clean host/client shelf-section seam so `dsh-fundus` and `dsh-almanac` surface only when installed.
- **NO `.css` sidecar output:** `dsh-client-modules` loads only `lib/client.js`. Bundle CSS into `lib/client.js` as a string (`loader: { '.css': 'text' }` or TypeScript template string) and mount `<style data-dsh-ivory-shell>` via `ctx.effect`.

---

## 2. Exact Upstream `dsh` & `dsh-galley` Contracts (Do Not Guess)

### 2.1 Profile Patch Layering & `cordis.patch.yml`
`@deepseek-ai/dsh-web-app` applies its own `cordis.patch.yml` plus `./presets/{standard,ptc,minimal,cordis}.patch.yml` *before* user-installed profile bundles. Remember:
- Host-plane `tool-bash`, `tool-pwsh`, `tool-fs`, `tool-fs-search`, and `compaction-basic` are already `disabled: true` in `dsh-web-app`; sessions get coder tools from **`preset-standard`**.
- Modifying an existing row by `- id: <rowId>` **replaces that row's entire `config:` object** — always restate every config key that row owns.
- `AgentPresetRegistry` mounts each preset inside a child scope (`bindScopeParent`) over the host scope, so host-plane `ctx.tools.register(...)` calls (`dsh-galley`, `dsh-fundus`, `dsh-web-discovery`) are automatically inherited by **`preset-studio`**.

Exact `cordis.patch.yml` to ship in `dsh-ivory-shell`:

```yaml
# ── Strip developer / shell / coder chrome from dsh-web-app ──────────────────

- id: ui-brand-official
  disabled: true

- id: terminal-controller
  disabled: true

- id: ui-sidebar-terminal
  disabled: true

- id: ui-sidebar-files
  disabled: true

- id: open-in-app
  disabled: true

- id: ui-open-in-app
  disabled: true

- id: ui-settings-shell
  disabled: true

- id: workspace-changes
  disabled: true

- id: harness-dev-context
  disabled: true

# Enable lazy in-memory SQLite FTS session search on first query.
- id: session-query-sqlite
  config:
    path: ':memory:'
    openAt: first-search

# ── Disable all four built-in coder agent presets ────────────────────────────

- id: preset-standard
  disabled: true

- id: preset-ptc
  disabled: true

- id: preset-minimal
  disabled: true

- id: preset-cordis
  disabled: true

# Point the preset registry to the sole clean Studio preset.
- id: agent-preset-registry
  config:
    default: studio

# ── Insert preset-studio and dsh-ivory-shell ─────────────────────────────────

- insert:
    - id: preset-studio
      name: '@deepseek-ai/dsh-agent-preset'
      config:
        id: studio
        name: Studio
        description: Calm document, research, and curriculum co-authoring studio without shell access.
        order: 0
        plugins:
          - id: persona
            name: '@deepseek-ai/dsh-persona'
            config:
              prefix: >-
                You are a meticulous editorial, research, and curriculum co-authoring partner
                working in a structured document studio. Collaborate as a sharp peer: keep prose
                clear, verify primary sources, respect page budgets and house style, and prefer
                dedicated studio tools (such as galley and archive tools) when available.
              complete: true
              includeRuntimeContext: false
          - id: time-context
            name: '@deepseek-ai/dsh-time-context'
          - id: tool-fs
            name: '@deepseek-ai/dsh-tool-fs'
            config:
              read: true
              readImage: true
              write: true
              edit: true
              applyPatch: false
          - id: compaction
            name: cordis:group
            group: true
            isolate:
              compaction: true
              toolResultPruner: true
            config:
              - id: compaction-basic
                name: '@deepseek-ai/dsh-compaction-basic'
              - id: command-compact
                name: '@deepseek-ai/dsh-command-compact'
              - id: tool-result-pruner
                name: '@deepseek-ai/dsh-compaction-tool-result-pruner'
                config:
                  thresholdChars: 8192
                  headChars: 4096
                  tailChars: 1024
          - id: tool-ask-user
            name: '@deepseek-ai/dsh-tool-ask-user'
          - id: present
            name: '@deepseek-ai/dsh-tool-present'

    - id: dsh-ivory-shell
      name: dsh-ivory-shell
```

### 2.2 Host Services Available to `src/host/index.ts`
`dsh-ivory-shell` host face declares **`export const inject: string[] = []`** at top level so unit tests and headless/CLI runs never hang waiting on optional services, and attaches via `ctx.inject(...)` / optional property checks:

1. **`ctx.webServer`** (`ctx.inject(['webServer'], ...)`):
   ```ts
   export interface WebServerLike {
     register(route: {
       kind: 'exact' | 'prefix'
       path: string
       handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void
     }): () => void
   }
   ```
   *Remember `ctx.effect` trap:* `const unregister = innerCtx.webServer.register(...); innerCtx.effect(() => unregister, 'ivory-shell: route ...')`.
2. **`ctx.workspaceRegistry`** (`ctx.inject(['workspaceRegistry'], ...)`):
   Provided by `@deepseek-ai/dsh-workspace`:
   ```ts
   export interface WorkspaceEntityLike {
     readonly id: string
     readonly path: string
     readonly title: string
     readonly createdAt: string
     readonly updatedAt: string
     readonly sessionIds: readonly string[]
     setTitle(title: string): Promise<void>
   }

   export interface WorkspaceRegistryLike {
     list(): readonly WorkspaceEntityLike[]
     resolveByPath?(path: string): Promise<WorkspaceEntityLike | undefined>
     create(path: string, title?: string): Promise<WorkspaceEntityLike>
   }
   ```
   - Calling `workspaceRegistry.create(courseDir, title)` idempotently adopts an existing directory as a durable `dsh` Workspace (and `WorkspaceController` live-streams it to all connected browsers). If `resolveByPath` finds an existing workspace whose title still equals the raw slug while `.ivory-course.json` has a human `title`, call `existing.setTitle(title)` when no other workspace uses that title.
   - Because `dsh-ivory-shell` registers existing Courses (and auto-seeds `general` when both `coursesRoot` and `workspaceRegistry.list()` are empty) on startup, `workspaces.items.length > 0` before any browser runs cold-start restoration — preventing `dsh` from creating `~/Documents/deepseek-harness/default`.
3. **Optional `ctx.galley` (`dsh-galley@0.2.1` Host Service — Duck-Typed, Zero Import):**
   Track via `ctx.inject(['galley'], (gCtx) => { galleyRef = gCtx.galley; gCtx.effect(() => () => { galleyRef = undefined }, 'ivory-shell: galley ref') })` (plus fallback `(ctx as Record<string, unknown>).galley` check in tests):
   ```ts
   export interface GalleyTemplateBlueprintLike {
     readonly id: string
     readonly title: string
     readonly description?: string
     readonly source?: 'builtin' | 'plugin' | 'workspace'
   }

   export interface GalleyPacketSummaryLike {
     readonly id: string
     readonly title: string
     readonly rev: number
     readonly updatedAt: string
   }

   export interface GalleyLoadedPacketLike {
     readonly id: string
     readonly title: string
     readonly template: string
     readonly rev: number
     readonly reviewMode: 'auto' | 'review'
     readonly sheetOrder: readonly string[]
     readonly sheets: Readonly<Record<string, {
       readonly id: string
       readonly title: string
       readonly geometry?: { readonly targetPages?: number }
       readonly blocks: readonly { readonly id: string; readonly stale?: unknown | null }[]
     }>>
   }

   export interface GalleyProposalLike {
     readonly id: string
     readonly status: 'pending' | 'accepted' | 'rejected' | 'conflicted'
   }

   export interface GalleyStoreLike {
     list(): GalleyPacketSummaryLike[]
     load(packetId: string): GalleyLoadedPacketLike | null
     listProposals?(packetId: string): GalleyProposalLike[]
   }

   export interface GalleyServiceLike {
     listTemplates(cwd?: string): GalleyTemplateBlueprintLike[]
     getStore(cwd?: string): GalleyStoreLike
     getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
     setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: string): void
   }
   ```
   - **Document status dot (`DocumentStatusDot`) derived from `GalleyStoreLike` data (without touching disk):**
     - `'stale'` (`▲`): any block across `packet.sheets` has truthy `block.stale`.
     - `'staged'` (`◐`): not `'stale'`, and `listProposals(id)` has ≥1 item with `status === 'pending'`.
     - `'clean'` (`●`): not `'stale'` or `'staged'`, and total block count across sheets `> 0` with `packet.rev >= 1`.
     - `'draft'` (`○`): newly created / `0` blocks.

### 2.3 Client Services, Standard Props & UI Slots (`src/client/`)
Client bundle (`src/client/index.tsx`) may ONLY `require()` externals in `dsh-build-tools`'s `PLATFORM_EXTERNALS`:
- `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`
- `@deepseek-ai/cordis` (type-only)
- `@deepseek-ai/dsh-client-store` (`createSnapshotStore`)
- `@deepseek-ai/dsh-client-ui-slots` (type-only)
- `@deepseek-ai/dsh-client-ui-primitives`
- `@deepseek-ai/dsh-client-ui-dockkit`

Declare in `package.json`:
```json
"dsh": {
  "bundle": { "patch": "./cordis.patch.yml" },
  "client": {
    "platform": "web",
    "inject": [
      "@deepseek-ai/dsh-client-ui-layout",
      "@deepseek-ai/dsh-client-ui-sidebar",
      "@deepseek-ai/dsh-client-ui-conversation",
      "@deepseek-ai/dsh-client-ui-workspace",
      "@deepseek-ai/dsh-client-ui-sidebar-right",
      "@deepseek-ai/dsh-client-ui-theme",
      "@deepseek-ai/dsh-client-locale"
    ]
  }
}
```

In `src/client/index.tsx`, declare:
```ts
export const name = 'dsh-ivory-shell'
export const inject = ['slots', 'theme', 'locale']
```
*(Access optional peer services `ctx.uiWorkspace`, `ctx.workspaces`, `ctx.sessions`, `ctx.sidebarRight`, `ctx.configForms`, `ctx.conversation` defensively via `ctx.get?.('...')` / property read so client boot never stalls if one optional UI controller loads after `apply`.)*

#### Exact Client Service Faces (`src/types.d.ts`):
1. **`ctx.theme.overrideTokens('dsh-ivory-shell', tokens)`:**
   - Every token value MUST be `{ light: string, dark: string }` (passing a bare string throws a `TypeError` in `ThemeRuntime`!).
   - Returns `() => void` disposer — pass to `ctx.effect(() => disposeTheme, 'ivory-shell: theme tokens')`.
2. **`ctx.locale.register('ivoryShell', { en, de, zh: en })`:**
   - Note `zh` is a built-in baseline key in `LocaleRuntime`; passing `zh: en` alongside `en` and `de` guarantees fallback safety while giving full live `en` ↔ `de` switching via `ctx.locale.bind('ivoryShell')` and `ctx.locale.subscribe(...)`.
   - Dispose via `ctx.effect(() => disposeLocale, 'ivory-shell: locale')`.
3. **`ctx.configForms?.get('ui-chat')` (Compact Work-Details Default Seed):**
   - `const chatForm = ctx.configForms?.get?.('ui-chat')`. Subscribe once until `chatForm.getSnapshot().value` arrives; if `value.transcriptView == null`, call `void chatForm.set('transcriptView', 'compact')` and `void chatForm.set('performanceUsage', 'compact')` once (never overwriting an explicit user preference!).
4. **`ctx.uiWorkspace` & `ctx.workspaces` & `ctx.sidebarRight`:**
   - `ctx.workspaces.create({ path })` / `ctx.uiWorkspace.openWorkspace(workspaceId)` → switches the active Course and opens/reuses its blank session.
   - `ctx.uiWorkspace.openSession(sessionId)` → switches to a specific conversation in the Course.
   - `ctx.uiWorkspace.startSession(workspaceId, { prompt, whenDraftExists: 'replace' })` → opens or reuses a blank session in `workspaceId` and pre-fills the composer with `prompt`!
   - `ctx.sidebarRight?.openTab('galley', { destination: 'sidebar' })` → expands the right column (`45%` default width) and focuses `dsh-galley`'s Workbench tab (`TAB_KIND = 'galley'`, wrapped in `try/catch` in case `dsh-galley` is absent in unit tests).

#### Exact Client Slots Registered at Top Level of `apply(ctx)`:
*(All `single` slots in `dsh` sort ascending by `priority` where default is `0` and **lowest number wins** — registering at `priority: -10` cleanly shadows a `priority: 0` occupant without colliding or disabling its underlying service!)*

| Slot Name | Kind / Scope | Registration Options | Component Role |
|---|---|---|---|
| `sidebar.brand.mark` | `single` / `root` | `{ name: 'sidebar.brand.mark', priority: -10 }` | Crisp minimal architectural column/nib SVG (`size` prop, `currentColor`). |
| `sidebar.brand.name` | `single` / `root` | `{ name: 'sidebar.brand.name', priority: -10 }` | Small-caps serif **`IVORY TOWER`** (`14px`, `letter-spacing: 0.08em`, configurable). |
| `sidebar.workspaces` | `single` / `root` | `{ name: 'sidebar.workspaces', priority: -10 }` | **Noun-First Studio Shelf** (shadows `WorkspaceBrowser` while keeping `ctx.uiWorkspace` alive!). Receives `{ wide: boolean; expandSidebar: () => void }` + standard hooks `useWorkspaces`, `useSessions`, `useSessionStatus`. |
| `conversation.hero.brand.mark` | `single` / `root` | `{ name: 'conversation.hero.brand.mark', priority: -10 }` | Studio emblem fallback (`size` prop). |
| `conversation.hero.frame` | `hoc` / `root` | `{ name: 'conversation.hero.frame', id: 'ivory-start-desk', order: -10 }` | Wraps `{ children }` (`scrollBody`). **CRITICAL:** `{children}` MUST remain mounted in the exact same JSX slot across `hero === true` and `hero === false` so the composer `<textarea>` never remounts! When `hero === true`, sets `data-ivory-hero="true"` (hiding stock `.headline` via scoped CSS) and renders the centered **`720px` Paper Start Desk** above the composer stack. |
| `conversation.input.dock` | `list` / `session` | `{ name: 'conversation.input.dock', id: 'ivory-staged-banner', order: -10 }` | **Staged Review Banner:** Renders `null` unless the session's active Galley document has `stagedCount > 0`; when `> 0`, renders the `#FAF7F2` / `#B3402A` hairline card: *"◐ Nothing was overwritten. {count} drafts await your hand."* + `[Review]` button (`openTab('galley')`). |
| `shell.bottom` | `single` / `root` | `{ name: 'shell.bottom', priority: -10 }` | **Quiet Bottom Status Bar** (`26px` height, hairline top border `#E3DCD0`): left shows `● Ready` or `◐ Working…` (hover tooltip shows active session/workspace path); right shows `{CourseTitle}` + active document summary (`● 2pp` / `◐ 2 staged` / `▲ stale`). |

#### Standard Selector Hooks Automatically Passed by `dsh-client-ui-slots` to Every Slot Component:
```ts
export interface SlotStandardPropsLike {
  readonly sessionId?: string
  readonly useWorkspaces?: <T>(selector: (snap: {
    readonly items: readonly {
      readonly workspaceId: string
      readonly path: string
      readonly title: string
      readonly sessionIds: readonly string[]
      readonly updatedAt: string
    }[]
    readonly archivedSessionIds: readonly string[]
    readonly phase: 'pending' | 'ready'
  }) => T) => T
  readonly useSessions?: <T>(selector: (snap: {
    readonly ids: readonly string[]
    readonly byId: Readonly<Record<string, {
      readonly id: string
      readonly cwd: string
      readonly title?: string
      readonly blank: boolean
      readonly running: boolean
      readonly updatedAt: number
      readonly retainedBy?: { readonly mainView?: number }
    } | undefined>>
    readonly phase: 'pending' | 'ready'
  }) => T) => T
  readonly useSessionStatus?: <T>(selector: (
    snap: ReadonlyMap<string, { readonly running?: boolean }>
  ) => T) => T
}
```
- **Resolving the On-Screen Session & Turn-Busy Lock (`isTurnBusy`):**
  1. On-screen `activeSessionId` = `props.sessionId` (when in `session` scope) ?? first `id` in `sessions.ids` where `(sessions.byId[id]?.retainedBy?.mainView ?? 0) > 0`.
  2. `isTurnBusy` = `activeSessionId !== undefined && (statusMap.get(activeSessionId)?.running === true || sessions.byId[activeSessionId]?.running === true)`.
  3. **Turn-Busy Lock Invariant:** Whenever `isTurnBusy === true`, the Shelf **disables**:
     - Course switcher selection & `+ New Course` creation,
     - `[+ New]` session button,
     - Document switching (`POST /api/ivory-shell/select-packet`),
     - Conversation switching (`openSession`),
     and displays a calm inline pill **`◐ Working… · Stop to switch`** (`DE: ◐ Arbeitet… · Zum Wechseln stoppen`). `dsh`'s native `Stop` button in the composer stays 100% enabled so the user can cancel at any moment.

---

## 3. Design Tokens, Configuration, Course Store & HTTP API

### 3.1 The Paper-First Token Table (`src/core/theme.ts`)
 Exact tokens for `IVORY_PALETTE`:
- `paper`: `#FAF7F2` *(sheets, cards, composer, menus)*
- `desk`: `#EFE9DF` *(app canvas & left shelf background)*
- `ink`: `#1C1917` *(primary typography & primary button fill)*
- `inkMuted`: `#57534E` *(secondary labels & captions)*
- `inkSubtle`: `#8A8379` *(tertiary/placeholder text)*
- `line`: `#E3DCD0` *(1px hairline borders)*
- `lineStrong`: `#CFC6B8` *(emphasized / input borders)*
- `correction`: `#B3402A` *(stale `▲`, staged `◐`, margin notes — sole warm accent)*
- `correctionSoft`: `#F7EAE6` *(staged banner tint)*
- `verified`: `#3D6B4F` *(clean proofs `●`, vetted sources)*
- `verifiedSoft`: `#E8F0EB` *(clean badge tint)*

Dark-mode safety pair (required by `ThemeRuntime.overrideTokens` `{ light, dark }` contract so switching OS/user appearance to dark never renders unreadable black-on-black text, while keeping warm charcoal-paper character):
- Dark `desk`: `#191715`, Dark `paper`: `#23201D`, Dark `ink`: `#F3EFE8`, Dark `inkMuted`: `#B5ADA2`, Dark `line`: `#35302B`, Dark `correction`: `#E06C54`, Dark `verified`: `#68A37E`.

Map `IVORY_THEME_TOKENS` onto `--dsw-*`:
- `--dsw-alias-bg-base` (`desk`)
- `--dsw-specific-sidebar-fill` (`desk`)
- `--dsw-alias-bg-layer-1`, `--dsw-alias-bg-layer-2`, `--dsw-alias-card-fill`, `--dsw-specific-input-major`, `--dsw-alias-bg-overlay` (`paper`)
- `--dsw-alias-card-fill-hover`, `--dsw-specific-sidebar-nav-item-active` (`{ light: '#E6DFD3', dark: '#2D2925' }`)
- `--dsw-alias-border-l1`, `--dsw-alias-border-l2`, `--dsw-alias-border-l3` (`line`)
- `--dsw-alias-border-l4` (`lineStrong`)
- `--dsw-alias-label-primary`, `--dsw-alias-brand-primary`, `--dsw-alias-brand-text`, `--dsw-alias-button-primary-fill` (`ink`)
- `--dsw-alias-label-secondary`, `--dsw-alias-label-tertiary` (`inkMuted`)
- `--dsw-alias-label-caption` (`inkSubtle`)
- `--dsw-alias-state-business-primary`, `--dsw-alias-state-warn-primary`, `--dsw-alias-link` (`correction`)
- `--dsw-alias-state-business-tertiary`, `--dsw-alias-state-warn-tertiary` (`correctionSoft`)
- `--dsw-alias-state-success-primary` (`verified`)
- `--dsw-alias-state-success-tertiary` (`verifiedSoft`)

Embedded stylesheet (`buildIvoryStylesheet()` in `src/core/theme.ts`) publishes `:root` variables (`--ivory-paper`, `--ivory-desk`, `--ivory-ink`, `--ivory-ink-muted`, `--ivory-line`, `--ivory-correction`, `--ivory-verified`, `--ivory-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`, `--ivory-font-serif: Charter, "Source Serif 4", "Iowan Old Style", Georgia, serif`, `--ivory-radius: 6px`), styles `.ivory-*` Shelf / Start Desk / Banner / Status Bar elements, and scopes `[data-ivory-hero="true"] [class*="headline"] { display: none !important; }` so the stock whale + `"Venture into the unknown [Preview]"` header disappears cleanly when `dsh-ivory-shell` owns the blank screen.

### 3.2 Plugin Configuration (`IvoryShellConfig` in `src/core/config.ts`)
```ts
export interface IvoryShellConfig {
  /** Enable client theme & studio shell surfaces. Default: `true`. */
  readonly enabled?: boolean
  /** Root directory for Tier-2 Course workspaces. Default: `~/IvoryTower/Courses` (or `process.env.IVORY_COURSES_ROOT`). */
  readonly coursesRoot?: string
  /** Auto-create a starter `"General"` (`general`) Course on startup if `coursesRoot` and `workspaceRegistry` are empty. Default: `true`. */
  readonly autoSeedGeneralCourse?: boolean
  /** Displayed small-caps brand title in the Shelf header. Default: `'IVORY TOWER'`. */
  readonly brandTitle?: string
  /** Seed `ui-chat` `transcriptView: 'compact'` when the user has not set a preference yet. Default: `true`. */
  readonly compactTranscriptDefault?: boolean
}
```
- `resolveIvoryShellConfig(rawConfig, env?)` validates strictly:
  - Rejects unknown top-level keys with `Error('IvoryShellConfig: unknown key "..."')`.
  - Requires `coursesRoot` (when provided or via `IVORY_COURSES_ROOT`) to be a non-empty absolute path (expanding leading `~/` against `os.homedir()`).
  - Requires `brandTitle` (when provided) to be a trimmed non-empty single-line string `<= 40` chars.

### 3.3 Tier-2 Course Store (`CourseStore` in `src/core/courses.ts`)
Each Course is a directory under `{coursesRoot}/{slug}/`:
```text
~/IvoryTower/Courses/{slug}/
├── .ivory-course.json          # { version: 1, slug, title, createdAt, updatedAt }
├── galley-exports/             # Deliverable .pdf / .docx directory
└── almanac/                    # Unit spines directory
```
*(Note: `.dsh/galley/` is created lazily by `dsh-galley` itself — `CourseStore` never touches `.dsh/galley/`.)*

- **`slugifyCourseTitle(input: string): string`:**
  - Normalizes German umlauts deterministically (`ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`), NFKD-strips accents, lowercases, replaces non-`[a-z0-9]+` runs with `-`, trims leading/trailing `-`, caps at `48` chars.
  - Rejects empty result, `.`, `..`, or path separators with `CourseStoreError('INVALID_COURSE_TITLE', ...)`.
- **`CourseStore` API (synchronous or async pure `node:fs` + `node:path`):**
  - `listCourses(): CourseRecord[]` — scans direct subdirectories of `coursesRoot` (ignoring hidden `.` directories), reads `.ivory-course.json` if valid (falling back to directory basename as `title` if a user created a folder manually in Finder/Explorer!), sorted by `updatedAt` descending then `title` ascending.
  - `ensureCourse({ title, slug? }): { course: CourseRecord; created: boolean }` — validates slug stays strictly inside `path.resolve(coursesRoot)` (hard path-traversal guard!), creates `{coursesRoot}/{slug}`, `galley-exports/`, `almanac/`, and writes `.ivory-course.json` atomically (`tmp` + `rename`) if new.
  - `resolveCourseByCwd(cwd: string | undefined | null): CourseRecord | null` — resolves `realpath` / normalized path to match a Course under `coursesRoot`, or returns `{ slug: basename(cwd), title: basename(cwd), path: cwd, isExternalWorkspace: true }` metadata when viewing a non-`coursesRoot` directory.

### 3.4 Host Cordis Service (`ctx.ivoryShell`) & HTTP Endpoints (`src/host/`)
Provide `ctx.ivoryShell` via `ctx.provide('ivoryShell', service)` for companion bricks (`dsh-fundus`, `dsh-almanac`, `dsh-galley-templates`):
```ts
export interface CompanionShelfItem {
  readonly id: string
  readonly section: 'sources' | 'unit-plan' | 'custom'
  readonly label: { readonly en: string; readonly de?: string }
  readonly badge?: string | number
  /** Right-sidebar tab kind to open when clicked (e.g. `'fundus'`, `'almanac'`). */
  readonly rightTabKind?: string
  /** Optional prompt to stage in composer if clicked on blank session. */
  readonly starterPrompt?: string
}

export interface StarterTaskCard {
  readonly id: string
  readonly title: { readonly en: string; readonly de?: string }
  readonly description: { readonly en: string; readonly de?: string }
  readonly prompt: { readonly en: string; readonly de?: string }
  readonly templateId?: string
  readonly order?: number
}

export interface IvoryShellService {
  getCoursesRoot(): string
  listCourses(): CourseRecord[]
  ensureCourse(input: { title: string; slug?: string }): Promise<{ course: CourseRecord; workspaceId?: string; created: boolean }>
  registerShelfItem(item: CompanionShelfItem): () => void
  registerTaskCard(card: StarterTaskCard): () => void
}
```

Register four exact HTTP routes on `ctx.webServer` (all returning `application/json; charset=utf-8` with `cache-control: no-store`, structured `{ ok: false, code, message }` on `4xx/5xx`, body size capped at `64 KiB`):

1. **`GET /api/ivory-shell/status`** → `{ ok: true, plugin: 'dsh-ivory-shell', version: '0.1.0', brandTitle, coursesRoot, galleyMounted: boolean }`
2. **`GET /api/ivory-shell/courses`** → `{ ok: true, coursesRoot, courses: Array<CourseRecord & { workspaceId: string | null }> }`
3. **`POST /api/ivory-shell/courses`** (`{ title: string, slug?: string }`):
   - Creates/ensures Course on disk via `CourseStore`,
   - Registers in `ctx.workspaceRegistry` (if available) and sets human `title`,
   - Returns `201` (or `200` if existing) `{ ok: true, created: boolean, course: CourseRecord, workspaceId: string | null }`.
4. **`GET /api/ivory-shell/desk?cwd=<encoded>&sessionId=<optional>`**:
   - Returns everything the Shelf, Start Desk, Staged Banner, and Status Bar need in **one `< 5 ms` round-trip**:
     ```ts
     export interface DeskDocumentSummary {
       readonly id: string
       readonly title: string
       readonly rev: number
       readonly updatedAt: string
       readonly statusDot: 'draft' | 'clean' | 'staged' | 'stale'
       readonly stagedCount: number
       readonly staleCount: number
       readonly targetPages: number | null
       readonly reviewMode: 'auto' | 'review'
     }

     export interface DeskSnapshotPayload {
       readonly ok: true
       readonly cwd: string | null
       readonly course: (CourseRecord & { readonly isExternalWorkspace?: boolean }) | null
       readonly activePacketId: string | null
       readonly documents: readonly DeskDocumentSummary[]
       readonly starterCards: readonly StarterTaskCard[]
       readonly shelfItems: readonly CompanionShelfItem[]
       readonly galleyMounted: boolean
     }
     ```
   - **Starter Task Cards resolution:**
     1. Any cards explicitly registered via `ivoryShell.registerTaskCard(...)`,
     2. Else if `ctx.galley` is mounted and `galley.listTemplates(cwd)` includes plugin/workspace templates (`source === 'plugin' || source === 'workspace'`), map the top 3 templates into `StarterTaskCard`s (prompt: `"Open a new Galley document using the \"{title}\" ({id}) template and help me draft it."` / DE equivalent),
     3. Else fall back to the **3 built-in domain-neutral Studio Starter Cards** (`worksheet-handout`, `unit-sequence`, `source-dossier`) with full EN + DE copy!
5. **`POST /api/ivory-shell/select-packet`** (`{ cwd: string, sessionId?: string, packetId: string }`):
   - Validates `ctx.galley` is mounted; if `sessionId` is non-empty, calls `ctx.galley.setSessionPacketId(cwd, sessionId, packetId)` so `dsh-galley` switches that session's active workbench cleanly! Returns `{ ok: true, packetId }`.

---

## 4. Bilingual UI Copy (`en` + `de`)

All client copy lives in `src/shared/i18n.ts` (`en` and `de` dictionaries with identical keys, verified by unit test) plus package-level Plugin Manager manifests:
- `locale/en.json`:
  ```json
  {
    "meta": {
      "title": "Ivory Tower studio shell",
      "description": "Paper-first studio shell, course switcher, and noun-first document shelf for DeepSeek Harness."
    }
  }
  ```
- `locale/de.json`:
  ```json
  {
    "meta": {
      "title": "Ivory Tower Studio-Oberfläche",
      "description": "Ruhige Papier-Oberfläche, Kursumschalter und dokumentzentriertes Regal für DeepSeek Harness."
    }
  }
  ```
- Key client UI labels (`en` / `de`):
  - Shelf sections: `Courses` / `Kurse`, `+ New course` / `+ Neuer Kurs`, `+ New` / `+ Neu`, `DOCUMENTS` / `DOKUMENTE`, `CONVERSATIONS` / `GESPRÄCHE`, `No documents yet` / `Noch keine Dokumente`.
  - Turn-Busy Lock: `Working… · Stop to switch` / `Arbeitet… · Zum Wechseln stoppen`.
  - Start Desk: `Studio Desk` / `Studio-Schreibtisch`, `Start a new piece` / `Neues Vorhaben starten`, `Continue` / `Weiterarbeiten`, `Filter documents or templates…` / `Dokumente oder Vorlagen filtern…`.
  - Staged Banner: `Nothing was overwritten. {count} staged changes await your review.` / `Nichts wurde überschrieben. {count} Entwürfe warten auf deine Prüfung.`, Action: `Review` / `Prüfen`.
  - Status Bar: `Ready` / `Bereit`, `Working…` / `Arbeitet…`, `{count} staged` / `{count} offen`, `stale` / `veraltet`, `clean` / `geprüft`, `draft` / `Entwurf`.

---

## 5. Repository Layout & Build Configuration

```text
dsh-ivory-shell/
├── agent/
│   ├── SPEC.md               # This spec (gitignored inside agent/)
│   ├── DSH_PLUGIN_CONTRACT.md
│   ├── STUDIO-WORKFLOW.md
│   └── scripts/boot-3090.sh
├── AGENTS.md                 # Gitignored studio rules
├── README.md                 # OSS documentation: architecture, slots, courses, tokens, zero-fork preset
├── LICENSE                   # MIT
├── icon.svg                  # Minimal architectural tower / paper sheet SVG icon (≤ 8 KiB)
├── locale/
│   ├── en.json               # Plugin Manager metadata (English, sentence case)
│   └── de.json               # Plugin Manager metadata (German)
├── cordis.patch.yml          # Studio preset takeover + dev-chrome strip
├── package.json              # v0.1.0; exports ., ./core, ./client, ./locale/*.json, ./icon; dsh.bundle + dsh.client
├── build.mjs                 # buildDshPlugin({ modules: [{ entry: 'src/core/index.ts', out: 'core.mjs' }] })
├── tsconfig.json             # lib: ["ES2024", "DOM", "DOM.Iterable"], jsx: "react-jsx", strict: true, types: ["node"]
├── src/
│   ├── types.d.ts            # Self-contained ambient types: @deepseek-ai/*, react + react/jsx-runtime (offline, zero @types/react install needed!)
│   ├── shared/
│   │   ├── types.ts          # IvoryShellConfig, CourseRecord, DeskSnapshotPayload, DocumentStatusDot, StarterTaskCard, routes
│   │   └── i18n.ts           # Complete EN & DE client dictionaries + template interpolation helper
│   ├── core/
│   │   ├── index.ts          # Hermetic barrel (zero @deepseek-ai/* imports; exported as ./core)
│   │   ├── config.ts         # resolveIvoryShellConfig(raw, env) with strict validation
│   │   ├── courses.ts        # slugifyCourseTitle, CourseStore (CRUD, path-traversal guard, external-cwd fallback)
│   │   ├── desk.ts           # Pure buildDeskSnapshot(params) mapping GalleyServiceLike + CourseStore -> DeskSnapshotPayload
│   │   └── theme.ts          # IVORY_PALETTE, IVORY_THEME_TOKENS ({ light, dark }), buildIvoryStylesheet()
│   ├── host/
│   │   ├── index.ts          # Cordis host entry: startup Course<->workspaceRegistry sync, ctx.provide('ivoryShell'), route registration
│   │   └── httpDispatch.ts   # Pure Node HTTP handler for /api/ivory-shell/{status,courses,desk,select-packet}
│   └── client/
│       ├── index.tsx         # Client entry: theme override, style mount, locale, compact chat seed, slot registrations
│       ├── deskClient.ts     # Lightweight polling/fetch store (createSnapshotStore) for /api/ivory-shell/courses & /desk
│       ├── Brand.tsx         # IvoryBrandMark & IvoryBrandName ('IVORY TOWER' small-caps serif)
│       ├── StudioShelf.tsx   # Noun-First Left Shelf + Course Switcher + [+ New Course] + Turn-Busy Lock
│       ├── StartDesk.tsx     # conversation.hero.frame wrapper + 720px Paper Start Desk card
│       ├── StagedBanner.tsx  # conversation.input.dock staged proposals review bar
│       └── StatusBar.tsx     # shell.bottom quiet 2-side status strip
└── test/
    ├── config-theme-i18n.test.mjs  # Config validation, light/dark token pairs, EN/DE key parity, CSS hero suppression
    ├── courses.test.mjs            # Slug umlaut/accent math, path-traversal rejection, Course scaffolding, manual-folder discovery
    ├── desk.test.mjs               # Status dot priority (stale > staged > clean > draft), template-card mapping, multi-session packet isolation
    ├── host-http.test.mjs          # Real node:http test of /api/ivory-shell/* + mock workspaceRegistry cold-start seed + ctx.effect teardown
    └── client-bundle.test.mjs      # Verifies lib/client.js ModuleLoader wrapper, no sidecar .css, only PLATFORM_EXTERNALS required
```

### Offline TypeScript & JSX Rule (Zero `npm install` Required)
`node_modules/` ships `@types/node`, `typescript`, `esbuild`, and `dsh-build-tools` (intentionally **no** `@types/react`). Do **not** run `npm install`:
- Set `"lib": ["ES2024", "DOM", "DOM.Iterable"]` and `"jsx": "react-jsx"` in `tsconfig.json` (keep `"types": ["node"]`).
- Declare minimal, strict ambient shims for `'react'`, `'react/jsx-runtime'`, and `'@deepseek-ai/dsh-client-store'` right inside `src/types.d.ts` (`useState`, `useEffect`, `useCallback`, `useMemo`, `useRef`, `CSSProperties`, `ReactNode`, `JSX.IntrinsicElements`, `jsx`/`jsxs`/`Fragment`). That keeps `tsc --noEmit` 100% offline, deterministic, and `< 1 s`.

---

## 6. Milestones & Acceptance Gates (Execute Sequentially)

### Milestone `M1` — Hermetic Core (`src/shared/` + `src/core/` + Unit Tests)
1. Implement `src/shared/{types,i18n}.ts` and `src/core/{config,courses,desk,theme,index}.ts` with **zero `@deepseek-ai/*` runtime imports**.
2. Write `test/{config-theme-i18n,courses,desk}.test.mjs` importing from `../lib/core.mjs` against real `fs.mkdtempSync` directories:
   - Verify `slugifyCourseTitle` (`"Geschichte 9b — Industrialisierung!"` → `"geschichte-9b-industrialisierung"`, `"../../etc/passwd"` rejected or safely slugged, direct slug `"../escape"` rejected with `INVALID_COURSE_SLUG`).
   - Verify `IVORY_THEME_TOKENS` has valid `{ light, dark }` string pairs on every key (zero bare strings).
   - Verify EN and DE dictionaries have 100% identical key sets.
   - Verify `buildDeskSnapshot` status-dot precedence (`stale > staged > clean > draft`) and **multi-session isolation** (Session A bound to `p-1` and Session B bound to `p-2` in the same Course resolve their own `activePacketId` and staged counts without clobbering each other).
3. **Gate:** `npm run build && npm test` passes in `< 150 ms` with `0` TypeScript errors.

### Milestone `M2` — Host Plugin, `cordis.patch.yml` & HTTP Dispatcher (`src/host/` + `test/host-http.test.mjs`)
1. Update `cordis.patch.yml` with the exact `preset-studio` takeover and dev-chrome disables from §2.1.
2. Implement `src/host/{httpDispatch,index}.ts` and `src/types.d.ts`:
   - Startup sync between `CourseStore` and `ctx.workspaceRegistry` (including `autoSeedGeneralCourse` when both `coursesRoot` and `workspaceRegistry.list()` are empty).
   - `ctx.provide('ivoryShell', ...)` companion seam (`registerShelfItem`, `registerTaskCard`, `ensureCourse`, `listCourses`).
   - Register `/api/ivory-shell/status`, `/api/ivory-shell/courses`, `/api/ivory-shell/desk`, and `/api/ivory-shell/select-packet` on `ctx.webServer` with clean `ctx.effect(() => unregister)` disposal.
3. Write `test/host-http.test.mjs` mounting `apply(mockCtx, { coursesRoot: tmpDir })` backed by a real ephemeral `node:http` server (`port: 0`), verifying:
   - Cold-start auto-seeds `general` Course and registers it in `workspaceRegistry`,
   - `POST /api/ivory-shell/courses` creates `{tmpDir}/geschichte-9b/`, `galley-exports/`, `almanac/`, `.ivory-course.json`, and registers in `workspaceRegistry`,
   - `GET /api/ivory-shell/desk` reflects live `ctx.galley` packets, pending proposals (`staged`), and plugin template cards, and degrades cleanly (`documents: []`, 3 neutral starter cards) when `ctx.galley` is absent,
   - `POST /api/ivory-shell/select-packet` forwards `(cwd, sessionId, packetId)` to `ctx.galley.setSessionPacketId`,
   - Invoking `ctx.effect` teardown disposers unregisters all 4 routes cleanly (never disposing on mount!).
4. **Gate:** `npm run build && npm test` green; `node -e "import('./lib/index.js').then(m => console.log(Object.keys(m)))"` succeeds in plain Node (proving zero runtime `@deepseek-ai/*` value imports).

### Milestone `M3` — Client UI Slots, Paper Theme, EN/DE Locales & Air-Gapped `:3090` Verification
1. Update `tsconfig.json` (`"jsx": "react-jsx"`) and `package.json` (`"version": "0.1.0"`, `"exports"`, `"files"`, `"dsh.client.inject"`).
2. Add `icon.svg`, `locale/en.json`, `locale/de.json`, and comprehensive `README.md`.
3. Implement `src/client/{deskClient.ts,Brand.tsx,StudioShelf.tsx,StartDesk.tsx,StagedBanner.tsx,StatusBar.tsx,index.tsx}`:
   - Top-level registration of all 7 slots (`priority: -10` / `order: -10`),
   - **Turn-Busy Lock** enforced across Course switcher, `[+ New]`, Document rows, and Conversation rows whenever `isTurnBusy === true`,
   - **`conversation.hero.frame` composer-preservation invariant** (`{children}` always rendered in the exact same tree slot whether `hero` is `true` or `false`),
   - Verify `lib/client.js` emits **no** sidecar `lib/client.css` and starts with `window.__ModuleLoader__.load({ id: "dsh-ivory-shell"`.
4. Add client bundle integrity & controller tests (`test/client-bundle.test.mjs`) verifying `lib/client.js` wrapper signature, absence of sidecar `.css`, and zero forbidden external `require(...)` calls outside `PLATFORM_EXTERNALS`.
5. Run air-gapped `:3090` profile composition verification (never touching `:3080` or `~/.dsh`):
   ```sh
   IVORY_COURSES_ROOT="$PWD/.dsh/courses-3090" ./agent/scripts/boot-3090.sh --dump-config
   ```
   Confirm `dsh-ivory-shell` and `preset-studio` (`default: studio`) compose cleanly with `ui-brand-official`, `terminal-controller`, `ui-sidebar-files`, `ui-sidebar-terminal`, and `preset-{standard,ptc,minimal,cordis}` disabled.
6. **Final Gate:** `npm run prepublishOnly` (`npm run build && npm test`) 100% green, `.dsh/` gitignored, ready for review and telemetry logging (`log-slice.mjs`).
