/**
 * `ctx.echo` Cordis Service & 3 Studio Tail Tools (`echo_remember`, `echo_list`, `echo_forget`).
 */
import {
  EchoVault,
  sanitizeCourseSlug,
  type EchoConfig,
  type EchoServiceLike,
  type StudioTailToolDescriptor,
  type StudioTailToolExecContext,
  type StudioTailToolSchema,
} from '../core/index.ts'

export const ECHO_REMEMBER_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['rule'],
  properties: Object.freeze({
    rule: Object.freeze({
      type: 'string',
      description:
        'Short affirmative craft/course preference to remember (<= 360 chars, zero PII, zero error logs). Example: "Klasse 7a: immer 45-Minuten-Stunden und kompakte Lösungstabelle."',
    }),
    scope: Object.freeze({
      type: 'string',
      enum: Object.freeze(['course', 'global']),
      description:
        'Scope of the preference: "course" (default, stays strictly inside current Course) or "global" (cross-course habit when mode is "full").',
    }),
  }),
})

export const ECHO_LIST_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: Object.freeze({
    course: Object.freeze({
      type: 'string',
      description: 'Optional course slug filter. Defaults to the current Course.',
    }),
    includeForgotten: Object.freeze({
      type: 'boolean',
      description: 'Include forgotten tombstones (default false).',
    }),
  }),
})

export const ECHO_FORGET_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['traceId'],
  properties: Object.freeze({
    traceId: Object.freeze({
      type: 'string',
      description: 'Exact trace ID (echo-...) returned by echo_list to permanently forget.',
    }),
  }),
})

export function createEchoService(rawConfig?: EchoConfig): EchoServiceLike {
  const vault = new EchoVault(rawConfig)

  const getStudioTailTools = (): readonly StudioTailToolDescriptor[] => [
    {
      name: 'echo_remember',
      category: 'planning',
      description:
        'Remember an explicit affirmative author or course craft preference (e.g. lesson duration, formatting style, tone). Zero PII; one-click deletable via echo_forget.',
      keywords: [
        'echo',
        'remember',
        'memory',
        'preference',
        'merk',
        'merken',
        'habit',
        'style',
        'course',
        'stil',
      ],
      schema: ECHO_REMEMBER_SCHEMA,
      execute: (args: Record<string, unknown>, execCtx: StudioTailToolExecContext) => {
        const rule = typeof args.rule === 'string' ? args.rule : ''
        const scope = args.scope === 'global' ? 'global' : 'course'
        const course = sanitizeCourseSlug(execCtx.cwd)
        return vault.remember({
          rule,
          course,
          sessionId: execCtx.sessionId ?? 'unknown',
          act: 'explicit_preference',
          actor: 'human',
          scope,
        })
      },
    },
    {
      name: 'echo_list',
      category: 'review',
      description:
        'List remembered Echo craft preferences and approved principles for the current Course (or all courses).',
      keywords: ['echo', 'list', 'memory', 'memories', 'preferences', 'erinnerungen', 'show'],
      schema: ECHO_LIST_SCHEMA,
      execute: (args: Record<string, unknown>, execCtx: StudioTailToolExecContext) => {
        const course =
          typeof args.course === 'string' && args.course.trim()
            ? sanitizeCourseSlug(args.course)
            : execCtx.cwd
              ? sanitizeCourseSlug(execCtx.cwd)
              : undefined
        const includeForgotten = Boolean(args.includeForgotten)
        const traces = vault.list({ course, includeForgotten })
        return {
          ok: true,
          mode: vault.getMode(),
          course: course ?? 'all',
          count: traces.length,
          traces: traces.map((t) => ({
            id: t.id,
            act: t.act,
            course: t.locus.course,
            strength: t.strength,
            forgotten: t.forgotten,
            verbatim: t.verbatim,
          })),
        }
      },
    },
    {
      name: 'echo_forget',
      category: 'planning',
      description:
        'Permanently forget (tombstone) a remembered Echo trace by its traceId (echo-...).',
      keywords: ['echo', 'forget', 'delete', 'remove', 'vergessen', 'loeschen', 'memory'],
      schema: ECHO_FORGET_SCHEMA,
      execute: (args: Record<string, unknown>, execCtx: StudioTailToolExecContext) => {
        const traceId = typeof args.traceId === 'string' ? args.traceId.trim() : ''
        if (!traceId) return { ok: false, traceId: '', reason: 'traceId is required' }
        return vault.forget(traceId, {
          sessionId: execCtx.sessionId,
          course: execCtx.cwd ? sanitizeCourseSlug(execCtx.cwd) : undefined,
          turn: execCtx.turn,
        })
      },
    },
  ]

  return {
    getMode: () => vault.getMode(),
    setMode: (mode) => vault.setMode(mode),
    getVaultDir: () => vault.getVaultDir(),
    remember: (input) => vault.remember(input),
    list: (options) => vault.list(options),
    forget: (traceId, ctx) => vault.forget(traceId, ctx),
    evaluateTurn: (input) => vault.evaluateTurn(input),
    getSessionHotSeats: (sessionId) => vault.getSessionHotSeats(sessionId),
    recordStethoscope: (event) => vault.recordStethoscope(event),
    rebuildIndex: () => vault.openAndRebuild(),
    close: () => vault.close(),
    getStudioTailTools,
  }
}
