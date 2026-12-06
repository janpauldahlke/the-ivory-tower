/**
 * Block Tray (Spec 04 §4–§5) — flat ordered block rows per sheet, structural
 * insert/move/remove actions, stale dependency badges, unified 4-op proposal
 * diff Accept/Revert cards (`insert`, `patch`, `move`, `remove`), and margin
 * annotations (Randnotizen).
 */
import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { serializeInlines } from '../shared/inlineMarkup.ts'
import type {
  AssetId,
  AssetMeta,
  Block,
  BlockId,
  BlockType,
  GalleyAnnotation,
  GalleyLocale,
  GalleyProposal,
  Inline,
  SheetId,
  StateSheetView,
} from '../shared/types.ts'
import { getGalleyStrings } from '../shared/i18n.ts'
import { BlockEditor } from './BlockEditor.tsx'
import {
  createStarterBlockPayload,
  flattenBlockPreview,
  type CommitOutcome,
} from './paneModel.ts'

const ALL_BLOCK_TYPES: { type: BlockType; label: string; icon: string }[] = [
  { type: 'header', label: 'Header (header)', icon: '▤' },
  { type: 'heading', label: 'Heading (heading)', icon: '§' },
  { type: 'prose', label: 'Prose (prose)', icon: '¶' },
  { type: 'source_text', label: 'Source Text (source_text)', icon: '❝' },
  { type: 'task', label: 'Task (task)', icon: '☑' },
  { type: 'table', label: 'Table (table)', icon: '⊞' },
  { type: 'callout', label: 'Callout (callout)', icon: '◈' },
  { type: 'answer', label: 'Answer (answer)', icon: '✓' },
]

function iconForType(type: BlockType): string {
  return ALL_BLOCK_TYPES.find((x) => x.type === type)?.icon ?? '□'
}

function summarizePatchSide(patch: Record<string, unknown> | undefined): string {
  if (!patch) return '—'
  if (patch.remove === true) return 'Remove block'
  if (patch.block && typeof patch.block === 'object') {
    const b = patch.block as Block
    return `[${b.type}] ${flattenBlockPreview(b, 80)}`
  }
  if (Array.isArray(patch.body)) return serializeInlines(patch.body as Inline[])
  if (typeof patch.body === 'string') return patch.body
  return JSON.stringify(patch)
}

export interface BlockTrayProps {
  sheet: StateSheetView
  allBlockIds: BlockId[]
  assets: Record<AssetId, AssetMeta>
  selectedBlockId: BlockId | null
  focusRequest?: { blockId: BlockId; nonce: number } | null
  busy: boolean
  locale?: GalleyLocale | string | null
  onSelectBlock: (blockId: BlockId | null) => void
  onInsertBlock: (sheetId: SheetId, block: Record<string, unknown>, afterBlockId?: BlockId) => Promise<void>
  onPatchBlock: (blockId: BlockId, patch: Record<string, unknown>, baseHash?: string) => Promise<CommitOutcome>
  onMoveBlock: (sheetId: SheetId, blockId: BlockId, direction: 'up' | 'down') => Promise<void>
  onRemoveBlock: (sheetId: SheetId, blockId: BlockId) => Promise<void>
  onUploadAsset: (args: {
    blockId: BlockId
    slotMode: 'media-right' | 'media-left' | 'media-below'
    mimeType: string
    dataBase64: string
    alt?: string
    widthCm?: number
  }) => Promise<void>
  onDecideProposal: (
    proposalId: string,
    action: 'accept' | 'revert',
    opts?: { reExport?: boolean },
  ) => Promise<void>
  onAddAnnotation: (blockId: BlockId, body: string) => Promise<void>
  onResolveAnnotation: (blockId: BlockId, annotationId: string) => Promise<void>
  onUnresolveAnnotation?: (blockId: BlockId, annotationId: string) => Promise<void>
}

const iconBtn: CSSProperties = {
  color: 'inherit',
  background: 'transparent',
  border: '1px solid rgba(128,128,128,0.28)',
  borderRadius: 4,
  padding: '1px 6px',
  fontSize: 11,
  cursor: 'pointer',
  lineHeight: 1.35,
}

