/**
 * dsh-galley-templates build — via shared dsh-build-tools.
 *
 * Three artifacts:
 * - lib/index.js   (ESM, node) — host face; `@deepseek-ai/*` external (default).
 * - lib/client.js  (CJS, browser) — client face; platform baseline external
 *                                (default), ModuleLoader-wrapped (no-op stub).
 * - lib/packs.mjs  (ESM, node) — HERMETIC pack definitions; ZERO harness
 *                                externals so `node --test` runs without dsh.
 */
import { buildDshPlugin } from 'dsh-build-tools'

await buildDshPlugin({
  modules: [{ entry: 'src/packs/index.ts', out: 'packs.mjs' }],
})
