import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  extractLlmPiAiProviderBlocks,
  mergeWebProfileCordisPatch,
} from '../apps/ivory-desktop/src/profile-merge.mjs'

const SEED_WEB_PATCH = `- id: agent-default-model
  config:
    provider: pauline
    model: "qwen3.6:27b"

- id: llm-pi-ai
  config:
    providers:
      pauline:
        displayName: "Pauline · Studio AI"
        apiKeyEnv: PAULINE_API_KEY
        api: openai-completions
        baseURL: "https://rz.example.org/v1"
        models:
          - id: "qwen3.6:27b"
            name: "Qwen 3.8 27B"
      pauline-compact:
        displayName: "Pauline · Studio AI · Compaction"
        apiKeyEnv: PAULINE_API_KEY
        api: openai-completions
        baseURL: "https://rz.example.org/v1"
      openrouter:
        displayName: OpenRouter (Optional)
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1

- id: locale
  name: "@deepseek-ai/dsh-client-locale"
  config:
    preference: de

- id: preset-studio
  name: "@deepseek-ai/dsh-agent-preset"
  config:
    id: studio
`

describe('#W8-MODELS-1 — Desktop home-patch vs web-profile model composition & upgrade merge', () => {
  it('stage-runtime.mjs keeps home cordis.patch.yml free of llm-pi-ai and agent-default-model overrides', () => {
    const stageSrc = readFileSync(
      new URL('../apps/ivory-desktop/scripts/stage-runtime.mjs', import.meta.url),
      'utf8',
    )
    const homeFnMatch = stageSrc.match(
      /function buildHomeCordisPatchYaml\(\)\s*\{([\s\S]*?)\n\}/,
    )
    assert.ok(homeFnMatch, 'buildHomeCordisPatchYaml() must exist')
    assert.doesNotMatch(
      homeFnMatch[1],
      /^- id:\s*(?:llm-pi-ai|agent-default-model)\b/m,
      'Home patch must never override llm-pi-ai or agent-default-model',
    )
  })

  it('preserves user-added providers, customized openrouter models, default model & locale across seed upgrades', () => {
    const existingWeb = `- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: aleph-alpha
    model: alephalpha/kolibri-1.1

- id: llm-pi-ai
  config:
    providers:
      pauline:
        displayName: "Old Pauline"
        apiKeyEnv: PAULINE_API_KEY
        api: openai-completions
        baseURL: "https://old.example.org/v1"
      aleph-alpha:
        displayName: "Opper Kolibri"
        apiKeyEnv: ALEPH_ALPHA_KEY
        api: openai-completions
        baseURL: "https://api.opper.ai/v3/compat"
        models:
          - id: alephalpha/kolibri-1.1
            name: "Kolibri 1.1"
      openrouter:
        displayName: OpenRouter
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1
        models:
          - id: anthropic/claude-sonnet-4
            name: "Claude Sonnet"

- id: locale
  name: "@deepseek-ai/dsh-client-locale"
  config:
    preference: en
`

    const legacyHome = `- id: deepseek-account
  disabled: true

- id: llm-pi-ai
  config:
    providers:
      pauline:
        displayName: "Legacy Home Pauline"
      ollama-user:
        displayName: "My Local Ollama"
        apiKeyEnv: OLLAMA_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:11434/v1
`

    const merged = mergeWebProfileCordisPatch({
      seedWebPatchYaml: SEED_WEB_PATCH,
      existingWebPatchYaml: existingWeb,
      legacyHomePatchYaml: legacyHome,
    })

    const blocks = extractLlmPiAiProviderBlocks(merged)
    assert.ok(blocks.has('pauline'))
    assert.ok(blocks.has('pauline-compact'))
    assert.ok(blocks.has('aleph-alpha'), 'must preserve user-created web-profile provider')
    assert.ok(blocks.has('ollama-user'), 'must rescue legacy 0.2.4 home-patch custom provider')
    assert.match(blocks.get('pauline'), /rz\.example\.org/, 'managed seed provider updates cleanly')
    assert.match(blocks.get('openrouter'), /claude-sonnet-4/, 'user-customized openrouter models survive')
    assert.match(merged, /provider:\s*aleph-alpha/, 'user default model choice survives')
    assert.match(merged, /preference:\s*en/, 'user locale preference survives')
    assert.match(merged, /- id:\s*preset-studio/, 'fresh preset-studio stays up to date')
  })
})
