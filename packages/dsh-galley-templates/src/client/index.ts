/**
 * dsh-galley-templates — client half (no-op stub).
 *
 * This is a host-only companion: all template/preflight mounting happens on
 * the host face. The client face exists ONLY for C9 shape parity (the
 * platform baseline expects a `lib/client.js` bundle for every plugin that
 * ships a client block); it registers no slots and no tabs.
 */

export const name = 'dsh-galley-templates'

/** No client slots to inject. */
export const inject: string[] = []

export function apply(): void {
  // Intentionally empty — host-only companion.
}
