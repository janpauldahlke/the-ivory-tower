# The Ivory Tower — Studio Architecture & Seam Blueprint

**Status:** Baptized `v0.1` Architecture Baseline (2026-11-26)  
**Target Runtime:** `@deepseek-ai/deepseek-harness` (`dsh` Cordis host + React slot client), provider-agnostic (`llama.cpp` local CUDA *and* OpenRouter / OpenAI / Anthropic HTTP routes).

---

## 1. Studio Organ & Cordis Service Topology

Every package in **The Ivory Tower** is a standalone, single-responsibility Cordis leaf bundle built with `dsh-build-tools`. Dependencies are **strictly acyclic**: foundation organs (`galley`, `fundus`) never import domain packs or orchestrators; companions attach inward via typed Cordis services (`ctx.galley`, `ctx.fundus`, `ctx.almanac`, `ctx.regisseur`).

```mermaid
flowchart TB
    subgraph Shell["Presentation & Profile Layer (Zero-Fork dsh Bundle)"]
        IS["dsh-ivory-shell<br/>(Brand, Studio Start Desk, Strips Bash/Terminal UI)"]
    end

    subgraph Control["Single-Agent Control & Context Pipeline"]
        REG["dsh-regisseur<br/>(4 Functional Gears · Tail Compass · Exit Gates · BM25 Tool Gateway)"]
        CS["dsh-compaction-studio<br/>(Language-Preserving DE/EN Editorial Checkpoints)"]
    end

    subgraph Knowledge["Research, Archive & Planning Organs"]
        WD["dsh-web-discovery<br/>(serper.dev → browser39 → searxng)"]
        WM["dsh-web-missions<br/>(Allowlisted Fetch & Mission Receipts)"]
        FUN["dsh-fundus<br/>(SQLite FTS5 + Optional Vector · Media Tagger · DOCX/PDF Intake)"]
        CHR["dsh-almanac<br/>(Unit Spine / Unterrichtsreihe + Holiday/Timetable Mapper)"]
    end

    subgraph Craft["Typesetting & Visual Craft Organs"]
        GAL["dsh-galley<br/>(Block AST · Proposals · Randnotizen · Typst Proof · PDF/DOCX Export)"]
        GT["dsh-galley-templates<br/>(teaching-de & academic Packs + Gold Muster-Mappen)"]
        ATE["dsh-plates<br/>(Declarative Timelines, Charts & Schemas → Print SVG)"]
    end

    WD -->|"Writes {mission}/discovery.json (one-way URL supply)"| WM
    WM -->|"Ingests vetted receipts"| FUN
    GT -->|"registerTemplate + registerPreflight"| GAL
    FUN -->|"registerPreflight (Quote-Hash Check)"| GAL
    FUN -->|"Reverse Intake (DOCX / MD → Packet Blocks)"| GAL
    ATE -->|"Writes vector SVG assets"| GAL
    CHR -->|"Links lesson ↔ packetId"| GAL
    CHR -->|"Pins vetted fundusIds"| FUN

    IS -.->|"Bundle composition + /api/* Start Desk"| REG
    IS -.->|"Bundle replaces compaction-basic"| CS
    REG -->|"Pre-step Compass + Turn-Stopping Gate"| GAL
    REG -->|"BM25 Tail Dispatch (Planning)"| CHR
    REG -->|"BM25 Tail Dispatch (Vector Plates)"| ATE
    REG -->|"BM25 Tail Dispatch (Intake / Admin only)"| FUN
```

> **Core vs Long-Tail Execution Rule:** Prime-11 core tools (`galley_*`, `fundus_search`, `fundus_read`, `discovery_search`) register directly on `ctx.tools` and execute straight in the `dsh` Agent Loop — `dsh-regisseur` **never** proxies their execution; it only guards them synchronously via `ctx.tools.guard` (`0 ms`) and dispatches BM25 long-tail tools (`studio_call_tool`).

---

## 2. Single-Agent `Regisseur` Lifecycle & KV-Cache Law

### Why Dynamic `tools[]` Routing Fails in Chat Harnesses
In `llama-server` as well as Anthropic/OpenRouter prompt caching, `systemPrompt + tools[]` occupy **token index `0`**. Dynamically adding/removing tools or swapping system persona blocks mid-session invalidates **100% of the KV prefix cache** on every gear shift.

