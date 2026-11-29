/**
 * Offline ambient declarations for `dsh-regisseur` (Host + Client + Offline React JSX).
 * Never value-import `@deepseek-ai/*` on the host face; zero `@types/react` install required.
 */

declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
  }

  export interface GuardExecLike {
    readonly name: string
    readonly arguments: unknown
    readonly signal?: AbortSignal
    readonly agent?: {
      readonly sessionId?: string
      readonly session?: {
        readonly id?: string
        readonly header?: {
          readonly id?: string
          readonly cwd?: string
        }
        readonly surface?: {
          readonly nodes?: Iterable<unknown>
        }
        readonly eventAt?: (seq: number) => {
          readonly type?: string
          readonly data?: Record<string, unknown>
        } | undefined
      }
    }
  }

  export interface ToolDefinitionLike {
    readonly name: string
    readonly description: string
    readonly parameters: {
      readonly type: 'object'
      readonly additionalProperties: boolean
      readonly properties: Record<string, unknown>
      readonly required: readonly string[]
    }
    readonly output: {
      readonly schema: Record<string, unknown>
      readonly render: (args: unknown, value: unknown) => ReadonlyArray<{ type: 'text'; text: string }>
    }
    execute(args: Record<string, unknown>, exec?: GuardExecLike): Promise<unknown> | unknown
  }

  export interface ToolsServiceLike {
    register(definition: ToolDefinitionLike, options?: Record<string, unknown>): () => void
    guard?(
      fn: (
        exec: GuardExecLike,
      ) => string | { reason: string; info?: { name: string; code: string } } | undefined,
    ): () => void
  }

  export interface WebRouteRegistration {
    kind: 'exact' | 'prefix'
    path: string
    handler: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse,
    ) => void | Promise<void>
  }

  export interface WebServerServiceLike {
    register(route: WebRouteRegistration): () => void
  }

  export interface ClientSlotOptions {
    name: string
    id?: string
    key?: string
    priority?: number
    order?: number
  }

  export interface ClientSlotsServiceLike {
    register(options: ClientSlotOptions, component: (props: any) => any): () => void
    inject?(key: string, callback: () => () => void): () => void
  }

  export interface ClientLocaleServiceLike {
    readonly current?: string
    readonly locale?: string
    getLocale?: () => string
    register?(namespace: string, bundles: Record<string, unknown>): () => void
    subscribe?(listener: () => void): () => void
  }

  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    get?<T = unknown>(name: string): T | undefined
    on?(event: string, listener: (...args: any[]) => unknown, options?: { global?: boolean }): () => void
    logger?: ((plugin: string) => Logger) | Logger
    config?: unknown
    tools?: ToolsServiceLike
    webServer?: WebServerServiceLike
    slots?: ClientSlotsServiceLike
    locale?: ClientLocaleServiceLike
    [key: string]: unknown
  }
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  export interface WorkspaceItemSnap {
    readonly workspaceId: string
    readonly path: string
    readonly title: string
    readonly sessionIds: readonly string[]
    readonly updatedAt: string
  }

  export interface WorkspacesSnap {
    readonly items: readonly WorkspaceItemSnap[]
    readonly archivedSessionIds: readonly string[]
    readonly phase: 'pending' | 'ready'
  }

  export interface SessionEntrySnap {
    readonly id: string
    readonly cwd: string
    readonly title?: string
    readonly blank: boolean
    readonly running: boolean
    readonly updatedAt: number
    readonly retainedBy?: { readonly mainView?: number }
  }

  export interface SessionsSnap {
    readonly ids: readonly string[]
    readonly byId: Readonly<Record<string, SessionEntrySnap | undefined>>
    readonly phase: 'pending' | 'ready'
  }

  export type SessionStatusMapSnap = ReadonlyMap<string, { readonly running?: boolean }>

  export interface SlotStandardPropsLike {
    readonly sessionId?: string
    readonly useWorkspaces?: <T>(selector: (snap: WorkspacesSnap) => T) => T
    readonly useSessions?: <T>(selector: (snap: SessionsSnap) => T) => T
    readonly useSessionStatus?: <T>(selector: (snap: SessionStatusMapSnap) => T) => T
  }
}

declare module 'react' {
  export type ReactNode =
    | string
    | number
    | boolean
    | null
    | undefined
    | ReactElement
    | readonly ReactNode[]

  export interface ReactElement<P = any> {
    type: any
    props: P
    key: string | number | null
  }

  export type CSSProperties = Record<string, string | number | undefined>
  export type FC<P = {}> = (props: P) => ReactNode

  export interface RefObject<T> {
    current: T
  }

  export function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void]
  export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: readonly unknown[]): T
  export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T
  export function useRef<T>(initialValue: T): RefObject<T>

  export const Fragment: unique symbol

  export namespace JSX {
    export type Element = ReactElement
    export interface ElementChildrenAttribute {
      children: {}
    }
    export interface IntrinsicAttributes {
      key?: string | number | null
    }
    export interface IntrinsicElements {
      [elemName: string]: Record<string, any>
    }
  }
}

declare module 'react/jsx-runtime' {
  import type { ReactElement, JSX as ReactJSX } from 'react'
  export { ReactJSX as JSX }
  export const Fragment: unknown
  export function jsx(type: any, props: Record<string, any>, key?: string | number): ReactElement
  export function jsxs(type: any, props: Record<string, any>, key?: string | number): ReactElement
}
