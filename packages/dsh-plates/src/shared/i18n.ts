/**
 * Complete EN + DE UI strings with 100% key parity.
 */

export type LocaleCode = 'en' | 'de'

export interface PlatesUiStrings {
  readonly tabLabel: string
  readonly tabDescription: string
  readonly shelfLabel: string
  readonly stageToDocument: string
  readonly insertIntoDocument: string
  readonly syncAsset: string
  readonly insertedNote: string
  readonly stagedNote: string
  readonly inThisDocument: string
  readonly courseLibrary: string
  readonly refInChat: string
  readonly copiedRefNote: string
  readonly zoomPlate: string
  readonly closeLightbox: string
  readonly exportSvg: string
  readonly deletePlate: string
  readonly cleanDrafts: string
  readonly refresh: string
  readonly mounted: string
  readonly draft: string
  readonly noPlates: string
  readonly noActivePacket: string
  readonly exportSaved: string
  readonly confirmDelete: string
  readonly kindTimeline: string
  readonly kindChart: string
  readonly kindFlow: string
  readonly kindExercise: string
}

const EN: PlatesUiStrings = {
  tabLabel: 'Plates',
  tabDescription: 'Preview, stage into Galley, or export deterministic SVG vector plates.',
  shelfLabel: 'Plates & Figures',
  stageToDocument: 'Stage to Document',
  insertIntoDocument: 'Insert into document',
  syncAsset: '↻ Sync asset',
  insertedNote: 'Inserted into document ({assetId})',
  stagedNote: 'Updated staged asset ({assetId})',
  inThisDocument: '📌 In This Document ({count})',
  courseLibrary: '🗂️ Course Library & Drafts ({count})',
  refInChat: 'Reference in chat',
  copiedRefNote: 'Copied reference to clipboard',
  zoomPlate: 'Inspect full size',
  closeLightbox: 'Close',
  exportSvg: 'Export .svg',
  deletePlate: 'Delete',
  cleanDrafts: 'Clean drafts',
  refresh: 'Refresh',
  mounted: 'Mounted',
  draft: 'Draft',
  noPlates: 'No plates yet. Ask the agent to render a timeline, chart, flow, or exercise plate.',
  noActivePacket: 'No active Galley packet',
  exportSaved: 'Saved to plates-exports/',
  confirmDelete: 'Delete this plate?',
  kindTimeline: 'Timeline',
  kindChart: 'Chart',
  kindFlow: 'Flow',
  kindExercise: 'Exercise',
}

const DE: PlatesUiStrings = {
  tabLabel: 'Bildtafeln',
  tabDescription: 'Vektor-Bildtafeln prüfen, ins Galley-Dokument einbinden oder als SVG exportieren.',
  shelfLabel: 'Bildtafeln & Grafiken',
  stageToDocument: 'Ins Dokument stellen',
  insertIntoDocument: 'In Mappe einfügen',
  syncAsset: '↻ Grafik aktualisieren',
  insertedNote: 'In Dokument eingefügt ({assetId})',
  stagedNote: 'Eingebundene Grafik aktualisiert ({assetId})',
  inThisDocument: '📌 In diesem Dokument ({count})',
  courseLibrary: '🗂️ Kursbibliothek & Entwürfe ({count})',
  refInChat: 'Im Chat referenzieren',
  copiedRefNote: 'Referenz in Zwischenablage kopiert',
  zoomPlate: 'Vollbild öffnen',
  closeLightbox: 'Schließen',
  exportSvg: 'Export .svg',
  deletePlate: 'Löschen',
  cleanDrafts: 'Entwürfe bereinigen',
  refresh: 'Aktualisieren',
  mounted: 'Eingebunden',
  draft: 'Entwurf',
  noPlates: 'Noch keine Bildtafeln. Bitten Sie den Agenten um eine Zeitleiste, ein Diagramm, ein Schema oder eine Übungstafel.',
  noActivePacket: 'Kein aktives Galley-Paket',
  exportSaved: 'Gespeichert unter plates-exports/',
  confirmDelete: 'Diese Bildtafel löschen?',
  kindTimeline: 'Zeitleiste',
  kindChart: 'Diagramm',
  kindFlow: 'Schema',
  kindExercise: 'Übung',
}

export const PLATES_I18N: Readonly<Record<LocaleCode, PlatesUiStrings>> = {
  en: EN,
  de: DE,
}

export function platesUi(locale: LocaleCode = 'en'): PlatesUiStrings {
  return PLATES_I18N[locale] ?? EN
}
