#!/bin/bash
# PostToolUse(Read|Edit|Write|MultiEdit): the project's rules that come from the kit, not from files in the project.
# Claude Code cannot load rules from a plugin, so a project set up with {"foundation": ...} or {"rules": "plugin"} in
# .claude/wajiha-kit.json (rules-lib.sh) has no .claude/rules/ files of its own. This hook gives Claude the plugin's
# rule files the first time in a session (or in a subagent) that it touches a file whose path matches the rule's
# `paths:` globs. Each rule goes out once. A rule file of the same name in the project's .claude/rules/ wins.
# Context only: it never blocks.
set -u
. "$(dirname "$0")/lib.sh"
. "$(dirname "$0")/rules-lib.sh"

MODE="$(rules_mode)"
[ -n "$MODE" ] || exit 0

hook_read_input
FILE="$(hook_field '.tool_input.file_path')"
[ -n "$FILE" ] || exit 0
REL="$(hook_rel_path "$FILE")"
[ -n "$REL" ] || exit 0
SESSION_ID="$(hook_field '.session_id')"
AGENT_ID="$(hook_field '.agent_id')"
SEEN="$HOOK_STATE_DIR/rules-seen/${SESSION_ID:-unknown}${AGENT_ID:+-$AGENT_ID}.txt"
SRC_DIRS="$(kit_list '.srcDirs' | grep -vx 'src' | sed 's#/*$##')"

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

# The globs in a rule file's front matter, one per line; a leading / means the project root.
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

# A rule's text without its front matter.
strip_front() {
  awk 'NR == 1 && $0 == "---" { skip = 1; next } skip && $0 == "---" { skip = 0; next } !skip { print }'
}

matches() { # <glob>
  local glob="$1" root=""
  case "$glob" in /*) root=1; glob="${glob#/}" ;; esac
  local pattern
  pattern="$(glob_regex "$glob")"
  if [ -n "$root" ]; then printf '%s' "$REL" | grep -Eq "^$pattern$"; else printf '%s' "$REL" | grep -Eq "^$pattern$|/$pattern$"; fi && return 0
  case "$glob" in
    src/*)
      local dir
      while IFS= read -r dir; do
        [ -n "$dir" ] || continue
        printf '%s' "$REL" | grep -Eq "^$(glob_regex "$dir/${glob#src/}")$" && return 0
      done <<<"$SRC_DIRS"
      ;;
  esac
  return 1
}

MAX_CHARS=9000
OUT=""
NAMES=""
while IFS='|' read -r name file scope; do
  [ -n "$name" ] || continue
  [ -f "$HOOK_ROOT/.claude/rules/$name" ] && continue
  grep -qxF "$name" "$SEEN" 2>/dev/null && continue
  effective="$(rule_effective_file "$name" "$file" "$scope")"
  hit=""
  while IFS= read -r glob; do
    [ -n "$glob" ] || continue
    matches "$glob" && { hit=1; break; }
  done < <(rule_paths "$effective")
  [ -n "$hit" ] || continue
  body="$(rule_fill "$effective" | strip_front)"
  if [ "${#body}" -gt $((MAX_CHARS - 1000)) ]; then
    body="This rule is long (${#body} characters), so it is not pasted here. Read it in full with the Read tool before you change this file: $effective"
  fi
  piece=$'\n'"=== Rule: ${name%.md} (kit rule for $REL) ==="$'\n'"$body"$'\n'
  [ -n "$NAMES" ] && [ $((${#OUT} + ${#piece})) -gt "$MAX_CHARS" ] && break
  NAMES="$NAMES$name"$'\n'
  OUT="$OUT$piece"
done < <(rules_sources)
[ -n "$NAMES" ] || exit 0

mkdir -p "$(dirname "$SEEN")"
find "$(dirname "$SEEN")" -name '*.txt' -mtime +3 -delete 2>/dev/null
printf '%s' "$NAMES" >>"$SEEN"
NOTE=""
[ "$MODE" = plugin ] && NOTE=$'\n'"The tool and folder names in these rules are examples: where this project uses another library or layout (the stack is in .claude/wajiha-kit.json, the project map in .claude/rules/project.md), apply the principle with the project's own."
hook_context PostToolUse "The project's rules for this file come from the wajiha-kit plugin (the project holds no copy of them). Follow them:$OUT$NOTE"
exit 0
