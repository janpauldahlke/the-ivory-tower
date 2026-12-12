/**
 * Lightweight browser store, locale hook, session/turn-busy selector, and UI service helpers
 * for `dsh-ivory-shell` (`lib/client.js`).
 *
 * Strictly zero `node:*` imports; only `react` and type-only `@deepseek-ai/*` contracts.
 */
import { useEffect, useRef, useState } from 'react'
import type {
  ClientLayoutServiceLike,
  ClientSidebarRightServiceLike,
  ClientUiWorkspaceServiceLike,
  ClientWorkspacesServiceLike,
  Context,
} from '@deepseek-ai/cordis'
import type {
  SessionEntrySnap,
  SessionStatusMapSnap,
  SessionsSnap,
  SlotStandardPropsLike,
  WorkspaceItemSnap,
  WorkspacesSnap,
} from '@deepseek-ai/dsh-client-ui-slots'
import {
  API_ROUTES,
  type CourseCreatePayload,
  type CourseRecord,
  type CoursesListPayload,
  type DeskSnapshotPayload,
  type RevealFolderPayload,
  type SelectPacketPayload,
  type StatusPayload,
} from '../shared/types.ts'
import { BUILTIN_STARTER_CARDS } from '../core/desk.ts'
import {
  COURSE_SELECT_REFRESH_THROTTLE_MS,
  createThrottledFn,
} from '../core/reactivity.ts'
import { normalizeLocale, type IvoryLocale } from '../shared/i18n.ts'

export { COURSE_SELECT_REFRESH_THROTTLE_MS, createThrottledFn }

export type ClientCourseItem = CourseRecord & { readonly workspaceId: string | null }

export interface IvoryClientState {
  readonly brandTitle: string
  readonly coursesRoot: string | null
  readonly galleyMounted: boolean
  readonly courses: readonly ClientCourseItem[]
  readonly deskByKey: Readonly<Record<string, DeskSnapshotPayload>>
}

const INITIAL_STATE: IvoryClientState = Object.freeze({
  brandTitle: 'IVORY TOWER',
  coursesRoot: null,
  galleyMounted: false,
  courses: [],
  deskByKey: {},
})

export function makeDeskKey(cwd: string | null | undefined, sessionId: string | null | undefined): string {
  return `${cwd ?? ''}::${sessionId ?? ''}`
}

export function fallbackDeskSnapshot(cwd: string | null): DeskSnapshotPayload {
  return {
    ok: true,
    cwd,
    course: null,
    activePacketId: null,
    documents: [],
    starterCards: BUILTIN_STARTER_CARDS,
    shelfItems: [],
    galleyMounted: false,
  }
}

export interface IvoryDeskStore {
  getSnapshot(): IvoryClientState
  subscribe(listener: () => void): () => void
  refreshBootstrap(): Promise<void>
  refreshDesk(cwd: string | null, sessionId?: string | null): Promise<DeskSnapshotPayload | null>
  createCourse(title: string): Promise<CourseCreatePayload | null>
  selectPacket(params: {
    cwd: string
    sessionId?: string
    packetId: string
  }): Promise<SelectPacketPayload | null>
  revealOnDisk(params: {
    cwd: string
    subpath?: string
    sessionId?: string
    sessionTitle?: string
  }): Promise<RevealFolderPayload | null>
  dispose(): void
}

