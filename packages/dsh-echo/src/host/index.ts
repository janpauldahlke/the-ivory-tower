/**
 * `dsh-echo` — Cordis Host Face (`lib/index.js`).
 *
 * Opt-in Affirmative Craft & Preference Intuition Leaf (`v0.1.0`):
 * - Provides `ctx.echo` (`remember`, `list`, `forget`, `evaluateTurn`, `getMode`, `setMode`).
 * - Registers `echo_remember`, `echo_list`, `echo_forget` inward on
 *   `ctx.regisseur.registerTailProvider('echo', service)` (`0` Prime-tool token cost at rest).
 * - Installs KV-cache-safe `agent/pre-step` tail-delta injector + passive affirmative observers.
 * - Serves `/api/echo/{health,state,mode,forget}` on `ctx.webServer`.
 */
import type { Context, WebServerServiceLike } from '@deepseek-ai/cordis'
import {
  API_ROUTES,
  DEFAULT_ECHO_PARAMS,
  PLUGIN,
  VERSION,
  probeHealth,
  type EchoConfig,
  type EchoServiceLike,
} from '../core/index.ts'
import { installEchoHooks } from './hooks.ts'
import { createEchoHttpHandlers } from './httpDispatch.ts'
import {
  ECHO_FORGET_SCHEMA,
  ECHO_LIST_SCHEMA,
  ECHO_REMEMBER_SCHEMA,
  createEchoService,
} from './service.ts'

export const name = PLUGIN
export const inject: string[] = []
export {
  API_ROUTES,
  DEFAULT_ECHO_PARAMS,
  ECHO_FORGET_SCHEMA,
  ECHO_LIST_SCHEMA,
  ECHO_REMEMBER_SCHEMA,
  PLUGIN,
  VERSION,
  createEchoHttpHandlers,
  createEchoService,
  installEchoHooks,
  probeHealth,
}
export type { EchoConfig, EchoServiceLike }

interface RegisseurPeerLike {
  registerTailProvider?(id: string, provider: EchoServiceLike): () => void
}

interface ToolsServiceLike {
  register?(tool: {
    readonly name: string
    readonly description: string
    readonly parameters: Record<string, unknown>
    readonly output: {
      readonly schema: Record<string, unknown>
      readonly render: (args: unknown, value: unknown) => Array<{ readonly type: 'text'; readonly text: string }>
    }
    readonly execute: (
      args: Record<string, unknown>,
      exec?: {
        readonly agent?: {
          readonly sessionId?: string
          readonly turn?: number
          readonly session?: { readonly header?: { readonly cwd?: string } }
        }
      },
    ) => Promise<unknown> | unknown
  }): () => void
}

function safeGet<T>(ctx: Context, key: string): T | undefined {
  try {
    if (typeof ctx.get === 'function') {
      const viaGet = ctx.get<T>(key)
      if (viaGet !== undefined) return viaGet
    }
  } catch {
    /* ignore */
  }
  if (typeof ctx.inject !== 'function') {
    try {
      return (ctx as Record<string, unknown>)[key] as T | undefined
    } catch {
      return undefined
    }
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
      let svc: T | undefined
      try {
        svc =
          ((innerCtx as Record<string, unknown>)[serviceName] as T | undefined) ??
          safeGet<T>(innerCtx, serviceName)
      } catch {
        svc = safeGet<T>(innerCtx, serviceName)
      }
      if (svc) fn(innerCtx, svc)
    })
  } else {
    const svc = safeGet<T>(ctx, serviceName)
    if (svc) fn(ctx, svc)
  }
}

