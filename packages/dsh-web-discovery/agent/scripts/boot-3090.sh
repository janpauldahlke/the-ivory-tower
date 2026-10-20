#!/bin/sh
# Boot the acceptance `dsh web` on :3090 for dsh-web-discovery.
# Adapted from dsh-web-missions/agent/scripts/boot-3090.sh — cwd = this repo
# (workspace keying). Sources repo-root .env.local (never prints keys).
#
# Ownership: this agent owns :3090. Prefer REUSE via health curl if already up.
# Sacred: never kill/restart :3080 / :8080 / :11434. Never `pkill dsh` /
# `pkill node`. Restart :3090 only by killing the pid from `ss -ltnp | grep :3090`.
#
# UI token: each spawn prints a browser token — bare http://127.0.0.1:3090/ is
# 401 without it. Plugin routes (/api/…/health) are tokenless.
set -e
DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$DIR" || exit 1
if [ ! -f "$DIR/.env.local" ]; then
  echo "boot-3090: missing $DIR/.env.local — copy from .env.local.example (or from dsh-web-missions/.env.local)" >&2
  exit 1
fi
# shellcheck disable=SC1091
. "$DIR/.env.local"
# LLAMA_API_KEY arms llama-server; dsh stub is LLAMACPP_API_KEY only.
unset LLAMA_API_KEY LLAMA_API_KEY_FILE
exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
  dsh web --port 3090 --no-open