export function createIvoryDeskStore(fetchImpl?: typeof fetch): IvoryDeskStore {
  let state: IvoryClientState = INITIAL_STATE
  let disposed = false
  const listeners = new Set<() => void>()

  const getFetch = (): typeof fetch | undefined => {
    if (fetchImpl) return fetchImpl
    if (typeof globalThis.fetch === 'function') return globalThis.fetch.bind(globalThis)
    return undefined
  }

  const emit = (next: IvoryClientState): void => {
    if (disposed) return
    state = next
    for (const listener of listeners) {
      try {
        listener()
      } catch {
        // Keep other subscribers healthy
      }
    }
  }

  const refreshBootstrap = async (): Promise<void> => {
    const f = getFetch()
    if (!f || disposed) return
    try {
      const [statusRes, coursesRes] = await Promise.all([
        f(API_ROUTES.STATUS, { headers: { accept: 'application/json' } }),
        f(API_ROUTES.COURSES, { headers: { accept: 'application/json' } }),
      ])

      let nextBrandTitle = state.brandTitle
      let nextCoursesRoot = state.coursesRoot
      let nextGalleyMounted = state.galleyMounted
      let nextCourses = state.courses

      if (statusRes.ok) {
        const statusJson = (await statusRes.json()) as StatusPayload
        if (statusJson && statusJson.ok) {
          nextBrandTitle = statusJson.brandTitle || nextBrandTitle
          nextCoursesRoot = statusJson.coursesRoot || nextCoursesRoot
          nextGalleyMounted = Boolean(statusJson.galleyMounted)
        }
      }

      if (coursesRes.ok) {
        const coursesJson = (await coursesRes.json()) as CoursesListPayload
        if (coursesJson && coursesJson.ok && Array.isArray(coursesJson.courses)) {
          nextCourses = coursesJson.courses
          nextCoursesRoot = coursesJson.coursesRoot || nextCoursesRoot
        }
      }

      emit({
        ...state,
        brandTitle: nextBrandTitle,
        coursesRoot: nextCoursesRoot,
        galleyMounted: nextGalleyMounted,
        courses: nextCourses,
      })
    } catch {
      // Offline / transient network errors stay silent and non-fatal
    }
  }

  const refreshDesk = async (
    cwd: string | null,
    sessionId?: string | null,
  ): Promise<DeskSnapshotPayload | null> => {
    const f = getFetch()
    if (!f || disposed) return null
    try {
      const params = new URLSearchParams()
      if (cwd) params.set('cwd', cwd)
      if (sessionId) params.set('sessionId', sessionId)
      const qs = params.toString()
      const url = qs ? `${API_ROUTES.DESK}?${qs}` : API_ROUTES.DESK
      const res = await f(url, { headers: { accept: 'application/json' } })
      if (!res.ok) return null
      const snap = (await res.json()) as DeskSnapshotPayload
      if (!snap || !snap.ok) return null

      const key = makeDeskKey(cwd, sessionId)
      emit({
        ...state,
        galleyMounted: snap.galleyMounted,
        deskByKey: {
          ...state.deskByKey,
          [key]: snap,
        },
      })
      return snap
    } catch {
      return null
    }
  }

  const createCourse = async (title: string): Promise<CourseCreatePayload | null> => {
    const f = getFetch()
    if (!f || disposed) return null
    try {
      const res = await f(API_ROUTES.COURSES, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ title }),
      })
      if (!res.ok) return null
      const created = (await res.json()) as CourseCreatePayload
      if (!created || !created.ok) return null
      await refreshBootstrap()
      await refreshDesk(created.course.path, null)
      return created
    } catch {
      return null
    }
  }

  const selectPacket = async (params: {
    cwd: string
    sessionId?: string
    packetId: string
  }): Promise<SelectPacketPayload | null> => {
    const f = getFetch()
    if (!f || disposed) return null

    // Optimistic activePacketId update for instant shelf feedback
    const key = makeDeskKey(params.cwd, params.sessionId)
    const prevDesk = state.deskByKey[key]
    if (prevDesk) {
      emit({
        ...state,
        deskByKey: {
          ...state.deskByKey,
          [key]: {
            ...prevDesk,
            activePacketId: params.packetId,
          },
        },
      })
    }

    try {
      const res = await f(API_ROUTES.SELECT_PACKET, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(params),
      })
      if (!res.ok) return null
      const body = (await res.json()) as SelectPacketPayload
      if (!body || !body.ok) return null
      await refreshDesk(params.cwd, params.sessionId ?? null)
      return body
    } catch {
      return null
    }
  }

  const revealOnDisk = async (params: {
    cwd: string
    subpath?: string
    sessionId?: string
    sessionTitle?: string
  }): Promise<RevealFolderPayload | null> => {
    const f = getFetch()
    if (!f || disposed) return null
    try {
      const res = await f(API_ROUTES.REVEAL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(params),
      })
      if (!res.ok) return null
      const body = (await res.json()) as RevealFolderPayload
      return body && body.ok ? body : null
    } catch {
      return null
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    refreshBootstrap,
    refreshDesk,
    createCourse,
    selectPacket,
    revealOnDisk,
    dispose() {
      disposed = true
      listeners.clear()
    },
  }
}

