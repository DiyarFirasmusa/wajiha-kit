#!/bin/bash
# Stop: the screens this session changed must have passed the visual-qa check (the reference, anything out of place, phone
# widths in Arabic and English) before Claude finishes. It asks once for each state of those files (never twice for the same
# content, at most three times in a session), and stays out of the way:
#   - only for a project whose .claude/wajiha-kit.json has a reference (setup makes it mandatory), and guards.visualGate is not false
#   - only for UI files (tsx, jsx, vue, svelte, astro, css, scss, html) the MAIN session edited itself (the .main-edits list)
#   - a file whose content is the one the last passing check recorded (record-visual-qa.sh) counts as checked
# It can't open a browser itself: it asks Claude to run the visual-qa skill, which records its result with record-visual-qa.sh.
set -u
. "$(dirname "$0")/lib.sh"

hook_read_input
kit_switch visualGate || exit 0
[ -n "$(kit_get '.reference.value' '')" ] || exit 0
if [ -f "$HOOK_STATE_DIR/task-mode.json" ] && [ "$(jq -r '.mode // empty' "$HOOK_STATE_DIR/task-mode.json" 2>/dev/null)" = read-only ]; then exit 0; fi
SESSION_ID="$(hook_field '.session_id')"
MAIN_EDITS="$HOOK_STATE_DIR/sessions/${SESSION_ID:-unknown}.main-edits"
[ -s "$MAIN_EDITS" ] || exit 0
RECORD="$HOOK_STATE_DIR/visual-qa.json"

# The passing record, read once: "file<TAB>hash" lines.
RECORDED="$(jq -r 'select(.result == "pass") | .files // {} | to_entries[] | "\(.key)\t\(.value)"' "$RECORD" 2>/dev/null | tr -d '\r')"
TAB="$(printf '\t')"
PENDING=""
STATE=""
COUNT=0
screen_files() {
  sort -u "$MAIN_EDITS" | tr -d '\r' | while IFS= read -r file; do
    case "$file" in
      *.tsx | *.jsx | *.vue | *.svelte | *.astro | *.css | *.scss | *.sass | *.less | *.html) ;;
      *) continue ;;
    esac
    case "$file" in *.test.* | *.spec.* | *.stories.* | */e2e/* | */__tests__/* | */mocks/*) continue ;; esac
    printf '%s\n' "$file"
  done
}
while IFS= read -r line; do
  [ -n "$line" ] || continue
  HASH="${line%% *}"
  file="${line#* }"
  case "
$RECORDED
" in *"
$file$TAB$HASH
"*) continue ;; esac
  PENDING="${PENDING:+$PENDING
}$file"
  STATE="$STATE$file:$HASH;"
  COUNT=$((COUNT + 1))
done <<EOF_EDITS
$(screen_files | hook_hash_files)
EOF_EDITS
[ "$COUNT" -gt 0 ] || exit 0

# Asked already for exactly these files as they are now, or three times in this session: Claude may finish and say
# what was not checked. A screen edited after the question is a new state and is asked about again.
ASKED_FILE="$HOOK_STATE_DIR/sessions/${SESSION_ID:-unknown}.visual-asked"
STATE_HASH="$(printf '%s' "$STATE" | hook_hash)"
ASKS="$(grep -c . "$ASKED_FILE" 2>/dev/null)"
if grep -Fqx "$STATE_HASH" "$ASKED_FILE" 2>/dev/null || [ "${ASKS:-0}" -ge 3 ]; then exit 0; fi
printf '%s\n' "$STATE_HASH" >>"$ASKED_FILE" 2>/dev/null

# The real path: the Bash tool has no CLAUDE_PLUGIN_ROOT, and hook output is not filled in like skill text is.
HERE="$(cd "$(dirname "$0")" && pwd)"
{
  echo "You changed $COUNT screen file(s) this session and none of them has passed the visual check yet:"
  printf '%s\n' "$PENDING" | head -n 8 | sed 's/^/  - /'
  [ "$COUNT" -gt 8 ] && echo "  - and $((COUNT - 8)) more"
  echo
  echo "Run the visual-qa skill on the routes these files render (the reference, anything out of place, phone widths in Arabic and English)."
  echo "When it passes, record it: \"$HERE/record-visual-qa.sh\" pass \"<what was checked>\"."
  echo "When the browser or dev server can't run here, say so in your final answer and list what was not checked, then finish."
} >&2
exit 2