### Our Two-Tier Solution: Static Prefix + Tail Steering + Execution Gate
1. **Frozen Session Header (Token `0` — Never Mutates Mid-Chat):**
   - **Base Studio Persona:** Peer-to-peer *Werkstatt* tone (no theatrical roleplay zoo).
   - **Subject Lens (*Fach-Linse*, ~150 tokens, pinned at session start):** Crisp craft invariants (`mint-math`, `humanities`, `languages`, `rfc-tech`).
   - **Prime-11 (or Prime-13) Core Toolbelt:**
     1. `galley_open`
     2. `galley_status`
     3. `galley_read_block`
     4. `galley_edit_block`
     5. `galley_annotate`
     6. `galley_export`
     7. `fundus_search` *(searches passages, imported docs, mission receipts & tagged media)*
     8. `fundus_read` *(fetches verbatim `SourcePassage` with `quoteSha256` or imports into Galley)*
     9. `discovery_search` *(Serper / local SERP)*
     10. `studio_find_tool` *(0 ms in-memory BM25 lookup over all long-tail tools)*
     11. `studio_call_tool` *(executes any BM25-discovered tool via `Regisseur`)*
     *(Optional slots 12–13 when web-missions or `present` are active in the profile.)*
2. **4 Functional Gears (Enforced at `tools/pre-execute` + Tail Delta):**
   - **`sprechstunde` (Sparring & Unit Design):** Mutating `galley_edit_block` blocked; planning & search open.
   - **`recherche` (Source & Media Hunter):** `discovery_search`, `web-missions`, `fundus_*` active; `galley_edit_block` blocked.
   - **`werkstatt` (*Setzer* / Author):** Full `galley_*` + `plates` + read-only `fundus_*` active.
   - **`lektorat` (Strict Reviewer):** `galley_read_block` + `galley_annotate` + rubric checks active; **`galley_edit_block` deterministically denied** by `ctx.tools.guard` (`"In Lektorat gear: attach a Randnotiz via galley_annotate instead of overwriting blocks"`).
3. **Append-Only Tail Deltas (`agent/pre-step`) & Compaction Boundary:**
   - In `dsh`, messages spliced into `agent/pre-step` commit to the durable `Session` log as `user/message` events. `Regisseur` **never** mutates or deletes an earlier delta message (which would invalidate the KV cache from that historical turn onward). If `(gear, unitGoalRev, galleyDigest)` is unchanged, it splices **`0` messages**; on a transition, it appends **one** new `≤180`-token `UserMessage` at the current tail.
   - During context compaction (`dsh-compaction-studio`), **Token `0..H` (`System + Subject Lens + Prime-11 Tools`) still stays 100% untouched**; only older `Session.surface` message spans (`Token H+1..`) are shadowed and replaced by a DE/EN Editorial Checkpoint `UserMessage`.
4. **`agent/turn-stopping` Bounded Self-Repair (`max = 1` per Turn):**
   - `dsh` has no built-in turn budget on `agent.steer(...)`. Before a `werkstatt` turn closes, `Regisseur` runs preflight (`overflowLinesOnLastPage > 0`, unresolved `stale` `dependsOn` blocks, or broken `quoteSha256` provenance):
     - **Clean:** returns `void` and closes the turn.
     - **Red (`repairsAttemptedInTurn === 0`):** increments counter to `1` and calls `agent.steer(repairMsg)` to loop back into one bounded self-repair step.
     - **Still Red (`repairsAttemptedInTurn === 1`):** **never steers a second time** — holds pending changes in **`🔒 Review`** with a diagnostic warning banner (blocking clean export until resolved) and closes the turn cleanly to the human.

