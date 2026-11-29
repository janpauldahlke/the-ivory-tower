import type { CompiledPlate, PlateSpec } from '../shared/types.ts'
import { PlateCompileError } from '../shared/types.ts'
import { renderChart } from './renderers/chart.ts'
import { renderExercise } from './renderers/exercise.ts'
import { renderFlow } from './renderers/flow.ts'
import { renderTimeline } from './renderers/timeline.ts'

export function compilePlate(spec: PlateSpec): CompiledPlate {
  switch (spec.kind) {
    case 'timeline':
      return renderTimeline(spec)
    case 'chart':
      return renderChart(spec)
    case 'flow':
      return renderFlow(spec)
    case 'exercise':
      return renderExercise(spec)
    default: {
      const _exhaustive: never = spec
      void _exhaustive
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'Unknown plate kind.')
    }
  }
}
