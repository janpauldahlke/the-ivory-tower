/**
 * dsh-fundus — Zero-history, local-first Vision Adapter & Batch Auto-Tagger controller.
 *
 * Uses `ctx.llm` + `ctx.attachments` (both optional Cordis services) to caption untagged
 * Fundus images with 1 image per fresh request, 0 conversation history, and 0 tools.
 * Gracefully degrades to `tier: 'none'` when no vision-capable model is configured.
 */
import type { FundusVisionAdapter } from '../shared/types.ts'
import type { FundusVault } from '../core/vault.ts'

export interface LlmModelDescriptorLike {
  readonly id?: string
  readonly provider?: string
  readonly model?: string
  readonly label?: string
  readonly name?: string
  readonly baseUrl?: string
  readonly inputModalities?: readonly string[]
  readonly vision?: boolean
}

export interface LlmProviderLike {
  readonly id: string
  readonly baseUrl?: string
  listModels?: () => Promise<readonly LlmModelDescriptorLike[]> | readonly LlmModelDescriptorLike[]
}

export interface LlmServiceLike {
  listProviders?: () => readonly LlmProviderLike[]
  listModels?: () => Promise<readonly LlmModelDescriptorLike[]> | readonly LlmModelDescriptorLike[]
  resolveModelInfo?: (
    provider: string,
    model: string,
    signal?: AbortSignal,
  ) => Promise<{ inputModalities?: readonly string[] } | undefined>
  stream?: (options: Record<string, unknown>) => AsyncIterable<unknown>
}

export interface AttachmentsServiceLike {
  saveImage?: (input: {
    bytes: Uint8Array
    mediaType?: string
    name?: string
  }) => Promise<Record<string, unknown>>
}

export interface VisionModelInfo {
  readonly id: string
  readonly provider: string
  readonly model: string
  readonly label: string
  readonly isLocal: boolean
}

export type VisionTier = 'local' | 'cloud' | 'none'

export interface VisionDiscoveryResult {
  readonly tier: VisionTier
  readonly models: readonly VisionModelInfo[]
  readonly preferredLocal: VisionModelInfo | null
  readonly preferredCloud: VisionModelInfo | null
}

export interface VisionBatchProgress {
  readonly running: boolean
  readonly done: number
  readonly total: number
  readonly tagged: number
  readonly failed: number
  readonly model: string
  readonly currentSourceId?: string
}

const VISION_PROMPT = [
  'Describe this image concisely for a searchable personal research & teaching archive.',
  'Reply with ONLY a compact JSON object (no markdown fences) with these keys:',
  '- "description": 1-2 clear sentences describing the subject, setting, and key visual details.',
  '- "ocrText": exact visible text/labels in the image, or "" if none.',
  '- "tags": array of 3-6 short lowercase keyword tags (e.g. ["cafe", "diagram", "street"]).',
].join('\n')

export function isLocalVisionProvider(provider: string, baseUrl?: string | null): boolean {
  const p = provider.trim().toLowerCase()
  const u = (baseUrl ?? '').trim().toLowerCase()
  if (
    p.includes('local') ||
    p.includes('ollama') ||
    p.includes('llama') ||
    p.includes('vllm') ||
    p.includes('lmstudio')
  ) {
    return true
  }
  if (
    u.includes('127.0.0.1') ||
    u.includes('localhost') ||
    u.includes('0.0.0.0') ||
    u.includes('[::1]')
  ) {
    return true
  }
  return false
}

export function parseVisionJsonResponse(rawText: string): {
  description: string
  ocrText: string
  suggestedTags: string[]
} {
  // Strip optional reasoning blocks (<think>...</think>) and markdown fences
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>
      const desc =
        (typeof parsed.description === 'string' && parsed.description.trim()) ||
        (typeof parsed.caption === 'string' && parsed.caption.trim()) ||
        ''
      const ocrText = typeof parsed.ocrText === 'string' ? parsed.ocrText.trim() : ''
      const rawTags = Array.isArray(parsed.tags)
        ? parsed.tags
        : Array.isArray(parsed.suggestedTags)
          ? parsed.suggestedTags
          : []
      const suggestedTags = rawTags
        .map((t) => String(t).trim().toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 40)
        .slice(0, 8)
      if (desc) {
        return { description: desc, ocrText, suggestedTags }
      }
    } catch {
      /* fall through to plain-text fallback */
    }
  }

  return {
    description: cleaned.slice(0, 500),
    ocrText: '',
    suggestedTags: [],
  }
}

