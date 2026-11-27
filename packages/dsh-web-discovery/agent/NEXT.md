# NEXT — concrete next steps (in order)

**State 2026-11-27:** P_08 code landed (Serper → browser39 → searxng; notes on
fall-through; hermetic smoke only). Hostile local SERP stays fall-through.

1. **Operator live prove** (not agent, not `:3090`) — one real search when
   ready; watch credit burn (~few k requests total). Prefer
   `.dsh/web-discovery/config.json` → `serperApiKey` for lasting ops; env is
   bootstrap.
2. **Then** broader dogfood as needed once supply is non-empty.

**Don’t:** call Serper from CI/smoke; pin `gl`/`hl`; DIY DDG scrape; drop
browser39/searxng yet; commit/paste the API key; push/publish without ask;
revive `:3090` as a required gate.
