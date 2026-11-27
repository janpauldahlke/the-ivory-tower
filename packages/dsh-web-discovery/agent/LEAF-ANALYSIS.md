# LEAF ANALYSIS — discovery ↔ missions under Cordis

**Date:** 2026-11-27 · **No code** — structure only.  
**Question:** Are we mishandling the companion as an npm dependency vs Cordis **leaf** peers?

---

## Verdict

**Runtime is mostly leaf-correct; docs / P_05 drift toward the wrong cut.**

Live wiring is two **sibling Loader plugins** that meet on the tools face and a
file bridge. The dangerous story is P_05 / DECISIONS §10: *missions npm-depends
on discovery and calls `createDiscoveryPort` / re-registers tools*. That treats
discovery as a **library of missions**, which fights Cordis leaf semantics
(same lesson DSH MCP manager locked: *children are plugin instances, not
library calls*).

Align **docs and any leftover P_05 glue** to the peer-leaf model — do not pull
discovery under missions’ package.json to “make one install.”

---

## Cordis “leaf” (what we mean here)

In the DSH / Cordis composition model that matters for us:

| Idea | Meaning |
| --- | --- |
| **Leaf plugin** | One Loader row → one Fiber. Injects shared services (`tools`, …), registers effects (tools, routes), owns its dispose. Does **not** import sibling feature internals. |
| **Spine / seam** | Tiny contracts on `ctx` (or a shared file convention) that leaves read/write. |
| **Profile / preset** | Top composition that enables both leaves — wiring graph, not merging code. |
| **Anti-pattern** | Package A `dependencies` B so A can `import` B and call B’s `apply` / factories as a library (forks lifecycle, double tools, hides unload). |

Nesting is allowed when intentional (`ctx.plugin(child)` under a parent fiber —
MCP manager pattern). That is still a **Fiber child**, not an npm library call.

---

## How it is today

```
Profile bundles
  ├─ dsh-web-missions     (cordis.patch → id web-missions)
  │     inject: ['tools']  → mission_* tools, skill, pane routes
  │     soft: discoveryFace(ctx) = tools.get('discovery_search') ? on : off
  │     soft: reads <mission>/discovery.json (companion-written)
  │
  └─ dsh-web-discovery    (cordis.patch → id dsh-web-discovery)
        inject: ['tools']  → discovery_search (+ opt web_search alias)
        writes discovery.json when mission_id set
        exports createDiscoveryPort (programmatic / tests)
```

**Product cut (still right):** discovery = URL supply; missions = fetch / store /
fence. DECISIONS §8 #9.

**npm reality (2026-11-27):**

| Claim | Fact |
| --- | --- |
| P_05 / README: missions `depends on` `dsh-web-discovery` | **Missions `package.json` has no such dep** (only `browser39`) |
| `ensureDiscoveryTools` / `discovery-bridge` / `discoveryEngine` in missions | **Not present** in current missions tree |
| Discovery README: “missions depends on this package” | **Stale** relative to missions |
| Dual profile `link:` / both in `bundles` | **Intended happy path** (CONTEXT B4) |
| Coupling that works | Tool name presence + `discovery.json` + skill text + provenance |

So we already behave like **peer leaves** at runtime. The npm-dep story is
mostly paper — and that paper is the misalignment.

---

## How the leaf *should* be

```
Profile / preset (composition only)
  enables both bundles as siblings
        │
        ▼
┌─────────────────────┐         ┌──────────────────────┐
│ dsh-web-discovery   │         │ dsh-web-missions     │
│ LEAF                │         │ LEAF                 │
│ provide? optional   │◄──seam──│ inject? optional     │
│ discovery service   │  or     │ (else soft probe)    │
│ + discovery_search  │  file   │ mission_* + pane     │
└─────────────────────┘  bridge └──────────────────────┘
```

**Should:**

1. **Two packages, two Loader rows, both in the profile** — discovery stays
   installable/disableable without removing missions.
2. **One-way data, not one-way npm:** companion writes `discovery.json`; core
   only reads (already true).
3. **Agent still calls `discovery_search`** — opener is a tool on the shared
   tools face, not a hidden library call inside `mission_start` (P_05 lean).
4. **Optional harder seam (later):** discovery `provide`s a tiny service
   (`webDiscovery` / port) that missions optionally `inject`s for health badge /
   engine label — still no `import 'dsh-web-discovery/…'` from missions host.
5. **Optional meta-bundle** that only ships a patch enabling both rows
   (DECISIONS §8 #10 already floated) — composition wrapper, not code merge.

**Should not:**

1. Missions `dependencies: { "dsh-web-discovery": … }` so it can call
   `createDiscoveryPort` or re-`registerDiscoveryTools` when the companion
   plugin is “absent” — that duplicates the leaf under the wrong fiber.
2. Fold discovery into the missions package “for convenience.”
3. Discovery importing missions (cycle; already forbidden).

`createDiscoveryPort` as a **package export** remains fine for hermetic tests
and non-Cordis callers. It is not the Cordis contract between the two leaves.

---

## Tension to resolve (docs / decisions, not Serper)

| Source | Says | Leaf-aligned? |
| --- | --- | --- |
| Live Cordis + missions README “companion, not folded in” | Peer plugins | Yes |
| DECISIONS §10 / P_05 “missions depends on npm package” | Library absorption | **No** — amend |
| Discovery README “Programmatic port (P_05)” as missions transport | Suggests npm coupling | Soften: tests/export OK; Cordis = sibling plugin |
| Idempotent “missions may already have registered discovery_search” in discovery `apply` | Assumes missions can own the tool | Drop once leaf rule is clear |

**Align which side?** Prefer **paper → peer leaf** (amend P_05 / DECISIONS §10 /
READMEs). Do **not** re-introduce the npm dep on the missions side to match
stale docs.

Serper (P_08) stays entirely inside the discovery leaf — missions only sees
better URLs on the existing bridge.

---

## One-line summary

**Cordis leaf = sibling Fiber in the profile, seam or file bridge between them.
npm dep that lets missions *be* discovery is the wrong tree.** Current code is
closer to the right tree than P_05’s writeup; fix the writeup (and any future
glue) before baking Serper into a library-shaped API.
)
