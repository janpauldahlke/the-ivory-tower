/**
 * Weighted Okapi BM25 Tail Tool Engine (`k1 = 1.2`, `b = 0.75`).
 * Zero external dependencies; preserves German umlauts, splits snake_case/hyphenated
 * compounds, and expands bilingual DE->EN Studio synonyms for 1.0 recall.
 */
import type {
  StudioTailToolDescriptor,
  StudioTailToolProvider,
  StudioTailToolSchema,
  StudioToolCategory,
} from '../shared/types.ts'

export const BM25_K1 = 1.2
export const BM25_B = 0.75

/** Bilingual DE/EN Studio synonym expansion map for query tokens. */
const QUERY_SYNONYMS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  zeitleiste: ['timeline', 'plates'],
  zeitstrahl: ['timeline', 'plates'],
  chronologie: ['timeline'],
  epochen: ['timeline', 'epochs'],
  diagramm: ['chart', 'plates'],
  balken: ['chart', 'bar'],
  balkendiagramm: ['chart', 'bar', 'plates'],
  liniendiagramm: ['chart', 'line', 'plates'],
  kurve: ['chart', 'line'],
  grafik: ['plates', 'chart', 'svg'],
  statistik: ['chart', 'statistics'],
  schema: ['flow', 'plates'],
  fluss: ['flow'],
  flussdiagramm: ['flow', 'flowchart', 'plates'],
  flusdiagramm: ['flow', 'flowchart', 'plates'],
  wirkungsgefüge: ['flow', 'causal', 'cause', 'effect'],
  wirkungsgefuge: ['flow', 'causal', 'cause', 'effect'],
  kausal: ['flow', 'causal'],
  kreislauf: ['flow', 'cycle'],
  zuordnung: ['exercise', 'matching', 'plates'],
  übung: ['exercise', 'worksheet', 'plates'],
  uebung: ['exercise', 'worksheet', 'plates'],
  wortbank: ['exercise', 'word', 'bank'],
  lückentext: ['exercise', 'cloze'],
  lueckentext: ['exercise', 'cloze'],
  bildtafel: ['plates', 'svg'],
  bildtafeln: ['plates', 'svg'],
  tafel: ['plates', 'svg'],
  tafeln: ['plates', 'svg'],
  quelle: ['fundus', 'source', 'archive'],
  quellen: ['fundus', 'source', 'archive'],
  archiv: ['fundus', 'archive', 'ingest'],
  einlesen: ['fundus', 'ingest', 'import'],
  importieren: ['import', 'ingest', 'fundus'],
  medien: ['media', 'image', 'fundus'],
  bild: ['media', 'image'],
  bilder: ['media', 'image'],
  webmission: ['mission', 'import', 'fundus'],
  recherche: ['mission', 'research', 'import'],
  reihe: ['almanac', 'unit', 'planning'],
  unterrichtsreihe: ['almanac', 'unit', 'planning'],
  sequenz: ['almanac', 'unit', 'planning'],
  ferien: ['almanac', 'holiday', 'calendar', 'planning'],
  stundenplan: ['almanac', 'timetable', 'schedule', 'planning'],
  stoffverteilungsplan: ['almanac', 'unit', 'schedule', 'planning'],
  ausfall: ['almanac', 'cancel', 'shift', 'planning'],
  löschen: ['delete', 'remove'],
  loeschen: ['delete', 'remove'],
  entfernen: ['delete', 'remove'],
  aufräumen: ['gc', 'cleanup'],
  aufraeumen: ['gc', 'cleanup'],
})

/**
 * Tokenize text for BM25 indexing or querying:
 * - Lowercases while preserving German umlauts (`äöüß`).
 * - Splits on `/[^a-z0-9äöüß]+/g` and drops single-character noise (`len < 2`).
 * - Emits both component stems AND full snake_case / hyphenated compounds
 *   (`plates_timeline` -> `['plates', 'timeline', 'plates_timeline']`).
 */
export function tokenizeBm25(text: string): string[] {
  if (!text) return []
  const lower = text.toLowerCase()
  const out: string[] = []

  // First extract simple tokens split on non-alphanumeric (preserving äöüß)
  const parts = lower.split(/[^a-z0-9äöüß]+/g)
  for (const part of parts) {
    if (part.length >= 2) {
      out.push(part)
    }
  }

  // Also emit compound snake_case / hyphenated tokens intact (normalized to `_` and raw if `-`)
  const compoundRe = /[a-z0-9äöüß]+(?:[_-][a-z0-9äöüß]+)+/g
  let match: RegExpExecArray | null
  while ((match = compoundRe.exec(lower)) !== null) {
    const rawCompound = match[0]
    const snake = rawCompound.replace(/-/g, '_')
    if (snake.length >= 2) {
      out.push(snake)
    }
    if (rawCompound !== snake && rawCompound.length >= 2) {
      out.push(rawCompound)
    }
  }

  return out
}

