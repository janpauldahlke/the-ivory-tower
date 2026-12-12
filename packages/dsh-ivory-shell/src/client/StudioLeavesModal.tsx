/**
 * 19th-Century Herbarium / Scholar's Notebook Studio Leaves Drawer (`Track B.5`).
 *
 * - 100% data-driven from `StudioLeafDescriptor[]` (zero per-module special cases).
 * - Pure deterministic inline SVG botanical sapling (`buildBotanicalTreeLayout`).
 * - Zero background polling when closed: fetches all `/health` endpoints in parallel
 *   (`Promise.allSettled`) only on open, explicit Refresh, or after a control update.
 * - Portals its fixed overlay to `document.body` (keeps compiled CSS free of `position: fixed`).
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_STUDIO_LEAVES,
  buildLeafSnapshot,
  isSafeRelativeApiEndpoint,
  resolveLeafLabel,
  summarizeLeaves,
  type StudioLeafControl,
  type StudioLeafDescriptor,
  type StudioLeafHealthStatus,
  type StudioLeafSnapshot,
} from '../core/leaves.ts'
import { API_ROUTES } from '../shared/types.ts'
import {
  EN_MESSAGES,
  translate,
  type IvoryLocale,
  type IvoryMessageKey,
} from '../shared/i18n.ts'
import {
  getIvoryDesktopBridge,
  openRightTabSafe,
  type IvoryDesktopUpdateCheckResult,
} from './deskClient.ts'

export interface StudioLeavesModalProps {
  readonly ctx: Context
  readonly open: boolean
  readonly locale: IvoryLocale
  readonly onClose: () => void
  readonly descriptors?: readonly StudioLeafDescriptor[]
  readonly onRefreshDescriptors?: () => Promise<readonly StudioLeafDescriptor[]>
  readonly initialSelectedId?: string | null
  readonly initialSnapshots?: Readonly<Record<string, StudioLeafSnapshot>>
  readonly onSnapshotsChange?: (next: Readonly<Record<string, StudioLeafSnapshot>>) => void
}

export interface LeafWashStyle {
  readonly fill: string
  readonly fillOpacity: number
  readonly stroke: string
  readonly veinStroke: string
}

export function getLeafWashStyle(status: StudioLeafHealthStatus | null): LeafWashStyle {
  if (status === 'healthy') {
    return {
      fill: 'var(--ivory-leaf-healthy)',
      fillOpacity: 0.3,
      stroke: 'var(--ivory-leaf-healthy)',
      veinStroke: 'var(--ivory-leaf-healthy)',
    }
  }
  if (status === 'silent') {
    return {
      fill: 'var(--ivory-leaf-silent)',
      fillOpacity: 0.26,
      stroke: 'var(--ivory-leaf-silent)',
      veinStroke: 'var(--ivory-leaf-silent)',
    }
  }
  if (status === 'degraded') {
    return {
      fill: 'var(--ivory-leaf-degraded)',
      fillOpacity: 0.36,
      stroke: 'var(--ivory-leaf-degraded)',
      veinStroke: 'var(--ivory-leaf-degraded)',
    }
  }
  if (status === 'fault') {
    return {
      fill: 'var(--ivory-leaf-fault)',
      fillOpacity: 0.38,
      stroke: 'var(--ivory-leaf-fault)',
      veinStroke: 'var(--ivory-leaf-fault)',
    }
  }
  // Dormant / paused / silent / checking
  return {
    fill: 'var(--ivory-leaf-dormant)',
    fillOpacity: 0.08,
    stroke: 'var(--ivory-leaf-dormant)',
    veinStroke: 'var(--ivory-leaf-dormant)',
  }
}

function resolveDescriptorLabel(
  locale: IvoryLocale,
  item: {
    readonly label?: { readonly en: string; readonly de?: string }
    readonly labelKey?: string
    readonly id?: string
  },
  fallback?: string,
): string {
  return resolveLeafLabel(
    locale,
    item,
    (key) =>
      Object.prototype.hasOwnProperty.call(EN_MESSAGES, key)
        ? translate(locale, key as IvoryMessageKey)
        : undefined,
    fallback,
  )
}

export async function fetchStudioLeaves(
  fetchImpl?: typeof fetch,
): Promise<readonly StudioLeafDescriptor[]> {
  const f = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined)
  if (!f) return DEFAULT_STUDIO_LEAVES
  try {
    const res = await f(API_ROUTES.LEAVES, {
      headers: { accept: 'application/json' },
    })
    if (!res.ok) return DEFAULT_STUDIO_LEAVES
    const payload = (await res.json()) as { ok?: unknown; leaves?: unknown } | null
    if (!payload || payload.ok !== true || !Array.isArray(payload.leaves)) {
      return DEFAULT_STUDIO_LEAVES
    }
    const valid = payload.leaves.filter(
      (item): item is StudioLeafDescriptor =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof (item as StudioLeafDescriptor).id === 'string' &&
            (item as StudioLeafDescriptor).id.trim().length > 0 &&
            isSafeRelativeApiEndpoint((item as StudioLeafDescriptor).healthEndpoint) &&
            (!(item as StudioLeafDescriptor).control ||
              isSafeRelativeApiEndpoint((item as StudioLeafDescriptor).control?.endpoint)),
        ),
    )
    return valid.length > 0 ? valid : DEFAULT_STUDIO_LEAVES
  } catch {
    return DEFAULT_STUDIO_LEAVES
  }
}

function statusLabelKey(status: StudioLeafHealthStatus): IvoryMessageKey {
  switch (status) {
    case 'healthy':
      return 'leavesStatusHealthy'
    case 'degraded':
      return 'leavesStatusDegraded'
    case 'fault':
      return 'leavesStatusFault'
    case 'paused':
      return 'leavesStatusPaused'
    case 'silent':
      return 'leavesStatusSilent'
  }
}

export async function probeLeafEndpoint(
  descriptor: StudioLeafDescriptor,
  fetchImpl: typeof fetch,
): Promise<StudioLeafSnapshot> {
  try {
    const res = await fetchImpl(descriptor.healthEndpoint, {
      headers: { accept: 'application/json' },
    })
    let payload: unknown = null
    try {
      payload = await res.json()
    } catch {
      payload = null
    }
    return buildLeafSnapshot(descriptor, {
      ok: res.ok,
      httpStatus: res.status,
      payload,
      errorMessage: res.ok ? null : `HTTP ${res.status}`,
    })
  } catch (err) {
    return buildLeafSnapshot(descriptor, {
      ok: false,
      httpStatus: null,
      payload: null,
      errorMessage: err instanceof Error ? err.message : String(err),
    })
  }
}

export async function probeAllStudioLeaves(
  descriptors: readonly StudioLeafDescriptor[],
  fetchImpl?: typeof fetch,
): Promise<Readonly<Record<string, StudioLeafSnapshot>>> {
  const f = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined)
  if (!f) return {}
  const results = await Promise.allSettled(
    descriptors.map((desc) => probeLeafEndpoint(desc, f)),
  )
  const nextMap: Record<string, StudioLeafSnapshot> = {}
  results.forEach((entry, idx) => {
    const desc = descriptors[idx]
    if (!desc) return
    if (entry.status === 'fulfilled') {
      nextMap[desc.id] = entry.value
    } else {
      nextMap[desc.id] = buildLeafSnapshot(desc, {
        ok: false,
        httpStatus: null,
        payload: null,
        errorMessage:
          entry.reason instanceof Error ? entry.reason.message : String(entry.reason),
      })
    }
  })
  return nextMap
}

export function StudioLeavesModal({
  ctx,
  open,
  locale,
  onClose,
  descriptors = DEFAULT_STUDIO_LEAVES,
  onRefreshDescriptors,
  initialSelectedId,
  initialSnapshots,
  onSnapshotsChange,
}: StudioLeavesModalProps) {
  const [snapshotsById, setSnapshotsById] = useState<Readonly<Record<string, StudioLeafSnapshot>>>(
    () => initialSnapshots ?? {},
  )
  const [selectedId, setSelectedId] = useState<string>(
    () => initialSelectedId || descriptors[0]?.id || '',
  )
  const [loading, setLoading] = useState(false)
  const [controlBusyId, setControlBusyId] = useState<string | null>(null)
  const [controlError, setControlError] = useState<string | null>(null)
  const [updateState, setUpdateState] = useState<IvoryDesktopUpdateCheckResult | null>(null)
  const [updateChecking, setUpdateChecking] = useState(false)

  const desktopBridge = getIvoryDesktopBridge()
  const hasDesktopUpdater = typeof desktopBridge?.checkForUpdates === 'function'

  const runUpdateCheck = async (force: boolean): Promise<void> => {
    const bridge = getIvoryDesktopBridge()
    if (typeof bridge?.checkForUpdates !== 'function') return
    setUpdateChecking(true)
    try {
      const res = await bridge.checkForUpdates({ force })
      if (res && typeof res === 'object') {
        setUpdateState(res)
      }
    } catch (err) {
      setUpdateState({
        ok: false,
        status: 'error',
        currentVersion: '',
        error: err instanceof Error ? err.message : String(err),
      })
    } finally {
      setUpdateChecking(false)
    }
  }

  const commitSnapshots = (next: Readonly<Record<string, StudioLeafSnapshot>>): void => {
    setSnapshotsById(next)
    onSnapshotsChange?.(next)
  }

  const refreshAll = async (): Promise<void> => {
    if (typeof globalThis.fetch !== 'function') return
    setLoading(true)
    setControlError(null)
    try {
      const activeDescriptors = onRefreshDescriptors
        ? await onRefreshDescriptors()
        : descriptors
      const nextMap = await probeAllStudioLeaves(activeDescriptors, globalThis.fetch)
      commitSnapshots(nextMap)
    } finally {
      setLoading(false)
    }
  }

  // Lazy fetch ONLY when drawer opens (zero background polling when closed)
  useEffect(() => {
    if (!open) return undefined
    if (initialSnapshots && Object.keys(initialSnapshots).length > 0) {
      setSnapshotsById(initialSnapshots)
    }
    if (initialSelectedId && descriptors.some((d) => d.id === initialSelectedId)) {
      setSelectedId(initialSelectedId)
    } else if (!selectedId || !descriptors.some((d) => d.id === selectedId)) {
      setSelectedId(descriptors[0]?.id ?? '')
    }
    void refreshAll()
    if (typeof getIvoryDesktopBridge()?.checkForUpdates === 'function') {
      void runUpdateCheck(false)
    }
    return undefined
  }, [open, initialSelectedId])

  // Escape key closes drawer while open
  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
      return undefined
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const spineDescriptors = descriptors.filter((d) => d.group === 'spine')
  const leafDescriptors = descriptors.filter((d) => d.group !== 'spine')
  const orderedSnapshots = descriptors
    .map((d) => snapshotsById[d.id])
    .filter((s): s is StudioLeafSnapshot => Boolean(s))
  const summary = orderedSnapshots.length > 0 ? summarizeLeaves(orderedSnapshots) : null

  const activeDescriptor =
    descriptors.find((d) => d.id === selectedId) ?? descriptors[0] ?? null
  const activeSnapshot = activeDescriptor ? snapshotsById[activeDescriptor.id] ?? null : null
  const activeDescription = activeDescriptor
    ? resolveDescriptorLabel(
        locale,
        {
          label: activeDescriptor.description,
          labelKey: activeDescriptor.descriptionKey,
        },
        '',
      )
    : ''

  const applyControlValue = async (
    descriptor: StudioLeafDescriptor,
    control: StudioLeafControl,
    nextValue: string | boolean,
  ): Promise<void> => {
    if (typeof globalThis.fetch !== 'function' || controlBusyId) return
    setControlBusyId(descriptor.id)
    setControlError(null)
    try {
      const res = await globalThis.fetch(control.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ [control.field]: nextValue }),
      })
      if (!res.ok) {
        let msg = `HTTP ${res.status}`
        try {
          const body = (await res.json()) as { message?: string }
          if (body?.message) msg = body.message
        } catch {
          /* ignore */
        }
        setControlError(msg)
        return
      }
      const updated = await probeLeafEndpoint(descriptor, globalThis.fetch)
      setSnapshotsById((prev) => {
        const nextMap = { ...prev, [descriptor.id]: updated }
        onSnapshotsChange?.(nextMap)
        return nextMap
      })
    } catch (err) {
      setControlError(err instanceof Error ? err.message : String(err))
    } finally {
      setControlBusyId(null)
    }
  }

  const selectLeaf = (id: string): void => {
    setSelectedId(id)
    setControlError(null)
  }

  const renderListRow = (desc: StudioLeafDescriptor) => {
    const snap = snapshotsById[desc.id] ?? null
    const status = snap?.status ?? null
    const wash = getLeafWashStyle(status)
    const isSelected = activeDescriptor?.id === desc.id
    const label = resolveDescriptorLabel(locale, desc)

    return (
      <button
        key={desc.id}
        type="button"
        className="ivory-leaves-list-item"
        data-testid={`ivory-leaf-row-${desc.id}`}
        data-leaf-id={desc.id}
        data-leaf-status={status ?? 'checking'}
        data-selected={isSelected ? 'true' : 'false'}
        onClick={() => selectLeaf(desc.id)}
      >
        <span>{label}</span>
        <span
          className="ivory-leaves-list-dot"
          aria-hidden="true"
          style={{
            backgroundColor: wash.fill,
            opacity: Math.min(1, wash.fillOpacity + 0.55),
            border: `1px solid ${wash.stroke}`,
          }}
        />
      </button>
    )
  }

  const renderControl = (descriptor: StudioLeafDescriptor, control: StudioLeafControl) => {
    const currentValue = activeSnapshot?.controlValue ?? null
    const busy = controlBusyId === descriptor.id

    if (control.kind === 'toggle') {
      const optOff = control.options[0]
      const optOn = control.options[1]
      const isOn = optOn ? currentValue === optOn.value : Boolean(currentValue)
      const nextValue = isOn ? (optOff ? optOff.value : false) : optOn ? optOn.value : true
      const activeOpt = isOn ? optOn : optOff
      return (
        <div className="ivory-leaves-control-row" data-testid={`ivory-leaf-control-${descriptor.id}`}>
          <div className="ivory-leaves-meta-label">{translate(locale, 'leavesControlLabel')}</div>
          <div className="ivory-leaves-segmented">
            <button
              type="button"
              className="ivory-leaves-seg-btn"
              data-active={isOn ? 'true' : 'false'}
              disabled={busy}
              onClick={() => {
                void applyControlValue(descriptor, control, nextValue)
              }}
            >
              {activeOpt ? resolveDescriptorLabel(locale, activeOpt, String(isOn)) : String(isOn)}
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="ivory-leaves-control-row" data-testid={`ivory-leaf-control-${descriptor.id}`}>
        <div className="ivory-leaves-meta-label">{translate(locale, 'leavesControlLabel')}</div>
        <div className="ivory-leaves-segmented" role="group">
          {control.options.map((opt) => {
            const active = currentValue === opt.value
            return (
              <button
                key={String(opt.value)}
                type="button"
                className="ivory-leaves-seg-btn"
                data-testid={`ivory-leaf-opt-${descriptor.id}-${String(opt.value)}`}
                data-active={active ? 'true' : 'false'}
                disabled={busy}
                onClick={() => {
                  if (!active) {
                    void applyControlValue(descriptor, control, opt.value)
                  }
                }}
              >
                {resolveDescriptorLabel(locale, opt, String(opt.value))}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const overlay = (
    <div
      className="ivory-leaves-backdrop"
      data-testid="ivory-leaves-modal"
      ref={(el: HTMLDivElement | null) => {
        if (!el) return
        // Runtime viewport cover (keeps compiled client CSS free of position:fixed)
        el.style.setProperty('position', 'fixed')
        el.style.setProperty('top', '0')
        el.style.setProperty('right', '0')
        el.style.setProperty('bottom', '0')
        el.style.setProperty('left', '0')
      }}
      onClick={(ev: any) => {
        if (ev?.target === ev?.currentTarget) {
          onClose()
        }
      }}
    >
      <aside
        className="ivory-leaves-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={translate(locale, 'leavesDrawerTitle')}
      >
        <div className="ivory-leaves-header">
          <div>
            <h2 className="ivory-leaves-title">{translate(locale, 'leavesDrawerTitle')}</h2>
            <p className="ivory-leaves-subtitle">{translate(locale, 'leavesDrawerSubtitle')}</p>
          </div>
          <div className="ivory-leaves-header-actions">
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-report-issue-btn"
              title={translate(locale, 'reportIssueTooltip')}
              onClick={() => {
                onClose()
                if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                  try {
                    window.dispatchEvent(new CustomEvent('ivory:open-report-issue'))
                  } catch {
                    /* ignore */
                  }
                }
              }}
            >
              {translate(locale, 'reportIssueLabel')}
            </button>
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-leaves-refresh-btn"
              disabled={loading}
              onClick={() => {
                void refreshAll()
              }}
            >
              {loading
                ? translate(locale, 'leavesRefreshingLabel')
                : translate(locale, 'leavesRefreshAction')}
            </button>
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-leaves-close-btn"
              onClick={onClose}
            >
              {translate(locale, 'leavesCloseAction')}
            </button>
          </div>
        </div>

        <div className="ivory-leaves-body">
          <div className="ivory-leaves-summary-row">
            <span>{translate(locale, 'leavesSelectPrompt')}</span>
            {summary ? (
              <span
                className="ivory-leaf-badge"
                data-testid="ivory-leaves-summary-badge"
                data-status={summary.overall}
              >
                {translate(locale, 'leavesSummaryHealthy', {
                  healthy: summary.healthy + summary.silent,
                  total: summary.total,
                })}
              </span>
            ) : null}
          </div>

          <div className="ivory-leaves-grid">
            <nav className="ivory-leaves-list" aria-label={translate(locale, 'leavesDrawerTitle')}>
              <div className="ivory-leaves-list-heading">
                {translate(locale, 'leavesGroupSpine')}
              </div>
              {spineDescriptors.map(renderListRow)}
              <div className="ivory-leaves-list-heading" style={{ marginTop: 6 }}>
                {translate(locale, 'leavesGroupLeaf')}
              </div>
              {leafDescriptors.map(renderListRow)}
            </nav>

            {activeDescriptor ? (
              <section
                className="ivory-leaves-inspector"
                data-testid="ivory-leaves-inspector"
                data-leaf-id={activeDescriptor.id}
              >
                <div className="ivory-leaves-inspector-head">
                  <div>
                    <div className="ivory-leaves-inspector-name">
                      {resolveDescriptorLabel(locale, activeDescriptor)}
                    </div>
                    <div className="ivory-leaves-inspector-group">
                      {activeDescriptor.group === 'spine'
                        ? translate(locale, 'leavesGroupSpineLocked')
                        : translate(locale, 'leavesGroupLeafSingle')}
                    </div>
                  </div>
                  <span
                    className="ivory-leaf-badge"
                    data-testid="ivory-leaves-inspector-status"
                    data-status={activeSnapshot?.status ?? 'silent'}
                  >
                    {activeSnapshot
                      ? translate(locale, statusLabelKey(activeSnapshot.status))
                      : translate(locale, 'leavesStatusChecking')}
                  </span>
                </div>

                {activeDescription ? (
                  <p
                    className="ivory-leaves-inspector-desc"
                    data-testid="ivory-leaves-inspector-desc"
                  >
                    {activeDescription}
                  </p>
                ) : null}

                {activeSnapshot?.summary ? (
                  <p
                    className="ivory-leaves-inspector-summary"
                    data-testid="ivory-leaves-inspector-summary"
                  >
                    {activeSnapshot.summary}
                  </p>
                ) : null}

                <div className="ivory-leaves-meta-grid">
                  <div className="ivory-leaves-meta-cell">
                    <div className="ivory-leaves-meta-label">
                      {translate(locale, 'leavesVersionLabel')}
                    </div>
                    <div className="ivory-leaves-meta-value" data-testid="ivory-leaves-inspector-version">
                      {activeSnapshot?.version ? `v${activeSnapshot.version}` : '—'}
                    </div>
                  </div>
                  <div className="ivory-leaves-meta-cell">
                    <div className="ivory-leaves-meta-label">
                      {translate(locale, 'leavesObserverErrorsLabel')}
                    </div>
                    <div
                      className="ivory-leaves-meta-value"
                      data-testid="ivory-leaves-inspector-observer-errors"
                    >
                      {activeSnapshot ? String(activeSnapshot.observerErrors) : '—'}
                    </div>
                  </div>
                </div>

                {activeSnapshot?.lastObserverError ? (
                  <div
                    className="ivory-leaves-error-box"
                    data-testid="ivory-leaves-inspector-last-error"
                    data-severity="degraded"
                  >
                    <strong>{translate(locale, 'leavesLastErrorLabel')}:</strong>{' '}
                    {activeSnapshot.lastObserverError.site
                      ? `[${activeSnapshot.lastObserverError.site}] `
                      : ''}
                    {activeSnapshot.lastObserverError.message}
                  </div>
                ) : null}

                {activeSnapshot?.status === 'fault' && activeSnapshot.errorMessage ? (
                  <div
                    className="ivory-leaves-error-box"
                    data-testid="ivory-leaves-inspector-fault-error"
                    data-severity="fault"
                  >
                    {activeSnapshot.errorMessage}
                  </div>
                ) : null}

                {activeDescriptor.control
                  ? renderControl(activeDescriptor, activeDescriptor.control)
                  : null}

                {controlError ? (
                  <div
                    className="ivory-leaves-error-box"
                    data-testid="ivory-leaves-control-error"
                    data-severity="fault"
                  >
                    {controlError}
                  </div>
                ) : null}

                {activeDescriptor.tabKind ? (
                  <div className="ivory-leaves-inspector-actions">
                    <button
                      type="button"
                      className="ivory-btn ivory-btn-primary"
                      data-testid={`ivory-leaf-open-${activeDescriptor.id}`}
                      onClick={() => {
                        openRightTabSafe(ctx, activeDescriptor.tabKind!)
                        onClose()
                      }}
                    >
                      {translate(locale, 'leavesOpenTabAction')}
                    </button>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>
        </div>

        {hasDesktopUpdater ? (
          <div className="ivory-leaves-footer" data-testid="ivory-leaves-update-row">
            <span
              className="ivory-leaves-update-status"
              data-testid="ivory-leaves-update-status"
              data-status={updateState?.status ?? (updateChecking ? 'checking' : 'idle')}
              title={updateState?.error || updateState?.releaseNotesSummary || undefined}
            >
              {updateChecking
                ? translate(locale, 'leavesUpdateChecking')
                : updateState?.status === 'up-to-date'
                  ? `${translate(locale, 'leavesUpdateUpToDate')}${
                      updateState.currentVersion
                        ? ` · v${updateState.currentVersion.replace(/^v/i, '')}`
                        : ''
                    }`
                  : updateState?.status === 'error'
                    ? translate(locale, 'leavesUpdateError')
                    : updateState?.status === 'update-available' && updateState.currentVersion
                      ? `v${updateState.currentVersion.replace(/^v/i, '')}`
                      : ''}
            </span>
            {updateState?.status === 'update-available' ? (
              <button
                type="button"
                className="ivory-leaves-update-pill"
                data-testid="ivory-leaves-update-btn"
                onClick={() => {
                  const targetUrl = updateState.downloadUrl || updateState.releaseUrl
                  if (!targetUrl) return
                  const openExternal = getIvoryDesktopBridge()?.openExternalUrl
                  if (typeof openExternal === 'function') {
                    void openExternal(targetUrl)
                    return
                  }
                  if (typeof window !== 'undefined' && typeof window.open === 'function') {
                    window.open(targetUrl, '_blank', 'noopener,noreferrer')
                  }
                }}
              >
                {translate(locale, 'leavesUpdateAvailablePill', {
                  version: (updateState.latestVersion || '').replace(/^v/i, ''),
                })}
              </button>
            ) : (
              <button
                type="button"
                className="ivory-btn"
                data-testid="ivory-leaves-check-updates-btn"
                disabled={updateChecking}
                onClick={() => {
                  void runUpdateCheck(true)
                }}
              >
                {updateChecking
                  ? translate(locale, 'leavesUpdateChecking')
                  : translate(locale, 'leavesCheckUpdatesAction')}
              </button>
            )}
          </div>
        ) : null}
      </aside>
    </div>
  )

  if (typeof createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return createPortal(overlay, document.body)
  }
  return overlay
}
