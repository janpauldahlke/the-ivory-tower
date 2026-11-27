/**
 * Complete EN + DE UI strings with 100% key parity.
 */

export type LocaleCode = 'en' | 'de'

export interface PlatesUiStrings {
  readonly tabLabel: string
  readonly tabDescription: string
  readonly shelfLabel: string
  readonly stageToDocument: string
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
