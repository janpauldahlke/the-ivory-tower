/**
 * `dsh-echo` — Lexical Anchor Extraction, Zero-PII Gate & Course Slug Normalization.
 *
 * Pure deterministic functions (zero external dependencies, zero I/O).
 */
import { basename } from 'node:path'

const STUDIO_ID_RE = /\b(?:src|pas|plt|pkt)-[a-z0-9]{4,}\b/gi

// High-frequency DE/EN stopwords + Studio-chrome stopwords that must NEVER act as semantic anchors
const STOPWORDS = new Set([
  // German function words
  'aber', 'alle', 'allem', 'allen', 'aller', 'alles', 'als', 'also', 'am', 'an', 'ander',
  'andere', 'anderem', 'anderen', 'anderer', 'anderes', 'auch', 'auf', 'aus', 'bei', 'bin',
  'bis', 'bist', 'bitte', 'da', 'damit', 'dann', 'das', 'dass', 'daß', 'dazu', 'dein', 'deine',
  'dem', 'den', 'denn', 'der', 'deren', 'des', 'dessen', 'dich', 'die', 'dies', 'diese',
  'diesem', 'diesen', 'dieser', 'dieses', 'dir', 'doch', 'dort', 'durch', 'ein', 'eine',
  'einem', 'einen', 'einer', 'eines', 'er', 'es', 'etwas', 'euch', 'euer', 'eure', 'für',
  'fuer', 'ganz', 'gegen', 'gern', 'gerne', 'gibt', 'gut', 'habe', 'haben', 'hat', 'hatte',
  'hier', 'hin', 'hinter', 'ich', 'ihm', 'ihn', 'ihnen', 'ihr', 'ihre', 'im', 'immer', 'in',
  'ins', 'ist', 'jede', 'jedem', 'jeden', 'jeder', 'jedes', 'jetzt', 'kann', 'kein', 'keine',
  'keinem', 'keinen', 'keiner', 'können', 'koennen', 'kurz', 'mal', 'man', 'mehr', 'mein',
  'meine', 'mich', 'mir', 'mit', 'muss', 'müssen', 'muessen', 'nach', 'nicht', 'nichts',
  'noch', 'nun', 'nur', 'oder', 'ohne', 'sehr', 'sein', 'seine', 'seinem', 'seinen', 'seiner',
  'sich', 'sie', 'sind', 'so', 'soll', 'sollen', 'sondern', 'sonst', 'über', 'ueber', 'um',
  'und', 'uns', 'unser', 'unsere', 'unter', 'viel', 'vom', 'von', 'vor', 'wann', 'war',
  'waren', 'warum', 'was', 'weil', 'weiter', 'welche', 'welchem', 'welchen', 'welcher',
  'welches', 'wenn', 'wer', 'werde', 'werden', 'wie', 'wieder', 'will', 'wir', 'wird',
  'wirst', 'wo', 'wollen', 'wollte', 'würde', 'wuerde', 'zu', 'zum', 'zur', 'zwar', 'zwischen',
  // English function words
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'and', 'any', 'are', 'because',
  'been', 'before', 'being', 'below', 'between', 'both', 'but', 'can', 'could', 'did', 'does',
  'doing', 'done', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'get', 'give',
  'good', 'had', 'has', 'have', 'having', 'her', 'here', 'hers', 'herself', 'him', 'himself',
  'his', 'how', 'into', 'its', 'itself', 'just', 'keep', 'like', 'make', 'many', 'may', 'more',
  'most', 'much', 'must', 'need', 'nor', 'not', 'now', 'off', 'once', 'only', 'other', 'our',
  'ours', 'out', 'over', 'own', 'please', 'same', 'should', 'some', 'such', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'then', 'there', 'these', 'they', 'this', 'those',
  'through', 'too', 'under', 'until', 'very', 'want', 'was', 'were', 'what', 'when', 'where',
  'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours',
  // Studio-chrome stopwords (too generic to distinguish topics)
  'arbeitsblatt', 'arbeitsblaetter', 'arbeitsblätter', 'seite', 'seiten', 'bogen', 'blatt',
  'tabelle', 'block', 'bloecke', 'blöcke', 'aufgabe', 'aufgaben', 'loesung', 'loesungen',
  'lösung', 'lösungen', 'pdf', 'docx', 'mach', 'mache', 'erstelle', 'erstell', 'schreib',
  'schreibe', 'baue', 'bauen', 'neue', 'neues', 'neuer', 'naechste', 'nächste', 'nächstes',
  'worksheet', 'sheet', 'sheets', 'page', 'pages', 'task', 'tasks', 'block', 'blocks',
  'create', 'write', 'build', 'generate', 'export', 'document', 'file', 'galley', 'studio',
])

