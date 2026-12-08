/**
 * Pure desk-snapshot derivation for `dsh-ivory-shell`.
 * Maps `CourseStore` + optional `GalleyServiceLike` into a single `< 5 ms` `DeskSnapshotPayload`
 * without ever reading `.dsh/galley/packets/*` directly from disk.
 */
import type {
  CompanionShelfItem,
  DeskDocumentSummary,
  DeskSnapshotPayload,
  DocumentStatusDot,
  GalleyLoadedPacketLike,
  GalleyPacketSummaryLike,
  GalleyProposalLike,
  GalleyServiceLike,
  StarterTaskCard,
} from '../shared/types.ts'
import type { CourseStore } from './courses.ts'

export const BUILTIN_STARTER_CARDS: readonly StarterTaskCard[] = Object.freeze([
  Object.freeze({
    id: 'worksheet-handout',
    order: 10,
    title: Object.freeze({
      en: 'Structured Worksheet or Handout',
      de: 'Strukturiertes Arbeitsblatt oder Handout',
    }),
    description: Object.freeze({
      en: 'Draft a print-ready handout with clear tasks, source excerpts, and a strict page budget.',
      de: 'Entwirf ein druckfertiges Arbeitsblatt mit klaren Aufgaben, Quellenauszügen und festem Seitenbudget.',
    }),
    prompt: Object.freeze({
      en: 'Let us create a print-ready worksheet or handout in Galley. Ask me briefly for the topic, audience, and target page count, then open a structured packet.',
      de: 'Lass uns ein druckfertiges Arbeitsblatt oder Handout in Galley erstellen. Frage mich kurz nach Thema, Lerngruppe und Zielseitenzahl und öffne dann ein strukturiertes Dokument.',
    }),
  }),
  Object.freeze({
    id: 'unit-sequence',
    order: 20,
    title: Object.freeze({
      en: 'Curriculum Sequence & Rubric',
      de: 'Unterrichtsreihe & Erwartungshorizont',
    }),
    description: Object.freeze({
      en: 'Outline a coherent multi-session sequence with learning goals, progression, and assessment criteria.',
      de: 'Plane eine stimmige Sequenz mit Lernzielen, Progression und transparenten Bewertungskriterien.',
    }),
    prompt: Object.freeze({
      en: 'Help me plan a coherent curriculum sequence and rubric. Ask me about the subject, timeframe, and core competencies we want to build.',
      de: 'Hilf mir, eine stimmige Unterrichtsreihe samt Erwartungshorizont zu planen. Frage mich nach Thema, Zeitrahmen und den zentralen Kompetenzen.',
    }),
  }),
  Object.freeze({
    id: 'source-dossier',
    order: 30,
    title: Object.freeze({
      en: 'Source Dossier & Brief',
      de: 'Quellendossier & Analysebrief',
    }),
    description: Object.freeze({
      en: 'Synthesize primary passages, verify citations, and assemble an annotated briefing packet.',
      de: 'führe Primärquellen zusammen, prüfe Belege und erstelle ein kommentiertes Dossier.'
        .replace(/^f/, 'F'),
    }),
    prompt: Object.freeze({
      en: 'Let us assemble a verified source dossier. Ask me which primary sources or research question we are investigating, then structure the dossier in Galley.',
      de: 'Lass uns ein geprüftes Quellendossier zusammenstellen. Frage mich nach den Primärquellen oder der Leitfrage und strukturiere anschließend das Dossier in Galley.',
    }),
  }),
])

export function summarizeGalleyPacket(
  summary: GalleyPacketSummaryLike,
  loaded: GalleyLoadedPacketLike | null,
  proposals: readonly GalleyProposalLike[],
  sessionId?: string | null,
): DeskDocumentSummary {
  let blockCount = 0
  let staleCount = 0
  let targetPagesSum = 0
  let hasTargetPages = false

  if (loaded && loaded.sheets && typeof loaded.sheets === 'object') {
    const sheetIds =
      Array.isArray(loaded.sheetOrder) && loaded.sheetOrder.length > 0
        ? loaded.sheetOrder
        : Object.keys(loaded.sheets)
    const seen = new Set<string>()
    for (const sheetId of sheetIds) {
      if (seen.has(sheetId)) continue
      seen.add(sheetId)
      const sheet = loaded.sheets[sheetId]
      if (!sheet) continue
      const tp = sheet.geometry?.targetPages
      if (typeof tp === 'number' && Number.isFinite(tp) && tp > 0) {
        targetPagesSum += tp
        hasTargetPages = true
      }
      if (Array.isArray(sheet.blocks)) {
        for (const block of sheet.blocks) {
          blockCount += 1
          if (block && block.stale) {
            staleCount += 1
          }
        }
      }
    }
    // Include any sheets not listed in sheetOrder
    for (const [sheetId, sheet] of Object.entries(loaded.sheets)) {
      if (seen.has(sheetId) || !sheet) continue
      const tp = sheet.geometry?.targetPages
      if (typeof tp === 'number' && Number.isFinite(tp) && tp > 0) {
        targetPagesSum += tp
        hasTargetPages = true
      }
      if (Array.isArray(sheet.blocks)) {
        for (const block of sheet.blocks) {
          blockCount += 1
          if (block && block.stale) {
            staleCount += 1
          }
        }
      }
    }
  }

  let stagedCount = 0
  for (const prop of proposals) {
    if (prop && prop.status === 'pending') {
      stagedCount += 1
    }
  }

  const rev = loaded ? loaded.rev : summary.rev
  let statusDot: DocumentStatusDot
  if (staleCount > 0) {
    statusDot = 'stale'
  } else if (stagedCount > 0) {
    statusDot = 'staged'
  } else if (blockCount > 0 && rev >= 1) {
    statusDot = 'clean'
  } else {
    statusDot = 'draft'
  }

  return Object.freeze({
    id: summary.id,
    title: loaded?.title ?? summary.title,
    rev,
    updatedAt: summary.updatedAt,
    statusDot,
    stagedCount,
    staleCount,
    targetPages: hasTargetPages ? targetPagesSum : null,
    reviewMode: loaded?.reviewMode === 'review' ? 'review' : 'auto',
    ...(sessionId ? { sessionId } : {}),
  })
}

