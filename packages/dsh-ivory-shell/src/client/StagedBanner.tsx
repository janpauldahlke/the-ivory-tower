/**
 * Staged Proposals Review Banner (`conversation.input.dock`, `order: -10`).
 * Renders `null` unless the session's active Galley document holds pending staged proposals (`◐`).
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { translate } from '../shared/i18n.ts'
import {
  type IvoryDeskStore,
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

    if (!desk.activePacketId) {
      return null
    }

    const activeDoc = desk.documents.find((doc) => doc.id === desk.activePacketId)
    if (!activeDoc || activeDoc.stagedCount <= 0) {
      return null
    }

    const bannerCopy =
      activeDoc.stagedCount === 1
        ? translate(locale, 'stagedBannerSingle')
        : translate(locale, 'stagedBannerPlural', { count: activeDoc.stagedCount })

    return (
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
    )
  }
}
