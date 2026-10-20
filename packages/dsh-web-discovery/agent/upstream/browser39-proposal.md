# Proposal: structured `browser39 search --output json`

**To:** Alejandro (browser39)  
**From:** dsh-web-discovery companion (DeepSeek Harness local agents)  
**Status:** DRAFT — do not send until `scripts/measure-browser39.mjs` numbers are pasted below.

## Problem

Today `browser39 search --output json` returns a **fetch-shaped SERP page**:

```json
{ "url", "title", "status", "markdown", "links": [{ "i", "text", "href" }] }
```

Consumers must:

1. Walk `links[]` and unwrap DDG `/l/?uddg=` wrappers.
2. Skip SERP chrome hosts.
3. Invent snippets — `markdown` is chrome + `## [title][n]` headings only (**0% snippet yield** measured 2026-10-20 on DDG).

That is workable but fragile, and every agent re-implements the same adapter (Eris scar: never DIY-scrape DDG HTML).

## What we ship today

- Adapter in `dsh-web-discovery` reads only CLI structured fields (no HTML scrape).
- Auto engine order: `browser39` → `searxng`; 45s total / 25s soft for browser39.
- npm pin `@aquintanar/browser39@2.0.0` (same as `dsh-web-missions` fetch).

## Measurements (fill from measure script)

| Metric | Value |
| --- | --- |
| N queries | _TBD_ |
| Block rate (HTTP 202 / non-2xx) | _TBD_ |
| p50 / p90 latency | _TBD_ |
| Mean links / reply | _TBD_ |
| Snippet yield from markdown | **0%** (headings only) |

## Proposed CLI

```
browser39 search "<q>" --output json [--backend ddg|…]
```

Result schema (additive; keep today's page shape or add a sibling mode):

```json
{
  "backend": "ddg",
  "status": 200,
  "results": [
    { "url": "https://…", "title": "…", "snippet": "…" }
  ]
}
```

- `results[].url` = **final** target (already unwrapped).
- `snippet` optional but high leverage for ranking without a second fetch.
- `--backend` flag so agents can pin without editing config files.

## Offer

We can open the PR (fixtures + adapter migration notes) once you green-light the schema. Fixture sample: `scripts/fixtures/browser39/docs-abortsignal.json` in `dsh-web-discovery`.