export function useIvoryStoreSnapshot(store: IvoryDeskStore): IvoryClientState {
  const [snap, setSnap] = useState<IvoryClientState>(() => store.getSnapshot())
  useEffect(() => {
    setSnap(store.getSnapshot())
    return store.subscribe(() => {
      setSnap(store.getSnapshot())
    })
  }, [store])
  return snap
}

export function useDeskSnapshot(
  store: IvoryDeskStore,
  cwd: string | null,
  sessionId: string | undefined,
  isTurnBusy: boolean,
): DeskSnapshotPayload {
  const clientState = useIvoryStoreSnapshot(store)
  const key = makeDeskKey(cwd, sessionId)

  useEffect(() => {
    void store.refreshDesk(cwd, sessionId ?? null)
    if (typeof window === 'undefined') return undefined
    const timer = window.setInterval(() => {
      void store.refreshDesk(cwd, sessionId ?? null)
    }, 2500)
    return () => {
      window.clearInterval(timer)
    }
  }, [store, cwd, sessionId, isTurnBusy])

  return clientState.deskByKey[key] ?? fallbackDeskSnapshot(cwd)
}

export const UI_ZOOM_STORAGE_KEY = 'ivory-shell:ui-zoom'
export const UI_ZOOM_FACTORS = Object.freeze([0.85, 0.9, 1, 1.1, 1.25, 1.4] as const)
export type UiZoomFactor = (typeof UI_ZOOM_FACTORS)[number]

export interface IvoryDesktopUpdateCheckResult {
  readonly ok: boolean
  readonly status: 'up-to-date' | 'update-available' | 'error'
  readonly currentVersion: string
  readonly latestVersion?: string
  readonly releaseUrl?: string
  readonly downloadUrl?: string
  readonly releaseNotesSummary?: string
  readonly error?: string
}

export interface IvoryDesktopBridge {
  readonly isDesktop?: boolean
  readonly platform?: string
  readonly arch?: string
  readonly getAppVersion?: () => Promise<string>
  readonly checkForUpdates?: (opts?: { force?: boolean }) => Promise<IvoryDesktopUpdateCheckResult>
  readonly openExternalUrl?: (url: string) => Promise<{ readonly ok: boolean; readonly error?: string }>
  setCourseTitle?(title: string): void
  setZoomFactor?(factor: number): void
  captureWindowScreenshot?(): Promise<string | null | undefined> | string | null | undefined
}

export function getIvoryDesktopBridge(): IvoryDesktopBridge | undefined {
  try {
    const winBridge =
      typeof window !== 'undefined'
        ? (window as unknown as { __IVORY_DESKTOP__?: IvoryDesktopBridge }).__IVORY_DESKTOP__
        : undefined
    if (winBridge) return winBridge
    return (globalThis as { __IVORY_DESKTOP__?: IvoryDesktopBridge }).__IVORY_DESKTOP__
  } catch {
    return undefined
  }
}

/**
 * Full UI reactivity sweep (`#E10`): refresh bootstrap + desk on turn-end, window/document
 * focus/visibility, active cwd/session transitions, and (via returned handler) Course select
 * focus/mousedown (throttled ~1500 ms).
 */
