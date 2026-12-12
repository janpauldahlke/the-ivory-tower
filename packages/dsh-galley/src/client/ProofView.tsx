/**
 * Fahnenabzug (Proof View) — 2026 Paper-First Workbench.
 *
 * Renders host-compiled Typst SVGs inline per page on an elevated warm desk canvas,
 * with a single-row scrollable sheet strip, floating translucent paper controls
 * (Orientation · Target Pages · HiDPI Paper Zoom), warm Ivory Forest Green hit-bands,
 * and Pauline's Direct-on-Paper Floating Editor Overlay (click any block on the A4
 * sheet to edit text, accept/revert AI proposals, or reorder in-place without ever
 * opening the CMS block drawer). Zero client Typst compiler imports.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, WheelEvent } from 'react'
import type {
  AssetId,
  AssetMeta,
  Block,
  BlockId,
  BlockType,
  GalleyLocale,
  GalleyProposal,
  PacketId,
  SheetId,
  StateProofView,
  StateSheetView,
} from '../shared/types.ts'
import { getGalleyStrings } from '../shared/i18n.ts'
import { serializeInlines } from '../shared/inlineMarkup.ts'
import { BlockEditor } from './BlockEditor.tsx'
import { FundusSpotlight, probeFundusAvailable } from './FundusSpotlight.tsx'
import {
  computeInsertGaps,
  createStarterBlockPayload,
  decodeSvgDataUri,
  formatOverflowBanner,
  hitBandToPercentRect,
  paperPageWidthStyle,
  paperZoomFromWheelDelta,
  paperZoomLabel,
  stepPaperZoom,
  type CommitOutcome,
  type PaperZoomLevel,
} from './paneModel.ts'

export interface ProofViewProps {
  sheets: StateSheetView[]
  proofs: StateProofView[]
  selectedSheetId: SheetId
  selectedBlockId: BlockId | null
  busy?: boolean
  locale?: GalleyLocale | string | null
  assets?: Record<AssetId, AssetMeta>
  proposals?: GalleyProposal[]
  onSelectSheet: (sheetId: SheetId) => void
  onSelectBlock: (blockId: BlockId, opts?: { focusEditor?: boolean }) => void
  onUpdateTargetPages: (sheetId: SheetId, targetPages: number | null) => void
  onUpdateOrientation: (sheetId: SheetId, orientation: 'portrait' | 'landscape') => void
  onAddSheet: (title?: string) => void
  onRenameSheet: (sheetId: SheetId, title: string) => void
  onRemoveSheet: (sheetId: SheetId) => void
  /** Optional direct-on-paper editing hooks (reuses BlockEditor + host routes). */
  onCommitPatch?: (blockId: BlockId, patch: Record<string, unknown>, baseHash?: string) => Promise<CommitOutcome>
  onUploadAsset?: (args: {
    blockId: BlockId
    slotMode: 'media-right' | 'media-left' | 'media-below'
    mimeType: string
    dataBase64: string
    alt?: string
    widthCm?: number
  }) => Promise<void>
  onMoveBlock?: (blockId: BlockId, direction: 'up' | 'down') => Promise<void>
  onRemoveBlock?: (blockId: BlockId) => Promise<void>
  onInsertBlock?: (
    sheetId: SheetId,
    block: Record<string, unknown>,
    afterBlockId?: BlockId,
    beforeBlockId?: BlockId,
  ) => Promise<BlockId | null | void>
  onDecideProposal?: (
    proposalId: string,
    action: 'accept' | 'revert',
    opts?: { reExport?: boolean },
  ) => Promise<void>
  onResolveAnnotation?: (blockId: BlockId, annotationId: string) => Promise<void>
  onUnresolveAnnotation?: (blockId: BlockId, annotationId: string) => Promise<void>
  onReferenceInChat?: (blockId: BlockId) => void
  onDirtyChange?: (blockId: BlockId, dirty: boolean) => void
  /** Optional context for the inline Fundus Spotlight inside "+ Block" (fail-open). */
  cwd?: string | null
  sessionId?: string | null
  packetId?: PacketId | null
  onAfterExternalInsert?: (insertedBlockId?: BlockId | null) => Promise<void> | void
  onOpenFundus?: () => void
}

function blockTypeLabel(type: Block['type'], isDe: boolean): string {
  if (isDe) {
    switch (type) {
      case 'header': return 'Kopfbereich'
      case 'heading': return 'Überschrift'
      case 'prose': return 'Absatz'
      case 'source_text': return 'Quellentext'
      case 'task': return 'Aufgabe'
      case 'table': return 'Tabelle'
      case 'callout': return 'Kasten'
      case 'answer': return 'Lösung'
      default: return type
    }
  }
  switch (type) {
    case 'header': return 'Header'
    case 'heading': return 'Heading'
    case 'prose': return 'Paragraph'
    case 'source_text': return 'Source Text'
    case 'task': return 'Task'
    case 'table': return 'Table'
    case 'callout': return 'Callout'
    case 'answer': return 'Answer'
    default: return type
  }
}

const sheetStripStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 6,
  padding: '5px 10px',
  borderBottom: '1px solid var(--ivory-line, rgba(128,128,128,0.2))',
  background: 'var(--ivory-paper, #FAF7F2)',
  fontSize: 12,
  flexShrink: 0,
}

const pillBtn = (active: boolean): CSSProperties => ({
  color: active ? 'var(--ivory-ink, #1C1917)' : 'var(--ivory-ink-muted, #57534E)',
  background: active ? 'var(--ivory-surface-hover, #E6DFD3)' : 'transparent',
  border: active
    ? '1px solid var(--ivory-line-strong, #CFC6B8)'
    : '1px solid transparent',
  borderRadius: 6,
  padding: '3px 8px',
  fontSize: 11,
  fontWeight: active ? 600 : 500,
  cursor: 'pointer',
  lineHeight: 1.35,
  whiteSpace: 'nowrap',
  flexShrink: 0,
  transition: 'background 120ms ease, border-color 120ms ease, color 120ms ease',
})

