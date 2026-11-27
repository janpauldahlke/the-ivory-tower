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
  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    get?(name: string): unknown
    on?(event: string, listener: (...args: any[]) => unknown): () => void
    logger?: (plugin: string) => Logger
    [key: string]: unknown
  }
}
