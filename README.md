# The Ivory Tower

Umbrella workspace and architecture hub for turning **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** (`dsh`) into a **Document & Knowledge Co-Authoring Studio** — built as clean, composable, out-of-tree `dsh-*` plugins rather than a monolith.

## Vision

DeepSeek Harness ships a strong agent loop, session log, compaction pipeline, and web/desktop runtime, but out of the box its tools and surfaces target software engineers working in git repositories.

**The Ivory Tower** adds the missing studio organs for knowledge work — research, structured writing, typesetting (*Druck und Satz*), messy-corpus curation, and grounded domain presets — with two audiences in harmony:

1. **Open-Source `dsh` Builders & Researchers:** standalone, MIT-licensed `dsh-*` packages anyone can install via `dsh plugin add` for RFCs, papers, reports, and local corpora.
2. **Real-World Non-Engineer Presets (Calling Shot #1 — *Werkstatt-Assistent* for German Teachers):** combining the studio plugins with shell-free presets, *Lehrplan / Operatoren* reference packs, and personal drive indexing so a teacher can co-author, proof, and export house-style `.pdf` and `.docx` lesson materials without fighting Word or copy-pasting from chat bubbles.

## Plugin Roadmap (Build One Brick at a Time)

| Order | Package / Repo | Responsibility | Status |
| --- | --- | --- | --- |
| **1** | **[`dsh-galley`](../dsh-galley)** ([GitHub](https://github.com/janpauldahlke/dsh-galley)) | **Shared volatile document workbench & Typst typesetter.** Block-addressed AST, token-cheap diffs, cross-block staleness (`task` → `answer`), inline diff proposals, margin *Lektorat* notes, instant Typst A4 proof + page-overflow receipts, `.pdf` / `.docx` / `.typ` / `.tex` export. | Seeded (`0.0.0`, spec phase) |
| Existing | [`dsh-web-discovery`](../dsh-web-discovery) + [`dsh-web-missions`](../dsh-web-missions) | Local search URL discovery + budgeted, receipted web research artifacts. | Shipped |
| Existing | [`dsh-local-long-horizon`](../dsh-local-long-horizon) + [`dsh-memento`](../dsh-memento) | Host-owned multi-step task status & bounded human-curated memory. | Shipped |
| Existing | [`dsh-build-tools`](../dsh-build-tools) | Shared dual-face (`ESM` host + `CJS` `__ModuleLoader__` client) bundler & byte-diff verifier. | Shipped |
| Later | `dsh-fundus` *(working title)* | Read-only messy-drive indexer, filename parser, duplicate clustering, and provenance-cited local corpus retrieval. | Parked until `dsh-galley` v0.1 ships |
| Later | `preset-ivory-tower` / domain packs | Cordis preset composition (modes: *Sprechstunde / Rubberduck*, *Werkstatt-Auftrag*, *Feinschliff*), curriculum/idiom data packs, optional local voice ingress. | Parked until `dsh-galley` v0.1 ships |