export function useDeskReactivity(
  store: IvoryDeskStore,
  activeCwd: string | null,
  activeSessionId: string | undefined,
  anySessionBusy: boolean,
  isTurnBusy: boolean,
): { readonly onCourseSelectEngage: () => void } {
  const prevBusyRef = useRef<{ any: boolean; turn: boolean }>({
    any: anySessionBusy,
    turn: isTurnBusy,
  })
  const latestRef = useRef({ store, activeCwd, activeSessionId })
  latestRef.current = { store, activeCwd, activeSessionId }

  const refreshBoth = (): void => {
    const cur = latestRef.current
    void cur.store.refreshBootstrap()
    void cur.store.refreshDesk(cur.activeCwd, cur.activeSessionId ?? null)
  }

  // activeCwd / activeSessionId transitions
  useEffect(() => {
    refreshBoth()
  }, [store, activeCwd, activeSessionId])

  // Turn end: anySessionBusy or isTurnBusy transitioning true → false
  useEffect(() => {
    const prev = prevBusyRef.current
    const anyEnded = prev.any && !anySessionBusy
    const turnEnded = prev.turn && !isTurnBusy
    prevBusyRef.current = { any: anySessionBusy, turn: isTurnBusy }
    if (anyEnded || turnEnded) {
      refreshBoth()
    }
  }, [store, anySessionBusy, isTurnBusy, activeCwd, activeSessionId])

  // Window focus & document visibilitychange
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
    const onFocus = (): void => {
      refreshBoth()
    }
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') refreshBoth()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [store, activeCwd, activeSessionId])

  const onCourseSelectEngage = useRef(
    createThrottledFn(() => {
      refreshBoth()
    }, COURSE_SELECT_REFRESH_THROTTLE_MS),
  ).current

  return { onCourseSelectEngage }
}

export function syncCourseTitleToDesktop(courseTitle: string): void {
  try {
    getIvoryDesktopBridge()?.setCourseTitle?.(courseTitle)
  } catch {
    /* Electron bridge optional */
  }
}

export function readStoredZoomFactor(
  storage?: { getItem?(key: string): string | null } | null,
): UiZoomFactor {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null)
    const raw = s?.getItem?.(UI_ZOOM_STORAGE_KEY)
    const n = raw ? Number(raw) : 1
    if (UI_ZOOM_FACTORS.includes(n as UiZoomFactor)) return n as UiZoomFactor
  } catch {
    /* ignore */
  }
  return 1
}

export function applyUiZoomFactor(
  factor: UiZoomFactor,
  storage?: { setItem?(key: string, value: string): void } | null,
): void {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null)
    s?.setItem?.(UI_ZOOM_STORAGE_KEY, String(factor))
  } catch {
    /* ignore restricted storage */
  }
  try {
    const desktop = getIvoryDesktopBridge()
    if (desktop && typeof desktop.setZoomFactor === 'function') {
      desktop.setZoomFactor(factor)
      return
    }
  } catch {
    /* fall through to CSS zoom */
  }
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.zoom = String(factor)
    }
  } catch {
    /* ignore */
  }
}

export function safeClientGet<T>(ctx: Context, key: string): T | undefined {
  try {
    if (typeof ctx.get === 'function') return ctx.get<T>(key)
    return (ctx as Record<string, unknown>)[key] as T | undefined
  } catch {
    return undefined
  }
}

export function readCurrentLocale(ctx: Context): IvoryLocale {
  const locSvc = safeClientGet<
    Context['locale'] & { getSnapshot?: () => { active?: string; locale?: string } }
  >(ctx, 'locale')
  const snap = locSvc?.getSnapshot?.()
  const explicit = [snap?.active, snap?.locale, locSvc?.current, locSvc?.locale, locSvc?.getLocale?.()].find(
    (v): v is string => typeof v === 'string' && v.trim().length > 0,
  )
  const raw = explicit ?? (typeof navigator !== 'undefined' ? navigator.language : 'en')
  return normalizeLocale(raw)
}

export function useIvoryLocale(ctx: Context): IvoryLocale {
  const [locale, setLocale] = useState<IvoryLocale>(() => readCurrentLocale(ctx))
  useEffect(() => {
    const sync = () => {
      const next = readCurrentLocale(ctx)
      setLocale(next)
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.lang = next
      }
    }
    sync()
    const locSvc = safeClientGet<Context['locale']>(ctx, 'locale')
    if (locSvc && typeof locSvc.subscribe === 'function') {
      return locSvc.subscribe(sync)
    }
    return undefined
  }, [ctx])
  return locale
}

// ── Standard Slot Props Resolution & Turn-Busy Lock Computation ──

const EMPTY_WORKSPACES: WorkspacesSnap = Object.freeze({
  items: [],
  archivedSessionIds: [],
  phase: 'ready',
})

const EMPTY_SESSIONS: SessionsSnap = Object.freeze({
  ids: [],
  byId: {},
  phase: 'ready',
})

const EMPTY_STATUS_MAP: SessionStatusMapSnap = new Map()

