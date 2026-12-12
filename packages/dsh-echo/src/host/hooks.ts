/**
 * `dsh-echo` — KV-Cache-Safe `agent/pre-step` Hook & Passive Affirmative Observers.
 *
 * - `agent/pre-step` (`{ global: true }`): always delegates via `await next()`;
 *   appends at most 1 compact `[dsh-echo]` UserMessage ONLY when the HOT desk changes
 *   (0 messages spliced on steady-state turns / multi-step tool loops).
 * - `tools/result` (`{ global: true }`): captures 1 compact `settled_canon` trace
 *   per exported packet (`galley_export`).
 * - `ivory:galley-action` (`{ global: true }`): captures human-approved review notes
 *   as `approved_principle`; routes proposal rejections strictly to `stethoscope.jsonl`.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import {
  createObserverErrorTracker,
  type ObserverErrorTracker,
} from 'the-ivory-tower/host-kit'
import { PLUGIN, sanitizeCourseSlug, type EchoServiceLike } from '../core/index.ts'

const SAFE_PACKET_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/

function resolveSafeGalleyFile(cwd: string, packetId: string, filename: string): string | null {
  const cleanId = packetId.trim()
  if (!SAFE_PACKET_ID_RE.test(cleanId)) return null
  const galleyRoot = resolve(cwd, '.dsh', 'galley')
  const target = resolve(galleyRoot, cleanId, filename)
  if (!target.startsWith(`${galleyRoot}${sep}`)) return null
  return target
}

function flattenInlineBody(body: unknown): string {
  if (typeof body === 'string') return body.trim()
  if (!Array.isArray(body)) return ''
  const parts: string[] = []
  for (const node of body) {
    if (!node || typeof node !== 'object') continue
    const n = node as { v?: unknown; c?: unknown; hint?: unknown }
    if (typeof n.v === 'string') parts.push(n.v)
    else if (typeof n.hint === 'string') parts.push(n.hint)
    else if (Array.isArray(n.c)) parts.push(flattenInlineBody(n.c))
  }
  return parts.join('').replace(/\s+/g, ' ').trim()
}

function readGalleyAnnotationText(
  cwd: string,
  packetId: string,
  annotationId: string,
  observerErrors?: ObserverErrorTracker,
): string {
  try {
    const file = resolveSafeGalleyFile(cwd, packetId, 'annotations.json')
    if (!file || !existsSync(file)) return ''
    const arr = JSON.parse(readFileSync(file, 'utf8'))
    if (!Array.isArray(arr)) return ''
    const match = arr.find((a: unknown) => a && typeof a === 'object' && (a as { id?: string }).id === annotationId)
    return match ? flattenInlineBody((match as { body?: unknown }).body) : ''
  } catch (err) {
    observerErrors?.record('readGalleyAnnotationText', err)
    return ''
  }
}

function readGalleyPacketTitle(
  cwd: string,
  packetId: string,
  observerErrors?: ObserverErrorTracker,
): string {
  try {
    const file = resolveSafeGalleyFile(cwd, packetId, 'packet.json')
    if (!file || !existsSync(file)) return ''
    const pkt = JSON.parse(readFileSync(file, 'utf8')) as { title?: unknown }
    return typeof pkt?.title === 'string' ? pkt.title.trim() : ''
  } catch (err) {
    observerErrors?.record('readGalleyPacketTitle', err)
    return ''
  }
}

interface AgentLike {
  readonly sessionId?: string
  readonly turn?: number
  readonly session?: {
    readonly id?: string
    readonly header?: {
      readonly id?: string
      readonly cwd?: string
    }
  }
}

interface PreStepPayload {
  readonly agent?: AgentLike
  readonly messages?: readonly unknown[]
  readonly turn?: number
  readonly step?: number
}

interface PreStepDecision {
  readonly kind: string
  readonly messages?: readonly unknown[]
  readonly [key: string]: unknown
}

function extractSessionAndCourse(agent?: AgentLike): {
  sessionId: string | null
  course: string | null
} {
  const rawSid = agent?.sessionId ?? agent?.session?.id ?? agent?.session?.header?.id
  const sessionId = typeof rawSid === 'string' && rawSid.trim() ? rawSid.trim() : null
  const rawCwd = agent?.session?.header?.cwd
  const course = typeof rawCwd === 'string' && rawCwd.trim() ? sanitizeCourseSlug(rawCwd) : null
  return { sessionId, course }
}

function extractLatestUserPrompt(messages?: readonly unknown[]): { text: string; key: string } {
  if (!Array.isArray(messages) || messages.length === 0) return { text: '', key: '' }
  let userCount = 0
  let latestText = ''
  let latestId = ''
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i]
    if (!m || typeof m !== 'object') continue
    const obj = m as {
      id?: unknown
      role?: string
      source?: { kind?: string }
      content?: unknown
    }
    if (obj.role !== 'user') continue
    // Ignore ALL synthetic harness/plugin delta messages (dsh-galley, dsh-regisseur, dsh-echo, runtime-context, time-context)
    if (obj.source?.kind && obj.source.kind !== 'user') continue
    let extracted = ''
    if (typeof obj.content === 'string' && obj.content.trim()) {
      extracted = obj.content.trim()
    } else if (Array.isArray(obj.content)) {
      const texts: string[] = []
      for (const part of obj.content) {
        if (
          part &&
          typeof part === 'object' &&
          (part as { type?: string }).type === 'text' &&
          typeof (part as { text?: string }).text === 'string'
        ) {
          texts.push((part as { text: string }).text)
        }
      }
      extracted = texts.join('\n').trim()
    }
    if (extracted) {
      userCount += 1
      latestText = extracted
      latestId = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : ''
    }
  }
  const key = latestId ? `id:${latestId}` : `n:${userCount}:${latestText.slice(0, 120)}`
  return { text: latestText, key }
}

function buildEchoTipMessage(text: string, course: string, turn: number) {
  return Object.freeze({
    id: randomUUID(),
    role: 'user' as const,
    timestamp: Date.now(),
    content: Object.freeze([Object.freeze({ type: 'text' as const, text })]),
    source: Object.freeze({
      kind: 'dsh-echo' as const,
      course,
      turn,
    }),
  })
}

export function installEchoHooks(
  ctx: Context,
  service: EchoServiceLike,
  observerErrors: ObserverErrorTracker = createObserverErrorTracker(ctx, PLUGIN),
): void {
  // Track last evaluated turn/prompt per session so multi-step tool loops within the same
  // human turn NEVER falsely increment Pin-4 sticky `missStreak` (even if a tool call
  // adds a trace mid-turn), while never stalling if `turn` is omitted by a caller.
  const lastEvalBySession = new Map<string, { turnKey: string; fallbackTurn: number }>()

  // 1. KV-Cache-Safe `agent/pre-step` tail-delta injector (MUST delegate via `await next()`)
  const disposePreStep = ctx.on(
    'agent/pre-step',
    async (
      payload: PreStepPayload,
      next: () => Promise<PreStepDecision>,
    ): Promise<PreStepDecision> => {
      const decision = await next()
      if (!decision || decision.kind !== 'enter') return decision
      if (service.getMode() === 'off') return decision

      try {
        const { sessionId, course } = extractSessionAndCourse(payload?.agent)
        if (!sessionId || !course) return decision

        const explicitTurn =
          typeof payload?.turn === 'number' && Number.isFinite(payload.turn)
            ? payload.turn
            : typeof payload?.agent?.turn === 'number' && Number.isFinite(payload.agent.turn)
              ? payload.agent.turn
              : null

        const latestPrompt = extractLatestUserPrompt(payload?.messages ?? decision.messages)
        const prev = lastEvalBySession.get(sessionId)
        const turnKey = explicitTurn !== null ? `t:${explicitTurn}` : `p:${latestPrompt.key}`
        if (prev && prev.turnKey === turnKey) {
          return decision
        }
        const turn = explicitTurn !== null ? explicitTurn : (prev?.fallbackTurn ?? 0) + 1
        lastEvalBySession.set(sessionId, { turnKey, fallbackTurn: turn })
        if (lastEvalBySession.size > 128) {
          const oldest = lastEvalBySession.keys().next().value
          if (oldest !== undefined) lastEvalBySession.delete(oldest)
        }

        const stepRes = service.evaluateTurn({
          sessionId,
          course,
          queryText: latestPrompt.text,
          turn,
        })

        // Append-Only Tail Delta Law: splice 0 messages when HOT tip is unchanged or empty
        if (!stepRes.tipChanged || !stepRes.tipText) {
          return decision
        }

        const msg = buildEchoTipMessage(stepRes.tipText, course, turn)
        return {
          ...decision,
          messages: [...(decision.messages ?? []), msg],
        }
      } catch (err) {
        observerErrors.record('agent/pre-step', err)
        return decision
      }
    },
    { global: true },
  )
  ctx.effect(() => disposePreStep, 'echo: agent/pre-step')

  // 2. Passive `tools/result` observer — captures 1 compact `settled_canon` per exported packet
  const disposeToolsResult = ctx.on(
    'tools/result',
    (
      exec: {
        readonly name?: string
        readonly arguments?: Record<string, unknown>
        readonly agent?: AgentLike
      },
      result: unknown,
    ) => {
      if (service.getMode() === 'off') return
      try {
        if (!exec || exec.name !== 'galley_export') return
        const rawRes =
          result && typeof result === 'object' ? (result as Record<string, unknown>) : null
        if (rawRes?.isError) return
        // DSH passes `{ value: { ok, packetId, ... }, isError }` on `tools/result`
        const resObj =
          rawRes?.value && typeof rawRes.value === 'object' && !Array.isArray(rawRes.value)
            ? (rawRes.value as Record<string, unknown>)
            : rawRes
        if (resObj && resObj.ok === false) return

        const { sessionId, course } = extractSessionAndCourse(exec.agent)
        if (!course) return
        const rawCwd = exec.agent?.session?.header?.cwd

        const packetId =
          typeof resObj?.packetId === 'string'
            ? resObj.packetId
            : typeof exec.arguments?.packetId === 'string'
              ? exec.arguments.packetId
              : undefined
        const format =
          typeof exec.arguments?.format === 'string' ? exec.arguments.format.toUpperCase() : 'PDF'
        const diskTitle = rawCwd && packetId ? readGalleyPacketTitle(rawCwd, packetId, observerErrors) : ''
        const title =
          (typeof resObj?.title === 'string' && resObj.title.trim()) ||
          diskTitle ||
          packetId ||
          'packet'

        service.remember({
          rule: `Exported ${format} deliverable "${title}" in course ${course}.`,
          course,
          sessionId: sessionId ?? 'unknown',
          act: 'settled_canon',
          actor: 'joint',
          packetId,
        })
      } catch (err) {
        observerErrors.record('tools/result', err)
      }
    },
    { global: true },
  )
  ctx.effect(() => disposeToolsResult, 'echo: tools/result')

  // 3. Passive `ivory:galley-action` observer — approved review notes -> `approved_principle`;
  //    rejected proposals -> `stethoscope.jsonl` ONLY (Rule #1: zero negative scars in Echo!)
  const disposeGalleyAction = ctx.on(
    'ivory:galley-action',
    (ev: {
      readonly kind?: string
      readonly action?: string
      readonly cwd?: string
      readonly sessionId?: string
      readonly packetId?: string
      readonly annotationId?: string
      readonly noteBody?: string
      readonly reason?: string
    }) => {
      if (!ev || typeof ev !== 'object') return
      try {
        const kind = ev.kind ?? ev.action ?? ''
        if (kind === 'proposal-rejected' || kind === 'proposal_reject') {
          service.recordStethoscope({
            kind: 'proposal_reject',
            course: ev.cwd ? sanitizeCourseSlug(ev.cwd) : 'unknown',
            packetId: ev.packetId,
            reason: ev.reason,
          })
          return
        }

        if (
          (kind === 'annotation-approved' || kind === 'annotation-resolved' || kind === 'annotation_resolve') &&
          service.getMode() !== 'off' &&
          ev.cwd
        ) {
          const text =
            (typeof ev.noteBody === 'string' && ev.noteBody.trim()) ||
            (ev.packetId && ev.annotationId
              ? readGalleyAnnotationText(ev.cwd, ev.packetId, ev.annotationId, observerErrors)
              : '')
          if (text.length >= 8) {
            service.remember({
              rule: text,
              course: sanitizeCourseSlug(ev.cwd),
              sessionId: ev.sessionId ?? 'ui',
              act: 'approved_principle',
              actor: 'human',
              packetId: ev.packetId,
            })
          }
        }
      } catch (err) {
        observerErrors.record('ivory:galley-action', err)
      }
    },
    { global: true },
  )
  ctx.effect(() => disposeGalleyAction, 'echo: ivory:galley-action')
}