export async function discoverVisionModels(
  llm: LlmServiceLike | undefined,
): Promise<VisionDiscoveryResult> {
  if (!llm) {
    return { tier: 'none', models: [], preferredLocal: null, preferredCloud: null }
  }

  const rawEntries: Array<{
    provider: string
    model: string
    label: string
    baseUrl?: string
    inputModalities?: readonly string[]
    vision?: boolean
  }> = []
  const seen = new Set<string>()

  const addEntry = (item: LlmModelDescriptorLike, fallbackProvider?: string, fallbackBaseUrl?: string) => {
    const provider =
      (typeof item.provider === 'string' && item.provider.trim()) || fallbackProvider || ''
    const model =
      (typeof item.model === 'string' && item.model.trim()) ||
      (typeof item.id === 'string' && item.id.trim()) ||
      ''
    if (!provider || !model) return
    const key = `${provider}:${model}`
    if (seen.has(key)) return
    seen.add(key)
    rawEntries.push({
      provider,
      model,
      label:
        (typeof item.label === 'string' && item.label.trim()) ||
        (typeof item.name === 'string' && item.name.trim()) ||
        `${model} (${provider})`,
      baseUrl: item.baseUrl ?? fallbackBaseUrl,
      inputModalities: item.inputModalities,
      vision: item.vision,
    })
  }

  try {
    if (typeof llm.listProviders === 'function') {
      for (const p of llm.listProviders() ?? []) {
        if (typeof p.listModels === 'function') {
          try {
            const list = (await p.listModels()) ?? []
            for (const item of list) addEntry(item, p.id, p.baseUrl)
          } catch {
            /* skip failing provider */
          }
        }
      }
    }
    if (rawEntries.length === 0 && typeof llm.listModels === 'function') {
      const list = (await llm.listModels()) ?? []
      for (const item of list) addEntry(item)
    }
  } catch {
    return { tier: 'none', models: [], preferredLocal: null, preferredCloud: null }
  }

  const visionModels: VisionModelInfo[] = []
  for (const entry of rawEntries) {
    let supportsImage =
      entry.vision === true ||
      (Array.isArray(entry.inputModalities) && entry.inputModalities.includes('image'))

    if (!supportsImage && entry.inputModalities === undefined && typeof llm.resolveModelInfo === 'function') {
      try {
        const info = await llm.resolveModelInfo(entry.provider, entry.model)
        if (Array.isArray(info?.inputModalities) && info.inputModalities.includes('image')) {
          supportsImage = true
        }
      } catch {
        /* ignore unresolvable model */
      }
    }

    if (supportsImage) {
      visionModels.push({
        id: `${entry.provider}:${entry.model}`,
        provider: entry.provider,
        model: entry.model,
        label: entry.label,
        isLocal: isLocalVisionProvider(entry.provider, entry.baseUrl),
      })
    }
  }

  // Sort local $0 models first, then cloud
  visionModels.sort((a, b) => Number(b.isLocal) - Number(a.isLocal))
  const preferredLocal = visionModels.find((m) => m.isLocal) ?? null
  const preferredCloud = visionModels.find((m) => !m.isLocal) ?? null
  const tier: VisionTier = preferredLocal ? 'local' : preferredCloud ? 'cloud' : 'none'

  return {
    tier,
    models: visionModels,
    preferredLocal,
    preferredCloud,
  }
}

export function createLlmVisionAdapter(opts: {
  readonly llm: LlmServiceLike
  readonly attachments?: AttachmentsServiceLike
  readonly provider: string
  readonly model: string
}): FundusVisionAdapter {
  const modelKey = `${opts.provider}:${opts.model}`
  return {
    id: `llm-vision:${modelKey}`,
    async describeMedia(input) {
      if (typeof opts.llm.stream !== 'function') {
        throw new Error('LLM stream service unavailable')
      }

      let imageBlock: Record<string, unknown>
      if (opts.attachments && typeof opts.attachments.saveImage === 'function') {
        const ref = await opts.attachments.saveImage({
          bytes: input.bytes,
          mediaType: input.mimeType,
          name: input.filename,
        })
        imageBlock = { type: 'image', attachment: ref }
      } else {
        // Fallback for unit mocks lacking ctx.attachments
        imageBlock = {
          type: 'image',
          data: input.bytes.toString('base64'),
          mimeType: input.mimeType,
        }
      }

      const stream = opts.llm.stream({
        provider: opts.provider,
        model: opts.model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_PROMPT },
              imageBlock,
            ],
          },
        ],
        signal: input.signal,
      })

      let text = ''
      for await (const chunk of stream) {
        if (!chunk || typeof chunk !== 'object') continue
        const c = chunk as Record<string, unknown>
        if (typeof c.delta === 'string') {
          text += c.delta
        } else if (c.type === 'text-delta' && typeof c.text === 'string') {
          text += c.text
        } else if (c.type === 'text' && typeof c.text === 'string') {
          text += c.text
        }
      }

      const parsed = parseVisionJsonResponse(text)
      return {
        description: parsed.description,
        ocrText: parsed.ocrText,
        suggestedTags: parsed.suggestedTags,
        model: modelKey,
      }
    },
  }
}