export interface ResolvedSlotRuntimeState {
  readonly workspaces: WorkspacesSnap
  readonly sessions: SessionsSnap
  readonly activeSessionId: string | undefined
  readonly activeSession: SessionEntrySnap | undefined
  readonly activeWorkspace: WorkspaceItemSnap | undefined
  readonly activeCwd: string | null
  readonly isTurnBusy: boolean
  readonly busySessionIds: readonly string[]
  readonly anySessionBusy: boolean
  readonly otherSessionBusy: boolean
}

function normalizeClientPath(p: string): string {
  return p.replace(/[\\/]+$/, '')
}

export function useResolvedSlotRuntimeState(props: SlotStandardPropsLike): ResolvedSlotRuntimeState {
  const workspaces = props.useWorkspaces ? props.useWorkspaces((s) => s) : EMPTY_WORKSPACES
  const sessions = props.useSessions ? props.useSessions((s) => s) : EMPTY_SESSIONS
  const statusMap = props.useSessionStatus ? props.useSessionStatus((s) => s) : EMPTY_STATUS_MAP

  return computeSlotRuntimeState(props.sessionId, workspaces, sessions, statusMap)
}

export function computeSlotRuntimeState(
  explicitSessionId: string | undefined,
  workspaces: WorkspacesSnap,
  sessions: SessionsSnap,
  statusMap: SessionStatusMapSnap,
): ResolvedSlotRuntimeState {
  let activeSessionId: string | undefined =
    typeof explicitSessionId === 'string' && explicitSessionId.length > 0
      ? explicitSessionId
      : undefined

  if (!activeSessionId) {
    for (const id of sessions.ids) {
      const entry = sessions.byId[id]
      if (entry && (entry.retainedBy?.mainView ?? 0) > 0) {
        activeSessionId = id
        break
      }
    }
  }

  const busySet = new Set<string>()
  for (const id of sessions.ids) {
    if (statusMap.get(id)?.running === true || sessions.byId[id]?.running === true) {
      busySet.add(id)
    }
  }
  if (typeof statusMap.forEach === 'function') {
    statusMap.forEach((val, id) => {
      if (val?.running === true) busySet.add(id)
    })
  }
  const busySessionIds = [...busySet]

  const activeSession = activeSessionId ? sessions.byId[activeSessionId] : undefined
  const isTurnBusy = Boolean(activeSessionId && busySet.has(activeSessionId))
  const anySessionBusy = busySessionIds.length > 0
  const otherSessionBusy = anySessionBusy && !isTurnBusy

  let activeWorkspace: WorkspaceItemSnap | undefined
  if (activeSessionId) {
    activeWorkspace = workspaces.items.find((w) => w.sessionIds.includes(activeSessionId!))
  }
  if (!activeWorkspace && activeSession?.cwd) {
    const target = normalizeClientPath(activeSession.cwd)
    activeWorkspace = workspaces.items.find((w) => {
      const wp = normalizeClientPath(w.path)
      return target === wp || target.startsWith(`${wp}/`)
    })
  }
  if (!activeWorkspace && workspaces.items.length > 0) {
    activeWorkspace = workspaces.items[0]
  }

  const activeCwd = activeSession?.cwd || activeWorkspace?.path || null

  return {
    workspaces,
    sessions,
    activeSessionId,
    activeSession,
    activeWorkspace,
    activeCwd,
    isTurnBusy,
    busySessionIds,
    anySessionBusy,
    otherSessionBusy,
  }
}

// ── Defensive Client UI Service Actions ──

function getUiWorkspace(ctx: Context): ClientUiWorkspaceServiceLike | undefined {
  return safeClientGet<ClientUiWorkspaceServiceLike>(ctx, 'uiWorkspace')
}

function getWorkspacesService(ctx: Context): ClientWorkspacesServiceLike | undefined {
  return safeClientGet<ClientWorkspacesServiceLike>(ctx, 'workspaces')
}

function getSidebarRight(ctx: Context): ClientSidebarRightServiceLike | undefined {
  return safeClientGet<ClientSidebarRightServiceLike>(ctx, 'sidebarRight')
}

