#!/bin/bash
# Says whether the kit is switched on in this project at all, whether it is on in every other project too, whether Claude
# Code will update it there on its own, and how to do each by hand.
# /wajiha-kit:setup runs it at the end. Reads settings and the environment, changes nothing, uses no network.
#
#   kit-update-check.sh [project]
#
# Auto-update runs only in interactive sessions (up to ten minutes after the first message), when the marketplace's
# `autoUpdate` is true (off by default for a third-party one) and none of the environment switches turns it off.
set -u

PROJECT="${1:-${CLAUDE_PROJECT_DIR:-$PWD}}"
CONFIG="${CLAUDE_CONFIG_DIR:-${HOME:-}/.claude}"
BY_HAND="claude plugin marketplace update wajiha-kit; claude plugin update wajiha-kit@wajiha-kit"

command -v jq >/dev/null 2>&1 && . "$(dirname "$0")/jq-compat.sh"

# The kit's files alone do nothing: a settings file has to enable the plugin. The first file that names it decides.
kit_line() {
  local file said
  command -v jq >/dev/null 2>&1 || return 0
  for file in "$PROJECT/.claude/settings.local.json" "$PROJECT/.claude/settings.json" "$CONFIG/settings.json"; do
    [ -f "$file" ] || continue
    said="$(jq -r '.enabledPlugins?."wajiha-kit@wajiha-kit"? | if . == null then empty else tostring end' "$file" 2>/dev/null)"
    [ -n "$said" ] || continue
    [ "$said" = false ] && break
    echo "kit: on in this project ($file)"
    return 0
  done
  echo "kit: OFF in this project: no settings file enables the plugin, so its guards, rules and skills do not run here"
  echo "switch it on, in this project's folder: claude plugin install wajiha-kit@wajiha-kit --scope project"
}

# `/plugin install` without a scope enables the kit in the user's own settings: it then runs in projects that never had setup.
everywhere_line() {
  command -v jq >/dev/null 2>&1 && [ -f "$CONFIG/settings.json" ] || return 0
  [ "$(jq -r '.enabledPlugins?."wajiha-kit@wajiha-kit"?' "$CONFIG/settings.json" 2>/dev/null)" = true ] || return 0
  echo "kit: also on in every other project you open on this computer, set up or not ($CONFIG/settings.json): Claude can't commit or push on main there either"
  echo "keep it to this project, in this project's folder: claude plugin install wajiha-kit@wajiha-kit --scope project; claude plugin uninstall wajiha-kit@wajiha-kit --scope user"
}

report() { # <on | off | unknown> <why>
  kit_line
  everywhere_line
  echo "auto-update: $1 ($2)"
  echo "update by hand, in this project's folder: $BY_HAND"
  echo "then restart Claude Code, and run /wajiha-kit:setup again to get template changes"
  exit 0
}

case "${FORCE_AUTOUPDATE_PLUGINS:-}" in
  1 | true) ;;
  *)
    for name in DISABLE_AUTOUPDATER DISABLE_UPDATES CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC; do
      case "${!name:-}" in
        '' | 0 | false) ;;
        *) report off "$name is set where Claude Code runs; the Claude desktop app sets DISABLE_AUTOUPDATER" ;;
      esac
    done
    ;;
esac

command -v jq >/dev/null 2>&1 || report unknown "jq is missing, so the settings can't be read"

# auto_update <file> <jq path to the marketplace's entry> → true, false, or nothing when the file doesn't say.
# Not `//`: jq takes false for a missing value.
auto_update() {
  [ -f "$1" ] || return 0
  jq -r "$2 | if type == \"object\" and has(\"autoUpdate\") and .autoUpdate != null then (.autoUpdate | tostring) else empty end" "$1" 2>/dev/null
}

value=""
for file in "$PROJECT/.claude/settings.local.json" "$PROJECT/.claude/settings.json" "$CONFIG/settings.json"; do
  value="$(auto_update "$file" '.extraKnownMarketplaces?."wajiha-kit"?')"
  [ -n "$value" ] && break
done
[ -n "$value" ] || value="$(auto_update "$CONFIG/plugins/known_marketplaces.json" '."wajiha-kit"?')"

case "$value" in
  true) report on "interactive sessions only, up to ten minutes after the first message; a session with updates disabled skips it" ;;
  *) report off "autoUpdate is not true for the wajiha-kit marketplace, and it is off by default" ;;
esac