function insertComposerRefText(text: string): void {
  if (typeof document !== 'undefined') {
    const el = document.querySelector<HTMLElement>('[data-composer-input]')
    if (el) {
      el.focus()
      try {
        if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, text)) {
          return
        }
      } catch {
        /* fall through to value/clipboard fallback */
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length
        const end = el.selectionEnd ?? el.value.length
        const nextVal = el.value.slice(0, start) + text + el.value.slice(end)
        const proto =
          el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
        if (setter) setter.call(el, nextVal)
        else el.value = nextVal
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.setSelectionRange(start + text.length, start + text.length)
        return
      }
    }
  }
  void globalThis.navigator?.clipboard?.writeText?.(text)
}

export function insertBlockRefInComposer(blockId: BlockId): void {
  insertComposerRefText(`[Block ${blockId}] `)
}

function insertNoteRefInComposer(blockId: BlockId, annId: string): void {
  insertComposerRefText(`[Block ${blockId} · Note ${annId}] `)
}

export function BlockTray(props: BlockTrayProps): ReactNode {
  const {
    sheet,
    allBlockIds,
    assets,
    selectedBlockId,
    focusRequest,
    busy,
    locale,
    onSelectBlock,
    onInsertBlock,
    onPatchBlock,
    onMoveBlock,
    onRemoveBlock,
    onUploadAsset,
    onDecideProposal,
    onAddAnnotation,
    onResolveAnnotation,
    onUnresolveAnnotation,
  } = props

  const ui = getGalleyStrings(locale).ui
  const [insertAfterTarget, setInsertAfterTarget] = useState<BlockId | '__end__' | null>(null)
  const [noteOpenBlockId, setNoteOpenBlockId] = useState<BlockId | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [proposalOpenId, setProposalOpenId] = useState<string | null>(null)

  const pendingProposalsByBlock = new Map<BlockId, GalleyProposal[]>()
  const pendingInsertProposals: GalleyProposal[] = []
  for (const p of sheet.proposals) {
    if (p.status === 'pending' || p.status === 'conflicted') {
      if (p.op === 'insert') {
        pendingInsertProposals.push(p)
      } else {
        const list = pendingProposalsByBlock.get(p.targetBlockId) ?? []
        list.push(p)
        pendingProposalsByBlock.set(p.targetBlockId, list)
      }
    }
  }

  const openAnnotationsByBlock = new Map<BlockId, GalleyAnnotation[]>()
  const resolvedAnnotationsByBlock = new Map<BlockId, GalleyAnnotation[]>()
  for (const a of sheet.annotations) {
    if (!a.resolved) {
      const list = openAnnotationsByBlock.get(a.blockId) ?? []
      list.push(a)
      openAnnotationsByBlock.set(a.blockId, list)
    } else {
      const list = resolvedAnnotationsByBlock.get(a.blockId) ?? []
      list.push(a)
      resolvedAnnotationsByBlock.set(a.blockId, list)
    }
  }

  const renderProposalCard = (prop: GalleyProposal): ReactNode => {
    const opLabel =
      prop.op === 'insert'
        ? 'Proposed new block'
        : prop.op === 'remove'
          ? 'Proposed block removal'
          : prop.op === 'move'
            ? 'Proposed block move'
            : 'Proposed edit'
    return (
      <div
        key={prop.id}
        data-testid={`galley-proposal-card-${prop.id}`}
        style={{
          marginTop: 6,
          marginBottom: prop.op === 'insert' ? 6 : 0,
          padding: '6px 8px',
          borderRadius: 5,
          border: `1px solid ${prop.status === 'conflicted' ? '#dc2626' : '#d97706'}`,
          background:
            prop.status === 'conflicted' ? 'rgba(220,38,38,0.1)' : 'rgba(217,119,6,0.1)',
          fontSize: 11,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div style={{ fontWeight: 600 }}>
          Δ Agent: {opLabel} ({prop.id})
          {prop.status === 'conflicted'
            ? ' — Conflict (block modified meanwhile)'
            : ''}
        </div>
        {prop.beforePatch && (
          <div style={{ opacity: 0.78 }}>
            <span style={{ color: '#dc2626', fontWeight: 600 }}>− Before: </span>
            {summarizePatchSide(prop.beforePatch)}
          </div>
        )}
        <div>
          <span style={{ color: '#16a34a', fontWeight: 600 }}>+ Proposed: </span>
          {summarizePatchSide(prop.proposedPatch)}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
          {prop.status === 'pending' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => { void onDecideProposal(prop.id, 'accept') }}
                style={{ ...iconBtn, borderColor: '#3D6B4F', color: '#3D6B4F', fontWeight: 600 }}
              >
                {ui.accept}
              </button>
              <button
                type="button"
                disabled={busy}
                title={ui.acceptAndPdf}
                onClick={() => { void onDecideProposal(prop.id, 'accept', { reExport: true }) }}
                style={{ ...iconBtn, background: '#3D6B4F', borderColor: '#3D6B4F', color: '#FAF7F2', fontWeight: 600 }}
              >
                {ui.acceptAndPdf}
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => { void onDecideProposal(prop.id, 'revert') }}
            style={iconBtn}
          >
            {ui.revert}
          </button>
        </div>
      </div>
    )
  }

  const renderInsertPicker = (afterId?: BlockId): ReactNode => (
    <div
      data-testid="galley-insert-menu"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 4,
        padding: 7,
        borderRadius: 6,
        background: 'rgba(128,128,128,0.1)',
        border: '1px solid rgba(128,128,128,0.26)',
        marginBottom: 6,
      }}
    >
      {ALL_BLOCK_TYPES.map((item) => (
        <button
          key={item.type}
          type="button"
          onClick={() => {
            setInsertAfterTarget(null)
            void onInsertBlock(sheet.id, createStarterBlockPayload(item.type), afterId)
          }}
          style={{ ...iconBtn, padding: '3px 8px' }}
        >
          {item.icon} {item.label}
        </button>
      ))}
    </div>
  )

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
      }}
    >
      {/* Tray toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 10px',
          borderBottom: '1px solid rgba(128,128,128,0.2)',
          fontSize: 12,
        }}
      >
        <span style={{ fontWeight: 600 }}>
          Blocks · {sheet.title} <span style={{ opacity: 0.65 }}>({sheet.blocks.length})</span>
        </span>
        <button
          type="button"
          data-testid="galley-add-block-btn"
          onClick={() => setInsertAfterTarget((cur) => (cur === '__end__' ? null : '__end__'))}
          style={{ ...iconBtn, padding: '2px 8px', fontWeight: 600 }}
        >
          + Add Block
        </button>
      </div>

      {/* Scrollable block rows */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '8px 10px' }}>
        {insertAfterTarget === '__end__' && sheet.blocks.length === 0 && renderInsertPicker(undefined)}

        {sheet.blocks.length === 0 && Object.keys(assets).length > 0 && (
          <div
            data-testid="galley-staged-assets-hint"
            style={{
              marginBottom: 8,
              padding: '6px 9px',
              borderRadius: 5,
              border: '1px solid rgba(59,130,246,0.35)',
              background: 'rgba(59,130,246,0.08)',
              fontSize: 11,
              textAlign: 'center',
            }}
          >
            0 blocks on sheet · {Object.keys(assets).length} staged{' '}
            {Object.keys(assets).length === 1 ? 'asset' : 'assets'} (
            {Object.keys(assets).slice(0, 3).join(', ')}
            {Object.keys(assets).length > 3 ? '…' : ''}) ready to insert
          </div>
        )}

        {sheet.blocks.length === 0 && pendingInsertProposals.length === 0 && insertAfterTarget !== '__end__' && (
          <div style={{ opacity: 0.7, fontSize: 12, padding: '16px 4px', textAlign: 'center' }}>
            No blocks on this sheet yet — click "+ Add Block" to start.
          </div>
        )}

        {sheet.blocks.map((block, index) => {
          const expanded = selectedBlockId === block.id
          const blockProposals = pendingProposalsByBlock.get(block.id) ?? []
          const blockNotes = openAnnotationsByBlock.get(block.id) ?? []
          const resolvedNotes = resolvedAnnotationsByBlock.get(block.id) ?? []
          const preview = flattenBlockPreview(block)

          return (
            <div
              key={block.id}
              data-testid={`galley-block-row-${block.id}`}
              style={{
                marginBottom: 6,
                padding: '6px 8px',
                borderRadius: 6,
                border: expanded
                  ? '1px solid rgba(59,130,246,0.65)'
                  : block.stale || blockNotes.length > 0
                    ? '1px solid rgba(217,119,6,0.55)'
                    : '1px solid rgba(128,128,128,0.22)',
                background: expanded ? 'rgba(128,128,128,0.06)' : 'transparent',
              }}
            >
              {/* Compact header line */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectBlock(expanded ? null : block.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectBlock(expanded ? null : block.id)
                    }
                  }}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                    fontSize: 12,
                  }}
                >
                  <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{iconForType(block.type)}</span>
                  <code style={{ fontSize: 11, fontWeight: 700 }}>{block.id}</code>
                  <span
                    style={{
                      fontSize: 10,
                      padding: '0 5px',
                      borderRadius: 4,
                      background: 'rgba(128,128,128,0.15)',
                    }}
                  >
                    {block.type}
                  </span>
                  {block.slot.mode !== 'full' && (
                    <span
                      style={{
                        fontSize: 10,
                        padding: '0 5px',
                        borderRadius: 4,
                        background: 'rgba(59,130,246,0.14)',
                      }}
                    >
                      {block.slot.mode}
                    </span>
                  )}
                  {block.pageBreakBefore && (
                    <span
                      data-testid={`galley-pagebreak-badge-${block.id}`}
                      style={{
                        fontSize: 10,
                        padding: '0 5px',
                        borderRadius: 4,
                        background: 'rgba(139,92,246,0.14)',
                        border: '1px solid rgba(139,92,246,0.4)',
                        fontWeight: 600,
                      }}
                    >
                      ⤓ Page break
                    </span>
                  )}
                  <span style={{ fontSize: 10, opacity: 0.62 }}>{block.origin}</span>
                  <span
                    style={{
                      opacity: 0.85,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: 220,
                    }}
                  >
                    {preview || '—'}
                  </span>

                  {/* Stale badge (Spec 04 §5 S1) */}
                  {block.stale && (
                    <span
                      data-testid={`galley-stale-${block.id}`}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: '#d97706',
                        background: 'rgba(217,119,6,0.14)',
                        border: '1px solid #d97706',
                        borderRadius: 4,
                        padding: '0 5px',
                      }}
                    >
                      ⚠ stale ← {block.stale.origin}
                    </span>
                  )}

                  {/* Proposal badge (Spec 04 §5 S2) */}
                  {blockProposals.map((prop) => (
                    <button
                      key={prop.id}
                      type="button"
                      data-testid={`galley-proposal-badge-${prop.id}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setProposalOpenId((cur) => (cur === prop.id ? null : prop.id))
                      }}
                      style={{
                        ...iconBtn,
                        fontSize: 10,
                        fontWeight: 600,
                        color: prop.status === 'conflicted' ? '#dc2626' : '#d97706',
                        borderColor: prop.status === 'conflicted' ? '#dc2626' : '#d97706',
                        background: 'rgba(217,119,6,0.14)',
                      }}
                    >
                      Δ {prop.status === 'conflicted' ? 'Conflict' : 'Proposal'}
                    </button>
                  ))}

                  {/* High-salience annotation badges (📌 open amber, ✓ approved green — never collide with 💬 chat-ref) */}
                  {blockNotes.length > 0 && (
                    <span
                      data-testid={`galley-ann-open-badge-${block.id}`}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '0 5px',
                        borderRadius: 4,
                        color: '#d97706',
                        border: '1px solid rgba(217,119,6,0.45)',
                        background: 'rgba(217,119,6,0.14)',
                      }}
                    >
                      📌 {blockNotes.length}
                    </span>
                  )}
                  {resolvedNotes.length > 0 && (
                    <span
                      data-testid={`galley-ann-resolved-badge-${block.id}`}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '0 5px',
                        borderRadius: 4,
                        color: '#16a34a',
                        border: '1px solid rgba(22,163,74,0.35)',
                        background: 'rgba(22,163,74,0.10)',
                      }}
                    >
                      ✓ {resolvedNotes.length}
                    </span>
                  )}
                </div>

                {/* Structural actions: chat-ref, note, +, up, down, remove */}
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                  <button
                    type="button"
                    data-testid={`galley-ref-chat-${block.id}`}
                    title="Reference block in chat"
                    onClick={() => insertBlockRefInComposer(block.id)}
                    style={iconBtn}
                  >
                    💬
                  </button>
                  <button
                    type="button"
                    title="Margin note"
                    onClick={() => setNoteOpenBlockId((cur) => (cur === block.id ? null : block.id))}
                    style={iconBtn}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    title="Insert block after"
                    onClick={() => setInsertAfterTarget((cur) => (cur === block.id ? null : block.id))}
                    style={iconBtn}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    title="Move up"
                    disabled={index === 0 || busy}
                    onClick={() => { void onMoveBlock(sheet.id, block.id, 'up') }}
                    style={{ ...iconBtn, opacity: index === 0 ? 0.35 : 1 }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    disabled={index === sheet.blocks.length - 1 || busy}
                    onClick={() => { void onMoveBlock(sheet.id, block.id, 'down') }}
                    style={{ ...iconBtn, opacity: index === sheet.blocks.length - 1 ? 0.35 : 1 }}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    title="Remove block"
                    disabled={busy}
                    onClick={() => { void onRemoveBlock(sheet.id, block.id) }}
                    style={iconBtn}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Proposal diff overlay (Spec 04 §5 S2) */}
              {blockProposals
                .filter((p) => proposalOpenId === p.id || blockProposals.length === 1)
                .map((prop) => renderProposalCard(prop))}

              {/* Margin notes (Randnotizen, Spec 04 §5 S4 + CR-004 §1.3 Orange Open vs Green Approved) */}
              {(noteOpenBlockId === block.id || blockNotes.length > 0 || resolvedNotes.length > 0) && (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 11,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  {blockNotes.map((ann) => (
                    <div
                      key={ann.id}
                      data-testid={`galley-annotation-open-${ann.id}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '5px 8px',
                        borderRadius: 5,
                        border: '1px solid rgba(217,119,6,0.45)',
                        borderLeft: '3px solid #d97706',
                        background: 'rgba(217,119,6,0.10)',
                      }}
                    >
                      <span>
                        <strong style={{ color: '#d97706' }}>[📌 {ann.author}]</strong> {serializeInlines(ann.body)}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          data-testid={`galley-annotation-chat-${ann.id}`}
                          title="Reference note in chat"
                          onClick={() => insertNoteRefInComposer(block.id, ann.id)}
                          style={iconBtn}
                        >
                          💬
                        </button>
                        <button
                          type="button"
                          data-testid={`galley-annotation-approve-${ann.id}`}
                          disabled={busy}
                          onClick={() => { void onResolveAnnotation(block.id, ann.id) }}
                          style={{ ...iconBtn, borderColor: '#16a34a', color: '#16a34a', fontWeight: 600 }}
                        >
                          ✓ Approve
                        </button>
                      </span>
                    </div>
                  ))}
                  {resolvedNotes.map((ann) => (
                    <div
                      key={ann.id}
                      data-testid={`galley-annotation-resolved-${ann.id}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '4px 8px',
                        borderRadius: 5,
                        border: '1px solid rgba(22,163,74,0.35)',
                        borderLeft: '3px solid #16a34a',
                        background: 'rgba(22,163,74,0.08)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ color: '#16a34a' }}>✓ Approved</strong>
                        <span style={{ opacity: 0.85 }}>
                          [{ann.author}] {serializeInlines(ann.body)}
                        </span>
                      </span>
                      {onUnresolveAnnotation && (
                        <button
                          type="button"
                          data-testid={`galley-annotation-reopen-${ann.id}`}
                          disabled={busy}
                          onClick={() => { void onUnresolveAnnotation(block.id, ann.id) }}
                          style={iconBtn}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  ))}
                  {noteOpenBlockId === block.id && (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <input
                        aria-label={`Margin note for ${block.id}`}
                        placeholder="Add margin note (max 800 chars)…"
                        maxLength={800}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        style={{
                          flex: 1,
                          color: 'inherit',
                          background: 'transparent',
                          border: '1px solid rgba(128,128,128,0.32)',
                          borderRadius: 4,
                          padding: '3px 6px',
                          fontSize: 11,
                        }}
                      />
                      <button
                        type="button"
                        disabled={!noteDraft.trim() || busy}
                        onClick={() => {
                          const text = noteDraft.trim()
                          if (!text) return
                          setNoteDraft('')
                          setNoteOpenBlockId(null)
                          void onAddAnnotation(block.id, text)
                        }}
                        style={iconBtn}
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Expanded zero-latency structured editor */}
              {expanded && (
                <BlockEditor
                  block={block}
                  allBlockIds={allBlockIds}
                  assets={assets}
                  busy={busy}
                  focusNonce={focusRequest?.blockId === block.id ? focusRequest.nonce : undefined}
                  onCommitPatch={onPatchBlock}
                  onUploadAsset={onUploadAsset}
                />
              )}

              {insertAfterTarget === block.id && (
                <div style={{ marginTop: 6 }}>{renderInsertPicker(block.id)}</div>
              )}
            </div>
          )
        })}

        {/* Staged insert proposals (in Review mode) */}
        {pendingInsertProposals.map((prop) => renderProposalCard(prop))}

        {insertAfterTarget === '__end__' && sheet.blocks.length > 0 && renderInsertPicker(undefined)}
      </div>
    </div>
  )
}
