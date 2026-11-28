# MIGRATION.md — Wave 1: Nine Repos → pnpm Monorepo (FROZEN BRIEF)

**Target repo:** `the-ivory-tower` (this repo is the monorepo root).
**AuthoredBy:** : Hagbard and Qwen4 Max in the Browser after a normal converstaion
**THIS MEANS OUR ARCHITECT WILL HAVE TO APPPROVE THIS DOCUMENT**
**Executor:** Cursor Auto (Lane 2). **Reviewer:** Frontier (Lane 1), max 2 sessions.
**Operator:** Hagbard. Nothing pushes or publishes without his explicit order in that turn.
**Status:** UNAPPROOVED BY LEAD ARCHITECT // FROZEN. Executor must not amend this brief. Ambiguity → STOP, write question to `MIGRATION-LOG.md`, wait.

---

## 0. Mission & Invariants

Move all `dsh-*` repos into `packages/*` with full git history and **zero behavior change**.

1. **Tarball invariant:** per brick, the published artifact shape is identical to baseline —
   same file list, `exports`, `files`, `bin`, runtime `dependencies`. Allowed `package.json`
   deltas are ONLY those enumerated in §7, each logged.
2. **No `src/` edits in Wave 1.** Config and manifests only. If a brick cannot build/test
   without a `src/` change → STOP, escalate. That is a Wave-2 task, not a migration fix.
3. **Originals are read-only.** They are the rollback. Never rewritten, never deleted.
4. Waves 2 and 3 (§12, §13) are PARKED. Do not execute, scaffold, or "prepare" them.

## 1. Lanes & Budget (experiment: measure, don't guess)

| Item | Lane | Sessions | Budget |
|---|---|---|---|
| This brief (done) | Frontier | 1 | ~$4 |
| Final adversarial diff review | Frontier | 1 | ~$4 |
| Electron architecture + packaging decision | Frontier | 1–2 | ~$10 |
| Electron skeleton + security review | Frontier | 1 | ~$6 |
| **Reserve — untouched** | — | — | **$10** |

- Frontier **decides and reviews, never debugs.** Session drifting into fix-loops → kill it,
  hand the failing receipt to Lane 2, return to frontier only with a new *question*.
- Every frontier session ends in a durable artifact (brief, decision record, checklist).
- Log actuals per phase: `node studio-kit/metrics/log-slice.mjs --brick monorepo --slice wave1-<phase>
  --engine <lane> --wall-min <N> --tests <N> --usd <N> --notes "..."`. The cost-per-sprint
  number is a deliverable of this migration.

## 2. Bans (house rules + migration-specific)

- NEVER `git push`, `npm publish`, or archive originals without explicit operator order.
- NEVER run `git filter-repo`, `reset --hard`, or force-push on an ORIGINAL repo. Surgery
  happens only on throwaway clones under `/tmp/wave1/`.
- NO submodules. NO `git subtree --squash` (squash destroys history).
- NO `shamefully-hoist`, NO `public-hoist-pattern`. Phantom deps get declared, not hoisted.
- Ports: never touch `:3080`, `:8080`, `:11434`. Never `pkill node|dsh`. Never `plugin_manager`.
  Smoke tests exclusively on `:3090` with isolated `DSH_HOME`; kill only the exact child PID.
- NO version bumps, NO package renames, NO new cross-package dependencies in Wave 1.
- **STOP conditions:** dirty worktree in an original; baseline test red; tarball diff drift;
  any situation requiring a `src/` edit; any urge to touch Waves 2/3. STOP = append to
  `MIGRATION-LOG.md`, commit nothing, wait for operator.

## 3. Manifest (Phase 0 fills the empty cells — do not trust pre-fills blindly)

Import order: foundation first, consumers last. One row = one brick = one import.

| # | Repo | npm name | Version | HEAD | Imported | Wiring | Receipts |
|---|------|----------|---------|------|----------|--------|----------|
| 1 | dsh-build-tools | dsh-build-tools | | | ☐ | ☐ | ☐ |
| 2 | dsh-galley | dsh-galley | | | ☐ | ☐ | ☐ |
| 3 | dsh-fundus | dsh-fundus | | | ☐ | ☐ | ☐ |
| 4 | dsh-plates | dsh-plates | | | ☐ | ☐ | ☐ |
| 5 | dsh-compaction-studio | dsh-compaction-studio | | | ☐ | ☐ | ☐ |
| 6 | dsh-galley-templates | dsh-galley-templates | | | ☐ | ☐ | ☐ |
| 7 | dsh-ivory-shell | dsh-ivory-shell | | | ☐ | ☐ | ☐ |
| 8 | dsh-regisseur | dsh-regisseur | | | ☐ | ☐ | ☐ |
| 9 | **CONFIRM** (dsh-web-missions?) | | | | ☐ | ☐ | ☐ |

