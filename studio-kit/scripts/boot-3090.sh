#!/bin/sh
# Shared Ivory Tower air-gapped `:3090` acceptance launcher & config verifier.
#
# CRITICAL SAFETY INVARIANTS:
# 1. Uses an isolated `DSH_HOME` (`$DIR/.dsh/dsh-home-3090`) so installing or
#    testing a bundle NEVER touches the operator's live `~/.dsh` (`:3080`) profile.
# 2. Resolves the calling brick's repo root from the invoking symlink path ($0),
#    never `pwd -P` on the symlink target, so cwd stays inside the brick repo.
# 3. NEVER runs `pkill dsh` or `pkill node` (`:3080`, `:8080`, `:11434` are sacred).
#
# Usage:
#   ./agent/scripts/boot-3090.sh                 # install brick into isolated DSH_HOME & boot :3090
#   ./agent/scripts/boot-3090.sh --dump-config   # install brick into isolated DSH_HOME & print composed Cordis tree
set -e

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
DIR="$(CDPATH= cd -- "$SCRIPT_DIR/../.." && pwd)"
cd "$DIR" || exit 1

if [ -f "$DIR/.env.local" ]; then
  # shellcheck disable=SC1091
  . "$DIR/.env.local"
fi

REAL_DSH_HOME="${HOME}/.dsh"
IVORY_DSH_HOME="${DSH_IVORY_HOME:-$DIR/.dsh/dsh-home-3090}"
mkdir -p "$IVORY_DSH_HOME"

# Reuse credentials/env read-only if present; copy home-level cordis.patch.yml once (never symlink).
if [ -f "$REAL_DSH_HOME/.credentials.yaml" ] && [ ! -e "$IVORY_DSH_HOME/.credentials.yaml" ]; then
  ln -s "$REAL_DSH_HOME/.credentials.yaml" "$IVORY_DSH_HOME/.credentials.yaml"
fi
if [ -f "$REAL_DSH_HOME/.env" ] && [ ! -e "$IVORY_DSH_HOME/.env" ]; then
  ln -s "$REAL_DSH_HOME/.env" "$IVORY_DSH_HOME/.env"
fi
if [ -f "$REAL_DSH_HOME/cordis.patch.yml" ] && [ ! -e "$IVORY_DSH_HOME/cordis.patch.yml" ]; then
  cp "$REAL_DSH_HOME/cordis.patch.yml" "$IVORY_DSH_HOME/cordis.patch.yml"
fi

unset LLAMA_API_KEY LLAMA_API_KEY_FILE

# Pack current brick via pnpm pack (rewrites "workspace:*" → concrete versions) into an
# isolated tarball dir, then install the .tgz (never add a workspace folder path — that
# would leave EUNSUPPORTEDPROTOCOL for dsh plugin add).
TARBALL_DIR="${IVORY_DSH_HOME}/tarballs"
mkdir -p "$TARBALL_DIR"
rm -f "${TARBALL_DIR:?}"/*.tgz
echo "[ivory-3090] packing $DIR -> $TARBALL_DIR"
TGZ_PATH=$(cd "$DIR" && pnpm pack --pack-destination "$TARBALL_DIR" | tail -n 1)
echo "[ivory-3090] installing $TGZ_PATH into $IVORY_DSH_HOME/profiles/web"
env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
  DSH_HOME="$IVORY_DSH_HOME" dsh plugin --profile web add "$TGZ_PATH"

if [ "${1:-}" = "--dump-config" ]; then
  shift
  exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
    DSH_HOME="$IVORY_DSH_HOME" dsh --profile web --dump-config "$@"
fi

exec env -u DSH_WEB_URL -u DSH_SHELL -u DSH_SESSION_ID -u DSH_PROFILE -u DSH_PROFILE_DIR \
  DSH_HOME="$IVORY_DSH_HOME" dsh web --port 3090 --no-open "$@"
