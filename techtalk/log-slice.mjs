#!/usr/bin/env node
/**
 * Ivory Tower — Engineering & Tech-Talk Telemetry CLI (`techtalk/ledger.jsonl` + Cursor CSV).
 *
 * Modes:
 * 1. Append one slice row (NOTE: `--tests` is INCREMENTAL new tests added in this slice!):
 *    node techtalk/log-slice.mjs \
 *      --brick dsh-morgue --slice wave7 --engine cursor-auto \
 *      --wall-min 9 --usd 0.00 --tests 22 --defects 0 --notes "..."
 *
 * 2. Print curated Markdown summary tables (by Engine Lane + Cursor CSV Token Audit + by Brick):
 *    node techtalk/log-slice.mjs --summary
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ledgerPath = join(__dirname, 'ledger.jsonl')
const cursorCsvPath = join(__dirname, 'cursor-usage-events-2026-11-29.csv')
const dshTelemetryPath = join(__dirname, 'dsh-session-telemetry.json')

function parseArgs(argv) {
  const out = {}
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const k = a.slice(2)
    const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true'
    out[k] = v
  }
  return out
}

function parseCsvLine(line) {
  const out = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i += 1
      } else if (ch === '"') {
        inQ = false
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      inQ = true
    } else if (ch === ',') {
      out.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out
}

function readLedger() {
  if (!existsSync(ledgerPath)) return []
  return readFileSync(ledgerPath, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l))
}

function summarizeCursorCsv() {
  if (!existsSync(cursorCsvPath)) return null
  const lines = readFileSync(cursorCsvPath, 'utf8').trim().split(/\r?\n/)
  if (lines.length < 2) return null
  const headers = parseCsvLine(lines[0])
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]))
  const byModel = new Map()
  let totalEvents = 0
  let totalTok = 0
  let totalCacheRead = 0
  let totalInput = 0
  let totalOut = 0

  for (const rawLine of lines.slice(1)) {
    if (!rawLine.trim()) continue
    const r = parseCsvLine(rawLine)
    const model = r[idx.Model] || 'unknown'
    const inCacheWrite = Number(r[idx['Input (w/ Cache Write)']] || 0)
    const inNoCache = Number(r[idx['Input (w/o Cache Write)']] || 0)
    const cacheRead = Number(r[idx['Cache Read']] || 0)
    const outTok = Number(r[idx['Output Tokens']] || 0)
    const tot = Number(r[idx['Total Tokens']] || 0)

    const bucket =
      model === 'auto'
        ? 'Cursor Auto (Lane-2 Welders)'
        : model.includes('fable')
          ? 'Claude Fable 5.2 Max (2× Audits)'
          : model.includes('carbon')
            ? 'Gemini 4 Carbon (Early Cursor Days 1–3)'
            : model

    const m = byModel.get(bucket) ?? {
      events: 0,
      inputFresh: 0,
      cacheRead: 0,
      outputTok: 0,
      totalTok: 0,
    }
    m.events += 1
    m.inputFresh += inCacheWrite + inNoCache
    m.cacheRead += cacheRead
    m.outputTok += outTok
    m.totalTok += tot
    byModel.set(bucket, m)

    totalEvents += 1
    totalInput += inCacheWrite + inNoCache
    totalCacheRead += cacheRead
    totalOut += outTok
    totalTok += tot
  }

  return { byModel, totalEvents, totalInput, totalCacheRead, totalOut, totalTok }
}

function fmtMillions(n) {
  return `${(n / 1_000_000).toFixed(2)}M`
}

function printSummary() {
  const rows = readLedger()
  if (rows.length === 0) {
    console.log('[ivory-metrics] ledger is empty.')
    return
  }

  const byEngine = new Map()
  const byBrick = new Map()

  for (const r of rows) {
    const eng = byEngine.get(r.engine) ?? { slices: 0, wallMin: 0, usd: 0, tests: 0, defects: 0 }
    eng.slices += 1
    eng.wallMin += Number(r.wall_min ?? 0)
    eng.usd += Number(r.est_usd ?? 0)
    eng.tests += Number(r.tests_added ?? 0)
    eng.defects += Number(r.review_defects_found ?? 0)
    byEngine.set(r.engine, eng)

    const br = byBrick.get(r.brick) ?? {
      slices: 0,
      wallMin: 0,
      usd: 0,
      tests: 0,
      defects: 0,
      engines: new Set(),
    }
    br.slices += 1
    br.wallMin += Number(r.wall_min ?? 0)
    br.usd += Number(r.est_usd ?? 0)
    br.tests += Number(r.tests_added ?? 0)
    br.defects += Number(r.review_defects_found ?? 0)
    br.engines.add(r.engine)
    byBrick.set(r.brick, br)
  }

  const RESERVE_USD = 250.0
  const openRouterUsd = byEngine.get('carbon')?.usd ?? 0
  const fableSubPoolUsd = byEngine.get('fable-5.2-max')?.usd ?? 0

  console.log('### 1. Ivory Tower — Multi-Engine Division of Labor (Slice Ledger)\n')
  console.log(
    '| Engine Lane | Slices | Wall Min | Incremental Tests | Review/Seam Defects Caught | Out-of-Pocket / Sub Pool |',
  )
  console.log('|---|---:|---:|---:|---:|---:|')
  for (const [engine, s] of byEngine.entries()) {
    const costLabel =
      engine === 'carbon'
        ? `$${s.usd.toFixed(2)} (OpenRouter)`
        : engine === 'fable-5.2-max'
          ? `$0.00 overage ($${s.usd.toFixed(2)} of $20 sub)`
          : engine === 'cursor-auto'
            ? '$0.00 (Cursor Pro Included)'
            : '$0.00 (Local GPU / RZ)'
    console.log(
      `| \`${engine}\` | ${s.slices} | ${s.wallMin.toFixed(1)} | ${s.tests} | ${s.defects} | ${costLabel} |`,
    )
  }

  console.log(
    `\n**OpenRouter Pay-As-You-Go Spend:** **\`$${openRouterUsd.toFixed(2)} / $${RESERVE_USD.toFixed(2)}\`** (\`${((openRouterUsd / RESERVE_USD) * 100).toFixed(1)}%\` — \`$${(RESERVE_USD - openRouterUsd).toFixed(2)}\` remaining) + **\`$20.00/mo\` Cursor Pro flat subscription (\`$0.00\` overage)** + **\`$0.00\` local GPU (` +
      '`Qwen 3.8 27B`, `Inkling-2-Mini`)**.',
  )

  const cursorStats = summarizeCursorCsv()
  if (cursorStats) {
    const overallPrompt = cursorStats.totalInput + cursorStats.totalCacheRead
    const overallHit = overallPrompt > 0 ? (cursorStats.totalCacheRead / overallPrompt) * 100 : 0
    console.log('\n### 2. Verified Cursor Pro Export (`cursor-usage-events-2026-11-29.csv`)\n')
    console.log(
      '| Cursor Model Bucket | Events | Fresh Input | Cache Read | Output Tokens | Total Tokens | KV Cache Hit | Billed Overage |',
    )
    console.log('|---|---:|---:|---:|---:|---:|---:|---:|')
    for (const [bucket, m] of cursorStats.byModel.entries()) {
      const promptTok = m.inputFresh + m.cacheRead
      const hitPct = promptTok > 0 ? (m.cacheRead / promptTok) * 100 : 0
      console.log(
        `| ${bucket} | ${m.events} | ${fmtMillions(m.inputFresh)} | ${fmtMillions(m.cacheRead)} | ${(m.outputTok / 1_000).toFixed(1)}K | **${fmtMillions(m.totalTok)}** | **${hitPct.toFixed(1)}%** | **$0.00** (\`Included\`) |`,
      )
    }
    console.log(
      `| **Total (Nov 23–29)** | **${cursorStats.totalEvents}** | **${fmtMillions(cursorStats.totalInput)}** | **${fmtMillions(cursorStats.totalCacheRead)}** | **${(cursorStats.totalOut / 1_000_000).toFixed(2)}M** | **${fmtMillions(cursorStats.totalTok)}** | **${overallHit.toFixed(1)}%** | **$0.00** (in \`$20\` sub) |`,
    )
  }

  if (existsSync(dshTelemetryPath)) {
    const dshTel = JSON.parse(readFileSync(dshTelemetryPath, 'utf8'))
    console.log(
      `\n### 3. Reconstructed Local CUDA (:8080), ISO-27001 RZ & OpenRouter DSH Telemetry (\`scan-dsh-telemetry.mjs\`, ${dshTel.scannedArchives} archives)\n`,
    )
    console.log(
      '| Lane | Provider | Model | Sessions | Steps | Active GPU/API Hrs | Total Tokens | KV Cache Hit |',
    )
    console.log('|---|---|---|---:|---:|---:|---:|---:|')
    for (const m of dshTel.models ?? []) {
      console.log(
        `| \`${m.lane}\` | \`${m.provider}\` | \`${m.model}\` | ${m.sessions} | ${m.steps} | **${m.activeHours}h** (${m.activeMinutes}m) | **${fmtMillions(m.totalTokens)}** | **${m.kvCacheHitPct}%** |`,
      )
    }
  }

  console.log('\n### 4. Per-Brick Engineering Breakdown\n')
  console.log('| Brick | Engines | Slices | Wall Min | Tests | Defects Caught | OpenRouter / Sub USD |')
  console.log('|---|---|---:|---:|---:|---:|---:|')
  for (const [brick, b] of byBrick.entries()) {
    console.log(
      `| \`${brick}\` | ${[...b.engines].join(' + ')} | ${b.slices} | ${b.wallMin.toFixed(1)} | ${b.tests} | ${b.defects} | $${b.usd.toFixed(2)} |`,
    )
  }
  void fableSubPoolUsd
}

const args = parseArgs(process.argv)

if (args.summary === 'true' || args.report === 'true') {
  printSummary()
  process.exit(0)
}

if (!args.brick || !args.slice || !args.engine) {
  console.error(
    'Usage:\n' +
      '  log-slice.mjs --brick <name> --slice <id> --engine <carbon|cursor-auto|qwen38-local|fable-5.2-max> [--wall-min N] [--turns N] [--steps N] [--tok-s N] [--usd N] [--tests <incremental-N>] [--defects N] [--notes "..."]\n' +
      '  log-slice.mjs --summary',
  )
  process.exit(1)
}

const num = (v) => (v !== undefined ? Number(v) : null)
const row = {
  ts: new Date().toISOString(),
  brick: args.brick,
  slice: args.slice,
  engine: args.engine,
  wall_min: num(args['wall-min']),
  turns: num(args.turns),
  steps: num(args.steps),
  tok_s: num(args['tok-s']),
  est_usd: num(args.usd) ?? 0,
  tests_added: num(args.tests),
  review_defects_found: num(args.defects) ?? 0,
  notes: args.notes ?? '',
}

mkdirSync(dirname(ledgerPath), { recursive: true })
appendFileSync(ledgerPath, JSON.stringify(row) + '\n', 'utf8')
console.log('[ivory-metrics] recorded:', JSON.stringify(row))
