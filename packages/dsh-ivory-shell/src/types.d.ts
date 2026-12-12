/**
 * Self-contained ambient declarations for `dsh-ivory-shell` (Host + Client + Offline React JSX).
 * Zero `@types/react` install required; `@deepseek-ai/*` stays type-only on host and platform-external on client.
 */

declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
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
    priority?: number
    order?: number
  }

  export interface ClientSlotsServiceLike {
    register(options: ClientSlotOptions, component: (props: any) => any): () => void
    inject?(slotName: string, fn: () => () => void): () => void
  }

  export interface ClientThemeServiceLike {
    overrideTokens(
      owner: string,
      tokens: Readonly<Record<string, { readonly light: string; readonly dark: string }>>,
    ): () => void
  }

  export interface ClientLocaleBindingLike {
    t?: (key: string, params?: Record<string, unknown>) => string
    locale?: string
  }

  export interface ClientLocaleServiceLike {
    readonly current?: string
    readonly locale?: string
    getLocale?: () => string
    register(namespace: string, bundles: Record<string, unknown>): () => void
    bind?(namespace: string): ClientLocaleBindingLike
    subscribe?(listener: () => void): () => void
  }

  export interface ClientUiWorkspaceServiceLike {
    openWorkspace?(workspaceId: string): Promise<unknown> | unknown
    openSession?(sessionId: string): Promise<unknown> | unknown
    startSession?(
      workspaceId: string,
      options?: { prompt?: string; whenDraftExists?: 'reuse' | 'replace' | 'create' },
    ): Promise<unknown> | unknown
  }

  export interface ClientWorkspacesServiceLike {
    create?(input: { path: string; title?: string }): Promise<{ workspaceId?: string; id?: string }>
    getSnapshot?: () => {
      readonly items: readonly {
        readonly workspaceId: string
        readonly path: string
        readonly title: string
        readonly sessionIds: readonly string[]
        readonly updatedAt: string
      }[]
      readonly archivedSessionIds?: readonly string[]
      readonly phase?: 'pending' | 'ready'
    }
  }

  export interface ClientSidebarRightServiceLike {
    openTab?(kind: string, options?: { destination?: 'sidebar' | string }): void
  }

  export interface ClientLayoutServiceLike {
    selectPanel?(panelId: string | null): void
  }

  export interface ClientConfigFormHandleLike {
    getSnapshot(): { value?: Record<string, unknown> | null }
    subscribe(listener: () => void): () => void
    set(key: string, value: unknown): Promise<unknown> | unknown
  }

  export interface ClientConfigFormsServiceLike {
    get?(formId: string): ClientConfigFormHandleLike | undefined
  }

  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    get?<T = unknown>(name: string): T | undefined
    on?(event: string, listener: (...args: any[]) => unknown, options?: unknown): () => void
    logger?: (plugin: string) => Logger
    webServer?: WebServerServiceLike
    slots?: ClientSlotsServiceLike
    theme?: ClientThemeServiceLike
    locale?: ClientLocaleServiceLike
    uiWorkspace?: ClientUiWorkspaceServiceLike
    workspaces?: ClientWorkspacesServiceLike
    sidebarRight?: ClientSidebarRightServiceLike
    layout?: ClientLayoutServiceLike
    configForms?: ClientConfigFormsServiceLike
    [key: string]: unknown
  }
}

declare module '@deepseek-ai/dsh-client-store' {
  export interface SnapshotStore<T> {
    getSnapshot(): T
    subscribe(listener: () => void): () => void
    setState?(next: T | ((prev: T) => T)): void
  }

  export function createSnapshotStore<T>(
    initial: T | (() => T),
    ...rest: any[]
  ): SnapshotStore<T> & Record<string, any>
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
  export function useSyncExternalStore<T>(
    subscribe: (onStoreChange: () => void) => () => void,
    getSnapshot: () => T,
    getServerSnapshot?: () => T,
  ): T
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

declare module 'react-dom' {
  import type { ReactElement, ReactNode } from 'react'
  export function createPortal(children: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactElement
}
