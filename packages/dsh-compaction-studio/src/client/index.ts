/**
 * dsh-compaction-studio — browser client face (ModuleLoader CJS entry).
 */
import { PLUGIN } from '../shared/types.ts'

export const name = PLUGIN
export const inject: string[] = []

export function apply(): void {
  // Populated by client-facing milestones; no-op for host-only bricks.
}
