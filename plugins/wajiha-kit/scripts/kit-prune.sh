#!/bin/bash
# Finds (and, with --apply, removes) kit files in a project that do not belong to the chosen profile, e.g. website rules
# left in a dashboard project. Used by /wajiha-kit:setup after the user approved the list. Nothing is ever deleted:
# applied files are MOVED to .claude/kit-backup/<timestamp>/ so they can be restored.
#
#   kit-prune.sh <website|dashboard|react|fullstack> [--planned | --apply] [--include-edited] [project-dir]
#
# Output, one line per file:
#   REMOVE <path>   identical to a kit template of another profile (safe)
#   EDITED <path>   same name as another profile's kit rule, but you changed it (kept unless --include-edited)
#   YOURS <path>    not a kit file at all (never touched)
# Under an EDITED copy of a rule the plugin gives: the first lines that only the copy has, so the user can decide.
# With "rules": "plugin" in wajiha-kit.json, a copy of a rule the plugin gives is listed too: REMOVE when it is unchanged, EDITED when not.
# --planned judges those copies as if that line were there already: setup shows the whole list before it writes anything. Only a list:
# until the line is there, those copies are the only rules the project has.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
TEMPLATES="$HERE/../templates"
PROFILE="${1:-}"
case "$PROFILE" in website | dashboard | react | fullstack) shift ;; *) echo "usage: kit-prune.sh <website|dashboard|react|fullstack> [--planned | --apply] [--include-edited] [project-dir]" >&2; exit 64 ;; esac
APPLY=0
PLANNED=0
EDITED=0
PROJECT="$PWD"
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    --planned) PLANNED=1 ;;
    --include-edited) EDITED=1 ;;
    *) PROJECT="$arg" ;;
  esac
done
if [ "$PLANNED" -eq 1 ] && [ "$APPLY" -eq 1 ]; then
  echo "--planned only lists; run --apply once .claude/wajiha-kit.json says \"rules\": \"plugin\"" >&2
  exit 64
fi
RULES="$PROJECT/.claude/rules"
[ -d "$RULES" ] || { echo "no .claude/rules in $PROJECT"; exit 0; }

