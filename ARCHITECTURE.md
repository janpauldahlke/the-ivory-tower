# The Ivory Tower — Studio Architecture & Seam Blueprint

**Status:** Verified Wave-4 Architecture (`9/9` Core Organs Live & Synced on `:3088`, `2026-11-28`)  
**Pinned Runtime:** `@deepseek-ai/deepseek-harness` `0.2.2-rc.5` (`commit 9c2670d3bc`), provider-agnostic (`llama.cpp` local CUDA, OpenAI-compatible MoE gateways, and OpenRouter / OpenAI / Anthropic HTTP routes).  
**Documentation Rule:** This file describes **shipped architectural truth** and verified cross-organ contracts. Unbuilt `v0.2+` extensions and postponed leaves live in **[`BACKLOG.md`](./BACKLOG.md)**.

---

## 1. Studio Organ & Cordis Service Topology

Every package in **The Ivory Tower** is a standalone, single-responsibility Cordis dual-face bundle built with `dsh-build-tools` (`lib/index.js` ESM host + `lib/client.js` CJS `__ModuleLoader__` client + `lib/core.mjs` hermetic core for `< 150 ms` `node --test`).

Dependencies are **strictly acyclic**: peer craft/knowledge leaves (`dsh-plates`, `dsh-fundus`, `dsh-galley-templates`) **never** import or call each other; they attach inward to foundation services (`ctx.galley`, `ctx.regisseur`, `ctx.ivoryShell`).

```mermaid
flowchart TB
    subgraph Shell["Presentation & Profile Layer (Zero-Fork dsh Bundle)"]
        IS["dsh-ivory-shell<br/>(preset-studio · Paper Theme · Start Desk · Course Shelf · Status Bar)"]
    end

    subgraph Control["Single-Agent Control & Context Pipeline"]
        REG["dsh-regisseur<br/>(Plan · Build · Review Pill · .dsh/* Shield · BM25 Gateway · StudioBrief · Exit Gate)"]
        CS["dsh-compaction-studio<br/>(Global llm/stream DE/EN 7-Section Editorial Checkpoints)"]
    end

    subgraph Knowledge["Research & Local Archive Organs"]
        WD["dsh-web-discovery<br/>(serper.dev → browser39 → searxng)"]
        WM["dsh-web-missions<br/>(Allowlisted Fetch & mission_verify Claim Checker)"]
        FUN["dsh-fundus<br/>(SQLite FTS5 + Compound Recall · Media Catalog · Tri-State Quote Preflight)"]
        ALM["dsh-almanac (Postponed v0.3+ Leaf)<br/>(Zero-PII Unit Spine & Holiday Mapper)"]
    end

    subgraph Craft["Typesetting & Vector Figure Organs"]
        GAL["dsh-galley<br/>(Block AST · op:batch · Proposals · Randnotizen · Typst Proof · PDF/DOCX Export)"]
        GT["dsh-galley-templates<br/>(teaching-de & academic Blueprints)"]
        PLT["dsh-plates<br/>(Deterministic SVG Timelines, Charts, Flows & Exercises)"]
    end

    WD -->|"Writes {mission}/discovery.json (one-way URL supply)"| WM
    WM -->|"fundus_import_mission (quality=full)"| FUN
    GT -->|"registerTemplate"| GAL
    FUN -->|"registerPreflight ('fundus-quotes') + stageMedia"| GAL
    PLT -->|"registerPreflight ('plates-layout') + stageMedia"| GAL
    ALM -.->|"Optional future StudioTailToolProvider"| REG

    IS -.->|"Bundle composition + /api/ivory-shell/* + /api/regisseur/*"| REG
    IS -.->|"Global llm/stream compaction overlay"| CS
    REG -->|"Pre-step Compass + Turn-Stopping Gate (runPreflight / setReviewMode)"| GAL
    REG -->|"BM25 Tail Dispatch + Federated Sweep (plates_*)"| PLT
    REG -->|"BM25 Tail Dispatch (fundus_ingest / import_mission / tag_media / stage_media / delete)"| FUN

    style ALM stroke-dasharray: 5 5
```

