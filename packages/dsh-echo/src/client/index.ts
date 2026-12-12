/**
 * `dsh-echo` — Web Client Face (M1 Headless No-Op).
 *
 * `dsh-echo` M1 runs headless on the host face (exposing `echo_remember`,
 * `echo_list`, `echo_forget` via `dsh-regisseur` + `/api/echo/*` HTTP routes).
 */
export const name = 'dsh-echo'
export const inject: string[] = []

export function apply(): void {
  /* M1 headless leaf — UI popover planned for M2 */
}
