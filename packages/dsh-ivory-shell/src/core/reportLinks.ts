/**
 * Pure, 100% browser-safe issue-reporting link builders (`Track C Tier 1`).
 *
 * CRITICAL: ZERO `node:*` imports so `StatusBar.tsx` can import this directly into `lib/client.js`
 * without pulling Node built-ins into the browser bundle.
 */

export const SUPPORT_EMAIL = 'support@the-ivory-tower.app' as const
export const GITHUB_NEW_ISSUE_URL =
  'https://github.com/janpauldahlke/the-ivory-tower/issues/new' as const
export const MAX_REPORT_LINK_CHARS = 1800

export interface ReportLinkInput {
  readonly title: string
  readonly summary: string
  readonly stepsToReproduce?: string
  readonly appVersion?: string
  readonly platform?: string
  readonly arch?: string
  readonly bundleName?: string
}

const REPORT_SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{8,}\b/g,
  /\bBearer\s+[A-Za-z0-9._\-+=/]{8,}/gi,
  /\b(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|serperApiKey)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
  /(?:^|[\s"'])(?:\.env|\.credentials\.ya?ml)(?:$|[\s"'])/gim,
  /(?:OPENAI|ANTHROPIC|DEEPSEEK|HF|HUGGINGFACE|AWS|GOOGLE|PAULINE|SERPER)[_A-Z0-9]*(?:KEY|TOKEN|SECRET)\s*[:=]\s*['"]?[^\s'",}{]+['"]?/gi,
]

/** JSON-quoted secret values: `"serperApiKey": "secret123"` → `"serperApiKey": "[REDACTED]"`. */
const REPORT_JSON_SECRET_VALUE_RE =
  /"(?:api[_-]?key|access[_-]?token|secret[_-]?key|auth[_-]?token|password|serperApiKey)"\s*:\s*"[^"]+"/gi

/**
 * Pure browser-safe secret scrubber mirroring `diagnostics.ts#redactSecrets` without Node imports.
 */
export function scrubReportText(raw: string): string {
  if (typeof raw !== 'string' || raw.length === 0) return ''
  let out = raw
  for (const pattern of REPORT_SECRET_PATTERNS) {
    out = out.replace(pattern, '[REDACTED]')
  }
  out = out.replace(REPORT_JSON_SECRET_VALUE_RE, (match) => {
    const colon = match.indexOf(':')
    if (colon < 0) return '"[REDACTED]"'
    return `${match.slice(0, colon + 1)} "[REDACTED]"`
  })
  return out
}

function sanitizeLine(raw: string | undefined): string {
  if (typeof raw !== 'string') return ''
  return scrubReportText(raw).replace(/\s+/g, ' ').trim()
}

function sanitizeBlock(raw: string | undefined): string {
  if (typeof raw !== 'string') return ''
  return scrubReportText(raw).trim()
}

function buildReportBody(input: ReportLinkInput): string {
  const version = sanitizeLine(input.appVersion) || 'unknown'
  const platform = sanitizeLine(input.platform)
  const arch = sanitizeLine(input.arch)
  const envLine = platform
    ? arch
      ? `${platform} (${arch})`
      : platform
    : arch
      ? `unknown (${arch})`
      : 'unknown'

  const summary = sanitizeBlock(input.summary)
  const steps = sanitizeBlock(input.stepsToReproduce)
  const bundleName = sanitizeLine(input.bundleName)

  const lines: string[] = [
    `Version: ${version}`,
    `Platform: ${envLine}`,
    '',
    '## Summary',
    summary || '(none)',
  ]

  if (steps) {
    lines.push('', '## Steps to reproduce', steps)
  }

  lines.push(
    '',
    bundleName
      ? `Local scrubbed diagnostics bundle saved under: _diagnostics/${bundleName}`
      : 'Local scrubbed diagnostics bundle saved under: _diagnostics/',
  )

  return lines.join('\n')
}

const TRUNCATION_SUFFIX = '\n\n... (truncated)'

/** Slice without splitting a UTF-16 surrogate pair (prevents encodeURIComponent URIError on emojis). */
function safeSliceUtf16(str: string, end: number): string {
  if (end <= 0) return ''
  if (end >= str.length) return str
  const last = str.charCodeAt(end - 1)
  if (last >= 0xd800 && last <= 0xdbff) {
    return str.slice(0, end - 1)
  }
  return str.slice(0, end)
}

function fitEncodedUrl(
  buildUrl: (title: string, body: string) => string,
  rawTitle: string,
  rawBody: string,
  maxChars: number,
): string {
  let title = safeSliceUtf16(rawTitle, 140).trim() || 'Issue report'
  const full = buildUrl(title, rawBody)
  if (full.length <= maxChars) return full

  // Ensure title itself leaves room for the URL skeleton + empty body.
  while (title.length > 1 && buildUrl(title, '').length > maxChars) {
    title = safeSliceUtf16(title, Math.max(1, Math.floor(title.length * 0.75))).trim()
  }
  if (buildUrl(title, '').length > maxChars) {
    return buildUrl('', '').slice(0, maxChars)
  }

  // Binary search the maximum prefix of `rawBody` that fits with `TRUNCATION_SUFFIX`.
  const suffixFits = buildUrl(title, TRUNCATION_SUFFIX).length <= maxChars
  const suffix = suffixFits ? TRUNCATION_SUFFIX : ''

  let lo = 0
  let hi = rawBody.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    const candidate = `${safeSliceUtf16(rawBody, mid).trimEnd()}${suffix}`
    if (buildUrl(title, candidate).length <= maxChars) {
      lo = mid
    } else {
      hi = mid - 1
    }
  }

  const truncatedBody = `${safeSliceUtf16(rawBody, lo).trimEnd()}${suffix}`
  const finalUrl = buildUrl(title, truncatedBody)
  return finalUrl.length <= maxChars ? finalUrl : buildUrl(title, '')
}

/**
 * Builds a pre-filled, secret-scrubbed GitHub new-issue URL strictly capped at `MAX_REPORT_LINK_CHARS`.
 */
export function buildGithubIssueUrl(input: ReportLinkInput): string {
  const title = sanitizeLine(input.title) || 'Issue report'
  const body = buildReportBody(input)
  return fitEncodedUrl(
    (t, b) => {
      const qs = new URLSearchParams({ title: t, body: b }).toString()
      return `${GITHUB_NEW_ISSUE_URL}?${qs}`
    },
    title,
    body,
    MAX_REPORT_LINK_CHARS,
  )
}

/**
 * Builds a plain-text, secret-scrubbed report ready to paste into webmail (Gmail/GMX/Web.de)
 * when a desktop user has no native mailto: client configured.
 */
export function buildPlainReportText(input: ReportLinkInput): string {
  const title = sanitizeLine(input.title) || 'Issue report'
  const body = buildReportBody(input)
  return `To: ${SUPPORT_EMAIL}\nSubject: [Ivory Tower] ${title}\n\n${body}`
}

/**
 * Builds a pre-filled, secret-scrubbed `mailto:` support URL strictly capped at `MAX_REPORT_LINK_CHARS`.
 */
export function buildSupportMailtoUrl(input: ReportLinkInput): string {
  const title = sanitizeLine(input.title) || 'Issue report'
  const subject = `[Ivory Tower] ${title}`
  const body = buildReportBody(input)
  return fitEncodedUrl(
    (s, b) => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`,
    subject,
    body,
    MAX_REPORT_LINK_CHARS,
  )
}
