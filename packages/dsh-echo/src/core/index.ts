import {
  API_ROUTES,
  DEFAULT_ECHO_PARAMS,
  PLUGIN,
  VERSION,
  type EchoConfig,
  type HealthProbe,
} from '../shared/types.ts'
import { resolveEchoConfig, EchoVault } from './vault.ts'

export { API_ROUTES, DEFAULT_ECHO_PARAMS, PLUGIN, VERSION, EchoVault, resolveEchoConfig }
export {
  buildFtsQuery,
  checkZeroPiiAndSecrets,
  extractAnchors,
  extractExactStudioIds,
  isNegativeErrorScar,
  sanitizeCourseSlug,
} from './anchors.ts'
export {
  computeNormalizedBm25,
  evaluatePins,
  foldReceipts,
  renderTransientTip,
  stepHotDesk,
} from './petri.ts'
export type * from '../shared/types.ts'

export function probeHealth(config?: EchoConfig): HealthProbe {
  const resolved = resolveEchoConfig(config)
  return Object.freeze({
    ok: true,
    plugin: PLUGIN,
    version: VERSION,
    mode: resolved.mode,
    vaultDir: resolved.vaultDir,
  })
}
