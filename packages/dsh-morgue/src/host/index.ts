/**
 * `dsh-morgue` — Cordis Host Face (`lib/index.js`).
 *
 * Strictly headless Compliance & Redux-Replay Organ (`v0.1.0`):
 * - Provides `ctx.morgue` (`record`, `verifyChain`, `replay`, `issueCertificate`).
 * - Registers `morgue_audit` inward on `ctx.regisseur.registerTailProvider('morgue', ...)`
 *   (`category: 'review'`, `0` Prime-tool token cost at rest).
 * - Passively observes `'tools/result'`, `'ivory:attachment-admitted'`, `'ivory:galley-action'`,
 *   and `'ivory:guard-blocked'` (`{ global: true }`, `0` prompt tokens, `0` KV-cache impact).
 * - Serves read-only `/api/morgue/{health,replay,certificate}` on `ctx.webServer`.
 */
import { resolve } from 'node:path'
import type { Context, WebServerServiceLike } from '@deepseek-ai/cordis'
import { createObserverErrorTracker, safeGet, withOptionalService } from 'the-ivory-tower/host-kit'
import {
  API_ROUTES,
  PLUGIN,
  VERSION,
  probeHealth,
  type MorgueServiceLike,
} from '../core/index.ts'
import { createMorgueHttpHandlers } from './httpDispatch.ts'
import {
  installMorgueObservers,
  type ObserverFundusPeer,
  type ObserverGalleyPeer,
} from './observers.ts'
import { createMorgueService, MORGUE_AUDIT_SCHEMA } from './service.ts'

export const name = PLUGIN
export const inject: string[] = []
export {
  API_ROUTES,
  MORGUE_AUDIT_SCHEMA,
  PLUGIN,
  VERSION,
  createMorgueHttpHandlers,
  createMorgueService,
  installMorgueObservers,
  probeHealth,
}
export type { MorgueServiceLike }

interface RegisseurPeerLike {
  registerTailProvider?(id: string, provider: MorgueServiceLike): () => void
}

interface IvoryShellPeerLike {
  getCoursesRoot?(): string
  listCourses?(): ReadonlyArray<{ readonly path: string }>
}

interface WorkspaceRegistryPeerLike {
  list?(): ReadonlyArray<{ readonly path?: string; readonly cwd?: string }>
}

