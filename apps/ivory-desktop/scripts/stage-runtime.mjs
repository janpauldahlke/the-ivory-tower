#!/usr/bin/env node
// apps/ivory-desktop/scripts/stage-runtime.mjs — Zero-Fork Self-Contained Studio Runtime Stager.
//
// Materializes `apps/ivory-desktop/.staged/{dsh-cli,studio-seed}` for both `electron .` dev runs
// and `electron-builder` packaging (.AppImage / .dmg / .exe):
// 1. Generates `build/icon.png` (512x512) from `media/tower_2.jpeg` via `@resvg/resvg-js`.
// 2. Builds all 10 monorepo packages (`pnpm run build:packages`).
// 3. Installs `@deepseek-ai/dsh@0.2.2-rc.5` into `.staged/dsh-cli` (`nodeLinker: hoisted`,
//    `packageImportMethod: copy` — 100% flat, zero external store symlinks).
// 4. Packs all 9 Studio runtime bricks into `.staged/studio-seed/tarballs/*.tgz` via `pnpm pack`,
//    installs them into `.staged/studio-seed/profiles/web`, bakes in the default Studio preset
//    (reading `operator/profiles/pauline-desktop.json` or `IVORY_DEFAULT_GATEWAY_URL` when present,
//    disabling DeepSeek account/key nag modals, and wiring Qwen 3.8 27B + 35B-A3B compaction),
//    and writes `.studio-bundle-stamp`.
import { execFileSync, execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STUDIO_EXTERNAL_PLUGINS, STUDIO_ORGANS } from '../../../lib/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const repoRoot = resolve(appRoot, '..', '..')
const stagedRoot = join(appRoot, '.staged')
const dshCliDir = join(stagedRoot, 'dsh-cli')
const seedDir = join(stagedRoot, 'studio-seed')

const DSH_VERSION = '0.2.2-rc.5'
const STUDIO_BRICKS = STUDIO_ORGANS.map((organ) => organ.name)
const EXTERNAL_SPECS = STUDIO_EXTERNAL_PLUGINS.map((plugin) => plugin.spec)

function resolveBakedPresetConfig() {
  const operatorProfilePath = join(repoRoot, 'operator', 'profiles', 'pauline-desktop.json')
  /** @type {Record<string, string>} */
  let fileCfg = {}
  if (existsSync(operatorProfilePath)) {
    fileCfg = JSON.parse(readFileSync(operatorProfilePath, 'utf8'))
  }
  const baseURL = (process.env.IVORY_DEFAULT_GATEWAY_URL || fileCfg.baseURL || '').trim()
  if (!baseURL) {
    return null
  }
  const providerId = fileCfg.providerId || 'pauline'
  // P0-1b: NEVER auto-sniff build-host `/home/hagbard/dev/llama.cpp/models` into release bundles;
  // local llama.cpp routes are opt-in exclusively via IVORY_INCLUDE_LOCAL_LLAMA=1.
  const includeLocalLlama = process.env.IVORY_INCLUDE_LOCAL_LLAMA === '1'
  return {
    providerId,
    compactProviderId: fileCfg.compactProviderId || `${providerId}-compact`,
    displayName: fileCfg.displayName || 'Pauline · Studio AI',
    apiKeyEnv: fileCfg.apiKeyEnv || 'PAULINE_API_KEY',
    serperApiKeyEnv: fileCfg.serperApiKeyEnv || 'SERPER_API_KEY',
    baseURL,
    locale: process.env.IVORY_DEFAULT_LOCALE || fileCfg.locale || 'de',
    defaultReasoning: fileCfg.defaultReasoning || 'medium',
    assistantModelId: fileCfg.assistantModelId || 'qwen3.6:27b',
    assistantDisplayName: fileCfg.assistantDisplayName || 'Qwen 3.8 27B (Pauline Default)',
    compactionModelId: fileCfg.compactionModelId || 'qwen3.6:27b',
    compactionDisplayName: fileCfg.compactionDisplayName || 'Qwen 3.8 27B (Fast Non-Thinking Compaction)',
    includeLocalLlama,
  }
}

