/**
 * `dsh-ivory-shell` — Cordis host plugin entry (`lib/index.js`).
 *
 * Responsibilities:
 * 1. Startup `CourseStore <-> ctx.workspaceRegistry` sync (+ cold-start `general` seed).
 * 2. Companion brick service `ctx.provide('ivoryShell', ...)` (`dsh-fundus`, `dsh-almanac`, templates).
 * 3. `/api/ivory-shell/{status,courses,desk,select-packet}` HTTP route registration with `ctx.effect` teardown.
 */
import path from 'node:path'
import type { Context, WebServerServiceLike } from '@deepseek-ai/cordis'
import { spawn } from 'node:child_process'
import {
  API_ROUTES,
  CourseStore,
  PLUGIN,
  VERSION,
  createIvoryTailToolProvider,
  isSafeRelativeApiEndpoint,
  probeHealth,
  resolveIvoryShellConfig,
  type CompanionShelfItem,
  type CourseRecord,
  type GalleyServiceLike,
  type IvoryShellConfig,
  type IvoryShellService,
  type RegisseurServiceLike,
  type StarterTaskCard,
  type StudioLeafDescriptor,
  type WorkspaceEntityLike,
  type WorkspaceRegistryLike,
} from '../core/index.ts'
import { createIvoryRouteHandlers } from './httpDispatch.ts'

function defaultOpenDirectoryOnOs(targetDir: string): void {
  const cmd =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'explorer.exe'
        : 'xdg-open'
  const child = spawn(cmd, [targetDir], { detached: true, stdio: 'ignore' })
  child.on('error', () => {
    /* non-fatal in headless environments */
  })
  child.unref()
}

export const name = PLUGIN
export const inject: string[] = []

export {
  PLUGIN,
  VERSION,
  API_ROUTES,
  probeHealth,
  resolveIvoryShellConfig,
  CourseStore,
  createIvoryRouteHandlers,
}
export type { IvoryShellConfig, IvoryShellService }

async function syncCourseIntoRegistry(
  registry: WorkspaceRegistryLike,
  course: CourseRecord,
): Promise<WorkspaceEntityLike> {
  const normalizedPath = path.resolve(course.path)
  let existing: WorkspaceEntityLike | undefined

  if (typeof registry.resolveByPath === 'function') {
    existing = await registry.resolveByPath(normalizedPath)
  }
  if (!existing) {
    existing = registry.list().find((ws) => path.resolve(ws.path) === normalizedPath)
  }

  if (!existing) {
    existing = await registry.create(normalizedPath, course.title)
  }

  // Upgrade raw slug title to `.ivory-course.json` human title when unambiguous
  if (
    existing.title !== course.title &&
    existing.title === course.slug &&
    typeof existing.setTitle === 'function'
  ) {
    const titleTaken = registry
      .list()
      .some((ws) => ws.id !== existing!.id && ws.title === course.title)
    if (!titleTaken) {
      await existing.setTitle(course.title)
    }
  }

  return existing
}

