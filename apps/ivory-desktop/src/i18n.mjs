// Coherent EN/DE i18n dictionary for the Ivory Tower Electron desktop shell.
// Pure ESM with zero external dependencies (100% EN/DE key parity enforced by test/i18n.test.mjs).

export const DESKTOP_EN = Object.freeze({
  menuFile: 'File',
  menuEdit: 'Edit',
  menuView: 'View',
  menuHelp: 'Help',
  menuChangeKeys: 'Update Studio API Keys…',
  menuOpenCourses: 'Open Courses Folder',
  menuOpenData: 'Open Studio Data Folder',
  menuReload: 'Reload Studio',
  menuZoomPreset: 'Text & UI Size: {pct}%{suffix}',
  menuZoomReset: 'Default Size (100%)',
  menuZoomIn: 'Zoom In (+10%)',
  menuZoomOut: 'Zoom Out (-10%)',
  menuCheckUpdates: 'Check for Updates…',

  updateAvailableTitle: 'Update Available',
  updateAvailableMessage: 'A new version is available: v{current} → v{latest}',
  updateAvailableDefaultDetail: 'You can download the new version from GitHub.',
  updateOpenDownload: 'Open Download',
  updateLater: 'Later',
  updateCheckTitle: 'Check for Updates',
  updateUpToDateMessage: 'Ivory Tower v{current} is up to date.',
  updateErrorMessage: 'Unable to check for updates right now.',
  updateErrorDetail:
    'The release server could not be reached (offline or timed out). Please try again later.',
  okButton: 'OK',

  screenshotTitle: 'Issue Report — Window Screenshot',
  screenshotMessage: 'May Ivory Tower attach a screenshot of this window to the local report?',
  screenshotDetail:
    'Only this Ivory Tower window is captured (no other windows or screens) and saved locally in the report folder.',
  screenshotAttach: 'Attach Screenshot',
  screenshotSkip: 'Continue Without Screenshot',

  splashOpeningTitle: 'Opening Studio…',
  splashOpeningDetail: 'Starting local typesetting workbench & source archive.',
  splashPreparingTitle: 'Preparing Studio…',
  splashPreparingDetail: 'Checking workspace & local tools.',
  splashUnstagedTitle: 'Runtime Not Staged',
  splashUnstagedDetail: 'Run desktop:stage before launching.',

  keyUpdateHeading: 'Update Studio API Keys',
  keyWelcomeHeading: 'Welcome to Ivory Tower',
  keyLead:
    'Your profile "{displayName}" ({assistantDisplayName} + automatic context compaction) is ready.',
  keyPrimaryLabel: 'Studio AI Key (Primary)',
  keyPrimaryKeepPlaceholder: 'Leave blank to keep existing key…',
  keySerperLabel: 'Optional: Web Search Key (Serper.dev — fast web discovery)',
  keySerperSavedPlaceholder: 'Already saved (leave blank to keep)',
  keySerperPlaceholder: 'Optional Serper API key…',
  keyShow: 'Show',
  keyHide: 'Hide',
  keySubmitUpdate: 'Save & Open Studio',
  keySubmitStart: 'Start Studio',
  keySkipUpdate: 'Cancel — return to Studio',
  keySkipStart: 'Skip (configure later)',
  keyCustomModelsHint:
    'Tip: Additional providers & custom APIs (OpenRouter, Ollama, OpenAI-compatible) can be added anytime inside Settings → Models.',
  keyCheckingConnection: 'Checking connection…',
  keyInvalidFallback: 'Invalid API key.',
  keyDialogInactive: 'No API key dialog is active.',
  keyMissingPrimary: 'Please enter your Studio AI key.',
  keyInvalidChars: 'Please enter a valid API key without spaces.',
  keyInvalidSerper: 'Invalid format for optional Serper key.',
  keyRejectedByServer: 'The server rejected this key (HTTP {status}). Please double-check it.',
  keyGatewayWarning: 'Gateway HTTP {status} — key was still saved locally.',
  keyGatewayOfflineWarning: 'Gateway currently offline ({reason}) — key was saved locally.',
})