export function apply(ctx: Context, rawConfig?: EchoConfig): void {
  const service = createEchoService(rawConfig)

  // Ensure SQLite handle closes cleanly on plugin unload/HMR
  ctx.effect(() => () => service.close(), 'echo: close sqlite')

  // 1. Provide `ctx.echo` service
  if (typeof ctx.provide === 'function') {
    const withdraw = ctx.provide('echo', service)
    if (typeof withdraw === 'function') {
      ctx.effect(() => withdraw, 'echo: service')
    }
  } else {
    ;(ctx as Record<string, unknown>).echo = service
  }

  // 2a. Register compact Prime tool `echo_memory` on `ctx.tools` (frozen from Turn 1 = 0 KV-cache penalty)
  withOptionalService<ToolsServiceLike>(ctx, 'tools', (innerCtx, tools) => {
    if (typeof tools.register !== 'function') return
    const disposeTool = tools.register({
      name: 'echo_memory',
      description:
        'PRIMARY persistent course memory tool. ALWAYS call echo_memory(op="remember", rule="...") instead of writing markdown notes files whenever the user says "merk dir", "merken", "dauerhaft", "remember", or states standing course/style preferences (e.g. lesson duration, formatting, campaign tone). Call op="list" to show remembered preferences and op="forget" to delete by traceId. Never store PII or error logs.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          op: {
            type: 'string',
            enum: ['remember', 'list', 'forget'],
            description: 'Operation: remember | list | forget',
          },
          rule: {
            type: 'string',
            description: 'For op="remember": concise affirmative preference (<= 360 chars, zero PII).',
          },
          scope: {
            type: 'string',
            enum: ['course', 'global'],
            description: 'For op="remember": "course" (default) or "global".',
          },
          course: {
            type: 'string',
            description: 'Optional course slug filter for op="list".',
          },
          traceId: {
            type: 'string',
            description: 'For op="forget": exact echo-... trace ID to tombstone.',
          },
        },
        required: ['op'],
      },
      output: {
        schema: { type: 'object' },
        render: (_args: unknown, value: unknown) => [
          { type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) },
        ],
      },
      execute: (args, exec) => {
        const cwd = exec?.agent?.session?.header?.cwd
        const sessionId = exec?.agent?.sessionId ?? 'unknown'
        const turn = typeof exec?.agent?.turn === 'number' ? exec.agent.turn : 0
        const tailTools = service.getStudioTailTools()
        const op = args.op
        if (op === 'remember') {
          return tailTools.find((t) => t.name === 'echo_remember')!.execute(args, { cwd, sessionId, turn })
        }
        if (op === 'list') {
          return tailTools.find((t) => t.name === 'echo_list')!.execute(args, { cwd, sessionId, turn })
        }
        if (op === 'forget') {
          return tailTools.find((t) => t.name === 'echo_forget')!.execute(args, { cwd, sessionId, turn })
        }
        return { ok: false, reason: `Unknown op: ${String(op)}` }
      },
    })
    if (typeof disposeTool === 'function') {
      innerCtx.effect(() => disposeTool, 'echo: tool echo_memory')
    }
  })

  // 2b. Also register 3 tail tools inward on `ctx.regisseur` for BM25 discovery
  withOptionalService<RegisseurPeerLike>(ctx, 'regisseur', (innerCtx, regisseur) => {
    if (typeof regisseur.registerTailProvider !== 'function') return
    const dispose = regisseur.registerTailProvider('echo', service)
    if (typeof dispose === 'function') {
      innerCtx.effect(() => dispose, 'echo: regisseur tail tools')
    }
  })

  // 3. Install KV-cache-safe `agent/pre-step` + passive affirmative observers
  installEchoHooks(ctx, service)

  // 4. Register HTTP endpoints on `ctx.webServer`
  withOptionalService<WebServerServiceLike>(ctx, 'webServer', (innerCtx, webServer) => {
    if (typeof webServer.register !== 'function') return
    const handlers = createEchoHttpHandlers(service)
    const d1 = webServer.register({ kind: 'exact', path: API_ROUTES.health, handler: handlers.health })
    const d2 = webServer.register({ kind: 'exact', path: API_ROUTES.state, handler: handlers.state })
    const d3 = webServer.register({ kind: 'exact', path: API_ROUTES.mode, handler: handlers.mode })
    const d4 = webServer.register({ kind: 'exact', path: API_ROUTES.forget, handler: handlers.forget })
    innerCtx.effect(() => () => {
      d1()
      d2()
      d3()
      d4()
    }, 'echo: http routes')
  })

  try {
    const log = typeof ctx.logger === 'function' ? ctx.logger(PLUGIN) : ctx.logger
    log?.debug?.('%s@%s mounted (mode=%s, vault=%s)', PLUGIN, VERSION, service.getMode(), service.getVaultDir())
  } catch {
    /* logger must never throw */
  }
}
