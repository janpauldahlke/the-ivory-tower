/**
 * Pure reactivity helpers shared by the client face and unit tests (`#E10`).
 * Zero DOM / `node:*` dependencies.
 */

/** Throttle for Course `<select>` focus/mousedown refresh so newly created folders appear immediately. */
export const COURSE_SELECT_REFRESH_THROTTLE_MS = 1500

export function createThrottledFn(
  fn: () => void,
  throttleMs: number = COURSE_SELECT_REFRESH_THROTTLE_MS,
): () => void {
  let last = 0
  return () => {
    const now = Date.now()
    if (now - last < throttleMs) return
    last = now
    fn()
  }
}
