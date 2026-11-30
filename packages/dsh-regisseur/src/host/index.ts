/**
 * `dsh-regisseur` — Cordis Host Face (`lib/index.js`).
 *
 * Provides `ctx.regisseur`, registers the 3 Studio Gateway & Brief tools with strict root
 * JSON Schemas (`studio_find_tool`, `studio_call_tool`, `studio_brief`), attaches optional
 * Studio peers (`plates`, `fundus`, `almanac`, `galley`), installs `tools.guard` + KV-cache-safe
 * `agent/pre-step` + bounded `agent/turn-stopping`, and serves `/api/regisseur/*`.
 */
import path from 'node:path'
import type {
  Context,
  GuardExecLike,
  ToolsServiceLike,
  WebServerServiceLike,
} from '@deepseek-ai/cordis'
import {
  API_ROUTES,
  Bm25ToolCatalog,
  HousekeeperRegistry,
  PLUGIN,
  RegisseurStore,
  REGISSEUR_PLAN_MODE_DENIED,
  REGISSEUR_REVIEW_MODE_DENIED,
  VERSION,
  checkTailCategoryGuard,
  probeHealth,
  resolveRegisseurConfig,
  validateTailToolArgs,
  type AlmanacServiceLike,
  type BriefPatchInput,
  type FundusServiceLike,
  type GalleyServiceLike,
  type PlatesServiceLike,
  type RegisseurConfig,
  type RegisseurHousekeeperFn,
  type RegisseurLiveActivity,
  type RegisseurLock,
  type RegisseurMetrics,
  type RegisseurMode,
  type RegisseurService,
  type SessionRegisseurRecord,
  type StudioTailToolProvider,
  type StudioToolCategory,
} from '../core/index.ts'
import {
  LiveActivityTracker,
  discoverChatAttachments,
  extractAgentSessionContext,
  formatAttachmentCompassNotice,
  installAgentLifecycleHooks,
  installToolsGuard,
  resolveOrganActivity,
  FILE_HANDLE_RE,
} from './hooks.ts'
import { REGISSEUR_HTTP_ROUTES, createRegisseurHttpHandlers } from './httpDispatch.ts'

export const name = PLUGIN
export const inject: string[] = []

export {
  API_ROUTES,
  FILE_HANDLE_RE,
  PLUGIN,
  REGISSEUR_HTTP_ROUTES,
  VERSION,
  createRegisseurHttpHandlers,
  discoverChatAttachments,
  formatAttachmentCompassNotice,
  probeHealth,
  resolveOrganActivity,
  resolveRegisseurConfig,
}
export type { RegisseurConfig, RegisseurLiveActivity, RegisseurService }

function safeGet<T>(ctx: Context, key: string): T | undefined {
  try {
    const direct = (ctx as Record<string, unknown>)[key] as T | undefined
    if (direct !== undefined) return direct
  } catch {
    /* Cordis proxy trap when service is absent */
  }
  try {
    if (typeof ctx.get === 'function') {
      return ctx.get<T>(key)
    }
  } catch {
    /* ignore */
  }
  return undefined
}

function withOptionalService<T extends object>(
  ctx: Context,
  serviceName: string,
  fn: (innerCtx: Context, svc: T) => void,
): void {
  if (typeof ctx.inject === 'function') {
    ctx.inject([serviceName], (innerCtx) => {
      const svc = safeGet<T>(innerCtx, serviceName)
      if (svc) fn(innerCtx, svc)
    })
  } else {
    const svc = safeGet<T>(ctx, serviceName)
    if (svc) fn(ctx, svc)
  }
}

function renderJson(_args: unknown, value: unknown) {
  return [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value) }]
}

const VALID_CATEGORIES = new Set<string>([
  'all',
  'plates',
  'archive-intake',
  'archive-admin',
  'planning',
  'review',
])

function isValidMode(v: unknown): v is RegisseurMode {
  return v === 'plan' || v === 'build' || v === 'review'
}

