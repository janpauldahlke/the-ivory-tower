# CONCLUSION — what this project learned

**Pinned 2026-10-20.** Read after [`CONTEXT.md`](./CONTEXT.md) and [`DECISIONS.md`](./DECISIONS.md).
This is the product verdict, not a phase checklist.

---

## One line

**URL supply is the scarce resource; fetch was never the hard half.**

---

## What we built (and keep)

Two plugins, one cut that still stands ([`DECISIONS.md`](./DECISIONS.md) §8 #9):

| Package | Job | Status |
| --- | --- | --- |
| [`dsh-web-missions`](https://github.com/janpauldahlke/dsh-web-missions) | Fetch, store, fence, consent, provenance, pane honesty | **Keep.** The craft half. |
| [`dsh-web-discovery`](https://github.com/janpauldahlke/dsh-web-discovery) | Hand the agent **real** URLs (`discovery_search` → ledger) | **Keep as a port** for supply contracts — not as “Docker + hostile HTML SERP forever.” |

Contract v1, heuristic/optional LLM categorizer, browser39-first with fall-through, `discovery.json` bridge, pane discovery card + `url_source` chips, provenance used/exists/useful — all ship. The agent loop and the honesty surface work.

What failed in live dogfood was not the wiring on `:3070`/`:3090`. **Search intermediaries refused the bot** (DDG captcha / SearXNG upstream 429). Empty `discovery.json` followed; the model invented SEP/Wiki URLs (`url_source: other`). That is CRITIQUE C1 made flesh.

---

## The lesson (prosaic)

He built the clever half first: open the door, accept cookies, read the room. Fetch felt solved.

Then he asked the agent to **find** the doors. Discovery looked small on the whiteboard. Search engines answered with puzzles for humans. The scarce resource was never bandwidth — it was **permission to be handed a true address**.

Perplexity never promised free DuckDuckGo. They buy or partner for **supply**, then spend browser budget on **fetch**. This project had reversed the economics. Consent/DOM levers and prompt tweaks live on the fetch side; they do not unlock a captcha’d SERP. A prettier agent-browser does not either.

There is no free local “agent Google.” A live ranked web index is not a missing npm package. SearXNG is a proxy to the same hostile aquifers unless you shrink it to niche engines. A free public “bot SERP” dies by IP reputation, not by DDoS.

---

## Honest pipes (ranked)

When discovery is empty, do not invent. Use pipes you actually own or rent:

1. **Operator seeds** (and/or context paste → extract links) — undignified, reliable, ISO-honest degraded mode.  
2. **A search surface that wants machines** — e.g. Brave/Kagi (or similar) as a DiscoveryPort engine; optional local **query scrubber** so ISO-minded egress is minimized intent, not “no egress ever.” Friendly free APIs (Wiki, OpenAlex, …) count for many missions.  
3. **Mechanical fence** — `mission_fetch` only accepts URLs on the discovery ledger or seeds; hallucination becomes a tool error, not a soft skill request.  
4. **Walled garden** (optional product narrowing) — local index of trusted doc domains; 100% local, not general web.

SearXNG / browser39-HTML-DDG remain **optional** backends, not the identity of discovery. Docker page weight can shrink once supply is a contract, not a captcha war.

Local-first and “fully control every token leaving the box” **collide at URL supply**. Pick which lie you refuse:

- Refuse egress of intent → narrow garden / human-helped supply.  
- Refuse empty discovery and invented URLs → minimized machine API (or paid proxy toll).  
- Refuse both → captchas, empty ledgers, and a helpful model that cheats.

---

## What this is not

- Not a failure of missions.  
- Not proof agents cannot use the web — **fetch of a known URL still works.**  
- Not fixed by User-Agent cosplay, DOM “Accept” on DuckDuckGo, or out-prompting the captcha.  
- Not fixed by pretending ISO 27001 requires an air gap; it requires **risk management**. Absolute isolation is a product choice.

---

## Outro still open

Fresh harness prove on **`:3070`** with bare `dsh-web-*` names ([`P_06.md`](./P_06.md) §Outro). P_07 alias stays behind dogfood + contract stability. Alejandro proposal stays parked until supply is honest.

---

## Bottom line

Ship **missions** as the university’s reading room. Treat **discovery** as the wellhead: a versioned port for whoever actually provides water. Secure supply before teaching anyone to drink — or admit the drink is human-poured seeds until you **pay a machine-friendly toll.**

**URL supply is the scarce resource.** That is the conclusion of this project.
