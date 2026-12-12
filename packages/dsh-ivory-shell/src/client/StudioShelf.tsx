/**
 * Noun-First Left Studio Shelf (`sidebar.workspaces`, `priority: -10`).
 *
 * Enforces the Turn-Busy Lock (`isTurnBusy === true`) across Course switching, `+ New course`,
 * `[+ New]`, Document selection, Companion shelf items, and Conversation switching while
 * leaving the native composer `Stop` button completely unlocked.
 */
import { useEffect, useMemo, useState } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SlotStandardPropsLike } from '@deepseek-ai/dsh-client-ui-slots'
import { STATUS_DOT_GLYPHS, pickLocalized, translate } from '../shared/i18n.ts'
import type { CompanionShelfItem, DeskDocumentSummary } from '../shared/types.ts'
import {
  DEFAULT_STUDIO_LEAVES,
  type StudioLeafSnapshot,
} from '../core/leaves.ts'
import { IvoryTowerSvg } from './IvoryTowerSvg.tsx'
import {
  StudioLeavesModal,
  probeAllStudioLeaves,
} from './StudioLeavesModal.tsx'
import {
  type IvoryDeskStore,
  openCourseConversation,
  openRightTabSafe,
  restoreMainConversationPanel,
  startNewCourseSession,
  switchActiveCourseWorkspace,
  syncCourseTitleToDesktop,
  useDeskReactivity,
  useDeskSnapshot,
  useIvoryLocale,
  useIvoryStoreSnapshot,
  useResolvedSlotRuntimeState,
} from './deskClient.ts'

export interface StudioShelfProps extends SlotStandardPropsLike {
  readonly wide?: boolean
  readonly expandSidebar?: () => void
}

function formatDocRightMeta(
  doc: DeskDocumentSummary,
  locale: 'en' | 'de',
): string | null {
  if (doc.statusDot === 'stale') {
    return translate(locale, 'statusStale')
  }
  if (doc.stagedCount > 0) {
    return String(doc.stagedCount)
  }
  if (doc.statusDot === 'clean' && doc.targetPages !== null) {
    return translate(locale, 'statusPages', { pages: doc.targetPages })
  }
  return null
}

