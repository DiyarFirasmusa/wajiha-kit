#!/bin/bash
# Sourced by rule-context.sh, session-context.sh, subagent-context.sh and kit-rules.sh (after lib.sh).
# Which rule files a project gets from the plugin, instead of from files in its own .claude/rules/.
#
#   "foundation": "dashboard" | "website" | "fullstack"   a project made from a foundation: rules/foundation/<name>/*.md
#   "rules": "plugin"                                      an existing project: the profile's templates, not copies
#
# A project that has neither keeps the rule files it copied: nothing here applies to it.
# A rule file of the same name in the project's own .claude/rules/ always wins.

RULES_PLUGIN="$(cd "${BASH_SOURCE[0]%/*}/.." && pwd)"
RULES_CACHE="$HOOK_STATE_DIR/rules-cache"

# One jq call for every value the rules need, like the one in lib.sh. rule-context.sh runs after each file Claude reads:
# with a process or more per rule and per glob it took longer than its time limit on Windows, and no rule arrived.
RULES_VALUES=""
[ -f "$KIT_CONFIG" ] && RULES_VALUES="$(jq -r '
  def s: if type == "string" or type == "number" or type == "boolean" then tostring | gsub("[\r\n\u001e]"; " ") else "" end;
  def app(name; value): first(.apps[]? | select(.name? == name) | value) // null;
  if type != "object" then empty else
    [.foundation, .rules, .profile, (try .stack.framework catch null), (try .stack.react catch null), .apiBaseEnv, .e2ePort,
     app("site"; .routes?), app("admin"; .path?), app("admin"; .routes?)] | map(s) | join("\u001e")
  end' "$KIT_CONFIG" 2>/dev/null)"
IFS=$'\036' read -r RULES_FOUNDATION RULES_SETTING RULES_PROFILE RULES_FRAMEWORK RULES_REACT RULES_API_ENV RULES_E2E_PORT \
  RULES_SITE_ROUTES RULES_ADMIN_DIR RULES_ADMIN_ROUTES <<<"$RULES_VALUES"

# rules_mode → foundation | plugin | (empty)
rules_mode() {
  case "$RULES_FOUNDATION" in
    "" | *[!a-z-]*) ;;
    *)
      [ -d "$RULES_PLUGIN/rules/foundation/$RULES_FOUNDATION" ] && { printf 'foundation'; return 0; }
      ;;
  esac
  [ "$RULES_SETTING" = plugin ] && printf 'plugin'
  return 0
}

# One line per rule: <name>|<file>|<scope> (scope: site, admin or empty). The names are the file names a project copy would have.
rules_sources() {
  local profile="${RULES_PROFILE:-react}" variant="" list="" rule name line kept
  case "$(rules_mode)" in
    foundation)
      for rule in "$RULES_PLUGIN/rules/foundation/$RULES_FOUNDATION"/*.md; do
        [ -f "$rule" ] && printf '%s|%s|\n' "${rule##*/}" "$rule"
      done
      ;;
    plugin)
      case "$RULES_FRAMEWORK" in *[Nn]ext*) variant=next ;; *"TanStack Start"*) variant=tanstack-start ;; esac
      add_dir() { # <dir> <scope> <name-prefix>
        for rule in "$1"/*.md; do
          [ -f "$rule" ] || continue
          name="${rule##*/}"
          case "$name" in project.md | git.md) continue ;; esac
          if [ "$name" = nextjs.md ]; then case "$RULES_FRAMEWORK" in *[Nn]ext*) ;; *) continue ;; esac; fi
          if [ "$name" = react-router.md ]; then case "$RULES_FRAMEWORK" in *"React Router"*) ;; *) continue ;; esac; fi
          if [ "$name" = react.md ] && [ "$RULES_REACT" = false ]; then continue; fi
          # A rule of a later folder takes the place of the one that has its name.
          kept=""
          while IFS= read -r line; do
            case "$line" in "" | "$3$name|"*) ;; *) kept="$kept$line"$'\n' ;; esac
          done <<<"$list"
          list="$kept$3$name|$rule|$2"$'\n'
        done
      }
      case "$profile" in
        fullstack)
          add_dir "$RULES_PLUGIN/templates/website/rules" site ""
          add_dir "$RULES_PLUGIN/templates/dashboard/rules" admin "admin-"
          ;;
        website | dashboard | react)
          add_dir "$RULES_PLUGIN/templates/$profile/rules" "" ""
          [ "$profile" = dashboard ] && [ -n "$variant" ] && add_dir "$RULES_PLUGIN/templates/dashboard/variants/$variant/rules" "" ""
          ;;
      esac
      add_dir "$RULES_PLUGIN/templates/shared/rules" "" ""
      printf '%s' "$list"
      ;;
  esac
}

