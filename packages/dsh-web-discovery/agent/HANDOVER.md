# HANDOVER — start here (2026-10-20)

**Job today:** resume **`dsh-web-discovery`**. Agent-rich docs already exist —
do not reinvent. This file is the door; the chain below is law.

**Read order:** `CONTEXT.md` → `PHASES.md` → `DECISIONS.md` → `NEXT.md` → your
`P_0x.md`. **Never implement from `archive/`.**

**Repos:** `~/dev/dsh-web-discovery` + sibling `~/dev/dsh-web-missions`.

---

## One line

Discovery = missions’ **URL supplier** (`discovery_search` → real URLs →
`mission_fetch`). Same agent loop. Win = **stop recalling URLs → fewer 404s**.

## Sacred

- Never kill `:3080` / `:8080` / `:11434`. Dogfood **`:3090` only**
  (`~/dev/dsh-web-missions/agent/scripts/boot-3090.sh`, reuse if up).
- Agents **commit only** — no push, no `npm publish`.
- Do not re-litigate `DECISIONS.md`. Do not rename the profile alias (B4).

## Where we left it (2026-10-16 → today)

| Done | Not done |
| --- | --- |
| Packaging, npm `1.0.0`, hermetic tests green | Live dogfood (`:3090` was down) |
| `limit` default → 5; missions skill hardened | B1 / B2 / B3 operator unblocks |
| Decisions locked | P_01 live checks; then P_02 browser39-first |

**Start of day:** re-run `npm test`. Confirm `:3090` / health `discovery: on|off`.
Then execute **`NEXT.md` in order** (operator pastes for B2; open missions tabs for B1).

**Don’t do yet:** P_04 categorizer, P_07 namespace takeover, Alejandro proposal
without numbers, push/publish.

## Adjacent (not this repo)

Harness² steal parked: `~/dev/overnite/dsh-recovery-helper/` (**PARKED** —
meta harness watcher idea). Ignore for discovery work. TTS/STT = later RAM toy.

## Runner note (human)

Writing agent can be Cursor Composer **or** local Qwen — same docs. Prefer
whoever holds the missions + discovery trees open (B1). Local Qwen: short
phases, commit often, don’t eat context re-reading `archive/`.