> **Core vs. Long-Tail Execution Rule:** High-frequency Prime tools (`galley_open`, `galley_status`, `galley_read_block`, `galley_edit_block`, `galley_annotate`, `galley_export`, `fundus_search`, `fundus_read`, `discovery_search`, `mission_*`, `studio_find_tool`, `studio_call_tool`, `studio_brief`) register directly on `ctx.tools` and execute straight in the `dsh` Agent Loop. `dsh-regisseur` **never** proxies Prime tool execution — it guards them synchronously via `ctx.tools.guard` (`0 ms`) and dispatches specialized long-tail tools (`plates_*`, `fundus_ingest`, `fundus_import_mission`, `fundus_tag_media`, `fundus_stage_media`, `fundus_delete`) through `studio_call_tool`.

---

## 2. Single-Agent `Regisseur` Lifecycle & KV-Cache Law

### Why Dynamic `tools[]` Routing Fails in Chat Harnesses
In both local `llama-server` and cloud prompt caching (OpenRouter / Anthropic / Gemini), `systemPrompt + tools[]` sit at **token index `0`**. Dynamically adding/removing tools or rewriting system persona text mid-session invalidates **100% of the KV prefix cache** on every mode shift, while rigid 4-state gateways force natural multi-concern human prompts (*"Look up 1871 rail kilometers and update Task 2"*) into bureaucratic state-switching loops.

### Shipped Two-Tier Architecture: Static Prefix + Fluid Postures + Bounded Exit Gate

1. **Frozen Session Header (Token `0` — Never Mutates Mid-Chat):**
   - **`preset-studio` Persona:** Calm peer-to-peer co-authoring tone with strict prompt-language preservation (never drifting into English mid-turn on a German prompt) and explicit `.dsh/` direct-write prohibition. Built-in coder presets and `@deepseek-ai/dsh-tool-web` (DeepSeek Cloud SERP) are disabled so `dsh-web-discovery` + `dsh-web-missions` serve as the sole web stack.
   - **Static Tool Schemas:** Every `ctx.tools.register` definition ships a closed root JSON Schema (`type: 'object'`, `additionalProperties: false`) and `{ schema: { type: 'object' }, render }` output contract so both OpenRouter cloud grammars and `llama-server` `<tool_call>` GBNF validate cleanly (`91.3%+` measured KV-cache hit rate).
2. **3 Fluid Postures × Lock Authority (`mode: 'plan' | 'build' | 'review'` × `lockedBy: 'auto' | 'human'`):**
   - **`build` (`auto` — Default for Every New Session):** 100% open co-authoring flow across search, planning, `plates_*`, and `galley_*` with zero ceremony.
   - **`plan`:** Brainstorming, search, and `studio_brief` outlining open; mutating `galley_*` and `'plates'` tail tools blocked synchronously at `ctx.tools.guard`.
   - **`review` (*Lektorat*):** `galley_read_block` and `galley_annotate` (*Randnotizen*) open; `galley_open`, `galley_edit_block`, and mutating tail categories blocked so critique is cleanly separated from editing.
   - **Authority Bit:** When `lockedBy === 'auto'`, the agent may shift `mode` via `studio_brief` (`0 ms`, zero extra classifier LLM calls). Clicking `Plan` or `Review` on the composer Mode Pill sets `lockedBy: 'human'` (`🔒 Pinned`), deterministically refusing agent `set_mode` escapes until unlocked.
   - **Unconditional `.dsh/*` Store Shield:** `ctx.tools.guard` blocks `write` / `edit` / `apply_patch` targeting `.dsh/{galley,plates,regisseur}` across all modes.
3. **Append-Only Tail Compass (`agent/pre-step`) & Compaction-Proof `StudioBrief`:**
   - Per-session posture and `StudioBrief` (`goal`, `audience`, `constraints`, `decisions`, `pinnedRefs`, `openQuestions`) persist in one bounded file per Course (`<cwd>/.dsh/regisseur/state.json`, `maxSessions = 30` LRU — zero orphan session files).
   - Turn 1 splices one compact Desk Card (`<= 560` chars); subsequent steps splice **`0` messages** whenever `(mode, briefRev)` is unchanged, recovering prior state across restarts by scanning `session.surface.nodes`.
   - During context compaction (`dsh-compaction-studio`), Token `0..H` stays 100% warm while older `Session.surface` spans collapse into a language-preserving 7-section Editorial Checkpoint.