export function getClientLayoutService(ctx: Context): {
  selectPanel?: (panelId: string | null) => void
  toggleSidebar?: () => void
  openRightbar?: (track: boolean, fullscreen: boolean) => void
  closeRightbar?: () => void
} | null {
  try {
    return (
      safeClientGet<{
        selectPanel?: (panelId: string | null) => void
        toggleSidebar?: () => void
        openRightbar?: (track: boolean, fullscreen: boolean) => void
        closeRightbar?: () => void
      }>(ctx, 'layout') ?? null
    )
  } catch {
    return null
  }
}

export function restoreMainConversationPanel(ctx: Context): void {
  try {
    safeClientGet<ClientLayoutServiceLike>(ctx, 'layout')?.selectPanel?.(null)
  } catch {
    // Ignore when layout service is absent in isolated VM tests
  }
}

export function insertComposerMention(text: string): boolean {
  if (typeof document !== 'undefined') {
    const el = document.querySelector<HTMLElement>('[data-composer-input]')
    if (el) {
      el.focus()
      try {
        if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, text)) {
          return true
        }
      } catch {
        /* fall back to value/clipboard */
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length
        const end = el.selectionEnd ?? el.value.length
        const nextVal = el.value.slice(0, start) + text + el.value.slice(end)
        const proto =
          el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
        if (setter) setter.call(el, nextVal)
        else el.value = nextVal
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.setSelectionRange(start + text.length, start + text.length)
        return true
      }
    }
  }
  try {
    const clip = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } })
      .navigator?.clipboard
    void clip?.writeText?.(text)
  } catch {
    /* ignore */
  }
  return false
}

export function openRightTabSafe(ctx: Context, tabKind = 'galley'): void {
  try {
    const right = getSidebarRight(ctx)
    right?.openTab?.(tabKind, { destination: 'sidebar' })
  } catch {
    // Optional tab may not be registered when companion brick is absent
  }
}

async function resolveOrCreateWorkspaceId(
  ctx: Context,
  input: { workspaceId?: string | null; path: string; title?: string },
): Promise<string | null> {
  if (input.workspaceId) return input.workspaceId
  const wsSvc = getWorkspacesService(ctx)
  const snap = wsSvc?.getSnapshot?.()
  if (snap?.items) {
    const norm = normalizeClientPath(input.path)
    const found = snap.items.find((w) => normalizeClientPath(w.path) === norm)
    if (found) return found.workspaceId
  }
  if (wsSvc && typeof wsSvc.create === 'function') {
    const created = await wsSvc.create({ path: input.path, title: input.title })
    return created?.workspaceId ?? created?.id ?? null
  }
  return null
}

export async function switchActiveCourseWorkspace(
  ctx: Context,
  input: { workspaceId?: string | null; path: string; title?: string },
): Promise<void> {
  try {
    restoreMainConversationPanel(ctx)
    const wsId = await resolveOrCreateWorkspaceId(ctx, input)
    if (!wsId) return
    const uiWs = getUiWorkspace(ctx)
    await uiWs?.openWorkspace?.(wsId)
  } catch {
    // Non-fatal in isolated tests
  }
}

export async function startNewCourseSession(
  ctx: Context,
  input: {
    workspaceId?: string | null
    path: string
    title?: string
    prompt?: string
  },
): Promise<void> {
  try {
    restoreMainConversationPanel(ctx)
    const wsId = await resolveOrCreateWorkspaceId(ctx, input)
    if (!wsId) return
    const uiWs = getUiWorkspace(ctx)
    if (input.prompt && typeof uiWs?.startSession === 'function') {
      await uiWs.startSession(wsId, { prompt: input.prompt, whenDraftExists: 'replace' })
      return
    }
    if (typeof uiWs?.startSession === 'function') {
      await uiWs.startSession(wsId, { whenDraftExists: 'reuse' })
      return
    }
    await uiWs?.openWorkspace?.(wsId)
  } catch {
    // Non-fatal in isolated tests
  }
}

export async function openCourseConversation(ctx: Context, sessionId: string): Promise<void> {
  try {
    restoreMainConversationPanel(ctx)
    const uiWs = getUiWorkspace(ctx)
    await uiWs?.openSession?.(sessionId)
  } catch {
    // Non-fatal in isolated tests
  }
}