export function apply(
  ctx: Context,
  rawConfig?: { readonly enabled?: boolean; readonly modeFilePath?: string | null },
): void {
  try {
    const effectiveConfig = rawConfig ?? safeGet<{ readonly enabled?: boolean; readonly modeFilePath?: string | null }>(ctx, 'config')
    let galleyRef: ObserverGalleyPeer | undefined
    let fundusRef: ObserverFundusPeer | undefined
    let ivoryShellRef: IvoryShellPeerLike | undefined
    let workspaceRegistryRef: WorkspaceRegistryPeerLike | undefined
    const observedCwds = new Set<string>()

    const noteObservedCwd = (rawCwd: string): void => {
      if (!rawCwd || !rawCwd.trim()) return
      const clean = resolve(rawCwd.trim())
      if (observedCwds.size >= 128 && !observedCwds.has(clean)) {
        const oldest = observedCwds.values().next().value
        if (oldest !== undefined) observedCwds.delete(oldest)
      }
      observedCwds.add(clean)
    }

    const getGalley = (): ObserverGalleyPeer | undefined =>
      galleyRef ?? safeGet<ObserverGalleyPeer>(ctx, 'galley')
    const getFundus = (): ObserverFundusPeer | undefined =>
      fundusRef ?? safeGet<ObserverFundusPeer>(ctx, 'fundus')

    const service = createMorgueService({
      getGalley,
      noteObservedCwd,
      ...(typeof effectiveConfig?.enabled === 'boolean'
        ? { initialEnabled: effectiveConfig.enabled }
        : {}),
      ...(effectiveConfig?.modeFilePath !== undefined
        ? { modeFilePath: effectiveConfig.modeFilePath }
        : typeof effectiveConfig?.enabled === 'boolean'
          ? { modeFilePath: null }
          : {}),
      onError: (msg) => {
        ctx.logger?.(PLUGIN)?.warn?.('morgue ledger warning: %s', msg)
      },
    })

    // 1. Provide `ctx.morgue` service
    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('morgue', service)
      if (typeof withdraw === 'function') {
        ctx.effect(() => withdraw, 'morgue: service')
      }
    } else {
      ;(ctx as Record<string, unknown>).morgue = service
    }

    // 2. Attach optional Studio peers (`galley`, `fundus`, `regisseur`, `ivoryShell`, `workspaceRegistry`)
    withOptionalService<ObserverGalleyPeer>(ctx, 'galley', (innerCtx, galley) => {
      galleyRef = galley
      innerCtx.effect(() => () => {
        if (galleyRef === galley) galleyRef = undefined
      }, 'morgue: peer galley')
    })

    withOptionalService<ObserverFundusPeer>(ctx, 'fundus', (innerCtx, fundus) => {
      fundusRef = fundus
      innerCtx.effect(() => () => {
        if (fundusRef === fundus) fundusRef = undefined
      }, 'morgue: peer fundus')
    })

    withOptionalService<IvoryShellPeerLike>(ctx, 'ivoryShell', (innerCtx, shell) => {
      ivoryShellRef = shell
      innerCtx.effect(() => () => {
        if (ivoryShellRef === shell) ivoryShellRef = undefined
      }, 'morgue: peer ivoryShell')
    })

    withOptionalService<WorkspaceRegistryPeerLike>(ctx, 'workspaceRegistry', (innerCtx, reg) => {
      workspaceRegistryRef = reg
      innerCtx.effect(() => () => {
        if (workspaceRegistryRef === reg) workspaceRegistryRef = undefined
      }, 'morgue: peer workspaceRegistry')
    })

    withOptionalService<RegisseurPeerLike>(ctx, 'regisseur', (innerCtx, regisseur) => {
      if (typeof regisseur.registerTailProvider !== 'function') return
      const disposeTail = regisseur.registerTailProvider('morgue', service)
      innerCtx.effect(() => disposeTail, 'morgue: tail tool morgue_audit')
    })

    const observerErrors = createObserverErrorTracker(ctx, PLUGIN)

    // 3. Install passive global event observers (`0` prompt tokens)
    const disposeObservers = installMorgueObservers(ctx, {
      service,
      getGalley,
      getFundus,
      noteObservedCwd,
      onObserverError: (site, err) => observerErrors.record(site, err),
    })
    ctx.effect(() => disposeObservers, 'morgue: passive observers')

    // 4. Register read-only HTTP routes on `ctx.webServer`
    const getAllowedRoots = (): readonly string[] => {
      const roots = new Set<string>()
      const envCourses = process.env.IVORY_COURSES_ROOT?.trim()
      if (envCourses) roots.add(resolve(envCourses))
      try {
        const shellRoot = ivoryShellRef?.getCoursesRoot?.()
        if (shellRoot) roots.add(resolve(shellRoot))
        for (const c of ivoryShellRef?.listCourses?.() ?? []) {
          if (c?.path) roots.add(resolve(c.path))
        }
      } catch {
        /* ignore */
      }
      try {
        for (const ws of workspaceRegistryRef?.list?.() ?? []) {
          const p = ws?.path ?? ws?.cwd
          if (p) roots.add(resolve(p))
        }
      } catch {
        /* ignore */
      }
      for (const c of observedCwds) roots.add(c)
      roots.add(resolve(process.cwd()))
      return [...roots]
    }

    const http = createMorgueHttpHandlers({
      service,
      getAllowedRoots,
      getObserverHealth: () => observerErrors.snapshot(),
    })

    withOptionalService<WebServerServiceLike>(ctx, 'webServer', (innerCtx, webServer) => {
      if (typeof webServer.register !== 'function') return
      const uHealth = webServer.register({
        kind: 'exact',
        path: API_ROUTES.HEALTH,
        handler: http.handleHealth,
      })
      innerCtx.effect(() => uHealth, 'morgue: route /api/morgue/health')

      const uReplay = webServer.register({
        kind: 'exact',
        path: API_ROUTES.REPLAY,
        handler: http.handleReplay,
      })
      innerCtx.effect(() => uReplay, 'morgue: route /api/morgue/replay')

      const uCert = webServer.register({
        kind: 'exact',
        path: API_ROUTES.CERTIFICATE,
        handler: http.handleCertificate,
      })
      innerCtx.effect(() => uCert, 'morgue: route /api/morgue/certificate')

      const uMode = webServer.register({
        kind: 'exact',
        path: API_ROUTES.MODE,
        handler: http.handleMode,
      })
      innerCtx.effect(() => uMode, 'morgue: route /api/morgue/mode')
    })

    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch (err) {
    ctx.logger?.(PLUGIN)?.error?.(
      'morgue apply failed: %s',
      err instanceof Error ? err.message : String(err),
    )
  }
}
