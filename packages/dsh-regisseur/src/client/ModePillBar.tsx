import { useEffect, useState } from 'react'
import type { ClientLocaleServiceLike, Context } from '@deepseek-ai/cordis'
import type { SessionStatusMapSnap, SessionsSnap, SlotStandardPropsLike, WorkspacesSnap } from '@deepseek-ai/dsh-client-ui-slots'
import { API_ROUTES, type RegisseurLock, type RegisseurMode, type StatePayload, type StudioBrief } from '../shared/types.ts'
import { normalizeLocale, translate, type RegisseurLocale, type RegisseurMessageKey } from '../shared/i18n.ts'

const EMPTY_WORKSPACES: WorkspacesSnap = { items: [], archivedSessionIds: [], phase: 'ready' }
const EMPTY_SESSIONS: SessionsSnap = { ids: [], byId: {}, phase: 'ready' }
const EMPTY_STATUS: SessionStatusMapSnap = new Map()
const EMPTY_CLIENT_BRIEF: StudioBrief = {
  goal: '',
  audience: '',
  constraints: [],
  decisions: [],
  pinnedRefs: [],
  openQuestions: [],
}
const MODES: readonly RegisseurMode[] = ['plan', 'build', 'review']
const LABEL_KEY = { plan: 'modePlan', build: 'modeBuild', review: 'modeReview' } as const
const HINT_KEY = { plan: 'modePlanHint', build: 'modeBuildHint', review: 'modeReviewHint' } as const
const BRIEF_LIST_FIELDS: ReadonlyArray<readonly [keyof StudioBrief, RegisseurMessageKey]> = [
  ['constraints', 'briefConstraints'],
  ['decisions', 'briefDecisions'],
  ['pinnedRefs', 'briefRefs'],
  ['openQuestions', 'briefOpenQuestions'],
]

function getLocaleSvc(ctx: Context): ClientLocaleServiceLike | undefined {
  try {
    return (typeof ctx.get === 'function' ? ctx.get('locale') : ctx.locale) as ClientLocaleServiceLike | undefined
  } catch {
    return undefined
  }
}

function readLocale(ctx: Context, injectedSvc?: ClientLocaleServiceLike): RegisseurLocale {
  const svc = (injectedSvc ?? getLocaleSvc(ctx)) as
    | (ClientLocaleServiceLike & { getSnapshot?: () => { active?: string; locale?: string } })
    | undefined
  const snap = svc?.getSnapshot?.()
  const docLang =
    typeof document !== 'undefined' && typeof document.documentElement?.lang === 'string' && document.documentElement.lang.trim()
      ? document.documentElement.lang.trim()
      : undefined
  const raw =
    snap?.active ??
    snap?.locale ??
    svc?.current ??
    svc?.locale ??
    svc?.getLocale?.() ??
    docLang ??
    (typeof navigator !== 'undefined' ? navigator.language : 'en')
  return normalizeLocale(raw)
}

export function resolveSlotRuntime(props: SlotStandardPropsLike) {
  const workspaces = typeof props.useWorkspaces === 'function' ? props.useWorkspaces((s) => s) : EMPTY_WORKSPACES
  const sessions = typeof props.useSessions === 'function' ? props.useSessions((s) => s) : EMPTY_SESSIONS
  const statusMap = typeof props.useSessionStatus === 'function' ? props.useSessionStatus((s) => s) : EMPTY_STATUS

  let sessionId = typeof props.sessionId === 'string' && props.sessionId ? props.sessionId : undefined
  if (!sessionId) {
    sessionId = sessions.ids.find((id) => (sessions.byId[id]?.retainedBy?.mainView ?? 0) > 0)
  }
  const sessionEntry = sessionId ? sessions.byId[sessionId] : undefined
  const isTurnBusy = Boolean(sessionId && (statusMap.get(sessionId)?.running === true || sessionEntry?.running === true))
  const ws = sessionId ? workspaces.items.find((w) => w.sessionIds.includes(sessionId!)) ?? workspaces.items[0] : workspaces.items[0]
  const rawCwd = sessionEntry?.cwd || ws?.path || ''
  const cwd = rawCwd.trim() ? rawCwd.trim().replace(/[\\/]+$/, '') : null
  return { sessionId, cwd, isTurnBusy }
}

