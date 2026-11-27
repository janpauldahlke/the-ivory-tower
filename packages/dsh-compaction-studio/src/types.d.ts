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

  export interface ListenerOptions {
    readonly prepend?: boolean
    readonly global?: boolean
  }

  export interface LlmService {
    stream(options: Record<string, unknown>): AsyncIterable<unknown>
    [key: string]: unknown
  }

  export interface Context {
    effect(disposer: () => unknown, label?: string): void
    inject(names: string[], fn: (ctx: Context) => void): void
    provide?(name: string, value: unknown): () => void
    on(
      event: string,
      listener: (...args: any[]) => unknown,
      options?: ListenerOptions | boolean,
    ): () => void
    llm?: LlmService
    logger?: (plugin: string) => Logger
    [key: string]: unknown
  }
}
