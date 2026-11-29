import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  Bm25ToolCatalog,
  DE_MESSAGES,
  EN_MESSAGES,
  normalizeLocale,
  resolveRegisseurConfig,
  tokenizeBm25,
  translate,
  validateTailToolArgs,
} from '../lib/core.mjs'

function makeSchema(properties = {}, required = []) {
  return {
    type: 'object',
    properties,
    required,
    additionalProperties: false,
  }
}

function createRealisticProviders() {
  const platesTools = [
    {
      name: 'plates_timeline',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a deterministic timeline plate (horizontal or vertical spine) to SVG.',
      searchTerms: ['timeline', 'chronology', 'history', 'epochs', 'dates', 'events', 'svg'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Plate title' },
          events: { type: 'array', description: 'Events', items: { type: 'string' } },
          size: { type: 'string', description: 'full or side', enum: ['full', 'side'] },
        },
        ['title', 'events'],
      ),
      execute: async (args) => ({ ok: true, tool: 'plates_timeline', args }),
    },
    {
      name: 'plates_chart',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a print-grade bar/line/stacked chart plate to SVG.',
      searchTerms: ['chart', 'bar', 'line', 'stacked', 'graph', 'statistics', 'svg'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Title' },
          chartType: {
            type: 'string',
            description: 'Chart kind',
            enum: ['bar', 'horizontal-bar', 'stacked-bar', 'line'],
          },
        },
        ['title', 'chartType'],
      ),
      execute: async (args) => ({ ok: true, tool: 'plates_chart', args }),
    },
    {
      name: 'plates_flow',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a causal/conceptual flow schema plate to SVG.',
      searchTerms: ['flow', 'flowchart', 'causal', 'cause-effect', 'cycle', 'matrix', 'schema'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Title' },
          layout: { type: 'string', description: 'Layout' },
        },
        ['title', 'layout'],
      ),
      execute: async (args) => ({ ok: true, tool: 'plates_flow', args }),
    },
    {
      name: 'plates_exercise',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a worksheet exercise plate (matching, sequence, venn, word-bank).',
      searchTerms: ['exercise', 'matching', 'venn', 'word-bank', 'sequence', 'worksheet'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Title' },
          variant: { type: 'string', description: 'Variant', enum: ['matching', 'venn-2'] },
          writeLines: { type: 'integer', description: 'Lines', minimum: 1, maximum: 4 },
        },
        ['title', 'variant'],
      ),
      execute: async (args) => ({ ok: true, tool: 'plates_exercise', args }),
    },
    {
      name: 'plates_manage',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'List, stage, export, delete, or garbage-collect plates.',
      searchTerms: ['plates', 'list', 'stage', 'export', 'delete', 'gc'],
      parametersSchema: makeSchema(
        {
          op: { type: 'string', description: 'op', enum: ['list', 'stage', 'export', 'delete', 'gc'] },
        },
        ['op'],
      ),
      execute: async (args) => ({ ok: true, tool: 'plates_manage', args }),
    },
  ]

  const fundusTools = [
    {
      name: 'fundus_ingest',
      owner: 'dsh-fundus',
      category: 'archive-intake',
      description: 'Ingest a local file, directory, JSON source pack, or inline text into Fundus.',
      searchTerms: ['ingest', 'import', 'archive', 'markdown', 'source pack'],
      parametersSchema: makeSchema({
        filePath: { type: 'string', description: 'File path' },
        content: { type: 'string', description: 'Content' },
      }),
      execute: async (args) => ({ ok: true, tool: 'fundus_ingest', args }),
    },
    {
      name: 'fundus_import_mission',
      owner: 'dsh-fundus',
      category: 'archive-intake',
      description: 'Import quality=full dsh-web-missions page artifacts into Fundus.',
      searchTerms: ['web-missions', 'mission', 'research', 'import'],
      parametersSchema: makeSchema({
        missionId: { type: 'string', description: 'Mission id' },
        includeThin: { type: 'boolean', description: 'Include thin' },
      }),
      execute: async (args) => ({ ok: true, tool: 'fundus_import_mission', args }),
    },
    {
      name: 'fundus_tag_media',
      owner: 'dsh-fundus',
      category: 'archive-intake',
      description: 'Ingest or retag media (PNG/JPEG/GIF/WebP/SVG) in the Fundus archive.',
      searchTerms: ['media', 'image', 'caption', 'tag'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Title' },
          caption: { type: 'string', description: 'Caption' },
        },
        ['title', 'caption'],
      ),
      execute: async (args) => ({ ok: true, tool: 'fundus_tag_media', args }),
    },
    {
      name: 'fundus_delete',
      owner: 'dsh-fundus',
      category: 'archive-admin',
      description: 'Delete a source and GC its blob when unreferenced.',
      searchTerms: ['delete', 'remove', 'gc'],
      parametersSchema: makeSchema(
        {
          sourceId: { type: 'string', description: 'src-<12hex>' },
        },
        ['sourceId'],
      ),
      execute: async (args) => ({ ok: true, tool: 'fundus_delete', args }),
    },
  ]

  const almanacTools = [
    {
      name: 'almanac_plan_unit',
      owner: 'dsh-almanac',
      category: 'planning',
      description: 'Create or update a curriculum unit spine (Reihe) mapped onto timetable slots and school holidays.',
      searchTerms: ['unit', 'curriculum', 'lessons', 'holiday', 'timetable', 'schedule'],
      parametersSchema: makeSchema(
        {
          title: { type: 'string', description: 'Unit title' },
        },
        ['title'],
      ),
      execute: async (args) => ({ ok: true, tool: 'almanac_plan_unit', args }),
    },
    {
      name: 'almanac_shift_slot',
      owner: 'dsh-almanac',
      category: 'planning',
      description: 'Record a cancelled lesson date and shift downstream unit lessons cleanly.',
      searchTerms: ['cancel', 'shift', 'illness', 'reschedule', 'timetable'],
      parametersSchema: makeSchema(
        {
          unitId: { type: 'string', description: 'Unit id' },
          date: { type: 'string', description: 'ISO date' },
        },
        ['unitId', 'date'],
      ),
      execute: async (args) => ({ ok: true, tool: 'almanac_shift_slot', args }),
    },
  ]

  const makeProvider = (tools) => ({
    listTailTools: () => tools,
    executeTailTool: async (name, args, exec) => {
      const found = tools.find((t) => t.name === name)
      return found ? found.execute(args, exec) : { ok: false, code: 'NOT_FOUND' }
    },
  })

  return {
    plates: makeProvider(platesTools),
    fundus: makeProvider(fundusTools),
    almanac: makeProvider(almanacTools),
  }
}

