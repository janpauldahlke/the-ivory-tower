/**
 * Paper Start Desk (`conversation.hero.frame`, `order: -10`).
 *
 * CRITICAL INVARIANT: `{props.children}` MUST remain mounted in the exact same JSX tree slot
 * (`div.ivory-hero-wrapper` -> child index 1) across `hero === true` and `hero === false`
 * so the composer `<textarea>` never unmounts or loses focus/IME state!
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { STATUS_DOT_GLYPHS, pickLocalized, translate } from '../shared/i18n.ts'
import type { StarterTaskCard } from '../shared/types.ts'
import {
  type IvoryDeskStore,
  openCourseConversation,
  openRightTabSafe,
  startNewCourseSession,
  syncCourseTitleToDesktop,
  useDeskReactivity,
  useDeskSnapshot,
  useIvoryLocale,
  useResolvedSlotRuntimeState,
} from './deskClient.ts'

export interface StartDeskFrameProps extends SlotStandardPropsLike {
  readonly hero?: boolean
  readonly children?: ReactNode
}

function StartDeskSurface(props: {
  readonly ctx: Context
  readonly deskStore: IvoryDeskStore
  readonly slotProps: StartDeskFrameProps
}) {
  const { ctx, deskStore, slotProps } = props
  const locale = useIvoryLocale(ctx)
  const runtime = useResolvedSlotRuntimeState(slotProps)
  const desk = useDeskSnapshot(
    deskStore,
    runtime.activeCwd,
    runtime.activeSessionId,
    runtime.isTurnBusy,
  )
  const [filterQuery, setFilterQuery] = useState('')

  useDeskReactivity(
    deskStore,
    runtime.activeCwd,
    runtime.activeSessionId,
    runtime.anySessionBusy,
    runtime.isTurnBusy,
  )

  const courseTitle =
    desk.course?.slug === 'general' && desk.course?.title === 'General'
      ? translate(locale, 'generalCourseTitle')
      : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, 'generalCourseTitle')

  useEffect(() => {
    syncCourseTitleToDesktop(courseTitle)
  }, [courseTitle])

  const normalizedFilter = filterQuery.trim().toLowerCase()

  const filteredCards = useMemo(() => {
    if (!normalizedFilter) return desk.starterCards
    return desk.starterCards.filter((card) => {
      const title = pickLocalized(card.title, locale).toLowerCase()
      const desc = pickLocalized(card.description, locale).toLowerCase()
      return title.includes(normalizedFilter) || desc.includes(normalizedFilter)
    })
  }, [desk.starterCards, locale, normalizedFilter])

  const filteredDocs = useMemo(() => {
    const base = desk.documents.slice(0, 5)
    if (!normalizedFilter) return base
    return desk.documents
      .filter((doc) => doc.title.toLowerCase().includes(normalizedFilter))
      .slice(0, 5)
  }, [desk.documents, normalizedFilter])

  const handleCardClick = (card: StarterTaskCard): void => {
    if (runtime.anySessionBusy || !runtime.activeCwd) return
    const prompt = pickLocalized(card.prompt, locale)
    void startNewCourseSession(ctx, {
      workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
      path: runtime.activeCwd,
      title: courseTitle,
      prompt,
    })
  }

  const handleContinueDoc = (packetId: string, boundSessionId?: string | null): void => {
    if (runtime.isTurnBusy || !runtime.activeCwd) return
    const targetSessionId =
      boundSessionId && runtime.sessions.byId[boundSessionId]
        ? boundSessionId
        : boundSessionId || runtime.activeSessionId
    if (boundSessionId) {
      void openCourseConversation(ctx, boundSessionId)
    }
    void deskStore.selectPacket({
      cwd: runtime.activeCwd,
      sessionId: targetSessionId,
      packetId,
    })
    openRightTabSafe(ctx, 'galley')
  }

  const showFilter = desk.starterCards.length + desk.documents.length >= 4 || filterQuery.length > 0

  return (
    <section className="ivory-start-desk-shell" data-testid="ivory-start-desk">
      <div className="ivory-start-desk-card">
        <div>
          <div className="ivory-start-desk-eyebrow">
            {translate(locale, 'startDeskEyebrow')} · {courseTitle}
          </div>
          <h2 className="ivory-start-desk-title">{translate(locale, 'startDeskHeading')}</h2>
          <p className="ivory-start-desk-sub">
            {translate(locale, 'startDeskSubheading', { course: courseTitle })}
          </p>
        </div>

        {showFilter ? (
          <input
            type="search"
            className="ivory-input"
            placeholder={translate(locale, 'filterPlaceholder')}
            value={filterQuery}
            onChange={(e: any) => setFilterQuery(String(e?.target?.value ?? ''))}
          />
        ) : null}

        {filteredCards.length > 0 ? (
          <div className="ivory-starter-grid" data-testid="ivory-starter-grid">
            {filteredCards.map((card) => (
              <button
                key={card.id}
                type="button"
                className="ivory-starter-card"
                data-testid={`ivory-starter-${card.id}`}
                disabled={runtime.anySessionBusy || !runtime.activeCwd}
                onClick={() => handleCardClick(card)}
              >
                <span className="ivory-starter-card-title">{pickLocalized(card.title, locale)}</span>
                <span className="ivory-starter-card-desc">
                  {pickLocalized(card.description, locale)}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {filteredDocs.length > 0 ? (
          <div className="ivory-section" data-testid="ivory-continue-section">
            <div className="ivory-section-header">
              <span>{translate(locale, 'continueHeading')}</span>
            </div>
            <div className="ivory-continue-list">
              {filteredDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className="ivory-continue-chip"
                  disabled={runtime.isTurnBusy}
                  onClick={() => handleContinueDoc(doc.id, doc.sessionId)}
                >
                  <span className="ivory-dot" data-status={doc.statusDot}>
                    {STATUS_DOT_GLYPHS[doc.statusDot]}
                  </span>
                  <span>{doc.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {filteredCards.length === 0 && filteredDocs.length === 0 ? (
          <div className="ivory-shelf-empty">{translate(locale, 'noMatchingItems')}</div>
        ) : null}
      </div>
    </section>
  )
}

export function createStartDeskFrame(ctx: Context, deskStore: IvoryDeskStore) {
  return function IvoryStartDeskFrame(props: StartDeskFrameProps) {
    const isHero = Boolean(props.hero)
    return (
      <div className="ivory-hero-wrapper" data-ivory-hero={isHero ? 'true' : 'false'}>
        {isHero ? <StartDeskSurface ctx={ctx} deskStore={deskStore} slotProps={props} /> : null}
        {props.children}
      </div>
    )
  }
}
