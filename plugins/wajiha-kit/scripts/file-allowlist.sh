#!/bin/bash -p
set -u
ALLOW_CONFIG="${CLAUDE_PROJECT_DIR:-$PWD}/.claude/wajiha-kit.json"
[ -f "$ALLOW_CONFIG" ] || exit 0
grep -q '"fileAllowlist"' "$ALLOW_CONFIG" 2>/dev/null || exit 0

export HOOK_KIND=guard
. "$(dirname "$0")/lib.sh"

hook_read_input

SETTINGS="$(jq -r '
  .fileAllowlist
  | if . == null then "off"
    elif type != "object" then "bad"
    elif .enabled != true then "off"
    elif (.paths | type) != "array" then "bad"
    elif .mode == "block" then "block"
    else "warn" end' "$KIT_CONFIG" 2>/dev/null)" || SETTINGS=bad
[ -n "$SETTINGS" ] || SETTINGS=bad
[ "$SETTINGS" != off ] || exit 0

TOOL="$(hook_field '.tool_name')"
FILE="$(hook_field '.tool_input.file_path')"
[ -n "$FILE" ] || FILE="$(hook_field '.tool_input.notebook_path')"
[ -n "$FILE" ] || exit 0

lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }

FILE="$(hook_normalise_path "$FILE")"
REAL="$(hook_physical_path "$FILE")"
ROOT_GIVEN="$(lower "$HOOK_ROOT")"
ROOT_REAL="$(lower "$(hook_physical_path "$HOOK_ROOT")")"

project_rel() {
  local root="$1" path rel
  path="$(lower "$2")"
  case "$path" in "$root"/*) rel="${path:${#root}+1}" ;; *) return 0 ;; esac
  case "$rel" in .claude/worktrees/*/*) rel="${rel#.claude/worktrees/}"; rel="${rel#*/}" ;; esac
  printf '%s' "$rel"
}

GIVEN_REL="$(project_rel "$ROOT_GIVEN" "$FILE")"
REAL_REL="$(project_rel "$ROOT_REAL" "$REAL")"
[ -n "$GIVEN_REL$REAL_REL" ] || exit 0

for rel in "$GIVEN_REL" "$REAL_REL"; do
  case "$rel" in
    .claude/wajiha-kit.json | .claude/settings.json | .claude/settings.local.json)
      hook_ask_later "this edits $rel while the file allowlist is on, and that file can widen or switch off the list."
      hook_finish
      ;;
  esac
done

[ "$SETTINGS" != bad ] ||
  hook_deny "Blocked: fileAllowlist in .claude/wajiha-kit.json can't be read. It is an object: {\"enabled\": true, \"mode\": \"warn\" or \"block\", \"paths\": [\"src/feature/**\"]}."

PATTERNS="$(jq -r '.fileAllowlist.paths[] | strings' "$KIT_CONFIG" 2>/dev/null | tr '[:upper:]' '[:lower:]' | tr '\\' '/')"

listed() {
  local rel="$1" pattern
  while IFS= read -r pattern; do
    pattern="${pattern#./}"
    pattern="${pattern%/\*\*}"
    pattern="${pattern%/}"
    [ -n "$pattern" ] || continue
    case "$rel" in $pattern | $pattern/*) return 0 ;; esac
  done <<<"$PATTERNS"
  return 1
}

OUTSIDE=""
for rel in "$GIVEN_REL" "$REAL_REL"; do
  [ -n "$rel" ] || continue
  case "$rel" in .claude/state/*) continue ;; esac
  listed "$rel" || { OUTSIDE="$rel"; break; }
done
[ -n "$OUTSIDE" ] || exit 0

mkdir -p "$HOOK_STATE_DIR" 2>/dev/null &&
  printf '%s\t%s\t%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$SETTINGS" "$TOOL" "$OUTSIDE" >>"$HOOK_STATE_DIR/file-allowlist.log" 2>/dev/null

if [ "$SETTINGS" = block ]; then
  hook_deny "Blocked: $OUTSIDE is not on this task's file allowlist (fileAllowlist.paths in .claude/wajiha-kit.json). Stay inside the list, or tell the user which file is missing and why, and let them add it."
fi
hook_context PreToolUse "wajiha-kit file allowlist (warn mode): $OUTSIDE is not on this task's list (fileAllowlist.paths in .claude/wajiha-kit.json). Say why this file is needed in your report, or leave it unchanged."
exit 0