export function createModePillBar(ctx: Context) {
  return function ModePillBar(props: SlotStandardPropsLike) {
    const [locale, setLocale] = useState<RegisseurLocale>(() => readLocale(ctx))
    const { sessionId, cwd, isTurnBusy } = resolveSlotRuntime(props)
    const [mode, setMode] = useState<RegisseurMode>('build')
    const [lockedBy, setLockedBy] = useState<RegisseurLock>('auto')
    const [briefRev, setBriefRev] = useState(0)
    const [brief, setBrief] = useState<StudioBrief>(EMPTY_CLIENT_BRIEF)
    const [briefOpen, setBriefOpen] = useState(false)

    useEffect(() => {
      setLocale(readLocale(ctx))
      const directUnsub = getLocaleSvc(ctx)?.subscribe?.(() => setLocale(readLocale(ctx)))
      let injectedUnsub: (() => void) | undefined
      if (!directUnsub && typeof ctx.inject === 'function') {
        ctx.inject(['locale'], (lCtx) => {
          const lSvc = getLocaleSvc(lCtx)
          setLocale(readLocale(lCtx, lSvc))
          injectedUnsub = lSvc?.subscribe?.(() => setLocale(readLocale(lCtx, lSvc)))
        })
      }
      return () => {
        directUnsub?.()
        injectedUnsub?.()
      }
    }, [ctx])

    useEffect(() => {
      if (!sessionId || typeof globalThis.fetch !== 'function') return undefined
      let cancelled = false
      const qs = new URLSearchParams({ sessionId, ...(cwd ? { cwd } : {}) })
      void globalThis
        .fetch(`${API_ROUTES.STATE}?${qs.toString()}`, { headers: { accept: 'application/json' } })
        .then((r) => (r.ok ? (r.json() as Promise<StatePayload>) : null))
        .then((data) => {
          if (cancelled || !data?.ok || !data.session) return
          setMode(data.session.mode)
          setLockedBy(data.session.lockedBy)
          setBriefRev(data.session.briefRev)
          setBrief(data.session.brief ?? EMPTY_CLIENT_BRIEF)
        })
        .catch(() => undefined)
      return () => { cancelled = true }
    }, [cwd, sessionId, isTurnBusy])

    if (!sessionId) return null

    const pushMode = (nextMode: RegisseurMode, nextLock?: RegisseurLock) => {
      if (isTurnBusy || typeof globalThis.fetch !== 'function') return
      const resolvedLock: RegisseurLock = nextLock ?? (nextMode === 'build' ? 'auto' : 'human')
      setMode(nextMode)
      setLockedBy(resolvedLock)
      void globalThis
        .fetch(API_ROUTES.MODE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ ...(cwd ? { cwd } : {}), sessionId, mode: nextMode, lockedBy: resolvedLock }),
        })
        .catch(() => undefined)
    }

    return (
      <div className="regisseur-dock" data-testid="regisseur-mode-pill" data-busy={isTurnBusy ? 'true' : 'false'}>
        {briefOpen && briefRev > 0 ? (
          <div className="regisseur-brief-card" data-testid="regisseur-brief-card">
            <div className="regisseur-brief-head">
              <strong>📝 {translate(locale, 'briefBadge')} (rev {briefRev})</strong>
              <button
                type="button"
                className="regisseur-brief-close"
                aria-label={translate(locale, 'briefClose')}
                onClick={() => setBriefOpen(false)}
              >
                ×
              </button>
            </div>
            {brief.goal ? <div className="regisseur-brief-row"><strong>{translate(locale, 'briefGoal')}:</strong> {brief.goal}</div> : null}
            {brief.audience ? <div className="regisseur-brief-row"><strong>{translate(locale, 'briefAudience')}:</strong> {brief.audience}</div> : null}
            {BRIEF_LIST_FIELDS.map(([field, labelKey]) => {
              const arr = brief[field] as readonly string[]
              if (!arr?.length) return null
              return (
                <div key={field} className="regisseur-brief-row">
                  <strong>{translate(locale, labelKey)}:</strong> {arr.join(' · ')}
                </div>
              )
            })}
          </div>
        ) : null}
        <div className="regisseur-pill-bar">
          <div className="regisseur-pill-seg" role="group">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                disabled={isTurnBusy}
                className="regisseur-pill-btn"
                data-active={mode === m ? 'true' : 'false'}
                data-mode={m}
                title={isTurnBusy ? translate(locale, 'busyHint') : translate(locale, HINT_KEY[m])}
                onClick={() => pushMode(m)}
              >
                {translate(locale, LABEL_KEY[m])}
              </button>
            ))}
          </div>
          <div className="regisseur-pill-meta">
            {briefRev > 0 ? (
              <button
                type="button"
                className="regisseur-brief-btn"
                data-testid="regisseur-brief-toggle"
                data-open={briefOpen ? 'true' : 'false'}
                title={brief.goal || translate(locale, 'briefToggleHint')}
                onClick={() => setBriefOpen((v) => !v)}
              >
                📝 {translate(locale, 'briefBadge')}
              </button>
            ) : null}
            {lockedBy === 'human' ? (
              <button
                type="button"
                disabled={isTurnBusy}
                className="regisseur-lock-btn"
                title={translate(locale, 'lockPinnedHint')}
                onClick={() => pushMode(mode, 'auto')}
              >
                {translate(locale, 'lockPinned')}
              </button>
            ) : (
              <span className="regisseur-lock-auto" title={translate(locale, 'lockAutoHint')}>
                {translate(locale, 'lockAuto')}
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }
}
