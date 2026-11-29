/**
 * Fahnenabzug (Proof View) — renders host-compiled Typst SVGs inline per page
 * with sheet CRUD (+ Bogen, Rename, Remove, Portrait/Landscape orientation),
 * target-page budget controls, block-to-page jump chips, the Spec 04 §3
 * amber overflow strip, and HiDPI Paper Zoom (`#E12b`: Fit / 75–200% + Ctrl/Cmd+wheel).
 * Zero client Typst compiler imports.
 */
import { useCallback, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode, WheelEvent } from 'react'
import type {
  BlockId,
  GalleyLocale,
  SheetId,
  StateProofView,
  StateSheetView,
} from '../shared/types.ts'
import { getGalleyStrings } from '../shared/i18n.ts'
import {
  decodeSvgDataUri,
  formatOverflowBanner,
  hitBandToPercentRect,
  paperPageWidthStyle,
  paperZoomFromWheelDelta,
  paperZoomLabel,
  stepPaperZoom,
  type PaperZoomLevel,
} from './paneModel.ts'

export interface ProofViewProps {
  sheets: StateSheetView[]
  proofs: StateProofView[]
  selectedSheetId: SheetId
  selectedBlockId: BlockId | null
  busy?: boolean
  locale?: GalleyLocale | string | null
  onSelectSheet: (sheetId: SheetId) => void
  onSelectBlock: (blockId: BlockId, opts?: { focusEditor?: boolean }) => void
  onUpdateTargetPages: (sheetId: SheetId, targetPages: number | null) => void
  onUpdateOrientation: (sheetId: SheetId, orientation: 'portrait' | 'landscape') => void
  onAddSheet: (title?: string) => void
  onRenameSheet: (sheetId: SheetId, title: string) => void
  onRemoveSheet: (sheetId: SheetId) => void
}

const toolbarStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 6,
  flexWrap: 'wrap',
  padding: '6px 10px',
  borderBottom: '1px solid rgba(128,128,128,0.2)',
  fontSize: 12,
}

const pillBtn = (active: boolean): CSSProperties => ({
  color: 'inherit',
  background: active ? 'rgba(128,128,128,0.22)' : 'transparent',
  border: '1px solid rgba(128,128,128,0.32)',
  borderRadius: 5,
  padding: '2px 7px',
  fontSize: 11,
  fontWeight: active ? 600 : 400,
  cursor: 'pointer',
  lineHeight: 1.4,
})