```mermaid
sequenceDiagram
    autonumber
    participant H as Human (Studio UI)
    participant Loop as dsh Agent Loop
    participant Reg as dsh-regisseur
    participant LLM as LLM (Local Qwen / OpenRouter)
    participant Tools as ctx.tools + Organ Stores

    H->>Loop: Prompt / Gear Pill [Sprechstunde | Recherche | Werkstatt | Lektorat]
    Note over Loop,LLM: Token 0..H Header [System + Subject Lens + Prime-11 Tools] NEVER mutates

    opt Context Window Pressure (dsh-compaction-studio)
        Loop->>Loop: Shadow older Session.surface spans → append DE/EN Editorial Checkpoint (Token 0..H stays warm)
    end

    loop Turn Steps (continues on tool calls or 1 bounded turn-stopping steer)
        Loop->>Reg: agent/pre-step
        Reg-->>Loop: 0 msgs if unchanged; else append-only ≤180-tok Tail UserMessage (prior history untouched)
        Loop->>LLM: Request (Frozen Header + Append-Only Surface + New Tail Delta)
        LLM-->>Loop: [think] + Prose / Optional Tool Call(s)

        alt Model Emitted Prime-11 Core Tool (galley_*, fundus_search/read, discovery_search)
            Loop->>Reg: ctx.tools.guard (Synchronous Gear Gate)
            alt Allowed in Current Gear (e.g. galley_edit_block in Werkstatt)
                Reg-->>Loop: undefined (Allow)
                Loop->>Tools: Execute Core Tool directly
                Tools-->>Loop: Deterministic Receipt (pages, overflow, stale, quoteHash)
            else Denied in Current Gear (e.g. galley_edit_block in Lektorat)
                Reg-->>Loop: Deny reason ("Use galley_annotate instead")
                Loop->>Loop: Record Denied ToolResult (Tools.execute NEVER runs → next step)
            end
        else Model Emitted BM25 Long-Tail Tool (studio_find_tool → studio_call_tool)
            Loop->>Reg: Execute Gateway Tool (BM25 Search / Validate argsJson vs Strict Schema)
            Reg->>Tools: Dispatch to Almanac / Plates / Fundus Intake (if gear permits)
            Tools-->>Loop: Structured Receipt or Schema Repair Error
        else Model Emitted Final Prose (No Tool Calls — Attempting to Close Turn)
            Loop->>Reg: agent/turn-stopping (serial check before turn closes)
            alt Preflight Clean (overflow=0, stale=0, quoteSha256 valid)
                Reg-->>Loop: void (Turn closes cleanly)
            else Preflight Red AND repairsAttemptedInTurn == 0
                Reg->>Loop: agent.steer(Repair UserMessage) [repairsAttemptedInTurn = 1 → next step]
            else Preflight Still Red AND repairsAttemptedInTurn == 1 (Hard Cap)
                Reg->>Tools: Hold Mappe in Review Lock + attach warning (export blocked)
                Reg-->>Loop: void (Stop turn — hand control to Human, zero infinite loop)
            end
        end
    end
```

---

## 3. Three-Tier Storage & Pointer Architecture (Solving `{cwd}` Collisions)

Non-engineers do not think in git repositories. They expect their source library and media archive to exist **everywhere**, their courses/projects to stay neatly separated, and multiple open chats inside one course never to overwrite each other's active document.

```mermaid
flowchart LR
    INTAKE["User Uploads (.docx / .pdf / Images)<br/>+ dsh-web-missions Receipts"]

    subgraph T1["Tier 1 · Global Studio Vault (~/.ivory-tower/fundus/)"]
        DB[("SQLite FTS5 + Metadata<br/>(Documents, Passages, Media Tags)")]
        VEC[("Optional Vector Index<br/>(Local nomic / Cloud Embeddings)")]
        BLOBS["Content-Addressed Blobs<br/>(sha256 PDFs, DOCX, Images)"]
    end

    subgraph T2["Tier 2 · Course Workspace (~/IvoryTower/Courses/{slug}/)"]
        REIHE["almanac/reihe-{id}.json<br/>(Unit Spine + Holiday Calendar)"]
        SESSMAP[".dsh/galley/sessions.json<br/>(sessionId → activePacketId)"]
        subgraph PACKETS[".dsh/galley/packets/ (Isolated Mappen)"]
            P1["ab-industrialisierung/<br/>(Session A Workbench)"]
            P2["klausur-q1/<br/>(Session B Workbench)"]
        end
        EXPORTS["galley-exports/<br/>(Deliverable .pdf / .docx)"]
    end

    subgraph T3["Tier 3 · Session Runtime (dsh Session Log)"]
        S1["Chat Session A<br/>(sessionId: sess-01)"]
        S2["Chat Session B<br/>(sessionId: sess-02)"]
    end

    INTAKE -->|"SHA-256 + FTS5 Chunks + Media Tagger"| DB
    INTAKE -->|"Write immutable blobs"| BLOBS
    DB --- BLOBS
    DB -.->|"Optional hybrid rank"| VEC

    S1 -.->|"Resolves bound packetId"| SESSMAP
    S2 -.->|"Resolves bound packetId"| SESSMAP
    S1 -->|"Reads / Writes ONLY P1"| P1
    S2 -->|"Reads / Writes ONLY P2"| P2
    P1 -->|"galley_export"| EXPORTS
    P2 -->|"galley_export"| EXPORTS

    S1 -->|"Links lesson ↔ packetId"| REIHE
    REIHE -->|"Pins vetted fundusIds"| DB
    S1 -->|"fundus_search / fundus_read"| DB
    S2 -->|"fundus_search / fundus_read"| DB
```

