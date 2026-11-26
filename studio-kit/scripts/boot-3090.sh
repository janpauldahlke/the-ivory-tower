#!/bin/sh
# Shared Ivory Tower acceptance `dsh web` launcher on :3090.
# Resolves the calling brick's repo root from the invoking symlink path ($0),
# never `pwd -P` on the symlink target, so cwd stays inside the brick repo.
#
# Sacred rule: NEVER `pkill dsh` or `pkill node` (:3080, :8080, :11434 are sacred).
set -e
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
DIR="$(CDPATH= cd -- "$SCRIPT_DIR/../.." && pwd)"
cd "$DIR" || exit 1
if [ -f "$DIR/.env.local" ]; then
  # shellcheck disable=SC1091
  . "$DIR/.env.local"
fi
unset LLAMA_API_KEY LLAMA_API_KEY_FILE
exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
  dsh web --port 3090 --no-open
