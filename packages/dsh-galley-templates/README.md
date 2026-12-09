# dsh-galley-templates

Curated **template & preflight pack** companion for [`dsh-galley`](../dsh-galley): selectable
**profile packs** (`teaching-de`, `academic`) so the `dsh-galley` core stays strictly
domain-neutral.

The `dsh-galley` core owns typesetting (blocks → Typst → PDF/SVG), the block model, and the
hermetic Cordis service (`ctx.galley`, `GalleyServiceRegistry`). This plugin owns **content
profiles** only: plain-data blueprints + optional preflight checks, mounted through
`ctx.galley.registerTemplate` / `registerPreflight`. Zero runtime dependencies; zero
`@deepseek-ai/*` value imports.

## Packs

### `teaching-de` — German Didaktik (locale `de`)

German print labels (`Aufgabe 1`, `Tipp`, `Achtung`, `Klasse:`, Typst `lang: "de"`);
workbench UI stays English (the dsh-galley M3.2 decision).

| Template | Layout |
| --- | --- |
| `arbeitsblatt` — Arbeitsblatt + Erwartungshorizont | 2×A4 portrait: student sheet (`targetPages: 1`, student name line) + answer sheet linked via `dependsOn` |
| `verlaufsplan` — Verlaufsplan | A4 landscape, `targetPages: 1`: 6-column phase table (Zeit, Phase, Ablauf, Material, Ziel, Notizen); **no** student name line |
| `quellensammlung` — Quellensammlung | A4 portrait, `targetPages: 1`: numbered source text (line numbers every 5) + `Worterklärungen` hint callout |

### `academic` — Academic & Research (locale `en`)

| Template | Layout |
| --- | --- |
| `seminar-handout` — Seminar Handout | A4 portrait, `targetPages: 2`: thesis callout, numbered primary excerpt, discussion prompt |
| `peer-review-response` — Peer-Review Response Letter | A4 portrait, unbounded: point-by-point comment table (R1.1, R1.2, R2.1) |
| `literature-matrix` — Literature Synthesis Matrix | A4 landscape, unbounded: one row per study (question, method, findings, limitations) |

## Install & configuration

Add `dsh-galley-templates` after `dsh-galley` in your DSH profile `package.json`:

```json
{
  "dsh": {
    "profile": {
      "bundles": ["dsh-galley", "dsh-galley-templates"]
    }
  }
}
```

Optionally filter active profile packs in your profile `cordis.patch.yml` (omitting `config.packs` mounts all packs):

```yaml
- id: dsh-galley-templates
  config:
    packs:
      - teaching-de   # or 'academic'
```

- `config.packs` selects the active profile packs. Omit / empty → **all** packs mount.
- Unknown ids are skipped (logged); `apply` never throws.
- All six templates remain **selectable** via `galley_open` / the pane template picker once
  mounted (`template: "arbeitsblatt"` etc.); the dsh-galley builtins (`worksheet`, `rfc`,
  `generic`) are untouched.

## Build

Via shared [`dsh-build-tools`](../dsh-build-tools) (dual-face + standalone module):

```sh
npm install
npm run build   # node build.mjs && tsc --noEmit
npm test        # node build.mjs && node --test test/**/*.test.mjs
```

Artifacts:

| Artifact | Format | Externals |
| --- | --- | --- |
| `lib/index.js` | ESM, node | `@deepseek-ai/*` (host face; `apply` + `inject: ['galley']`) |
| `lib/client.js` | CJS, browser | platform baseline (no-op stub — host-only companion) |
| `lib/packs.mjs` | ESM, node | **none** (hermetic pack data; `./packs` export) |

The `node --test` gate runs against the **real** `dsh-galley` artifacts:
`GalleyServiceRegistry` + `galleyOpen` + `galleyExport` (`lib/galley-core.mjs`) and the
real `NativeArm` N-API typst compiler (`lib/index.js`) — no mock renderer.

## License

AGPL-3.0-or-later — see [`LICENSE`](./LICENSE). Commercial licenses available on request (`janpauldahlke@gmail.com`).
