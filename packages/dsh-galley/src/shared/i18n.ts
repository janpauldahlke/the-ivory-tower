/**
 * Lightweight, dependency-free localization dictionary for `dsh-galley`.
 *
 * Architectural Decision (M3.2):
 * - `dsh-galley` is an English-first, domain-neutral typesetting & co-authoring
 *   workbench (`DEFAULT_LOCALE = 'en'`).
 * - All workbench UI chrome, preflight messages, and default print labels use
 *   English (`en`).
 * - German (`de`) is stubbed alongside `en` so companion leaf bundles (e.g.
 *   `dsh-galley-didaktik` setting `locale: 'de'` on German templates) can emit
 *   authentic German print labels (`Aufgabe 1`, `Tipp`, `Achtung`, `Klasse:`)
 *   and future host/user locale selection can switch UI strings without any
 *   refactor.
 */

export type GalleyLocale = 'en' | 'de'

export const DEFAULT_LOCALE: GalleyLocale = 'en'

export interface GalleyPrintStrings {
  typstLang: string
  headerEyebrow: string
  groupPrefix: string
  namePrefix: string
  taskPrefix: string
  /** Prefix before a citation when `provenance.mode === 'adapted'`. */
  adaptedCitationPrefix: string
  defaultColophon: string
  euAiReviewedColophon: string
  euAiDraftColophon: string
  calloutLabels: {
    info: string
    hint: string
    warning: string
  }
}

export interface GalleyPreflightStrings {
  staleMissingOrigin: (blockId: string, originId: string) => string
  staleChangedOrigin: (blockId: string, originId: string) => string
  unansweredTask: (blockId: string) => string
  pageOverflow: (sheetTitle: string, target: number | string, overflow: number) => string
  sourceLineWrap: (blockId: string, lineNum: number, charLen: number) => string
  unknownHeaderFields: (blockId: string, keys: string[]) => string
  emptyHeaderTitle: (blockId: string) => string
  preflightInternal: (checkId: string, errorMessage: string) => string
}

export interface GalleyUiStrings {
  packet: string
  packets: string
  sheet: string
  sheets: string
  addSheet: string
  proof: string
  blocks: string
  structure: string
  addBlock: string
  noBlocksYet: string
  template: string
  saveAsTemplate: string
  overflowOverTarget: (lines: number, targetPages: number) => string
  overflowGeneric: (lines: number) => string
  overflowHint: string
  zoomFit: string
  zoomOut: string
  zoomIn: string
  portrait: string
  landscape: string
  targetLabel: string
  targetUnbounded: string
  pageUnit: (n: number) => string
  exportBtn: string
  footerLabel: string
  undoTitle: string
  redoTitle: string
  reviewLocked: string
  autoUnlocked: string
  reviewTooltip: string
  autoTooltip: string
  accept: string
  acceptAndPdf: string
  acceptAll: (n: number) => string
  acceptAllAndPdf: string
  revert: string
  editBlock: string
  closeOverlay: string
  clickToEditPaper: string
  proposalBadge: string
  openNoteBadge: string
  renameSheet: string
  removeSheet: string
  renamePacketHint: string
  preflightLabel: (n: number) => string
  detailsLabel: string
  hideLabel: string
  openFolder: string
  downloadFile: string
}

export interface GalleyLocaleBundle {
  print: GalleyPrintStrings
  preflight: GalleyPreflightStrings
  ui: GalleyUiStrings
}

