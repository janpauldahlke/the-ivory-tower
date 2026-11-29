/**
 * dsh-galley-templates — pack & blueprint types (pack authority).
 *
 * Structural mirror of `dsh-galley`'s SPEC-01 TYPE AUTHORITY
 * (`dsh-galley/src/shared/types.ts`: `GalleyTemplateBlueprint`, `PageGeometry`,
 * `GalleyLocale`). `dsh-galley` is a sibling plugin, not an npm dependency
 * (zero runtime dependencies), so the shape is pinned here by hand and stays
 * byte-compatible with the host's. The host face hands these plain objects to
 * `ctx.galley.registerTemplate` — `dsh-galley` owns all normalization
 * (string → `Inline[]`, header field mapping, `dependsOn` anchoring).
 */

export type GalleyLocale = 'en' | 'de'

export type PackId = 'teaching-de' | 'academic'

export interface GalleyTemplatesConfig {
  /** Active template packs to mount. Omit or empty = mount all packs (`['teaching-de', 'academic']`). */
  packs?: PackId[]
}

export interface PageGeometry {
  paper: 'a4' | 'letter'
  /** Default 'portrait'; 'landscape' emits Typst `flipped: true`. */
  orientation?: 'portrait' | 'landscape'
  /** cm, per side. */
  margin: { top: number; right: number; bottom: number; left: number }
  /** Fit target (e.g. 1 for a one-page worksheet); undefined = unbounded. */
  targetPages?: number
}

/** Structural mirror of `GalleyTemplateBlueprint` (dsh-galley SPEC-01). */
export interface GalleyTemplateBlueprint {
  id: string
  title: string
  description?: string
  /** Print-label locale the packet inherits on open (`de` → `Aufgabe 1`, `Tipp`, `lang: "de"`). */
  locale?: GalleyLocale
  /** Default 'plugin' on host registration. */
  source?: 'builtin' | 'plugin' | 'workspace'
  sheets: {
    id: string
    title: string
    geometry: PageGeometry
    /** Raw starter blocks; normalized by dsh-galley `buildBlock` on open. */
    starterBlocks: Record<string, unknown>[]
  }[]
}

/** A companion preflight check (fail-open; returns GalleyPreflightWarning[]). */
export interface PackPreflight {
  id: string
  /** Structural mirror of `GalleyPreflightCheckFn` (packet shape owned by dsh-galley). */
  check: (packet: Record<string, unknown>, cwd: string) => Record<string, unknown>[]
}

export interface PackDef {
  id: PackId
  title: string
  description: string
  /** Locale every template in the pack sets on its blueprint. */
  locale: GalleyLocale
  templates: GalleyTemplateBlueprint[]
  /** Optional pack-level preflight checks, registered alongside the templates. */
  preflights?: PackPreflight[]
}