# A project made from a foundation before 1.51.0 has components/, config/, style/ and others directly in src/, and nothing
# moves there: one sentence on how to read the src/shared/ paths of the rules, or nothing when the folders are in src/shared/.
rules_layout_note() {
  local dir found=""
  [ "$(rules_mode)" = foundation ] || return 0
  for dir in "$RULES_PLUGIN/starters/$RULES_FOUNDATION/src/shared"/*/; do
    dir="${dir%/}"
    dir="${dir##*/}"
    [ -d "$HOOK_ROOT/src/$dir" ] && [ ! -d "$HOOK_ROOT/src/shared/$dir" ] && found="$found${found:+, }$dir"
  done
  [ -n "$found" ] && printf '%s\n' "This project has an earlier folder layout, with these folders directly in src/: $found. Where a rule says src/shared/<folder> for one of them, it means src/<folder> here. Do not move them."
  return 0
}

# The file to read for one source line: the rule itself, or, for a rule of one app of a fullstack project, a copy whose
# `paths:` were rewritten by kit-scope-rules.sh (cached under .claude/state, with what it was made for beside it).
rule_effective_file() { # <name> <file> <scope>
  local file="$2" scope="$3" out="$RULES_CACHE/$1" maker="$RULES_PLUGIN/scripts/kit-scope-rules.sh" made_for="" key
  [ -n "$scope" ] || { printf '%s' "$file"; return 0; }
  key="$RULES_PLUGIN|$RULES_SITE_ROUTES|$RULES_ADMIN_DIR|$RULES_ADMIN_ROUTES"
  [ -f "$out.for" ] && IFS= read -r made_for <"$out.for"
  if [ "$made_for" != "$key" ] || [ ! "$out" -nt "$file" ] || [ ! "$out" -nt "$maker" ]; then
    mkdir -p "$RULES_CACHE"
    if [ "$scope" = site ]; then
      "$maker" site "$file" "$out.$$" --site-routes "${RULES_SITE_ROUTES:-src/routes/_site}" >/dev/null 2>&1
    else
      "$maker" admin "$file" "$out.$$" --admin-dir "${RULES_ADMIN_DIR:-src/admin}" \
        --admin-routes "${RULES_ADMIN_ROUTES:-src/routes/admin}" >/dev/null 2>&1
    fi
    if [ -s "$out.$$" ]; then mv -f "$out.$$" "$out" && printf '%s\n' "$key" >"$out.for"; else rm -f "$out.$$"; fi
  fi
  [ -f "$out" ] && printf '%s' "$out" || printf '%s' "$file"
}

# The text of a rule with the project's values in the place of {{PLACEHOLDER}}s. A value is text, whatever characters it
# has (https://host/#/login?a=1&b=2). RULES_REPO saves the lookup of the repository when several rules are filled.
rule_fill() { # <file>
  local live="${RAW_LIVE%%"$KIT_SEP"*}" repo="${RULES_REPO:-$(kit_github_repo)}"
  RULE_DEFAULT_BRANCH="$KIT_DEFAULT_BRANCH" RULE_PROTECTED_BRANCHES="${KIT_PROTECTED_BRANCHES//\//, }" \
    RULE_GITHUB_REPO="${repo:-<owner>/<repo>}" RULE_API_BASE_ENV="${RULES_API_ENV:-VITE_API_BASE_URL}" \
    RULE_E2E_PORT="${RULES_E2E_PORT:-3100}" RULE_LIVE_HOST="${live:-the live site}" \
    RULE_UAT_HOST="${RAW_UAT:-the test environment}" awk '
    {
      line = $0
      out = ""
      while (match(line, /[{][{][A-Z0-9_]+[}][}]/)) {
        key = "RULE_" substr(line, RSTART + 2, RLENGTH - 4)
        out = out substr(line, 1, RSTART - 1) (key in ENVIRON ? ENVIRON[key] : substr(line, RSTART, RLENGTH))
        line = substr(line, RSTART + RLENGTH)
      }
      print out line
    }' "$1"
}
