/**
 * Paper-first editorial token palette and embedded stylesheet builder for `dsh-ivory-shell`.
 * Every entry in `IVORY_THEME_TOKENS` is a strict `{ light, dark }` pair per `ThemeRuntime.overrideTokens`.
 */
import type { ThemeTokenPair } from '../shared/types.ts'

export const IVORY_PALETTE = Object.freeze({
  paper: Object.freeze<ThemeTokenPair>({ light: '#FAF7F2', dark: '#23201D' }),
  desk: Object.freeze<ThemeTokenPair>({ light: '#EFE9DF', dark: '#191715' }),
  surfaceHover: Object.freeze<ThemeTokenPair>({ light: '#E6DFD3', dark: '#2D2925' }),
  ink: Object.freeze<ThemeTokenPair>({ light: '#1C1917', dark: '#F3EFE8' }),
  inkMuted: Object.freeze<ThemeTokenPair>({ light: '#57534E', dark: '#B5ADA2' }),
  inkSubtle: Object.freeze<ThemeTokenPair>({ light: '#8A8379', dark: '#8C8479' }),
  line: Object.freeze<ThemeTokenPair>({ light: '#E3DCD0', dark: '#35302B' }),
  lineStrong: Object.freeze<ThemeTokenPair>({ light: '#CFC6B8', dark: '#4A433C' }),
  correction: Object.freeze<ThemeTokenPair>({ light: '#B3402A', dark: '#E06C54' }),
  correctionSoft: Object.freeze<ThemeTokenPair>({ light: '#F7EAE6', dark: '#3A231E' }),
  verified: Object.freeze<ThemeTokenPair>({ light: '#3D6B4F', dark: '#68A37E' }),
  verifiedSoft: Object.freeze<ThemeTokenPair>({ light: '#E8F0EB', dark: '#1F3327' }),
  amber: Object.freeze<ThemeTokenPair>({ light: '#945800', dark: '#E5A446' }),
  amberSoft: Object.freeze<ThemeTokenPair>({ light: '#F7EFE0', dark: '#382B18' }),
  silent: Object.freeze<ThemeTokenPair>({ light: '#3D6A73', dark: '#6FA9B5' }),
  silentSoft: Object.freeze<ThemeTokenPair>({ light: '#E6F0F2', dark: '#1D3035' }),
} as const)

export const IVORY_THEME_TOKENS: Readonly<Record<string, ThemeTokenPair>> = Object.freeze({
  '--dsw-alias-bg-base': IVORY_PALETTE.desk,
  '--dsw-specific-sidebar-fill': IVORY_PALETTE.desk,
  '--dsw-alias-bg-layer-1': IVORY_PALETTE.paper,
  '--dsw-alias-bg-layer-2': IVORY_PALETTE.paper,
  '--dsw-alias-card-fill': IVORY_PALETTE.paper,
  '--dsw-specific-input-major': IVORY_PALETTE.paper,
  '--dsw-alias-bg-overlay': IVORY_PALETTE.paper,
  '--dsw-alias-card-fill-hover': IVORY_PALETTE.surfaceHover,
  '--dsw-specific-sidebar-nav-item-active': IVORY_PALETTE.surfaceHover,
  '--dsw-alias-border-l1': IVORY_PALETTE.line,
  '--dsw-alias-border-l2': IVORY_PALETTE.line,
  '--dsw-alias-border-l3': IVORY_PALETTE.line,
  '--dsw-alias-border-l4': IVORY_PALETTE.lineStrong,
  '--dsw-alias-label-primary': IVORY_PALETTE.ink,
  '--dsw-alias-brand-primary': IVORY_PALETTE.ink,
  '--dsw-alias-brand-text': IVORY_PALETTE.ink,
  '--dsw-alias-button-primary-fill': IVORY_PALETTE.ink,
  '--dsw-alias-label-secondary': IVORY_PALETTE.inkMuted,
  '--dsw-alias-label-tertiary': IVORY_PALETTE.inkMuted,
  '--dsw-alias-label-caption': IVORY_PALETTE.inkSubtle,
  '--dsw-alias-state-business-primary': IVORY_PALETTE.correction,
  '--dsw-alias-state-warn-primary': IVORY_PALETTE.correction,
  '--dsw-alias-link': IVORY_PALETTE.correction,
  '--dsw-alias-state-business-tertiary': IVORY_PALETTE.correctionSoft,
  '--dsw-alias-state-warn-tertiary': IVORY_PALETTE.correctionSoft,
  '--dsw-alias-state-success-primary': IVORY_PALETTE.verified,
  '--dsw-alias-state-success-tertiary': IVORY_PALETTE.verifiedSoft,
})