Phase 0 inventory command (operator's `~/dev`): list every `dsh-*` repo with a
`package.json` and reconcile against this table. 9 rows, no more, no fewer. Discrepancy → STOP.

## 4. Phase 0 — Baseline receipts (in originals; read-only operations only)

Per brick, before anything moves:

```bash
cd ~/dev/<brick>
git status --porcelain                          # MUST be empty; else STOP
git rev-parse HEAD                              # record in manifest
node -e "const p=require('./package.json');console.log(JSON.stringify({name:p.name,version:p.version,dependencies:p.dependencies,devDependencies:p.devDependencies,exports:p.exports,files:p.files,bin:p.bin},null,2))" \
  > ~/dev/the-ivory-tower/migration/baseline/<brick>.manifest.json
npm ls esbuild typescript --json > ~/dev/the-ivory-tower/migration/baseline/<brick>.toolchain.json
npm run build && npm test                       # MUST be green; else STOP
npm pack --dry-run --json > ~/dev/the-ivory-tower/migration/baseline/<brick>.pack.json
```

`migration/baseline/` is tracked. All nine baselines green before Phase 1.

## 5. Phase 1 — Root scaffold (one commit)

- `pnpm-workspace.yaml`:
  ```yaml
  packages:
    - "packages/*"
    - "apps/*"    # reserved for Wave 3; empty glob is harmless
  ```
- Root `package.json`: `{ "name": "the-ivory-tower", "private": true,
  "packageManager": "pnpm@<exact installed version>", "engines": { "node": ">=20" } }`.
- `tsconfig.base.json`: the common compiler options shared by all bricks. Per-package
  tsconfig `extends` it. NO project references (over-scope).
- `.gitignore`: `node_modules/`, `.dsh/`, `packages/*/agent/`, `STATUS.md`, `.env*`,
  `/tmp` artifacts. **`AGENTS.md` and `docs/agent/` are TRACKED** (deliberate amendment
  of the old per-repo rule — see §9; do not "fix" this back).
- Commit: `wave1: scaffold pnpm workspace root`. Tag: `wave1/root-green`.

## 6. Phase 2 — History import (per brick, one merge commit each)

Primary route, exactly this shape (example: `dsh-fundus`):

```bash
git clone --no-hardlinks ~/dev/dsh-fundus /tmp/wave1/dsh-fundus
cd /tmp/wave1/dsh-fundus
git tag -l | xargs -r git tag -d                # strip tags: 9× v0.1.0 would collide;
                                                # npm registry is the release record
git filter-repo --to-subdirectory-filter packages/dsh-fundus
cd ~/dev/the-ivory-tower
git remote add import-fundus /tmp/wave1/dsh-fundus
git fetch import-fundus
git merge --allow-unrelated-histories import-fundus/<default-branch> \
  -m "import: dsh-fundus@<version> (full history, <original HEAD sha>)"
git remote remove import-fundus
```

- Detect `<default-branch>` via `git -C /tmp/wave1/<brick> symbolic-ref --short HEAD`. Don't assume `main`.
- Every brick lands wholly under `packages/<brick>/` (its root README/LICENSE/.gitignore
  included) → zero file conflicts with the monorepo root. Any conflict at all → `git merge --abort`, STOP.
- The import commit contains ZERO edits. Wiring is a separate commit (§7).
- Fallback ONLY if filter-repo is unavailable: `git subtree add --prefix=packages/<brick>
  ~/dev/<brick> <default-branch>` (no `--squash`). Note fallback used in log.
- This merge commit = checkpoint. Tag `wave1/<brick>-imported`.

## 7. Phase 3 — Workspace wiring (per brick, second commit)

Allowed `package.json` deltas, each enumerated in `MIGRATION-LOG.md`:

1. `dsh-build-tools` (and any EXISTING sibling dep) → `"workspace:*"`. Never add a
   sibling dep that wasn't already declared.
2. Pin `esbuild` + `typescript` to the EXACT versions from `<brick>.toolchain.json`
   (caret ranges under a fresh pnpm resolution could change `lib/` bytes).
3. Phantom deps surfaced by pnpm's strict layout: declare them explicitly at the version
   the original resolved (`npm ls <pkg>` in the original). Never hoist-workaround.

Then: `pnpm install && pnpm --filter <npm-name> build && pnpm --filter <npm-name> test` → green.
Scripts (`build`, `prepare`, `test`, `prepublishOnly`), `publishConfig`, `files`, `exports`
UNCHANGED. `lib/` stays tracked. If a rebuild changes `lib/` bytes vs the import commit →
investigate before committing; drift means toolchain resolution drifted.

Publish ritual note (operator-only, later): `pnpm --filter <pkg> publish` — plain
`npm publish` does NOT rewrite `workspace:*`.

Commit: `wave1: wire <brick> into workspace`. Tag: `wave1/<brick>-green`.

## 8. Phase 4 — Acceptance receipts (whole workspace)

All four per brick, appended to `MIGRATION-LOG.md`:

1. **Build/test:** `pnpm -r build && pnpm -r test` green.
2. **Tarball diff:** write `migration/compare-pack.mjs` (pure Node, zero deps, hermetic —
   Lane 2/3 task): compares fresh `npm pack --dry-run --json` against baseline — file list,
   `exports`, `files`, `bin`, runtime `dependencies` must match exactly; `devDependencies`
   deltas must be a subset of the §7 allowlist. Exit non-zero on any drift. This script is
   a reusable artifact; test it against a deliberately mutated fixture.
3. **Smoke:** pack each tarball → install into an ISOLATED `DSH_HOME` profile → boot `:3090`
   → `--dump-config` + one real tool call per organ (e.g. `fundus_search`). Copy/adapt the
   boot script into this repo's gitignored `agent/scripts/`; never touch the live `:3080` env.
4. **History:** `git log --follow packages/<brick>/src/<known-file>` shows pre-migration commits.

## 9. Phase 5 — Agent-docs re-homing (one commit)

```
AGENTS.md                      # root, ≤100 lines, tracked: bans, ports, lanes, pointers
docs/agent/
  DSH_PLUGIN_CONTRACT.md       # from studio-kit canonical; single source of truth
  STUDIO-WORKFLOW.md           # trimmed; overlaps moved up into AGENTS.md
packages/<brick>/AGENTS.md     # optional, ONLY brick-specific quirks, ≤30 lines
```

- NO symlink farm. `agent/` dirs were gitignored, so they never imported; canonical rules
  now live tracked in `docs/agent/`.
- Amend the no-sibling-grep rule: "the contracts mirrors + `docs/agent/` are the API;
  don't trawl other packages' `src/` unless the task names them."
- Amend the AGENTS.md-gitignore rule as per §5 (root tracked; brick scratch still ignored).
- Fix telemetry paths to root-relative (`studio-kit/metrics/log-slice.mjs`).
- Contract mirrors in `src/types.d.ts` stay AS IS. Promotion is Wave 2. Do not touch.

## 10. Phase 6 — Close-out

1. Frontier session #2: adversarial review of `git diff wave1/root-green..HEAD` +
   `MIGRATION-LOG.md` + compare-pack results. Reviews and decides; does not fix.
2. Operator orders (manually or explicitly): push monorepo; archive the nine originals
   read-only on GitHub. Delete nothing.
3. Log final telemetry actuals (§1).

**Definition of Done:** 9 manifest rows fully checked; 4 receipts × 9 bricks green;
frontier review passed; originals archived; actuals logged. Then Wave 1 is CLOSED —
resist polish, the next work is a new brief.

## 11. Rollback

- Mid-merge conflict: `git merge --abort`.
- Bad landed brick (monorepo still unpushed): `git reset --hard wave1/<last-green-tag>`.
- Nuclear: delete the monorepo worktree. Originals are untouched; nothing is lost.
- NEVER "roll back" by writing to an original repo.

## 12. PARKED — Wave 2: contracts promotion (sketch, DO NOT EXECUTE)

`packages/contracts` (`@ivory-tower/contracts`), types-only, devDependency, `import type`
only (esbuild erases it — nothing leaks into tarballs). Retire mirrored duck-types one
brick per slice, each with its own compare-pack receipt. Separate brief when Wave 1 closes.

## 13. PARKED — Wave 3: Electron (sketch, DO NOT EXECUTE)

- `apps/studio-desktop`: spawn the dsh host as a CHILD PROCESS on system Node (isolated
  `DSH_HOME`, ephemeral port), BrowserWindow → host URL. Never run the host inside
  Electron's main process (native-module ABI hell). `window.__ModuleLoader__` untouched.
- Userland onboarding = ONE additive settings/onboarding leaf (endpoint + keys UI;
  ctx curation via existing `dsh-compaction-studio`; serper config). Serves `:3080` too.
  Keys: Electron `safeStorage` in main process, never renderer storage.
- Model autodetection = post-MVP polish, not MVP scope.
- If an existing organ appears to need a rewrite → wrapper is leaking into the studio.
  Write the question down, STOP. Do not rewrite.
- Packaging (bundle Node binary vs require installed; electron-builder × pnpm strict
  layout) = one bounded frontier decision session, after a Lane-2 spike produces the
  concrete error log.