const floatingPillBtn = (active: boolean): CSSProperties => ({
  color: active ? 'var(--ivory-ink, #1C1917)' : 'var(--ivory-ink-muted, #57534E)',
  background: active ? 'var(--ivory-surface-hover, #E6DFD3)' : 'transparent',
  border: '1px solid transparent',
  borderRadius: 5,
  padding: '2px 7px',
  fontSize: 11,
  fontWeight: active ? 600 : 500,
  cursor: 'pointer',
  lineHeight: 1.35,
  whiteSpace: 'nowrap',
})

const overlayIconBtn: CSSProperties = {
  color: 'var(--ivory-ink-muted, #57534E)',
  background: 'transparent',
  border: '1px solid var(--ivory-line, #E3DCD0)',
  borderRadius: 5,
  padding: '2px 7px',
  fontSize: 11,
  cursor: 'pointer',
  lineHeight: 1.35,
}

export function ProofView(props: ProofViewProps): ReactNode {
  const {
    sheets,
    proofs,
    selectedSheetId,
    selectedBlockId,
    busy,
    locale,
    assets,
    proposals,
    onSelectSheet,
    onSelectBlock,
    onUpdateTargetPages,
    onUpdateOrientation,
    onAddSheet,
    onRenameSheet,
    onRemoveSheet,
    onCommitPatch,
    onUploadAsset,
    onMoveBlock,
    onRemoveBlock,
    onInsertBlock,
    onDecideProposal,
    onResolveAnnotation,
    onUnresolveAnnotation,
    onReferenceInChat,
    onDirtyChange,
    cwd,
    sessionId,
    packetId,
    onAfterExternalInsert,
    onOpenFundus,
  } = props

  const ui = getGalleyStrings(locale).ui
  const isDe = locale === 'de'
  const [zoom, setZoom] = useState<PaperZoomLevel>('fit')
  const [renamingSheet, setRenamingSheet] = useState(false)
  const [sheetTitleDraft, setSheetTitleDraft] = useState('')
  const [hoveredBlockId, setHoveredBlockId] = useState<BlockId | null>(null)
  const [hoveredGapKey, setHoveredGapKey] = useState<string | null>(null)
  const [overlayBlockId, setOverlayBlockId] = useState<BlockId | null>(null)
  const [overlayFocusNonce, setOverlayFocusNonce] = useState(0)
  const overlaySwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (overlaySwitchTimerRef.current) clearTimeout(overlaySwitchTimerRef.current)
    }
  }, [])
  const [sheetMenuOpen, setSheetMenuOpen] = useState(false)
  const [insertPickerAnchor, setInsertPickerAnchor] = useState<
    { kind: 'end' } | { kind: 'after'; blockId: BlockId } | { kind: 'before'; blockId: BlockId } | null
  >(null)
  const [spotlightMode, setSpotlightMode] = useState(false)
  const [fundusAvailable, setFundusAvailable] = useState(false)

  useEffect(() => {
    if (!insertPickerAnchor) {
      setSpotlightMode(false)
      return
    }
    let cancelled = false
    void probeFundusAvailable().then((ok) => {
      if (!cancelled) setFundusAvailable(ok)
    })
    return () => {
      cancelled = true
    }
  }, [insertPickerAnchor])

  const activeSheet = sheets.find((s) => s.id === selectedSheetId) ?? sheets[0]
  const activeProof = proofs.find((p) => p.sheetId === activeSheet?.id)

  // Close inline overlay when switching sheets or if target block was removed
  useEffect(() => {
    if (!overlayBlockId) return
    const exists = activeSheet?.blocks.some((b) => b.id === overlayBlockId)
    if (!exists) setOverlayBlockId(null)
  }, [activeSheet, overlayBlockId])

  // Escape closes the floating direct-on-paper editor overlay
  useEffect(() => {
    if (!overlayBlockId || typeof window === 'undefined') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverlayBlockId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [overlayBlockId])

  const openAnnotatedBlockIds = useMemo(() => {
    const ids = new Set<BlockId>()
    for (const ann of activeSheet?.annotations ?? []) {
      if (!ann.resolved) ids.add(ann.blockId)
    }
    return ids
  }, [activeSheet])

  const pendingProposalsByBlock = useMemo(() => {
    const map = new Map<BlockId, GalleyProposal[]>()
    for (const prop of proposals ?? []) {
      if (prop.status !== 'pending') continue
      const list = map.get(prop.targetBlockId) ?? []
      list.push(prop)
      map.set(prop.targetBlockId, list)
    }
    return map
  }, [proposals])

  const decodedPages = useMemo(() => {
    if (!activeProof?.svgPages) return []
    return activeProof.svgPages.map((uri) => decodeSvgDataUri(uri))
  }, [activeProof])

  const selectedBlockPage =
    selectedBlockId && activeProof?.blockToPage && selectedBlockId in activeProof.blockToPage
      ? activeProof.blockToPage[selectedBlockId]
      : null

  const targetPages = activeSheet?.geometry?.targetPages
  const orientation = activeSheet?.geometry?.orientation ?? 'portrait'

  const overlayBlock = overlayBlockId
    ? activeSheet?.blocks.find((b) => b.id === overlayBlockId) ?? null
    : null
  const overlayBlockIndex = overlayBlock
    ? (activeSheet?.blocks.findIndex((b) => b.id === overlayBlock.id) ?? -1)
    : -1
  const overlayProposals = overlayBlock ? pendingProposalsByBlock.get(overlayBlock.id) ?? [] : []
  const overlayAnnotations = overlayBlock
    ? (activeSheet?.annotations ?? []).filter((a) => a.blockId === overlayBlock.id)
    : []
  const allSheetBlockIds = useMemo(
    () => (activeSheet?.blocks ?? []).map((b) => b.id),
    [activeSheet],
  )

  const onPaperWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return
    e.preventDefault()
    setZoom((z) => paperZoomFromWheelDelta(z, e.deltaY))
  }, [])

  const closeOverlayClean = () => {
    if (overlaySwitchTimerRef.current) {
      clearTimeout(overlaySwitchTimerRef.current)
      overlaySwitchTimerRef.current = null
    }
    setOverlayBlockId(null)
  }

  const handlePaperBlockClick = (blockId: BlockId) => {
    if (overlaySwitchTimerRef.current) {
      clearTimeout(overlaySwitchTimerRef.current)
      overlaySwitchTimerRef.current = null
    }
    onSelectBlock(blockId, { focusEditor: true })
    if (onCommitPatch && onUploadAsset) {
      const openTarget = () => {
        setOverlayBlockId(blockId)
        setOverlayFocusNonce((n) => n + 1)
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          try {
            window.dispatchEvent(new CustomEvent('ivory:focus-paper-edit'))
          } catch {
            /* ignore */
          }
        }
      }
      if (overlayBlockId && overlayBlockId !== blockId) {
        // Close the previous block overlay first (letting onBlur flush) and open the new one
        // after a crisp 90 ms transition beat so switching blocks feels natural and effortless.
        setOverlayBlockId(null)
        overlaySwitchTimerRef.current = setTimeout(() => {
          overlaySwitchTimerRef.current = null
          openTarget()
        }, 90)
      } else {
        openTarget()
      }
    }
  }

  const activeSheetIndex = Math.max(
    0,
    sheets.findIndex((s) => s.id === activeSheet?.id),
  )

  const handleInsertNewBlock = async (type: BlockType) => {
    if (!activeSheet || !onInsertBlock) return
    const afterId = insertPickerAnchor?.kind === 'after' ? insertPickerAnchor.blockId : undefined
    const beforeId = insertPickerAnchor?.kind === 'before' ? insertPickerAnchor.blockId : undefined
    setInsertPickerAnchor(null)
    const starter = createStarterBlockPayload(type)
    const createdId = await onInsertBlock(activeSheet.id, starter, afterId, beforeId)
    if (createdId) {
      handlePaperBlockClick(createdId)
    }
  }

  const QUICK_BLOCK_TYPES: ReadonlyArray<{ type: BlockType; icon: string }> = [
    { type: 'heading', icon: '§' },
    { type: 'prose', icon: '¶' },
    { type: 'task', icon: '☑' },
    { type: 'table', icon: '⊞' },
    { type: 'callout', icon: '◆' },
    { type: 'source_text', icon: '❝' },
    { type: 'answer', icon: '✓' },
    { type: 'header', icon: '▤' },
  ]

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Sheet navigation strip — zero horizontal scrollbars: inline pills for <=3 sheets, sleek dropdown + prev/next for 4+ sheets */}
      <div style={{ ...sheetStripStyle, position: 'relative' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            minWidth: 0,
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {sheets.length <= 3 ? (
            sheets.map((sh) => {
              const pr = proofs.find((p) => p.sheetId === sh.id)
              const hasOverflow = (pr?.overflowLinesOnLastPage ?? 0) > 0
              const active = sh.id === activeSheet?.id
              return (
                <button
                  key={sh.id}
                  type="button"
                  title={sh.title}
                  data-testid={`galley-sheet-tab-${sh.id}`}
                  onClick={() => {
                    setRenamingSheet(false)
                    setOverlayBlockId(null)
                    setSheetMenuOpen(false)
                    onSelectSheet(sh.id)
                  }}
                  style={{
                    ...pillBtn(active),
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    flex: '0 1 auto',
                    minWidth: 0,
                    maxWidth: 220,
                    overflow: 'hidden',
                    borderColor: hasOverflow
                      ? '#d97706'
                      : active
                        ? 'var(--ivory-line-strong, #CFC6B8)'
                        : 'transparent',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                    {sh.title}
                  </span>
                  <span style={{ opacity: 0.62, fontWeight: 400, flexShrink: 0 }}>({pr?.pages ?? 0}{isDe ? ' S.' : 'p'})</span>
                  {hasOverflow ? <span style={{ color: '#d97706', flexShrink: 0 }}>⚠</span> : null}
                </button>
              )
            })
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>
              <button
                type="button"
                title={isDe ? 'Vorheriger Bogen' : 'Previous sheet'}
                disabled={activeSheetIndex <= 0}
                onClick={() => {
                  const prev = sheets[activeSheetIndex - 1]
                  if (prev) {
                    setOverlayBlockId(null)
                    setSheetMenuOpen(false)
                    onSelectSheet(prev.id)
                  }
                }}
                style={{ ...pillBtn(false), opacity: activeSheetIndex <= 0 ? 0.35 : 1, padding: '3px 6px' }}
              >
                ‹
              </button>
              <button
                type="button"
                title={activeSheet?.title ?? ui.sheet}
                data-testid="galley-sheet-dropdown-btn"
                onClick={() => setSheetMenuOpen((v) => !v)}
                style={{
                  ...pillBtn(true),
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  flex: '0 1 auto',
                  minWidth: 0,
                  maxWidth: 340,
                  overflow: 'hidden',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                  {activeSheet?.title ?? ui.sheet}
                </span>
                <span style={{ opacity: 0.65, fontWeight: 400, fontSize: 10, flexShrink: 0 }}>
                  {activeSheetIndex + 1}/{sheets.length} · {activeProof?.pages ?? 0}{isDe ? ' S.' : 'p'}
                </span>
                <span style={{ opacity: 0.7, flexShrink: 0 }}>{sheetMenuOpen ? '▴' : '▾'}</span>
              </button>
              <button
                type="button"
                title={isDe ? 'Nächster Bogen' : 'Next sheet'}
                disabled={activeSheetIndex >= sheets.length - 1}
                onClick={() => {
                  const next = sheets[activeSheetIndex + 1]
                  if (next) {
                    setOverlayBlockId(null)
                    setSheetMenuOpen(false)
                    onSelectSheet(next.id)
                  }
                }}
                style={{
                  ...pillBtn(false),
                  opacity: activeSheetIndex >= sheets.length - 1 ? 0.35 : 1,
                  padding: '3px 6px',
                }}
              >
                ›
              </button>
            </div>
          )}
        </div>

        {/* Vertical Sheet Picker Popover (zero horizontal scrollbars, scales to 25+ sheets cleanly) */}
        {sheetMenuOpen && sheets.length > 3 && (
          <div
            data-testid="galley-sheet-dropdown-menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 10,
              zIndex: 40,
              minWidth: 280,
              maxWidth: 420,
              maxHeight: 320,
              overflowY: 'auto',
              padding: 6,
              borderRadius: 8,
              background: 'var(--ivory-paper, #FAF7F2)',
              border: '1px solid var(--ivory-line-strong, #CFC6B8)',
              boxShadow: '0 10px 28px rgba(28, 25, 23, 0.16)',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            {sheets.map((sh, i) => {
              const pr = proofs.find((p) => p.sheetId === sh.id)
              const hasOverflow = (pr?.overflowLinesOnLastPage ?? 0) > 0
              const active = sh.id === activeSheet?.id
              return (
                <button
                  key={sh.id}
                  type="button"
                  data-testid={`galley-sheet-tab-${sh.id}`}
                  onClick={() => {
                    setRenamingSheet(false)
                    setOverlayBlockId(null)
                    setSheetMenuOpen(false)
                    onSelectSheet(sh.id)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 9px',
                    borderRadius: 6,
                    border: active
                      ? '1px solid var(--ivory-line-strong, #CFC6B8)'
                      : '1px solid transparent',
                    background: active ? 'var(--ivory-surface-hover, #E6DFD3)' : 'transparent',
                    color: 'var(--ivory-ink, #1C1917)',
                    fontSize: 12,
                    fontWeight: active ? 600 : 400,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span style={{ opacity: 0.55, marginRight: 6 }}>{i + 1}.</span>
                    {sh.title}
                  </span>
                  <span style={{ fontSize: 11, opacity: 0.7, flexShrink: 0 }}>
                    {pr?.pages ?? 0} {isDe ? 'S.' : 'p'}
                    {hasOverflow ? <span style={{ color: '#d97706', marginLeft: 4 }}>⚠</span> : null}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* Compact pinned sheet CRUD actions on the right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
          {activeSheet && renamingSheet ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <input
                aria-label={ui.renameSheet}
                value={sheetTitleDraft}
                autoFocus
                onChange={(e) => setSheetTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && sheetTitleDraft.trim()) {
                    setRenamingSheet(false)
                    onRenameSheet(activeSheet.id, sheetTitleDraft.trim())
                  } else if (e.key === 'Escape') {
                    setRenamingSheet(false)
                  }
                }}
                style={{
                  color: 'inherit',
                  background: 'var(--ivory-paper, #FAF7F2)',
                  border: '1px solid var(--ivory-line-strong, #CFC6B8)',
                  borderRadius: 5,
                  padding: '2px 6px',
                  fontSize: 11,
                  width: 120,
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (sheetTitleDraft.trim()) {
                    setRenamingSheet(false)
                    onRenameSheet(activeSheet.id, sheetTitleDraft.trim())
                  }
                }}
                style={pillBtn(true)}
              >
                ✓
              </button>
            </span>
          ) : (
            <>
              <button
                type="button"
                data-testid="galley-add-sheet-btn"
                title={ui.addSheet}
                disabled={busy}
                onClick={() => onAddSheet()}
                style={{ ...pillBtn(false), border: '1px solid var(--ivory-line, #E3DCD0)' }}
              >
                {ui.addSheet}
              </button>
              {activeSheet && (
                <button
                  type="button"
                  title={ui.renameSheet}
                  onClick={() => {
                    setSheetTitleDraft(activeSheet.title)
                    setRenamingSheet(true)
                  }}
                  style={pillBtn(false)}
                >
                  ✎
                </button>
              )}
              {activeSheet && sheets.length > 1 && (
                <button
                  type="button"
                  data-testid="galley-remove-sheet-btn"
                  title={ui.removeSheet}
                  disabled={busy}
                  onClick={() => onRemoveSheet(activeSheet.id)}
                  style={pillBtn(false)}
                >
                  ✕
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Scrollable proof canvas — warm desk backdrop + elevated A4 paper sheets */}
      <div
        data-testid="galley-proof-scroll"
        onWheel={onPaperWheel}
        onMouseDown={() => {
          if (sheetMenuOpen) setSheetMenuOpen(false)
          if (insertPickerAnchor) setInsertPickerAnchor(null)
        }}
        onClick={() => {
          if (overlayBlockId) closeOverlayClean()
        }}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'auto',
          padding: '16px 5% 76px',
          background: 'var(--ivory-desk, #EFE9DF)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          scrollBehavior: 'smooth',
        }}
      >
        {activeProof?.compileError && (
          <div
            data-testid="galley-compile-error"
            style={{
              width: '100%',
              maxWidth: 620,
              boxSizing: 'border-box',
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid #B3402A',
              background: 'var(--ivory-correction-soft, #F7EAE6)',
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 700, color: '#B3402A', marginBottom: 4 }}>
              Typst compile error · {activeSheet?.title ?? selectedSheetId}
            </div>
            <code style={{ display: 'block', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 11 }}>
              {activeProof.compileError.message}
            </code>
            {activeProof.compileError.blockId && (
              <button
                type="button"
                onClick={() => handlePaperBlockClick(activeProof.compileError!.blockId!)}
                style={{ ...pillBtn(false), marginTop: 6, borderColor: '#B3402A', color: '#B3402A' }}
              >
                {activeProof.compileError.blockId}
              </button>
            )}
          </div>
        )}

        {!activeProof?.compileError && decodedPages.length === 0 && (
          <div style={{ opacity: 0.65, fontSize: 12, padding: 28 }}>
            {isDe ? 'Noch kein Fahnenabzug vorhanden.' : 'No galley proof available.'}
          </div>
        )}

        {decodedPages.map((svgMarkup, idx) => {
          const total = activeProof?.pages ?? decodedPages.length
          const dims = activeProof?.perPage?.[idx] ?? { wPt: 595, hPt: 842 }
          const isLandscapePage = dims.wPt > dims.hPt
          const baseMaxWidth = isLandscapePage ? 1160 : 940
          const isLastPage = idx === total - 1
          const overflowText = isLastPage
            ? formatOverflowBanner(activeProof?.overflowLinesOnLastPage ?? 0, targetPages)
            : null
          const isFocusedPage = selectedBlockPage === idx
          const pageHitBands = (activeProof?.hitBands ?? []).filter((b) => b.pageIndex === idx)

          const widthStyle: CSSProperties = paperPageWidthStyle(zoom, baseMaxWidth)

          return (
            <div
              key={`${activeSheet?.id ?? 's'}-p${idx}`}
              data-testid={`galley-proof-page-${idx + 1}`}
              style={{
                ...widthStyle,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  background: '#ffffff',
                  color: '#000000',
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: isFocusedPage
                    ? '0 0 0 1.5px rgba(61,107,79,0.55), 0 8px 28px rgba(28,25,23,0.12)'
                    : '0 4px 20px rgba(28,25,23,0.10), 0 1px 3px rgba(28,25,23,0.06)',
                  border: overflowText ? '1.5px solid #d97706' : '1px solid rgba(28,25,23,0.08)',
                }}
              >
                <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />

                {/* Direct-on-Paper hit-bands — Ivory Forest Green hover + click to open floating editor */}
                {pageHitBands.map((band) => {
                  const { topPct, heightPct } = hitBandToPercentRect(band, dims.hPt)
                  const isHovered = hoveredBlockId === band.blockId
                  const isSelected = selectedBlockId === band.blockId || overlayBlockId === band.blockId
                  const hasOpenNote = openAnnotatedBlockIds.has(band.blockId)
                  const blockProposals = pendingProposalsByBlock.get(band.blockId) ?? []
                  const hasProposal = blockProposals.length > 0
                  return (
                    <button
                      key={`${idx}-${band.blockId}`}
                      type="button"
                      data-testid={`galley-hitband-${band.blockId}-p${idx + 1}`}
                      aria-label={`Edit block ${band.blockId}`}
                      title={ui.clickToEditPaper}
                      onMouseEnter={() => setHoveredBlockId(band.blockId)}
                      onMouseLeave={() => setHoveredBlockId((cur) => (cur === band.blockId ? null : cur))}
                      onClick={(ev) => {
                        ev.stopPropagation()
                        handlePaperBlockClick(band.blockId)
                      }}
                      style={{
                        position: 'absolute',
                        left: '2.5%',
                        right: '2.5%',
                        top: `${topPct}%`,
                        height: `${heightPct}%`,
                        padding: 0,
                        margin: 0,
                        cursor: 'pointer',
                        borderRadius: 4,
                        background: hasProposal
                          ? isHovered
                            ? 'rgba(61, 107, 79, 0.14)'
                            : 'rgba(61, 107, 79, 0.07)'
                          : isHovered
                            ? 'rgba(61, 107, 79, 0.08)'
                            : isSelected
                              ? 'rgba(61, 107, 79, 0.04)'
                              : hasOpenNote
                                ? 'rgba(217, 119, 6, 0.05)'
                                : 'transparent',
                        border: isHovered
                          ? '1px dashed rgba(61, 107, 79, 0.55)'
                          : hasProposal
                            ? '1px solid rgba(61, 107, 79, 0.35)'
                            : '1px solid transparent',
                        borderLeft:
                          hasProposal || isHovered || isSelected
                            ? '3px solid #3D6B4F'
                            : hasOpenNote
                              ? '3px solid #d97706'
                              : '3px solid transparent',
                        transition: 'background 110ms ease, border-color 110ms ease',
                      }}
                    >
                      {hasOpenNote && (
                        <span
                          data-testid={`galley-hitband-pin-${band.blockId}`}
                          style={{
                            position: 'absolute',
                            top: 3,
                            left: 4,
                            fontSize: 9,
                            fontWeight: 600,
                            lineHeight: 1.2,
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: '#d97706',
                            color: '#ffffff',
                            pointerEvents: 'none',
                          }}
                        >
                          📌 {ui.openNoteBadge}
                        </span>
                      )}
                      {hasProposal && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 4,
                            fontSize: 9,
                            fontWeight: 600,
                            lineHeight: 1.2,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: '#3D6B4F',
                            color: '#ffffff',
                            pointerEvents: 'none',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.16)',
                          }}
                        >
                          ✓ {ui.proposalBadge}
                        </span>
                      )}
                      {!hasProposal && (isHovered || isSelected) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 4,
                            fontSize: 9,
                            fontWeight: 600,
                            lineHeight: 1.2,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: 'rgba(28, 25, 23, 0.82)',
                            color: '#FAF7F2',
                            pointerEvents: 'none',
                          }}
                        >
                          ✎ {ui.editBlock}
                        </span>
                      )}
                    </button>
                  )
                })}

                {/* Quiet hover-only between-block '+' insertion hairlines */}
                {onInsertBlock &&
                  computeInsertGaps(pageHitBands, dims.hPt, idx === 0).map((gap) => {
                    const isGapActive =
                      (insertPickerAnchor?.kind === gap.kind &&
                        insertPickerAnchor.blockId === gap.blockId) ||
                      hoveredGapKey === gap.key
                    return (
                      <button
                        key={gap.key}
                        type="button"
                        data-testid={`galley-insert-gap-${gap.key}`}
                        aria-label={
                          gap.kind === 'before'
                            ? isDe
                              ? `Block vor ${gap.blockId} einfügen`
                              : `Insert block before ${gap.blockId}`
                            : isDe
                              ? `Block nach ${gap.blockId} einfügen`
                              : `Insert block after ${gap.blockId}`
                        }
                        title={
                          gap.kind === 'before'
                            ? isDe
                              ? 'Neuen Block hier oben einfügen'
                              : 'Insert block above'
                            : isDe
                              ? 'Neuen Block hier einfügen'
                              : 'Insert block here'
                        }
                        disabled={busy}
                        onMouseEnter={() => setHoveredGapKey(gap.key)}
                        onMouseLeave={() =>
                          setHoveredGapKey((cur) => (cur === gap.key ? null : cur))
                        }
                        onClick={(ev) => {
                          ev.stopPropagation()
                          setInsertPickerAnchor((cur) =>
                            cur && cur.kind === gap.kind && cur.blockId === gap.blockId
                              ? null
                              : { kind: gap.kind, blockId: gap.blockId },
                          )
                        }}
                        style={{
                          position: 'absolute',
                          left: '2.5%',
                          right: '2.5%',
                          top: `${gap.topPct}%`,
                          height: 12,
                          transform: 'translateY(-50%)',
                          zIndex: 6,
                          padding: 0,
                          margin: 0,
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          opacity: isGapActive ? 1 : 0,
                          transition: 'opacity 120ms ease',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            height: 1.5,
                            background: 'rgba(61, 107, 79, 0.72)',
                            pointerEvents: 'none',
                          }}
                        />
                        <span
                          aria-hidden="true"
                          style={{
                            position: 'relative',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 18,
                            height: 18,
                            borderRadius: 999,
                            background: '#3D6B4F',
                            color: '#FAF7F2',
                            fontSize: 12,
                            fontWeight: 700,
                            lineHeight: 1,
                            boxShadow: '0 1px 4px rgba(28, 25, 23, 0.22)',
                            pointerEvents: 'none',
                          }}
                        >
                          +
                        </span>
                      </button>
                    )
                  })}
              </div>

              {/* Subtle page caption */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  color: 'var(--ivory-ink-subtle, #8A8379)',
                  letterSpacing: '0.02em',
                }}
              >
                {isDe ? `Seite ${idx + 1} von ${total}` : `Page ${idx + 1} of ${total}`}
              </div>

              {/* Spec 04 §3: Amber overflow strip on last page */}
              {overflowText && (
                <div
                  data-testid="galley-overflow-strip"
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(217, 119, 6, 0.14)',
                    border: '1px solid #d97706',
                    color: '#92400e',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span>⚠ {overflowText}</span>
                  <span style={{ fontSize: 11, fontWeight: 400, opacity: 0.9 }}>
                    {ui.overflowHint}
                  </span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Floating block-type picker popover (triggered from floating "+ Block" or overlay "+") */}
      {insertPickerAnchor && onInsertBlock && (
        <div
          data-testid="galley-paper-insert-picker"
          style={{
            position: 'absolute',
            bottom: overlayBlock ? 'calc(min(54%, 440px) + 18px)' : 54,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            display: 'flex',
            flexWrap: spotlightMode ? 'nowrap' : 'wrap',
            justifyContent: 'center',
            gap: 5,
            padding: spotlightMode ? '10px 10px 8px' : '8px 10px',
            borderRadius: 10,
            background: 'var(--ivory-paper, #FAF7F2)',
            color: 'var(--ivory-ink, #1C1917)',
            border: '1px solid var(--ivory-line-strong, #CFC6B8)',
            boxShadow: '0 10px 28px rgba(28, 25, 23, 0.18)',
            maxWidth: 'min(450px, calc(100% - 24px))',
          }}
        >
          {spotlightMode && activeSheet ? (
            <FundusSpotlight
              isDe={isDe}
              cwd={cwd}
              sessionId={sessionId}
              packetId={packetId}
              sheetId={activeSheet.id}
              beforeBlockId={
                insertPickerAnchor.kind === 'before' ? insertPickerAnchor.blockId : undefined
              }
              afterBlockId={
                insertPickerAnchor.kind === 'after' ? insertPickerAnchor.blockId : undefined
              }
              onBack={() => setSpotlightMode(false)}
              onClose={() => {
                setSpotlightMode(false)
                setInsertPickerAnchor(null)
              }}
              onOpenFundus={onOpenFundus}
              onInserted={async (bid) => {
                await onAfterExternalInsert?.(bid)
              }}
            />
          ) : (
            <>
              {QUICK_BLOCK_TYPES.map((bt) => (
                <button
                  key={bt.type}
                  type="button"
                  disabled={busy}
                  onClick={() => { void handleInsertNewBlock(bt.type) }}
                  style={{
                    ...overlayIconBtn,
                    background: 'var(--ivory-desk, #EFE9DF)',
                    color: 'var(--ivory-ink, #1C1917)',
                    fontWeight: 500,
                    padding: '4px 9px',
                  }}
                >
                  {bt.icon} {blockTypeLabel(bt.type, isDe)}
                </button>
              ))}
              {fundusAvailable && (
                <button
                  type="button"
                  data-testid="galley-paper-from-fundus-btn"
                  disabled={busy}
                  onClick={() => setSpotlightMode(true)}
                  style={{
                    ...overlayIconBtn,
                    background: 'rgba(61, 107, 79, 0.12)',
                    borderColor: '#3D6B4F',
                    color: '#3D6B4F',
                    fontWeight: 600,
                    padding: '4px 9px',
                  }}
                >
                  🏛 {isDe ? 'Aus Fundus…' : 'From Library…'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setInsertPickerAnchor(null)}
                style={{ ...overlayIconBtn, padding: '4px 8px' }}
              >
                ✕
              </button>
            </>
          )}
        </div>
      )}

      {/* Floating translucent bottom paper controls pill (+ Block · Orientation · Target · Zoom) */}
      {!overlayBlock && (
        <div
          data-testid="galley-floating-controls"
          style={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 15,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 8px',
            borderRadius: 999,
            background: 'var(--ivory-paper-translucent, rgba(250, 247, 242, 0.94))',
            color: 'var(--ivory-ink, #1C1917)',
            backdropFilter: 'blur(8px)',
            border: '1px solid var(--ivory-line-strong, #CFC6B8)',
            boxShadow: '0 4px 16px rgba(28, 25, 23, 0.12)',
            fontSize: 11,
            maxWidth: 'calc(100% - 24px)',
          }}
        >
          {activeSheet && onInsertBlock && (
            <>
              <button
                type="button"
                data-testid="galley-paper-add-block-btn"
                disabled={busy}
                onClick={() =>
                  setInsertPickerAnchor((cur) => (cur?.kind === 'end' ? null : { kind: 'end' }))
                }
                style={{
                  ...floatingPillBtn(insertPickerAnchor?.kind === 'end'),
                  background: '#3D6B4F',
                  color: '#FAF7F2',
                  fontWeight: 600,
                  borderRadius: 999,
                  padding: '2px 9px',
                }}
              >
                {ui.addBlock}
              </button>
              <span style={{ width: 1, height: 14, background: 'var(--ivory-line, #E3DCD0)' }} />
            </>
          )}
          {activeSheet && (
            <>
              <button
                type="button"
                data-testid="galley-orientation-btn"
                title={orientation === 'landscape' ? ui.landscape : ui.portrait}
                disabled={busy}
                onClick={() =>
                  onUpdateOrientation(
                    activeSheet.id,
                    orientation === 'landscape' ? 'portrait' : 'landscape',
                  )
                }
                style={floatingPillBtn(orientation === 'landscape')}
              >
                {orientation === 'landscape' ? `▭ ${ui.landscape}` : `▯ ${ui.portrait}`}
              </button>

              <span style={{ width: 1, height: 14, background: 'var(--ivory-line, #E3DCD0)' }} />

              <label
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--ivory-ink-muted, #57534E)' }}
              >
                <span>{ui.targetLabel}:</span>
                <select
                  aria-label={ui.targetLabel}
                  value={targetPages === undefined ? '' : String(targetPages)}
                  onChange={(e) => {
                    const v = e.target.value
                    onUpdateTargetPages(activeSheet.id, v === '' ? null : Number(v))
                  }}
                  style={{
                    color: 'var(--ivory-ink, #1C1917)',
                    background: 'transparent',
                    border: 'none',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: '1px 2px',
                  }}
                >
                  <option value="" style={{ background: 'var(--ivory-paper, #FAF7F2)', color: 'var(--ivory-ink, #1C1917)' }}>{ui.targetUnbounded}</option>
                  <option value="1" style={{ background: 'var(--ivory-paper, #FAF7F2)', color: 'var(--ivory-ink, #1C1917)' }}>{ui.pageUnit(1)}</option>
                  <option value="2" style={{ background: 'var(--ivory-paper, #FAF7F2)', color: 'var(--ivory-ink, #1C1917)' }}>{ui.pageUnit(2)}</option>
                  <option value="3" style={{ background: 'var(--ivory-paper, #FAF7F2)', color: 'var(--ivory-ink, #1C1917)' }}>{ui.pageUnit(3)}</option>
                  <option value="4" style={{ background: 'var(--ivory-paper, #FAF7F2)', color: 'var(--ivory-ink, #1C1917)' }}>{ui.pageUnit(4)}</option>
                </select>
              </label>

              <span style={{ width: 1, height: 14, background: 'var(--ivory-line, #E3DCD0)' }} />
            </>
          )}

          {/* Compact Paper zoom bar: [ − | Fit | + ] */}
          <div
            data-testid="galley-paper-zoom"
            role="group"
            aria-label="Paper zoom"
            style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}
          >
            <button
              type="button"
              data-testid="galley-zoom-out"
              onClick={() => setZoom((z) => stepPaperZoom(z, -1))}
              style={floatingPillBtn(false)}
            >
              {ui.zoomOut}
            </button>
            <button
              type="button"
              data-testid="galley-zoom-label"
              onClick={() => setZoom(100)}
              style={floatingPillBtn(zoom !== 'fit')}
            >
              {paperZoomLabel(zoom, ui.zoomFit)}
            </button>
            <button
              type="button"
              data-testid="galley-zoom-in"
              onClick={() => setZoom((z) => stepPaperZoom(z, 1))}
              style={floatingPillBtn(false)}
            >
              {ui.zoomIn}
            </button>
            {zoom !== 'fit' && (
              <button
                type="button"
                data-testid="galley-zoom-fit"
                onClick={() => setZoom('fit')}
                style={floatingPillBtn(false)}
              >
                {ui.zoomFit}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pauline's 2026 Direct-on-Paper Floating Editor Overlay */}
      {overlayBlock && onCommitPatch && onUploadAsset && (
        <div
          data-testid="galley-paper-overlay"
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12,
            zIndex: 30,
            maxHeight: 'min(54%, 440px)',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 10,
            background: 'var(--ivory-paper, #FAF7F2)',
            color: 'var(--ivory-ink, #1C1917)',
            border: '1px solid var(--ivory-line-strong, #CFC6B8)',
            boxShadow: '0 12px 36px rgba(28, 25, 23, 0.22), 0 2px 8px rgba(28, 25, 23, 0.08)',
            overflow: 'hidden',
          }}
        >
          {/* Floating card header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '7px 10px',
              background: 'var(--ivory-desk, #EFE9DF)',
              borderBottom: '1px solid var(--ivory-line, #E3DCD0)',
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <span
                style={{
                  fontWeight: 600,
                  color: 'var(--ivory-ink, #1C1917)',
                }}
              >
                {blockTypeLabel(overlayBlock.type, isDe)}
              </span>
              <span
                style={{
                  fontSize: 10,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background:
                    overlayBlock.origin === 'human'
                      ? 'var(--ivory-verified-soft, #E8F0EB)'
                      : 'rgba(128,128,128,0.12)',
                  color:
                    overlayBlock.origin === 'human'
                      ? 'var(--ivory-verified, #3D6B4F)'
                      : 'var(--ivory-ink-muted, #57534E)',
                  fontWeight: 600,
                }}
              >
                {overlayBlock.origin === 'human' ? (isDe ? 'Eigene Hand' : 'Human') : 'KI'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {onInsertBlock && (
                <button
                  type="button"
                  disabled={busy}
                  title={isDe ? 'Neuen Block darunter einfügen' : 'Insert new block below'}
                  onClick={() =>
                    setInsertPickerAnchor((cur) =>
                      cur?.kind === 'after' && cur.blockId === overlayBlock.id
                        ? null
                        : { kind: 'after', blockId: overlayBlock.id },
                    )
                  }
                  style={{ ...overlayIconBtn, borderColor: '#3D6B4F', color: '#3D6B4F', fontWeight: 600 }}
                >
                  +
                </button>
              )}
              {onMoveBlock && (
                <>
                  <button
                    type="button"
                    disabled={busy || overlayBlockIndex <= 0}
                    title={isDe ? 'Nach oben' : 'Move up'}
                    onClick={() => { void onMoveBlock(overlayBlock.id, 'up') }}
                    style={{ ...overlayIconBtn, opacity: overlayBlockIndex <= 0 ? 0.35 : 1 }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={busy || overlayBlockIndex < 0 || overlayBlockIndex >= (activeSheet?.blocks.length ?? 1) - 1}
                    title={isDe ? 'Nach unten' : 'Move down'}
                    onClick={() => { void onMoveBlock(overlayBlock.id, 'down') }}
                    style={{
                      ...overlayIconBtn,
                      opacity: overlayBlockIndex >= (activeSheet?.blocks.length ?? 1) - 1 ? 0.35 : 1,
                    }}
                  >
                    ↓
                  </button>
                </>
              )}
              {onReferenceInChat && (
                <button
                  type="button"
                  title={isDe ? 'Im Chat referenzieren' : 'Reference in chat'}
                  onClick={() => onReferenceInChat(overlayBlock.id)}
                  style={overlayIconBtn}
                >
                  💬
                </button>
              )}
              {onRemoveBlock && (
                <button
                  type="button"
                  disabled={busy}
                  title={isDe ? 'Block entfernen' : 'Delete block'}
                  onClick={() => {
                    void onRemoveBlock(overlayBlock.id)
                    setOverlayBlockId(null)
                  }}
                  style={{ ...overlayIconBtn, color: '#B3402A', borderColor: 'rgba(179,64,42,0.3)' }}
                >
                  ✕
                </button>
              )}
              <button
                type="button"
                data-testid="galley-paper-overlay-close"
                onClick={() => setOverlayBlockId(null)}
                style={{
                  ...overlayIconBtn,
                  background: 'var(--ivory-ink, #1C1917)',
                  color: 'var(--ivory-paper, #FAF7F2)',
                  borderColor: 'var(--ivory-ink, #1C1917)',
                  fontWeight: 600,
                }}
              >
                {ui.closeOverlay}
              </button>
            </div>
          </div>

          {/* Pending AI Proposal banner right inside the floating paper overlay */}
          {overlayProposals.length > 0 && onDecideProposal && (
            <div
              style={{
                padding: '7px 10px',
                background: 'var(--ivory-verified-soft, #E8F0EB)',
                borderBottom: '1px solid rgba(61, 107, 79, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                fontSize: 11,
              }}
            >
              {overlayProposals.map((prop) => (
                <div
                  key={prop.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}
                >
                  <span style={{ fontWeight: 600, color: '#3D6B4F' }}>
                    {isDe ? 'KI-Änderungsvorschlag liegt vor' : 'Pending AI proposal'}
                  </span>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { void onDecideProposal(prop.id, 'accept') }}
                      style={{ ...overlayIconBtn, borderColor: '#3D6B4F', color: '#3D6B4F', fontWeight: 600 }}
                    >
                      {ui.accept}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { void onDecideProposal(prop.id, 'accept', { reExport: true }) }}
                      style={{ ...overlayIconBtn, background: '#3D6B4F', borderColor: '#3D6B4F', color: '#FAF7F2', fontWeight: 600 }}
                    >
                      {ui.acceptAndPdf}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { void onDecideProposal(prop.id, 'revert') }}
                      style={overlayIconBtn}
                    >
                      {ui.revert}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Margin annotations (📌 Notizen) right inside the floating paper overlay */}
          {overlayAnnotations.length > 0 && (
            <div
              data-testid="galley-paper-overlay-notes"
              style={{
                padding: '7px 10px',
                background: 'rgba(217, 119, 6, 0.08)',
                borderBottom: '1px solid rgba(217, 119, 6, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 11.5,
              }}
            >
              {overlayAnnotations.map((ann) => (
                <div
                  key={ann.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 8,
                    opacity: ann.resolved ? 0.62 : 1,
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1, lineHeight: 1.4 }}>
                    <span
                      style={{
                        fontWeight: 600,
                        color: ann.resolved ? '#3D6B4F' : '#b45309',
                        marginRight: 6,
                      }}
                    >
                      {ann.resolved ? '✓' : '📌'} {ann.author === 'human' ? (isDe ? 'Notiz' : 'Note') : (isDe ? 'Lektorat' : 'Review')}:
                    </span>
                    <span style={{ color: 'var(--ivory-ink, #1C1917)' }}>
                      {serializeInlines(ann.body)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    {!ann.resolved && onResolveAnnotation && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => { void onResolveAnnotation(overlayBlock.id, ann.id) }}
                        style={{ ...overlayIconBtn, borderColor: '#3D6B4F', color: '#3D6B4F', fontWeight: 600 }}
                      >
                        {isDe ? '✓ Erledigt' : '✓ Resolve'}
                      </button>
                    )}
                    {ann.resolved && onUnresolveAnnotation && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => { void onUnresolveAnnotation(overlayBlock.id, ann.id) }}
                        style={overlayIconBtn}
                      >
                        {isDe ? '↺ Öffnen' : '↺ Reopen'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Reused zero-latency BlockEditor */}
          <div style={{ overflowY: 'auto', padding: '10px 12px' }}>
            <BlockEditor
              key={overlayBlock.id}
              block={overlayBlock}
              allBlockIds={allSheetBlockIds}
              assets={assets ?? {}}
              busy={Boolean(busy)}
              locale={locale}
              focusNonce={overlayFocusNonce}
              onCommitPatch={async (blockId, patch, baseHash) => {
                const outcome = await onCommitPatch(blockId, patch, baseHash)
                return outcome
              }}
              onUploadAsset={onUploadAsset}
              onDirtyChange={onDirtyChange}
            />
          </div>
        </div>
      )}
    </div>
  )
}
