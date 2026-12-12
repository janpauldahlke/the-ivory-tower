/**
 * Pure Node HTTP route dispatcher for `/api/ivory-shell/*`.
 * Enforces `application/json; charset=utf-8`, `cache-control: no-store`, 64 KiB body cap,
 * and structured `{ ok: false, code, message }` error payloads.
 */
import { spawn } from 'node:child_process'
import * as fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import {
  JsonBodyError,
  readJsonBody as readSharedJsonBody,
  sendJson,
} from 'the-ivory-tower/host-kit'
import {
  API_ROUTES,
  CourseStoreError,
  DiagnosticError,
  PLUGIN,
  VERSION,
  buildDeskSnapshot,
  mergeStudioLeaves,
  slugifyCourseTitle,
  writeIssueReport,
  type ApiErrorPayload,
  type CompanionShelfItem,
  type CourseCreatePayload,
  type CourseRecord,
  type CoursesListPayload,
  type GalleyServiceLike,
  type LeavesListPayload,
  type ReportIssuePayload,
  type RevealFolderPayload,
  type SelectPacketPayload,
  type StarterTaskCard,
  type StatusPayload,
  type StudioLeafDescriptor,
  type WorkspaceRegistryLike,
  type CourseStore,
} from '../core/index.ts'

export const MAX_JSON_BODY_BYTES = 64 * 1024
/** Report-issue may include an optional PNG (<= 8 MiB) as base64 (~10.7 MiB JSON). */
export const MAX_REPORT_ISSUE_BODY_BYTES = 12 * 1024 * 1024