function getLogger(ctx: Context) {
  try {
    if (typeof ctx.logger === 'function') return ctx.logger(PLUGIN)
    if (ctx.logger && typeof ctx.logger === 'object') return ctx.logger
  } catch {
    /* ignore */
  }
  return undefined
}

export function apply(ctx: Context, rawConfig?: RegisseurConfig): void {
  try {
    const config = resolveRegisseurConfig(rawConfig)

    const catalog = new Bm25ToolCatalog()
    const housekeepers = new HousekeeperRegistry()
    const activityTracker = new LiveActivityTracker(config.maxSessions * 2)
    const storesByCwd = new Map<string, RegisseurStore>()

    let galleyRef: GalleyServiceLike | undefined
    let fundusRef: FundusServiceLike | undefined
    let platesRef: PlatesServiceLike | undefined

    let findCalls = 0
    let totalFindMs = 0
    let callDispatches = 0
    let schemaRejections = 0
    let guardDenials = 0
    let repairSteers = 0

    const getStoreForCwd = (cwd?: string): RegisseurStore => {
      const resolved = path.resolve(cwd && cwd.trim() ? cwd.trim() : process.cwd())
      let store = storesByCwd.get(resolved)
      if (!store) {
        store = new RegisseurStore(resolved, config)
        if (storesByCwd.size >= 64) {
          const oldest = storesByCwd.keys().next().value
          if (oldest !== undefined) storesByCwd.delete(oldest)
        }
        storesByCwd.set(resolved, store)
      }
      return store
    }

    const getGalley = (): GalleyServiceLike | undefined =>
      galleyRef ?? (typeof ctx.inject !== 'function' ? safeGet<GalleyServiceLike>(ctx, 'galley') : undefined)
    const getFundus = (): FundusServiceLike | undefined =>
      fundusRef ?? (typeof ctx.inject !== 'function' ? safeGet<FundusServiceLike>(ctx, 'fundus') : undefined)
    const getPlates = (): PlatesServiceLike | undefined =>
      platesRef ?? (typeof ctx.inject !== 'function' ? safeGet<PlatesServiceLike>(ctx, 'plates') : undefined)

    // Built-in federated housekeeper: Regisseur session LRU prune
    housekeepers.register('regisseur', (cwd, opts) =>
      getStoreForCwd(cwd).runHousekeeping({ dryRun: opts?.dryRun }),
    )

    const service: RegisseurService = Object.freeze({
      registerTailProvider(id: string, provider: StudioTailToolProvider): () => void {
        return catalog.registerProvider(id, provider)
      },
      registerHousekeeper(id: string, fn: RegisseurHousekeeperFn): () => void {
        return housekeepers.register(id, fn)
      },
      getSessionState(cwd: string | undefined, sessionId: string): SessionRegisseurRecord {
        return getStoreForCwd(cwd).getSession(sessionId)
      },
      getLiveActivity(sessionId: string): RegisseurLiveActivity | null {
        return activityTracker.get(sessionId)
      },
      setSessionMode(
        cwd: string | undefined,
        sessionId: string,
        mode: RegisseurMode,
        lock?: RegisseurLock,
      ): SessionRegisseurRecord {
        return getStoreForCwd(cwd).setMode(sessionId, mode, 'human', lock).session
      },
      sweep(cwd: string, opts?: { dryRun?: boolean }) {
        return housekeepers.sweep(cwd, opts)
      },
      getMetrics(): RegisseurMetrics {
        return {
          findCalls,
          callDispatches,
          schemaRejections,
          guardDenials,
          repairSteers,
          avgFindMs: findCalls > 0 ? Math.round((totalFindMs / findCalls) * 1000) / 1000 : 0,
        }
      },
    })

    if (typeof ctx.provide === 'function') {
      const withdraw = ctx.provide('regisseur', service)
      if (typeof withdraw === 'function') {
        ctx.effect(() => withdraw, 'regisseur: service')
      }
    } else {
      ;(ctx as Record<string, unknown>).regisseur = service
    }

    if (!config.enabled) {
      return
    }

    // ── Attach Optional Studio Peers (`galley`, `plates`, `fundus`, `almanac`) ──

    withOptionalService<GalleyServiceLike>(ctx, 'galley', (innerCtx, galley) => {
      galleyRef = galley
      innerCtx.effect?.(
        () => () => {
          if (galleyRef === galley) galleyRef = undefined
        },
        'regisseur: peer galley',
      )
    })

    withOptionalService<PlatesServiceLike>(ctx, 'plates', (innerCtx, plates) => {
      platesRef = plates
      const disposeTail =
        typeof plates.listTailTools === 'function'
          ? catalog.registerProvider('plates', plates)
          : () => {}
      const disposeSweep =
        typeof plates.getStore === 'function'
          ? housekeepers.register('plates', (cwd, opts) => {
              const store = plates.getStore(cwd)
              return store.runHousekeeping({
                galley: getGalley(),
                dryRun: opts?.dryRun === true,
              })
            })
          : () => {}
      innerCtx.effect?.(
        () => () => {
          disposeSweep()
          disposeTail()
          if (platesRef === plates) platesRef = undefined
        },
        'regisseur: peer plates',
      )
    })

    withOptionalService<FundusServiceLike>(ctx, 'fundus', (innerCtx, fundus) => {
      fundusRef = fundus
      const disposeTail =
        typeof fundus.listTailTools === 'function'
          ? catalog.registerProvider('fundus', fundus)
          : () => {}
      innerCtx.effect?.(
        () => () => {
          disposeTail()
          if (fundusRef === fundus) fundusRef = undefined
        },
        'regisseur: peer fundus',
      )
    })

    withOptionalService<AlmanacServiceLike>(ctx, 'almanac', (innerCtx, almanac) => {
      const disposeTail =
        typeof almanac.listTailTools === 'function'
          ? catalog.registerProvider('almanac', almanac)
          : () => {}
      innerCtx.effect?.(() => disposeTail, 'regisseur: peer almanac')
    })

    // ── Register the 3 Gateway & Brief Tools + Guard on `ctx.tools` ──

    const emitGuardBlocked = (info?: {
      readonly cwd?: string
      readonly sessionId?: string
      readonly code: string
      readonly tool: string
      readonly mode?: string
    }): void => {
      if (!info) return
      try {
        const emit = (ctx as { emit?: (name: string, payload: unknown) => void }).emit
        if (typeof emit === 'function') {
          emit.call(ctx, 'ivory:guard-blocked', {
            cwd: info.cwd || process.cwd(),
            ...(info.sessionId ? { sessionId: info.sessionId } : {}),
            code: info.code,
            tool: info.tool,
            ...(info.mode ? { mode: info.mode } : {}),
          })
        }
      } catch {
        /* morgue guard subscription is best-effort */
      }
    }

    const hooksDeps = {
      config,
      catalog,
      activityTracker,
      getStore: getStoreForCwd,
      getGalley,
      getFundus,
      getPlates,
      onGuardDenial: (info?: {
        readonly cwd?: string
        readonly sessionId?: string
        readonly code: string
        readonly tool: string
        readonly mode?: string
      }) => {
        guardDenials += 1
        emitGuardBlocked(info)
      },
      onRepairSteer: () => {
        repairSteers += 1
      },
    }

    withOptionalService<ToolsServiceLike>(ctx, 'tools', (innerCtx, tools) => {
      installToolsGuard(innerCtx, tools, hooksDeps)

      if (typeof tools.register !== 'function') return

      // 1. `studio_find_tool`
      const disposeFind = tools.register({
        name: 'studio_find_tool',
        description:
          'Search specialized Studio capabilities (SVG timelines/charts/flows/exercises, archive ingestion, course creation, diagnostic tickets via studio_report_issue, editorial journal replay via morgue_audit) via BM25. Pass "*" to list all available tools.',
        parameters: {
          type: 'object',
          additionalProperties: false,
          properties: {
            query: {
              type: 'string',
              description:
                'Keywords (e.g. "timeline", "bar chart", "import mission") or "*" for all',
            },
            category: {
              type: 'string',
              enum: ['all', 'plates', 'archive-intake', 'archive-admin', 'planning', 'review'],
              description: 'Optional capability category filter (default "all")',
            },
            limit: {
              type: 'integer',
              description: 'Max hits 1..15 (default 5)',
            },
          },
          required: ['query'],
        },
        output: { schema: { type: 'object' }, render: renderJson },
        async execute(args: Record<string, unknown>) {
          if (typeof args.query !== 'string') {
            return {
              ok: false,
              code: 'REGISSEUR_INVALID_TOOL_ARGS',
              message: 'Field "query" (string) is required.',
            }
          }
          if (
            args.category !== undefined &&
            (typeof args.category !== 'string' || !VALID_CATEGORIES.has(args.category))
          ) {
            return {
              ok: false,
              code: 'REGISSEUR_INVALID_TOOL_ARGS',
              message:
                'Field "category" must be one of: all, plates, archive-intake, archive-admin, planning, review.',
            }
          }
          const res = catalog.search({
            query: args.query,
            category: args.category as 'all' | StudioToolCategory | undefined,
            limit: typeof args.limit === 'number' ? args.limit : undefined,
          })
          findCalls += 1
          totalFindMs += res.elapsedMs
          return res
        },
      })
      innerCtx.effect(() => disposeFind, 'regisseur: tool studio_find_tool')

      // 2. `studio_call_tool`
      const disposeCall = tools.register({
        name: 'studio_call_tool',
        description:
          'Invoke a Studio tool discovered via studio_find_tool, passing its parameters as a normal JSON object in `args`.',
        parameters: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: {
              type: 'string',
              description:
                'Exact snake_case tool name from studio_find_tool (e.g. "plates_timeline", "fundus_import_mission")',
            },
            args: {
              type: 'object',
              additionalProperties: true,
              description: 'Tool arguments matching its parametersSchema',
            },
            argsJson: {
              type: 'string',
              description: 'Optional JSON-encoded fallback if args object is omitted',
            },
          },
          required: ['name'],
        },
        output: { schema: { type: 'object' }, render: renderJson },
        async execute(args: Record<string, unknown>, exec?: GuardExecLike) {
          const toolName = typeof args.name === 'string' ? args.name.trim() : ''
          if (!toolName) {
            return {
              ok: false,
              code: 'REGISSEUR_INVALID_TOOL_ARGS',
              message: 'Field "name" (non-empty string) is required.',
            }
          }

          const target = catalog.lookup(toolName)
          if (!target) {
            return {
              ok: false,
              code: 'REGISSEUR_UNKNOWN_TAIL_TOOL',
              message: `Unknown Studio tool "${toolName}". Call studio_find_tool("*") to inspect available tools.`,
            }
          }

          const { sessionId, cwd } = extractAgentSessionContext(exec?.agent)
          if (sessionId) {
            const record = getStoreForCwd(cwd).getSession(sessionId)
            const catDenial = checkTailCategoryGuard(record.mode, target.descriptor.category, {
              lockedBy: record.lockedBy,
              briefRev: record.briefRev,
            })
            if (catDenial) {
              const guardCode =
                record.mode === 'plan'
                  ? REGISSEUR_PLAN_MODE_DENIED
                  : REGISSEUR_REVIEW_MODE_DENIED
              guardDenials += 1
              emitGuardBlocked({
                cwd,
                sessionId,
                code: guardCode,
                tool: toolName,
                mode: record.mode,
              })
              return {
                ok: false,
                code: 'REGISSEUR_MODE_DENIED',
                guardCode,
                mode: record.mode,
                lockedBy: record.lockedBy,
                category: target.descriptor.category,
                message: catDenial,
              }
            }
          }

          const validated = validateTailToolArgs(
            target.descriptor.parametersSchema,
            args.args,
            args.argsJson,
          )
          if (!validated.ok) {
            schemaRejections += 1
            return validated
          }

          callDispatches += 1
          if (sessionId) {
            activityTracker.recordStart(sessionId, target.descriptor.name, validated.value)
          }
          try {
            const tailRes = await target.provider.executeTailTool(
              target.descriptor.name,
              validated.value,
              {
                cwd,
                sessionId,
                signal: exec?.signal,
              },
            )
            if (sessionId && tailRes && tailRes.ok !== false) {
              activityTracker.recordResult(
                sessionId,
                target.descriptor.name,
                validated.value,
                tailRes,
              )
            }
            return tailRes
          } catch (err) {
            return {
              ok: false,
              code: 'REGISSEUR_INTERNAL_ERROR',
              message: err instanceof Error ? err.message : String(err),
            }
          }
        },
      })
      innerCtx.effect(() => disposeCall, 'regisseur: tool studio_call_tool')

      // 3. `studio_brief`
      const disposeBrief = tools.register({
        name: 'studio_brief',
        description:
          'Read or update this session’s compaction-proof Studio Brief (goal, audience, constraints, decisions, pinned source/plate IDs, open questions) or shift posture when unlocked.',
        parameters: {
          type: 'object',
          additionalProperties: false,
          properties: {
            op: {
              type: 'string',
              enum: ['read', 'update', 'clear', 'set_mode'],
              description:
                'Operation ("read" | "update" | "clear" | "set_mode"). Optional: defaults to "update" when brief/mode fields are supplied, or "read" when omitted.',
            },
            mode: {
              type: 'string',
              enum: ['plan', 'build', 'review'],
              description: 'Optional posture shift (allowed when not pinned by human)',
            },
            goal: { type: 'string', description: 'Concise authoring goal' },
            audience: { type: 'string', description: 'Target audience / grade level' },
            constraints: {
              type: 'array',
              items: { type: 'string' },
              description: 'Active craft or page-budget constraints',
            },
            decisions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Agreed structural or didactic decisions',
            },
            pinnedRefs: {
              type: 'array',
              items: { type: 'string' },
              description: 'Pinned Fundus pas-*/src-* or Plate plt-* IDs',
            },
            openQuestions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Open questions awaiting clarification',
            },
          },
          required: [],
        },
        output: { schema: { type: 'object' }, render: renderJson },
        async execute(args: Record<string, unknown>, exec?: GuardExecLike) {
          let op: string
          if (args.op === undefined) {
            const hasBriefField =
              args.goal !== undefined ||
              args.audience !== undefined ||
              args.constraints !== undefined ||
              args.decisions !== undefined ||
              args.pinnedRefs !== undefined ||
              args.openQuestions !== undefined
            if (hasBriefField) {
              op = 'update'
            } else if (args.mode !== undefined) {
              op = 'set_mode'
            } else {
              op = 'read'
            }
          } else {
            op = typeof args.op === 'string' ? args.op : ''
          }
          const { sessionId, cwd } = extractAgentSessionContext(exec?.agent)
          const sid = sessionId ?? 'default'
          const store = getStoreForCwd(cwd)

          if (op === 'read') {
            return {
              ok: true,
              op: 'read',
              session: store.getSession(sid),
            }
          }

          if (op === 'set_mode') {
            if (!isValidMode(args.mode)) {
              return {
                ok: false,
                code: 'REGISSEUR_INVALID_MODE',
                message: 'op="set_mode" requires mode ("plan" | "build" | "review").',
              }
            }
            const res = store.setMode(sid, args.mode, 'agent')
            if (!res.ok) {
              return {
                ok: false,
                code: res.code,
                mode: res.mode,
                lockedBy: res.lockedBy,
                message: res.message,
                session: res.session,
              }
            }
            return {
              ok: true,
              op: 'set_mode',
              mode: res.mode,
              lockedBy: res.lockedBy,
              session: res.session,
            }
          }

          if (op === 'update') {
            if (args.mode !== undefined) {
              if (!isValidMode(args.mode)) {
                return {
                  ok: false,
                  code: 'REGISSEUR_INVALID_MODE',
                  message: 'Field "mode" must be "plan", "build", or "review".',
                }
              }
              const modeRes = store.setMode(sid, args.mode, 'agent')
              if (!modeRes.ok) {
                return {
                  ok: false,
                  code: modeRes.code,
                  mode: modeRes.mode,
                  lockedBy: modeRes.lockedBy,
                  message: modeRes.message,
                  session: modeRes.session,
                }
              }
            }

            const patch: BriefPatchInput = {
              ...(typeof args.goal === 'string' ? { goal: args.goal } : {}),
              ...(typeof args.audience === 'string' ? { audience: args.audience } : {}),
              ...(Array.isArray(args.constraints)
                ? { constraints: args.constraints.filter((x): x is string => typeof x === 'string') }
                : {}),
              ...(Array.isArray(args.decisions)
                ? { decisions: args.decisions.filter((x): x is string => typeof x === 'string') }
                : {}),
              ...(Array.isArray(args.pinnedRefs)
                ? { pinnedRefs: args.pinnedRefs.filter((x): x is string => typeof x === 'string') }
                : {}),
              ...(Array.isArray(args.openQuestions)
                ? {
                    openQuestions: args.openQuestions.filter(
                      (x): x is string => typeof x === 'string',
                    ),
                  }
                : {}),
            }

            const updated = store.updateBrief(sid, patch)
            return {
              ok: true,
              op: 'update',
              changed: updated.changed,
              session: updated.session,
            }
          }

          if (op === 'clear') {
            if (args.mode !== undefined) {
              if (!isValidMode(args.mode)) {
                return {
                  ok: false,
                  code: 'REGISSEUR_INVALID_MODE',
                  message: 'Field "mode" must be "plan", "build", or "review".',
                }
              }
              const modeRes = store.setMode(sid, args.mode, 'agent')
              if (!modeRes.ok) {
                return {
                  ok: false,
                  code: modeRes.code,
                  mode: modeRes.mode,
                  lockedBy: modeRes.lockedBy,
                  message: modeRes.message,
                  session: modeRes.session,
                }
              }
            }
            const cleared = store.clearBrief(sid)
            return {
              ok: true,
              op: 'clear',
              changed: cleared.changed,
              session: cleared.session,
            }
          }

          return {
            ok: false,
            code: 'REGISSEUR_INVALID_BRIEF_OP',
            message: 'Field "op" must be one of: read, update, clear, set_mode.',
          }
        },
      })
      innerCtx.effect(() => disposeBrief, 'regisseur: tool studio_brief')
    })

    // ── Install `agent/pre-step`, `tools/result` & `agent/turn-stopping` Hooks ──

    const disposeHooks = installAgentLifecycleHooks(ctx, hooksDeps)
    ctx.effect(() => disposeHooks, 'regisseur: lifecycle hooks')

    // ── Register `/api/regisseur/{health,state,mode,sweep,metrics}` on `ctx.webServer` ──

    const httpHandlers = createRegisseurHttpHandlers({
      service,
      getTailToolCount: () => catalog.countTools(),
      getProviders: () => catalog.listProviderIds(),
    })

    withOptionalService<WebServerServiceLike>(ctx, 'webServer', (innerCtx, webServer) => {
      if (typeof webServer.register !== 'function') return
      const routeMap: ReadonlyArray<{
        path: string
        handler: typeof httpHandlers.handleHealth
      }> = [
        { path: API_ROUTES.HEALTH, handler: httpHandlers.handleHealth },
        { path: API_ROUTES.STATE, handler: httpHandlers.handleState },
        { path: API_ROUTES.MODE, handler: httpHandlers.handleMode },
        { path: API_ROUTES.SWEEP, handler: httpHandlers.handleSweep },
        { path: API_ROUTES.METRICS, handler: httpHandlers.handleMetrics },
      ]

      for (const route of routeMap) {
        const unregister = webServer.register({
          kind: 'exact',
          path: route.path,
          handler: (req, res) => {
            void route.handler(req, res)
          },
        })
        innerCtx.effect(() => unregister, `regisseur: route ${route.path}`)
      }
    })

    getLogger(ctx)?.debug?.('%s@%s mounted', PLUGIN, VERSION)
  } catch (err) {
    getLogger(ctx)?.error?.('regisseur apply failed: %s', err instanceof Error ? err.stack ?? err.message : String(err))
  }
}