export const GALLEY_I18N: Record<GalleyLocale, GalleyLocaleBundle> = {
  en: {
    print: {
      typstLang: 'en',
      headerEyebrow: 'DOCUMENT',
      groupPrefix: 'Group: ',
      namePrefix: 'Name: ',
      taskPrefix: 'Task',
      adaptedCitationPrefix: 'Adapted from: ',
      defaultColophon: 'Typeset with dsh-galley',
      euAiReviewedColophon: 'AI-assisted & expert-reviewed',
      euAiDraftColophon: 'AI-assisted draft — pending educator review',
      calloutLabels: {
        info: 'Info',
        hint: 'Hint',
        warning: 'Warning',
      },
    },
    preflight: {
      staleMissingOrigin: (id, origin) => `Block ${id} references removed block ${origin}`,
      staleChangedOrigin: (id, origin) => `Block ${id} is stale (origin ${origin} changed)`,
      unansweredTask: (id) => `Task ${id} has no linked answer (dependsOn) on a follow-up sheet`,
      pageOverflow: (title, target, overflow) =>
        `Sheet "${title}" exceeds target (${target}p) by +${overflow} lines`,
      sourceLineWrap: (id, line, len) =>
        `Source text ${id}: line ${line} (${len} chars) may soft-wrap and shift marginal line numbers`,
      unknownHeaderFields: (id, keys) =>
        `Header ${id} ignored unsupported field(s): ${keys.join(', ')} (supported: title, subtitle, subject/fach, meta/klasse, date/datum, name)`,
      emptyHeaderTitle: (id) => `Header ${id} has an empty title (set fields.title)`,
      preflightInternal: (checkId, err) => `Preflight check "${checkId}" failed internally: ${err}`,
    },
    ui: {
      packet: 'Packet',
      packets: 'Packets',
      sheet: 'Sheet',
      sheets: 'Sheets',
      addSheet: '+ Sheet',
      proof: 'Galley Proof',
      blocks: 'Blocks',
      structure: 'Outline',
      addBlock: '+ Add Block',
      noBlocksYet: 'No blocks on this sheet yet — click "+ Add Block" to start.',
      template: 'Template',
      saveAsTemplate: '★ Save as Template',
      overflowOverTarget: (lines, tp) => `+${lines} lines over ${tp} ${tp === 1 ? 'page' : 'pages'}`,
      overflowGeneric: (lines) => `+${lines} lines overflow`,
      overflowHint: 'Trim text or raise target pages',
      zoomFit: 'Fit',
      zoomOut: '−',
      zoomIn: '+',
      portrait: 'Portrait',
      landscape: 'Landscape',
      targetLabel: 'Target',
      targetUnbounded: 'Auto',
      pageUnit: (n) => (n === 1 ? '1 page' : `${n} pages`),
      exportBtn: 'Export',
      footerLabel: 'Footer',
      undoTitle: 'Undo',
      redoTitle: 'Redo',
      reviewLocked: '🔒 Review',
      autoUnlocked: '🔓 Auto',
      reviewTooltip: 'Review mode: every agent edit is staged as a diff proposal',
      autoTooltip: 'Auto mode: agent edits its own blocks directly (human blocks still propose)',
      accept: '✓ Accept',
      acceptAndPdf: '✓ Accept & PDF',
      acceptAll: (n) => `✓ Accept All (${n})`,
      acceptAllAndPdf: '✓ Accept All & PDF',
      revert: '✕ Revert',
      editBlock: 'Edit',
      closeOverlay: 'Done',
      clickToEditPaper: 'Click directly on text to edit',
      proposalBadge: 'Proposal',
      openNoteBadge: 'Note',
      renameSheet: 'Rename sheet',
      removeSheet: 'Remove sheet',
      renamePacketHint: 'Click to rename document',
      preflightLabel: (n) => `Preflight (${n})`,
      detailsLabel: 'Details',
      hideLabel: 'Hide',
      openFolder: 'Open Folder',
      downloadFile: 'Download',
    },
  },
  // Stubbed German bundle (used for `locale: 'de'` print labels on German domain templates;
  // UI strings reserved until host/user locale wiring is finalized).
  de: {
    print: {
      typstLang: 'de',
      headerEyebrow: 'TITEL',
      groupPrefix: 'Klasse: ',
      namePrefix: 'Name: ',
      taskPrefix: 'Aufgabe',
      adaptedCitationPrefix: 'Vereinfacht nach: ',
      defaultColophon: 'Gesetzt mit dsh-galley',
      euAiReviewedColophon: 'KI-gestützt erstellt & fachlich geprüft',
      euAiDraftColophon: 'KI-Entwurf – fachliche Prüfung ausstehend',
      calloutLabels: {
        info: 'Info',
        hint: 'Tipp',
        warning: 'Achtung',
      },
    },
    preflight: {
      staleMissingOrigin: (id, origin) => `Block ${id} verweist auf entfernten Block ${origin}`,
      staleChangedOrigin: (id, origin) => `Block ${id} ist veraltet (Ursprung ${origin} wurde geändert)`,
      unansweredTask: (id) => `Aufgabe ${id} hat noch keine verknüpfte Lösung (dependsOn) auf einem Folgebogen`,
      pageOverflow: (title, target, overflow) =>
        `Bogen "${title}" überschreitet Ziel (${target} S.) um +${overflow} Zeilen`,
      sourceLineWrap: (id, line, len) =>
        `Quellentext ${id}: Zeile ${line} (${len} Zeichen) bricht ggf. um und verschiebt nachfolgende Randzeilennummern`,
      unknownHeaderFields: (id, keys) =>
        `Kopfbereich ${id} ignoriert unbekannte Felder: ${keys.join(', ')} (unterstützt: title/titel, subtitle/untertitel, subject/fach, meta/klasse, date/datum, name)`,
      emptyHeaderTitle: (id) => `Kopfbereich ${id} hat keinen Titel (fields.title / fields.titel setzen)`,
      preflightInternal: (checkId, err) => `Vorabprüfung "${checkId}" intern fehlgeschlagen: ${err}`,
    },
    ui: {
      packet: 'Mappe',
      packets: 'Mappen',
      sheet: 'Bogen',
      sheets: 'Bögen',
      addSheet: '+ Bogen',
      proof: 'Fahnenabzug',
      blocks: 'Blöcke',
      structure: 'Gliederung',
      addBlock: '+ Block',
      noBlocksYet: 'Noch keine Blöcke auf diesem Bogen — über „+ Block“ starten.',
      template: 'Vorlage',
      saveAsTemplate: '★ Als Vorlage speichern',
      overflowOverTarget: (lines, tp) => `+${lines} Zeilen über ${tp} ${tp === 1 ? 'Seite' : 'Seiten'}`,
      overflowGeneric: (lines) => `+${lines} Zeilen Überlauf`,
      overflowHint: 'Text kürzen oder Zielseiten erhöhen',
      zoomFit: 'Einpassen',
      zoomOut: '−',
      zoomIn: '+',
      portrait: 'Hochformat',
      landscape: 'Querformat',
      targetLabel: 'Ziel',
      targetUnbounded: 'Frei',
      pageUnit: (n) => (n === 1 ? '1 Seite' : `${n} Seiten`),
      exportBtn: 'Exportieren',
      footerLabel: 'Fußzeile',
      undoTitle: 'Rückgängig',
      redoTitle: 'Wiederherstellen',
      reviewLocked: '🔒 Prüfen',
      autoUnlocked: '🔓 Auto',
      reviewTooltip: 'Prüfmodus aktiv: jede KI-Änderung wird als Vorschlag vorgelegt',
      autoTooltip: 'Auto-Modus: KI bearbeitet eigene Blöcke direkt (eigene Blöcke bleiben geschützt)',
      accept: '✓ Übernehmen',
      acceptAndPdf: '✓ Übernehmen & PDF',
      acceptAll: (n) => `✓ Alle übernehmen (${n})`,
      acceptAllAndPdf: '✓ Alle & PDF',
      revert: '✕ Verwerfen',
      editBlock: 'Bearbeiten',
      closeOverlay: 'Fertig',
      clickToEditPaper: 'Direkt auf den Text klicken zum Bearbeiten',
      proposalBadge: 'Vorschlag',
      openNoteBadge: 'Notiz',
      renameSheet: 'Bogen umbenennen',
      removeSheet: 'Bogen entfernen',
      renamePacketHint: 'Klicken zum Umbenennen',
      preflightLabel: (n) => `Prüfung (${n})`,
      detailsLabel: 'Details',
      hideLabel: 'Ausblenden',
      openFolder: 'Ordner öffnen',
      downloadFile: 'Herunterladen',
    },
  },
}

