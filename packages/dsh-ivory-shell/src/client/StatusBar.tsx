/**
 * Quiet Bottom Status Bar (`shell.bottom`, `priority: -10`).
 * Left: calm workspace/noun anchor (`{courseTitle}` + active Galley document proof summary).
 * Right: UI scale · `[Problem melden]` · polite `👁️ Follow` toggle + unified live execution pill.
 */
import { useEffect, useRef, useState } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { API_ROUTES } from '../shared/types.ts'
import { STATUS_DOT_GLYPHS, translate, type IvoryLocale } from '../shared/i18n.ts'
import type { DeskDocumentSummary, LiveStageActivity, LiveStageOrgan } from '../shared/types.ts'
import {
  SUPPORT_EMAIL,
  buildGithubIssueUrl,
  buildPlainReportText,
  buildSupportMailtoUrl,
} from '../core/reportLinks.ts'
import {
  UI_ZOOM_FACTORS,
  applyUiZoomFactor,
  getClientLayoutService,
  getIvoryDesktopBridge,
  readStoredZoomFactor,
  syncCourseTitleToDesktop,
  useDeskReactivity,
  type IvoryDeskStore,
  type UiZoomFactor,
  openRightTabSafe,
  useDeskSnapshot,
  useIvoryLocale,
  useResolvedSlotRuntimeState,
} from './deskClient.ts'

export const AUTO_FOLLOW_STORAGE_KEY = 'ivory-shell:auto-follow'

const VALID_ORGANS = new Set<string>(['web-missions', 'fundus', 'plates', 'galley'])

export function readAutoFollowPref(
  storage?: { getItem?(key: string): string | null } | null,
): boolean {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null)
    const raw = s?.getItem?.(AUTO_FOLLOW_STORAGE_KEY)
    if (raw === 'false' || raw === '0') return false
    return true
  } catch {
    return true
  }
}

export function writeAutoFollowPref(
  enabled: boolean,
  storage?: { setItem?(key: string, value: string): void } | null,
): void {
  try {
    const s = storage ?? (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null)
    s?.setItem?.(AUTO_FOLLOW_STORAGE_KEY, enabled ? 'true' : 'false')
  } catch {
    /* ignore restricted storage */
  }
}

export function shouldTriggerAutoFollow(params: {
  readonly autoFollow: boolean
  readonly isTurnBusy: boolean
  readonly sessionId: string | undefined
  readonly pausedSessionId: string | null
  readonly prevOrgan: LiveStageOrgan | null
  readonly nextOrgan: LiveStageOrgan | null
}): boolean {
  if (!params.autoFollow || !params.isTurnBusy || !params.sessionId || !params.nextOrgan) {
    return false
  }
  if (params.pausedSessionId === params.sessionId) {
    return false
  }
  return params.prevOrgan !== params.nextOrgan
}

export function isManualRightbarTabTarget(target: unknown): boolean {
  const el = target as { closest?: (selector: string) => unknown } | null
  if (!el || typeof el.closest !== 'function') return false
  return Boolean(
    el.closest('[data-sidebar-right] [role="tab"]') ||
      el.closest('[data-sidebar-right] header') ||
      el.closest('[role="tablist"] [role="tab"]'),
  )
}

export function formatLiveStagePill(activity: LiveStageActivity, locale: IvoryLocale): string {
  const step = Math.max(1, activity.stepCount || 1)
  if (activity.organ === 'web-missions') {
    return translate(locale, 'stageWebMission', { step })
  }
  if (activity.organ === 'fundus') {
    return translate(locale, 'stageFundus', { step })
  }
  if (activity.organ === 'plates') {
    const shortLabel =
      activity.label && activity.label.trim()
        ? activity.label.trim().slice(0, 22)
        : `#${step}`
    return translate(locale, 'stagePlates', { label: shortLabel, step })
  }
  return translate(locale, 'stageGalley', { step })
}

