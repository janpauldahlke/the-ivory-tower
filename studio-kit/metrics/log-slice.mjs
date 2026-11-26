#!/usr/bin/env node
/**
 * Append one structured engineering telemetry row to metrics/ledger.jsonl
 * (for budget tracking + company tech-talk data).
 *
 * Example:
 *   node studio-kit/metrics/log-slice.mjs \
 *     --brick dsh-fundus --slice m1-fts5 --engine cursor-auto \
 *     --wall-min 14 --turns 3 --steps 28 --tok-s 58.4 \
 *     --usd 0.00 --tests 18 --defects 1 --notes "Caught missing WAL pragma in review"
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ledgerPath = join(__dirname, '..', '..', 'metrics', 'ledger.jsonl')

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

const args = parseArgs(process.argv)
if (!args.brick || !args.slice || !args.engine) {
  console.error('Usage: log-slice.mjs --brick <name> --slice <id> --engine <carbon|cursor-auto|qwen38-local|openrouter> [--wall-min N] [--turns N] [--steps N] [--tok-s N] [--usd N] [--tests N] [--defects N] [--notes "..."]')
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