4. **`touchedInTurn` Bounded Self-Repair (`agent/turn-stopping`, `maxRepairsPerTurn = 1`):**
   - `dsh-regisseur` observes `galley_open` and `galley_edit_block` receipts via `tools/result`.
   - Pure Q&A turns (`touchedInTurn === false`) close immediately with **`0` steers** even if an older packet has warnings.
   - On `build` turns that mutated a session-pinned Galley packet, `agent/turn-stopping` runs synchronous `0`-compile checks (sheet `overflowLinesOnLastPage > 0`, `stale` `dependsOn` blocks, and `severity === 'error'` items from `ctx.galley.runPreflight`). If red, it steers **at most `1`** repair step; if still red on the 2nd check in the same turn, it holds the packet in **`🔒 Review`** (`store.setReviewMode(packetId, 'review', 'agent')`) and hands control cleanly back to the human.

```mermaid
sequenceDiagram
    autonumber
    participant H as Human (Studio UI)
    participant Loop as dsh Agent Loop
    participant Reg as dsh-regisseur
    participant LLM as LLM (Local Qwen / MoE / OpenRouter)
    participant Tools as ctx.tools + Organ Services

    H->>Loop: Prompt (+ Optional Composer Pill [Plan | Build | Review · Auto/🔒])
    Note over Loop,LLM: Token 0..H Header [Studio Persona + Static Core Tools] NEVER mutates

    opt Context Window Threshold Reached (dsh-compaction-studio)
        Loop->>Loop: Global llm/stream rewrites compaction tail → DE/EN 7-Section Checkpoint (Token 0..H warm)
    end

    loop Turn Steps (tool continuations + at most 1 turn-stopping repair steer)
        Loop->>Reg: agent/pre-step ({ global: true })
        Reg-->>Loop: Turn-1 Desk Card, or 0 msgs when (mode, briefRev) unchanged, else ≤560-char delta
        Loop->>LLM: Request (Frozen Header + Append-Only Surface + Optional Tail Delta)
        LLM-->>Loop: [think] + Prose / Parallel Tool Call(s)

        alt Prime Tool Call (galley_*, fundus_search/read, discovery_search, mission_*, tool-fs)
            Loop->>Reg: ctx.tools.guard (exec.arguments)
            alt Allowed by .dsh/* Shield & Current Posture
                Reg-->>Loop: undefined (Allow)
                Loop->>Tools: Execute Tool Directly
                Tools-->>Reg: tools/result (caches proofs & marks touchedInTurn on galley_open/edit)
                Tools-->>Loop: Structured Receipt
            else Denied (.dsh/* Protected Path or Plan/Review Posture)
                Reg-->>Loop: { reason: "[CODE] ...", info: { code } }
                Loop->>Loop: Record Denied ToolResult (execute() never runs)
            end
        else Tail Tool Gateway (studio_find_tool → studio_call_tool with plain args object)
            Loop->>Reg: Okapi BM25 Lookup (<0.2ms) / Closed StudioTailToolSchema Validation
            Reg->>Tools: provider.executeTailTool(name, validatedArgs, { cwd, sessionId, signal })
            Tools-->>Loop: Plate / Fundus Receipt (with recommendedBlock) or Schema Violation List
        else Final Prose (Attempting to Close Turn)
            Loop->>Reg: agent/turn-stopping ({ global: true })
            alt Not in Build Mode OR No Galley Mutation in Turn OR Preflight Clean
                Reg-->>Loop: void (Turn closes cleanly)
            else Red Issue (overflow / stale / preflight error) AND repairsUsedInTurn == 0
                Reg->>Loop: agent.steer(Repair UserMessage) [repairsUsedInTurn = 1]
            else Still Red AND repairsUsedInTurn == 1 (Hard Cap)
                Reg->>Tools: galleyStore.setReviewMode(packetId, 'review', 'agent')
                Reg-->>Loop: void (Stop turn cleanly — zero infinite loop)
            end
        end
    end
```

