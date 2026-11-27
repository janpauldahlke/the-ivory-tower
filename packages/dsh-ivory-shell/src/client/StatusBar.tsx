/**
 * Quiet Bottom Status Bar (`shell.bottom`, `priority: -10`).
 * Left: truthful turn state (`● Ready` / `◐ Working…`) with workspace/session tooltip.
 * Right: active Course title + active Galley document proof summary.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { STATUS_DOT_GLYPHS, translate } from '../shared/i18n.ts'
import type { DeskDocumentSummary } from '../shared/types.ts'
import {
  type IvoryDeskStore,
  useDeskSnapshot,
  useIvoryLocale,
  useResolvedSlotRuntimeState,
} from './deskClient.ts'

function formatActiveDocProof(doc: DeskDocumentSummary, locale: 'en' | 'de'): string {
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

    return (
      <footer className="ivory-status-bar" data-testid="ivory-status-bar">
        <div className="ivory-status-side" title={leftTooltip || undefined}>
          <span className="ivory-dot" data-status={runtime.anySessionBusy ? 'staged' : 'clean'}>
            {runtime.anySessionBusy ? '◐' : '●'}
          </span>
          <span>
            {runtime.anySessionBusy
              ? translate(locale, 'statusWorking')
              : translate(locale, 'statusReady')}
          </span>
        </div>

        <div className="ivory-status-side">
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
      </footer>
    )
  }
}