export function apply(ctx: Context, rawConfig?: IvoryShellConfig): void {
  const config = resolveIvoryShellConfig(rawConfig)
  const courseStore = new CourseStore(config.coursesRoot)

  const shelfItems = new Map<string, CompanionShelfItem>()
  const starterCards = new Map<string, StarterTaskCard>()
  const registeredLeaves = new Map<string, StudioLeafDescriptor>()

  let galleyRef: GalleyServiceLike | undefined
  let workspaceRegistryRef: WorkspaceRegistryLike | undefined
  let syncChain: Promise<void> = Promise.resolve()

  const safeGet = <T>(c: Context, key: string): T | undefined => {
    try {
      if (typeof c.get === 'function') return c.get<T>(key)
      return (c as Record<string, unknown>)[key] as T | undefined
    } catch {
      return undefined
    }
  }

  const getGalley = (): GalleyServiceLike | undefined =>
    galleyRef ?? safeGet<GalleyServiceLike>(ctx, 'galley')

  const getWorkspaceRegistry = (): WorkspaceRegistryLike | undefined =>
    workspaceRegistryRef ?? safeGet<WorkspaceRegistryLike>(ctx, 'workspaceRegistry')

  const enqueueSync = <T>(task: () => Promise<T>): Promise<T> => {
    const next = syncChain.then(task, task)
    syncChain = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }

  const syncedRegistries = new WeakSet<object>()
  const triggerStartupSync = (registry?: WorkspaceRegistryLike): void => {
    if (registry && syncedRegistries.has(registry)) return
    if (registry) syncedRegistries.add(registry)

    void enqueueSync(async () => {
      let courses = courseStore.listCourses()
      const registryEmpty = !registry || registry.list().length === 0

      if (config.autoSeedGeneralCourse && courses.length === 0 && registryEmpty) {
        const seeded = courseStore.ensureCourse({ title: 'General', slug: 'general' })
        courses = [seeded.course]
      }

      if (registry) {
        // Register oldest-to-newest so newest Course keeps most recent workspace ordering
        const chronological = [...courses].reverse()
        for (const course of chronological) {
          await syncCourseIntoRegistry(registry, course)
        }
      }
    }).catch((err) => {
      ctx.logger?.(PLUGIN)?.warn?.('startup course sync failed: %o', err)
    })
  }

  const ensureCourseAndSync = async (input: {
    title: string
    slug?: string
  }): Promise<{ course: CourseRecord; workspaceId?: string; created: boolean }> => {
    return enqueueSync(async () => {
      const { course, created } = courseStore.ensureCourse(input)
      const registry = getWorkspaceRegistry()
      if (!registry) {
        return { course, created }
      }
      const ws = await syncCourseIntoRegistry(registry, course)
      return { course, workspaceId: ws.id, created }
    })
  }

  // 1. Optional peer attachment: `galley`
  if (typeof ctx.inject === 'function') {
    ctx.inject(['galley'], (gCtx) => {
      const g = safeGet<GalleyServiceLike>(gCtx, 'galley')
      if (!g) return
      galleyRef = g
      gCtx.effect?.(
        () => () => {
          if (galleyRef === g) galleyRef = undefined
        },
        'ivory-shell: galley ref',
      )
    })
  }

  // 2. Optional peer attachment: `workspaceRegistry` + cold-start Course sync
  let registrySyncedViaInject = false
  if (typeof ctx.inject === 'function') {
    ctx.inject(['workspaceRegistry'], (wCtx) => {
      const reg = safeGet<WorkspaceRegistryLike>(wCtx, 'workspaceRegistry')
      if (!reg) return
      workspaceRegistryRef = reg
      registrySyncedViaInject = true
      wCtx.effect?.(
        () => () => {
          if (workspaceRegistryRef === reg) workspaceRegistryRef = undefined
        },
        'ivory-shell: workspaceRegistry ref',
      )
      triggerStartupSync(reg)
    })
  }
  const directRegistry = safeGet<WorkspaceRegistryLike>(ctx, 'workspaceRegistry')
  if (directRegistry && !registrySyncedViaInject) {
    workspaceRegistryRef = directRegistry
    triggerStartupSync(directRegistry)
  } else if (!directRegistry && !registrySyncedViaInject && config.autoSeedGeneralCourse) {
    // Headless / test run without workspaceRegistry: still honor autoSeedGeneralCourse on disk
    triggerStartupSync(undefined)
  }

  // 3. Provide `ctx.ivoryShell` service for companion organs
  const service: IvoryShellService = Object.freeze({
    getCoursesRoot: () => courseStore.coursesRoot,
    listCourses: () => courseStore.listCourses(),
    ensureCourse: (input: { title: string; slug?: string }) => ensureCourseAndSync(input),
    registerShelfItem(item: CompanionShelfItem): () => void {
      shelfItems.set(item.id, item)
      return () => {
        if (shelfItems.get(item.id) === item) {
          shelfItems.delete(item.id)
        }
      }
    },
    registerTaskCard(card: StarterTaskCard): () => void {
      starterCards.set(card.id, card)
      return () => {
        if (starterCards.get(card.id) === card) {
          starterCards.delete(card.id)
        }
      }
    },
    registerLeaf(descriptor: StudioLeafDescriptor): () => void {
      if (
        !descriptor ||
        typeof descriptor.id !== 'string' ||
        descriptor.id.trim().length === 0 ||
        !isSafeRelativeApiEndpoint(descriptor.healthEndpoint) ||
        (descriptor.control && !isSafeRelativeApiEndpoint(descriptor.control.endpoint))
      ) {
        return () => {}
      }
      registeredLeaves.set(descriptor.id, descriptor)
      return () => {
        if (registeredLeaves.get(descriptor.id) === descriptor) {
          registeredLeaves.delete(descriptor.id)
        }
      }
    },
  })

  if (typeof ctx.provide === 'function') {
    const withdraw = ctx.provide('ivoryShell', service)
    if (typeof withdraw === 'function') {
      ctx.effect(() => withdraw, 'ivory-shell: service')
    }
  } else {
    ;(ctx as Record<string, unknown>).ivoryShell = service
  }

  // 4. Optional inward attachment: `regisseur` Studio Tail Tools (never hard-crash if absent)
  const getOrganStatus = (): Record<string, unknown> => ({
    galleyMounted: Boolean(getGalley()),
    workspaceRegistryMounted: Boolean(getWorkspaceRegistry()),
    coursesRoot: courseStore.coursesRoot,
    courseCount: courseStore.listCourses().length,
  })

  const tailProvider = createIvoryTailToolProvider({
    ensureCourseAndSync,
    getCoursesRoot: () => courseStore.coursesRoot,
    resolveActiveCourse: (cwd) => courseStore.resolveCourseByCwd(cwd),
    getOrganStatus,
    openDirFn: defaultOpenDirectoryOnOs,
    dshHome: () => process.env.DSH_HOME,
  })

  const attachRegisseur = (targetCtx: Context, regisseur: RegisseurServiceLike | undefined): void => {
    if (!regisseur || typeof regisseur.registerTailProvider !== 'function') return
    try {
      const dispose = regisseur.registerTailProvider('ivory-shell', tailProvider)
      targetCtx.effect?.(
        () => (typeof dispose === 'function' ? dispose : () => {}),
        'ivory-shell: regisseur tail tools',
      )
    } catch (err) {
      try {
        targetCtx.logger?.(PLUGIN)?.warn?.(
          'ivory-shell: failed to register tail tools on regisseur: %o',
          err,
        )
      } catch {
        /* never throw from logger */
      }
    }
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['regisseur'], (rCtx) => {
      attachRegisseur(rCtx, safeGet<RegisseurServiceLike>(rCtx, 'regisseur'))
    })
  } else {
    attachRegisseur(ctx, safeGet<RegisseurServiceLike>(ctx, 'regisseur'))
  }

  // 5. Register HTTP API routes on `ctx.webServer` (with proper `ctx.effect(() => unregister)` teardown)
  if (!config.enabled) {
    return
  }

  const handlers = createIvoryRouteHandlers({
    brandTitle: config.brandTitle,
    courseStore,
    getGalley,
    getWorkspaceRegistry,
    getShelfItems: () => [...shelfItems.values()],
    getStarterCards: () => [...starterCards.values()],
    getRegisteredLeaves: () => [...registeredLeaves.values()],
    ensureCourseAndSync,
    waitForReady: () => syncChain,
    openDirFn: defaultOpenDirectoryOnOs,
    getOrganStatus,
    getDshHome: () => process.env.DSH_HOME,
  })

  const mountedServers = new WeakSet<object>()
  const mountRoutes = (targetCtx: Context, webServer: WebServerServiceLike | undefined): void => {
    if (!webServer || typeof webServer.register !== 'function') return
    if (mountedServers.has(webServer)) return
    mountedServers.add(webServer)

    const routes: ReadonlyArray<{ path: string; handler: typeof handlers.handleStatus }> = [
      { path: API_ROUTES.STATUS, handler: handlers.handleStatus },
      { path: API_ROUTES.COURSES, handler: handlers.handleCourses },
      { path: API_ROUTES.DESK, handler: handlers.handleDesk },
      { path: API_ROUTES.SELECT_PACKET, handler: handlers.handleSelectPacket },
      { path: API_ROUTES.REVEAL, handler: handlers.handleReveal },
      { path: API_ROUTES.REPORT_ISSUE, handler: handlers.handleReportIssue },
      { path: API_ROUTES.LEAVES, handler: handlers.handleLeaves },
    ]

    for (const route of routes) {
      const unregister = webServer.register({
        kind: 'exact',
        path: route.path,
        handler: (req, res) => {
          void route.handler(req, res)
        },
      })
      targetCtx.effect(() => unregister, `ivory-shell: route ${route.path}`)
    }
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], (webCtx) => {
      mountRoutes(webCtx, safeGet<WebServerServiceLike>(webCtx, 'webServer'))
    })
  }
  const directWebServer = safeGet<WebServerServiceLike>(ctx, 'webServer')
  if (directWebServer) {
    mountRoutes(ctx, directWebServer)
  }

  try {
    ctx.logger?.(PLUGIN)?.debug?.('%s@%s mounted (coursesRoot=%s)', PLUGIN, VERSION, config.coursesRoot)
  } catch {
    /* never throw from logger */
  }
}