function formatActiveDocProof(doc: DeskDocumentSummary, locale: IvoryLocale): string {
  const glyph = STATUS_DOT_GLYPHS[doc.statusDot]
  if (doc.statusDot === 'stale') {
    return `${glyph} ${translate(locale, 'statusStale')}`
  }
  if (doc.stagedCount > 0) {
    return `${glyph} ${translate(locale, 'statusStagedCount', { count: doc.stagedCount })}`
  }
  if (doc.statusDot === 'clean' && doc.targetPages !== null) {
    return `${glyph} ${translate(locale, 'statusPages', { pages: doc.targetPages })}`
  }
  if (doc.statusDot === 'clean') {
    return `${glyph} ${translate(locale, 'statusClean')}`
  }
  return `${glyph} ${translate(locale, 'statusDraft')}`
}

function parseLiveActivity(raw: unknown): LiveStageActivity | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  if (typeof obj.organ !== 'string' || !VALID_ORGANS.has(obj.organ)) return null
  return {
    organ: obj.organ as LiveStageOrgan,
    tool: typeof obj.tool === 'string' ? obj.tool : '',
    label: typeof obj.label === 'string' ? obj.label : '',
    ...(typeof obj.targetId === 'string' ? { targetId: obj.targetId } : {}),
    stepCount: typeof obj.stepCount === 'number' && obj.stepCount > 0 ? Math.trunc(obj.stepCount) : 1,
    ...(typeof obj.updatedAt === 'string' ? { updatedAt: obj.updatedAt } : {}),
  }
}

function formatZoomPercent(factor: UiZoomFactor): string {
  return `${Math.round(factor * 100)}%`
}

function extractBundleName(bundleDir?: string | null): string | undefined {
  if (typeof bundleDir !== 'string' || bundleDir.trim().length === 0) return undefined
  const trimmed = bundleDir.trim().replace(/[\\/]+$/, '')
  const idx = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  const base = idx >= 0 ? trimmed.slice(idx + 1) : trimmed
  return base.length > 0 ? base : undefined
}

interface SubmittedReportSnapshot {
  readonly title: string
  readonly summary: string
  readonly steps: string
  readonly bundleDir?: string
  readonly ticketPath?: string
  readonly bundleName?: string
  readonly appVersion?: string
  readonly platform?: string
  readonly arch?: string
}

