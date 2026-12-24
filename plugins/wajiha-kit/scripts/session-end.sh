#!/bin/bash
# SessionEnd: removes this session's working files from .claude/state (the main-session edit list the Stop gate reads).
# Claude Code gives all SessionEnd hooks 1.5 seconds together and cancels what is still running; the timeout of a plugin's hook
# doesn't change that. lib.sh and jq alone can take longer on Windows, so this one uses neither, and session-context.sh removes
# what older sessions left.
set -u
IFS= read -r -d '' INPUT
[[ "$INPUT" =~ \"session_id\"[[:space:]]*:[[:space:]]*\"([A-Za-z0-9_-][A-Za-z0-9._-]*)\" ]] || exit 0
PROJECT="${CLAUDE_PROJECT_DIR:-$PWD}"
SESSION="/.claude/state/sessions/${BASH_REMATCH[1]}"
case "$PROJECT" in [A-Za-z]:*) SESSION="${PROJECT//\\//}$SESSION" ;; *) SESSION="$PROJECT$SESSION" ;; esac
[ -d "${SESSION%/*}" ] || exit 0
rm -f "$SESSION.main-edits" "$SESSION.bash-fp" "$SESSION".*.before 2>/dev/null
exit 0
