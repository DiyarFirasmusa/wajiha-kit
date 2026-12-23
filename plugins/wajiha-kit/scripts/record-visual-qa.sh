#!/bin/bash
# Records that the screens changed in this checkout passed (or failed) the visual-qa check, in .claude/state/visual-qa.json
# (gitignored): a hash of each UI file as it is now, which the Stop hook visual-gate.sh compares with.
#
#   "${CLAUDE_PLUGIN_ROOT}"/scripts/record-visual-qa.sh <pass|fail> "<one-line summary>"
set -u
. "$(dirname "$0")/lib.sh"

RESULT="${1:-}"
SUMMARY="${2:-}"
case "$RESULT" in
  pass | fail) ;;
  *) echo "usage: record-visual-qa.sh <pass|fail> <summary>" >&2; exit 64 ;;
esac

mkdir -p "$HOOK_STATE_DIR"
FILES="$( {
  hook_changed_src_files
  cat "$HOOK_STATE_DIR"/sessions/*.main-edits 2>/dev/null
} | sort -u | grep -E '\.(tsx|jsx|vue|svelte|astro|css|scss|sass|less|html)$' | grep -vE '\.(test|spec|stories)\.|/e2e/|/__tests__/|/mocks/')"

LIST="$(
  printf '%s\n' "$FILES" | while IFS= read -r file; do
    [ -n "$file" ] && [ -f "$HOOK_ROOT/$file" ] || continue
    printf '%s\t%s\n' "$file" "$(hook_hash <"$HOOK_ROOT/$file")"
  done
)"
printf '%s\n' "$LIST" | jq -Rn --arg result "$RESULT" --arg summary "$SUMMARY" --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{result: $result, summary: $summary, at: $at, files: ([inputs | select(length > 0) | split("\t") | {(.[0]): .[1]}] | add // {})}' \
  >"$HOOK_STATE_DIR/visual-qa.json.tmp" 2>/dev/null &&
  mv "$HOOK_STATE_DIR/visual-qa.json.tmp" "$HOOK_STATE_DIR/visual-qa.json" &&
  echo "visual-qa: $RESULT recorded for $(printf '%s\n' "$LIST" | grep -c .) screen file(s) in $HOOK_STATE_DIR/visual-qa.json"