---

## 3. Three-Tier Storage & Pointer Topology

```mermaid
flowchart LR
    INTAKE["Local Folders / Browser Uploads<br/>+ dsh-web-missions (quality=full)"]

    subgraph T1["Tier 1 · Global Studio Vault (~/.ivory-tower/fundus/)"]
        DB[("fundus.sqlite (WAL)<br/>sources + passages + media_meta + FTS5")]
        BLOBS["blobs/sha256/<2hex>/<sha256>.<ext><br/>(Immutable Content-Addressed Blobs)"]
    end

    subgraph T2["Tier 2 · Course Workspace (~/IvoryTower/Courses/{slug}/)"]
        REGSTATE[".dsh/regisseur/state.json<br/>(30-Session LRU Mode + StudioBrief)"]
        PLTSTORE[".dsh/plates/{index.json,svg/}<br/>(Vector Plates + TTL/Cap GC)"]
        SESSMAP[".dsh/galley/sessions.json<br/>(sessionId → activePacketId)"]
        subgraph PACKETS[".dsh/galley/p-<id>/ (Isolated Mappen)"]
            P1["p-zbqd4h3j/<br/>(packet.json + assets/a1..a20)"]
            P2["p-nw52jqzs/<br/>(packet.json + assets/a1..a20)"]
        end
        EXPORTS["galley-exports/ (.pdf / .docx)<br/>plates-exports/ (.svg)"]
    end

    subgraph T3["Tier 3 · Session Runtime (~/.dsh-ivory/sessions/)"]
        S1["Chat Session A (sess-01)"]
        S2["Chat Session B (sess-02)"]
    end

    INTAKE -->|"Chunker + quoteSha256 + Media Sniffer"| DB
    INTAKE -->|"Atomic dedup"| BLOBS
    DB --- BLOBS

    S1 -.->|"Pinned packetId (null if unbound)"| SESSMAP
    S2 -.->|"Pinned packetId (null if unbound)"| SESSMAP
    S1 -->|"Reads / Mutates ONLY P1"| P1
    S2 -->|"Reads / Mutates ONLY P2"| P2
    PLTSTORE -->|"ctx.galley.stageMedia"| PACKETS
    BLOBS -->|"fundus_stage_media (WebP→PNG)"| PACKETS
    PACKETS -->|"galley_export"| EXPORTS

    S1 -->|"studio_brief / posture"| REGSTATE
    S1 -->|"fundus_search / fundus_read"| DB
    S2 -->|"fundus_search / fundus_read"| DB
```

---

## 4. Shipped Organ Specifications (`9/9` Core Bricks)

1. **`dsh-ivory-shell` & `dsh-compaction-studio`:**
   - Composes on `@deepseek-ai/dsh-base` + `dsh-web-app`, disabling coder/terminal/plugin-manager/trajectory/DeepSeek-SERP UI and all four coder presets in favor of sole default **`preset-studio`**.
   - Applies Paper/Desk/Ink theme tokens (`#FAF7F2` / `#EFE9DF` / `#1C1917` / `#E3DCD0` / `#B3402A` / `#3D6B4F`), mounts the **Noun-First Course Shelf** (`sidebar.workspaces`), **Paper Start Desk** (`conversation.hero.frame`), **Staged Proposals Banner** (`conversation.input.dock`, `order: -10`), and **Status Bar** (`shell.bottom`, anchoring Course + Document Proof on the left and `👁️ Follow` + unified Stage Monitor / Turn Status at the bottom-right).
   - `dsh-compaction-studio` intercepts `llm/stream` (`purpose === 'compaction'`, `{ global: true }`) to emit DE/EN 7-section checkpoints citing canonical `b1…`, `p-…`, `pas-/src-…`, and `plt-…` IDs.