export function createStatusBar(ctx: Context, deskStore: IvoryDeskStore) {
  return function IvoryStatusBar(props: SlotStandardPropsLike) {
    const locale = useIvoryLocale(ctx)
    const runtime = useResolvedSlotRuntimeState(props)
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy,
    )

    useDeskReactivity(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.anySessionBusy,
      runtime.isTurnBusy,
    )

    const [liveActivity, setLiveActivity] = useState<LiveStageActivity | null>(null)
    const [autoFollow, setAutoFollow] = useState<boolean>(() => readAutoFollowPref())
    const [zoomFactor, setZoomFactor] = useState<UiZoomFactor>(() => readStoredZoomFactor())
    const [reportOpen, setReportOpen] = useState(false)
    const [reportTitle, setReportTitle] = useState('')
    const [reportSummary, setReportSummary] = useState('')
    const [reportSteps, setReportSteps] = useState('')
    const [attachScreenshot, setAttachScreenshot] = useState(true)
    const [reportBusy, setReportBusy] = useState(false)
    const [reportDone, setReportDone] = useState(false)
    const [reportCopied, setReportCopied] = useState(false)
    const [reportError, setReportError] = useState<string | null>(null)
    const [submittedReport, setSubmittedReport] = useState<SubmittedReportSnapshot | null>(null)
    const prevOrganRef = useRef<LiveStageOrgan | null>(null)
    const pausedForTurnRef = useRef<string | null>(null)

    useEffect(() => {
      applyUiZoomFactor(zoomFactor)
    }, [])

    // Polite Pause Rule: if user manually clicks a rightbar tab while a turn is busy, pause auto-follow for this turn
    useEffect(() => {
      if (!runtime.isTurnBusy || !runtime.activeSessionId) {
        pausedForTurnRef.current = null
        prevOrganRef.current = null
        return undefined
      }
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
        return undefined
      }
      const sid = runtime.activeSessionId
      const onPointerDown = (ev: Event) => {
        if (isManualRightbarTabTarget(ev.target)) {
          pausedForTurnRef.current = sid
        }
      }
      document.addEventListener('pointerdown', onPointerDown, true)
      return () => {
        document.removeEventListener('pointerdown', onPointerDown, true)
      }
    }, [runtime.isTurnBusy, runtime.activeSessionId])

    // Poll `/api/regisseur/state` every 900 ms while `isTurnBusy` (+ once on turn finish)
    useEffect(() => {
      const sid = runtime.activeSessionId
      if (!sid || typeof globalThis.fetch !== 'function') {
        setLiveActivity(null)
        return undefined
      }
      let cancelled = false
      const pollState = async () => {
        try {
          const qs = new URLSearchParams({ sessionId: sid })
          if (runtime.activeCwd) qs.set('cwd', runtime.activeCwd)
          const res = await globalThis.fetch(`/api/regisseur/state?${qs.toString()}`, {
            headers: { accept: 'application/json' },
          })
          if (!res.ok) {
            if (!cancelled) setLiveActivity(null)
            return
          }
          const json = (await res.json()) as { ok?: boolean; liveActivity?: unknown }
          if (cancelled) return
          setLiveActivity(json?.ok ? parseLiveActivity(json.liveActivity) : null)
        } catch {
          if (!cancelled) setLiveActivity(null)
        }
      }

      if (!runtime.isTurnBusy) {
        setLiveActivity(null)
        void pollState()
        return () => {
          cancelled = true
        }
      }

      void pollState()
      if (typeof window === 'undefined' || typeof window.setInterval !== 'function') {
        return () => {
          cancelled = true
        }
      }
      const timer = window.setInterval(() => {
        void pollState()
      }, 900)
      return () => {
        cancelled = true
        window.clearInterval(timer)
      }
    }, [runtime.isTurnBusy, runtime.activeSessionId, runtime.activeCwd])

    // Auto-Follow active organ when organ transitions and user has not paused during this turn
    useEffect(() => {
      const nextOrgan = liveActivity?.organ ?? null
      if (
        shouldTriggerAutoFollow({
          autoFollow,
          isTurnBusy: runtime.isTurnBusy,
          sessionId: runtime.activeSessionId,
          pausedSessionId: pausedForTurnRef.current,
          prevOrgan: prevOrganRef.current,
          nextOrgan,
        }) &&
        nextOrgan
      ) {
        prevOrganRef.current = nextOrgan
        openRightTabSafe(ctx, nextOrgan)
      } else if (nextOrgan) {
        prevOrganRef.current = nextOrgan
      }
    }, [autoFollow, liveActivity, runtime.isTurnBusy, runtime.activeSessionId])

    const toggleAutoFollow = (): void => {
      setAutoFollow((prev) => {
        const next = !prev
        writeAutoFollowPref(next)
        if (next) pausedForTurnRef.current = null
        return next
      })
    }

    const courseTitle =
      desk.course?.slug === 'general' && desk.course?.title === 'General'
        ? translate(locale, 'generalCourseTitle')
        : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, 'generalCourseTitle')

    useEffect(() => {
      syncCourseTitleToDesktop(courseTitle)
    }, [courseTitle])

    const activeDoc = desk.activePacketId
      ? desk.documents.find((d) => d.id === desk.activePacketId)
      : undefined

    const leftTooltipParts: string[] = []
    if (runtime.activeSessionId) leftTooltipParts.push(runtime.activeSessionId)
    if (runtime.activeCwd) leftTooltipParts.push(runtime.activeCwd)
    const leftTooltip = leftTooltipParts.join(' · ')

    const showLiveStagePill = Boolean(runtime.isTurnBusy && liveActivity)

    const cycleZoom = (): void => {
      const idx = UI_ZOOM_FACTORS.indexOf(zoomFactor)
      const next = UI_ZOOM_FACTORS[(idx + 1) % UI_ZOOM_FACTORS.length] ?? 1
      setZoomFactor(next)
      applyUiZoomFactor(next)
    }

    const openReportModal = (): void => {
      setReportOpen(true)
      setReportDone(false)
      setReportCopied(false)
      setReportError(null)
      setSubmittedReport(null)
      setReportTitle('')
      setReportSummary('')
      setReportSteps('')
      setAttachScreenshot(true)
    }

    // Allow the Studio Leaves drawer header to trigger the calm diagnostics modal
    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        return undefined
      }
      const onOpenReport = () => openReportModal()
      window.addEventListener('ivory:open-report-issue', onOpenReport)
      return () => {
        window.removeEventListener('ivory:open-report-issue', onOpenReport)
      }
    }, [])

    const submitReport = async (): Promise<void> => {
      if (reportBusy || typeof globalThis.fetch !== 'function') return
      const title = reportTitle.trim()
      const summary = reportSummary.trim()
      const steps = reportSteps.trim()
      if (!title || !summary) return
      setReportBusy(true)
      setReportError(null)
      try {
        const bridge = getIvoryDesktopBridge()
        let pngBase64: string | undefined
        if (attachScreenshot) {
          const capture = bridge?.captureWindowScreenshot
          if (typeof capture === 'function') {
            const shot = await capture()
            if (typeof shot === 'string' && shot.length > 0) {
              pngBase64 = shot
            }
          }
        }
        const res = await globalThis.fetch(API_ROUTES.REPORT_ISSUE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            title,
            summary,
            ...(steps ? { stepsToReproduce: steps } : {}),
            ...(runtime.activeCwd ? { cwd: runtime.activeCwd } : {}),
            ...(pngBase64 ? { pngBase64 } : {}),
          }),
        })
        if (!res.ok) {
          let msg = `HTTP ${res.status}`
          try {
            const errBody = (await res.json()) as { message?: string }
            if (errBody?.message) msg = errBody.message
          } catch {
            /* ignore */
          }
          setReportError(msg)
          return
        }
        let bundleDir: string | undefined
        let ticketPath: string | undefined
        try {
          const okBody = (await res.json()) as { bundleDir?: unknown; ticketPath?: unknown }
          if (typeof okBody?.bundleDir === 'string' && okBody.bundleDir.trim()) {
            bundleDir = okBody.bundleDir.trim()
          }
          if (typeof okBody?.ticketPath === 'string' && okBody.ticketPath.trim()) {
            ticketPath = okBody.ticketPath.trim()
          }
        } catch {
          /* ignore non-JSON body */
        }
        let appVersion: string | undefined
        if (typeof bridge?.getAppVersion === 'function') {
          try {
            const v = await bridge.getAppVersion()
            if (typeof v === 'string' && v.trim()) appVersion = v.trim()
          } catch {
            /* optional bridge */
          }
        }
        setSubmittedReport({
          title,
          summary,
          steps,
          bundleDir,
          ticketPath,
          bundleName: extractBundleName(bundleDir),
          appVersion,
          platform: bridge?.platform,
          arch: bridge?.arch,
        })
        setReportDone(true)
      } catch (err) {
        setReportError(err instanceof Error ? err.message : String(err))
      } finally {
        setReportBusy(false)
      }
    }

    const handleOpenGithubIssue = (): void => {
      if (!submittedReport) return
      const url = buildGithubIssueUrl({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || undefined,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName,
      })
      const openExternal = getIvoryDesktopBridge()?.openExternalUrl
      if (typeof openExternal === 'function') {
        void openExternal(url)
        return
      }
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }

    const handleSendReportEmail = (): void => {
      if (!submittedReport) return
      const url = buildSupportMailtoUrl({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || undefined,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName,
      })
      const openExternal = getIvoryDesktopBridge()?.openExternalUrl
      if (typeof openExternal === 'function') {
        void openExternal(url)
        return
      }
      if (typeof window !== 'undefined' && window.location) {
        window.location.href = url
      }
    }

    const handleCopyReportText = (): void => {
      if (!submittedReport) return
      const text = buildPlainReportText({
        title: submittedReport.title,
        summary: submittedReport.summary,
        stepsToReproduce: submittedReport.steps || undefined,
        appVersion: submittedReport.appVersion,
        platform: submittedReport.platform,
        arch: submittedReport.arch,
        bundleName: submittedReport.bundleName,
      })
      void globalThis.navigator?.clipboard
        ?.writeText?.(text)
        .then(() => {
          setReportCopied(true)
          setTimeout(() => setReportCopied(false), 2000)
        })
        .catch(() => {
          /* ignore clipboard errors */
        })
    }

    const handleRevealReportFolder = (): void => {
      if (typeof globalThis.fetch !== 'function') return
      const coursesRoot = deskStore.getSnapshot().coursesRoot
      const bundleName = submittedReport?.bundleName
      const payload =
        coursesRoot && bundleName
          ? { cwd: coursesRoot, subpath: `_diagnostics/${bundleName}` }
          : submittedReport?.bundleDir
            ? { cwd: submittedReport.bundleDir }
            : coursesRoot
              ? { cwd: coursesRoot, subpath: '_diagnostics' }
              : null
      if (!payload) return
      void globalThis
        .fetch(API_ROUTES.REVEAL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(payload),
        })
        .catch(() => {
          /* non-fatal */
        })
    }

    const [layoutRatio, setLayoutRatio] = useState<'workbench-70' | 'workbench-50' | 'workbench-full'>(() => {
      try {
        const stored = globalThis.localStorage?.getItem('ivory:layout-ratio')
        if (stored === 'workbench-50' || stored === 'workbench-70' || stored === 'workbench-full') {
          return stored
        }
      } catch {
        /* ignore */
      }
      return 'workbench-70'
    })
    const [activeOrgan, setActiveOrgan] = useState<'galley' | 'fundus' | 'plates'>('galley')
    const [organState, setOrganState] = useState<
      Record<'galley' | 'fundus' | 'plates', 'none' | 'changed' | 'fresh'>
    >({ galley: 'none', fundus: 'none', plates: 'none' })

    // Apply workspace ratio attribute (`workbench-70` = 70/30, `workbench-50` = 50/50, `workbench-full` = 100% paper)
    useEffect(() => {
      if (typeof document === 'undefined') return
      document.documentElement?.setAttribute('data-ivory-layout', layoutRatio)
      try {
        globalThis.localStorage?.setItem('ivory:layout-ratio', layoutRatio)
      } catch {
        /* ignore */
      }
    }, [layoutRatio])

    // Track live organ activity -> amber (`changed`) while active or proposals staged, green (`fresh`) on clean update
    useEffect(() => {
      const org = liveActivity?.organ
      if (org === 'galley' || org === 'fundus' || org === 'plates') {
        setOrganState((prev) => ({
          ...prev,
          [org]: runtime.isTurnBusy ? 'changed' : org === activeOrgan ? 'none' : 'fresh',
        }))
      }
    }, [liveActivity?.organ, liveActivity?.stepCount, runtime.isTurnBusy, activeOrgan])

    // Reflect pending Galley proposals as amber `changed` dot even when idle
    useEffect(() => {
      if (activeDoc?.statusDot === 'staged') {
        setOrganState((prev) => (prev.galley === 'changed' ? prev : { ...prev, galley: 'changed' }))
      } else if (activeDoc?.statusDot === 'clean') {
        setOrganState((prev) => (prev.galley === 'changed' ? { ...prev, galley: 'fresh' } : prev))
      }
    }, [activeDoc?.statusDot])

    const selectOrgan = (organ: 'galley' | 'fundus' | 'plates') => {
      setActiveOrgan(organ)
      setOrganState((prev) => ({ ...prev, [organ]: 'none' }))
      openRightTabSafe(ctx, organ)
      if (organ === 'galley') {
        collapseSidebarIfOpen()
      }
    }

    const autoOpenedSessionRef = useRef<string | null>(null)
    const collapseSidebarIfOpen = () => {
      try {
        const frame = document.querySelector('[data-rightbar-col]')?.parentElement
        const alreadyCollapsed = frame?.hasAttribute('data-sidebar-collapsed')
        const layout = getClientLayoutService(ctx)
        if (!alreadyCollapsed && layout && typeof layout.toggleSidebar === 'function') {
          layout.toggleSidebar()
        }
      } catch {
        /* non-fatal */
      }
    }

    // When switching to an existing chat that has a pinned Galley packet, pre-open all 3 Studio tabs
    // (Fundus, Plates, then Galley active) so all 3 are visible side-by-side in the top tab strip, and fold sidebar
    useEffect(() => {
      const sid = runtime.activeSessionId
      if (!sid || runtime.activeSession?.blank) return
      if (!desk.activePacketId) return
      if (autoOpenedSessionRef.current === sid) return
      autoOpenedSessionRef.current = sid
      setActiveOrgan('galley')
      openRightTabSafe(ctx, 'fundus')
      openRightTabSafe(ctx, 'plates')
      openRightTabSafe(ctx, 'galley')
      collapseSidebarIfOpen()
    }, [runtime.activeSessionId, runtime.activeSession?.blank, desk.activePacketId])

    // Listen for Law #7 decoupled cross-organ events (`ivory:open-organ` + `ivory:focus-paper-edit`)
    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
      const onOpenOrgan = (ev: Event) => {
        const organ = (ev as CustomEvent<{ organ?: string }>).detail?.organ
        if (organ === 'galley' || organ === 'fundus' || organ === 'plates') {
          selectOrgan(organ)
        }
      }
      const onFocusPaperEdit = () => {
        collapseSidebarIfOpen()
      }
      const onWorkbenchPointerDown = (ev: Event) => {
        const target = ev.target as { closest?: (sel: string) => Element | null } | null
        if (target && typeof target.closest === 'function' && target.closest('[data-rightbar-col]')) {
          collapseSidebarIfOpen()
        }
      }
      window.addEventListener('ivory:open-organ', onOpenOrgan)
      window.addEventListener('ivory:focus-paper-edit', onFocusPaperEdit)
      document.addEventListener('pointerdown', onWorkbenchPointerDown, true)
      return () => {
        window.removeEventListener('ivory:open-organ', onOpenOrgan)
        window.removeEventListener('ivory:focus-paper-edit', onFocusPaperEdit)
        document.removeEventListener('pointerdown', onWorkbenchPointerDown, true)
      }
    }, [ctx])

    const cycleLayoutPreset = () => {
      const next: 'workbench-70' | 'workbench-50' | 'workbench-full' =
        layoutRatio === 'workbench-70'
          ? 'workbench-50'
          : layoutRatio === 'workbench-50'
            ? 'workbench-full'
            : 'workbench-70'
      setLayoutRatio(next)
      if (next === 'workbench-full') {
        openRightTabSafe(ctx, activeOrgan)
        collapseSidebarIfOpen()
      }
    }

    return (
      <>
        <footer className="ivory-status-bar" data-testid="ivory-status-bar">
          <div className="ivory-status-side" data-testid="ivory-status-left">
            <span>{courseTitle}</span>
            {activeDoc ? (
              <>
                <span>·</span>
                <span data-testid="ivory-status-doc-summary">
                  {formatActiveDocProof(activeDoc, locale)}
                </span>
              </>
            ) : null}
          </div>

          <div className="ivory-organ-strip" data-testid="ivory-organ-switcher" role="tablist">
            {(
              [
                { id: 'galley', icon: '📄', label: translate(locale, 'organGalleyLabel') },
                { id: 'fundus', icon: '🏛️', label: translate(locale, 'organFundusLabel') },
                { id: 'plates', icon: '📐', label: translate(locale, 'organPlatesLabel') },
              ] as const
            ).map((item) => {
              const dotState = organState[item.id]
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  className="ivory-organ-tab"
                  data-testid={`ivory-organ-tab-${item.id}`}
                  data-active={activeOrgan === item.id ? 'true' : 'false'}
                  title={dotState !== 'none' ? translate(locale, 'organChangedTooltip') : item.label}
                  onClick={() => selectOrgan(item.id)}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {dotState !== 'none' ? (
                    <span
                      className="ivory-organ-dot"
                      data-state={dotState}
                      aria-label={dotState}
                    />
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="ivory-status-side" data-testid="ivory-status-right">
            <button
              type="button"
              className="ivory-status-pill"
              data-testid="ivory-layout-cycle-btn"
              data-active={layoutRatio === 'workbench-full' ? 'true' : 'false'}
              title={
                layoutRatio === 'workbench-70'
                  ? translate(locale, 'layout70Tooltip')
                  : layoutRatio === 'workbench-50'
                    ? translate(locale, 'layout50Tooltip')
                    : translate(locale, 'paperFocusTooltip')
              }
              onClick={cycleLayoutPreset}
            >
              {layoutRatio === 'workbench-70'
                ? '◧ 70/30'
                : layoutRatio === 'workbench-50'
                  ? '◫ 50/50'
                  : `▭ ${translate(locale, 'paperFocusLabel')}`}
            </button>

            <button
              type="button"
              className="ivory-status-pill"
              data-testid="ivory-ui-scale-btn"
              title={`${translate(locale, 'uiScaleTooltip')}: ${formatZoomPercent(zoomFactor)}`}
              onClick={cycleZoom}
            >
              {translate(locale, 'uiScaleLabel')} {formatZoomPercent(zoomFactor)}
            </button>

            <button
              type="button"
              className="ivory-status-pill"
              data-testid="ivory-auto-follow-btn"
              data-active={autoFollow ? 'true' : 'false'}
              title={translate(locale, 'followTooltip')}
              onClick={toggleAutoFollow}
            >
              {translate(locale, 'followLabel')}
            </button>

            {showLiveStagePill && liveActivity ? (
              <button
                type="button"
                className="ivory-status-pill"
                data-testid="ivory-live-stage-pill"
                data-organ={liveActivity.organ}
                title={liveActivity.label || liveActivity.tool}
                onClick={() => openRightTabSafe(ctx, liveActivity.organ)}
              >
                <span className="ivory-dot" data-status="staged">
                  ◐
                </span>
                <span>{formatLiveStagePill(liveActivity, locale)}</span>
              </button>
            ) : (
              <span
                className="ivory-status-side"
                data-testid="ivory-turn-status"
                title={leftTooltip || undefined}
              >
                <span className="ivory-dot" data-status={runtime.anySessionBusy ? 'staged' : 'clean'}>
                  {runtime.anySessionBusy ? '◐' : '●'}
                </span>
                <span>
                  {runtime.anySessionBusy
                    ? translate(locale, 'statusWorking')
                    : translate(locale, 'statusReady')}
                </span>
              </span>
            )}
          </div>
        </footer>

        {reportOpen ? (
          <div
            className="ivory-report-backdrop"
            data-testid="ivory-report-modal"
            ref={(el: HTMLDivElement | null) => {
              if (!el) return
              // Runtime viewport cover (keeps compiled client CSS free of position:fixed)
              el.style.setProperty('position', 'fixed')
              el.style.setProperty('top', '0')
              el.style.setProperty('right', '0')
              el.style.setProperty('bottom', '0')
              el.style.setProperty('left', '0')
            }}
          >
            <div className="ivory-report-modal" role="dialog" aria-modal="true">
              <div className="ivory-report-modal-title">{translate(locale, 'reportIssueTitle')}</div>
              {reportDone ? (
                <>
                  <p className="ivory-report-done">{translate(locale, 'reportIssueDone')}</p>
                  {submittedReport?.bundleName ? (
                    <div className="ivory-report-bundle-path" data-testid="ivory-report-bundle-name">
                      <span>{translate(locale, 'reportIssueBundleLabel')}: </span>
                      <code>{submittedReport.bundleName}</code>
                    </div>
                  ) : null}
                  <div className="ivory-report-optin-actions">
                    <button
                      type="button"
                      className="ivory-btn"
                      data-testid="ivory-report-github-btn"
                      onClick={handleOpenGithubIssue}
                    >
                      {translate(locale, 'reportIssueOpenGithub')}
                    </button>
                    <button
                      type="button"
                      className="ivory-btn"
                      data-testid="ivory-report-email-btn"
                      onClick={handleSendReportEmail}
                    >
                      {translate(locale, 'reportIssueSendEmail')}
                    </button>
                    <button
                      type="button"
                      className="ivory-btn"
                      data-testid="ivory-report-copy-btn"
                      onClick={handleCopyReportText}
                    >
                      {reportCopied
                        ? translate(locale, 'reportIssueCopied')
                        : translate(locale, 'reportIssueCopyText')}
                    </button>
                    <button
                      type="button"
                      className="ivory-btn"
                      data-testid="ivory-report-reveal-btn"
                      onClick={handleRevealReportFolder}
                    >
                      {translate(locale, 'reportIssueOpenFolder')}
                    </button>
                  </div>
                  <p className="ivory-report-email-hint" data-testid="ivory-report-email-hint">
                    {translate(locale, 'reportIssueEmailHint', { email: SUPPORT_EMAIL })}
                  </p>
                </>
              ) : (
                <>
                  <label className="ivory-report-label">
                    {translate(locale, 'reportIssueTitleField')}
                    <input
                      type="text"
                      className="ivory-input"
                      data-testid="ivory-report-title"
                      value={reportTitle}
                      disabled={reportBusy}
                      onChange={(e: any) => setReportTitle(String(e?.target?.value ?? ''))}
                    />
                  </label>
                  <label className="ivory-report-label">
                    {translate(locale, 'reportIssueNoteField')}
                    <textarea
                      className="ivory-input ivory-report-textarea"
                      data-testid="ivory-report-summary"
                      value={reportSummary}
                      disabled={reportBusy}
                      rows={3}
                      onChange={(e: any) => setReportSummary(String(e?.target?.value ?? ''))}
                    />
                  </label>
                  <label className="ivory-report-label">
                    {translate(locale, 'reportIssueStepsField')}
                    <textarea
                      className="ivory-input ivory-report-textarea"
                      data-testid="ivory-report-steps"
                      value={reportSteps}
                      disabled={reportBusy}
                      rows={2}
                      onChange={(e: any) => setReportSteps(String(e?.target?.value ?? ''))}
                    />
                  </label>
                  <label className="ivory-report-check">
                    <input
                      type="checkbox"
                      data-testid="ivory-report-screenshot"
                      checked={attachScreenshot}
                      disabled={reportBusy}
                      onChange={(e: any) => setAttachScreenshot(Boolean(e?.target?.checked))}
                    />
                    <span>{translate(locale, 'reportIssueAttachScreenshot')}</span>
                  </label>
                  {reportError ? (
                    <div className="ivory-report-error" data-testid="ivory-report-error">
                      {reportError}
                    </div>
                  ) : null}
                </>
              )}
              <div className="ivory-report-actions">
                {!reportDone ? (
                  <button
                    type="button"
                    className="ivory-btn ivory-btn-primary"
                    data-testid="ivory-report-submit"
                    disabled={
                      reportBusy || reportTitle.trim().length === 0 || reportSummary.trim().length === 0
                    }
                    onClick={() => {
                      void submitReport()
                    }}
                  >
                    {reportBusy
                      ? translate(locale, 'reportIssueWorking')
                      : translate(locale, 'reportIssueSubmit')}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="ivory-btn"
                  data-testid="ivory-report-cancel"
                  disabled={reportBusy}
                  onClick={() => setReportOpen(false)}
                >
                  {reportDone
                    ? translate(locale, 'reportIssueClose')
                    : translate(locale, 'reportIssueCancel')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </>
    )
  }
}
