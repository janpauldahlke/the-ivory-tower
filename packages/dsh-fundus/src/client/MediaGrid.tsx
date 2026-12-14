/**
 * dsh-fundus — MediaGrid (Images tab), MediaRowCard (interleaved in All tab),
 * and MediaLightbox (native browser top-layer <dialog>).
 */
import { useEffect, useRef, useState } from 'react'
import { formatKindBadge, formatTagLabel, type LibraryItem } from '../core/libraryViewModel.ts'
import { t, type LocaleCode } from '../shared/i18n.ts'
import { insertFundusRefInComposer } from './composerRef.ts'

export interface MediaRowCardProps {
  item: LibraryItem
  locale: LocaleCode
  canInsert: boolean
  busy: boolean
  selectedTags: readonly string[]
  onOpenLightbox: (item: LibraryItem) => void
  onInsertIntoGalley: (item: LibraryItem) => void
  onToggleTag: (tag: string) => void
}

export function MediaRowCard({
  item,
  locale,
  canInsert,
  busy,
  selectedTags,
  onOpenLightbox,
  onInsertIntoGalley,
  onToggleTag,
}: MediaRowCardProps) {
  const visibleTags = item.tags.filter((tg) => tg !== 'chat-attachment')
  const isChatUpload = item.tags.includes('chat-attachment')
  const selectedSet = new Set(selectedTags.map((s) => s.toLowerCase()))
  const dims =
    item.widthPx && item.heightPx ? `${item.widthPx}×${item.heightPx}` : null
  const showCaption =
    item.caption && item.caption.trim().toLowerCase() !== item.title.trim().toLowerCase()

  return (
    <article
      className="dsh-fundus-card dsh-fundus-media-row"
      data-testid={`fundus-card-${item.sourceId}`}
      onClick={() => onOpenLightbox(item)}
    >
      <img
        className="dsh-fundus-media-thumb-sm"
        src={`/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`}
        alt={item.title}
        loading="lazy"
      />
      <div className="dsh-fundus-card-body">
        <header className="dsh-fundus-card-head">
          <div className="dsh-fundus-card-title-row">
            <span className="dsh-fundus-kind-badge">{formatKindBadge('media', locale)}</span>
            <strong className="dsh-fundus-title" title={item.sourceId}>
              {item.title}
            </strong>
          </div>
          <span className="dsh-fundus-actions">
            {canInsert ? (
              <button
                type="button"
                className="dsh-fundus-btn"
                disabled={busy}
                onClick={(e: { stopPropagation: () => void }) => {
                  e.stopPropagation()
                  onInsertIntoGalley(item)
                }}
              >
                {t(locale, 'insertIntoDoc')}
              </button>
            ) : null}
            <button
              type="button"
              className="dsh-fundus-btn"
              title={`${t(locale, 'citeInChatTitle')} (${item.sourceId})`}
              onClick={(e: { stopPropagation: () => void }) => {
                e.stopPropagation()
                insertFundusRefInComposer(item.sourceId, item.title)
              }}
            >
              💬 {t(locale, 'citeInChat')}
            </button>
          </span>
        </header>
        <div className="dsh-fundus-meta">
          {dims ? <span>{dims}</span> : null}
          {item.mimeType ? <span>{dims ? ' · ' : ''}{item.mimeType.replace(/^image\//, '').toUpperCase()}</span> : null}
        </div>
        {showCaption ? <p className="dsh-fundus-snippet">{item.caption}</p> : null}
        {(isChatUpload || visibleTags.length > 0) ? (
          <footer className="dsh-fundus-card-foot">
            {isChatUpload ? (
              <span className="dsh-fundus-chat-upload-pill">{t(locale, 'chatUpload')}</span>
            ) : null}
            {visibleTags.slice(0, 5).map((tg) => {
              const active = selectedSet.has(tg.toLowerCase())
              return (
                <button
                  key={tg}
                  type="button"
                  className={`dsh-fundus-tag-mini${active ? ' is-active' : ''}`}
                  onClick={(e: { stopPropagation: () => void }) => {
                    e.stopPropagation()
                    onToggleTag(tg)
                  }}
                >
                  {formatTagLabel(tg)}
                </button>
              )
            })}
          </footer>
        ) : null}
      </div>
    </article>
  )
}

export interface MediaGridProps {
  items: readonly LibraryItem[]
  locale: LocaleCode
  canInsert: boolean
  busy: boolean
  onOpenLightbox: (item: LibraryItem) => void
  onInsertIntoGalley: (item: LibraryItem) => void
}

export function MediaGrid({
  items,
  locale,
  canInsert,
  busy,
  onOpenLightbox,
  onInsertIntoGalley,
}: MediaGridProps) {
  return (
    <div className="dsh-fundus-media-grid" data-testid="fundus-media-grid">
      {items.map((item) => {
        const dims =
          item.widthPx && item.heightPx ? `${item.widthPx}×${item.heightPx}` : ''
        return (
          <article
            key={item.sourceId}
            className="dsh-fundus-media-tile"
            data-testid={`fundus-tile-${item.sourceId}`}
            onClick={() => onOpenLightbox(item)}
          >
            <div className="dsh-fundus-media-tile-frame">
              <img
                className="dsh-fundus-media-tile-img"
                src={`/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`}
                alt={item.title}
                loading="lazy"
              />
            </div>
            <div className="dsh-fundus-media-tile-info">
              <strong className="dsh-fundus-media-tile-title" title={item.sourceId}>
                {item.title}
              </strong>
              {dims ? <span className="dsh-fundus-meta">{dims}</span> : null}
              <div className="dsh-fundus-actions">
                {canInsert ? (
                  <button
                    type="button"
                    className="dsh-fundus-btn"
                    disabled={busy}
                    onClick={(e: { stopPropagation: () => void }) => {
                      e.stopPropagation()
                      onInsertIntoGalley(item)
                    }}
                  >
                    {t(locale, 'insertIntoDoc')}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  title={`${t(locale, 'citeInChatTitle')} (${item.sourceId})`}
                  onClick={(e: { stopPropagation: () => void }) => {
                    e.stopPropagation()
                    insertFundusRefInComposer(item.sourceId, item.title)
                  }}
                >
                  💬
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export interface MediaLightboxProps {
  item: (LibraryItem & { attribution?: string }) | null
  locale: LocaleCode
  canInsert: boolean
  busy: boolean
  onClose: () => void
  onInsertIntoGalley: (item: LibraryItem) => void
  onSaveMedia?: (input: {
    sourceId: string
    title: string
    caption: string
    tags: string[]
  }) => Promise<boolean>
}

export function MediaLightbox({
  item,
  locale,
  canInsert,
  busy,
  onClose,
  onInsertIntoGalley,
  onSaveMedia,
}: MediaLightboxProps) {
  const dialogRef = useRef<{ showModal?: () => void; close?: () => void; open?: boolean } | null>(
    null,
  )
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftCaption, setDraftCaption] = useState('')
  const [draftTags, setDraftTags] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (item) {
      setEditing(false)
      setDraftTitle(item.title)
      setDraftCaption(item.caption ?? '')
      setDraftTags(item.tags.filter((tg) => tg !== 'chat-attachment').join(', '))
    }
  }, [item])

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (item) {
      if (!dlg.open) {
        try {
          dlg.showModal?.()
        } catch {
          /* headless env without showModal */
        }
      }
    } else if (dlg.open) {
      try {
        dlg.close?.()
      } catch {
        /* ignore */
      }
    }
  }, [item])

  return (
    <dialog
      ref={dialogRef as unknown as undefined}
      className="dsh-fundus-dialog"
      onClose={onClose}
      onClick={(e: { target: unknown; currentTarget: unknown }) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {item ? (
        <div className="dsh-fundus-dialog-inner">
          <div className="dsh-fundus-dialog-head">
            <strong title={item.sourceId}>{item.title}</strong>
            <span className="dsh-fundus-actions">
              {canInsert ? (
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  disabled={busy}
                  onClick={() => onInsertIntoGalley(item)}
                >
                  {t(locale, 'insertIntoDoc')}
                </button>
              ) : null}
              <button
                type="button"
                className="dsh-fundus-btn"
                title={`${t(locale, 'citeInChatTitle')} (${item.sourceId})`}
                onClick={() => {
                  onClose()
                  insertFundusRefInComposer(item.sourceId, item.title, { deferMs: 20 })
                }}
              >
                💬 {t(locale, 'citeInChat')}
              </button>
              {onSaveMedia ? (
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  onClick={() => setEditing((v) => !v)}
                >
                  ✎ {t(locale, 'editTags')}
                </button>
              ) : null}
              <button type="button" className="dsh-fundus-btn" onClick={onClose}>
                ✕ {t(locale, 'closeLightbox')}
              </button>
            </span>
          </div>
          <img
            src={`/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`}
            alt={item.title}
            className="dsh-fundus-dialog-img"
          />
          <div className="dsh-fundus-meta">
            {`${item.widthPx ?? '?'}×${item.heightPx ?? '?'} · ${item.mimeType ?? ''}`}
            {item.license ? ` · ${item.license}` : ''}
            {item.attribution ? ` · ${item.attribution}` : ''}
          </div>
          {editing && onSaveMedia ? (
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}
              onSubmit={async (e: { preventDefault: () => void }) => {
                e.preventDefault()
                if (!draftTitle.trim()) return
                setSaving(true)
                const preservedChat = item.tags.includes('chat-attachment') ? ['chat-attachment'] : []
                const parsedTags = [
                  ...preservedChat,
                  ...draftTags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                ]
                const ok = await onSaveMedia({
                  sourceId: item.sourceId,
                  title: draftTitle.trim(),
                  caption: draftCaption.trim(),
                  tags: parsedTags,
                })
                setSaving(false)
                if (ok) setEditing(false)
              }}
            >
              <label style={{ fontSize: 11 }}>
                {t(locale, 'fieldTitle')}
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e: { target: { value: string } }) => setDraftTitle(e.target.value)}
                  style={{ width: '100%', padding: '4px 6px', marginTop: 2, fontSize: 12 }}
                />
              </label>
              <label style={{ fontSize: 11 }}>
                {t(locale, 'fieldCaption')}
                <textarea
                  rows={2}
                  value={draftCaption}
                  onChange={(e: { target: { value: string } }) => setDraftCaption(e.target.value)}
                  style={{ width: '100%', padding: '4px 6px', marginTop: 2, fontSize: 12 }}
                />
              </label>
              <label style={{ fontSize: 11 }}>
                {t(locale, 'fieldTags')}
                <input
                  type="text"
                  value={draftTags}
                  onChange={(e: { target: { value: string } }) => setDraftTags(e.target.value)}
                  style={{ width: '100%', padding: '4px 6px', marginTop: 2, fontSize: 12 }}
                />
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="submit"
                  className="dsh-fundus-btn dsh-fundus-btn-accent"
                  disabled={saving || !draftTitle.trim()}
                >
                  {t(locale, 'saveTags')}
                </button>
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  onClick={() => setEditing(false)}
                >
                  {t(locale, 'cancelEdit')}
                </button>
              </div>
            </form>
          ) : (
            <>
              {item.caption && item.caption.trim().toLowerCase() !== item.title.trim().toLowerCase() ? (
                <div className="dsh-fundus-snippet">{item.caption}</div>
              ) : null}
              {item.tags.length > 0 ? (
                <div className="dsh-fundus-meta">
                  {item.tags
                    .filter((tg) => tg !== 'chat-attachment')
                    .map(formatTagLabel)
                    .join(', ')}
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </dialog>
  )
}