export const DESKTOP_DE = Object.freeze({
  menuFile: 'Ablage',
  menuEdit: 'Bearbeiten',
  menuView: 'Ansicht',
  menuHelp: 'Hilfe',
  menuChangeKeys: 'Studio-Schlüssel ändern… (API Keys)',
  menuOpenCourses: 'Kurs-Ordner öffnen (Courses)',
  menuOpenData: 'Studio-Datenordner öffnen',
  menuReload: 'Studio neu laden',
  menuZoomPreset: 'Text- & UI-Größe: {pct}%{suffix}',
  menuZoomReset: 'Standardgröße (100%)',
  menuZoomIn: 'Vergrößern (+10%)',
  menuZoomOut: 'Verkleinern (-10%)',
  menuCheckUpdates: 'Nach Updates suchen…',

  updateAvailableTitle: 'Update verfügbar',
  updateAvailableMessage: 'Neue Version verfügbar: v{current} → v{latest}',
  updateAvailableDefaultDetail: 'Die neue Version kann auf GitHub heruntergeladen werden.',
  updateOpenDownload: 'Download öffnen',
  updateLater: 'Später',
  updateCheckTitle: 'Nach Updates suchen',
  updateUpToDateMessage: 'Ivory Tower v{current} ist aktuell.',
  updateErrorMessage: 'Update-Prüfung derzeit nicht möglich.',
  updateErrorDetail:
    'Der Release-Server konnte momentan nicht erreicht werden (offline oder Zeitüberschreitung). Bitte später erneut versuchen.',
  okButton: 'OK',

  screenshotTitle: 'Fehlerbericht — Bildschirmfoto',
  screenshotMessage:
    'Darf Ivory Tower ein aktuelles Foto dieses Programmfensters an den Bericht anhängen?',
  screenshotDetail:
    'Es wird ausschließlich dieses Ivory-Tower-Fenster erfasst (keine anderen Fenster oder Bildschirme) und lokal im Berichtspaket gespeichert.',
  screenshotAttach: 'Screenshot anhängen',
  screenshotSkip: 'Ohne Screenshot fortfahren',

  splashOpeningTitle: 'Studio wird geöffnet…',
  splashOpeningDetail: 'Lokale Setzerei & Quellenarchiv werden gestartet.',
  splashPreparingTitle: 'Studio wird vorbereitet…',
  splashPreparingDetail: 'Arbeitsumgebung & lokale Werkzeuge werden geprüft.',
  splashUnstagedTitle: 'Laufzeitumgebung nicht vorbereitet',
  splashUnstagedDetail: 'Bitte zuerst „desktop:stage“ ausführen.',

  keyUpdateHeading: 'Studio-Schlüssel aktualisieren',
  keyWelcomeHeading: 'Willkommen im Ivory Tower',
  keyLead:
    'Dein Profil „{displayName}“ ({assistantDisplayName} + automatische Kontext-Kompaktierung) ist fertig eingerichtet.',
  keyPrimaryLabel: 'Studio-KI-Schlüssel (Hauptschlüssel)',
  keyPrimaryKeepPlaceholder: 'Leer lassen, um bestehenden Schlüssel zu behalten…',
  keySerperLabel: 'Optional: Web-Suche Schlüssel (Serper.dev — für schnelle Quellen-Suche)',
  keySerperSavedPlaceholder: 'Bereits gespeichert (leer lassen zum Behalten)',
  keySerperPlaceholder: 'Optionaler Serper-Schlüssel…',
  keyShow: 'Zeigen',
  keyHide: 'Verbergen',
  keySubmitUpdate: 'Speichern & Studio öffnen',
  keySubmitStart: 'Studio starten',
  keySkipUpdate: 'Abbrechen — zurück zum Studio',
  keySkipStart: 'Überspringen (später eintragen)',
  keyCustomModelsHint:
    'Tipp: Eigene Anbieter & Zusatzmodelle (OpenRouter, Ollama, kompatible APIs) lassen sich jederzeit direkt im Studio unter Einstellungen → Modelle hinzufügen.',
  keyCheckingConnection: 'Prüfe Verbindung…',
  keyInvalidFallback: 'Ungültiger Schlüssel.',
  keyDialogInactive: 'Kein Schlüsseldialog aktiv.',
  keyMissingPrimary: 'Bitte gib deinen Studio-KI-Schlüssel ein.',
  keyInvalidChars: 'Bitte gib einen gültigen API-Schlüssel ohne Leerzeichen ein.',
  keyInvalidSerper: 'Ungültiges Format beim optionalen Serper-Schlüssel.',
  keyRejectedByServer:
    'Der Schlüssel wurde vom Server abgelehnt (HTTP {status}). Bitte kurz prüfen.',
  keyGatewayWarning: 'Gateway HTTP {status} — Schlüssel trotzdem gespeichert.',
  keyGatewayOfflineWarning:
    'Gateway momentan offline ({reason}) — Schlüssel wurde lokal gespeichert.',
})

export const DESKTOP_MESSAGES = Object.freeze({
  en: DESKTOP_EN,
  de: DESKTOP_DE,
})

/**
 * Resolve desktop shell locale (`'de' | 'en'`):
 * prefers explicit onboarding preset locale when set, else OS locale (`app.getLocale()`), defaulting to `'en'`.
 *
 * @param {string | null | undefined} explicitLocale
 * @param {string | null | undefined} osLocale
 * @returns {'en' | 'de'}
 */
export function resolveDesktopLocale(explicitLocale, osLocale) {
  const candidate =
    typeof explicitLocale === 'string' && explicitLocale.trim()
      ? explicitLocale.trim()
      : typeof osLocale === 'string' && osLocale.trim()
        ? osLocale.trim()
        : 'en'
  return candidate.toLowerCase().startsWith('de') ? 'de' : 'en'
}

/**
 * Translate a desktop shell message key with `{placeholder}` interpolation.
 *
 * @param {'en' | 'de'} locale
 * @param {keyof typeof DESKTOP_EN} key
 * @param {Record<string, string | number>} [vars]
 * @returns {string}
 */
export function tDesktop(locale, key, vars) {
  const dict = locale === 'de' ? DESKTOP_DE : DESKTOP_EN
  let out = dict[key] ?? DESKTOP_EN[key] ?? String(key)
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replaceAll(`{${k}}`, String(v))
    }
  }
  return out
}
