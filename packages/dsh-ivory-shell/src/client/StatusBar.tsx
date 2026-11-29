/**
 * Quiet Bottom Status Bar (`shell.bottom`, `priority: -10`).
 * Left: calm workspace/noun anchor (`{courseTitle}` + active Galley document proof summary).
 * Right: polite `👁️ Follow` toggle + unified live execution pill (`◐` + live organ stage pill
 * when active, or `◐ Working…` / `● Ready` when idle — zero duplicate `"Working…"` text).
 */
import { useEffect, useRef, useState } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { STATUS_DOT_GLYPHS, translate, type IvoryLocale } from '../shared/i18n.ts'
import type { DeskDocumentSummary, LiveStageActivity, LiveStageOrgan } from '../shared/types.ts'
import {
  type IvoryDeskStore,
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

    const [liveActivity, setLiveActivity] = useState<LiveStageActivity | null>(null)
    const [autoFollow, setAutoFollow] = useState<boolean>(() => readAutoFollowPref())
    const prevOrganRef = useRef<LiveStageOrgan | null>(null)
    const pausedForTurnRef = useRef<string | null>(null)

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

    const activeDoc = desk.activePacketId
      ? desk.documents.find((d) => d.id === desk.activePacketId)
      : undefined

    const leftTooltipParts: string[] = []
    if (runtime.activeSessionId) leftTooltipParts.push(runtime.activeSessionId)
    if (runtime.activeCwd) leftTooltipParts.push(runtime.activeCwd)
    const leftTooltip = leftTooltipParts.join(' · ')

    const showLiveStagePill = Boolean(runtime.isTurnBusy && liveActivity)

    return (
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

        <div className="ivory-status-side" data-testid="ivory-status-right">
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
    )
  }
}
