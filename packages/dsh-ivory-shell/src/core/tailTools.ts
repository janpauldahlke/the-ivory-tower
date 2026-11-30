/**
 * Studio Tail Tool Provider for `dsh-ivory-shell` (`studio_create_course`, `studio_report_issue`).
 * Registered inward onto `ctx.regisseur` when available — never hard-crashes if regisseur is absent.
 */
import type { CourseRecord } from '../shared/types.ts'
import { PLUGIN } from '../shared/types.ts'
import {
  DiagnosticError,
  writeIssueReport,
  type WriteIssueReportResult,
} from './diagnostics.ts'

export interface StudioTailToolPropertySchema {
  readonly type: 'string' | 'number' | 'integer' | 'boolean' | 'array'
  readonly description: string
  readonly enum?: readonly string[]
  readonly items?: {
    readonly type: 'string' | 'number' | 'integer' | 'boolean'
    readonly enum?: readonly string[]
  }
  readonly minimum?: number
  readonly maximum?: number
}

export interface StudioTailToolSchema {
  readonly type: 'object'
  readonly properties: Readonly<Record<string, StudioTailToolPropertySchema>>
  readonly required: readonly string[]
  readonly additionalProperties: false
}

export interface StudioTailToolExecContext {
  readonly cwd?: string
  readonly sessionId?: string
  readonly signal?: AbortSignal
}

export interface StudioTailToolDescriptor {
  readonly name: string
  readonly owner: string
  readonly category: 'archive-intake' | 'archive-admin' | 'planning' | 'plates' | 'review'
  readonly description: string
  readonly searchTerms: readonly string[]
  readonly parametersSchema: StudioTailToolSchema
  execute(
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> | Record<string, unknown>
}

export interface StudioTailToolProvider {
  listTailTools(): readonly StudioTailToolDescriptor[]
  executeTailTool(
    name: string,
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>>
}

export interface RegisseurServiceLike {
  registerTailProvider(id: string, provider: StudioTailToolProvider): () => void
}

export const CREATE_COURSE_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object' as const,
  properties: {
    title: {
      type: 'string' as const,
      description: 'Human course title (e.g. "Geschichte 9b", "Biology Grade 10")',
    },
    slug: {
      type: 'string' as const,
      description: 'Optional URL-safe slug (lowercase kebab-case). Auto-derived from title when omitted.',
    },
  },
  required: ['title'] as const,
  additionalProperties: false as const,
})

export const REPORT_ISSUE_SCHEMA: StudioTailToolSchema = Object.freeze({
  type: 'object' as const,
  properties: {
    title: {
      type: 'string' as const,
      description: 'Short issue title for the diagnostic ticket',
    },
    summary: {
      type: 'string' as const,
      description: 'What went wrong / what you expected',
    },
    stepsToReproduce: {
      type: 'string' as const,
      description: 'Optional steps to reproduce the problem',
    },
  },
  required: ['title', 'summary'] as const,
  additionalProperties: false as const,
})

export const CREATE_COURSE_SEARCH_TERMS = Object.freeze([
  'kurs',
  'kursordner',
  'ordner',
  'neu',
  'anlegen',
  'course',
  'create',
  'folder',
  'fach',
  'klasse',
] as const)

export const REPORT_ISSUE_SEARCH_TERMS = Object.freeze([
  'fehler',
  'bug',
  'problem',
  'melden',
  'report',
  'error',
  'ticket',
  'jan',
] as const)

export const NEXT_STEP_DE =
  'Kursordner angelegt. Bitte wähle links oben im Kurs-Auswahlmenü diesen Kurs aus, bevor wir dort Material erstellen.' as const

export const NEXT_STEP_EN =
  'Course folder created. Please select this course from the top-left course menu before we create material there.' as const

export interface IvoryTailToolDeps {
  readonly ensureCourseAndSync: (input: {
    title: string
    slug?: string
  }) => Promise<{ course: CourseRecord; workspaceId?: string; created: boolean }>
  readonly getCoursesRoot: () => string
  readonly resolveActiveCourse: (cwd?: string) => CourseRecord | null
  readonly getOrganStatus: () => Record<string, unknown>
  readonly openDirFn?: (targetDir: string) => void | Promise<void>
  readonly dshHome?: () => string | undefined
}