export function createStudioShelf(ctx: Context, deskStore: IvoryDeskStore) {
  return function IvoryStudioShelf(props: StudioShelfProps) {
    const locale = useIvoryLocale(ctx)
    const runtime = useResolvedSlotRuntimeState(props)
    const storeSnap = useIvoryStoreSnapshot(deskStore)
    const desk = useDeskSnapshot(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.isTurnBusy,
    )

    const [creatingCourse, setCreatingCourse] = useState(false)
    const [newCourseTitle, setNewCourseTitle] = useState('')
    const [submittingCourse, setSubmittingCourse] = useState(false)
    const [conversationsOpen, setConversationsOpen] = useState(true)
    const [leavesOpen, setLeavesOpen] = useState(false)
    const [selectedLeafId, setSelectedLeafId] = useState<string | null>(null)
    const [leafSnapshots, setLeafSnapshots] = useState<
      Readonly<Record<string, StudioLeafSnapshot>>
    >({})

    // Single-shot mount probe for the left-sidebar Ivory Tower SVG (zero setInterval polling)
    useEffect(() => {
      if (typeof globalThis.fetch !== 'function') return undefined
      let cancelled = false
      void probeAllStudioLeaves(DEFAULT_STUDIO_LEAVES, globalThis.fetch).then((next) => {
        if (!cancelled) setLeafSnapshots(next)
      })
      return () => {
        cancelled = true
      }
    }, [])

    const activeLeavesCount = useMemo(() => {
      let count = 0
      for (const desc of DEFAULT_STUDIO_LEAVES) {
        const snap = leafSnapshots[desc.id]
        if (snap && (snap.status === 'healthy' || snap.status === 'degraded')) {
          count += 1
        }
      }
      return count
    }, [leafSnapshots])
    const hasLeafSnapshots = Object.keys(leafSnapshots).length > 0

    const { onCourseSelectEngage } = useDeskReactivity(
      deskStore,
      runtime.activeCwd,
      runtime.activeSessionId,
      runtime.anySessionBusy,
      runtime.isTurnBusy,
    )

    // Collapse course-creation form automatically if any turn starts streaming
    useEffect(() => {
      if (runtime.anySessionBusy && creatingCourse) {
        setCreatingCourse(false)
      }
    }, [runtime.anySessionBusy, creatingCourse])

    const activeCourseTitle =
      desk.course?.slug === 'general' && desk.course?.title === 'General'
        ? translate(locale, 'generalCourseTitle')
        : desk.course?.title ?? runtime.activeWorkspace?.title ?? translate(locale, 'generalCourseTitle')

    useEffect(() => {
      syncCourseTitleToDesktop(activeCourseTitle)
    }, [activeCourseTitle])

    const courseOptions = useMemo(() => {
      const options: Array<{
        key: string
        label: string
        path: string
        workspaceId: string | null
        isExternal?: boolean
      }> = storeSnap.courses.map((c) => ({
        key: c.path,
        label: c.slug === 'general' && c.title === 'General' ? translate(locale, 'generalCourseTitle') : c.title,
        path: c.path,
        workspaceId: c.workspaceId,
      }))

      if (runtime.activeCwd) {
        const normActive = runtime.activeCwd.replace(/[\\/]+$/, '')
        const alreadyListed = options.some(
          (opt) => opt.path.replace(/[\\/]+$/, '') === normActive,
        )
        if (!alreadyListed) {
          const fallbackTitle =
            desk.course?.title ??
            runtime.activeWorkspace?.title ??
            (normActive.split(/[\\/]/).pop() || normActive)
          options.unshift({
            key: runtime.activeCwd,
            label: `${fallbackTitle} (${translate(locale, 'externalWorkspaceBadge')})`,
            path: runtime.activeCwd,
            workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
            isExternal: true,
          })
        }
      }

      return options
    }, [storeSnap.courses, runtime.activeCwd, runtime.activeWorkspace, desk.course, locale])

    const selectedCourseKey = useMemo(() => {
      if (runtime.activeCwd) {
        const normActive = runtime.activeCwd.replace(/[\\/]+$/, '')
        const match = courseOptions.find(
          (opt) => opt.path.replace(/[\\/]+$/, '') === normActive,
        )
        if (match) return match.key
      }
      return courseOptions[0]?.key ?? ''
    }, [courseOptions, runtime.activeCwd])

    const courseConversations = useMemo(() => {
      const archived = new Set(runtime.workspaces.archivedSessionIds ?? [])
      const wsSessionIds = runtime.activeWorkspace
        ? new Set(runtime.activeWorkspace.sessionIds)
        : null
      const normCwd = runtime.activeCwd ? runtime.activeCwd.replace(/[\\/]+$/, '') : null

      const list = runtime.sessions.ids
        .map((id) => runtime.sessions.byId[id])
        .filter((s): s is NonNullable<typeof s> => {
          if (!s || archived.has(s.id)) return false
          if (s.blank && s.id !== runtime.activeSessionId) return false
          if (wsSessionIds && wsSessionIds.has(s.id)) return true
          if (normCwd && s.cwd) {
            const sc = s.cwd.replace(/[\\/]+$/, '')
            return sc === normCwd || sc.startsWith(`${normCwd}/`)
          }
          return false
        })

      list.sort((a, b) => b.updatedAt - a.updatedAt)
      return list
    }, [
      runtime.workspaces.archivedSessionIds,
      runtime.activeWorkspace,
      runtime.activeCwd,
      runtime.sessions,
      runtime.activeSessionId,
    ])

    const groupedShelfItems = useMemo(() => {
      const sources: CompanionShelfItem[] = []
      const unitPlan: CompanionShelfItem[] = []
      const custom: CompanionShelfItem[] = []
      for (const item of desk.shelfItems) {
        if (item.section === 'sources') sources.push(item)
        else if (item.section === 'unit-plan') unitPlan.push(item)
        else custom.push(item)
      }
      return { sources, unitPlan, custom }
    }, [desk.shelfItems])

    if (props.wide === false) {
      return (
        <div className="ivory-shelf-collapsed" data-testid="ivory-shelf-collapsed">
          <button
            type="button"
            className="ivory-btn"
            title={translate(locale, 'expandShelfLabel')}
            onClick={() => props.expandSidebar?.()}
          >
            ≡
          </button>

          {/* Abstract Pixel-Sprite Ivory Tower anchored at bottom of collapsed rail above ··· */}
          <div
            className="ivory-leaves-tower-plaque ivory-leaves-tower-plaque-collapsed"
            data-testid="ivory-leaves-btn"
            title={translate(locale, 'leavesButtonTooltip')}
            onClick={() => setLeavesOpen(true)}
          >
            <IvoryTowerSvg
              descriptors={DEFAULT_STUDIO_LEAVES}
              snapshotsById={leafSnapshots}
              locale={locale}
              selectedId={leavesOpen ? selectedLeafId : null}
              onSelectLeaf={(id) => {
                setSelectedLeafId(id)
                setLeavesOpen(true)
              }}
            />
          </div>

          <StudioLeavesModal
            ctx={ctx}
            open={leavesOpen}
            locale={locale}
            initialSelectedId={selectedLeafId}
            onClose={() => setLeavesOpen(false)}
            initialSnapshots={leafSnapshots}
            onSnapshotsChange={setLeafSnapshots}
          />
        </div>
      )
    }

    const handleCourseSelectChange = (nextValue: string): void => {
      if (nextValue === '__new__') {
        if (runtime.anySessionBusy) return
        setCreatingCourse(true)
        return
      }
      const chosen = courseOptions.find((opt) => opt.key === nextValue)
      if (!chosen) return
      void switchActiveCourseWorkspace(ctx, {
        workspaceId: chosen.workspaceId,
        path: chosen.path,
        title: chosen.label,
      })
    }

    const handleCreateCourseSubmit = async (): Promise<void> => {
      if (runtime.anySessionBusy || submittingCourse) return
      const trimmed = newCourseTitle.trim()
      if (!trimmed) return
      setSubmittingCourse(true)
      try {
        const created = await deskStore.createCourse(trimmed)
        if (created && created.ok) {
          setNewCourseTitle('')
          setCreatingCourse(false)
          await switchActiveCourseWorkspace(ctx, {
            workspaceId: created.workspaceId,
            path: created.course.path,
            title: created.course.title,
          })
        }
      } finally {
        setSubmittingCourse(false)
      }
    }

    const handleNewSession = (): void => {
      if (runtime.anySessionBusy || !runtime.activeCwd) return
      void startNewCourseSession(ctx, {
        workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
        path: runtime.activeCwd,
        title: desk.course?.title ?? runtime.activeWorkspace?.title,
      })
    }

    const handleSelectDocument = (packetId: string, boundSessionId?: string | null): void => {
      restoreMainConversationPanel(ctx)
      const targetSessionId = boundSessionId || runtime.activeSessionId
      if (boundSessionId && boundSessionId !== runtime.activeSessionId) {
        void openCourseConversation(ctx, boundSessionId)
      }
      if (!runtime.isTurnBusy && runtime.activeCwd) {
        void deskStore.selectPacket({
          cwd: runtime.activeCwd,
          sessionId: targetSessionId,
          packetId,
        })
      }
      openRightTabSafe(ctx, 'galley')
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('ivory:focus-paper-edit'))
        } catch {
          /* ignore */
        }
      }
    }

    const handleCompanionClick = (item: CompanionShelfItem): void => {
      restoreMainConversationPanel(ctx)
      if (item.rightTabKind) {
        openRightTabSafe(ctx, item.rightTabKind)
      }
      if (item.starterPrompt && !runtime.anySessionBusy && runtime.activeCwd && runtime.activeSession?.blank) {
        void startNewCourseSession(ctx, {
          workspaceId: runtime.activeWorkspace?.workspaceId ?? null,
          path: runtime.activeCwd,
          prompt: item.starterPrompt,
        })
      }
    }

    const handleRevealFolder = (): void => {
      if (!runtime.activeCwd) return
      void deskStore.revealOnDisk({
        cwd: runtime.activeCwd,
        ...(runtime.activeSessionId ? { sessionId: runtime.activeSessionId } : {}),
        ...(runtime.activeSession?.title ? { sessionTitle: runtime.activeSession.title } : {}),
      })
    }

    const renderCompanionSection = (
      headingKey: 'sourcesHeading' | 'unitPlanHeading' | 'companionHeading',
      items: readonly CompanionShelfItem[],
    ) => {
      if (items.length === 0) return null
      return (
        <div className="ivory-section">
          <div className="ivory-section-header">
            <span>{translate(locale, headingKey)}</span>
          </div>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ivory-shelf-item"
              data-testid={`ivory-companion-${item.id}`}
              onClick={() => handleCompanionClick(item)}
            >
              <span className="ivory-shelf-item-label">{pickLocalized(item.label, locale)}</span>
              {item.badge !== undefined ? (
                <span className="ivory-meta-badge">{String(item.badge)}</span>
              ) : null}
            </button>
          ))}
        </div>
      )
    }

    return (
      <div
        className="ivory-shelf"
        data-testid="ivory-studio-shelf"
        data-turn-busy={runtime.isTurnBusy ? 'true' : 'false'}
        data-any-busy={runtime.anySessionBusy ? 'true' : 'false'}
      >
        {runtime.otherSessionBusy ? (
          <button
            type="button"
            className="ivory-busy-pill ivory-busy-pill-action"
            data-testid="ivory-turn-busy-pill"
            title={translate(locale, 'turnBusyTooltip')}
            onClick={() => {
              const targetId = runtime.busySessionIds[0]
              if (targetId) void openCourseConversation(ctx, targetId)
            }}
          >
            <span>◐</span>
            <span>{translate(locale, 'turnBusyBackgroundPill')}</span>
          </button>
        ) : runtime.isTurnBusy ? (
          <div
            className="ivory-busy-pill"
            data-testid="ivory-turn-busy-pill"
            title={translate(locale, 'turnBusyTooltip')}
          >
            <span>◐</span>
            <span>{translate(locale, 'turnBusyPill')}</span>
          </div>
        ) : null}

        <div className="ivory-shelf-top-row">
          <select
            className="ivory-course-select"
            aria-label={translate(locale, 'coursesLabel')}
            value={creatingCourse ? '__new__' : selectedCourseKey}
            onMouseDown={() => onCourseSelectEngage()}
            onFocus={() => onCourseSelectEngage()}
            onChange={(e: any) => handleCourseSelectChange(String(e?.target?.value ?? ''))}
          >
            {courseOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
            <option value="__new__" disabled={runtime.anySessionBusy}>
              {translate(locale, 'newCourseButton')}
            </option>
          </select>

          <button
            type="button"
            className="ivory-btn"
            data-testid="ivory-new-session-btn"
            disabled={runtime.anySessionBusy || !runtime.activeCwd}
            onClick={handleNewSession}
          >
            {translate(locale, 'newSessionButton')}
          </button>
        </div>

        {creatingCourse ? (
          <div className="ivory-new-course-form" data-testid="ivory-new-course-form">
            <input
              type="text"
              className="ivory-input"
              placeholder={translate(locale, 'newCoursePlaceholder')}
              value={newCourseTitle}
              disabled={runtime.isTurnBusy || submittingCourse}
              onChange={(e: any) => setNewCourseTitle(String(e?.target?.value ?? ''))}
              onKeyDown={(e: any) => {
                if (e?.key === 'Enter') {
                  e.preventDefault?.()
                  void handleCreateCourseSubmit()
                } else if (e?.key === 'Escape') {
                  setCreatingCourse(false)
                  setNewCourseTitle('')
                }
              }}
            />
            <div className="ivory-shelf-top-row">
              <button
                type="button"
                className="ivory-btn ivory-btn-primary"
                disabled={runtime.isTurnBusy || submittingCourse || newCourseTitle.trim().length === 0}
                onClick={() => {
                  void handleCreateCourseSubmit()
                }}
              >
                {translate(locale, 'createCourseAction')}
              </button>
              <button
                type="button"
                className="ivory-btn"
                disabled={submittingCourse}
                onClick={() => {
                  setCreatingCourse(false)
                  setNewCourseTitle('')
                }}
              >
                {translate(locale, 'cancelAction')}
              </button>
            </div>
          </div>
        ) : null}

        {/* Noun-First DOCUMENTS Section */}
        <div className="ivory-section" data-testid="ivory-documents-section">
          <div className="ivory-section-header">
            <span>{translate(locale, 'documentsHeading')}</span>
            <span className="ivory-section-header-actions">
              {desk.documents.length > 0 ? <span>{desk.documents.length}</span> : null}
              {runtime.activeCwd ? (
                <button
                  type="button"
                  className="ivory-icon-btn"
                  data-testid="ivory-reveal-folder-btn"
                  title={translate(locale, 'openFolderTooltip')}
                  onClick={handleRevealFolder}
                >
                  📂
                </button>
              ) : null}
            </span>
          </div>
          {desk.documents.length === 0 ? (
            <div className="ivory-shelf-empty">{translate(locale, 'noDocumentsYet')}</div>
          ) : (
            desk.documents.map((doc) => {
              const rightMeta = formatDocRightMeta(doc, locale)
              return (
                <button
                  key={doc.id}
                  type="button"
                  className="ivory-shelf-item"
                  data-testid={`ivory-doc-${doc.id}`}
                  data-active={doc.id === desk.activePacketId ? 'true' : 'false'}
                  onClick={() => handleSelectDocument(doc.id, doc.sessionId)}
                >
                  <span className="ivory-dot" data-status={doc.statusDot}>
                    {STATUS_DOT_GLYPHS[doc.statusDot]}
                  </span>
                  <span className="ivory-shelf-item-label">{doc.title}</span>
                  {rightMeta ? <span className="ivory-meta-badge">{rightMeta}</span> : null}
                </button>
              )
            })
          )}
        </div>

        {/* Optional Companion Organ Sections (only rendered when installed) */}
        {renderCompanionSection('sourcesHeading', groupedShelfItems.sources)}
        {renderCompanionSection('unitPlanHeading', groupedShelfItems.unitPlan)}
        {renderCompanionSection('companionHeading', groupedShelfItems.custom)}

        {/* Quiet Course-Scoped CONVERSATIONS Disclosure */}
        <div className="ivory-section" data-testid="ivory-conversations-section">
          <button
            type="button"
            className="ivory-section-toggle"
            onClick={() => setConversationsOpen((prev) => !prev)}
          >
            <span>
              {conversationsOpen ? '▾ ' : '▸ '}
              {translate(locale, 'conversationsHeading')}
            </span>
            {courseConversations.length > 0 ? <span>{courseConversations.length}</span> : null}
          </button>
          {conversationsOpen ? (
            courseConversations.length === 0 ? (
              <div className="ivory-shelf-empty">{translate(locale, 'noConversationsYet')}</div>
            ) : (
              courseConversations.map((sess) => {
                const isSessRunning = runtime.busySessionIds.includes(sess.id)
                return (
                  <button
                    key={sess.id}
                    type="button"
                    className="ivory-shelf-item"
                    data-testid={`ivory-conv-${sess.id}`}
                    data-active={sess.id === runtime.activeSessionId ? 'true' : 'false'}
                    onClick={() => {
                      void openCourseConversation(ctx, sess.id)
                    }}
                  >
                    {isSessRunning ? (
                      <span
                        className="ivory-dot"
                        data-status="staged"
                        data-testid={`ivory-conv-running-${sess.id}`}
                      >
                        ◐
                      </span>
                    ) : null}
                    <span className="ivory-shelf-item-label">
                      {sess.title?.trim() || translate(locale, 'untitledConversation')}
                    </span>
                  </button>
                )
              })
            )
          ) : null}
        </div>
        {/* Living Slender Ivory Tower anchored at bottom of left sidebar right above ··· Mehr */}
        <div
          className="ivory-leaves-tower-plaque"
          data-testid="ivory-leaves-btn"
          title={translate(locale, 'leavesButtonTooltip')}
          onClick={() => setLeavesOpen(true)}
        >
          <IvoryTowerSvg
            descriptors={DEFAULT_STUDIO_LEAVES}
            snapshotsById={leafSnapshots}
            locale={locale}
            selectedId={leavesOpen ? selectedLeafId : null}
            onSelectLeaf={(id) => {
              setSelectedLeafId(id)
              setLeavesOpen(true)
            }}
          />
          <button
            type="button"
            className="ivory-leaves-tower-caption"
            aria-label={translate(locale, 'leavesDrawerTitle')}
            onClick={(ev: any) => {
              ev?.stopPropagation?.()
              setLeavesOpen(true)
            }}
          >
            <span className="ivory-leaves-footer-count" data-testid="ivory-leaves-footer-count">
              {hasLeafSnapshots
                ? `${activeLeavesCount}/${DEFAULT_STUDIO_LEAVES.length}`
                : `–/${DEFAULT_STUDIO_LEAVES.length}`}
            </span>
          </button>
        </div>

        <StudioLeavesModal
          ctx={ctx}
          open={leavesOpen}
          locale={locale}
          initialSelectedId={selectedLeafId}
          onClose={() => setLeavesOpen(false)}
          initialSnapshots={leafSnapshots}
          onSnapshotsChange={setLeafSnapshots}
        />
      </div>
    )
  }
}
