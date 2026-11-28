/**
 * dsh-plates — Cordis host face.
 * Provides ctx.plates (StudioTailToolProvider), galley preflight, ivoryShell shelf, HTTP routes.
 */
import type { Context } from '@deepseek-ai/cordis'
import {
  PLUGIN,
  VERSION,
  probeHealth,
  createPlatesService,
  type PlatesService,
  type GalleyServiceLike,
  type IvoryShellServiceLike,
} from '../core/index.ts'
import { createPlatesHttpHandler, PLATES_HTTP_ROUTES } from './httpDispatch.ts'

export const name = PLUGIN
export const inject: string[] = []
export { PLUGIN, VERSION, probeHealth, createPlatesService }
export { createPlatesHttpHandler, PLATES_HTTP_ROUTES }

function safeGet<T>(ctx: Context, key: string): T | undefined {
  try {
    if (typeof ctx.get === 'function') return ctx.get(key) as T
  } catch {
    /* Cordis proxy trap */
  }
  return undefined
}

export function apply(ctx: Context): void {
  try {
    let galleyRef: GalleyServiceLike | undefined
    let ivoryRef: IvoryShellServiceLike | undefined
    let shelfDispose: (() => void) | undefined
    let lastBadge: string | number | undefined

    const plates: PlatesService = createPlatesService({
      getGalley: () => galleyRef ?? safeGet<GalleyServiceLike>(ctx, 'galley'),
      onMutate: (cwd) => refreshShelfBadge(cwd),
    })

    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('plates', plates)
      if (typeof withdraw === 'function') ctx.effect(() => withdraw, 'plates: service')
    } else {
      ;(ctx as Record<string, unknown>).plates = plates
    }

    const refreshShelfBadge = (cwd?: string) => {
      if (!ivoryRef) return
      const store = plates.getStore(cwd)
      const count = store.list().length
      const badge = count > 0 ? count : undefined
      if (badge === lastBadge && shelfDispose) return
      lastBadge = badge
      shelfDispose?.()
      shelfDispose = ivoryRef.registerShelfItem({
        id: 'plates-board',
        section: 'custom',
        label: { en: 'Plates & Figures', de: 'Bildtafeln & Grafiken' },
        ...(badge !== undefined ? { badge } : {}),
        rightTabKind: 'plates',
      })
    }

    ctx.inject(['galley'], (inner) => {
      try {
        galleyRef = inner.galley as GalleyServiceLike | undefined
        if (!galleyRef?.registerPreflight) return
        const disposePreflight = galleyRef.registerPreflight('plates-layout', (packet, cwd) =>
          plates.checkPlatesLayout(packet, cwd),
        )
        const disposeResolver =
          typeof galleyRef.registerAssetResolver === 'function'
            ? galleyRef.registerAssetResolver('plt-', async (assetOrRefId, rCtx) => {
                if (!galleyRef) return null
                const store = plates.getStore(rCtx.cwd)
                return store.stageToGalley(assetOrRefId, {
                  packetId: rCtx.packetId,
                  sessionId: rCtx.sessionId,
                  galley: galleyRef,
                })
              })
            : undefined
        inner.effect(
          () => () => {
            disposeResolver?.()
            disposePreflight()
            galleyRef = undefined
          },
          'plates: galley preflight & asset resolver',
        )
      } catch {
        /* optional peer */
      }
    })

    ctx.inject(['ivoryShell'], (inner) => {
      try {
        ivoryRef = inner.ivoryShell as IvoryShellServiceLike | undefined
        if (!ivoryRef?.registerShelfItem) return
        refreshShelfBadge()
        inner.effect(
          () => () => {
            shelfDispose?.()
            shelfDispose = undefined
          },
          'plates: ivoryShell shelf',
        )
      } catch {
        /* optional peer */
      }
    })

    ctx.inject(['webServer'], (inner) => {
      try {
        const webServer = inner.webServer
        if (!webServer?.register) return
        const handler = createPlatesHttpHandler({
          plates,
          getGalley: () => galleyRef ?? safeGet<GalleyServiceLike>(ctx, 'galley'),
          onBadgeRefresh: refreshShelfBadge,
        })
        for (const path of PLATES_HTTP_ROUTES) {
          const unregister = webServer.register({
            kind: 'exact',
            path,
            handler,
          })
          inner.effect(() => unregister, `plates: ${path}`)
        }
      } catch {
        /* optional peer */
      }
    })

    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch {
    /* never throw from apply */
  }
}