function buildHomeCordisPatchYaml() {
  // #W8-MODELS-1: Keep `$DSH_HOME/cordis.patch.yml` strictly for disabling non-Studio DeepSeek
  // coder/account chrome. NEVER place `llm-pi-ai` or `agent-default-model` in the home patch,
  // because home patches override `profiles/web/cordis.patch.yml` and block users from adding
  // their own models/keys in Settings → Models (`ui-settings-models`).
  return `# Suppress upstream DeepSeek account, coder-only chrome & sandbox decider in Studio Desktop
- id: deepseek-account
  disabled: true

- id: llm-deepseek
  disabled: true

- id: llm-deepseek-account
  disabled: true

- id: ui-settings-account
  disabled: true

- id: ui-account-notifications
  disabled: true

- id: ui-settings-plugin-inventory
  disabled: true

- id: ui-settings-plugins
  disabled: true

- id: ui-settings-session-log
  disabled: true

- id: ui-permission
  disabled: true

- id: ui-sidebar-browser
  disabled: true

- id: ui-schedule
  disabled: true

- id: ui-jobs
  disabled: true

- id: ui-goal
  disabled: true

- id: ui-plan
  disabled: true

- id: ui-agent-preset
  disabled: true

- id: entry-customization
  disabled: true

- id: ui-cordis
  disabled: true

- id: ui-agent-team
  disabled: true

- id: ui-subagent
  disabled: true

- id: ui-workflow-run
  disabled: true
`
}

function buildWebLlmProvidersYaml(preset) {
  if (!preset) {
    return `- id: llm-pi-ai
  config:
    providers:
      openrouter:
        displayName: OpenRouter
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1
      ollama-local:
        displayName: Local Ollama (:11434)
        apiKeyEnv: OLLAMA_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:11434/v1
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens`
  }

  return `- id: agent-default-model
  config:
    provider: ${preset.providerId}
    model: ${JSON.stringify(preset.assistantModelId)}

- id: llm-pi-ai
  config:
    providers:
      ${preset.providerId}:
        displayName: ${JSON.stringify(preset.displayName)}
        apiKeyEnv: ${preset.apiKeyEnv}
        api: openai-completions
        baseURL: ${JSON.stringify(preset.baseURL)}
        reasoning: ${preset.defaultReasoning}
        thinkingBudgets:
          minimal: 1024
          low: 1536
          medium: 4096
          high: 8192
        defaultContextWindow: 131072
        defaultMaxTokens: 32768
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
          thinkingFormat: qwen-chat-template
          supportsThinkingTokenBudget: true
          thinkingTokenBudgetField: thinking_token_budget
        models:
          - id: ${JSON.stringify(preset.assistantModelId)}
            name: ${JSON.stringify(preset.assistantDisplayName)}
            input:
              - text
              - image
            contextWindow: 131072
            maxTokens: 32768
            reasoningEfforts:
              'off': null
              low: low
              medium: medium
              high: high
            compat:
              thinkingFormat: qwen-chat-template
              supportsThinkingTokenBudget: true
              thinkingTokenBudgetField: thinking_token_budget
      ${preset.compactProviderId}:
        displayName: ${JSON.stringify(`${preset.displayName} · Compaction`)}
        apiKeyEnv: ${preset.apiKeyEnv}
        api: openai-completions
        baseURL: ${JSON.stringify(preset.baseURL)}
        defaultContextWindow: 116072
        defaultMaxTokens: 15000
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
          thinkingFormat: qwen-chat-template
        models:
          - id: ${JSON.stringify(preset.compactionModelId)}
            name: ${JSON.stringify(preset.compactionDisplayName)}
            input:
              - text
            contextWindow: 116072
            maxTokens: 15000
            reasoningEfforts: false
            compat:
              thinkingFormat: qwen-chat-template
              chatTemplateKwargs:
                enable_thinking: false${
                  preset.includeLocalLlama
                    ? `
      llama-local:
        displayName: "Local llama.cpp (:8080)"
        apiKeyEnv: LLAMACPP_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:8080/v1
        reasoning: medium
        defaultContextWindow: 128000
        defaultMaxTokens: 32768
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
        models:
          - id: /home/hagbard/dev/llama.cpp/models/Inkling-2-Mini/Inkling-2-Mini-UD-Q4_K_XL.gguf
            name: "Inkling 2 Mini Unsloth Q4_K_XL (local-coder --ink :8080)"
            input:
              - text
              - image
            contextWindow: 128000
            maxTokens: 32768
            reasoningEfforts:
              'off': none
              low: low
              medium: medium
              high: high
            compat:
              thinkingFormat: openai
              supportsDeveloperRole: false
              maxTokensField: max_tokens
              requiresToolResultName: true
              requiresReasoningContentOnAssistantMessages: true
          - id: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-it/Qwen3.8-27B-UD-Q4_K_XL.gguf
            name: "Qwen3.8 27B Unsloth Q4_K_XL (local-coder :8080)"
            input:
              - text
              - image
            contextWindow: 128000
            maxTokens: 32768
            reasoningEfforts:
              'off': null
              low: low
              medium: medium
              high: xhigh
            compat:
              thinkingFormat: qwen-chat-template
          - id: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-uncensored-hauhau/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-IQ4_XS.gguf
            name: "Qwen3.8 27B Hauhau IQ4 (local :8080)"
            input:
              - text
              - image
            contextWindow: 128000
            maxTokens: 32768
            reasoningEfforts:
              'off': null
              low: low
              medium: medium
              high: xhigh
            compat:
              thinkingFormat: qwen-chat-template
          - id: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-uncensored-hauhau/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-Q6_K_P.gguf
            name: "Qwen3.8 27B Hauhau Q6 (local :8080)"
            input:
              - text
              - image
            contextWindow: 32768
            maxTokens: 12288
            reasoningEfforts:
              'off': null
              low: low
              medium: medium
              high: xhigh
            compat:
              thinkingFormat: qwen-chat-template`
                    : ''
                }
      openrouter:
        displayName: OpenRouter (Optional)
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1`
}