> **Testing Mandate:** Tier-3 `sessionId → activePacketId` isolation MUST be hammered with multi-session concurrency tests (two sessions in the same Course editing two Mappen + resuming from session history after server restart) before shipping `dsh-ivory-shell`.

---

## 4. Specification Notes per New Brick

### 4.1 `dsh-ivory-shell` & `dsh-compaction-studio`
- **Shell composition (`dsh.bundle.patch`):** Stacks on `dsh-base` + `dsh-web-app`. Disables coder UI & host rows (`ui-brand-official`, `terminal-controller`, `ui-sidebar-terminal`, `ui-sidebar-files`, `open-in-app`, `ui-open-in-app`, `ui-settings-shell`, `workspace-changes`, `harness-dev-context`) AND all four built-in coder agent presets (`preset-standard`, `preset-ptc`, `preset-minimal`, `preset-cordis`). Inserts a sole default **`preset-studio`** (`persona` + `compaction` + workspace-scoped `tool-fs` (`read`, `readImage`, `write`, `edit`) + `tool-ask-user` + `present`; zero `bash`/`pwsh`/`glob`/`grep`) and enables `session-query-sqlite` (`openAt: first-search`).
- **Paper-First Theme & UI Slots (`ctx.theme.overrideTokens` + `ctx.slots.inject`):** Applies the Paper/Desk/Ink palette (`#FAF7F2` / `#EFE9DF` / `#1C1917` / `#E3DCD0` / `#B3402A` / `#3D6B4F`), shadows `sidebar.workspaces` at `priority: -10` with a **Noun-First Shelf** (Course switcher, `[+ New]`, live `DOCUMENTS` via `ctx.galley`, companion shelf seam, and a **Turn-Busy Lock** while an LLM turn runs), renders a `720px` **Paper Start Desk** in `conversation.hero.frame`, mounts a staged-drafts review banner in `conversation.input.dock`, and renders a quiet 2-side status bar in `shell.bottom`.
- **Studio Compaction (`dsh-compaction-studio`):** Intercepts `llm/stream` (`purpose === 'compaction'`, `{ global: true }`) on top of `dsh-compaction-basic` while preserving its KV-cache-warm prefix (`messages.slice(0, -1)`). Preserves conversation language (DE/EN) across 7 deterministic sections (`Editorial & Authoring Goal`, `Active Workbenches & Unit Spine`, `Vetted Sources, Quotes & Media`, `Craft, Didactic & House-Style Constraints`, `Open Reviews & Diagnostics`, `Pending Work`, `Next Step`).

### 4.2 `dsh-fundus` (Archive, Media Tagger, Provenance & Reverse Intake)
- **Unified SQLite FTS5 store (`node:sqlite`):** Single fast local catalog indexing:
  1. Imported `.docx` / `.pdf` / `.md` / `.txt` documents chunked into addressable **`SourcePassage`s** (`fundusId`, `quoteSha256`, bibliographic metadata, tags),
  2. Completed `dsh-web-missions` artifacts,
  3. **Uploaded Media Catalog (`eris` pattern):** On image/diagram/map upload, records dimensions, SHA-256, auto-extracted/vision-generated caption, subject tags, and license note so the agent finds the right map/diagram via `fundus_search` in `0` vision tokens.
- **Reverse Intake (`DOCX / MD / PDF → Galley`):**
  - *Phase 1 (Deterministic, `0` tokens):* Structural lift-and-shift of `.md` and `.docx` (`mammoth` / OOXML paragraphs, headings, tables, embedded images) into normalized `dsh-galley` blocks.
  - *Phase 2 (Parked / Undecided):* Optional VLM page-image → strict `GalleySheet` JSON reconstruction for complex scanned legacy worksheets.

### 4.3 `dsh-regisseur` (Hook Orchestrator, Strict Schemas & `1.9` Budget Guard)
- Owns Gear state, `ctx.tools.guard` enforcement, `agent/pre-step` tail compass, `agent/turn-stopping` preflight loop, and the in-memory **BM25 Tail Tool Gateway**.
- **Strict Tool-Schema Helper (`eris` heritage):** Compiles discriminated `op` tool definitions into closed `anyOf` JSON Schemas (`additionalProperties: false`, all required fields per `op` explicit) for both OpenRouter `strict: true` and `llama-server` lazy `<tool_call>` GBNF.
- **Later (`v1.9+`):** Optional **Token & Cost Planner** hooking `@deepseek-ai/dsh-token-meter` + OpenRouter `/api/v1/key` balance sync to enforce hard monetary budgets on overnight autonomous unit runs.

