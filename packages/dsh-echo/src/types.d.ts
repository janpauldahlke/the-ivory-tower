declare module '@deepseek-ai/cordis' {
  export interface LoggerLike {
    debug?(...args: unknown[]): void
    info?(...args: unknown[]): void
    warn?(...args: unknown[]): void
    error?(...args: unknown[]): void
  }

  export interface HttpRequestLike extends AsyncIterable<Buffer | string> {
    readonly method?: string
    readonly url?: string
    readonly headers?: Readonly<Record<string, string | string[] | undefined>>
    on?(event: string, listener: (...args: unknown[]) => void): void
  }

  export interface HttpResponseLike {
    statusCode?: number
    setHeader?(name: string, value: string): void
    writeHead(statusCode: number, headers?: Record<string, string | number>): unknown
    end(body?: string | Buffer): unknown
  }

  export interface WebServerServiceLike {
    register(route: {
      readonly kind: 'exact' | 'prefix'
      readonly path: string
      readonly handler: (
        req: HttpRequestLike,
        res: HttpResponseLike,
      ) => void | Promise<void>
    }): () => void
  }

  export interface Context {
    readonly [key: string]: unknown
    logger?: ((name?: string) => LoggerLike) | LoggerLike
    get?<T = unknown>(key: string): T | undefined
    provide?(name: string, value: unknown): (() => void) | void
    inject?(deps: readonly string[], callback: (ctx: Context) => void): void
    effect(fn: () => (() => void) | void, label?: string): void
    on(
      event: string,
      listener: (...args: any[]) => any,
      options?: { readonly global?: boolean; readonly prepend?: boolean },
    ): () => void
    emit?(event: string, ...args: unknown[]): void
  }
}