const EMAIL_RE = /(?:^|[\s(<\[,;:])[A-Z0-9ÄÖÜäöüß._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i
const SECRET_TOKEN_RE =
  /(?:\b(?:sk-[A-Za-z0-9_-]{12,}|sk_live_[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|[Bb]earer\s+[A-Za-z0-9._+/=-]{16,})|-----BEGIN [A-Z ]*PRIVATE KEY-----)/
const PHONE_RE =
  /(?:(?:\+49|0049|\+\d{1,3})[\s./-]?(?:\(0\)[\s./-]?)?\d{2,5}[\s./-]?\d{3,10}|\b0[1-9]\d{1,3}[\s/-]\d{5,10})\b/
// Student grade / personal evaluation patterns (zero student PII law).
// Intentionally case-sensitive on proper names so generic rubric rules like
// "Schüler erhalten 2 Punkte pro Teilaufgabe" are NOT falsely rejected.
const STUDENT_GRADE_RE =
  /(?:\b(?:[Ss]chüler(?:in)?|[Ss]tudent(?:in)?)\s+[A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?\s*(?:[:\-–]|\b(?:hat|bekommt|erhält|got)\b)?\s*(?:[Nn]ote\s*[1-6]|[Gg]rade\s*[A-F][+-]?|\d{1,2}\s*[Pp]unkte)|\b[A-ZÄÖÜ][a-zäöüß]+\s+[A-ZÄÖÜ][a-zäöüß]+\s*(?:[:\-–]\s*(?:[Nn]ote\s*[1-6]|[Gg]rade\s*[A-F][+-]?)|\bhat\s+(?:[Nn]ote\s*[1-6]|\d{1,2}\s*[Pp]unkte)))/

export interface PiiCheckResult {
  readonly ok: boolean
  readonly reason?: string
}

export function checkZeroPiiAndSecrets(text: string): PiiCheckResult {
  const sample = text.length > 2048 ? text.slice(0, 2048) : text
  if (EMAIL_RE.test(sample)) {
    return { ok: false, reason: 'Email address detected (zero-PII policy)' }
  }
  if (SECRET_TOKEN_RE.test(sample)) {
    return { ok: false, reason: 'API key or bearer token detected (zero-secrets policy)' }
  }
  if (PHONE_RE.test(sample)) {
    return { ok: false, reason: 'Phone number detected (zero-PII policy)' }
  }
  if (STUDENT_GRADE_RE.test(sample)) {
    return { ok: false, reason: 'Student grade / personal data detected (zero-student-PII policy)' }
  }
  return { ok: true }
}

/**
 * Rule #1 Affirmative Craft Guard:
 * Rejects raw crash/error stack traces or negative scar dumps.
 */
const ERROR_SCAR_RE =
  /(?:\b(?:TypeError|ReferenceError|SyntaxError|RangeError|ENOENT|EACCES|ECONNREFUSED|EPERM|SQLITE_ERROR|ERR_INVALID\w*|stack trace|UnhandledPromiseRejection|typst compile error)\b|\bat\s+\S+\s+\([^)]+:\d+:\d+\))/i

export function isNegativeErrorScar(text: string): boolean {
  return ERROR_SCAR_RE.test(text)
}

export function extractExactStudioIds(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(STUDIO_ID_RE)) {
    out.add(m[0].toLowerCase())
  }
  return Array.from(out).sort()
}

export function extractAnchors(text: string): string[] {
  if (!text || !text.trim()) return []
  const lowered = text.toLowerCase()
  const anchors = new Set<string>()

  // 1. Always keep canonical Studio IDs intact
  for (const id of extractExactStudioIds(lowered)) {
    anchors.add(id)
  }

  // 2. Extract word tokens preserving German umlauts & compounds
  const rawTokens = lowered.match(/[a-z0-9äöüß]+(?:[_-][a-z0-9äöüß]+)*/g) ?? []
  for (const tok of rawTokens) {
    if (tok.length >= 3 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok)) {
      anchors.add(tok)
    }
    // Also split snake_case / kebab-case compounds into parts
    if (tok.includes('_') || tok.includes('-')) {
      for (const part of tok.split(/[_-]+/)) {
        if (part.length >= 3 && !STOPWORDS.has(part) && !/^\d+$/.test(part)) {
          anchors.add(part)
        }
      }
    }
  }

  return Array.from(anchors).sort()
}

export function sanitizeCourseSlug(raw: string | undefined): string {
  if (!raw || !raw.trim()) return 'default'
  const trimmed = raw.trim().replace(/[\\/]+$/, '')
  const base = trimmed.includes('/') || trimmed.includes('\\') ? basename(trimmed) : trimmed
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9äöüß._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'default'
}

export function buildFtsQuery(anchors: readonly string[]): string | null {
  if (anchors.length === 0) return null
  // Quote each token safely for SQLite FTS5 OR-union matching
  const safe = anchors
    .map((a) => a.replace(/"/g, '').trim())
    .filter((a) => a.length >= 2)
    .slice(0, 32)
  if (safe.length === 0) return null
  return safe.map((a) => `"${a}"`).join(' OR ')
}
