/**
 * dsh-compaction-studio — domain-neutral, language-preserving editorial compaction prompt builder.
 */
import type {
  LanguagePolicy,
  ResolvedStudioCompactionConfig,
  StudioCompactionConfig,
} from '../shared/types.ts'
import { resolveStudioConfig } from './config.ts'

export const SECTION_HEADINGS = Object.freeze([
  '## Editorial & Authoring Goal',
  '## Active Workbenches & Unit Spine',
  '## Vetted Sources, Quotes & Media',
  '## Craft, Didactic & House-Style Constraints',
  '## Open Reviews & Diagnostics',
  '## Pending Work',
  '## Next Step',
] as const)

export const LANGUAGE_RULE_LINES: Readonly<Record<LanguagePolicy, string>> = Object.freeze({
  'preserve-conversation':
    'Write bullet content in the dominant human language used by the user in the conversation (for example, German if the user writes in German, English if in English); preserve original-language source quotes verbatim.',
  en: 'Write concise English bullet content; preserve non-English primary-source quotes and proper terms verbatim where relevant.',
  de: 'Write concise German bullet content (präzise Stichpunkte auf Deutsch); preserve non-German primary-source quotes and technical identifiers verbatim.',
})

/**
 * Build the exact Studio Editorial Compaction instruction text with deterministic 7-section
 * Markdown headings, language policy rule, `<compacted-summary>` prior-checkpoint merge rule,
 * and optional validated `extraPreserveRules` bullets.
 */
export function buildStudioCompactionInstruction(
  config?: StudioCompactionConfig | ResolvedStudioCompactionConfig,
): string {
  const resolved = resolveStudioConfig(config)
  const languageRule = LANGUAGE_RULE_LINES[resolved.languagePolicy]

  const lines: string[] = [
    'You are now acting as the context compaction engine for a document, research, and curriculum co-authoring studio. Condense the conversation ABOVE into a structured editorial checkpoint so work can resume seamlessly with zero loss of essential context, provenance, or constraints.',
    '',
    'Output EXACTLY the Markdown structure below: keep every `##` section heading verbatim and in this exact order. Use concise, information-dense bullets rather than prose paragraphs. Write `(none)` for any empty section — never omit or rename a section.',
    '',
    '## Editorial & Authoring Goal',
    "- [the user's original and evolving document, research, or unit-planning intent; quote key user phrasing verbatim where wording matters]",
    '',
    '## Active Workbenches & Unit Spine',
    '- [active galley packetIds (e.g. p-…), templateIds, blockIds (e.g. b1, b2), sheetIds (e.g. s1), review mode (`Auto` vs `Review`), almanac unit/lesson slots, and active functional gear or subject lens]',
    '',
    '## Vetted Sources, Quotes & Media',
    '- [exact fundusIds (e.g. pas-…, src-…), quoteSha256 hashes, bibliographic citations/locators, vetted URLs, web-mission IDs, media asset IDs (e.g. a1), plateIds (e.g. plt-…), and key verbatim quotes or data points in play]',
    '',
    '## Craft, Didactic & House-Style Constraints',
    '- [audience/grade/reading-level targets, operator or rubric constraints, page/layout budgets (maxPages, overflow limits), tone rules, and explicit user corrections or "do not" instructions]',
    '',
    '## Open Reviews & Diagnostics',
    '- [unresolved annotations/Randnotizen, stale `dependsOn` blocks, preflight/quote-hash warnings, or rejected proposals]',
    '',
    '## Pending Work',
    '- [explicitly requested work not yet completed, respecting staged-draft boundaries]',
    '',
    '## Next Step',
    "- [the single immediate next action directly aligned with the user's most recent request, or `(none)`]",
    '',
    'Rules:',
    `- ${languageRule}`,
    '- Keep the exact English `##` headings above unchanged regardless of bullet language so tools can parse checkpoints deterministically.',
    '- Preserve ALL exact identifiers verbatim: `packetId`s, `blockId`s, `fundusId`s, `quoteSha256` hashes, `mission_id`s, file paths, URLs, dates, numbers, citations, and quoted primary-source fragments. Never paraphrase away an ID or hash.',
    '- Capture user feedback, rejections, and explicit corrections faithfully.',
    '- Do NOT mention this summarization request or acknowledge that context was compacted.',
    '- Output ONLY the Markdown checkpoint text: do NOT call any tools, do NOT emit images, and do NOT wrap the output in outer XML/code fences.',
    '- If the conversation above already contains a <compacted-summary> block, it is a PRIOR checkpoint: do not copy it verbatim — keep still-valid facts, drop superseded ones, and merge newer developments into one consolidated checkpoint under the same headings.',
  ]

  for (const extraRule of resolved.extraPreserveRules) {
    lines.push(`- ${extraRule}`)
  }

  return lines.join('\n')
}
