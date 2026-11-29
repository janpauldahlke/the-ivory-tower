/**
 * Staged Proposals Review Banner & Read-Only Background-Turn Lock (`conversation.input.dock`, `order: -10`).
 *
 * 1. When another Studio conversation is streaming in the background (`runtime.otherSessionBusy === true`),
 *    renders a calm read-only lock banner (`data-ivory-readonly-lock="true"`) with a 1-click `[Jump to active]`
 *    button and blocks typing/submission in this idle session's composer until the active turn finishes.
 *    (Never renders on the running session itself so `Stop` stays 100% unlocked!)
 * 2. When the session's active Galley document holds pending staged proposals (`◐`), renders the review bar.
 */
import { useEffect, useRef } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { translate } from '../shared/i18n.ts'
import {
  type IvoryDeskStore,
  openCourseConversation,
  openRightTabSafe,
  useDeskSnapshot,
  useIvoryLocale,
  useResolvedSlotRuntimeState,
} from './deskClient.ts'

export function createStagedBanner(ctx: Context, deskStore: IvoryDeskStore) {
  return function IvoryStagedBanner(props: SlotStandardPropsLike) {
    const locale = useIvoryLocale(ctx)
    const runtime = useResolvedSlotRuntimeState(props)
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy,
    )
    const lockRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
      if (!runtime.otherSessionBusy || typeof document === 'undefined') {
        return undefined
      }
      const el = lockRef.current
      // Walk up up to 4 ancestors to scope listener to the composer container
      let container: HTMLElement | null = el?.parentElement ?? null
      for (let i = 0; i < 4 && container; i++) {
        if (container.querySelector('textarea, [contenteditable="true"]')) {
          break
        }
        container = container.parentElement
      }
      if (!container) return undefined

      const blockEvent = (ev: Event): void => {
        const target = ev.target as HTMLElement | null
        if (el && target && el.contains(target)) {
          return
        }
        if (
          target &&
          (target.tagName === 'TEXTAREA' ||
            target.getAttribute?.('contenteditable') === 'true' ||
            target.closest?.('textarea, [contenteditable="true"]'))
        ) {
          ev.preventDefault()
          ev.stopPropagation()
        }
      }

      container.addEventListener('keydown', blockEvent, true)
      container.addEventListener('beforeinput', blockEvent, true)
      container.addEventListener('paste', blockEvent, true)
      return () => {
        container?.removeEventListener('keydown', blockEvent, true)
        container?.removeEventListener('beforeinput', blockEvent, true)
        container?.removeEventListener('paste', blockEvent, true)
      }
    }, [runtime.otherSessionBusy])

    const activeDoc = desk.activePacketId
      ? desk.documents.find((doc) => doc.id === desk.activePacketId)
      : undefined
    const hasStaged = Boolean(activeDoc && activeDoc.stagedCount > 0)

    if (!runtime.otherSessionBusy && !hasStaged) {
      return null
    }

    const bannerCopy =
      activeDoc && activeDoc.stagedCount === 1
        ? translate(locale, 'stagedBannerSingle')
        : translate(locale, 'stagedBannerPlural', { count: activeDoc?.stagedCount ?? 0 })

    return (
      <>
        {runtime.otherSessionBusy ? (
          <div
            ref={lockRef}
            className="ivory-readonly-banner"
            data-ivory-readonly-lock="true"
            data-testid="ivory-readonly-banner"
          >
            <div className="ivory-staged-banner-text">
              <span className="ivory-dot" data-status="staged">
                ◐
              </span>
              <span>{translate(locale, 'readOnlyWhileBusyBanner')}</span>
            </div>
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-jump-active-btn"
              onClick={() => {
                const targetId = runtime.busySessionIds[0]
                if (targetId) void openCourseConversation(ctx, targetId)
              }}
            >
              {translate(locale, 'jumpToActiveAction')}
            </button>
          </div>
        ) : null}

        {hasStaged ? (
          <div className="ivory-staged-banner" data-testid="ivory-staged-banner">
            <div className="ivory-staged-banner-text">
              <span className="ivory-dot" data-status="staged">
                ◐
              </span>
              <span>{bannerCopy}</span>
            </div>
            <button
              type="button"
              className="ivory-btn ivory-btn-primary"
              onClick={() => openRightTabSafe(ctx, 'galley')}
            >
              {translate(locale, 'reviewAction')}
            </button>
          </div>
        ) : null}
      </>
    )
  }
}
