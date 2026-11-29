/**
 * dsh-galley-templates — host half.
 *
 * Companion leaf for `dsh-galley`: mounts curated template & preflight packs
 * onto the `ctx.galley` Cordis service so the `dsh-galley` core stays strictly
 * domain-neutral. The packs themselves are data (see `../packs`, bundled to
 * `lib/packs.mjs`); this file only wires config → registration.
 *
 * Contract (sibling pattern, dsh-web-discovery / dsh-web-missions):
 * - `inject: ['galley']` — `apply` runs once the `ctx.galley` service exists.
 * - `config.packs` selects profile packs (`'teaching-de'` | `'academic'`);
 *   omitted / non-array / empty mounts ALL packs.
 * - Every returned disposer (one per template + preflight) is collected and
 *   undone by a single `ctx.effect` disposer.
 * - `apply` must NEVER throw — registration degrades to a logged warning.
 */
import type { Context } from '@deepseek-ai/cordis'
import { ALL_PACK_IDS, resolveActivePacks } from '../packs/index.ts'
import type {
  GalleyLocale,
  GalleyTemplateBlueprint,
  GalleyTemplatesConfig,
  PackId,
  PackPreflight,
  PageGeometry,
} from '../packs/index.ts'

export const name = 'dsh-galley-templates'
export const inject = ['galley']

export type {
  GalleyLocale,
  GalleyTemplateBlueprint,
  GalleyTemplatesConfig,
  PackId,
  PackPreflight,
  PageGeometry,
} from '../packs/index.ts'

export const PACK_IDS: readonly PackId[] = ALL_PACK_IDS

/**
 * The slice of the `dsh-galley` `ctx.galley` Cordis service this companion
 * drives. Structural mirror of `GalleyServiceRegistry` (dsh-galley
 * `src/host/service.ts`); dsh-galley owns the authoritative shape.
 */
interface GalleyServiceFace {
  registerTemplate(blueprint: GalleyTemplateBlueprint): () => void
  registerPreflight(id: string, check: PackPreflight['check']): () => void
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function apply(ctx: Context, config?: GalleyTemplatesConfig): void {
  try {
    // Resolve active packs: omitted / non-array / empty `config.packs` = ALL packs.
    const activePacks: readonly PackId[] =
      Array.isArray(config?.packs) && config.packs.length > 0 ? config.packs : ALL_PACK_IDS
    const packs = resolveActivePacks({ packs: [...activePacks] })

    const galley = ctx.galley as GalleyServiceFace | undefined
    if (!galley || typeof galley.registerTemplate !== 'function') {
      ctx.logger?.(name)?.warn?.('ctx.galley service missing — packs not mounted (dsh-galley absent?)')
      return
    }

    const disposers: (() => void)[] = []
    for (const pack of packs) {
      for (const blueprint of pack.templates) {
        disposers.push(galley.registerTemplate(blueprint))
      }
      for (const preflight of pack.preflights ?? []) {
        disposers.push(galley.registerPreflight(preflight.id, preflight.check))
      }
    }
    for (const id of activePacks) {
      if (!packs.some((p) => p.id === id)) {
        ctx.logger?.(name)?.warn?.(`unknown pack '${String(id)}' skipped`)
      }
    }

    // Cordis `ctx.effect(setup)`: `setup()` executes synchronously on mount and
    // its RETURN VALUE is the teardown disposer (returning void + calling dispose()
    // inside the outer body would immediately unmount every template on boot!).
    ctx.effect(
      () => () => {
        for (const dispose of disposers) {
          dispose()
        }
      },
      'galley-templates: packs',
    )
  } catch (error) {
    ctx.logger?.(name)?.warn?.('pack mounting failed: %s', errorMessage(error))
  }
}