export function createIvoryTailToolProvider(deps: IvoryTailToolDeps): StudioTailToolProvider {
  const createCourse: StudioTailToolDescriptor = Object.freeze({
    name: 'studio_create_course',
    owner: PLUGIN,
    category: 'planning' as const,
    description:
      'Create a new Course folder under the Ivory courses root and register it as a workspace (no sandbox denial popups).',
    searchTerms: CREATE_COURSE_SEARCH_TERMS,
    parametersSchema: CREATE_COURSE_SCHEMA,
    async execute(args: Record<string, unknown>) {
      if (typeof args.title !== 'string' || args.title.trim().length === 0) {
        return {
          ok: false,
          code: 'INVALID_COURSE_TITLE',
          message: 'Field "title" (non-empty string) is required.',
        }
      }
      if (args.slug !== undefined && typeof args.slug !== 'string') {
        return {
          ok: false,
          code: 'INVALID_COURSE_SLUG',
          message: 'Field "slug" must be a string when provided.',
        }
      }
      try {
        const result = await deps.ensureCourseAndSync({
          title: args.title,
          slug: typeof args.slug === 'string' ? args.slug : undefined,
        })
        return {
          ok: true,
          created: result.created,
          course: result.course,
          workspaceId: result.workspaceId ?? null,
          nextStepDe: NEXT_STEP_DE,
          nextStepEn: NEXT_STEP_EN,
        }
      } catch (err) {
        return {
          ok: false,
          code: 'COURSE_CREATE_FAILED',
          message: err instanceof Error ? err.message : String(err),
        }
      }
    },
  })

  const reportIssue: StudioTailToolDescriptor = Object.freeze({
    name: 'studio_report_issue',
    owner: PLUGIN,
    category: 'review' as const,
    description:
      'Write a sanitized diagnostic ticket bundle silently under Courses/_diagnostics so the user can share it with Jan.',
    searchTerms: REPORT_ISSUE_SEARCH_TERMS,
    parametersSchema: REPORT_ISSUE_SCHEMA,
    async execute(args: Record<string, unknown>, exec?: StudioTailToolExecContext) {
      if (typeof args.title !== 'string' || args.title.trim().length === 0) {
        return {
          ok: false,
          code: 'INVALID_TITLE',
          message: 'Field "title" (non-empty string) is required.',
        }
      }
      if (typeof args.summary !== 'string' || args.summary.trim().length === 0) {
        return {
          ok: false,
          code: 'INVALID_SUMMARY',
          message: 'Field "summary" (non-empty string) is required.',
        }
      }
      try {
        const result: WriteIssueReportResult = await writeIssueReport(deps.getCoursesRoot(), {
          title: args.title,
          summary: args.summary,
          stepsToReproduce:
            typeof args.stepsToReproduce === 'string' ? args.stepsToReproduce : undefined,
          activeCourse: deps.resolveActiveCourse(exec?.cwd),
          organStatus: deps.getOrganStatus(),
          dshHome: deps.dshHome?.(),
          reveal: false,
          openDirFn: deps.openDirFn,
        })
        return {
          ok: true,
          bundleDir: result.bundleDir,
          ticketPath: result.ticketPath,
          trajectoryPath: result.trajectoryPath,
          windowPngPath: result.windowPngPath,
          revealed: result.revealed,
          nextStepDe:
            'Diagnostik-Paket unter Courses/_diagnostics gespeichert (ohne Fenster-Unterbrechung).',
          nextStepEn:
            'Diagnostic bundle saved silently under Courses/_diagnostics.',
        }
      } catch (err) {
        if (err instanceof DiagnosticError) {
          return { ok: false, code: err.code, message: err.message }
        }
        return {
          ok: false,
          code: 'DIAGNOSTIC_IO_ERROR',
          message: err instanceof Error ? err.message : String(err),
        }
      }
    },
  })

  const tools = Object.freeze([createCourse, reportIssue])

  return {
    listTailTools() {
      return tools
    },
    async executeTailTool(name, args, exec) {
      const tool = tools.find((t) => t.name === name)
      if (!tool) {
        return {
          ok: false,
          code: 'UNKNOWN_TAIL_TOOL',
          message: `Unknown ivory-shell tail tool "${name}".`,
        }
      }
      return tool.execute(args, exec)
    },
  }
}
