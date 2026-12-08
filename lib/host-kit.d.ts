/**
 * TypeScript declarations for `the-ivory-tower/host-kit`.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

export const DEFAULT_MAX_JSON_BODY_BYTES: number

export interface CordisContextLike {
  get?(name: string): unknown
  inject?(deps: string[], callback: (ctx: any) => void): unknown
}

export interface HttpResponseLike {
  writeHead(statusCode: number, headers?: Record<string, string | number>): unknown
  end(chunk?: string | Buffer): unknown
}

export interface AgentLike {
  readonly sessionId?: string
  readonly id?: string
  readonly cwd?: string
  readonly session?: {
    readonly id?: string
    readonly header?: {
      readonly id?: string
      readonly cwd?: string
      readonly title?: string
    }
    readonly surface?: {
      readonly nodes?: readonly unknown[]
    }
  }
}

export type JsonBodyErrorCode =
  | 'PAYLOAD_TOO_LARGE'
  | 'EMPTY_BODY'
  | 'INVALID_JSON'
  | 'NOT_AN_OBJECT'

export interface ReadJsonBodyOptions {
  readonly maxBytes?: number
  readonly allowEmpty?: boolean
}

export declare class JsonBodyError extends Error {
  readonly statusCode: 400 | 413
  readonly code: JsonBodyErrorCode
  constructor(statusCode: 400 | 413, code: JsonBodyErrorCode, message: string)
}

export declare function safeGet<T>(ctx: object, key: string): T | undefined

export declare function withOptionalService<T extends object, TCtx extends object = any>(
  ctx: TCtx,
  serviceName: string,
  fn: (innerCtx: TCtx, svc: T) => void,
): void

export declare function sendJson(
  res: ServerResponse | HttpResponseLike,
  statusCode: number,
  payload: unknown,
): void

export declare function readJsonBody(
  req: IncomingMessage | AsyncIterable<Buffer | string>,
  opts?: ReadJsonBodyOptions,
): Promise<Record<string, unknown>>

export interface ObserverErrorRecord {
  readonly at: string
  readonly site: string
  readonly message: string
}

export interface ObserverErrorSnapshot {
  readonly observerErrors: number
  readonly lastObserverError: ObserverErrorRecord | null
}

export interface ObserverErrorTracker {
  record(site: string, err: unknown): void
  snapshot(): ObserverErrorSnapshot
  reset(): void
}

export interface ObserverErrorTrackerOptions {
  readonly maxBurstLogs?: number
  readonly throttleMs?: number
}

export declare function createObserverErrorTracker(
  ctx: object | undefined,
  scope: string,
  opts?: ObserverErrorTrackerOptions,
): ObserverErrorTracker
