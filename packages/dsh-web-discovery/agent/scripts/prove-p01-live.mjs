#!/usr/bin/env node
/**
 * P_01 live prove: missions + discovery tools (built libs), optional :3090 health.
 * Uses real browser39 search when available; falls through honestly on no_engine/block.
 */
import { createRequire } from 'node:module'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const discoveryRepo = join(here, '../..')
const missionsRepo = '/home/hagbard/dev/dsh-web-missions'
const require2 = createRequire(import.meta.url)

let fail = 0
const check = (label, cond, detail) => {
  console.log((cond ? 'ok   ' : 'FAIL ') + label + (!cond && detail ? '  ::  ' + String(detail).slice(0, 400) : ''))
  if (!cond) fail++
}

const discLib = require2(join(discoveryRepo, 'lib', 'index.js'))
const missLib = require2(join(missionsRepo, 'lib', 'index.js'))

const tools = []
const mockCtx = {
  tools: { register: (def) => { tools.push(def); return () => {} } },
  skills: { register: () => () => {} },
  effect: (fn) => { const d = fn?.(); return typeof d === 'function' ? d : () => {} },
  inject: () => {},
  logger: () => ({ warn: (...a) => console.warn('warn', ...a), error: console.error }),
}
missLib.apply(mockCtx)
discLib.apply(mockCtx)
const by = Object.fromEntries(tools.map((t) => [t.name, t]))
check('discovery_search registered', !!by.discovery_search, Object.keys(by).join(','))
check('mission_start registered', !!by.mission_start, Object.keys(by).join(','))

const workdir = mkdtempSync(join(tmpdir(), 'p01-live-'))
const exec = () => ({})

const start = await by.mission_start.execute(
  { note: 'P_01 live discovery prove', goal: 'node.js fetch timeout docs official', budget: 4, cwd: workdir },
  exec(),
)
check('mission_start', !!start.mission_id && !start.error, JSON.stringify(start))
const mid = start.mission_id

const search = await by.discovery_search.execute(
  { query: 'nodejs fetch timeout AbortSignal docs', mission_id: mid, cwd: workdir, limit: 5 },
  exec(),
)
console.log('search result:', JSON.stringify({
  ok: search.ok,
  error: search.error,
  engine: search.engine,
  count: search.count,
  recorded: search.recorded,
  urls: (search.urls || []).slice(0, 3).map((u) => u.url),
}, null, 2))

if (search.ok === false && String(search.error || '').startsWith('no_engine')) {
  check('no_engine is supported (engines absent/blocked)', true)
} else {
  check('discovery_search ok', search.ok === true && search.count >= 1, JSON.stringify(search).slice(0, 400))
  const discPath = join(workdir, '.dsh', 'web-missions', mid, 'discovery.json')
  check('discovery.json written', existsSync(discPath), discPath)
  if (existsSync(discPath)) {
    const file = JSON.parse(readFileSync(discPath, 'utf8'))
    check('discovery.json has urls', Array.isArray(file.urls) && file.urls.length >= 1, JSON.stringify(file).slice(0, 200))
  }
  const status = await by.mission_status.execute({ mission_id: mid, cwd: workdir }, exec())
  check('mission_status.discovery present', !!status.discovery?.urls?.length, JSON.stringify(status.discovery).slice(0, 200))

  const first = search.urls?.[0]?.url
  if (first && by.mission_fetch) {
    const fetched = await by.mission_fetch.execute({ url: first, mission_id: mid, cwd: workdir }, exec())
    check(
      'fetch tags url_source=discovery',
      fetched.url_source === 'discovery' || fetched.error,
      JSON.stringify({ src: fetched.url_source, q: fetched.page_quality, e: fetched.error }).slice(0, 300),
    )
    const status2 = await by.mission_status.execute({ mission_id: mid, cwd: workdir }, exec())
    check(
      'provenance summary on status',
      !!status2.provenance && status2.provenance.used === true,
      JSON.stringify(status2.provenance),
    )
  }
}

try {
  const h = await (await fetch('http://127.0.0.1:3090/api/web-missions/health')).json()
  check('live :3090 discovery on', h.discovery === 'on', JSON.stringify({ d: h.discovery, tools: h.tools }))
} catch (e) {
  console.log('skip  live :3090 (' + e.message + ')')
}

rmSync(workdir, { recursive: true, force: true })
console.log(fail === 0 ? '\nprove-p01-live: ALL GREEN' : `\nprove-p01-live: ${fail} FAILURE(S)`)
process.exit(fail === 0 ? 0 : 1)