describe('M1 — Config & i18n parity', () => {
  it('validates RegisseurConfig strictly and rejects unknown keys or out-of-range values', () => {
    const def = resolveRegisseurConfig()
    assert.deepEqual(def, {
      enabled: true,
      defaultMode: 'build',
      maxSessions: 30,
      maxRepairsPerTurn: 1,
      deskRitual: true,
    })

    assert.throws(() => resolveRegisseurConfig(null), /plain configuration object/)
    assert.throws(() => resolveRegisseurConfig([]), /plain configuration object/)
    assert.throws(() => resolveRegisseurConfig({ mystery: 1 }), /unknown key "mystery"/)
    assert.throws(() => resolveRegisseurConfig({ maxSessions: 3 }), /5\.\.200/)
    assert.throws(() => resolveRegisseurConfig({ maxSessions: 250 }), /5\.\.200/)
    assert.throws(() => resolveRegisseurConfig({ maxRepairsPerTurn: 3 }), /0\.\.2/)
    assert.throws(() => resolveRegisseurConfig({ defaultMode: 'turbo' }), /defaultMode/)
  })

  it('maintains 100% EN/DE key parity and normalizes locales', () => {
    assert.deepEqual(Object.keys(EN_MESSAGES).sort(), Object.keys(DE_MESSAGES).sort())
    assert.equal(normalizeLocale('de-DE'), 'de')
    assert.equal(normalizeLocale('de_AT'), 'de')
    assert.equal(normalizeLocale('en-US'), 'en')
    assert.equal(normalizeLocale(undefined), 'en')
    assert.equal(translate('de', 'modeBuild'), 'Schreiben')
    assert.equal(translate('de', 'modeReview'), 'Prüfen (Lektorat)')
    assert.equal(translate('en', 'modeBuild'), 'Write')
  })
})