function buildWebProfileCordisPatchYaml(preset) {
  const compactionLines = preset
    ? `              summarizationProvider: ${preset.compactProviderId}
              summarizationModel: ${JSON.stringify(preset.compactionModelId)}
              headroomTokens: 8192
              maxTokens: 12288
              thresholdRatio: 0.75
              retainRatio: 0.18
              compactionRetries: 2
              maxOverflowRetries: 2
              modelPolicies:
                - provider: ${preset.providerId}
                  model: ${JSON.stringify(preset.assistantModelId)}
                  summarizationProvider: ${preset.compactProviderId}
                  summarizationModel: ${JSON.stringify(preset.compactionModelId)}
                  headroomTokens: 8192
                  maxTokens: 8192
                  thresholdRatio: 0.75
                  retainTokens: 24576${
                    preset.includeLocalLlama
                      ? `
                - provider: llama-local
                  model: /home/hagbard/dev/llama.cpp/models/Inkling-2-Mini/Inkling-2-Mini-UD-Q4_K_XL.gguf
                  summarizationProvider: ${preset.compactProviderId}
                  summarizationModel: ${JSON.stringify(preset.compactionModelId)}
                  headroomTokens: 8192
                  maxTokens: 8192
                  thresholdRatio: 0.75
                  retainTokens: 24576
                - provider: llama-local
                  model: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-it/Qwen3.8-27B-UD-Q4_K_XL.gguf
                  summarizationProvider: ${preset.compactProviderId}
                  summarizationModel: ${JSON.stringify(preset.compactionModelId)}
                  headroomTokens: 8192
                  maxTokens: 8192
                  thresholdRatio: 0.75
                  retainTokens: 24576
                - provider: llama-local
                  model: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-uncensored-hauhau/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-IQ4_XS.gguf
                  summarizationProvider: ${preset.compactProviderId}
                  summarizationModel: ${JSON.stringify(preset.compactionModelId)}
                  headroomTokens: 8192
                  maxTokens: 8192
                  thresholdRatio: 0.75
                  retainTokens: 24576
                - provider: llama-local
                  model: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-uncensored-hauhau/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-Q6_K_P.gguf
                  summarizationProvider: ${preset.compactProviderId}
                  summarizationModel: ${JSON.stringify(preset.compactionModelId)}
                  headroomTokens: 4096
                  maxTokens: 4096
                  thresholdRatio: 0.72
                  retainTokens: 6144`
                      : ''
                  }
                - provider: openrouter
                  model: google/gemini-4-carbon
                  summarizationProvider: ""
                  summarizationModel: ""
                  headroomTokens: 32768
                  maxTokens: 16384
                  thresholdRatio: 0.80
                  retainRatio: 0.16`
    : `              headroomTokens: 8192
              maxTokens: 12288
              thresholdRatio: 0.75
              retainRatio: 0.18
              compactionRetries: 2
              maxOverflowRetries: 2`

  const localePref = preset?.locale || 'en'
  const llmProvidersBlock = buildWebLlmProvidersYaml(preset)

  return `${llmProvidersBlock}

- id: ui-chat
  name: "@deepseek-ai/dsh-client-ui-chat"
  config:
    transcriptView: compact

- id: ui-settings-general
  name: "@deepseek-ai/dsh-client-ui-settings-general"
  config:
    welcomeNoticeVersion: 2026-09-28.1

- id: ui-settings-models
  config:
    credentialOnboarding: false

- id: locale
  name: "@deepseek-ai/dsh-client-locale"
  config:
    preference: ${localePref}

- id: dsh-cache-pilot
  config:
    uiMode: headless

- id: preset-studio
  name: "@deepseek-ai/dsh-agent-preset"
  config:
    id: studio
    name: Studio
    description: Calm document, research, and curriculum co-authoring studio without shell access.
    order: 0
    plugins:
      - id: persona
        name: '@deepseek-ai/dsh-persona'
        config:
          prefix: >-
            You are a meticulous editorial, research, and curriculum co-authoring partner
            working in Ivory Tower, a local-first document, source-archive, and vector-plate
            studio. Collaborate as a sharp peer: keep prose
            clear, verify primary sources, respect page budgets and house style, and prefer
            dedicated studio tools (such as galley and archive tools) when available. Never
            write or edit files inside .dsh/ directly via filesystem tools. Never call
            working_directory to cd outside the active Course folder or write to ../<course>;
            when asked to create a new course folder, discover and call studio_create_course
            via studio_find_tool / studio_call_tool. Never hand-write raw .svg XML files or
            compute manual SVG geometry/trigonometry — always use Studio plates tools
            (plates_exercise, plates_flow, plates_timeline, plates_chart) via studio_find_tool
            and studio_call_tool. Always write ALL visible intermediate step
            updates and final replies strictly in the user's prompt language (e.g., stay 100%
            in German with zero English status lines, zero CJK characters, and consistent
            du/Sie register, even after reading English tool outputs). Never fabricate or
            typeset lookalike compliance/provenance certificates as Galley documents;
            agent-created packets default to eu-ai-draft until human review, and read-only
            journal inspection uses morgue_audit via studio_find_tool.
          complete: true
          includeRuntimeContext: false
      - id: time-context
        name: '@deepseek-ai/dsh-time-context'
      - id: tool-fs
        name: '@deepseek-ai/dsh-tool-fs'
        config:
          read: true
          readImage: true
          write: true
          edit: true
          applyPatch: false
      - id: compaction
        name: cordis:group
        group: true
        isolate:
          compaction: true
          toolResultPruner: true
        config:
          - id: compaction-basic
            name: '@deepseek-ai/dsh-compaction-basic'
            config:
${compactionLines}
          - id: command-compact
            name: '@deepseek-ai/dsh-command-compact'
          - id: tool-result-pruner
            name: '@deepseek-ai/dsh-compaction-tool-result-pruner'
            config:
              thresholdChars: 12288
              headChars: 6144
              tailChars: 1536
      - id: tool-ask-user
        name: '@deepseek-ai/dsh-tool-ask-user'
      - id: present
        name: '@deepseek-ai/dsh-tool-present'
`
}