2. **`dsh-galley` & `dsh-galley-templates`:**
   - Block-addressed document workbench (`header`, `heading`, `prose`, `source_text`, `task`, `table`, `callout`, `answer`) with atomic `op: 'batch'` (incl. JSON-string `ops` fallback), `op: 'packet-update'` (`colophon`, `title`, `locale`), explicit `pageBreakBefore` (`#pagebreak(weak: true)` in Typst & `<w:br w:type="page"/>` in `.docx`), human-origin proposal gating across `patch`/`remove`/`move`, high-salience **Orange** (open) vs **Green** (approved + `[Reopen]`) margin annotations, `dependsOn` hash staleness, `media-below`/`media-right`/`media-left` asset slots (`slot: null` reset + side-slot height clamp), direct-manipulation SVG hit-bands, toggleable EU AI Act footer colophon presets, LaTeX→Typst math normalization (`\stackrel`/`\overset`/`\underset`/`\longrightarrow`/`\rightleftharpoons`), and `.pdf`/`.docx` exporters.
   - Exposes `ctx.galley` (`registerTemplate`, `registerPreflight`, `runPreflight`, `stageMedia` with `actor?: 'agent' | 'human'`, `registerAssetResolver`, `getStore`, `getSessionPacketId`, `setSessionPacketId`).
3. **`dsh-fundus`, `dsh-web-discovery` & `dsh-web-missions`:**
   - `dsh-web-discovery` + `dsh-web-missions` form the Studio's sole web research pipeline (`mission_verify` enforces `[p-…](url)` citations and verbatim numbers before `mission_stop`).
   - `dsh-fundus` indexes local folders/uploads (including deterministic `.wiki` MediaWiki preprocessing) and `quality === 'full'` web-mission pages (`missionId` / `mission_id`) into `~/.ivory-tower/fundus/fundus.sqlite` (FTS5 + German compound substring fallback + SHA-256 blobs), verifies primary-source quotes symmetrically across Markdown/MediaWiki formatting and multi-passage parent `src-*` spans via `fundus-quotes` preflight, stages normalized archive media into Galley (`fundus_stage_media` + `'src-'` `registerAssetResolver`), and mounts the `Sources & Media` rightbar pane.
4. **`dsh-plates`:**
   - Compiles declarative `timeline` (`eraBands`), `chart` (`bar`, `horizontal-bar`, `stacked-bar`, `line`), `flow` (`linear`, `layered`, `cause-effect`, `cycle`, `matrix-2x2`, supporting 1-based `"1 -> 2"` / `"node1 -> node2"` shorthands), and `exercise` (`matching`, `sequence-boxes`, `venn-2`, `word-bank`) specs into deterministic print-grade SVGs, checks wide-SVG side-slot squeeze via `plates-layout` preflight, registers an optional `'plt-'` `registerAssetResolver`, and mounts the grouped `Plates` rightbar pane (`actor: 'human'` on UI insert).
5. **`dsh-regisseur`:**
   - Provides `ctx.regisseur` (`registerTailProvider`, `registerHousekeeper`, `sweep`, `getSessionState`, `getLiveActivity`, `setSessionMode`, `getMetrics`), registers `studio_find_tool`, `studio_call_tool`, and `studio_brief` (with optional `op` defaulting deterministically to `'update'` / `'set_mode'` / `'read'`), enforces posture & `.dsh/*` guards, injects KV-safe compass deltas, steers bounded self-repair, and mounts the `24px` `Plan · Build · Review` composer pill (`conversation.input.dock`, `order: -5`).
6. **`dsh-almanac` *(Intentionally Postponed — `v0.3+` Optional Leaf)*:**
   - Parked at `M0` (`0.0.1`). Because `dsh-almanac` attaches strictly inward as an optional `StudioTailToolProvider` + `ctx.galley` consumer, postponing school holiday/timetable mapping imposes **zero** architectural debt on the 9-brick core Studio.

---

## 5. Six Proven Cross-Organ Seam Laws (Verified in Live Multi-Model Sessions)