describe('M1 — Weighted Okapi BM25 Tail Tool Engine', () => {
  it('tokenizes snake_case compounds, preserves German umlauts, and drops 1-char noise', () => {
    const toks = tokenizeBm25('a plates_timeline Übung für Wirkungsgefüge x')
    assert.ok(toks.includes('plates'))
    assert.ok(toks.includes('timeline'))
    assert.ok(toks.includes('plates_timeline'))
    assert.ok(toks.includes('übung'))
    assert.ok(toks.includes('wirkungsgefüge'))
    assert.ok(!toks.includes('a'))
    assert.ok(!toks.includes('x'))
  })

  it('ranks realistic plates/fundus/almanac tools accurately in < 2 ms including DE synonyms and "*" catalog', () => {
    const catalog = new Bm25ToolCatalog()
    const { plates, fundus, almanac } = createRealisticProviders()
    const d1 = catalog.registerProvider('plates', plates)
    catalog.registerProvider('fundus', fundus)
    catalog.registerProvider('almanac', almanac)

    assert.equal(catalog.countTools(), 11)

    const enTimeline = catalog.search({ query: 'timeline' })
    assert.equal(enTimeline.hits[0].name, 'plates_timeline')
    assert.ok(enTimeline.hits[0].parametersSchema)
    assert.ok(enTimeline.elapsedMs < 2, `Expected < 2ms, got ${enTimeline.elapsedMs}ms`)

    const deTimeline = catalog.search({ query: 'zeitleiste für eisenbahnbau' })
    assert.equal(deTimeline.hits[0].name, 'plates_timeline')
    assert.ok(deTimeline.elapsedMs < 2)

    const deChart = catalog.search({ query: 'balkendiagramm statistik' })
    assert.equal(deChart.hits[0].name, 'plates_chart')

    const deExercise = catalog.search({ query: 'zuordnung übung' })
    assert.equal(deExercise.hits[0].name, 'plates_exercise')

    const missionImport = catalog.search({ query: 'import web mission' })
    assert.equal(missionImport.hits[0].name, 'fundus_import_mission')

    const deHoliday = catalog.search({ query: 'unterrichtsreihe ferien stundenplan' })
    assert.equal(deHoliday.hits[0].name, 'almanac_plan_unit')

    // Wildcard '*' with 11 tools (<= 12) includes parametersSchema and sorts by (category, name)
    const all11 = catalog.search({ query: '*' })
    assert.equal(all11.wildcard, true)
    assert.equal(all11.hits.length, 11)
    assert.ok(all11.hits.every((h) => Boolean(h.parametersSchema)))

    // Category filter
    const onlyPlanning = catalog.search({ query: '*', category: 'planning' })
    assert.equal(onlyPlanning.hits.length, 2)
    assert.ok(onlyPlanning.hits.every((h) => h.category === 'planning'))

    // > 12 tools on '*' omits parametersSchema to protect context budget
    const extraTools = [1, 2, 3].map((n) => ({
      name: `extra_tool_${n}`,
      owner: 'dsh-extra',
      category: 'review',
      description: `Extra review helper ${n}`,
      searchTerms: ['review'],
      parametersSchema: makeSchema(),
      execute: () => ({ ok: true }),
    }))
    const dExtra = catalog.registerProvider('extra', {
      listTailTools: () => extraTools,
      executeTailTool: async () => ({ ok: true }),
    })
    const all14 = catalog.search({ query: '*' })
    assert.equal(all14.hits.length, 14)
    assert.ok(all14.hits.every((h) => h.parametersSchema === undefined))
    dExtra()

    // Provider disposal removes its tools cleanly
    d1()
    assert.equal(catalog.countTools(), 6)
    assert.equal(catalog.lookup('plates_timeline'), null)
  })
})

