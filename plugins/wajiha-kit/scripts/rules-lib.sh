#!/bin/bash
# Sourced by rule-context.sh, session-context.sh, subagent-context.sh and kit-rules.sh (after lib.sh).
# Which rule files a project gets from the plugin, instead of from files in its own .claude/rules/.
#
#   "foundation": "dashboard" | "website" | "fullstack"   a project made from a foundation: rules/foundation/<name>/*.md
#   "rules": "plugin"                                      an existing project: the profile's templates, not copies
#
# A project that has neither keeps the rule files it copied: nothing here applies to it.
# A rule file of the same name in the project's own .claude/rules/ always wins.

RULES_PLUGIN="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RULES_CACHE="$HOOK_STATE_DIR/rules-cache"

# rules_mode → foundation | plugin | (empty)
rules_mode() {
  local foundation
  foundation="$(kit_get '.foundation' '')"
  case "$foundation" in
    *[!a-z-]*) ;;
    "") ;;
    *)
      [ -d "$RULES_PLUGIN/rules/foundation/$foundation" ] && { printf 'foundation'; return 0; }
      ;;
  esac
  [ "$(kit_get '.rules' '')" = plugin ] && printf 'plugin'
  return 0
}

# One line per rule: <name>|<file>|<scope> (scope: site, admin or empty). The names are the file names a project copy would have.
rules_sources() {
  local mode profile framework variant dir rule name stack_fw
  mode="$(rules_mode)"
  case "$mode" in
    foundation)
      for rule in "$RULES_PLUGIN/rules/foundation/$(kit_get '.foundation' '')"/*.md; do
        [ -f "$rule" ] && printf '%s|%s|\n' "$(basename "$rule")" "$rule"
      done
      ;;
    plugin)
      profile="$(kit_get '.profile' 'react')"
      framework="$(kit_get '.stack.framework' '')"
      case "$framework" in *[Nn]ext*) variant=next ;; *"TanStack Start"*) variant=tanstack-start ;; *"Vite SPA"*) variant=vite-spa ;; *) variant="" ;; esac
      local list=""
      add_dir() { # <dir> <scope> <name-prefix>
        for rule in "$1"/*.md; do
          [ -f "$rule" ] || continue
          name="$(basename "$rule")"
          case "$name" in project.md | git.md) continue ;; esac
          if [ "$name" = nextjs.md ]; then case "$framework" in *[Nn]ext*) ;; *) continue ;; esac; fi
          if [ "$name" = react-router.md ]; then case "$framework" in *"React Router"*) ;; *) continue ;; esac; fi
          if [ "$name" = structure.md ] && [ "$2" = admin ]; then continue; fi
          if [ "$name" = routing-ssr.md ] && [ "$variant" = vite-spa ]; then continue; fi
          if [ "$name" = react.md ] && [ "$(kit_get '.stack.react' '')" = false ]; then continue; fi
          list="$(printf '%s\n' "$list" | grep -v "^$3$name|" )"
          list="$list"$'\n'"$3$name|$rule|$2"
        done
      }
      case "$profile" in
        fullstack)
          add_dir "$RULES_PLUGIN/templates/website/rules" site ""
          add_dir "$RULES_PLUGIN/templates/dashboard/rules" admin "admin-"
          if [ "$variant" = vite-spa ]; then
            add_dir "$RULES_PLUGIN/templates/dashboard/variants/vite-spa/rules" admin "admin-"
            list="$list"$'\n'"structure.md|$RULES_PLUGIN/templates/dashboard/variants/vite-spa/rules/structure.md|"
          fi
          ;;
        website | dashboard | react)
          add_dir "$RULES_PLUGIN/templates/$profile/rules" "" ""
          [ "$profile" = dashboard ] && [ -n "$variant" ] && add_dir "$RULES_PLUGIN/templates/dashboard/variants/$variant/rules" "" ""
          ;;
      esac
      add_dir "$RULES_PLUGIN/templates/shared/rules" "" ""
      printf '%s\n' "$list" | grep -v '^$'
      ;;
  esac
}

# The file to read for one source line: the rule itself, or, for a rule of one app of a fullstack project, a copy whose
# `paths:` were rewritten by kit-scope-rules.sh (cached under .claude/state).
rule_effective_file() { # <name> <file> <scope>
  local name="$1" file="$2" scope="$3" out site_routes admin_dir admin_routes
  [ -n "$scope" ] || { printf '%s' "$file"; return 0; }
  mkdir -p "$RULES_CACHE"
  out="$RULES_CACHE/$name"
  site_routes="$(kit_get '(.apps[]? | select(.name == "site") | .routes)' 'src/routes/_site')"
  admin_dir="$(kit_get '(.apps[]? | select(.name == "admin") | .path)' 'src/admin')"
  admin_routes="$(kit_get '(.apps[]? | select(.name == "admin") | .routes)' 'src/routes/admin')"
  if [ "$scope" = site ]; then
    "$RULES_PLUGIN/scripts/kit-scope-rules.sh" site "$file" "$out" --site-routes "$site_routes" >/dev/null 2>&1
  else
    "$RULES_PLUGIN/scripts/kit-scope-rules.sh" admin "$file" "$out" --admin-dir "$admin_dir" --admin-routes "$admin_routes" >/dev/null 2>&1
  fi
  [ -f "$out" ] && printf '%s' "$out" || printf '%s' "$file"
}

# The text of a rule with the project's values in the place of {{PLACEHOLDER}}s.
rule_fill() { # <file>
  local repo live
  repo="$(kit_github_repo)"
  live="$(kit_list '.liveHosts' | head -n 1)"
  sed \
    -e "s#{{DEFAULT_BRANCH}}#$KIT_DEFAULT_BRANCH#g" \
    -e "s#{{PROTECTED_BRANCHES}}#${KIT_PROTECTED_BRANCHES//\//, }#g" \
    -e "s#{{GITHUB_REPO}}#${repo:-<owner>/<repo>}#g" \
    -e "s#{{API_BASE_ENV}}#$(kit_get '.apiBaseEnv' 'VITE_API_BASE_URL')#g" \
    -e "s#{{E2E_PORT}}#$(kit_get '.e2ePort' '3100')#g" \
    -e "s#{{LIVE_HOST}}#${live:-the live site}#g" \
    -e "s#{{UAT_HOST}}#$(kit_get '.uatHost' 'the test environment')#g" "$1"
}
