/**
 * Minimal ambient declarations for DeepSeek Harness host + offline React shims.
 * Never value-import @deepseek-ai/* in out-of-tree bundles unless guaranteed by profile resolution.
 */

declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
  }
  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): (() => void) | void
    get?(name: string): unknown
    on?(event: string, listener: (...args: any[]) => unknown): () => void
    logger?: (plugin: string) => Logger
    tools?: {
      register(tool: Record<string, unknown>): () => void
      guard?(fn: (call: { name: string; agent?: unknown }) => string | undefined): () => void
    }
    webServer?: {
      register(route: {
        kind: 'exact' | 'prefix'
        path: string
        handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void | Promise<void>
      }): () => void
    }
    galley?: import('./shared/types.ts').GalleyServiceLike
    ivoryShell?: import('./shared/types.ts').IvoryShellServiceLike
    fundus?: import('./shared/types.ts').FundusServiceLike
    config?: Record<string, unknown>
    slots?: {
      inject: (name: string, factory: () => () => void) => () => void
      register: (sel: { name: string; key: string }, component: unknown) => () => void
    }
    sidebarRightTabs?: {
      register: (def: Record<string, unknown>) => () => void
    }
    locale?: {
      getSnapshot?: () => { active?: string }
      subscribe?: (fn: () => void) => (() => void) | void
    }
    [key: string]: unknown
  }
}

declare module 'react' {
  export type ReactNode = unknown
  export type CSSProperties = Record<string, string | number | undefined>
  export function useState<T>(init: T | (() => T)): [T, (v: T | ((prev: T) => T)) => void]
  export function useEffect(effect: () => void | (() => void), deps?: unknown[]): void
  export function useCallback<T extends (...args: never[]) => unknown>(fn: T, deps: unknown[]): T
  export function useRef<T>(init: T): { current: T }
  export function useMemo<T>(factory: () => T, deps: unknown[]): T
  const React: {
    useState: typeof useState
    useEffect: typeof useEffect
    useCallback: typeof useCallback
    useRef: typeof useRef
    useMemo: typeof useMemo
    createElement: (...args: unknown[]) => unknown
  }
  export default React
}

declare module 'react/jsx-runtime' {
  export const jsx: (...args: unknown[]) => unknown
  export const jsxs: (...args: unknown[]) => unknown
  export const Fragment: unique symbol
}

declare namespace JSX {
  interface IntrinsicAttributes {
    key?: string | number
  }
  interface IntrinsicElements {
    [elemName: string]: Record<string, unknown>
  }
}