export function expandQueryTokens(tokens: readonly string[]): string[] {
  const unique = new Set<string>()
  for (const tok of tokens) {
    unique.add(tok)
    const syns = QUERY_SYNONYMS[tok]
    if (syns) {
      for (const s of syns) {
        unique.add(s)
      }
    }
  }
  return [...unique]
}

interface IndexedToolDoc {
  readonly descriptor: StudioTailToolDescriptor
  readonly providerId: string
  readonly provider: StudioTailToolProvider
  readonly dl: number
  readonly tf: ReadonlyMap<string, number>
}

export interface StudioTailToolHit {
  readonly name: string
  readonly owner: string
  readonly category: StudioToolCategory
  readonly description: string
  readonly score?: number
  readonly parametersSchema?: StudioTailToolSchema
}

export interface FindTailToolsOptions {
  readonly query: string
  readonly category?: 'all' | StudioToolCategory
  readonly limit?: number
}

export interface FindTailToolsResult {
  readonly ok: true
  readonly query: string
  readonly wildcard: boolean
  readonly totalIndexed: number
  readonly hits: readonly StudioTailToolHit[]
  readonly elapsedMs: number
}

function appendWeightedTokens(
  bag: Map<string, number>,
  tokens: readonly string[],
  weight: number,
): number {
  let added = 0
  for (const tok of tokens) {
    bag.set(tok, (bag.get(tok) ?? 0) + weight)
    added += weight
  }
  return added
}

export class Bm25ToolCatalog {
  private readonly providers = new Map<string, StudioTailToolProvider>()
  private cachedDocs: IndexedToolDoc[] | null = null
  private cachedDf: Map<string, number> = new Map()
  private cachedAvgDl = 1
  private cachedByName: Map<string, IndexedToolDoc> = new Map()

  registerProvider(id: string, provider: StudioTailToolProvider): () => void {
    const key = id.trim()
    if (!key) {
      throw new Error('Bm25ToolCatalog.registerProvider: non-empty provider id required')
    }
    this.providers.set(key, provider)
    this.invalidate()
    return () => {
      if (this.providers.get(key) === provider) {
        this.providers.delete(key)
        this.invalidate()
      }
    }
  }

  invalidate(): void {
    this.cachedDocs = null
  }

  listProviderIds(): string[] {
    return [...this.providers.keys()].sort()
  }

