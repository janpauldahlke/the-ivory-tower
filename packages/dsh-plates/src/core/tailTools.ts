import type {
  GalleyPacketLike,
  GalleyPreflightWarningLike,
  GalleyServiceLike,
  PlateReceipt,
  PlateSpec,
  StudioTailToolDescriptor,
  StudioTailToolExecContext,
  StudioTailToolProvider,
  StudioTailToolSchema,
} from '../shared/types.ts'
import { PlateCompileError } from '../shared/types.ts'
import { compilePlate } from './compile.ts'
import { createPlateStore, type PlateStore } from './store.ts'

function errReceipt(err: unknown): { ok: false; code: string; message: string } {
  if (err instanceof PlateCompileError) {
    return { ok: false, code: err.code, message: err.message }
  }
  const message = err instanceof Error ? err.message : String(err)
  return { ok: false, code: 'PLATES_INVALID_SPEC', message }
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined
}
function strArr(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined
  return v.map(String)
}
function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}
function bool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined
}

function asReceipt(value: object): Record<string, unknown> {
  return value as Record<string, unknown>
}

function receiptFromUpsert(
  store: PlateStore,
  kind: PlateSpec['kind'],
  args: Parameters<PlateStore['upsertPlate']>[0],
  onMutate?: (cwd: string) => void,
): Record<string, unknown> {
  const { record, staged } = store.upsertPlate(args)
  try {
    onMutate?.(store.cwd)
  } catch {
    /* never fail tool receipt on UI badge callback */
  }
  const recommendedSlot = staged
    ? ({
        mode: record.size === 'side' ? 'media-right' : 'media-below',
        asset: { id: staged.assetId, path: staged.path, alt: record.title },
      } as const)
    : null
  const specCaptionOrTitle =
    args.spec.caption && args.spec.caption.trim() ? args.spec.caption.trim() : record.title
  const receipt: PlateReceipt = {
    ok: true,
    plateId: record.id,
    kind,
    title: record.title,
    size: record.size,
    widthPx: record.widthPx,
    heightPx: record.heightPx,
    bytesSha256: record.bytesSha256,
    staged,
    recommendedSlot,
    recommendedBlock: recommendedSlot
      ? {
          type: 'prose',
          body: specCaptionOrTitle,
          slot: recommendedSlot,
        }
      : null,
  }
  return asReceipt(receipt)
}

const sizeProp = {
  type: 'string' as const,
  description: 'Canvas size: full (680px) or side (260px).',
  enum: ['full', 'side'] as const,
}
const plateIdProp = {
  type: 'string' as const,
  description: 'Existing plt-<8hex> id for in-place update.',
}
const packetIdProp = {
  type: 'string' as const,
  description: 'Explicit Galley packet id to stage into.',
}
const stageProp = {
  type: 'boolean' as const,
  description:
    'Stage SVG into the active Galley packet (default true; pass false for standalone SVG export without an open Galley packet).',
}

function schema(
  properties: StudioTailToolSchema['properties'],
  required: readonly string[],
): StudioTailToolSchema {
  return { type: 'object', properties, required, additionalProperties: false }
}

export interface PlatesService extends StudioTailToolProvider {
  readonly category: 'plates'
  renderPlate(spec: PlateSpec): ReturnType<typeof compilePlate>
  getStore(cwd?: string): PlateStore
  checkPlatesLayout(packet: GalleyPacketLike, cwd: string): GalleyPreflightWarningLike[]
}