/** Format a provenance citation line (adapted vs verbatim attribution). */
export function formatProvenanceCitation(
  provenance: { citation?: string; locator?: string; mode?: 'verbatim' | 'adapted' },
  locale?: GalleyLocale | string | null,
): string | null {
  if (!provenance.citation) return null
  const attr = provenance.locator
    ? `${provenance.citation}, ${provenance.locator}`
    : provenance.citation
  if (provenance.mode === 'adapted') {
    return `${getGalleyStrings(locale).print.adaptedCitationPrefix}${attr}`
  }
  return `— ${attr}`
}

export function getGalleyStrings(locale?: GalleyLocale | string | null): GalleyLocaleBundle {
  if (locale === 'de') return GALLEY_I18N.de
  return GALLEY_I18N.en
}

export type ColophonPresetId = 'eu-ai-reviewed' | 'eu-ai-draft'

/**
 * Normalize raw `colophon` input (coercing `"True"`/`"False"` stringified booleans
 * and canonicalizing `"reviewed"`/`"draft"` preset aliases).
 */
export function normalizeColophonInput(
  raw: unknown,
): { ok: true; value: boolean | string | undefined } | { ok: false } {
  if (raw === undefined) return { ok: true, value: undefined }
  if (raw === null || raw === false) return { ok: true, value: false }
  if (raw === true) return { ok: true, value: true }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return { ok: true, value: false }
    const lower = trimmed.toLowerCase()
    if (lower === 'true') return { ok: true, value: true }
    if (lower === 'false' || lower === 'off') return { ok: true, value: false }
    if (lower === 'reviewed' || lower === 'eu-ai-reviewed') return { ok: true, value: 'eu-ai-reviewed' }
    if (lower === 'draft' || lower === 'eu-ai-draft') return { ok: true, value: 'eu-ai-draft' }
    return { ok: true, value: trimmed }
  }
  return { ok: false }
}

/** Resolve opt-in `colophon` (`boolean | string | undefined`) into printable text or `null` when disabled. */
export function resolveColophonText(
  colophon: boolean | string | null | undefined,
  locale?: GalleyLocale | string | null,
): string | null {
  if (colophon === undefined || colophon === null || colophon === false) return null
  const p = getGalleyStrings(locale).print
  if (colophon === true) return p.defaultColophon
  if (typeof colophon === 'string') {
    const trimmed = colophon.trim()
    if (!trimmed) return null
    const lower = trimmed.toLowerCase()
    if (lower === 'false' || lower === 'off') return null
    if (lower === 'true') return p.defaultColophon
    if (lower === 'reviewed' || lower === 'eu-ai-reviewed') return p.euAiReviewedColophon
    if (lower === 'draft' || lower === 'eu-ai-draft') return p.euAiDraftColophon
    return trimmed
  }
  return null
}
