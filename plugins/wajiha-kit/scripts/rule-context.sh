#!/bin/bash
# PostToolUse(Read|Edit|Write|MultiEdit): the project's rules that come from the kit, not from files in the project.
# A project made from a foundation (.claude/wajiha-kit.json: "foundation": "dashboard" | "website" | "fullstack") has no
# .claude/rules/ of its own: Claude Code cannot load rules from a plugin, so this hook gives Claude the rule files of
# the plugin (rules/foundation/<foundation>/*.md) the first time in a session it touches a file whose path matches the
# rule's `paths:` globs. Each rule goes out once per session. A rule file of the same name in the project's own
# .claude/rules/ wins and is skipped here. Context only: it never blocks.
set -u
. "$(dirname "$0")/lib.sh"

FOUNDATION="$(kit_get '.foundation' '')"
[ -n "$FOUNDATION" ] || exit 0
case "$FOUNDATION" in *[!a-z-]*) exit 0 ;; esac
DIR="$(dirname "$0")/../rules/foundation/$FOUNDATION"
[ -d "$DIR" ] || exit 0

hook_read_input
FILE="$(hook_field '.tool_input.file_path')"
[ -n "$FILE" ] || exit 0
REL="$(hook_rel_path "$FILE")"
[ -n "$REL" ] || exit 0
SESSION_ID="$(hook_field '.session_id')"
SEEN="$HOOK_STATE_DIR/rules-seen/${SESSION_ID:-unknown}.txt"

# A glob of a rule's `paths:` as a regex: ** crosses folders, * does not, {a,b} is a choice.
glob_regex() {
  local star2slash=$'\001' star2=$'\002'
  printf '%s' "$1" | sed \
    -e 's/[.+^$()|\\]/\\&/g' \
    -e "s#\*\*/#$star2slash#g" \
    -e "s#\*\*#$star2#g" \
    -e 's#\*#[^/]*#g' \
    -e 's#?#[^/]#g' \
    -e 's#{#(#g' -e 's#}#)#g' -e 's#,#|#g' \
    -e "s#$star2slash#(.*/)?#g" \
    -e "s#$star2#.*#g"
}

# The globs in a rule file's front matter, one per line.
rule_paths() {
  awk '
    NR == 1 && $0 != "---" { exit }
    NR > 1 && $0 == "---" { exit }
    /^paths:/ { on = 1; next }
    on && /^[[:space:]]*-[[:space:]]/ {
      line = $0
      sub(/^[[:space:]]*-[[:space:]]*/, "", line)
      gsub(/^["\047]|["\047][[:space:]]*$/, "", line)
      print line
      next
    }
    on { on = 0 }
  ' "$1"
}

# A rule file without its front matter.
rule_body() {
  awk 'NR == 1 && $0 == "---" { skip = 1; next } skip && $0 == "---" { skip = 0; next } !skip { print }' "$1"
}

OUT=""
NAMES=""
for rule in "$DIR"/*.md; do
  [ -f "$rule" ] || continue
  name="$(basename "$rule")"
  [ -f "$HOOK_ROOT/.claude/rules/$name" ] && continue
  grep -qxF "$name" "$SEEN" 2>/dev/null && continue
  hit=""
  while IFS= read -r glob; do
    [ -n "$glob" ] || continue
    if printf '%s' "$REL" | grep -Eq "^$(glob_regex "$glob")$"; then
      hit=1
      break
    fi
  done < <(rule_paths "$rule")
  [ -n "$hit" ] || continue
  NAMES="$NAMES$name"$'\n'
  OUT="$OUT"$'\n'"=== Rule: ${name%.md} (kit rule for $REL) ==="$'\n'"$(rule_body "$rule")"$'\n'
done
[ -n "$NAMES" ] || exit 0

mkdir -p "$(dirname "$SEEN")"
find "$(dirname "$SEEN")" -name '*.txt' -mtime +3 -delete 2>/dev/null
printf '%s' "$NAMES" >>"$SEEN"
hook_context PostToolUse "The project's rules for this file come from the wajiha-kit plugin (the project holds no .claude/rules/ files). Follow them:$OUT"
exit 0
