/**
 * the-ivory-tower — Umbrella Studio Module Registry & Contract Validators (`v0.2.9`).
 *
 * Publishes the canonical module manifest and runtime schema guards for the
 * eleven composable DeepSeek Harness (`dsh`) Studio bundles, paired with
 * full cross-module Cordis TypeScript contracts in `./index.d.ts`.
 */

export const NAME = 'the-ivory-tower'
export const VERSION = '0.2.9'

export const STUDIO_TOOL_CATEGORIES = Object.freeze([
  'archive-intake',
  'archive-admin',
  'planning',
  'plates',
  'review',
])

export const STUDIO_MODES = Object.freeze(['plan', 'build', 'review'])

const VALID_PROP_TYPES = new Set(['string', 'number', 'integer', 'boolean', 'array'])
const VALID_ITEM_TYPES = new Set(['string', 'number', 'integer', 'boolean'])

export const STUDIO_ORGANS = Object.freeze(
  [
    {
      name: 'dsh-ivory-shell',
      version: '0.2.2',
      layer: 'shell',
      serviceKey: 'ivoryShell',
      description:
        'Zero-fork preset-studio profile, Paper/Desk/Ink theme tokens, Course switcher, Start Desk, and unified Status Bar.',
    },
    {
      name: 'dsh-regisseur',
      version: '0.1.4',
      layer: 'control',
      serviceKey: 'regisseur',
      description:
        'Cache-safe single-agent Studio orchestrator: Plan/Build/Review postures, .dsh/* store shield, Okapi BM25 Tail Tool Gateway, StudioBrief, and bounded self-repair gate.',
    },
    {
      name: 'dsh-compaction-studio',
      version: '0.1.1',
      layer: 'control',
      serviceKey: null,
      description:
        'Language-preserving 7-section editorial context compaction overlay preserving block, packet, source, and plate IDs.',
    },
    {
      name: 'dsh-galley',
      version: '0.2.11',
      layer: 'craft',
      serviceKey: 'galley',
      description:
        'Block-addressed document workbench & native Typst typesetter with human-origin proposal gating, margin annotations, EU AI Act footer presets, and deterministic PDF/DOCX exporters.',
    },
    {
      name: 'dsh-galley-templates',
      version: '0.1.0',
      layer: 'craft',
      serviceKey: null,
      description:
        'Selectable domain blueprint packs (teaching-de & academic) registered inward onto ctx.galley.',
    },
    {
      name: 'dsh-plates',
      version: '0.1.6',
      layer: 'craft',
      serviceKey: 'plates',
      description:
        'Deterministic vector plate & figure compiler for timelines, charts, causal flows, and worksheet exercises rendered to print-grade SVG.',
    },
    {
      name: 'dsh-fundus',
      version: '0.2.0',
      layer: 'knowledge',
      serviceKey: 'fundus',
      description:
        'Local SQLite FTS5 + SHA-256 source and media archive with symmetric verbatim quote verification and Galley media staging.',
    },
    {
      name: 'dsh-echo',
      version: '0.1.0',
      layer: 'knowledge',
      serviceKey: 'echo',
      description:
        'Opt-in affirmative cross-session author & course craft memory (4-Pin HOT/WARM/COLD Petri net, built-in node:sqlite FTS5, hard zero-PII, KV-cache-safe tail delta).',
    },
    {
      name: 'dsh-web-missions',
      version: '1.0.0',
      layer: 'knowledge',
      serviceKey: null,
      description:
        'Budgeted, allowlisted web research store with deterministic citation and numeric claim verification.',
    },
    {
      name: 'dsh-web-discovery',
      version: '1.1.0',
      layer: 'knowledge',
      serviceKey: null,
      description:
        'Candidate URL discovery companion (Serper.dev, browser39, SearXNG) supplying crawl candidates to dsh-web-missions.',
    },
    {
      name: 'dsh-morgue',
      version: '0.1.0',
      layer: 'compliance',
      serviceKey: 'morgue',
      description:
        'Headless tamper-evident compliance ledger & deterministic Redux action-replay organ (Redaktionsarchiv) with SHA-256 hash chaining and EU AI Act provenance certificates.',
    },
  ].map((entry) => Object.freeze(entry)),
)

/**
 * Standalone external npm plugins consumed by Ivory Tower runtimes (not housed in `packages/`).
 * Keeps MIT/AGPL boundaries clean while preserving a single source of truth for staging & launch.
 */
export const STUDIO_EXTERNAL_PLUGINS = Object.freeze(
  [
    {
      name: 'dsh-cache-pilot',
      spec: 'dsh-cache-pilot@^0.1.0',
      layer: 'control',
      license: 'MIT',
      defaultConfig: Object.freeze({ uiMode: 'headless' }),
      description:
        'Standalone MIT KV-cache warmth meter, smart compaction router, and closed-form EOQ engine mounted headless alongside dsh-compaction-studio.',
    },
  ].map((entry) => Object.freeze(entry)),
)

/**
 * Look up a canonical Studio organ descriptor by npm package name.
 * @param {string} packageName
 */
export function getStudioOrgan(packageName) {
  if (typeof packageName !== 'string') return null
  const needle = packageName.trim()
  return STUDIO_ORGANS.find((organ) => organ.name === needle) ?? null
}

/**
 * Deterministically validate that a candidate JSON Schema conforms to the closed
 * `StudioTailToolSchema` contract (`type: 'object'`, `additionalProperties: false`,
 * explicit `required` string list, and flat typed `properties`).
 *
 * @param {unknown} schema
 * @returns {boolean}
 */
export function isValidStudioTailToolSchema(schema) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return false
  const s = /** @type {Record<string, unknown>} */ (schema)
  if (s.type !== 'object' || s.additionalProperties !== false) return false
  if (!Array.isArray(s.required) || !s.required.every((k) => typeof k === 'string')) return false
  if (!s.properties || typeof s.properties !== 'object' || Array.isArray(s.properties)) return false

  const props = /** @type {Record<string, unknown>} */ (s.properties)
  for (const reqKey of s.required) {
    if (!(reqKey in props)) return false
  }

  for (const rawProp of Object.values(props)) {
    if (!rawProp || typeof rawProp !== 'object' || Array.isArray(rawProp)) return false
    const p = /** @type {Record<string, unknown>} */ (rawProp)
    if (typeof p.type !== 'string' || !VALID_PROP_TYPES.has(p.type)) return false
    if (typeof p.description !== 'string' || p.description.trim().length === 0) return false
    if (p.enum !== undefined) {
      if (!Array.isArray(p.enum) || p.enum.length === 0 || !p.enum.every((v) => typeof v === 'string')) {
        return false
      }
    }
    if (p.type === 'array' && p.items !== undefined) {
      if (!p.items || typeof p.items !== 'object' || Array.isArray(p.items)) return false
      const items = /** @type {Record<string, unknown>} */ (p.items)
      if (typeof items.type !== 'string' || !VALID_ITEM_TYPES.has(items.type)) return false
    }
  }
  return true
}

/**
 * Return a compact health & manifest summary for the Ivory Tower umbrella package.
 */
export function probeStudioUmbrella() {
  return {
    ok: true,
    name: NAME,
    version: VERSION,
    organCount: STUDIO_ORGANS.length,
    organs: STUDIO_ORGANS.map((o) => `${o.name}@${o.version}`),
  }
}
