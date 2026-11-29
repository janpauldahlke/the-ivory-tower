#!/bin/sh
# The Ivory Tower — Air-Gapped `:3090` Single-Brick Smoke Launcher (Zero Symlinks).
#
# Usage:
#   ./scripts/boot-3090.sh packages/dsh-plates --dump-config
#   ./scripts/boot-3090.sh packages/dsh-plates
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
MONOREPO_ROOT="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)"

TARGET_ARG="${1:-.}"
if [ -d "$TARGET_ARG" ] && [ -f "$TARGET_ARG/package.json" ]; then
  DIR="$(CDPATH= cd -- "$TARGET_ARG" && pwd)"
  shift
elif [ -f "$MONOREPO_ROOT/packages/$TARGET_ARG/package.json" ]; then
  DIR="$MONOREPO_ROOT/packages/$TARGET_ARG"
  shift
elif [ -f "$PWD/package.json" ] && [ "$PWD" != "$MONOREPO_ROOT" ]; then
  DIR="$PWD"
else
  echo "Usage: ./scripts/boot-3090.sh <packages/dsh-name | dsh-name> [--dump-config]" >&2
  exit 2
fi

cd "$DIR" || exit 1

REAL_DSH_HOME="${HOME}/.dsh"
IVORY_DSH_HOME="${DSH_IVORY_HOME:-$DIR/.dsh/dsh-home-3090}"
mkdir -p "$IVORY_DSH_HOME"
chmod 700 "$IVORY_DSH_HOME"

# Copy credentials/env once as real files (NEVER ln -s symlinks)
if [ -f "$REAL_DSH_HOME/.credentials.yaml" ] && [ ! -f "$IVORY_DSH_HOME/.credentials.yaml" ]; then
  cp -p "$REAL_DSH_HOME/.credentials.yaml" "$IVORY_DSH_HOME/.credentials.yaml"
  chmod 600 "$IVORY_DSH_HOME/.credentials.yaml"
fi
if [ -f "$REAL_DSH_HOME/.env" ] && [ ! -f "$IVORY_DSH_HOME/.env" ]; then
  cp -p "$REAL_DSH_HOME/.env" "$IVORY_DSH_HOME/.env"
  chmod 600 "$IVORY_DSH_HOME/.env"
fi
if [ -f "$REAL_DSH_HOME/cordis.patch.yml" ] && [ ! -f "$IVORY_DSH_HOME/cordis.patch.yml" ]; then
  cp -p "$REAL_DSH_HOME/cordis.patch.yml" "$IVORY_DSH_HOME/cordis.patch.yml"
fi

unset LLAMA_API_KEY LLAMA_API_KEY_FILE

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
