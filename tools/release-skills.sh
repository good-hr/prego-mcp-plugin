#!/bin/sh
# Builds one ZIP per skill for Claude.ai skill upload and publishes them as a GitHub release.
# The version comes from .codex-plugin/plugin.json, the only place it is kept.
# Usage: tools/release-skills.sh [--dry-run]
set -eu
cd "$(dirname "$0")/.."

version=$(node -p 'require("./.codex-plugin/plugin.json").version.split("+")[0]')
out=dist
rm -rf "$out"
mkdir -p "$out"

for dir in skills/*/; do
  skill=$(basename "$dir")
  (cd skills && zip -qr "../$out/$skill.zip" "$skill" -x "$skill/agents/*" "*.node-test.mjs" "*/.DS_Store")
done
ls -1 "$out"

if [ "${1:-}" = "--dry-run" ]; then
  exit 0
fi

gh release create "v$version" "$out"/*.zip \
  --title "Prego skills v$version" \
  --notes "Claude·Claude Desktop의 Settings > Capabilities에서 필요한 ZIP을 올린다."
