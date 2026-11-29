#!/usr/bin/env node
/**
 * Manual P_02 measurement (not in npm test).
 * N queries → block rate, p50/p90 latency, links/reply, junk ratio.
 *
 * Usage: node scripts/measure-browser39.mjs [N]
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const require2 = createRequire(import.meta.url)
const pkgJson = require2.resolve('@aquintanar/browser39/package.json')
const binJs = join(dirname(pkgJson), 'bin.js')

const QUERIES = [
  'nodejs fetch timeout AbortSignal',
  'rust tokio timeout documentation',
  'TypeScript satisfies operator docs',
  'HTTP 429 rate limit retry-after',
  'Debian bookworm sources.list',
  'Was ist AbortController MDN',
  'obscure zxcvbn entropy estimate paper',
  'github actions cache key prefix',
  'python urllib3 timeout connect read',
  'css :has selector browser support',
]

const N = Math.min(Number(process.argv[2]) || QUERIES.length, QUERIES.length)
const { spawn } = await import('node:child_process')

function runSearch(query) {
  return new Promise((resolve) => {
    const t0 = performance.now()
    const child = spawn(process.execPath, [binJs, 'search', query, '--output', 'json', '--no-persist'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => { stdout += d })
    child.stderr.on('data', (d) => { stderr += d })
    child.on('close', (code) => {
      const ms = performance.now() - t0
      let page = null
      try { page = JSON.parse(stdout) } catch { /* */ }
      resolve({ query, ms, code, page, stderr: stderr.slice(-200) })
    })
  })
}

const rows = []
for (let i = 0; i < N; i++) {
  const q = QUERIES[i]
  process.stderr.write(`… ${i + 1}/${N} ${q}\n`)
  const r = await runSearch(q)
  const status = r.page?.status ?? null
  const links = Array.isArray(r.page?.links) ? r.page.links.length : 0
  const blocked = status === 202 || (status != null && (status < 200 || status >= 300))
  rows.push({ query: q, ms: Math.round(r.ms), status, links, blocked, code: r.code })
}

const lat = rows.map((r) => r.ms).sort((a, b) => a - b)
const p = (q) => lat[Math.min(lat.length - 1, Math.floor(q * (lat.length - 1)))] ?? null
const blocked = rows.filter((r) => r.blocked).length
const summary = {
  n: rows.length,
  block_rate: rows.length ? blocked / rows.length : 0,
  p50_ms: p(0.5),
  p90_ms: p(0.9),
  links_mean: rows.length ? rows.reduce((s, r) => s + r.links, 0) / rows.length : 0,
  rows,
}

const outDir = join(root, 'scripts/fixtures/browser39')
mkdirSync(outDir, { recursive: true })
const outPath = join(outDir, `measure-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
writeFileSync(outPath, JSON.stringify(summary, null, 2))
console.log(JSON.stringify({ outPath, block_rate: summary.block_rate, p50_ms: summary.p50_ms, p90_ms: summary.p90_ms, links_mean: summary.links_mean }, null, 2))
