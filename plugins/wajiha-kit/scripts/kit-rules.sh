#!/bin/bash
# The rules a project gets from the plugin (rules-lib.sh), for people and for agents that need to read them:
#   kit-rules.sh list            one line per rule: name, scope, the file to read
#   kit-rules.sh show <name>     the rule's text with the project's values filled in
# Prints nothing for a project that keeps its own copies in .claude/rules/. Read-only. A project on an earlier folder
# layout gets a sentence about it on stderr: stdout stays the rule's text alone, which kit-prune.sh compares.
set -u
. "$(dirname "$0")/lib.sh"
. "$(dirname "$0")/rules-lib.sh"

# The git rule covers no file: the session start gives it, so rules_sources leaves it out.
all_rules() {
  rules_sources
  [ -n "$(rules_mode)" ] && printf 'git.md|%s|\n' "$RULES_PLUGIN/templates/shared/rules/git.md"
}

case "${1:-list}" in
  list)
    mode="$(rules_mode)"
    [ -n "$mode" ] || { echo "This project keeps its rules in .claude/rules/ (no plugin rules)."; exit 0; }
    while IFS='|' read -r name file scope; do
      [ -n "$name" ] || continue
      own=""
      [ -f "$HOOK_ROOT/.claude/rules/$name" ] && own=" (the project's own copy wins)"
      printf '%s\t%s\t%s%s\n' "${name%.md}" "${scope:-all}" "$file" "$own"
    done < <(all_rules)
    rules_layout_note >&2
    ;;
  show)
    want="${2:-}"
    [ -n "$want" ] || { echo "usage: kit-rules.sh show <name>" >&2; exit 64; }
    while IFS='|' read -r name file scope; do
      [ "${name%.md}" = "${want%.md}" ] || continue
      rule_fill "$(rule_effective_file "$name" "$file" "$scope")"
      rules_layout_note >&2
      exit 0
    done < <(all_rules)
    echo "no such rule: $want" >&2
    exit 1
    ;;
  *) echo "usage: kit-rules.sh list | show <name>" >&2; exit 64 ;;
esac
