// apps/ivory-desktop/src/profile-merge.mjs — Non-Destructive Cordis Profile Upgrade Merger (#W8-MODELS-1).
//
// Why this exists:
// - Upstream `@deepseek-ai/dsh-client-ui-settings-models` ("Settings → Models → Create provider")
//   reads & writes `profiles/web/cordis.patch.yml`.
// - If `llm-pi-ai` lives in the higher-precedence HOME patch (`$DSH_HOME/cordis.patch.yml`),
//   Settings displays: `Configuration for "llm-pi-ai" is overridden by a home patch or command-line overlay`
//   and user-added providers do not take effect cleanly.
// - Therefore `stage-runtime.mjs` keeps `$DSH_HOME/cordis.patch.yml` strictly for disabling coder/account
//   chrome, places curated default providers (`pauline`, `pauline-compact`, `openrouter`) in
//   `profiles/web/cordis.patch.yml`, and on AppImage/.dmg version upgrades (`seedStamp !== userStamp`)
//   this module merges any user-added providers (including legacy 0.2.4 home-patch custom providers)
//   forward without clobbering user customization.

const SEED_MANAGED_PROVIDER_IDS = new Set(['pauline', 'pauline-compact', 'llama-local'])

/**
 * Split a flat Cordis patch YAML list (`- id: ...`) into ordered top-level entry blocks.
 * @param {string} yamlText
 * @returns {{ preamble: string, entries: Array<{ id: string | null, raw: string }> }}
 */