1. **Raw Wire JSON Schemas & Permissive `output.schema` (`ctx.tools.register`):**
   - Unlike internal `defineTool`, `ctx.tools.register` sends `parameters` raw onto the wire and validates return values against `output.schema` (rejecting `minimum`/`maximum` keywords and crashing on `null` sub-fields when typed as `'object'`). Every Studio tool uses root `{ type: 'object', additionalProperties: false, properties, required }` on `parameters` and `{ schema: { type: 'object' }, render }` on `output`.
2. **Plain-Object `studio_call_tool` (Killing `argsJson` Double-Escaping):**
   - `dsh` supports `args: { type: 'object', additionalProperties: true }` directly on `studio_call_tool` (with `argsJson?: string` fallback), validated inside `dsh-regisseur` against each tail tool's closed `StudioTailToolSchema` — achieving `0` schema errors across Qwen 27B, Qwen 35B-A3B, and Gemini 4 Carbon.
3. **Acyclic Media-Staging & Asset-Resolver Cut (`ctx.galley.stageMedia` + `registerAssetResolver`):**
   - `dsh-plates` and `dsh-fundus` never import each other; `ctx.galley.stageMedia` owns `a1..a20` allocation, dimension probing, `WebP → PNG` normalization (via bundled `@resvg/resvg-js`), `actor?: 'agent' | 'human'` ownership tagging, and optional `prose + slot` block insertion, while `ctx.galley.registerAssetResolver` lets `'plt-'` and `'src-'` leaves auto-stage unmounted references on the fly without circular imports.
4. **Cordis 5 Proxy, Scoped Event & `tools/execute` Around-Dispatch Waterfall Law:**
   - Never read undeclared properties (`ctx.config`, `ctx.webServer`) on outer `ctx` when `export const inject = []`; attach optional peers inside `ctx.inject(['...'], inner => ...)`, handle `ctx.logger` as a `Logger` object, and pass `{ global: true }` on root `agent/pre-step`, `tools/execute`, `tools/result`, `agent/turn-stopping`, and `llm/stream` listeners.
   - **Critical Waterfall Rule:** `'tools/execute'` (`(exec, next) => Promise<ToolExecutionResult>`) and `'agent/pre-step'` are **around-dispatch waterfalls**, whereas `'tools/result'` is a post-commit notification. Every `'tools/execute'` listener **MUST** wrap observer logic in `try/catch` and **`return typeof next === 'function' ? next() : undefined`** — omitting `return next()` returns `undefined` as the `ToolExecutionResult` and aborts 100% of tool calls!
5. **Unpinned Session Isolation (`sessionId → null`, Never Workspace-Global Fallback):**
   - When `sessionId` is present and not yet bound in `.dsh/galley/sessions.json`, active packet is strictly `null` (`0` injected Galley messages on Turn 1; `GALLEY_NO_ACTIVE_PACKET` until `galley_open`), preventing cross-chat document leaks.
6. **Two-Shape GBNF Schema Rule (`llama.cpp` Sequential Property-Order vs Cloud Strict Mode):**
   - Keep root tool `parameters` and small flat objects (`<= 8` keys) strictly closed (`type: 'object', additionalProperties: false, properties, required`), **but** type wide polymorphic nested bags (`10+` optional keys, such as `block`, `patch`, and `ops[]` items in `galley_edit_block`) as `{ type: 'object', additionalProperties: true, description: '...' }` on the wire and enforce exact allowed keys deterministically at the top of `execute()`. Closing a 17-key bag with `additionalProperties: false` causes `llama.cpp`'s `json-schema-to-grammar` to enforce strict declaration-order key emission — masking `"body"` out of the vocabulary whenever `"title"` or `"dependsOn"` is emitted first!

---

## 6. Deferred `deepseek-harness` Fork Criteria

Continue zero-fork composition over `@deepseek-ai/deepseek-harness` (`0.2.2-rc.5`). Open a tracked fork **only** if one of three triggers arrives:
1. **Multi-User Auth & Tenant Isolation** on shared school servers.
2. **Kernel-Level Local-Only Egress Lock** inside `packages/llm` + `packages/compaction`.
3. **Blocked Wire Parameters** in `packages/llm` that cannot be set via `llm-pi-ai` provider config.