export interface FundusVisionController {
  getStatus(): Promise<{
    ok: true
    tier: VisionTier
    models: readonly VisionModelInfo[]
    preferredLocal: VisionModelInfo | null
    preferredCloud: VisionModelInfo | null
    untaggedCount: number
    progress: VisionBatchProgress
  }>
  runBatch(opts?: {
    provider?: string
    model?: string
    sourceIds?: readonly string[]
    force?: boolean
    adapter?: FundusVisionAdapter
  }): Promise<Record<string, unknown>>
  cancel(): { ok: true; cancelled: boolean }
}

export function createFundusVisionController(
  vault: FundusVault,
  getDeps: () => {
    llm?: LlmServiceLike
    attachments?: AttachmentsServiceLike
    onMutate?: () => void
  },
): FundusVisionController {
  let activeAbort: AbortController | null = null
  let progress: VisionBatchProgress = {
    running: false,
    done: 0,
    total: 0,
    tagged: 0,
    failed: 0,
    model: '',
  }

  return {
    async getStatus() {
      const { llm } = getDeps()
      const discovery = await discoverVisionModels(llm)
      const untaggedCount = vault.listUntaggedMedia().length
      return {
        ok: true,
        ...discovery,
        untaggedCount,
        progress,
      }
    },

    cancel() {
      if (activeAbort) {
        activeAbort.abort()
        return { ok: true, cancelled: true }
      }
      return { ok: true, cancelled: false }
    },

    async runBatch(opts) {
      if (activeAbort) {
        return { ok: false, code: 'BUSY', message: 'Auto-tagging batch already in progress' }
      }
      const { llm, attachments, onMutate } = getDeps()
      let adapter = opts?.adapter
      let selectedModelLabel = ''

      if (!adapter) {
        const discovery = await discoverVisionModels(llm)
        let chosen: VisionModelInfo | null = null
        if (opts?.provider && opts?.model) {
          chosen =
            discovery.models.find((m) => m.provider === opts.provider && m.model === opts.model) ??
            {
              id: `${opts.provider}:${opts.model}`,
              provider: opts.provider,
              model: opts.model,
              label: `${opts.model} (${opts.provider})`,
              isLocal: isLocalVisionProvider(opts.provider),
            }
        } else {
          chosen = discovery.preferredLocal ?? discovery.preferredCloud
        }

        if (!chosen || !llm) {
          return {
            ok: false,
            code: 'NO_VISION_MODEL',
            message: 'No vision-capable model is available. Edit captions manually or enable a vision model.',
          }
        }
        selectedModelLabel = chosen.id
        adapter = createLlmVisionAdapter({
          llm,
          attachments,
          provider: chosen.provider,
          model: chosen.model,
        })
      }

      const ac = new AbortController()
      activeAbort = ac
      progress = {
        running: true,
        done: 0,
        total: vault.listUntaggedMedia({ force: opts?.force, sourceIds: opts?.sourceIds }).length,
        tagged: 0,
        failed: 0,
        model: selectedModelLabel,
      }

      try {
        const res = await vault.autoTagMediaBatch({
          adapter,
          sourceIds: opts?.sourceIds,
          force: opts?.force,
          signal: ac.signal,
          onProgress: (p) => {
            progress = {
              running: true,
              done: p.done,
              total: p.total,
              tagged: p.tagged,
              failed: p.failed,
              model: selectedModelLabel,
              currentSourceId: p.currentSourceId,
            }
          },
        })
        if (res.tagged > 0) onMutate?.()
        progress = {
          running: false,
          done: res.total,
          total: res.total,
          tagged: res.tagged,
          failed: res.failed,
          model: res.model || selectedModelLabel,
        }
        return res
      } finally {
        activeAbort = null
        progress = { ...progress, running: false }
      }
    },
  }
}