  private ensureIndex(): {
    docs: readonly IndexedToolDoc[]
    df: ReadonlyMap<string, number>
    avgDl: number
    byName: ReadonlyMap<string, IndexedToolDoc>
  } {
    // Provider tool lists are small (5-50 descriptors) and dynamic peers may update;
    // rebuild if invalidated or if total tool count shifted across providers.
    let liveCount = 0
    const providerEntries: Array<[string, StudioTailToolProvider, readonly StudioTailToolDescriptor[]]> = []
    for (const [id, prov] of this.providers.entries()) {
      let list: readonly StudioTailToolDescriptor[] = []
      try {
        list = prov.listTailTools() ?? []
      } catch {
        list = []
      }
      liveCount += list.length
      providerEntries.push([id, prov, list])
    }

    if (this.cachedDocs && this.cachedDocs.length === liveCount) {
      return {
        docs: this.cachedDocs,
        df: this.cachedDf,
        avgDl: this.cachedAvgDl,
        byName: this.cachedByName,
      }
    }

    const docs: IndexedToolDoc[] = []
    const byName = new Map<string, IndexedToolDoc>()
    const df = new Map<string, number>()
    let totalDl = 0

    for (const [providerId, provider, list] of providerEntries) {
      for (const descriptor of list) {
        if (!descriptor || typeof descriptor.name !== 'string') continue
        const tf = new Map<string, number>()
        let dl = 0

        // Field weights per SPEC §3.2:
        // - name x 3
        // - searchTerms x 3
        // - category x 2
        // - owner + description x 1
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.name), 3)
        for (const term of descriptor.searchTerms ?? []) {
          dl += appendWeightedTokens(tf, tokenizeBm25(term), 3)
        }
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.category), 2)
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.owner), 1)
        dl += appendWeightedTokens(tf, tokenizeBm25(descriptor.description), 1)

        const doc: IndexedToolDoc = {
          descriptor,
          providerId,
          provider,
          dl: Math.max(1, dl),
          tf,
        }
        docs.push(doc)
        byName.set(descriptor.name, doc)
        totalDl += doc.dl

        for (const term of tf.keys()) {
          df.set(term, (df.get(term) ?? 0) + 1)
        }
      }
    }

    this.cachedDocs = docs
    this.cachedDf = df
    this.cachedAvgDl = docs.length > 0 ? totalDl / docs.length : 1
    this.cachedByName = byName

    return {
      docs,
      df,
      avgDl: this.cachedAvgDl,
      byName,
    }
  }

  countTools(): number {
    return this.ensureIndex().docs.length
  }

  lookup(name: string): {
    readonly descriptor: StudioTailToolDescriptor
    readonly providerId: string
    readonly provider: StudioTailToolProvider
  } | null {
    const doc = this.ensureIndex().byName.get(name.trim())
    if (!doc) return null
    return {
      descriptor: doc.descriptor,
      providerId: doc.providerId,
      provider: doc.provider,
    }
  }

  search(options: FindTailToolsOptions): FindTailToolsResult {
    const t0 = performance.now()
    const { docs, df, avgDl } = this.ensureIndex()
    const rawQuery = typeof options.query === 'string' ? options.query : ''
    const trimmed = rawQuery.trim()
    const categoryFilter =
      options.category && options.category !== 'all' ? options.category : null
    const limit =
      typeof options.limit === 'number' && Number.isFinite(options.limit)
        ? Math.max(1, Math.min(15, Math.trunc(options.limit)))
        : 5

    const candidates = categoryFilter
      ? docs.filter((d) => d.descriptor.category === categoryFilter)
      : docs

    // Wildcard / empty query -> deterministic catalog sorted by (category, name)
    if (trimmed === '' || trimmed === '*') {
      const sorted = [...candidates].sort((a, b) => {
        if (a.descriptor.category !== b.descriptor.category) {
          return a.descriptor.category < b.descriptor.category ? -1 : 1
        }
        return a.descriptor.name < b.descriptor.name
          ? -1
          : a.descriptor.name > b.descriptor.name
            ? 1
            : 0
      })
      const includeSchemas = sorted.length <= 12
      const hits: StudioTailToolHit[] = sorted.map((d) => ({
        name: d.descriptor.name,
        owner: d.descriptor.owner,
        category: d.descriptor.category,
        description: d.descriptor.description,
        ...(includeSchemas ? { parametersSchema: d.descriptor.parametersSchema } : {}),
      }))
      const elapsedMs = Math.round((performance.now() - t0) * 1000) / 1000
      return {
        ok: true,
        query: rawQuery,
        wildcard: true,
        totalIndexed: docs.length,
        hits,
        elapsedMs,
      }
    }

    const N = docs.length
    if (N === 0 || candidates.length === 0) {
      const elapsedMs = Math.round((performance.now() - t0) * 1000) / 1000
      return {
        ok: true,
        query: rawQuery,
        wildcard: false,
        totalIndexed: N,
        hits: [],
        elapsedMs,
      }
    }

    const baseTokens = tokenizeBm25(trimmed)
    const queryTokens = expandQueryTokens(baseTokens)
    const scored: Array<{ doc: IndexedToolDoc; score: number }> = []

    for (const doc of candidates) {
      let score = 0
      for (const q of queryTokens) {
        const tf = doc.tf.get(q) ?? 0
        if (tf === 0) continue
        const docFreq = df.get(q) ?? 0
        const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5))
        const denom = tf + BM25_K1 * (1 - BM25_B + BM25_B * (doc.dl / avgDl))
        score += idf * ((tf * (BM25_K1 + 1)) / denom)
      }
      if (score > 0) {
        scored.push({ doc, score })
      }
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.doc.descriptor.name < b.doc.descriptor.name
        ? -1
        : a.doc.descriptor.name > b.doc.descriptor.name
          ? 1
          : 0
    })

    const top = scored.slice(0, limit)
    const hits: StudioTailToolHit[] = top.map(({ doc, score }) => ({
      name: doc.descriptor.name,
      owner: doc.descriptor.owner,
      category: doc.descriptor.category,
      description: doc.descriptor.description,
      score: Math.round(score * 1000) / 1000,
      parametersSchema: doc.descriptor.parametersSchema,
    }))

    const elapsedMs = Math.round((performance.now() - t0) * 1000) / 1000
    return {
      ok: true,
      query: rawQuery,
      wildcard: false,
      totalIndexed: N,
      hits,
      elapsedMs,
    }
  }
}
