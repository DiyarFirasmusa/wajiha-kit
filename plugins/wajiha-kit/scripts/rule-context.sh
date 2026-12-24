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
SEEN_NAMES=""
[ -f "$SEEN" ] && SEEN_NAMES="$(tr -d '\r' <"$SEEN")"

# matching_rules <rule file>... → the ones with a glob in their front matter (`paths:`) that covers REL. A leading /
# means the project root; a glob under src/ is tried under each of srcDirs too. One awk reads them all.
matching_rules() {
  REL="$REL" SRC_DIRS="$RAW_SRC_DIRS" awk '
    # A glob as a regex: ** crosses folders, * does not, {a,b} is a choice.
    function regex_of(glob,   i, c, out) {
      out = ""
      for (i = 1; i <= length(glob); i++) {
        c = substr(glob, i, 1)
        if (substr(glob, i, 3) == "**/") { out = out "(.*/)?"; i += 2 }
        else if (substr(glob, i, 2) == "**") { out = out ".*"; i++ }
        else if (c == "*") out = out "[^/]*"
        else if (c == "?") out = out "[^/]"
        else if (c == "{") out = out "("
        else if (c == "}") out = out ")"
        else if (c == ",") out = out "|"
        else if (index(".+^$()|\\", c)) out = out "\\" c
        else out = out c
      }
      return out
    }
    function covers(glob,   i, root) {
      root = sub(/^\//, "", glob)
      if (rel ~ ((root ? "^(" : "(^|/)(") regex_of(glob) ")$")) return 1
      if (glob ~ /^src\//)
        for (i = 1; i <= dirs; i++)
          if (dir[i] != "" && rel ~ ("^(" regex_of(dir[i] "/" substr(glob, 5)) ")$")) return 1
      return 0
    }
    BEGIN {
      rel = ENVIRON["REL"]
      dirs = split(ENVIRON["SRC_DIRS"], dir, "\037")
      for (i = 1; i <= dirs; i++) { if (dir[i] == "src") dir[i] = ""; sub(/\/+$/, "", dir[i]) }
    }
    { sub(/\r$/, "") }
    FNR == 1 { front = ($0 == "---"); on = 0; next }
    !front { next }
    $0 == "---" { front = 0; next }
    /^paths:/ { on = 1; next }
    on && /^[[:space:]]*-[[:space:]]/ {
      line = $0
      sub(/^[[:space:]]*-[[:space:]]*/, "", line)
      gsub(/^["\047]|["\047][[:space:]]*$/, "", line)
      if (covers(line)) { print FILENAME; front = 0 }
      next
    }
    { on = 0 }
  ' "$@"
}

# A rule's text without its front matter.
strip_front() {
  awk 'NR == 1 && $0 == "---" { skip = 1; next } skip && $0 == "---" { skip = 0; next } !skip { print }'
}

# The rules this session has not had yet, and of those the ones for this file.
RULE_NAMES=()
RULE_FILES=()
while IFS='|' read -r name file scope; do
  [ -n "$name" ] || continue
  [ -f "$HOOK_ROOT/.claude/rules/$name" ] && continue
  case $'\n'"$SEEN_NAMES"$'\n' in *$'\n'"$name"$'\n'*) continue ;; esac
  [ -n "$scope" ] && file="$(rule_effective_file "$name" "$file" "$scope")"
  RULE_NAMES+=("$name")
  RULE_FILES+=("$file")
done < <(rules_sources)
[ ${#RULE_FILES[@]} -gt 0 ] || exit 0
MATCHED="$(matching_rules "${RULE_FILES[@]}")"
[ -n "$MATCHED" ] || exit 0

MAX_CHARS=9000
OUT=""
NAMES=""
RULES_REPO="$(kit_github_repo)"
for i in "${!RULE_FILES[@]}"; do
  name="${RULE_NAMES[$i]}"
  effective="${RULE_FILES[$i]}"
  case $'\n'"$MATCHED"$'\n' in *$'\n'"$effective"$'\n'*) ;; *) continue ;; esac
  body="$(rule_fill "$effective" | strip_front)"
  if [ "${#body}" -gt $((MAX_CHARS - 1000)) ]; then
    body="This rule is long (${#body} characters), so it is not pasted here. Read it in full with the Read tool before you change this file: $effective"
  fi
  piece=$'\n'"=== Rule: ${name%.md} (kit rule for $REL) ==="$'\n'"$body"$'\n'
  [ -n "$NAMES" ] && [ $((${#OUT} + ${#piece})) -gt "$MAX_CHARS" ] && break
  NAMES="$NAMES$name"$'\n'
  OUT="$OUT$piece"
done
[ -n "$NAMES" ] || exit 0

mkdir -p "$(dirname "$SEEN")"
find "$(dirname "$SEEN")" -name '*.txt' -mtime +3 -delete 2>/dev/null
printf '%s' "$NAMES" >>"$SEEN"
NOTE="$(rules_layout_note)"
[ -n "$NOTE" ] && NOTE=$'\n'"$NOTE"
[ "$MODE" = plugin ] && NOTE=$'\n'"The tool and folder names in these rules are examples: where this project uses another library or layout (the stack is in .claude/wajiha-kit.json, the project map in .claude/rules/project.md), apply the principle with the project's own."
hook_context PostToolUse "The project's rules for this file come from the wajiha-kit plugin (the project holds no copy of them). Follow them:$OUT$NOTE"
exit 0
