/**
 * dsh-galley-templates — pack registry (HERMETIC; bundled to `lib/packs.mjs`).
 *
 * Pure data + selection logic. Zero `@deepseek-ai/*`, zero native imports —
 * importable from `node --test` without the harness, and the single source of
 * truth the host face (`lib/index.js`) and any external consumer (`./packs`
 * export) share.
 */
import { ACADEMIC } from './academic.ts'
import { TEACHING_DE } from './teachingDe.ts'
import type { GalleyTemplatesConfig, PackDef, PackId } from './types.ts'

export type {
  GalleyLocale,
  GalleyTemplateBlueprint,
  GalleyTemplatesConfig,
  PackDef,
  PackId,
  PackPreflight,
  PageGeometry,
} from './types.ts'

export { ACADEMIC } from './academic.ts'
export { TEACHING_DE } from './teachingDe.ts'

/** All known packs, in canonical order. */
export const PACKS: readonly PackDef[] = [TEACHING_DE, ACADEMIC]

/** All known pack ids, in canonical order (the default mount set). */
export const ALL_PACK_IDS: readonly PackId[] = PACKS.map((p) => p.id)

/**
 * Resolve the active packs from config. Omitted / non-array / empty
 * `config.packs` mounts ALL packs; unknown ids are dropped (logged by the
 * caller, never thrown).
 */
export function resolveActivePacks(config?: GalleyTemplatesConfig): PackDef[] {
  const requested: readonly PackId[] =
    Array.isArray(config?.packs) && config.packs.length > 0 ? config.packs : ALL_PACK_IDS
  const out: PackDef[] = []
  for (const id of requested) {
    const pack = PACKS.find((p) => p.id === id)
    if (pack) out.push(pack)
  }
  return out
}

/** Template ids of the given packs (used by tests & tooling). */
export function templateIdsForPacks(packs: readonly PackDef[]): string[] {
  return packs.flatMap((p) => p.templates.map((t) => t.id))
}
