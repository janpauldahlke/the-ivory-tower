#!/usr/bin/env bash
# migration/import-brick.sh — Deterministic Wave-1 History Importer with Git Tree-SHA Gate.
#
# Clones /home/hagbard/dev/<brick> into a throwaway /tmp/wave1/<brick>, strips tags,
# rewrites all historical paths under packages/<brick>/, verifies 100% git tree-SHA
# parity against migration/baseline/<brick>.tree.txt, and merges into the monorepo
# with zero file edits.
#
# Usage:
#   ./migration/import-brick.sh <brick-name>
set -euo pipefail

brick="${1:-}"
if [ -z "$brick" ]; then
  echo "Usage: ./migration/import-brick.sh <brick-name>" >&2
  exit 2
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ORIG_DIR="/home/hagbard/dev/$brick"
TMP_DIR="/tmp/wave1/$brick"

if [ ! -d "$ORIG_DIR/.git" ]; then
  echo "STOP: missing original git repo at $ORIG_DIR" >&2
  exit 1
fi
if [ -n "$(git -C "$ORIG_DIR" status --porcelain)" ]; then
  echo "STOP: original repo $ORIG_DIR has dirty working tree" >&2
  exit 1
fi
if [ -n "$(git -C "$REPO_ROOT" status --porcelain)" ]; then
  echo "STOP: monorepo root has uncommitted changes; commit before importing $brick" >&2
  exit 1
fi
if [ -e "$REPO_ROOT/packages/$brick" ]; then
  echo "STOP: packages/$brick already exists" >&2
  exit 1
fi

rm -rf "${TMP_DIR:?}"
mkdir -p /tmp/wave1
git clone --no-hardlinks "$ORIG_DIR" "$TMP_DIR"

cd "$TMP_DIR"
git tag -l | xargs -r git tag -d
branch="$(git symbolic-ref --short HEAD)"

export TARGET_PREFIX="packages/$brick/"
FILTER_BRANCH_SQUELCH_WARNING=1 git filter-branch --index-filter '
  git ls-files -s | sed "s,\t\"*,&${TARGET_PREFIX}," | GIT_INDEX_FILE="$GIT_INDEX_FILE.new" git update-index --index-info &&
  mv "$GIT_INDEX_FILE.new" "$GIT_INDEX_FILE"
' HEAD

expected_tree="$(cat "$REPO_ROOT/migration/baseline/$brick.tree.txt")"
actual_tree="$(git rev-parse "HEAD:packages/$brick")"
if [ "$expected_tree" != "$actual_tree" ]; then
  echo "STOP: tree SHA mismatch on $brick ($actual_tree != $expected_tree)" >&2
  exit 1
fi

orig_sha="$(cut -c1-7 "$REPO_ROOT/migration/baseline/$brick.head.txt")"
ver="$(node -p "require('./packages/$brick/package.json').version")"

cd "$REPO_ROOT"
git remote remove "import-$brick" 2>/dev/null || true
git remote add "import-$brick" "$TMP_DIR"
git fetch --no-tags "import-$brick"
git merge --allow-unrelated-histories --no-edit "import-$brick/$branch" \
  -m "import: $brick@$ver (full history, $orig_sha)"
git remote remove "import-$brick"
git tag "wave1/$brick-imported"
rm -rf "${TMP_DIR:?}"

echo "✓ Imported $brick@$ver ($orig_sha) with verified tree SHA $actual_tree -> tag wave1/$brick-imported"