export function splitCordisPatchEntries(yamlText) {
  const normalized = String(yamlText ?? '').replace(/\r\n/g, '\n')
  const lines = normalized.split('\n')
  /** @type {string[]} */
  const preambleLines = []
  /** @type {Array<{ id: string | null, lines: string[] }>} */
  const rawEntries = []
  /** @type {{ id: string | null, lines: string[] } | null} */
  let current = null

  for (const line of lines) {
    const topMatch = line.match(/^- id:\s*([^\s#]+)/)
    const otherListTop = !topMatch && /^- \S/.test(line)
    if (topMatch || otherListTop) {
      if (current) rawEntries.push(current)
      const cleanId = topMatch ? topMatch[1].replace(/^['"]|['"]$/g, '') : null
      current = { id: cleanId, lines: [line] }
    } else if (current) {
      current.lines.push(line)
    } else {
      preambleLines.push(line)
    }
  }
  if (current) rawEntries.push(current)

  return {
    preamble: preambleLines.join('\n').trim(),
    entries: rawEntries.map((e) => ({
      id: e.id,
      raw: e.lines.join('\n').replace(/\s+$/, ''),
    })),
  }
}

/**
 * Extract `providers:` sub-blocks (`6`-space indent under `- id: llm-pi-ai` -> `  config:` -> `    providers:`)
 * from a Cordis patch YAML document.
 * @param {string} yamlText
 * @returns {Map<string, string>} map of `providerId -> raw 6-space-indented YAML block`
 */
export function extractLlmPiAiProviderBlocks(yamlText) {
  /** @type {Map<string, string>} */
  const providers = new Map()
  const { entries } = splitCordisPatchEntries(yamlText)
  const llmEntry = entries.find((e) => e.id === 'llm-pi-ai')
  if (!llmEntry) return providers

  const lines = llmEntry.raw.split('\n')
  let inConfig = false
  let inProviders = false
  /** @type {string | null} */
  let currentProviderId = null
  /** @type {string[]} */
  let currentLines = []

  const flush = () => {
    if (currentProviderId && currentLines.length > 0) {
      providers.set(currentProviderId, currentLines.join('\n').replace(/\s+$/, ''))
    }
    currentProviderId = null
    currentLines = []
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      if (currentProviderId) currentLines.push(line)
      continue
    }
    const indent = line.match(/^ */)?.[0].length ?? 0
    if (indent === 2) {
      flush()
      inConfig = /^config:\s*(?:#.*)?$/.test(trimmed)
      inProviders = false
      continue
    }
    if (indent === 4 && inConfig) {
      flush()
      inProviders = /^providers:\s*(?:#.*)?$/.test(trimmed)
      continue
    }
    if (inProviders && indent === 6) {
      const m = trimmed.match(/^(['"]?[A-Za-z0-9._-]+['"]?):\s*(?:#.*)?$/)
      if (m) {
        flush()
        currentProviderId = m[1].replace(/^['"]|['"]$/g, '')
        currentLines = [line]
        continue
      }
    }
    if (inProviders && indent > 6 && currentProviderId) {
      currentLines.push(line)
    } else if (indent <= 4) {
      flush()
    }
  }
  flush()
  return providers
}

/**
 * Determine whether an existing `openrouter` provider block was customized by the user
 * (e.g. custom models list added in `ui-settings-models`).
 * @param {string | undefined} rawBlock
 */
function isUserCustomizedOpenRouter(rawBlock) {
  if (!rawBlock) return false
  return /^\s{8}models:\s*$/m.test(rawBlock) || /^\s{8}-\s+id:/m.test(rawBlock)
}

/**
 * Non-destructively merge a fresh `seedWebPatchYaml` with existing user `profiles/web/cordis.patch.yml`
 * (and optional legacy `0.2.4` `$DSH_HOME/cordis.patch.yml` during upgrade):
 * - Updates Studio's managed `preset-studio` persona/compaction and curated seed providers (`pauline`, `pauline-compact`).
 * - Preserves any third-party/user-created providers (e.g. `aleph-alpha`, `anthropic`, `ollama`, custom OpenAI APIs,
 *   or customized `openrouter` models) in `llm-pi-ai`.
 * - Preserves user's chosen `agent-default-model` (when its provider exists in the merged provider set) and `locale`.
 *
 * @param {{
 *   seedWebPatchYaml: string,
 *   existingWebPatchYaml?: string,
 *   legacyHomePatchYaml?: string,
 *   managedProviderIds?: ReadonlySet<string>,
 * }} params
 * @returns {string}
 */
export function mergeWebProfileCordisPatch({
  seedWebPatchYaml,
  existingWebPatchYaml = '',
  legacyHomePatchYaml = '',
  managedProviderIds = SEED_MANAGED_PROVIDER_IDS,
}) {
  const seedParsed = splitCordisPatchEntries(seedWebPatchYaml)
  const webParsed = splitCordisPatchEntries(existingWebPatchYaml)

  const seedProviders = extractLlmPiAiProviderBlocks(seedWebPatchYaml)
  const legacyHomeProviders = extractLlmPiAiProviderBlocks(legacyHomePatchYaml)
  const existingWebProviders = extractLlmPiAiProviderBlocks(existingWebPatchYaml)

  // Collect extra user providers: legacy home custom providers first, then web-profile custom providers win
  /** @type {Map<string, string>} */
  const preservedUserProviders = new Map()
  for (const sourceMap of [legacyHomeProviders, existingWebProviders]) {
    for (const [provId, block] of sourceMap.entries()) {
      if (managedProviderIds.has(provId)) continue
      if (provId === 'openrouter') {
        if (isUserCustomizedOpenRouter(block)) {
          preservedUserProviders.set(provId, block)
        }
        continue
      }
      if (!seedProviders.has(provId)) {
        preservedUserProviders.set(provId, block)
      }
    }
  }

  const allMergedProviderIds = new Set([
    ...seedProviders.keys(),
    ...preservedUserProviders.keys(),
  ])

  const existingDefaultModel = webParsed.entries.find((e) => e.id === 'agent-default-model')
  const existingLocale = webParsed.entries.find((e) => e.id === 'locale')

  const mergedEntries = seedParsed.entries.map((entry) => {
    if (entry.id === 'llm-pi-ai' && preservedUserProviders.size > 0) {
      let updatedRaw = entry.raw
      const customOpenRouter = preservedUserProviders.get('openrouter')
      if (customOpenRouter && seedProviders.has('openrouter')) {
        updatedRaw = updatedRaw.replace(seedProviders.get('openrouter'), customOpenRouter)
      }
      /** @type {string[]} */
      const appended = []
      for (const [provId, block] of preservedUserProviders.entries()) {
        if (provId === 'openrouter' && seedProviders.has('openrouter')) continue
        appended.push(block)
      }
      if (appended.length > 0) {
        updatedRaw = `${updatedRaw}\n${appended.join('\n')}`
      }
      return { ...entry, raw: updatedRaw }
    }

    if (entry.id === 'agent-default-model' && existingDefaultModel) {
      const provMatch = existingDefaultModel.raw.match(/^\s{4}provider:\s*([^\s#]+)/m)
      const chosenProv = provMatch ? provMatch[1].replace(/^['"]|['"]$/g, '') : ''
      if (chosenProv && allMergedProviderIds.has(chosenProv)) {
        return existingDefaultModel
      }
    }

    if (entry.id === 'locale' && existingLocale) {
      return existingLocale
    }

    return entry
  })

  // Also preserve any completely custom top-level plugin entries the user added via Cordis/Settings
  const seedEntryIds = new Set(seedParsed.entries.map((e) => e.id).filter(Boolean))
  for (const userEntry of webParsed.entries) {
    if (userEntry.id && !seedEntryIds.has(userEntry.id)) {
      mergedEntries.push(userEntry)
    }
  }

  const header = seedParsed.preamble ? `${seedParsed.preamble}\n\n` : ''
  return `${header}${mergedEntries.map((e) => e.raw).join('\n\n')}\n`
}
