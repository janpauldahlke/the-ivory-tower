#!/usr/bin/env node
/**
 * Ivory Tower — Multi-Day Local GPU, ISO-27001 RZ & OpenRouter Session Telemetry Scanner.
 *
 * Why this exists:
 * `llama-server` (`llama-dsh` / `local-coder`) streams verbose stdout to the terminal and resets
 * its `/metrics` Prometheus counters on every model switch/restart — it does NOT persist multi-day
 * usage logs on disk. However, DeepSeek Harness (`dsh`) persists every completed LLM step inside
 * `<DSH_HOME>/sessions/<workspace>/<session>/session.v4.jsonl.zstd` with millisecond timestamps
 * (`step/start.time` -> `assistant/message.time`) and exact `llama-server` / provider token counts
 * (`inputTokens`, `cacheReadTokens`, `outputTokens`, `totalTokens`).
 *
 * This script decompresses all local DSH session archives in memory via Node 24's built-in
 * `zlib.zstdDecompressSync` (~400 ms total, strictly read-only, zero prompts/paths/IDs exported)
 * and writes a PII-free aggregate snapshot to `techtalk/dsh-session-telemetry.json`.
 *
 * Usage:
 *   node techtalk/scan-dsh-telemetry.mjs [--since 2026-11-25] [--write] [--include-active]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zstdDecompressSync } from 'node:zlib'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outJsonPath = join(__dirname, 'dsh-session-telemetry.json')

const argv = process.argv.slice(2)
const writeOut = argv.includes('--write')
const includeActive = argv.includes('--include-active')
const sinceIdx = argv.indexOf('--since')
const sinceIso = sinceIdx >= 0 && argv[sinceIdx + 1] ? argv[sinceIdx + 1] : '2026-11-25'
const sinceMs = Date.parse(`${sinceIso}T00:00:00Z`)
const activeGuardMs = includeActive ? 0 : 30_000

const home = homedir()
const DSH_HOMES = [
  { id: 'dsh-coder-3080', path: join(home, '.dsh') },
  { id: 'dsh-studio-3088', path: join(home, '.dsh-ivory') },
  { id: 'electron-0.2.0', path: join(home, '.config', 'ivory-desktop', 'dsh-home') },
  { id: 'electron-0.2.1+', path: join(home, '.config', 'Ivory Tower', 'dsh-home') },
  {
    id: 'macos-electron',
    path: join(home, 'Library', 'Application Support', 'Ivory Tower', 'dsh-home'),
  },
]

function normalizeModelLabel(rawModel) {
  if (!rawModel || typeof rawModel !== 'string') return 'unknown'
  if (rawModel.includes('/') && rawModel.endsWith('.gguf')) {
    return basename(rawModel)
  }
  return rawModel
}

function classifyLane(provider) {
  if (provider === 'llama-local' || provider === 'ollama-local') return 'local-gpu'
  if (provider === 'pauline' || provider === 'pauline-compact' || provider === 'akqui-litellm') {
    return 'iso27001-rz'
  }
  return 'cloud-api'
}

export function scanDshSessionTelemetry() {
  const byModel = new Map()
  const byDay = new Map()
  let scannedArchives = 0
  let skippedActiveOrPartial = 0
  const nowMs = Date.now()

  for (const root of DSH_HOMES) {
    const sessionsDir = join(root.path, 'sessions')
    if (!existsSync(sessionsDir)) continue

    for (const wsName of readdirSync(sessionsDir)) {
      const wsPath = join(sessionsDir, wsName)
      let wsStat
      try {
        wsStat = statSync(wsPath)
      } catch {
        continue
      }
      if (!wsStat.isDirectory()) continue

      for (const sessName of readdirSync(wsPath)) {
        const sessDir = join(wsPath, sessName)
        const zstPath = join(sessDir, 'session.v4.jsonl.zstd')
        const rawPath = join(sessDir, 'session.v4.jsonl')
        const target = existsSync(zstPath) ? zstPath : existsSync(rawPath) ? rawPath : null
        if (!target) continue

        let st
        try {
          st = statSync(target)
        } catch {
          continue
        }
        if (st.mtimeMs < sinceMs) continue
        if (activeGuardMs > 0 && nowMs - st.mtimeMs < activeGuardMs) {
          skippedActiveOrPartial += 1
          continue
        }

        let content = ''
        try {
          const buf = readFileSync(target)
          content = target.endsWith('.zstd')
            ? zstdDecompressSync(buf).toString('utf8')
            : buf.toString('utf8')
        } catch {
          skippedActiveOrPartial += 1
          continue
        }

        scannedArchives += 1
        const stepStarts = new Map()
        let curProvider = 'unknown'
        let curModel = 'unknown'

        for (const line of content.split('\n')) {
          if (!line.trim()) continue
          let ev
          try {
            ev = JSON.parse(line)
          } catch {
            continue
          }

          if (ev.type === 'model/selection' && ev.data) {
            curProvider = ev.data.provider || curProvider
            curModel = ev.data.model || curModel
          } else if (ev.type === 'request/header' && ev.data?.header?.config) {
            curProvider = ev.data.header.config.provider || curProvider
            curModel = ev.data.header.config.model || curModel
          } else if (ev.type === 'step/start' && ev.data) {
            stepStarts.set(`${ev.data.turn}:${ev.data.step}`, Number(ev.time || 0))
          } else if (ev.type === 'assistant/message' && ev.data) {
            const tEnd = Number(ev.time || 0)
            if (tEnd > 0 && tEnd < sinceMs) continue

            const src = ev.data.message?.source
            const provider = src?.provider || curProvider
            const model = normalizeModelLabel(src?.model || curModel)
            const lane = classifyLane(provider)

            const tStart = stepStarts.get(`${ev.data.turn}:${ev.data.step}`) ?? tEnd
            const stepMs =
              tEnd >= tStart && tEnd - tStart <= 10 * 60_000 ? tEnd - tStart : 0

            const u = ev.data.usage || ev.data.message?.usage || {}
            const inputTok = Number(u.inputTokens ?? u.input ?? 0)
            const cacheReadTok = Number(
              u.cacheReadTokens ?? u.cachedInputTokens ?? u.cacheRead ?? 0,
            )
            const outputTok = Number(u.outputTokens ?? u.output ?? 0)
            const totalTok =
              Number(u.totalTokens ?? 0) || inputTok + cacheReadTok + outputTok

            const modelKey = `${lane}|${provider}|${model}`
            const m = byModel.get(modelKey) ?? {
              lane,
              provider,
              model,
              sessions: new Set(),
              steps: 0,
              activeMs: 0,
              inputTok: 0,
              cacheReadTok: 0,
              outputTok: 0,
              totalTok: 0,
            }
            m.sessions.add(sessName)
            m.steps += 1
            m.activeMs += stepMs
            m.inputTok += inputTok
            m.cacheReadTok += cacheReadTok
            m.outputTok += outputTok
            m.totalTok += totalTok
            byModel.set(modelKey, m)

            if (tEnd > 0) {
              // Group by Europe/Berlin local calendar date (+01:00 CET in Nov)
              const berlinDate = new Date(tEnd + 3600_000).toISOString().slice(0, 10)
              const d = byDay.get(berlinDate) ?? {
                date: berlinDate,
                localSteps: 0,
                localActiveMs: 0,
                localTotalTok: 0,
                localCacheReadTok: 0,
                localOutputTok: 0,
                localFirstMs: null,
                localLastMs: null,
                rzSteps: 0,
                rzActiveMs: 0,
                rzTotalTok: 0,
                cloudSteps: 0,
                cloudActiveMs: 0,
                cloudTotalTok: 0,
              }
              if (lane === 'local-gpu') {
                d.localSteps += 1
                d.localActiveMs += stepMs
                d.localTotalTok += totalTok
                d.localCacheReadTok += cacheReadTok
                d.localOutputTok += outputTok
                const startEst = tEnd - stepMs
                d.localFirstMs =
                  d.localFirstMs === null ? startEst : Math.min(d.localFirstMs, startEst)
                d.localLastMs =
                  d.localLastMs === null ? tEnd : Math.max(d.localLastMs, tEnd)
              } else if (lane === 'iso27001-rz') {
                d.rzSteps += 1
                d.rzActiveMs += stepMs
                d.rzTotalTok += totalTok
              } else {
                d.cloudSteps += 1
                d.cloudActiveMs += stepMs
                d.cloudTotalTok += totalTok
              }
              byDay.set(berlinDate, d)
            }
          }
        }
      }
    }
  }

  const models = [...byModel.values()]
    .map((m) => {
      const promptTok = m.inputTok + m.cacheReadTok
      return {
        lane: m.lane,
        provider: m.provider,
        model: m.model,
        sessions: m.sessions.size,
        steps: m.steps,
        activeMinutes: Number((m.activeMs / 60_000).toFixed(1)),
        activeHours: Number((m.activeMs / 3_600_000).toFixed(2)),
        inputTokens: m.inputTok,
        cacheReadTokens: m.cacheReadTok,
        outputTokens: m.outputTok,
        totalTokens: m.totalTok,
        kvCacheHitPct:
          promptTok > 0 ? Number(((m.cacheReadTok / promptTok) * 100).toFixed(1)) : 0,
      }
    })
    .sort((a, b) => b.totalTokens - a.totalTokens)

  const daily = [...byDay.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      date: d.date,
      localSteps: d.localSteps,
      localActiveMinutes: Number((d.localActiveMs / 60_000).toFixed(1)),
      localWindowSpanHours:
        d.localFirstMs !== null && d.localLastMs !== null
          ? Number(((d.localLastMs - d.localFirstMs) / 3_600_000).toFixed(1))
          : 0,
      localTotalTokens: d.localTotalTok,
      localCacheReadTokens: d.localCacheReadTok,
      localOutputTokens: d.localOutputTok,
      rzSteps: d.rzSteps,
      rzActiveMinutes: Number((d.rzActiveMs / 60_000).toFixed(1)),
      rzTotalTokens: d.rzTotalTok,
      cloudSteps: d.cloudSteps,
      cloudActiveMinutes: Number((d.cloudActiveMs / 60_000).toFixed(1)),
      cloudTotalTokens: d.cloudTotalTok,
    }))

  return {
    schema: 'ivory-dsh-session-telemetry/v1',
    sinceDate: sinceIso,
    scannedAt: new Date().toISOString(),
    scannedArchives,
    skippedActiveOrPartial,
    models,
    daily,
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const report = scanDshSessionTelemetry()
  if (writeOut) {
    writeFileSync(outJsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    console.log(`[scan-dsh-telemetry] wrote ${outJsonPath} (${report.scannedArchives} session archives scanned)`)
  }
  console.log('\n### Local CUDA (:8080) & ISO-27001 RZ Daily Runtime Reconstruction\n')
  console.log(
    '| Date (CET) | `:8080` Active GPU Min | `:8080` Span Hrs | `:8080` Steps | `:8080` Tokens (Cache Read) | ISO-27001 RZ Min / Tokens | OpenRouter `dsh` Tokens |',
  )
  console.log('|---|---:|---:|---:|---:|---:|---:|')
  for (const d of report.daily) {
    console.log(
      `| \`${d.date}\` | **${d.localActiveMinutes}m** | ${d.localWindowSpanHours}h | ${d.localSteps} | **${(d.localTotalTokens / 1e6).toFixed(2)}M** (${(d.localCacheReadTokens / 1e6).toFixed(2)}M) | ${d.rzActiveMinutes}m / ${(d.rzTotalTokens / 1e6).toFixed(2)}M | ${(d.cloudTotalTokens / 1e6).toFixed(2)}M |`,
    )
  }

  console.log('\n### Per-Model DSH Session Totals\n')
  console.log(
    '| Lane | Provider | Model | Sessions | Steps | Active GPU/API Hrs | Total Tokens | KV Cache Hit |',
  )
  console.log('|---|---|---|---:|---:|---:|---:|---:|')
  for (const m of report.models) {
    console.log(
      `| \`${m.lane}\` | \`${m.provider}\` | \`${m.model}\` | ${m.sessions} | ${m.steps} | **${m.activeHours}h** (${m.activeMinutes}m) | **${(m.totalTokens / 1e6).toFixed(2)}M** | **${m.kvCacheHitPct}%** |`,
    )
  }
}
