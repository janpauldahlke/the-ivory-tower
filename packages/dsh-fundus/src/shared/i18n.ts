/**
 * EN + DE UI strings with 100% key parity.
 */

export type LocaleCode = 'en' | 'de'

const STRINGS = {
  en: {
    tabTitle: 'Sources & Media',
    tabDescription: 'Search and inspect the local Fundus archive of passages, sources, and media.',
    sourcesLabel: 'Sources & Media',
    refresh: 'Refresh',
    searchPlaceholder: 'Search passages, sources, media…',
    filterAll: 'All',
    filterPassages: 'Passages',
    filterSources: 'Sources',
    filterMedia: 'Media',
    empty: 'No results yet. Ingest sources or clear the search box to browse recent entries.',
    copyId: 'Copy ID',
    stats: '{sources} sources · {passages} passages · {media} media',
    importBtn: '+ Import',
    importFilesLabel: 'Upload files',
    importPathPlaceholder: 'Local file or folder path…',
    importPathAction: 'Import Path',
    importedCount: 'Imported {count} file(s)',
    importFromWebMission: 'Import from Web Mission',
    unimportedMissionsHint: '{count} web mission(s) with pages ready to import',
    importedMissionCount: 'Imported {sources} source(s) from web mission(s)',
    insertIntoDoc: '+ Insert',
    insertedNotice: 'Inserted into document ({assetId})',
    refInChat: 'Reference in chat',
    chatUpload: 'Chat upload',
    closeLightbox: 'Close',
    scopeCourse: 'This course',
    scopeAll: 'All courses',
    sortNewest: 'Newest first',
    sortAlpha: 'Title A–Z',
  },
  de: {
    tabTitle: 'Quellen & Medien',
    tabDescription: 'Lokales Fundus-Archiv durchsuchen und Passagen, Quellen sowie Medien prüfen.',
    sourcesLabel: 'Quellen & Medien',
    refresh: 'Aktualisieren',
    searchPlaceholder: 'Passagen, Quellen, Medien suchen…',
    filterAll: 'Alle',
    filterPassages: 'Passagen',
    filterSources: 'Quellen',
    filterMedia: 'Medien',
    empty: 'Noch keine Treffer. Quellen einspielen oder Suchfeld leeren, um aktuelle Einträge zu sehen.',
    copyId: 'ID kopieren',
    stats: '{sources} Quellen · {passages} Passagen · {media} Medien',
    importBtn: '+ Import',
    importFilesLabel: 'Dateien wählen',
    importPathPlaceholder: 'Lokaler Datei- oder Ordnerpfad…',
    importPathAction: 'Pfad importieren',
    importedCount: '{count} Datei(en) importiert',
    importFromWebMission: 'Aus Web-Mission übernehmen',
    unimportedMissionsHint: '{count} Web-Mission(en) mit übernahmefähigen Seiten',
    importedMissionCount: '{sources} Quelle(n) aus Web-Mission(en) übernommen',
    insertIntoDoc: '+ Einfügen',
    insertedNotice: 'In Dokument eingefügt ({assetId})',
    refInChat: 'Im Chat referenzieren',
    chatUpload: 'Chat-Upload',
    closeLightbox: 'Schließen',
    scopeCourse: 'Dieser Kurs',
    scopeAll: 'Alle Kurse',
    sortNewest: 'Neueste zuerst',
    sortAlpha: 'Titel A–Z',
  },
} as const

export type FundusUiKey = keyof typeof STRINGS.en

export function t(locale: LocaleCode, key: FundusUiKey): string {
  return STRINGS[locale][key] ?? STRINGS.en[key]
}

export function formatStats(
  locale: LocaleCode,
  stats: { sources: number; passages: number; media: number },
): string {
  return t(locale, 'stats')
    .replace('{sources}', String(stats.sources))
    .replace('{passages}', String(stats.passages))
    .replace('{media}', String(stats.media))
}

export { STRINGS }
