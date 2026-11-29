/**
 * Minimal ambient declarations for DeepSeek Harness host types.
 * Never value-import @deepseek-ai/* in out-of-tree bundles unless guaranteed by profile resolution.
 */
declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
  }
  export interface WebServerRoute {
    readonly kind: 'exact' | 'prefix'
    readonly path: string
    readonly handler: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse,
    ) => void | Promise<void>
  }
  export interface WebServerServiceLike {
    register(route: WebServerRoute): () => void
  }
  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    get?<T = unknown>(name: string): T | undefined
    on?(
      event: string,
      listener: (...args: any[]) => unknown,
      options?: { global?: boolean; prepend?: boolean },
    ): () => void
    emit?(event: string, ...args: unknown[]): void
    logger?: (plugin: string) => Logger
    webServer?: WebServerServiceLike
    [key: string]: unknown
  }
}
