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
  --notes "Claude.ai 설정의 스킬 메뉴에서 ZIP을 하나씩 올린다. 다른 스킬이 prego-interpretation을 따르므로 함께 올린다."