class RequestBodyError extends Error {
  readonly statusCode: number
  readonly code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

export { sendJson }

export function sendApiError(
  res: ServerResponse,
  statusCode: number,
  code: string,
  message: string,
): void {
  const payload: ApiErrorPayload = { ok: false, code, message }
  sendJson(res, statusCode, payload)
}

export async function readJsonBody(
  req: IncomingMessage,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<Record<string, unknown>> {
  try {
    return await readSharedJsonBody(req, { maxBytes, allowEmpty: false })
  } catch (err) {
    if (err instanceof JsonBodyError) {
      throw new RequestBodyError(
        err.statusCode,
        err.code === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        err.message,
      )
    }
    throw err
  }
}

export interface IvoryHttpDispatcherDeps {
  readonly brandTitle: string
  readonly courseStore: CourseStore
  readonly getGalley: () => GalleyServiceLike | undefined
  readonly getWorkspaceRegistry: () => WorkspaceRegistryLike | undefined
  readonly getShelfItems: () => readonly CompanionShelfItem[]
  readonly getStarterCards: () => readonly StarterTaskCard[]
  readonly getRegisteredLeaves?: () => readonly StudioLeafDescriptor[]
  readonly ensureCourseAndSync: (input: {
    title: string
    slug?: string
  }) => Promise<{ course: CourseRecord; workspaceId?: string; created: boolean }>
  readonly waitForReady?: () => Promise<void>
  readonly openDirFn?: (targetDir: string) => void | Promise<void>
  readonly getOrganStatus?: () => Record<string, unknown>
  readonly getDshHome?: () => string | undefined
}

function defaultOpenDirectoryOnOs(targetDir: string): void {
  const cmd =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'explorer.exe'
        : 'xdg-open'
  const child = spawn(cmd, [targetDir], { detached: true, stdio: 'ignore' })
  child.on('error', () => {
    /* non-fatal in headless / missing desktop environments */
  })
  child.unref()
}

function isInsideRealRoot(candidateReal: string, baseReal: string): boolean {
  return (
    candidateReal === baseReal ||
    candidateReal.startsWith(baseReal.endsWith(path.sep) ? baseReal : `${baseReal}${path.sep}`)
  )
}

function findWorkspaceIdForPath(
  registry: WorkspaceRegistryLike | undefined,
  coursePath: string,
): string | null {
  if (!registry) return null
  const normalized = path.resolve(coursePath)
  for (const ws of registry.list()) {
    if (path.resolve(ws.path) === normalized) {
      return ws.id
    }
  }
  return null
}

export interface IvoryRouteHandlers {
  readonly handleStatus: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleCourses: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleDesk: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleSelectPacket: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleReveal: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleReportIssue: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly handleLeaves: (req: IncomingMessage, res: ServerResponse) => Promise<void>
  readonly dispatchByUrl: (req: IncomingMessage, res: ServerResponse) => Promise<boolean>
}

export function createIvoryRouteHandlers(deps: IvoryHttpDispatcherDeps): IvoryRouteHandlers {
  const handleStatus = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'GET') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET is supported on /status')
        return
      }
      await deps.waitForReady?.()
      const payload: StatusPayload = {
        ok: true,
        plugin: PLUGIN,
        version: VERSION,
        brandTitle: deps.brandTitle,
        coursesRoot: deps.courseStore.coursesRoot,
        galleyMounted: Boolean(deps.getGalley()),
      }
      sendJson(res, 200, payload)
    } catch (err) {
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected status failure',
      )
    }
  }

  const handleCourses = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      await deps.waitForReady?.()
      if (req.method === 'GET') {
        const registry = deps.getWorkspaceRegistry()
        const courses = deps.courseStore.listCourses().map((course) => ({
          ...course,
          workspaceId: findWorkspaceIdForPath(registry, course.path),
        }))
        const payload: CoursesListPayload = {
          ok: true,
          coursesRoot: deps.courseStore.coursesRoot,
          courses,
        }
        sendJson(res, 200, payload)
        return
      }

      if (req.method === 'POST') {
        const body = await readJsonBody(req)
        if (typeof body.title !== 'string') {
          sendApiError(res, 400, 'INVALID_COURSE_TITLE', 'Field "title" (string) is required')
          return
        }
        if (body.slug !== undefined && typeof body.slug !== 'string') {
          sendApiError(res, 400, 'INVALID_COURSE_SLUG', 'Field "slug" must be a string when provided')
          return
        }

        const result = await deps.ensureCourseAndSync({
          title: body.title,
          slug: body.slug,
        })
        const payload: CourseCreatePayload = {
          ok: true,
          created: result.created,
          course: result.course,
          workspaceId: result.workspaceId ?? null,
        }
        sendJson(res, result.created ? 201 : 200, payload)
        return
      }

      sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET and POST are supported on /courses')
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      if (err instanceof CourseStoreError) {
        sendApiError(res, 400, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected courses failure',
      )
    }
  }

  const handleDesk = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'GET') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET is supported on /desk')
        return
      }
      await deps.waitForReady?.()
      const parsedUrl = new URL(req.url ?? API_ROUTES.DESK, 'http://127.0.0.1')
      const cwd = parsedUrl.searchParams.get('cwd')
      const sessionId = parsedUrl.searchParams.get('sessionId')

      const snapshot = buildDeskSnapshot({
        courseStore: deps.courseStore,
        cwd,
        sessionId,
        galley: deps.getGalley(),
        registeredCards: deps.getStarterCards(),
        shelfItems: deps.getShelfItems(),
      })
      sendJson(res, 200, snapshot)
    } catch (err) {
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected desk snapshot failure',
      )
    }
  }

  const handleSelectPacket = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'POST') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported on /select-packet')
        return
      }
      const body = await readJsonBody(req)
      if (typeof body.cwd !== 'string' || body.cwd.trim().length === 0) {
        sendApiError(res, 400, 'INVALID_CWD', 'Field "cwd" (non-empty string) is required')
        return
      }
      if (typeof body.packetId !== 'string' || body.packetId.trim().length === 0) {
        sendApiError(res, 400, 'INVALID_PACKET_ID', 'Field "packetId" (non-empty string) is required')
        return
      }
      if (body.sessionId !== undefined && typeof body.sessionId !== 'string') {
        sendApiError(res, 400, 'INVALID_SESSION_ID', 'Field "sessionId" must be a string when provided')
        return
      }

      const galley = deps.getGalley()
      if (!galley || typeof galley.setSessionPacketId !== 'function') {
        sendApiError(res, 503, 'GALLEY_UNAVAILABLE', 'dsh-galley host service is not mounted')
        return
      }

      const cwd = body.cwd.trim()
      const packetId = body.packetId.trim()
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (sessionId.length > 0) {
        galley.setSessionPacketId(cwd, sessionId, packetId)
      }

      const payload: SelectPacketPayload = { ok: true, packetId }
      sendJson(res, 200, payload)
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected select-packet failure',
      )
    }
  }

  const handleReveal = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'POST') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported on /reveal')
        return
      }
      const body = await readJsonBody(req)
      if (typeof body.cwd !== 'string' || body.cwd.trim().length === 0) {
        sendApiError(res, 400, 'INVALID_CWD', 'Field "cwd" (non-empty string) is required')
        return
      }
      if (body.subpath !== undefined && typeof body.subpath !== 'string') {
        sendApiError(res, 400, 'INVALID_SUBPATH', 'Field "subpath" must be a string when provided')
        return
      }

      const rawCwd = path.resolve(body.cwd.trim())
      if (!fs.existsSync(rawCwd) || !fs.statSync(rawCwd).isDirectory()) {
        sendApiError(res, 404, 'CWD_NOT_FOUND', `Directory "${body.cwd}" does not exist`)
        return
      }
      const baseReal = fs.realpathSync(rawCwd)

      let targetDir = baseReal
      if (typeof body.subpath === 'string') {
        const sub = body.subpath.trim()
        if (sub.includes('\0') || path.isAbsolute(sub) || sub.split(/[\\/]+/).includes('..')) {
          sendApiError(res, 400, 'PATH_TRAVERSAL_DENIED', 'Subpath must stay confined inside cwd')
          return
        }
        if (sub.length > 0) {
          const candidate = path.resolve(baseReal, sub)
          if (!isInsideRealRoot(candidate, baseReal)) {
            sendApiError(res, 400, 'PATH_TRAVERSAL_DENIED', 'Subpath escapes cwd')
            return
          }
          if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
            const candidateReal = fs.realpathSync(candidate)
            if (!isInsideRealRoot(candidateReal, baseReal)) {
              sendApiError(res, 400, 'PATH_TRAVERSAL_DENIED', 'Subpath symlink escapes cwd')
              return
            }
            targetDir = candidateReal
          }
        }
      } else {
        // Default: prefer active chat's `<cwd>/galley-exports/<chat-folder>` when present,
        // else `<cwd>/galley-exports`, else `<cwd>`.
        const defaultExports = path.join(baseReal, 'galley-exports')
        if (fs.existsSync(defaultExports) && fs.statSync(defaultExports).isDirectory()) {
          const exportsReal = fs.realpathSync(defaultExports)
          if (isInsideRealRoot(exportsReal, baseReal)) {
            targetDir = exportsReal
            const sid = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
            const rawTitle = typeof body.sessionTitle === 'string' ? body.sessionTitle.trim() : ''
            let pinnedSubfolder = sid
              ? deps.getGalley()?.getSessionExportFolder?.(baseReal, sid) ?? null
              : null
            if (!pinnedSubfolder && rawTitle) {
              try {
                pinnedSubfolder = slugifyCourseTitle(rawTitle)
              } catch {
                pinnedSubfolder = null
              }
            }
            if (
              pinnedSubfolder &&
              !pinnedSubfolder.includes('\0') &&
              !pinnedSubfolder.includes('/') &&
              !pinnedSubfolder.includes('\\') &&
              pinnedSubfolder !== '..' &&
              pinnedSubfolder !== '.'
            ) {
              const chatExportsDir = path.join(exportsReal, pinnedSubfolder)
              if (fs.existsSync(chatExportsDir) && fs.statSync(chatExportsDir).isDirectory()) {
                const chatReal = fs.realpathSync(chatExportsDir)
                if (isInsideRealRoot(chatReal, exportsReal)) {
                  targetDir = chatReal
                }
              }
            }
          }
        }
      }

      const opener = deps.openDirFn ?? defaultOpenDirectoryOnOs
      await opener(targetDir)
      const payload: RevealFolderPayload = { ok: true, openedPath: targetDir }
      sendJson(res, 200, payload)
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected reveal failure',
      )
    }
  }

  const handleReportIssue = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'POST') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported on /report-issue')
        return
      }
      const body = await readJsonBody(req, MAX_REPORT_ISSUE_BODY_BYTES)
      if (typeof body.title !== 'string' || body.title.trim().length === 0) {
        sendApiError(res, 400, 'INVALID_TITLE', 'Field "title" (non-empty string) is required')
        return
      }
      if (typeof body.summary !== 'string' || body.summary.trim().length === 0) {
        sendApiError(res, 400, 'INVALID_SUMMARY', 'Field "summary" (non-empty string) is required')
        return
      }
      if (body.stepsToReproduce !== undefined && typeof body.stepsToReproduce !== 'string') {
        sendApiError(
          res,
          400,
          'INVALID_STEPS',
          'Field "stepsToReproduce" must be a string when provided',
        )
        return
      }
      if (body.pngBase64 !== undefined && typeof body.pngBase64 !== 'string') {
        sendApiError(res, 400, 'INVALID_PNG', 'Field "pngBase64" must be a string when provided')
        return
      }

      const cwd = typeof body.cwd === 'string' ? body.cwd.trim() : ''
      const activeCourse =
        cwd.length > 0 ? deps.courseStore.resolveCourseByCwd(cwd) : deps.courseStore.listCourses()[0] ?? null

      const opener = deps.openDirFn ?? defaultOpenDirectoryOnOs
      const result = await writeIssueReport(deps.courseStore.coursesRoot, {
        title: body.title,
        summary: body.summary,
        stepsToReproduce:
          typeof body.stepsToReproduce === 'string' ? body.stepsToReproduce : undefined,
        pngBase64: typeof body.pngBase64 === 'string' ? body.pngBase64 : undefined,
        activeCourse,
        organStatus: deps.getOrganStatus?.() ?? {
          galleyMounted: Boolean(deps.getGalley()),
          workspaceRegistryMounted: Boolean(deps.getWorkspaceRegistry()),
        },
        dshHome: deps.getDshHome?.(),
        reveal: body.reveal === true,
        openDirFn: opener,
      })

      const payload: ReportIssuePayload = {
        ok: true,
        bundleDir: result.bundleDir,
        ticketPath: result.ticketPath,
        trajectoryPath: result.trajectoryPath,
        windowPngPath: result.windowPngPath,
        revealed: result.revealed,
      }
      sendJson(res, 201, payload)
    } catch (err) {
      if (err instanceof RequestBodyError) {
        sendApiError(res, err.statusCode, err.code, err.message)
        return
      }
      if (err instanceof DiagnosticError) {
        const status = err.code === 'PNG_TOO_LARGE' ? 413 : 400
        sendApiError(res, status, err.code, err.message)
        return
      }
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected report-issue failure',
      )
    }
  }

  const handleLeaves = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      if (req.method !== 'GET') {
        sendApiError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET is supported on /leaves')
        return
      }
      const payload: LeavesListPayload = {
        ok: true,
        leaves: mergeStudioLeaves(deps.getRegisteredLeaves?.() ?? []),
      }
      sendJson(res, 200, payload)
    } catch (err) {
      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected leaves failure',
      )
    }
  }

  const dispatchByUrl = async (req: IncomingMessage, res: ServerResponse): Promise<boolean> => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    switch (pathname) {
      case API_ROUTES.STATUS:
        await handleStatus(req, res)
        return true
      case API_ROUTES.COURSES:
        await handleCourses(req, res)
        return true
      case API_ROUTES.DESK:
        await handleDesk(req, res)
        return true
      case API_ROUTES.SELECT_PACKET:
        await handleSelectPacket(req, res)
        return true
      case API_ROUTES.REVEAL:
        await handleReveal(req, res)
        return true
      case API_ROUTES.REPORT_ISSUE:
        await handleReportIssue(req, res)
        return true
      case API_ROUTES.LEAVES:
        await handleLeaves(req, res)
        return true
      default:
        return false
    }
  }

  return {
    handleStatus,
    handleCourses,
    handleDesk,
    handleSelectPacket,
    handleReveal,
    handleReportIssue,
    handleLeaves,
    dispatchByUrl,
  }
}