describe('M1 — Closed StudioTailToolSchema Validator', () => {
  const exerciseSchema = makeSchema(
    {
      title: { type: 'string', description: 'Plate title' },
      variant: {
        type: 'string',
        description: 'Variant',
        enum: ['matching', 'sequence-boxes', 'venn-2', 'word-bank'],
      },
      items: { type: 'array', description: 'Items', items: { type: 'string' } },
      writeLines: { type: 'integer', description: 'Lines', minimum: 1, maximum: 4 },
      showSolution: { type: 'boolean', description: 'Show solution' },
      scale: { type: 'number', description: 'Scale factor', minimum: 0.5, maximum: 2.0 },
    },
    ['title', 'variant'],
  )

  it('accepts plain object args directly and argsJson string fallback', () => {
    const direct = validateTailToolArgs(exerciseSchema, {
      title: 'Eisenbahn Zuordnung',
      variant: 'matching',
      items: ['1835 | Nürnberg–Fürth', '1871 | Reichsgründung'],
      writeLines: 2,
      showSolution: false,
      scale: 1.25,
    })
    assert.equal(direct.ok, true)
    assert.equal(direct.value.title, 'Eisenbahn Zuordnung')

    const fallback = validateTailToolArgs(
      exerciseSchema,
      undefined,
      JSON.stringify({ title: 'Fallback JSON', variant: 'venn-2' }),
    )
    assert.equal(fallback.ok, true)
    assert.equal(fallback.value.variant, 'venn-2')

    // Optional-only schema allows omitted args -> {}
    const optionalSchema = makeSchema({ missionId: { type: 'string', description: 'Mission' } }, [])
    const emptyOk = validateTailToolArgs(optionalSchema, undefined)
    assert.equal(emptyOk.ok, true)
    assert.deepEqual(emptyOk.value, {})
  })

  it('rejects malformed argsJson, unknown keys, missing required, enum/range/array-item violations', () => {
    const badJson = validateTailToolArgs(exerciseSchema, undefined, '{broken json')
    assert.equal(badJson.ok, false)
    assert.equal(badJson.code, 'REGISSEUR_INVALID_ARGS_JSON')

    const unknownKey = validateTailToolArgs(exerciseSchema, {
      title: 'Test',
      variant: 'matching',
      bogusKey: 123,
    })
    assert.equal(unknownKey.ok, false)
    assert.equal(unknownKey.code, 'REGISSEUR_INVALID_TOOL_ARGS')
    assert.ok(unknownKey.violations.some((v) => v.includes('Unknown property "bogusKey"')))

    const missingReq = validateTailToolArgs(exerciseSchema, { title: 'Only Title' })
    assert.equal(missingReq.ok, false)
    assert.ok(missingReq.violations.some((v) => v.includes('Missing required property "variant"')))

    const badTypes = validateTailToolArgs(exerciseSchema, {
      title: 'Test',
      variant: 'invalid-enum',
      items: ['good', 42],
      writeLines: 9,
      scale: Number.NaN,
    })
    assert.equal(badTypes.ok, false)
    assert.ok(badTypes.violations.some((v) => v.includes('Property "variant": value "invalid-enum"')))
    assert.ok(badTypes.violations.some((v) => v.includes('Property "items[1]": expected string, got number')))
    assert.ok(badTypes.violations.some((v) => v.includes('Property "writeLines": value 9 exceeds maximum 4')))
    assert.ok(badTypes.violations.some((v) => v.includes('Property "scale": expected number')))
    assert.deepEqual(badTypes.expectedSchema, exerciseSchema)
  })
})