# Rule names this profile keeps: shared + its own.
# fullstack = the site (website rules) + the admin (dashboard rules copied as admin-<name>.md with scoped paths).
rule_names() { local dir file; for dir in "$@"; do for file in "$dir"/*.md; do [ -f "$file" ] && basename "$file"; done; done; }
if [ "$PROFILE" = fullstack ]; then
  KEEP="$(rule_names "$TEMPLATES/shared/rules" "$TEMPLATES/website/rules"; rule_names "$TEMPLATES/dashboard/rules" | sed 's/^/admin-/')"
else
  KEEP="$(rule_names "$TEMPLATES/shared/rules" "$TEMPLATES/$PROFILE/rules" | sort -u)"
fi
BACKUP="$PROJECT/.claude/kit-backup/$(date +%Y%m%d-%H%M%S)"
# Line endings don't count: on Windows git checks a file out with other ones than Claude wrote.
same_text() { cmp -s "$1" "$2" || cmp -s <(tr -d '\r' <"$1") <(tr -d '\r' <"$2"); }
# An unchanged kit file of any profile under this name, {{PLACEHOLDER}}s included.
kit_file() { # <file> <name>
  local template
  for template in "$TEMPLATES"/*/rules/"$2" "$TEMPLATES"/dashboard/variants/*/rules/"$2"; do
    [ -f "$template" ] && same_text "$1" "$template" && return 0
  done
  return 1
}
JUDGED="$PROJECT"
if [ "$PLANNED" -eq 1 ]; then
  . "$HERE/jq-compat.sh"
  JUDGED="$(mktemp -d)" || exit 1
  trap 'rm -rf "$JUDGED"' EXIT
  mkdir "$JUDGED/.claude" && cp -R "$RULES" "$JUDGED/.claude/rules"
  FRAMEWORK="$(bash "$HERE/kit-detect-stack.sh" "$PROJECT" 2>/dev/null | jq -r '.stack.framework // ""')"
  { cat "$PROJECT/.claude/wajiha-kit.json" 2>/dev/null || echo '{}'; } \
    | jq --arg p "$PROFILE" --arg f "$FRAMEWORK" '.profile = $p | .rules = "plugin" | .stack.framework = (.stack.framework // $f)' >"$JUDGED/.claude/wajiha-kit.json"
fi
# Copies an older setup left of rules the plugin gives now: the project's copy wins over the plugin's, so it goes stale.
plugin_rules() { CLAUDE_PROJECT_DIR="$JUDGED" bash "$HERE/kit-rules.sh" "$@" 2>/dev/null; }
COPIES="$(plugin_rules list | awk -F'\t' '/own copy wins\)$/ { print $1 ".md" }')"

for file in "$RULES"/*.md; do
  [ -f "$file" ] || continue
  name="$(basename "$file")"
  # In a fullstack project a dashboard rule that was copied unscoped (its globs would load for the site too) is a leftover.
  if [ "$PROFILE" = fullstack ] && [ -f "$TEMPLATES/dashboard/rules/$name" ] && same_text "$file" "$TEMPLATES/dashboard/rules/$name" \
    && ! { [ -f "$TEMPLATES/website/rules/$name" ] && same_text "$file" "$TEMPLATES/website/rules/$name"; }; then
    echo "REMOVE .claude/rules/$name (dashboard rule copied without app scope)"
    [ "$APPLY" -eq 1 ] && { mkdir -p "$BACKUP/rules" && mv "$file" "$BACKUP/rules/$name"; }
    continue
  fi
  if printf '%s\n' "$COPIES" | grep -qxF "$name"; then
    same=0
    theirs="$(plugin_rules show "${name%.md}" | tr -d '\r')"
    mine="$(tr -d '\r' <"$file")"
    if [ "$mine" = "$theirs" ] || kit_file "$file" "$name"; then same=1; fi
    if [ "$same" -eq 0 ] && [ "$EDITED" -eq 0 ]; then
      echo "EDITED .claude/rules/$name (the plugin gives this rule; your copy is older or edited, and it wins: kept)"
      # What the user would give up: the lines the plugin's text does not have.
      own="$(diff <(printf '%s\n' "$theirs") <(printf '%s\n' "$mine") | sed -n 's/^> *//p' | grep -v '^[[:space:]]*$')"
      if [ -n "$own" ]; then
        count="$(printf '%s\n' "$own" | wc -l | tr -d ' ')"
        printf '%s\n' "$own" | sed -n '1,3{s/^/  only in your copy: /;p;}'
        [ "$count" -gt 3 ] && echo "  and $((count - 3)) more lines"
      else
        echo "  nothing of its own: the plugin's text only says more"
      fi
      continue
    fi
    [ "$same" -eq 1 ] && echo "REMOVE .claude/rules/$name (the plugin gives this rule, your copy is an unchanged kit file)" \
      || echo "REMOVE .claude/rules/$name (the plugin gives this rule, your copy is older or edited; --include-edited)"
    [ "$APPLY" -eq 1 ] && { mkdir -p "$BACKUP/rules" && mv "$file" "$BACKUP/rules/$name"; }
    continue
  fi
  printf '%s\n' "$KEEP" | grep -qx "$name" && continue
  # Which other profile's template is it? Same content = unchanged kit file.
  owner=""
  identical=0
  for other in website dashboard react; do
    [ "$other" = "$PROFILE" ] && continue
    template="$TEMPLATES/$other/rules/$name"
    [ -f "$template" ] || continue
    owner="$other"
    same_text "$file" "$template" && identical=1
  done
  # A dashboard variant's own rule (structure.md, framework.md) stays, unless it is another profile's unchanged file.
  if [ "$PROFILE" = dashboard ] && [ "$identical" -eq 0 ] && compgen -G "$TEMPLATES/dashboard/variants/*/rules/$name" >/dev/null; then
    continue
  fi
  # admin-<name>.md is a fullstack project's scoped copy of a dashboard rule.
  base="${name#admin-}"
  if [ -z "$owner" ] && [ "$base" != "$name" ] && [ -f "$TEMPLATES/dashboard/rules/$base" ]; then
    owner="fullstack"
    cmp -s <(tr -d '\r' <"$file") <(bash "$HERE/kit-scope-rules.sh" admin "$TEMPLATES/dashboard/rules/$base" /dev/stdout | tr -d '\r') && identical=1
  fi
  rel=".claude/rules/$name"
  if [ -z "$owner" ]; then
    echo "YOURS $rel"
  elif [ "$identical" -eq 1 ] || [ "$EDITED" -eq 1 ]; then
    [ "$identical" -eq 1 ] && echo "REMOVE $rel ($owner profile, unchanged)" || echo "REMOVE $rel ($owner profile, edited by you; --include-edited)"
    if [ "$APPLY" -eq 1 ]; then
      mkdir -p "$BACKUP/rules" && mv "$file" "$BACKUP/rules/$name"
    fi
  else
    echo "EDITED $rel ($owner profile, changed by you: kept)"
  fi
done
[ "$APPLY" -eq 1 ] && [ -d "$BACKUP" ] && echo "moved to ${BACKUP#"$PROJECT"/} (restore with mv)"
exit 0