export function createPlatesService(opts?: {
  defaultCwd?: string
  config?: unknown
  getGalley?: () => GalleyServiceLike | undefined
  onMutate?: (cwd: string) => void
}): PlatesService {
  const stores = new Map<string, PlateStore>()
  const defaultCwd = opts?.defaultCwd ?? process.cwd()
  const notifyMutate = (cwd: string) => {
    try {
      opts?.onMutate?.(cwd)
    } catch {
      /* never fail tool receipt on UI badge callback */
    }
  }

  const getStore = (cwd?: string): PlateStore => {
    const key = cwd ?? defaultCwd
    let s = stores.get(key)
    if (!s) {
      s = createPlateStore(key, opts?.config)
      stores.set(key, s)
    }
    return s
  }

  const withGalley = (exec?: StudioTailToolExecContext) => opts?.getGalley?.()

  const tools: StudioTailToolDescriptor[] = [
    {
      name: 'plates_timeline',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a deterministic timeline plate (horizontal or vertical spine) to SVG.',
      searchTerms: [
        'timeline',
        'chronology',
        'history',
        'epochs',
        'dates',
        'events',
        'zeitstrahl',
        'zeitleiste',
        'svg',
        'figure',
      ],
      parametersSchema: schema(
        {
          title: { type: 'string', description: 'Plate title (1..140 chars).' },
          subtitle: { type: 'string', description: 'Optional subtitle.' },
          caption: { type: 'string', description: 'Optional source/caption line.' },
          orientation: {
            type: 'string',
            description: 'auto | horizontal | vertical',
            enum: ['auto', 'horizontal', 'vertical'],
          },
          events: {
            type: 'array',
            description:
              'Events as "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?" (2..16). ' +
              '4th segment may be a tone (accent/verified/info/muted) or a highlight flag (highlight|hint|accent|focus|true|*).',
            items: { type: 'string' },
          },
          eraBands: {
            type: 'array',
            description:
              'Optional era bands formatted as "START | END | ERA_LABEL" (e.g. "1618 | 1623 | Bohemian-Palatine Phase").',
            items: { type: 'string' },
          },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp,
        },
        ['title', 'events'],
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd)
          const spec: PlateSpec = {
            kind: 'timeline',
            title: String(args.title ?? ''),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            orientation: str(args.orientation) as 'auto' | undefined,
            events: strArr(args.events) ?? [],
            eraBands: strArr(args.eraBands),
            size: str(args.size) as 'full' | 'side' | undefined,
          }
          return receiptFromUpsert(
            store,
            'timeline',
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec),
            },
            notifyMutate,
          )
        } catch (e) {
          return asReceipt(errReceipt(e))
        }
      },
    },
    {
      name: 'plates_chart',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a print-grade bar/line/stacked chart plate to SVG.',
      searchTerms: [
        'chart',
        'bar',
        'line',
        'stacked',
        'graph',
        'statistics',
        'plot',
        'diagramm',
        'balkendiagramm',
        'liniendiagramm',
        'svg',
      ],
      parametersSchema: schema(
        {
          title: { type: 'string', description: 'Plate title.' },
          subtitle: { type: 'string', description: 'Optional subtitle.' },
          caption: { type: 'string', description: 'Optional caption.' },
          chartType: {
            type: 'string',
            description: 'bar | horizontal-bar | stacked-bar | line',
            enum: ['bar', 'horizontal-bar', 'stacked-bar', 'line'],
          },
          xLabels: {
            type: 'array',
            description: 'Category labels (1..24).',
            items: { type: 'string' },
          },
          series: {
            type: 'array',
            description: 'Series as "Name: v1, v2, ..." (1..4).',
            items: { type: 'string' },
          },
          yLabel: { type: 'string', description: 'Y-axis label.' },
          unit: { type: 'string', description: 'Unit suffix for tick/value labels.' },
          yMin: { type: 'number', description: 'Optional y-domain min.' },
          yMax: { type: 'number', description: 'Optional y-domain max.' },
          goalValue: { type: 'number', description: 'Optional reference/goal line value.' },
          goalLabel: { type: 'string', description: 'Label for goal line.' },
          showValues: { type: 'boolean', description: 'Show direct value labels.' },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp,
        },
        ['title', 'chartType', 'xLabels', 'series'],
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd)
          const spec: PlateSpec = {
            kind: 'chart',
            title: String(args.title ?? ''),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            chartType: str(args.chartType) as 'bar',
            xLabels: strArr(args.xLabels) ?? [],
            series: strArr(args.series) ?? [],
            yLabel: str(args.yLabel),
            unit: str(args.unit),
            yMin: num(args.yMin),
            yMax: num(args.yMax),
            goalValue: num(args.goalValue),
            goalLabel: str(args.goalLabel),
            showValues: bool(args.showValues),
            size: str(args.size) as 'full' | 'side' | undefined,
          }
          return receiptFromUpsert(
            store,
            'chart',
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec),
            },
            notifyMutate,
          )
        } catch (e) {
          return asReceipt(errReceipt(e))
        }
      },
    },
    {
      name: 'plates_flow',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a causal/conceptual flow schema plate to SVG.',
      searchTerms: [
        'flow',
        'flowchart',
        'causal',
        'cause-effect',
        'cycle',
        'matrix',
        'schema',
        'diagram',
        'concept',
        'flusdiagramm',
        'wirkungsgefüge',
        'schaubild',
        'uebersicht',
        'uebersichtsgrafik',
        'tafel',
        'grafik',
        'kreis',
        'farbkreis',
        'svg',
      ],
      parametersSchema: schema(
        {
          title: { type: 'string', description: 'Plate title.' },
          subtitle: { type: 'string', description: 'Optional subtitle.' },
          caption: { type: 'string', description: 'Optional caption.' },
          layout: {
            type: 'string',
            description: 'linear | layered | cause-effect | cycle | matrix-2x2',
            enum: ['linear', 'layered', 'cause-effect', 'cycle', 'matrix-2x2'],
          },
          direction: {
            type: 'string',
            description: 'LR or TB',
            enum: ['LR', 'TB'],
          },
          nodes: {
            type: 'array',
            description:
              'Nodes as "id | Label | Optional sublabel" (e.g. "n1 | Rate Purchase | Age 16"; 2..16 items; if "id | " is omitted, 1..N / node1..nodeN shorthands resolve automatically).',
            items: { type: 'string' },
          },
          edges: {
            type: 'array',
            description:
              'Edges as "1 -> 2 | Edge label" or "id1 -> id2 | Edge label" ("-->" dashed, "<->" bidirectional).',
            items: { type: 'string' },
          },
          axisLabels: {
            type: 'array',
            description: 'Optional axis/column labels.',
            items: { type: 'string' },
          },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp,
        },
        ['title', 'layout', 'nodes'],
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd)
          const spec: PlateSpec = {
            kind: 'flow',
            title: String(args.title ?? ''),
            subtitle: str(args.subtitle),
            caption: str(args.caption),
            layout: str(args.layout) as 'linear',
            direction: str(args.direction) as 'LR' | undefined,
            nodes: strArr(args.nodes) ?? [],
            edges: strArr(args.edges),
            axisLabels: strArr(args.axisLabels),
            size: str(args.size) as 'full' | 'side' | undefined,
          }
          return receiptFromUpsert(
            store,
            'flow',
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec),
            },
            notifyMutate,
          )
        } catch (e) {
          return asReceipt(errReceipt(e))
        }
      },
    },
    {
      name: 'plates_exercise',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'Render a worksheet exercise plate (matching, sequence, venn, word-bank).',
      searchTerms: [
        'exercise',
        'matching',
        'venn',
        'word-bank',
        'sequence',
        'worksheet',
        'cloze',
        'zuordnung',
        'zuordnen',
        'wortbank',
        'venn-diagramm',
        'uebersicht',
        'uebersichtsgrafik',
        'schaubild',
        'tafel',
        'grafik',
        'kontrast',
        'farbkontrast',
        'farbkreis',
        'svg',
      ],
      parametersSchema: schema(
        {
          title: { type: 'string', description: 'Plate title.' },
          instruction: { type: 'string', description: 'Optional student instruction.' },
          caption: { type: 'string', description: 'Optional caption.' },
          variant: {
            type: 'string',
            description: 'matching | sequence-boxes | venn-2 | word-bank',
            enum: ['matching', 'sequence-boxes', 'venn-2', 'word-bank'],
          },
          items: {
            type: 'array',
            description:
              'Variant item strings — matching: "LEFT_PROMPT | RIGHT_MATCH" (or "LEFT <=> RIGHT"); venn-2: required zone prefix "left | text", "right | text", or "both | text"; sequence-boxes & word-bank: plain item text.',
            items: { type: 'string' },
          },
          columnTitles: {
            type: 'array',
            description:
              'Zone titles — for venn-2: [leftCircle, rightCircle, intersection]; for matching: [leftCol, rightCol].',
            items: { type: 'string' },
          },
          writeLines: {
            type: 'integer',
            description: 'Handwriting baselines per sequence box (1..4).',
            minimum: 1,
            maximum: 4,
          },
          density: {
            type: 'string',
            description: 'Vertical spacing: normal (default) or compact (saves ~3-4 lines on 1-page sheets).',
            enum: ['normal', 'compact'],
          },
          shuffle: { type: 'boolean', description: 'Shuffle right column / word bank.' },
          showSolution: { type: 'boolean', description: 'Render teacher answer-key state.' },
          seedKey: { type: 'string', description: 'Deterministic shuffle seed override.' },
          size: sizeProp,
          plateId: plateIdProp,
          packetId: packetIdProp,
          stageToGalley: stageProp,
        },
        ['title', 'variant'],
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd)
          const rawDensity = str(args.density)
          if (rawDensity !== undefined && rawDensity !== 'normal' && rawDensity !== 'compact') {
            return asReceipt({
              ok: false,
              code: 'PLATES_INVALID_SPEC',
              message: `Unknown exercise density "${rawDensity}". Valid: normal, compact.`,
            })
          }
          const spec: PlateSpec = {
            kind: 'exercise',
            title: String(args.title ?? ''),
            instruction: str(args.instruction),
            caption: str(args.caption),
            variant: str(args.variant) as 'matching',
            items: strArr(args.items),
            columnTitles: strArr(args.columnTitles),
            writeLines: num(args.writeLines),
            density: rawDensity,
            shuffle: bool(args.shuffle),
            showSolution: bool(args.showSolution),
            seedKey: str(args.seedKey),
            size: str(args.size) as 'full' | 'side' | undefined,
          }
          return receiptFromUpsert(
            store,
            'exercise',
            {
              spec,
              plateId: str(args.plateId),
              packetId: str(args.packetId),
              stageToGalley: bool(args.stageToGalley),
              sessionId: exec?.sessionId,
              galley: withGalley(exec),
            },
            notifyMutate,
          )
        } catch (e) {
          return asReceipt(errReceipt(e))
        }
      },
    },
    {
      name: 'plates_manage',
      owner: 'dsh-plates',
      category: 'plates',
      description: 'List, stage, export, delete, or garbage-collect plates.',
      searchTerms: [
        'plates',
        'list',
        'stage',
        'mount',
        'export',
        'delete',
        'gc',
        'cleanup',
        'assets',
        'svg',
      ],
      parametersSchema: schema(
        {
          op: {
            type: 'string',
            description: 'list | stage | insert | export | delete | gc',
            enum: ['list', 'stage', 'insert', 'export', 'delete', 'gc'],
          },
          plateId: plateIdProp,
          packetId: packetIdProp,
          filename: { type: 'string', description: 'Optional export filename.' },
          dryRun: {
            type: 'boolean',
            description: 'Preview gc counts without deleting files (op="gc").',
          },
        },
        ['op'],
      ),
      execute(args, exec) {
        try {
          const store = getStore(exec?.cwd)
          const op = String(args.op ?? '')
          const galley = withGalley(exec)
          if (op === 'list') {
            return asReceipt({
              ok: true,
              cwd: store.cwd,
              plates: store.list().map((p) => ({
                id: p.id,
                kind: p.kind,
                title: p.title,
                size: p.size,
                widthPx: p.widthPx,
                heightPx: p.heightPx,
                updatedAt: p.updatedAt,
                mountedIn: p.mountedIn,
              })),
            })
          }
          if (op === 'stage') {
            const plateId = str(args.plateId)
            if (!plateId) {
              return asReceipt({ ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            }
            const staged = store.stagePlate(plateId, {
              packetId: str(args.packetId),
              sessionId: exec?.sessionId,
              galley,
            })
            notifyMutate(store.cwd)
            return asReceipt({ ok: true, plateId, staged })
          }
          if (op === 'insert') {
            const plateId = str(args.plateId)
            if (!plateId) {
              return asReceipt({ ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            }
            return Promise.resolve(
              store.insertPlateIntoPacket(plateId, {
                packetId: str(args.packetId),
                sessionId: exec?.sessionId,
                galley,
              }),
            )
              .then(({ staged, insertedBlockId }) => {
                notifyMutate(store.cwd)
                return asReceipt({ ok: true, plateId, staged, insertedBlockId })
              })
              .catch((err) => asReceipt(errReceipt(err)))
          }
          if (op === 'export') {
            const plateId = str(args.plateId)
            if (!plateId) {
              return asReceipt({ ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            }
            const exportSubdir =
              exec?.sessionId && galley?.getSessionExportFolder
                ? galley.getSessionExportFolder(store.cwd, exec.sessionId) ?? undefined
                : undefined
            return asReceipt(store.exportPlate(plateId, str(args.filename), { exportSubdir }))
          }
          if (op === 'delete') {
            const plateId = str(args.plateId)
            if (!plateId) {
              return asReceipt({ ok: false, code: 'PLATES_INVALID_ID', message: 'plateId required.' })
            }
            const res = store.deletePlate(plateId, { galley })
            notifyMutate(store.cwd)
            return asReceipt(res)
          }
          if (op === 'gc') {
            const dryRun = bool(args.dryRun)
            const res = store.runHousekeeping({ galley, dryRun })
            if (!args.dryRun) notifyMutate(store.cwd)
            return asReceipt({ ok: true, ...res })
          }
          return asReceipt({ ok: false, code: 'PLATES_INVALID_SPEC', message: `Unknown op "${op}".` })
        } catch (e) {
          return asReceipt(errReceipt(e))
        }
      },
    },
  ]

  return {
    category: 'plates',
    listTailTools() {
      return tools
    },
    async executeTailTool(name, args, exec) {
      const tool = tools.find((t) => t.name === name)
      if (!tool) {
        return { ok: false, code: 'PLATES_UNKNOWN_TOOL', message: `Unknown tail tool "${name}".` }
      }
      return tool.execute(args, exec)
    },
    renderPlate(spec) {
      return compilePlate(spec)
    },
    getStore,
    checkPlatesLayout(packet, _cwd) {
      const warnings: GalleyPreflightWarningLike[] = []
      for (const sheetId of packet.sheetOrder) {
        const sheet = packet.sheets[sheetId]
        if (!sheet) continue
        for (const block of sheet.blocks) {
          const assetId = block.slot?.asset?.id
          if (assetId && !(assetId in (packet.assets ?? {}))) {
            warnings.push({
              code: 'PLATES_MISSING_ASSET',
              severity: 'error',
              sheetId: sheet.id,
              blockId: block.id,
              message: `Block ${block.id} references missing asset "${assetId}".`,
            })
          }
          const mode = block.slot?.mode
          const aid = block.slot?.asset?.id
          if (
            (mode === 'media-right' || mode === 'media-left') &&
            aid &&
            packet.assets?.[aid]?.mimeType === 'image/svg+xml' &&
            (packet.assets[aid]!.widthPx ?? 0) >= 500
          ) {
            const widthPx = packet.assets[aid]!.widthPx ?? 0
            warnings.push({
              code: 'PLATES_WIDE_SVG_IN_SIDE_SLOT',
              severity: 'warn',
              sheetId: sheet.id,
              blockId: block.id,
              message: `Block ${block.id} squeezes a wide vector plate (${widthPx}px) into a 35% side slot; use slot mode "media-below" or re-render the plate with size="side".`,
            })
          }
        }
      }
      return warnings
    },
  }
}