export function resolveStarterCards(params: {
  cwd?: string | null
  galley?: GalleyServiceLike
  registeredCards?: readonly StarterTaskCard[]
}): readonly StarterTaskCard[] {
  const { cwd, galley, registeredCards } = params
  if (registeredCards && registeredCards.length > 0) {
    return [...registeredCards].sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0)
      if (orderDiff !== 0) return orderDiff
      return a.id.localeCompare(b.id)
    })
  }

  if (galley && typeof galley.listTemplates === 'function') {
    try {
      const templates = galley.listTemplates(cwd ?? undefined) ?? []
      const customTemplates = templates.filter(
        (tpl) => tpl && (tpl.source === 'plugin' || tpl.source === 'workspace'),
      )
      if (customTemplates.length > 0) {
        return customTemplates.slice(0, 3).map((tpl, index) =>
          Object.freeze({
            id: `template-${tpl.id}`,
            templateId: tpl.id,
            order: index * 10,
            title: Object.freeze({
              en: tpl.title,
              de: tpl.title,
            }),
            description: Object.freeze({
              en: tpl.description ?? 'Structured Galley template ready for co-authoring.',
              de: tpl.description ?? 'Strukturierte Galley-Vorlage zum gemeinsamen Entwerfen.',
            }),
            prompt: Object.freeze({
              en: `Open a new Galley document using the "${tpl.title}" (${tpl.id}) template and help me draft it.`,
              de: `Öffne ein neues Galley-Dokument mit der Vorlage „${tpl.title}“ (${tpl.id}) und hilf mir beim Entwurf.`,
            }),
          }),
        )
      }
    } catch {
      // Degrade gracefully to built-in neutral cards
    }
  }

  return BUILTIN_STARTER_CARDS
}

export interface BuildDeskSnapshotParams {
  readonly courseStore: CourseStore
  readonly cwd?: string | null
  readonly sessionId?: string | null
  readonly galley?: GalleyServiceLike
  readonly registeredCards?: readonly StarterTaskCard[]
  readonly shelfItems?: readonly CompanionShelfItem[]
}

export function buildDeskSnapshot(params: BuildDeskSnapshotParams): DeskSnapshotPayload {
  const normalizedCwd =
    typeof params.cwd === 'string' && params.cwd.trim().length > 0 ? params.cwd.trim() : null
  const normalizedSessionId =
    typeof params.sessionId === 'string' && params.sessionId.trim().length > 0
      ? params.sessionId.trim()
      : null

  const course = normalizedCwd ? params.courseStore.resolveCourseByCwd(normalizedCwd) : null
  const galley = params.galley
  const galleyMounted = Boolean(galley && typeof galley.getStore === 'function')

  const documents: DeskDocumentSummary[] = []
  let activePacketId: string | null = null

  if (galley && galleyMounted && normalizedCwd) {
    try {
      const store = galley.getStore(normalizedCwd)
      const summaries = store.list() ?? []
      for (const summary of summaries) {
        const loaded = store.load(summary.id)
        const proposals =
          typeof store.listProposals === 'function' ? (store.listProposals(summary.id) ?? []) : []
        const boundSessionId =
          typeof galley.getPacketSessionId === 'function'
            ? galley.getPacketSessionId(normalizedCwd, summary.id)
            : null
        documents.push(summarizeGalleyPacket(summary, loaded, proposals, boundSessionId))
      }
      documents.sort((a, b) => {
        const byUpdated = b.updatedAt.localeCompare(a.updatedAt)
        if (byUpdated !== 0) return byUpdated
        return a.id.localeCompare(b.id)
      })

      if (normalizedSessionId && typeof galley.getSessionPacketId === 'function') {
        const candidateId = galley.getSessionPacketId(normalizedCwd, normalizedSessionId)
        if (
          typeof candidateId === 'string' &&
          candidateId.length > 0 &&
          documents.some((doc) => doc.id === candidateId)
        ) {
          activePacketId = candidateId
        }
      }
    } catch {
      // Keep empty documents & null activePacketId if Galley store throws on an unreadable cwd
    }
  }

  const starterCards = resolveStarterCards({
    cwd: normalizedCwd,
    galley,
    registeredCards: params.registeredCards,
  })

  const shelfItems = params.shelfItems ? [...params.shelfItems] : []

  return Object.freeze({
    ok: true,
    cwd: normalizedCwd,
    course,
    activePacketId,
    documents,
    starterCards,
    shelfItems,
    galleyMounted,
  })
}
