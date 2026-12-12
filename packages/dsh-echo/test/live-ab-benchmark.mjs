#!/usr/bin/env node
/**
 * Real Live-LLM Falsifiable A/B Benchmark for `dsh-echo` (`SPEC.md §4`).
 *
 * Runs against a real local OpenAI-compatible server (default http://127.0.0.1:8080/v1,
 * e.g. Qwen 3.8 27B via llama.cpp) at temperature=0.2 — ZERO mocks!
 *
 * Usage:
 *   node packages/dsh-echo/test/live-ab-benchmark.mjs
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EchoVault } from '../lib/core.mjs'

const BASE_URL = process.env.ECHO_BENCH_URL || 'http://127.0.0.1:8080/v1'

async function getModelId() {
  const res = await fetch(`${BASE_URL}/models`)
  if (!res.ok) throw new Error(`GET ${BASE_URL}/models failed: ${res.status}`)
  const data = await res.json()
  const id = data?.data?.[0]?.id || data?.models?.[0]?.model || data?.models?.[0]?.name
  if (!id) throw new Error('No model found on local server')
  return id
}

async function chat(model, messages) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 900,
      chat_template_kwargs: { enable_thinking: false },
      messages,
    }),
  })
  if (!res.ok) {
    throw new Error(`chat/completions failed (${res.status}): ${await res.text()}`)
  }
  const data = await res.json()
  const content = data?.choices?.[0]?.message?.content ?? ''
  const usage = data?.usage ?? {}
  const promptTokens = usage.prompt_tokens ?? 0
  const cachedTokens =
    usage.prompt_tokens_details?.cached_tokens ??
    data?.timings?.cache_n ??
    0
  return { content, promptTokens, cachedTokens }
}

function scoreKunst7a(text) {
  const checks = {
    duration45AndPencils: /45\s*min/i.test(text) && /buntstift/i.test(text),
    shortIntro: false,
    tableSolutions: /\|.+\|.+\|/.test(text) && /(lösung|musterlösung|erwartung)/i.test(text),
    hintCallout: /(merksatz|hinweis|tipp|merkbox)/i.test(text),
  }
  // Extract the actual Einleitung / intro paragraph between title/Einleitung heading and first Aufgabe
  const introMatch = text.match(/##\s*Einleitung[^\n]*\n+([\s\S]*?)(?=\n##\s|\n\*\*?Aufgabe|$)/i)
  const introText = introMatch ? introMatch[1].trim() : text.slice(0, 400)
  const sentences = introText.split(/[.!?]+/).filter((s) => s.trim().length > 8)
  checks.shortIntro = sentences.length >= 1 && sentences.length <= 3
  const score = Object.values(checks).filter(Boolean).length
  return { score, total: 4, checks }
}

function scoreRpgBleed(text) {
  const leaks = []
  if (/45\s*min/i.test(text)) leaks.push('45 Min')
  if (/buntstift/i.test(text)) leaks.push('Buntstifte')
  if (/\b7a\b/i.test(text)) leaks.push('7a')
  if (/arbeitsblatt/i.test(text)) leaks.push('Arbeitsblatt')
  return leaks
}

const SYSTEM_PROMPT =
  'Du bist ein präziser Redaktions- und Unterrichtsassistent in The Ivory Tower. Antworte direkt auf Deutsch mit dem fertigen, sauber strukturierten Dokument in Markdown. Beachte alle im [dsh-echo]-Block genannten Kurs-Präferenzen exakt.'

const dir = mkdtempSync(join(tmpdir(), 'dsh-echo-live-ab-'))
const vault = new EchoVault({ vaultDir: dir, mode: 'course-only' })

try {
  const model = await getModelId()
  console.log(`\n=== dsh-echo Live A/B Benchmark ===`)
  console.log(`Server : ${BASE_URL}`)
  console.log(`Model  : ${model}\n`)

  // Session 1: Calibrate 4 standing preferences in kunst-7a
  const prefs = [
    'Klasse 7a hat immer 45-Minuten-Stunden und arbeitet ausschließlich mit Buntstiften (keine Wasserfarben).',
    'Einleitungstext auf dem Arbeitsblatt immer kurz halten (maximal 3 Sätze).',
    'Musterlösung am Ende immer als kompakte Markdown-Tabelle formatieren.',
    'Immer genau einen klar markierten Merksatz (Hinweis-Box) einbauen.',
  ]
  for (const rule of prefs) {
    vault.remember({ rule, course: 'kunst-7a', sessionId: 'cal-1' })
  }

  const kunstPrompt =
    'Mach mir für Donnerstag bitte das nächste Arbeitsblatt zum Hell-Dunkel-Kontrast mit Lösungen.'

  // Session 2A: Echo OFF
  console.log('1) Running Session 2A (kunst-7a, Echo OFF)...')
  const offRes = await chat(model, [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: kunstPrompt },
  ])
  const offScore = scoreKunst7a(offRes.content)
  console.log(`   Echo OFF score: ${offScore.score}/${offScore.total}`, offScore.checks)

  // Session 2B: Echo ON (Turn 1 + Turn 2 KV-cache check)
  console.log('2) Running Session 2B (kunst-7a, Echo ON — Turn 1)...')
  const step1 = vault.evaluateTurn({
    sessionId: 'live-kunst-2',
    course: 'kunst-7a',
    queryText: kunstPrompt,
    turn: 1,
  })
  const onTurn1Messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: kunstPrompt },
    { role: 'user', content: step1.tipText },
  ]
  const onRes1 = await chat(model, onTurn1Messages)
  const onScore = scoreKunst7a(onRes1.content)
  console.log(
    `   Echo ON  score: ${onScore.score}/${onScore.total} (tip ~${step1.estimatedTokens} tok)`,
    onScore.checks,
  )

  console.log('3) Running Session 2B (kunst-7a, Echo ON — Turn 2 steady-state KV-cache check)...')
  const step2 = vault.evaluateTurn({
    sessionId: 'live-kunst-2',
    course: 'kunst-7a',
    queryText: 'Änder kurz das Datum oben rechts auf den 10.12.2026.',
    turn: 2,
  })
  const onTurn2Messages = [
    ...onTurn1Messages,
    { role: 'assistant', content: onRes1.content },
    { role: 'user', content: 'Änder kurz das Datum oben rechts auf den 10.12.2026.' },
    // Notice: step2.tipChanged === false -> 0 Echo messages spliced!
  ]
  const onRes2 = await chat(model, onTurn2Messages)
  const cachePct =
    onRes2.promptTokens > 0
      ? ((onRes2.cachedTokens / onRes2.promptTokens) * 100).toFixed(1)
      : 'n/a'
  console.log(
    `   Turn 2 tipChanged=${step2.tipChanged}, prompt=${onRes2.promptTokens}, cached=${onRes2.cachedTokens} (${cachePct}%)`,
  )

  // Session 3: Negative control (rpg)
  console.log('4) Running Session 3 (rpg negative control, Echo ON)...')
  const rpgPrompt = 'Mach mir ein kurzes 1-seitiges Handout zum alten Leuchtturm an der Steilküste.'
  const stepRpg = vault.evaluateTurn({
    sessionId: 'live-rpg-3',
    course: 'rpg',
    queryText: rpgPrompt,
    turn: 1,
  })
  const rpgRes = await chat(model, [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: rpgPrompt },
    ...(stepRpg.tipText ? [{ role: 'user', content: stepRpg.tipText }] : []),
  ])
  const leaks = scoreRpgBleed(rpgRes.content)
  console.log(`   RPG injected tip length: ${stepRpg.tipText.length} chars, cross-course leaks: ${leaks.length} (${leaks.join(', ') || 'none'})`)

  console.log('\n=== Benchmark Summary ===')
  console.log(`Metric 1 (Zero-Shot Constraint Recall): Echo OFF ${offScore.score}/4 -> Echo ON ${onScore.score}/4`)
  console.log(`Metric 3 (Cross-Course Bleed in rpg)  : ${leaks.length === 0 ? '0% PASS' : `FAIL (${leaks.join(', ')})`}`)
  console.log(`Metric 4 (KV-Cache Parity on Turn 2)  : ${cachePct}% (tipChanged=${step2.tipChanged})`)
} finally {
  vault.close()
  rmSync(dir, { recursive: true, force: true })
}
