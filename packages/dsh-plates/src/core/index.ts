/**
 * dsh-plates — hermetic core module (zero @deepseek-ai/* imports; testable via node --test).
 */
import { PLUGIN, VERSION, type HealthProbe } from '../shared/types.ts'

export { PLUGIN, VERSION }
export type { HealthProbe }

export function probeHealth(): HealthProbe {
  return { ok: true, plugin: PLUGIN, version: VERSION }
}

export { resolvePlatesConfig } from './config.ts'
export type { PlatesConfig, ResolvedPlatesConfig } from './config.ts'

export {
  PLATES_PALETTE,
  SERIES_STYLES,
  isReservedTypstAnchorHex,
  assertSafeSvgMarkup,
  normalizeTone,
  toneStyle,
  hatchPatternDefs,
} from './palette.ts'

export {
  escapeXml,
  fnv1a32,
  seededShuffle,
  buildSvgRoot,
  FONT_SANS,
  FONT_SERIF,
  FONT_MONO,
} from './xml.ts'

export { measureTextPx, wrapTextLines, canvasWidth, canvasPad } from './metrics.ts'

export {
  parseTimelineEvent,
  parseChartSeries,
  parseFlowNode,
  parseFlowEdge,
  parseMatchingItem,
  isHighlightToken,
} from './dsl.ts'

export { compilePlate } from './compile.ts'
export { renderTimeline } from './renderers/timeline.ts'
export { renderChart, computeNiceScale, formatNumber } from './renderers/chart.ts'
export { renderFlow } from './renderers/flow.ts'
export { renderExercise } from './renderers/exercise.ts'

export {
  PlateStore,
  createPlateStore,
  generatePlateId,
  sha256Hex,
} from './store.ts'

export { createPlatesService } from './tailTools.ts'
export type { PlatesService } from './tailTools.ts'

export { platesUi, PLATES_I18N } from '../shared/i18n.ts'
export type {
  PlateSpec,
  PlateRecord,
  PlateKind,
  CompiledPlate,
  StudioTailToolProvider,
  StudioTailToolDescriptor,
  GalleyServiceLike,
  GalleyStoreLike,
  GalleyPacketLike,
  IvoryShellServiceLike,
} from '../shared/types.ts'
export { PlateCompileError, PlateCompileError as PlateError, PLATE_ID_RE } from '../shared/types.ts'