export function ProofView(props: ProofViewProps): ReactNode {
  const {
    sheets,
    proofs,
    selectedSheetId,
    selectedBlockId,
    busy,
    locale,
    onSelectSheet,
    onSelectBlock,
    onUpdateTargetPages,
    onUpdateOrientation,
    onAddSheet,
    onRenameSheet,
    onRemoveSheet,
  } = props

  const ui = getGalleyStrings(locale).ui
  const [zoom, setZoom] = useState<PaperZoomLevel>('fit')
  const [renamingSheet, setRenamingSheet] = useState(false)
  const [sheetTitleDraft, setSheetTitleDraft] = useState('')
  const [hoveredBlockId, setHoveredBlockId] = useState<BlockId | null>(null)

  const activeSheet = sheets.find((s) => s.id === selectedSheetId) ?? sheets[0]
  const activeProof = proofs.find((p) => p.sheetId === activeSheet?.id)

  const openAnnotatedBlockIds = useMemo(() => {
    const ids = new Set<BlockId>()
    for (const ann of activeSheet?.annotations ?? []) {
      if (!ann.resolved) ids.add(ann.blockId)
    }
    return ids
  }, [activeSheet])

  const decodedPages = useMemo(() => {
    if (!activeProof?.svgPages) return []
    return activeProof.svgPages.map((uri) => decodeSvgDataUri(uri))
  }, [activeProof])

  const blocksByPage = useMemo(() => {
    const map = new Map<number, BlockId[]>()
    if (!activeProof?.blockToPage) return map
    for (const [bid, pIdx] of Object.entries(activeProof.blockToPage)) {
      const list = map.get(pIdx) ?? []
      list.push(bid)
      map.set(pIdx, list)
    }
    return map
  }, [activeProof])

  const selectedBlockPage =
    selectedBlockId && activeProof?.blockToPage && selectedBlockId in activeProof.blockToPage
      ? activeProof.blockToPage[selectedBlockId]
      : null

  const targetPages = activeSheet?.geometry?.targetPages
  const orientation = activeSheet?.geometry?.orientation ?? 'portrait'

  const onPaperWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return
    e.preventDefault()
    setZoom((z) => paperZoomFromWheelDelta(z, e.deltaY))
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Sheet switcher + Sheet CRUD + Orientation + Target pages + Zoom */}
      <div style={toolbarStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {sheets.map((sh) => {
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
                  onSelectSheet(sh.id)
                }}
                style={{
                  ...pillBtn(active),
                  borderColor: hasOverflow ? '#d97706' : 'rgba(128,128,128,0.32)',
                }}
              >
                {sh.title} <span style={{ opacity: 0.68 }}>({pr?.pages ?? 0}p)</span>
                {hasOverflow ? <span style={{ color: '#d97706', marginLeft: 4 }}>⚠</span> : null}
              </button>
            )
          })}

          <button
            type="button"
            data-testid="galley-add-sheet-btn"
            title="Add new sheet"
            disabled={busy}
            onClick={() => onAddSheet()}
            style={pillBtn(false)}
          >
            {ui.addSheet}
          </button>

          {activeSheet && !renamingSheet && (
            <>
              <button
                type="button"
                title="Rename current sheet"
                onClick={() => {
                  setSheetTitleDraft(activeSheet.title)
                  setRenamingSheet(true)
                }}
                style={pillBtn(false)}
              >
                ✎
              </button>
              {sheets.length > 1 && (
                <button
                  type="button"
                  data-testid="galley-remove-sheet-btn"
                  title="Delete current sheet"
                  disabled={busy}
                  onClick={() => onRemoveSheet(activeSheet.id)}
                  style={pillBtn(false)}
                >
                  ✕
                </button>
              )}
            </>
          )}

          {activeSheet && renamingSheet && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <input
                aria-label="Sheet title"
                value={sheetTitleDraft}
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
                  background: 'transparent',
                  border: '1px solid rgba(128,128,128,0.4)',
                  borderRadius: 4,
                  padding: '1px 5px',
                  fontSize: 11,
                  width: 110,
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
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {activeSheet && (
            <>
              <button
                type="button"
                data-testid="galley-orientation-btn"
                title="Toggle page orientation (Portrait / Landscape)"
                disabled={busy}
                onClick={() =>
                  onUpdateOrientation(
                    activeSheet.id,
                    orientation === 'landscape' ? 'portrait' : 'landscape',
                  )
                }
                style={pillBtn(orientation === 'landscape')}
              >
                {orientation === 'landscape' ? '▭ Landscape' : '▯ Portrait'}
              </button>

              <label
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, opacity: 0.85 }}
                title="Target page budget (targetPages) for overflow checks"
              >
                <span>Target:</span>
                <select
                  aria-label="Target pages"
                  value={targetPages === undefined ? '' : String(targetPages)}
                  onChange={(e) => {
                    const v = e.target.value
                    onUpdateTargetPages(activeSheet.id, v === '' ? null : Number(v))
                  }}
                  style={{
                    color: 'inherit',
                    background: 'transparent',
                    border: '1px solid rgba(128,128,128,0.32)',
                    borderRadius: 4,
                    fontSize: 11,
                    padding: '1px 4px',
                  }}
                >
                  <option value="" style={{ color: '#111' }}>∞ unbounded</option>
                  <option value="1" style={{ color: '#111' }}>1 page</option>
                  <option value="2" style={{ color: '#111' }}>2 pages</option>
                  <option value="3" style={{ color: '#111' }}>3 pages</option>
                  <option value="4" style={{ color: '#111' }}>4 pages</option>
                </select>
              </label>
            </>
          )}

          {/* Compact Paper zoom bar: [ − | 100% | + | Fit ] */}
          <div
            data-testid="galley-paper-zoom"
            role="group"
            aria-label="Paper zoom"
            style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}
          >
            <button
              type="button"
              data-testid="galley-zoom-out"
              title="Zoom out"
              onClick={() => setZoom((z) => stepPaperZoom(z, -1))}
              style={pillBtn(false)}
            >
              {ui.zoomOut}
            </button>
            <button
              type="button"
              data-testid="galley-zoom-label"
              title="Reset to 100%"
              onClick={() => setZoom(100)}
              style={pillBtn(zoom !== 'fit')}
            >
              {paperZoomLabel(zoom, ui.zoomFit)}
            </button>
            <button
              type="button"
              data-testid="galley-zoom-in"
              title="Zoom in"
              onClick={() => setZoom((z) => stepPaperZoom(z, 1))}
              style={pillBtn(false)}
            >
              {ui.zoomIn}
            </button>
            <button
              type="button"
              data-testid="galley-zoom-fit"
              title="Fit page to pane"
              onClick={() => setZoom('fit')}
              style={pillBtn(zoom === 'fit')}
            >
              {ui.zoomFit}
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable proof canvas — Ctrl/Cmd+wheel zooms paper only (not chat text) */}
      <div
        data-testid="galley-proof-scroll"
        onWheel={onPaperWheel}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'auto',
          padding: 12,
          background: 'rgba(128,128,128,0.08)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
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
              borderRadius: 6,
              border: '1px solid #dc2626',
              background: 'rgba(220, 38, 38, 0.1)',
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 700, color: '#dc2626', marginBottom: 4 }}>
              Typst compile error on sheet {activeSheet?.title ?? selectedSheetId}
            </div>
            <code style={{ display: 'block', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 11 }}>
              {activeProof.compileError.message}
            </code>
            {activeProof.compileError.blockId && (
              <button
                type="button"
                onClick={() => onSelectBlock(activeProof.compileError!.blockId!)}
                style={{ ...pillBtn(false), marginTop: 6, borderColor: '#dc2626', color: '#dc2626' }}
              >
                Jump to block {activeProof.compileError.blockId}
              </button>
            )}
          </div>
        )}

        {!activeProof?.compileError && decodedPages.length === 0 && (
          <div style={{ opacity: 0.65, fontSize: 12, padding: 24 }}>
            No galley proof available.
          </div>
        )}

        {decodedPages.map((svgMarkup, idx) => {
          const total = activeProof?.pages ?? decodedPages.length
          const dims = activeProof?.perPage?.[idx] ?? { wPt: 595, hPt: 842 }
          const isLandscapePage = dims.wPt > dims.hPt
          const baseMaxWidth = isLandscapePage ? 680 : 560
          const isLastPage = idx === total - 1
          const overflowText = isLastPage
            ? formatOverflowBanner(activeProof?.overflowLinesOnLastPage ?? 0, targetPages)
            : null
          const isFocusedPage = selectedBlockPage === idx
          const pageBlocks = blocksByPage.get(idx) ?? []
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
                gap: 4,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  background: '#ffffff',
                  color: '#000000',
                  borderRadius: 3,
                  overflow: 'hidden',
                  boxShadow: isFocusedPage
                    ? '0 0 0 2px rgba(59,130,246,0.75), 0 3px 12px rgba(0,0,0,0.18)'
                    : '0 2px 10px rgba(0,0,0,0.16)',
                  border: overflowText ? '1.5px solid #d97706' : '1px solid rgba(128,128,128,0.25)',
                }}
              >
                <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />

                {/* Direct-manipulation paper hit-bands (0.2.4: hover highlight + click-to-textarea focus) */}
                {pageHitBands.map((band) => {
                  const { topPct, heightPct } = hitBandToPercentRect(band, dims.hPt)
                  const isHovered = hoveredBlockId === band.blockId
                  const isSelected = selectedBlockId === band.blockId
                  const hasOpenNote = openAnnotatedBlockIds.has(band.blockId)
                  return (
                    <button
                      key={`${idx}-${band.blockId}`}
                      type="button"
                      data-testid={`galley-hitband-${band.blockId}-p${idx + 1}`}
                      aria-label={`Focus block ${band.blockId}`}
                      title={`Click to edit block ${band.blockId}${hasOpenNote ? ' (open margin note)' : ''}`}
                      onMouseEnter={() => setHoveredBlockId(band.blockId)}
                      onMouseLeave={() => setHoveredBlockId((cur) => (cur === band.blockId ? null : cur))}
                      onClick={() => onSelectBlock(band.blockId, { focusEditor: true })}
                      style={{
                        position: 'absolute',
                        left: '3%',
                        right: '3%',
                        top: `${topPct}%`,
                        height: `${heightPct}%`,
                        padding: 0,
                        margin: 0,
                        cursor: 'pointer',
                        borderRadius: 3,
                        background: isHovered
                          ? 'rgba(59, 130, 246, 0.10)'
                          : isSelected
                            ? 'rgba(59, 130, 246, 0.05)'
                            : hasOpenNote
                              ? 'rgba(217, 119, 6, 0.05)'
                              : 'transparent',
                        border: isHovered
                          ? '1px dashed rgba(37, 99, 235, 0.65)'
                          : '1px solid transparent',
                        borderLeft: isHovered || isSelected
                          ? '2.5px solid rgba(37, 99, 235, 0.85)'
                          : hasOpenNote
                            ? '2.5px solid #d97706'
                            : '2.5px solid transparent',
                        transition: 'background 90ms ease, border-color 90ms ease',
                      }}
                    >
                      {hasOpenNote && (
                        <span
                          data-testid={`galley-hitband-pin-${band.blockId}`}
                          style={{
                            position: 'absolute',
                            top: 2,
                            left: 3,
                            fontSize: 9,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            padding: '1px 4px',
                            borderRadius: 3,
                            background: '#d97706',
                            color: '#ffffff',
                            pointerEvents: 'none',
                          }}
                        >
                          📌 {band.blockId}
                        </span>
                      )}
                      {(isHovered || isSelected) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 2,
                            right: 3,
                            fontSize: 9,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            padding: '1px 4px',
                            borderRadius: 3,
                            background: 'rgba(37, 99, 235, 0.88)',
                            color: '#ffffff',
                            pointerEvents: 'none',
                          }}
                        >
                          {band.blockId}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Page footer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  flexWrap: 'wrap',
                  fontSize: 11,
                  opacity: 0.78,
                  padding: '0 2px',
                }}
              >
                <span>
                  Page {idx + 1} of {total} · {Math.round(dims.wPt)}×{Math.round(dims.hPt)} pt
                </span>
                {pageBlocks.length > 0 && (
                  <span style={{ display: 'inline-flex', gap: 3, flexWrap: 'wrap' }}>
                    {pageBlocks.map((bid) => (
                      <button
                        key={bid}
                        type="button"
                        onClick={() => onSelectBlock(bid)}
                        style={{
                          ...pillBtn(bid === selectedBlockId),
                          padding: '0 5px',
                          fontSize: 10,
                        }}
                      >
                        {bid}
                      </button>
                    ))}
                  </span>
                )}
              </div>

              {/* Spec 04 §3: Amber overflow strip on last page */}
              {overflowText && (
                <div
                  data-testid="galley-overflow-strip"
                  style={{
                    padding: '5px 9px',
                    borderRadius: 5,
                    background: 'rgba(217, 119, 6, 0.16)',
                    border: '1px solid #d97706',
                    color: '#d97706',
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
    </div>
  )
}