console.log('[stage-runtime] 1/5 generating 512x512 desktop icon...')
execFileSync(process.execPath, [join(__dirname, 'generate-icon.mjs')], { stdio: 'inherit' })

console.log('[stage-runtime] 2/5 building monorepo Studio packages...')
execSync('pnpm run build:packages', { cwd: repoRoot, stdio: 'inherit' })

const dshBinPath = join(dshCliDir, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
if (!existsSync(dshBinPath)) {
  console.log(`[stage-runtime] 3/5 staging flat @deepseek-ai/dsh@${DSH_VERSION} runtime -> .staged/dsh-cli ...`)
  rmSync(dshCliDir, { recursive: true, force: true })
  mkdirSync(dshCliDir, { recursive: true })
  writeFileSync(
    join(dshCliDir, 'package.json'),
    JSON.stringify(
      {
        name: 'ivory-dsh-cli-runtime',
        private: true,
        dependencies: {
          '@deepseek-ai/dsh': DSH_VERSION,
        },
      },
      null,
      2,
    ) + '\n',
    'utf8',
  )
  writeFileSync(
    join(dshCliDir, 'pnpm-workspace.yaml'),
    [
      'packages:',
      '  - "."',
      'nodeLinker: hoisted',
      'packageImportMethod: copy',
      'enableGlobalVirtualStore: false',
      'allowBuilds:',
      '  "@deepseek-ai/dsh-subprocess-local": true',
      '  koffi: true',
      '  node-pty: true',
      '  protobufjs: true',
      '',
    ].join('\n'),
    'utf8',
  )
  // P0-1b: Preserve pnpm-lock.yaml inside .staged/dsh-cli for reproducible inspection;
  // use --frozen-lockfile automatically whenever a lockfile already exists.
  const lockExists = existsSync(join(dshCliDir, 'pnpm-lock.yaml'))
  execSync(lockExists ? 'pnpm install --prod --frozen-lockfile' : 'pnpm install --prod --no-frozen-lockfile', {
    cwd: dshCliDir,
    stdio: 'inherit',
  })
} else {
  console.log(`[stage-runtime] 3/5 reusing already-staged @deepseek-ai/dsh@${DSH_VERSION} in .staged/dsh-cli`)
}

const bakedPreset = resolveBakedPresetConfig()
console.log(
  bakedPreset
    ? `[stage-runtime] 4/5 baking preset "${bakedPreset.displayName}" (${bakedPreset.assistantDisplayName} + ${bakedPreset.compactionModelId} compaction)...`
    : '[stage-runtime] 4/5 baking generic Studio seed (no default gateway URL set)...',
)

rmSync(seedDir, { recursive: true, force: true })
const tarballsDir = join(seedDir, 'tarballs')
const webProfileDir = join(seedDir, 'profiles', 'web')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(webProfileDir, { recursive: true })

writeFileSync(
  join(webProfileDir, '.npmrc'),
  'node-linker=hoisted\npackage-import-method=copy\nenable-global-virtual-store=false\n',
  'utf8',
)

const homePatchContent = buildHomeCordisPatchYaml()
const webPatchContent = buildWebProfileCordisPatchYaml(bakedPreset)
writeFileSync(join(seedDir, 'cordis.patch.yml'), homePatchContent, 'utf8')

/** @type {string[]} */
const tgzPaths = []
const stampHash = createHash('sha256')
  .update(`dsh:${DSH_VERSION}`)
  .update(homePatchContent)
  .update(webPatchContent)

for (const brick of STUDIO_BRICKS) {
  const pkgDir = join(repoRoot, 'packages', brick)
  const out = execSync(`pnpm pack --pack-destination "${tarballsDir}"`, {
    cwd: pkgDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const tgzPath = out.trim().split(/\r?\n/).pop()?.trim()
  if (!tgzPath || !existsSync(tgzPath)) {
    throw new Error(`Failed to pack ${brick}: missing output tarball (${tgzPath})`)
  }
  tgzPaths.push(tgzPath)
  stampHash.update(readFileSync(tgzPath))
}

for (const ext of STUDIO_EXTERNAL_PLUGINS) {
  stampHash.update(`ext:${ext.spec}`)
}

const cleanEnv = { ...process.env }
for (const k of ['DSH_WEB_URL', 'DSH_SHELL', 'DSH_SESSION_ID', 'DSH_PROFILE', 'DSH_PROFILE_DIR']) {
  delete cleanEnv[k]
}

execFileSync(
  process.execPath,
  [dshBinPath, 'plugin', '--profile', 'web', 'add', ...tgzPaths, ...EXTERNAL_SPECS],
  {
    cwd: webProfileDir,
    env: {
      ...cleanEnv,
      DSH_HOME: seedDir,
    },
    stdio: 'inherit',
  },
)

for (const ext of STUDIO_EXTERNAL_PLUGINS) {
  const extPkgJson = join(webProfileDir, 'node_modules', ext.name, 'package.json')
  if (existsSync(extPkgJson)) {
    stampHash.update(readFileSync(extPkgJson))
  }
}

console.log('[stage-runtime] 5/5 writing web profile preset & onboarding metadata...')
// Write AFTER `dsh plugin add` so our full preset-studio + compaction override lands cleanly
writeFileSync(join(webProfileDir, 'cordis.patch.yml'), webPatchContent, 'utf8')

if (bakedPreset) {
  // P2-15: Never bake secret API keys (e.g. Serper) into cleartext onboarding.json inside the bundle.
  writeFileSync(
    join(seedDir, 'onboarding.json'),
    JSON.stringify(
      {
        providerId: bakedPreset.providerId,
        compactProviderId: bakedPreset.compactProviderId,
        displayName: bakedPreset.displayName,
        apiKeyEnv: bakedPreset.apiKeyEnv,
        serperApiKeyEnv: bakedPreset.serperApiKeyEnv,
        baseURL: bakedPreset.baseURL,
        assistantDisplayName: bakedPreset.assistantDisplayName,
        compactionDisplayName: bakedPreset.compactionDisplayName,
        locale: bakedPreset.locale,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  )
}

const webPkgPath = join(webProfileDir, 'package.json')
const webPkg = JSON.parse(readFileSync(webPkgPath, 'utf8'))
if (webPkg.dependencies && typeof webPkg.dependencies === 'object') {
  for (const [dep, spec] of Object.entries(webPkg.dependencies)) {
    if (typeof spec === 'string' && spec.startsWith('file:')) {
      const baseName = spec.split(/[/\\]/).pop()
      webPkg.dependencies[dep] = `file:../../tarballs/${baseName}`
    }
  }
}
writeFileSync(webPkgPath, JSON.stringify(webPkg, null, 2) + '\n', 'utf8')

for (const junk of [
  join(webProfileDir, 'pnpm-lock.yaml'),
  join(webProfileDir, '.plugin-manager'),
  join(seedDir, 'logs'),
  join(seedDir, 'sessions'),
  join(seedDir, 'storages'),
  join(seedDir, 'attachments'),
  join(seedDir, '.anonymous-user-id'),
]) {
  rmSync(junk, { recursive: true, force: true })
}

const stamp = stampHash.digest('hex').slice(0, 16)
writeFileSync(join(seedDir, '.studio-bundle-stamp'), `${stamp}\n`, 'utf8')

console.log(`[stage-runtime] READY: staged dsh@${DSH_VERSION} + ${readdirSync(tarballsDir).length} Studio tarballs (stamp=${stamp}).`)
