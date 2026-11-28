/**
 * Minimal ambient declarations for DeepSeek Harness host + client types.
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
    effect(fn: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    get?(name: string): unknown
    on?(event: string, listener: (...args: any[]) => unknown): () => void
    logger?: (plugin: string) => Logger
    webServer?: {
      register(route: {
        kind: 'exact' | 'prefix'
        path: string
        method?: string | string[]
        handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => unknown
      }): () => void
    }
    galley?: unknown
    ivoryShell?: unknown
    plates?: unknown
    [key: string]: unknown
  }
}

declare module 'react' {
  export type ReactNode = unknown
  export type CSSProperties = Record<string, string | number | undefined>
  export type FC<P = {}> = (props: P) => ReactNode
  export function useState<T>(init: T | (() => T)): [T, (v: T | ((prev: T) => T)) => void]
  export function useEffect(effect: () => void | (() => void), deps?: unknown[]): void
  export function useCallback<T extends (...args: any[]) => any>(fn: T, deps: unknown[]): T
  export function useRef<T>(init: T): { current: T }
  const React: { createElement: (...args: any[]) => any; Fragment: symbol }
  export default React
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any
  }
  type Element = any
}

declare const fetch: (
  input: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ json(): Promise<unknown> }>

declare module 'react/jsx-runtime' {
  export const jsx: (...args: any[]) => any
  export const jsxs: (...args: any[]) => any
  export const Fragment: unique symbol
}

declare module '@deepseek-ai/dsh-client-ui-sidebar-right/client' {
  export interface SidebarRightGuideItem {
    id: string
    order?: number
    title: () => string
    description?: () => string
    icon?: (props: { size?: number; className?: string; style?: import('react').CSSProperties }) => unknown
  }
  export interface SidebarRightTabDefinition {
    id: string
    kind: string
    title: () => string
    guide?: SidebarRightGuideItem[]
  }
}

declare module '@deepseek-ai/dsh-client-ui-sidebar-right' {
  export interface SidebarRightTabs {
    register(definition: import('@deepseek-ai/dsh-client-ui-sidebar-right/client').SidebarRightTabDefinition): () => void
  }
}

declare module '@deepseek-ai/dsh-client-locale' {
  export interface LocaleService {
    t?(key: string): string
    locale?: string
  }
}