### 4.4 `dsh-almanac` (*Sekretariat* Safe-Zone)
- Owns the **Unit Spine (`Reihe.json`)**: sequence of lessons, *Leitfragen*, target competencies, pinned `fundusId` sources, and linked `galley` `packetId`s.
- Owns deterministic **Calendar & Holiday Slot Mapping**: ICS / public German state school-holiday tables (*Ferienordnung SH*) + recurring weekday *Stundenplan* → computes real lesson dates, absorbs cancellations (*Wandertag*, illness) by shifting downstream slots cleanly, and exports a *Stoffverteilungsplan* Mappe into `dsh-galley`.
- **Hard invariant:** Schema rejects student/parent PII fields by design.

### 4.5 `dsh-plates` (Deterministic Vector Plates & Widgets)
- Named after engraved letterpress plates (*Bildtafeln*) that sit beside movable type in a galley tray.
- Renders compact declarative JSON / DSL specs (historical timelines, bar/line charts, causal flow boxes, matching/cloze widgets) into print-grade vector SVGs with bundled offline fonts, writing assets straight into the active `dsh-galley` packet's media store.

---

## 5. Three Seam Catches Uncovered by Mapping the Diagrams

Drawing the exact service and protocol edges above exposed **three subtle traps** to close *before* coding Bricks #3–#5:

1. **`dsh-galley` Block Provenance Slot (Check before `0.2.0` freeze or in `0.2.1`):**
   - For `dsh-fundus` to verify primary-source quotes via `ctx.galley.registerPreflight(...)` without brittle text regexes, `BlockBase` (or `source_text` / `Annotation`) in `dsh-galley` needs an optional typed `provenance?: { sourceId: string; quoteSha256?: string; locator?: string }` field preserved across edits and exports.
2. **Subject Lens (*Fach-Linse*) vs Functional Gear Placement:**
   - Because `systemPrompt` sits at token `0`, **Subject Lens** (`humanities`, `mint-math`, …) must bind once per Session/Course in the static header, whereas **Functional Gear** (*Sprechstunde → Recherche → Werkstatt → Lektorat*) must live exclusively in `Regisseur`'s tail `agent/pre-step` delta + `ctx.tools.guard`. Never put Gear text into `systemPrompt`.
3. **`studio_call_tool` vs OpenAI `strict: true` Schema Rejection:**
   - OpenAI/OpenRouter `strict: true` rejects open free-form objects (`args: { type: "object" }` without `additionalProperties: false`). While our 9–10 core tools should use strict closed `anyOf` schemas, `studio_call_tool` must pass **`argsJson: { type: "string" }`** (validated inside `Regisseur` against the target BM25 tool's strict schema with a crisp repair message on mismatch) so every provider accepts `strict: true` across the entire Prime-11 toolbelt.

---

## 6. Deferred `deepseek-harness` Fork Criteria

Do **not** fork `~/dev/deepseek-harness` during Bricks #1–#7. Open a thin, tracked fork **only** when one of these three triggers arrives:
1. **Multi-User Auth & Tenant Isolation:** Serving multiple teachers/colleagues on a shared box with login + per-user vaults.
2. **Hard Kernel-Level Egress Policy:** Enforcing a cryptographic/host-level `local-only` session flag inside `packages/llm` + `packages/compaction` before ever touching sensitive school admin data.
3. **LLM Wire Knobs (`packages/llm`):** If upstream `GenerateOptions` blocks a wire field (`response_format` / `grammar` / provider routing pin) that cannot be configured at the `llm-pi-ai` adapter layer.

---

## 7. Planned Hygiene & Tech-Debt Backlog

1. **Workspace Monorepo Consolidation (Post-Wave 2 Hygiene Iteration):**
   - During Wave 1–2 rapid brick construction, cross-organ service faces (`ctx.galley`, `ctx.ivoryShell`, `ctx.fundus`, `ctx.almanac`, `ctx.regisseur`) use zero-import ambient duck-typed interfaces documented in each brick's `SPEC.md` and `studio-kit/` to avoid constant `npm publish` round-trips across standalone git repos.
   - Once the core organ boundaries stabilize, consolidate the `dsh-*` bricks into a proper workspace monorepo with a shared compile-time `@ivory-tower/contracts` types package so cross-brick TypeScript drift becomes impossible by construction.
