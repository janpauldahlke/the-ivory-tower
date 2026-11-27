/**
 * Host half of dsh-web-discovery (the M7 companion to dsh-web-missions).
 *
 * - `inject: ['tools']` — tool-only companion: `discovery_search` must work
 *   in headless agent sessions (no web face; the client stub is no-op for
 *   C9 shape parity).
 * - The mission core never calls an engine (V5 encapsulation): this plugin
 *   owns both engines (SearXNG HTTP JSON + browser39 search CLI) behind the
 *   DiscoveryPort and hands the core one-way data (discovery.json in the
 *   mission dir — surfaced by mission_status in M7 7.2).
 * - apply must never throw: registration degrades to a logged error.
 */
import type { Context } from '@deepseek-ai/cordis'
import { PLUGIN, VERSION } from '../shared/types.ts'
import { registerDiscoveryTools } from './tools.ts'
import { registerWebSearchAlias } from './web-search-alias.ts'

export const name = PLUGIN
export const inject = ['tools']

export { PLUGIN, VERSION }
export { registerDiscoveryTools } from './tools.ts'
export { registerWebSearchAlias } from './web-search-alias.ts'
export { createDiscoveryPort } from './discovery-tool.ts'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function toolAlreadyRegistered(ctx: Context, toolName: string): boolean {
  try {
    const tools = (ctx as { tools?: { get?: (n: string) => unknown } }).tools
    return typeof tools?.get === 'function' && !!tools.get(toolName)
  } catch {
    return false
  }
}

function aliasWebSearchEnabled(): boolean {
  const v = (process.env.ALIAS_WEB_SEARCH ?? '').trim().toLowerCase()
  return v === '1' || v === 'true' || v === 'yes' || v === 'on'
}

export function apply(ctx: Context): void {
  // Collision guard only — this leaf owns discovery_search (peer to missions;
  // missions must not register it). Skip if another plugin already claimed the name.
  if (!toolAlreadyRegistered(ctx, 'discovery_search')) {
    try {
      const disposeTools = registerDiscoveryTools(ctx)
      // Cordis: return the disposer — calling disposeTools() here unregisters
      // discovery_search immediately on apply (same scar as web-missions).
      ctx.effect(() => disposeTools, 'web-discovery: tools')
    } catch (error) {
      ctx.logger?.(PLUGIN).warn('tool registration failed (continuing without it): %s', errorMessage(error))
    }
  }
  // P_07: opt-in via ALIAS_WEB_SEARCH — avoid colliding with stock dsh web_search.
  if (aliasWebSearchEnabled() && !toolAlreadyRegistered(ctx, 'web_search')) {
    try {
      const disposeAlias = registerWebSearchAlias(ctx)
      ctx.effect(() => disposeAlias, 'web-discovery: web_search alias')
    } catch (error) {
      ctx.logger?.(PLUGIN).warn('web_search alias registration failed: %s', errorMessage(error))
    }
  }
}
