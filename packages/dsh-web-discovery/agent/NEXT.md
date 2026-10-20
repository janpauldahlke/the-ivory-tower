# NEXT — concrete next steps (in order)

**State 2026-10-20:** P_01–P_05 code + P_07 alias shipped (unpushed commits).
Hermetic tests green in both repos. Remaining work is **operator dogfood**.

1. **Boot** `:3090` via `./agent/scripts/boot-3090.sh` if down; optional SearXNG
   on `:8888` (README snippet — JSON format required).
2. **Dogfood P_06** (~20 missions): fill [`../operator/dogfood-P06.md`](../operator/dogfood-P06.md)
   (gitignored). Half with `categorizerEndpoint` set; ≥5 with `engine=searxng`.
3. **Write verdicts** into [`P_06.md`](./P_06.md) (LLM keep/kill, browser39 #1,
   P_07 gate, Alejandro proposal).
4. **If P_07 gate open:** profile `ALIAS_WEB_SEARCH=1`, disable stock DSH
   web-search, run ~5 non-mission chats; rollback = unset env.
5. Operator **push / npm publish** when ready (agents never push).

**Don't:** re-litigate DECISIONS; auto-search on `mission_start` (lean = agent
calls `discovery_search`); SearXNG install scripts; kill sacred `:8080`.
