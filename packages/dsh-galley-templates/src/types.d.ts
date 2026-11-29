/**
 * Ambient type declarations for the DSH host packages (`@deepseek-ai/*`).
 *
 * Out-of-tree plugins reference harness types via type-only imports that only
 * resolve inside the real harness. Declaring a minimal surface here lets
 * `tsc --noEmit` type-check our own code; esbuild erases these type imports at
 * build time. Mirrors the dsh-galley / dsh-web-discovery baseline (trimmed to
 * the slice this companion uses).
 *
 * Hard rule: the built bundle may request only platform-baseline modules at
 * runtime. Harness VALUES must never be value-imported (unresolvable from an
 * out-of-tree install location); harness behavior that must be reproduced is
 * implemented locally.
 */
declare module '@deepseek-ai/cordis' {
  export interface Logger {
    debug?: (...args: unknown[]) => void
    info?: (...args: unknown[]) => void
    warn?: (...args: unknown[]) => void
    error?: (...args: unknown[]) => void
  }
  export interface Context {
    /** Register a disposer. The callback's RETURN VALUE is the disposer — return it, do not call it. */
    effect(disposer: () => unknown, label?: string): void
    /** Run `fn` once the named capabilities (e.g. the `galley` service) are present. */
    inject(names: string[], fn: (ctx: Context) => void): void
    /** Register a service on the Cordis context; returns a withdraw disposer. */
    provide?(name: string, value: unknown): () => void
    /** Per-plugin logger (may be absent in headless profiles — call via `?.`). */
    logger?: (plugin: string) => Logger
    // The host Context carries many more capabilities, including the
    // `ctx.galley` Cordis service provided by dsh-galley; the companion
    // accesses it via a structural cast.
    [key: string]: unknown
  }
}
