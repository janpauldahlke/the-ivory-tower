#!/bin/sh
# Persistent Ivory Tower Studio launcher on `:3088` (`DSH_HOME=~/.dsh-ivory`).
#
# Zero-symlink architecture:
# - Uses `~/.dsh-ivory` as a standalone, self-contained `DSH_HOME` (`~/IvoryTower/Courses` for courses).
# - Copies credentials/env once (`cp -p`, never `ln -s`) and configures `llm-pi-ai` (`llama-local`,
#   `ollama-local`, `openrouter`) in `~/.dsh-ivory/cordis.patch.yml`.
# - Installs studio bricks via real `pnpm pack` `.tgz` tarballs + `dsh plugin --profile web add`
#   (zero `link:` folder symlinks; `pnpm pack` rewrites `"workspace:*"` → concrete versions).
#
# Usage:
#   ./studio-kit/scripts/boot-ivory-3088.sh                 # boot persistent Studio on :3088
#   ./studio-kit/scripts/boot-ivory-3088.sh --sync-packages # pack .tgz tarballs & install via dsh plugin add
#   ./studio-kit/scripts/boot-ivory-3088.sh --dump-config   # inspect composed Cordis config for :3088
set -eu

DEV_ROOT="/home/hagbard/dev"
MONOREPO_ROOT="${DEV_ROOT}/the-ivory-tower"
SOURCE_DSH_HOME="${HOME}/.dsh"
IVORY_HOME="${DSH_IVORY_HOME:-${HOME}/.dsh-ivory}"
COURSES_ROOT="${IVORY_COURSES_ROOT:-${HOME}/IvoryTower/Courses}"
TARBALL_DIR="${IVORY_HOME}/tarballs"

mkdir -p "$IVORY_HOME" "$COURSES_ROOT" "$TARBALL_DIR"
chmod 700 "$IVORY_HOME"

# 1. Seed credentials & env once as real files (never symlinks)
if [ -f "$SOURCE_DSH_HOME/.credentials.yaml" ] && [ ! -f "$IVORY_HOME/.credentials.yaml" ]; then
  cp -p "$SOURCE_DSH_HOME/.credentials.yaml" "$IVORY_HOME/.credentials.yaml"
  chmod 600 "$IVORY_HOME/.credentials.yaml"
fi
if [ -f "$SOURCE_DSH_HOME/.env" ] && [ ! -f "$IVORY_HOME/.env" ]; then
  cp -p "$SOURCE_DSH_HOME/.env" "$IVORY_HOME/.env"
  chmod 600 "$IVORY_HOME/.env"
fi

# 2. Seed home-level cordis.patch.yml with local llama.cpp (:8080), Ollama (:11434) & OpenRouter
if [ ! -f "$IVORY_HOME/cordis.patch.yml" ]; then
  cat > "$IVORY_HOME/cordis.patch.yml" <<'YAML'
- id: agent-default-model
  config:
    provider: llama-local
    model: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-it/Qwen3.8-27B-UD-Q4_K_XL.gguf

- id: llm-pi-ai
  config:
    providers:
      llama-local:
        displayName: Local llama.cpp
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
          - id: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-it/Qwen3.8-27B-UD-Q4_K_XL.gguf
            name: Qwen3.8 27B Unsloth Q4_K_XL (local-coder)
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
            name: Qwen3.8 27B Hauhau Q6 (local)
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
              thinkingFormat: qwen-chat-template
          - id: /home/hagbard/dev/llama.cpp/models/qwen3.8-27b-uncensored-hauhau/Qwen3.8-27B-Uncensored-HauhauCS-Aggressive-IQ4_XS.gguf
            name: Qwen3.8 27B Hauhau IQ4 (local)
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
      ollama-local:
        displayName: Local Ollama
        apiKeyEnv: OLLAMA_API_KEY
        api: openai-completions
        baseURL: http://127.0.0.1:11434/v1
        reasoning: 'off'
        defaultContextWindow: 65000
        defaultMaxTokens: 8192
        compat:
          supportsDeveloperRole: false
          maxTokensField: max_tokens
        models:
          - id: batiai/qwen3.6-35b:iq3
            name: Qwen3.6 35B MoE IQ3 (ollama · 2×GPU)
            input:
              - text
            contextWindow: 65000
            maxTokens: 8192
            reasoningEfforts: false
      openrouter:
        displayName: OpenRouter
        apiKeyEnv: OPENROUTER_API_KEY
        api: openai-completions
        baseURL: https://openrouter.ai/api/v1
        reasoning: medium
        defaultContextWindow: 1048576
        defaultMaxTokens: 65536
        compat:
          thinkingFormat: openrouter
        models:
          - id: google/gemini-4-carbon
            name: Google Gemini 4 Carbon (OpenRouter)
            input:
              - text
              - image
            contextWindow: 1048576
            maxTokens: 65536
            reasoningEfforts:
              low: low
              medium: medium
              high: high
            compat:
              thinkingFormat: openrouter
          - id: qwen/qwen3.8-27b
            name: Qwen3.8 27B (OpenRouter)
            input:
              - text
              - image
            contextWindow: 262144
            maxTokens: 32768
            reasoningEfforts:
              'off': null
              low: low
              medium: medium
              high: xhigh
            compat:
              thinkingFormat: openrouter
YAML
fi

sync_tarball_packages() {
  rm -f "${TARBALL_DIR:?}"/*.tgz
  set --
  for pkg in \
    dsh-galley \
    dsh-galley-templates \
    dsh-web-missions \
    dsh-web-discovery \
    dsh-fundus \
    dsh-plates \
    dsh-compaction-studio \
    dsh-ivory-shell \
    dsh-regisseur
  do
    # Prefer monorepo packages/<brick>; fall back to standalone ~/dev/<brick>
    if [ -f "$MONOREPO_ROOT/packages/$pkg/package.json" ]; then
      pkg_dir="$MONOREPO_ROOT/packages/$pkg"
    elif [ -f "$DEV_ROOT/$pkg/package.json" ]; then
      pkg_dir="$DEV_ROOT/$pkg"
    else
      echo "[ivory-3088] SKIP $pkg (not found in monorepo or $DEV_ROOT)" >&2
      continue
    fi
    if [ -f "$pkg_dir/lib/index.js" ]; then
      echo "[ivory-3088] packing $pkg ($pkg_dir) -> $TARBALL_DIR"
      tgz_path=$(cd "$pkg_dir" && pnpm pack --pack-destination "$TARBALL_DIR" | tail -n 1)
      rm -rf "${IVORY_HOME:?}/profiles/web/node_modules/${pkg:?}"
      set -- "$@" "$tgz_path"
    fi
  done

  echo "[ivory-3088] installing $# tarballs into $IVORY_HOME/profiles/web (zero symlinks)"
  env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
    DSH_HOME="$IVORY_HOME" dsh plugin --profile web add "$@"
}

if [ "${1:-}" = "--sync-packages" ]; then
  shift
  sync_tarball_packages
  exit 0
fi

# Auto-sync on very first run if web profile does not exist yet
if [ ! -f "$IVORY_HOME/profiles/web/package.json" ]; then
  sync_tarball_packages
fi

unset LLAMA_API_KEY LLAMA_API_KEY_FILE

if [ "${1:-}" = "--dump-config" ]; then
  shift
  exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
    IVORY_COURSES_ROOT="$COURSES_ROOT" \
    DSH_HOME="$IVORY_HOME" dsh --profile web --dump-config "$@"
fi

exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
  IVORY_COURSES_ROOT="$COURSES_ROOT" \
  DSH_HOME="$IVORY_HOME" dsh web --port 3088 "$@"