export function buildIvoryStylesheet(): string {
  return `
:root {
  --ivory-paper: ${IVORY_PALETTE.paper.light};
  --ivory-paper-translucent: rgba(250, 247, 242, 0.94);
  --ivory-desk: ${IVORY_PALETTE.desk.light};
  --ivory-surface-hover: ${IVORY_PALETTE.surfaceHover.light};
  --ivory-ink: ${IVORY_PALETTE.ink.light};
  --ivory-ink-muted: ${IVORY_PALETTE.inkMuted.light};
  --ivory-ink-subtle: ${IVORY_PALETTE.inkSubtle.light};
  --ivory-line: ${IVORY_PALETTE.line.light};
  --ivory-line-strong: ${IVORY_PALETTE.lineStrong.light};
  --ivory-correction: ${IVORY_PALETTE.correction.light};
  --ivory-correction-soft: ${IVORY_PALETTE.correctionSoft.light};
  --ivory-verified: ${IVORY_PALETTE.verified.light};
  --ivory-verified-soft: ${IVORY_PALETTE.verifiedSoft.light};
  --ivory-amber: ${IVORY_PALETTE.amber.light};
  --ivory-amber-soft: ${IVORY_PALETTE.amberSoft.light};
  --ivory-silent: ${IVORY_PALETTE.silent.light};
  --ivory-silent-soft: ${IVORY_PALETTE.silentSoft.light};
  --ivory-leaf-healthy: ${IVORY_PALETTE.verified.light};
  --ivory-leaf-silent: ${IVORY_PALETTE.silent.light};
  --ivory-leaf-degraded: ${IVORY_PALETTE.amber.light};
  --ivory-leaf-fault: ${IVORY_PALETTE.correction.light};
  --ivory-leaf-dormant: ${IVORY_PALETTE.inkMuted.light};
  --ivory-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ivory-font-serif: Charter, "Source Serif 4", "Iowan Old Style", Georgia, serif;
  --ivory-radius: 6px;
}

body[data-ds-dark-theme], [data-ds-dark-theme], [data-theme="dark"], .dark {
  --ivory-paper: ${IVORY_PALETTE.paper.dark};
  --ivory-paper-translucent: rgba(35, 32, 29, 0.94);
  --ivory-desk: ${IVORY_PALETTE.desk.dark};
  --ivory-surface-hover: ${IVORY_PALETTE.surfaceHover.dark};
  --ivory-ink: ${IVORY_PALETTE.ink.dark};
  --ivory-ink-muted: ${IVORY_PALETTE.inkMuted.dark};
  --ivory-ink-subtle: ${IVORY_PALETTE.inkSubtle.dark};
  --ivory-line: ${IVORY_PALETTE.line.dark};
  --ivory-line-strong: ${IVORY_PALETTE.lineStrong.dark};
  --ivory-correction: ${IVORY_PALETTE.correction.dark};
  --ivory-correction-soft: ${IVORY_PALETTE.correctionSoft.dark};
  --ivory-verified: ${IVORY_PALETTE.verified.dark};
  --ivory-verified-soft: ${IVORY_PALETTE.verifiedSoft.dark};
  --ivory-amber: ${IVORY_PALETTE.amber.dark};
  --ivory-amber-soft: ${IVORY_PALETTE.amberSoft.dark};
  --ivory-silent: ${IVORY_PALETTE.silent.dark};
  --ivory-silent-soft: ${IVORY_PALETTE.silentSoft.dark};
  --ivory-leaf-healthy: ${IVORY_PALETTE.verified.dark};
  --ivory-leaf-silent: ${IVORY_PALETTE.silent.dark};
  --ivory-leaf-degraded: ${IVORY_PALETTE.amber.dark};
  --ivory-leaf-fault: ${IVORY_PALETTE.correction.dark};
  --ivory-leaf-dormant: ${IVORY_PALETTE.inkMuted.dark};
}

/* Suppress stock whale + preview headline when Ivory Start Desk owns the blank conversation hero */
[data-ivory-hero="true"] [class*="headline"] {
  display: none !important;
}

.ivory-brand-name {
  font-family: var(--ivory-font-serif);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.08em;
  font-variant: small-caps;
  color: var(--ivory-ink);
  user-select: none;
  white-space: nowrap;
}

/* ── Left Noun-First Studio Shelf ── */
.ivory-shelf {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 100%;
  min-height: 100cqh;
  box-sizing: border-box;
  gap: 12px;
  padding: 10px 10px 8px;
  font-family: var(--ivory-font-sans);
  color: var(--ivory-ink);
  font-size: 13px;
}

.ivory-shelf-collapsed {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1 1 auto;
  min-height: 100%;
  min-height: 100cqh;
  box-sizing: border-box;
  padding: 8px 0 6px;
}

.ivory-shelf-top-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ivory-course-select {
  flex: 1 1 auto;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}

.ivory-course-select:disabled,
.ivory-btn:disabled,
.ivory-shelf-item:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}

.ivory-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 30px;
  padding: 0 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

.ivory-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-btn-primary {
  background: var(--ivory-ink);
  color: var(--ivory-paper);
  border-color: var(--ivory-ink);
}

.ivory-btn-primary:hover:not(:disabled) {
  opacity: 0.9;
  background: var(--ivory-ink);
}

.ivory-busy-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
  font-family: var(--ivory-font-sans);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.3;
  text-align: left;
}

.ivory-busy-pill-action {
  cursor: pointer;
}

.ivory-busy-pill-action:hover {
  opacity: 0.88;
}

.ivory-new-course-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-paper);
}

.ivory-input {
  width: 100%;
  box-sizing: border-box;
  height: 28px;
  padding: 0 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
}

.ivory-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ivory-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  color: var(--ivory-ink-muted);
  text-transform: uppercase;
}

.ivory-section-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 3px 4px;
  border: none;
  background: transparent;
  font-family: var(--ivory-font-sans);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  color: var(--ivory-ink-muted);
  text-transform: uppercase;
  cursor: pointer;
}

.ivory-shelf-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  border: 1px solid transparent;
  border-radius: var(--ivory-radius);
  background: transparent;
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.ivory-shelf-item:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-shelf-item[data-active="true"] {
  background: var(--ivory-paper);
  border-color: var(--ivory-line);
  font-weight: 500;
}

.ivory-shelf-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ivory-shelf-empty {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--ivory-ink-subtle);
  font-style: italic;
}

.ivory-dot {
  flex: 0 0 auto;
  font-size: 11px;
  line-height: 1;
}

.ivory-dot[data-status="clean"] { color: var(--ivory-verified); }
.ivory-dot[data-status="staged"] { color: var(--ivory-correction); }
.ivory-dot[data-status="stale"] { color: var(--ivory-correction); }
.ivory-dot[data-status="draft"] { color: var(--ivory-ink-subtle); }

.ivory-meta-badge {
  flex: 0 0 auto;
  font-size: 11px;
  color: var(--ivory-ink-muted);
}

/* ── Centered 720px Paper Start Desk ── */
.ivory-hero-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  flex: 1 1 auto;
}

.ivory-start-desk-shell {
  width: 100%;
  max-width: 720px;
  margin: 24px auto 12px;
  padding: 0 16px;
  box-sizing: border-box;
}

.ivory-start-desk-card {
  background: var(--ivory-paper);
  border: 1px solid var(--ivory-line);
  border-radius: 8px;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.ivory-start-desk-eyebrow {
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
}

.ivory-start-desk-title {
  margin: 2px 0 0;
  font-family: var(--ivory-font-serif);
  font-size: 22px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--ivory-ink);
}

.ivory-start-desk-sub {
  margin: 4px 0 0;
  font-family: var(--ivory-font-sans);
  font-size: 13px;
  color: var(--ivory-ink-muted);
}

.ivory-starter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
  gap: 10px;
}

.ivory-starter-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 12px 13px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  text-align: left;
  cursor: pointer;
  transition: border-color 120ms ease, background-color 120ms ease;
}

.ivory-starter-card:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line-strong);
}

.ivory-starter-card-title {
  font-family: var(--ivory-font-serif);
  font-size: 14px;
  font-weight: 600;
  color: var(--ivory-ink);
}

.ivory-starter-card-desc {
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  line-height: 1.4;
  color: var(--ivory-ink-muted);
}

.ivory-continue-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ivory-continue-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  cursor: pointer;
}

.ivory-continue-chip:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

/* ── Staged Proposals Review Banner (conversation.input.dock) ── */
.ivory-staged-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 12px;
  margin-bottom: 6px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-correction);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
}

.ivory-staged-banner-text {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ivory-readonly-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 12px;
  margin-bottom: 6px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
}

/* Lock composer typing on idle conversations while another session streams in the background */
div:has(> [data-ivory-readonly-lock="true"]) ~ * textarea,
div:has([data-ivory-readonly-lock="true"]) textarea,
form:has([data-ivory-readonly-lock="true"]) textarea {
  pointer-events: none !important;
  opacity: 0.55 !important;
  cursor: not-allowed !important;
}

/* ── Quiet Bottom Status Bar (shell.bottom) ── */
.ivory-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 26px;
  padding: 0 14px;
  border-top: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11.5px;
  box-sizing: border-box;
  user-select: none;
}

.ivory-section-header-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ivory-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-size: 11.5px;
  line-height: 1.2;
  cursor: pointer;
}

.ivory-icon-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line);
  color: var(--ivory-ink);
}

.ivory-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--ivory-line);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
}

.ivory-status-pill:hover {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line-strong);
}

.ivory-status-pill[data-active="true"] {
  border-color: var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
}

.ivory-status-pill[data-active="false"] {
  opacity: 0.72;
  background: transparent;
}

.ivory-status-side {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* ── Paper Report-Issue Modal (E15) ── */
.ivory-report-backdrop {
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(28, 25, 23, 0.28);
}

.ivory-report-modal {
  width: min(420px, calc(100vw - 32px));
  padding: 18px 18px 14px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  box-shadow: 0 12px 40px rgba(28, 25, 23, 0.14);
  font-family: var(--ivory-font-sans);
}

.ivory-report-modal-title {
  font-family: var(--ivory-font-serif);
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}

.ivory-report-label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-report-textarea {
  resize: vertical;
  min-height: 56px;
}

.ivory-report-check {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0 12px;
  font-size: 12.5px;
  color: var(--ivory-ink);
  cursor: pointer;
}

.ivory-report-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.ivory-report-error {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--ivory-correction);
}

.ivory-report-done {
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ivory-ink);
}

.ivory-report-bundle-path {
  margin: 0 0 12px;
  padding: 6px 8px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  font-size: 11.5px;
  color: var(--ivory-ink-muted);
  word-break: break-all;
}

.ivory-report-bundle-path code {
  color: var(--ivory-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.ivory-report-optin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.ivory-report-email-hint {
  margin: 0 0 12px;
  font-size: 11.5px;
  color: var(--ivory-ink-muted);
}

/* ── 2026 Workbench-Center Layout (70/30 default & 50/50 balanced) — Zero-Fork CSS Grid Swap ── */
/* Moves Galley/Fundus/Plates ([data-rightbar-col]) to Column 2 (main stage)
   and docks Chat (the sibling immediately preceding [data-rightbar-col]) to Column 3.
   Automatically yields when rightbar is collapsed (Start Desk stays full center) or fullscreen. */
html[data-ivory-layout="workbench-70"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(380px, 1fr) clamp(296px, 27vw, 430px) !important;
}

html[data-ivory-layout="workbench-70"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(380px, 1fr) clamp(296px, 27vw, 430px) !important;
}

html[data-ivory-layout="workbench-50"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(320px, 1fr) minmax(300px, 1fr) !important;
}

html[data-ivory-layout="workbench-50"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(320px, 1fr) minmax(300px, 1fr) !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: clamp(216px, 17vw, 268px) minmax(380px, 1fr) 0px !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col])[data-sidebar-collapsed]:not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]):not([data-sidebar-drawer]) {
  grid-template-columns: 52px minmax(380px, 1fr) 0px !important;
}

html[data-ivory-layout="workbench-full"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > div:has(+ [data-rightbar-col]) {
  display: none !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-rightbar-col] {
  grid-column: 2 !important;
  grid-row: 1 !important;
  position: relative !important;
  min-width: 0 !important;
  border-right: 1px solid var(--ivory-line);
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-rightbar-col] [data-sidebar-right-panel="push"] {
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  --dsh-sidebar-width: 100% !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > div:has(+ [data-rightbar-col]) {
  grid-column: 3 !important;
  grid-row: 1 !important;
  min-width: 0 !important;
}

html[data-ivory-layout^="workbench-"] :has(> [data-rightbar-col]):not([data-rightbar-collapsed]):not([data-rightbar-fullscreen]) > [data-side="rightbar"] {
  display: none !important;
}

/* ── Organ Switcher Strip with Live Amber/Green Activity Dots ── */
.ivory-organ-strip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px;
  border-radius: 999px;
  background: var(--ivory-desk);
  border: 1px solid var(--ivory-line);
}

.ivory-organ-tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 18px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
}

.ivory-organ-tab:hover {
  color: var(--ivory-ink);
  background: var(--ivory-surface-hover);
}

.ivory-organ-tab[data-active="true"] {
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  border-color: var(--ivory-line-strong);
  font-weight: 600;
}

.ivory-organ-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
  flex-shrink: 0;
}

.ivory-organ-dot[data-state="changed"] {
  background: #D97706;
  box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.22);
}

.ivory-organ-dot[data-state="fresh"] {
  background: var(--ivory-verified);
  box-shadow: 0 0 0 2px rgba(61, 107, 79, 0.20);
}

/* ── Studio Leaves Left-Sidebar Tower Plaque & Right Inspector Drawer (Track B.5) ── */
/* Calm Paper-First composer: hush coder benchmark & KV-cache telemetry pills (tok/s, Cache-Treffer) */
[data-composer-stat="activity"],
[data-composer-stat="usage"] {
  display: none !important;
}

.ivory-leaves-tower-plaque {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: flex-start;
  width: 100%;
  padding: 6px 8px 4px 10px;
  border: none;
  border-radius: var(--ivory-radius);
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
  box-sizing: border-box;
  transition: background-color 120ms ease;
}

.ivory-leaves-tower-plaque:hover {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-tower-plaque-collapsed {
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 40px;
  padding: 6px 2px 4px;
}

.ivory-leaves-tower-svg {
  display: block;
  width: 36px;
  height: 86px;
  image-rendering: pixelated;
  overflow: visible;
  flex-shrink: 0;
}

.ivory-leaves-tower-caption {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink-muted);
  font-family: var(--ivory-font-sans);
  font-size: 11px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.ivory-leaves-tower-plaque:hover .ivory-leaves-tower-caption {
  background: var(--ivory-surface-hover);
  border-color: var(--ivory-line);
}

.ivory-leaves-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-desk);
  padding: 8px;
}

.ivory-leaves-list-heading {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
  padding: 4px 6px 2px;
}

.ivory-leaves-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border-radius: calc(var(--ivory-radius) - 2px);
  border: 1px solid transparent;
  background: transparent;
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.ivory-leaves-list-item:hover {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-list-item[data-selected="true"] {
  background: var(--ivory-paper);
  border-color: var(--ivory-line-strong);
  font-weight: 600;
}

.ivory-leaves-list-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.ivory-leaves-footer-count {
  font-size: 11px;
  font-weight: 600;
  color: var(--ivory-ink-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ivory-leaves-backdrop {
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  background: rgba(28, 25, 23, 0.28);
}

.ivory-leaves-drawer {
  width: min(740px, calc(100vw - 24px));
  height: 100%;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--ivory-paper);
  color: var(--ivory-ink);
  border-left: 1px solid var(--ivory-line-strong);
  box-shadow: -12px 0 36px rgba(28, 25, 23, 0.16);
  font-family: var(--ivory-font-sans);
  box-sizing: border-box;
  overflow: hidden;
}

.ivory-leaves-grid {
  display: grid;
  grid-template-columns: 196px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 640px) {
  .ivory-leaves-grid {
    grid-template-columns: 1fr;
  }
}

.ivory-leaves-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 12px;
  border-bottom: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
}

.ivory-leaves-title {
  margin: 0;
  font-family: var(--ivory-font-serif);
  font-size: 17px;
  font-weight: 600;
  color: var(--ivory-ink);
  line-height: 1.25;
}

.ivory-leaves-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-header-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.ivory-leaves-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 14px 18px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ivory-leaves-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-svg-card {
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-desk);
  padding: 10px 8px 8px;
}

.ivory-leaves-svg {
  display: block;
  width: 130px;
  max-width: 100%;
  max-height: 410px;
  height: auto;
  margin: 0 auto;
}

.ivory-leaf-node {
  cursor: pointer;
  outline: none;
}

.ivory-leaf-node:hover .ivory-leaf-blade,
.ivory-leaf-node:focus-visible .ivory-leaf-blade {
  stroke: var(--ivory-ink);
  stroke-width: 1.6;
}

.ivory-leaf-node:focus-visible .ivory-spine-ring {
  stroke: var(--ivory-ink);
  stroke-width: 2;
}

.ivory-leaves-inspector {
  border: 1px solid var(--ivory-line);
  border-radius: var(--ivory-radius);
  background: var(--ivory-paper);
  padding: 14px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ivory-leaves-inspector-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.ivory-leaves-inspector-name {
  font-family: var(--ivory-font-serif);
  font-size: 15px;
  font-weight: 600;
  color: var(--ivory-ink);
}

.ivory-leaves-inspector-group {
  font-size: 11px;
  color: var(--ivory-ink-muted);
  margin-top: 2px;
}

.ivory-leaves-inspector-desc {
  margin: -2px 0 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--ivory-ink);
}

.ivory-leaves-inspector-summary {
  margin: -4px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: var(--ivory-ink-muted);
}

.ivory-leaf-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
  white-space: nowrap;
}

.ivory-leaf-badge[data-status="healthy"] {
  border-color: var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
}

.ivory-leaf-badge[data-status="degraded"] {
  border-color: var(--ivory-amber);
  background: var(--ivory-amber-soft);
  color: var(--ivory-amber);
}

.ivory-leaf-badge[data-status="fault"] {
  border-color: var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
}

.ivory-leaf-badge[data-status="silent"] {
  border-color: var(--ivory-silent);
  background: var(--ivory-silent-soft);
  color: var(--ivory-silent);
}

.ivory-leaf-badge[data-status="paused"] {
  border-color: var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink-muted);
}

.ivory-leaves-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.ivory-leaves-meta-cell {
  padding: 7px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
}

.ivory-leaves-meta-label {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-meta-value {
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ivory-ink);
  word-break: break-word;
}

.ivory-leaves-error-box {
  padding: 8px 10px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-amber);
  background: var(--ivory-amber-soft);
  color: var(--ivory-amber);
  font-size: 12px;
  line-height: 1.4;
}

.ivory-leaves-error-box[data-severity="fault"] {
  border-color: var(--ivory-correction);
  background: var(--ivory-correction-soft);
  color: var(--ivory-correction);
}

.ivory-leaves-control-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ivory-leaves-segmented {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ivory-leaves-seg-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: var(--ivory-radius);
  border: 1px solid var(--ivory-line-strong);
  background: var(--ivory-desk);
  color: var(--ivory-ink);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.ivory-leaves-seg-btn:hover:not(:disabled) {
  background: var(--ivory-surface-hover);
}

.ivory-leaves-seg-btn[data-active="true"] {
  background: var(--ivory-ink);
  color: var(--ivory-paper);
  border-color: var(--ivory-ink);
}

.ivory-leaves-seg-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ivory-leaves-inspector-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.ivory-leaves-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 18px;
  border-top: 1px solid var(--ivory-line);
  background: var(--ivory-desk);
  font-size: 12px;
  color: var(--ivory-ink-muted);
}

.ivory-leaves-update-status {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ivory-leaves-update-status[data-status="error"] {
  color: var(--ivory-correction);
}

.ivory-leaves-update-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--ivory-verified);
  background: var(--ivory-verified-soft);
  color: var(--ivory-verified);
  font-family: var(--ivory-font-sans);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 120ms ease;
}

.ivory-leaves-update-pill:hover:not(:disabled) {
  opacity: 0.88;
}
`.trim()
}
