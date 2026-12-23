# shellcheck shell=bash disable=SC2034,SC2154
# (the KIT_* and HOOK_* variables are read by the scripts that source this file)
# Shared helpers for the project's Claude Code hooks. Sourced, never run.
# Bash 3.2 compatible (macOS /bin/bash): no associative arrays, no ${var,,}, no mapfile.
#
# Guards (PreToolUse scripts that set HOOK_KIND=guard before sourcing this file) must fail CLOSED:
# Claude Code blocks a tool call only on exit 2 or a JSON "deny"; exit 1 or a crash lets it through.
# So a guard without jq refuses everything, and any unexpected exit (an unbound variable under
# set -u, a failed command) is turned into exit 2. Every other hook degrades to a silent exit 0.

if [ "${HOOK_KIND:-}" = guard ]; then
  # exit inside an EXIT trap replaces the exit status: anything but 0 or 2 becomes a block.
  trap 'hook_status=$?; if [ "$hook_status" -ne 0 ] && [ "$hook_status" -ne 2 ]; then echo "Blocked: the ${0##*/} hook failed (exit $hook_status), so this call is refused. Run bash ${CLAUDE_PLUGIN_ROOT:-<plugin>}/scripts/test-hooks.sh to find the cause." >&2; exit 2; fi' EXIT
fi

if ! command -v jq >/dev/null 2>&1; then
  if [ "${HOOK_KIND:-}" = guard ]; then
    echo "Wajiha Kit's safety hooks need jq, so this call is refused. Install it yourself in a terminal, then try again: Mac: brew install jq. Windows: winget install jqlang.jq (then reopen Claude). Linux: sudo apt install jq (or your package manager)." >&2
    exit 2
  fi
  exit 0
fi

# Windows jq ends lines with \r; see jq-compat.sh.
# shellcheck source=jq-compat.sh
. "$(dirname "${BASH_SOURCE[0]}")/jq-compat.sh"

# A Windows path (C:\proj\src or C:/proj/src) as the bash on Windows writes it (/c/proj/src), so every path the hooks compare
# has one spelling. Anything else stays as it is.
hook_unix_path() {
  case "$1" in
    [A-Za-z]:[\\/]* | [A-Za-z]:)
      # cygpath knows the mounts too (/tmp is a Windows temp folder); without it, the drive letter becomes /c. The guards
      # run with LC_ALL=C, where cygpath garbles every letter that is not English (a project folder with an Arabic name).
      if command -v cygpath >/dev/null 2>&1; then LC_ALL=C.UTF-8 cygpath -u "$1" 2>/dev/null && return 0; fi
      local rest="${1#?:}" drive="${1%%:*}"
      rest="${rest//\\//}"
      printf "/%s%s" "$(printf %s "$drive" | tr A-Z a-z)" "$rest" ;;
    *) printf %s "$1" ;;
  esac
}

# The project root. Claude Code exports CLAUDE_PROJECT_DIR to hooks; tests set it too. The Bash tool does not define it,
# so a script Claude runs itself (record-gate.sh, record-visual-qa.sh, kit-rules.sh) finds the project from the folder it
# is run in: the nearest folder upwards that has .claude/wajiha-kit.json, else the git root, else that folder. (It used to
# fall back to the folder above the plugin, so a record went next to the plugin and the project's gate never saw it.)
hook_find_project() {
  local dir="$PWD" top
  while [ -n "$dir" ] && [ "$dir" != / ]; do
    if [ -f "$dir/.claude/wajiha-kit.json" ]; then
      printf '%s' "$dir"
      return 0
    fi
    dir="${dir%/*}"
  done
  top="$(git rev-parse --show-toplevel 2>/dev/null </dev/null)"
  printf '%s' "${top:-$PWD}"
}
HOOK_ROOT="$(hook_unix_path "${CLAUDE_PROJECT_DIR:-$(hook_find_project)}")"
# A trailing or doubled slash would make every "inside the project" comparison below fail.
while case "$HOOK_ROOT" in *//*) true ;; *) false ;; esac; do HOOK_ROOT="${HOOK_ROOT%%//*}/${HOOK_ROOT#*//}"; done
[ "${#HOOK_ROOT}" -gt 1 ] && HOOK_ROOT="${HOOK_ROOT%/}"
HOOK_STATE_DIR="$HOOK_ROOT/.claude/state"

# The project's own settings for these hooks, written by /wajiha-kit:setup. Every value has a safe
# default, so a project without the file still gets the git guards (main/master) and the quality gate.
KIT_CONFIG="$HOOK_ROOT/.claude/wajiha-kit.json"

# kit_get '.commands.typecheck' 'npm run typecheck' → the configured value, else the default.
kit_get() {
  local value=""
  [ -f "$KIT_CONFIG" ] && value="$(jq -r "$1 // empty" "$KIT_CONFIG" 2>/dev/null)"
  printf '%s' "${value:-$2}"
}

KIT_SRC_UNSET="" # 1 when no source folder is configured (set below)
KIT_SEP=$'\037' # between the items of a list

# kit_list '.liveHosts' → one value per line (empty when unset). A single string counts as a list of one.
kit_list() {
  [ -f "$KIT_CONFIG" ] && jq -r "($1) | if type == \"array\" then .[] | strings elif type == \"string\" then . else empty end" "$KIT_CONFIG" 2>/dev/null
}

# a|b|c from a list, regex-escaped (dots and the like), or the given fallback.
kit_alternation() {
  local joined
  joined="$(kit_list "$1" | sed 's/[][\.^$*+?(){}|]/\\&/g' | paste -sd'|' -)"
  printf '%s' "${joined:-$2}"
}

# One jq call reads every value the hooks need on each run (a jq start costs ~8 ms on macOS, and ten of
# them were the main cost of a guard). Fields are separated by \036, list items by \037. A field with the wrong
# type loses only itself: a string where a list belongs counts as a list of one, a line break becomes a blank.
KIT_RAW_LISTS=""
KIT_CONFIG_STATE=none # none | ok | types (a list is something else) | broken (not a JSON object)
if [ -f "$KIT_CONFIG" ]; then
  KIT_CONFIG_STATE=broken
  KIT_RAW_LISTS="$(jq -r '
    def clean: gsub("[\r\n\u001e\u001f]"; " ");
    def l: if type == "array" then [.[] | strings | clean] | join("\u001f") elif type == "string" then clean else "" end;
    def s: if type == "string" or type == "number" or . == true then tostring | clean else "" end;
    if type != "object" then error("not an object") else
      [(.srcDirs | l), (.srcDir | s), (.projectName | s), (.mode | s), (.defaultBranch | s), (.githubRepo | s), (.uatHost | s),
       (.devPort | s), (.protectedBranches | l), (.liveHosts | l), (.protectedPaths | l), (.generatedPaths | l), (.allowJs | s),
       (.guards | if type == "object"
          then [to_entries[] | select(.value | tostring | . == "false" or . == "off" or . == "0" or . == "no") | .key | clean] | join("\u001f")
          else "" end),
       (if all(.srcDirs, .protectedBranches, .liveHosts, .protectedPaths, .generatedPaths; . == null or type == "array" or type == "string")
          then "ok" else "types" end)] | join("\u001e")
    end' "$KIT_CONFIG" 2>/dev/null)" || KIT_RAW_LISTS=""
fi
IFS=$'\036' read -r RAW_SRC_DIRS RAW_SRC_DIR RAW_NAME RAW_MODE RAW_BRANCH RAW_REPO RAW_UAT RAW_PORT RAW_PROTECTED RAW_LIVE \
  RAW_PROTECTED_PATHS RAW_GENERATED RAW_ALLOW_JS RAW_OFF RAW_STATE <<<"$KIT_RAW_LISTS"
[ -n "$RAW_STATE" ] && KIT_CONFIG_STATE="$RAW_STATE"

# The source folders the gates watch: .srcDirs (list) or .srcDir (string) in wajiha-kit.json, default src.
# Any layout works (src, app, pages, packages/web/src): list the folders once and every hook follows.
KIT_SRC_DIRS="$(printf '%s' "$RAW_SRC_DIRS" | tr '\037' '\n')"
[ -n "$KIT_SRC_DIRS" ] || KIT_SRC_DIRS="$RAW_SRC_DIR"
if [ -z "$KIT_SRC_DIRS" ]; then
  KIT_SRC_UNSET=1
  # Nothing configured: watch the folders that exist (Next.js and React Router keep code in app/, not src/).
  for dir in src app pages components lib; do
    [ -d "$HOOK_ROOT/$dir" ] && KIT_SRC_DIRS="${KIT_SRC_DIRS:+$KIT_SRC_DIRS
}$dir"
  done
  [ -n "$KIT_SRC_DIRS" ] || KIT_SRC_DIRS="src"
fi

# The first of these tools installed in node_modules/.bin (name only), e.g. kit_tool oxlint eslint biome.
kit_tool() {
  local tool
  for tool in "$@"; do
    [ -x "$HOOK_ROOT/node_modules/.bin/$tool" ] && { printf '%s' "$tool"; return 0; }
  done
  return 1
}

# Projects with several apps in one tree (a website and an admin under src/admin) list them in
# wajiha-kit.json: "apps": [{"name": "site", "path": "src", "commands": {...}}, {"name": "admin", "path": "src/admin", ...}]
# The app of a file is the one with the longest "path" prefix; empty when the project has no apps.
kit_app_of() {
  [ -f "$KIT_CONFIG" ] || return 0
  jq -r --arg f "$1" '[.apps[]? | select(.path as $p | $f | startswith($p + "/"))] | sort_by(.path | length) | last | .name // empty' "$KIT_CONFIG" 2>/dev/null
}

# "<app><TAB><file>" for every file on stdin (an empty name outside the apps), in one jq call: a call per file takes
# minutes on Windows when many files changed.
kit_apps_of() {
  local files out
  IFS= read -r -d '' files
  [ -n "$files" ] || return 0
  out="$(printf '%s' "$files" | jq -Rr --slurpfile config "$KIT_CONFIG" '. as $f | (([$config[0].apps[]? | select(.path as $p | $f | startswith($p + "/"))] | sort_by(.path | length) | last | .name)? // "") + "\t" + $f' 2>/dev/null)"
  # No config, or one that is not JSON: no apps.
  [ -n "$out" ] || out="$(printf '%s' "$files" | sed "s/^/$(printf '\t')/")"
  printf '%s\n' "$out"
}

# kit_app_cmd <app> <key> → commands.<key> of that app, else the project's own, else empty.
kit_app_cmd() {
  local value=""
  if [ -n "$1" ] && [ -f "$KIT_CONFIG" ]; then
    value="$(jq -r --arg a "$1" --arg k "$2" '.apps[]? | select(.name == $a) | .commands[$k] // empty' "$KIT_CONFIG" 2>/dev/null)"
  fi
  printf '%s' "${value:-$(kit_get ".commands.$2" '')}"
}

# kit_svelte_config <dir> → svelte-check's config option. It can't follow "references": a config that only lists
# them makes it fail on the packages' own types, so it gets the app's config, or checks the Svelte files alone.
kit_svelte_config() {
  if ! grep -q '"references"' "$1/tsconfig.json" 2>/dev/null; then printf '%s' '--tsconfig ./tsconfig.json'
  elif [ -f "$1/tsconfig.app.json" ]; then printf '%s' '--tsconfig ./tsconfig.app.json'
  else printf '%s' '--no-tsconfig'; fi
}

# The typecheck command: commands.typecheck, else the project's own `typecheck` script, else tsc. A solution-style
# tsconfig.json ("references", no files) is checked with `tsc -b`: `tsc --noEmit` on it checks nothing and passes.
# Tool names are bare: callers put node_modules/.bin on PATH.
kit_typecheck_cmd() {
  local configured
  configured="$(kit_get '.commands.typecheck' '')"
  [ -n "$configured" ] && { printf '%s' "$configured"; return 0; }
  if [ -f "$HOOK_ROOT/package.json" ] && jq -e '.scripts.typecheck' "$HOOK_ROOT/package.json" >/dev/null 2>&1; then
    printf '%s' 'npm run --silent typecheck'
    return 0
  fi
  # tsc can't read .vue or .svelte files: the stack's own checker does.
  if [ -f "$HOOK_ROOT/tsconfig.json" ]; then
    case "$(kit_tool vue-tsc svelte-check)" in
      vue-tsc)
        if grep -q '"references"' "$HOOK_ROOT/tsconfig.json"; then printf '%s' 'vue-tsc -b'; else printf '%s' 'vue-tsc --noEmit'; fi
        return 0
        ;;
      svelte-check) printf '%s' "svelte-check $(kit_svelte_config "$HOOK_ROOT")"; return 0 ;;
    esac
  fi
  [ -x "$HOOK_ROOT/node_modules/.bin/tsc" ] || return 0
  if grep -q '"references"' "$HOOK_ROOT/tsconfig.json" 2>/dev/null; then
    printf '%s' 'tsc -b'
  else
    printf '%s' 'tsc --noEmit -p tsconfig.json'
  fi
}

# kit_app_cwd <app> → the folder an app's commands run in (apps[].cwd, project-relative), empty = the project root.
kit_app_cwd() {
  [ -n "$1" ] && [ -f "$KIT_CONFIG" ] && jq -r --arg a "$1" '.apps[]? | select(.name == $a) | .cwd // empty' "$KIT_CONFIG" 2>/dev/null
  return 0
}

# True when the project-relative path lies under one of the source folders.
kit_in_src() {
  local dir
  while IFS= read -r dir; do
    [ -n "$dir" ] && case "$1" in "${dir%/}"/*) return 0 ;; esac
  done <<<"$KIT_SRC_DIRS"
  return 1
}

KIT_PROJECT_NAME="${RAW_NAME:-this project}"
# new | existing | maintenance | refactor | upgrade | freeze, as written in the config (mode-lib.sh judges it).
KIT_MODE="${RAW_MODE:-existing}"
KIT_DEFAULT_BRANCH="${RAW_BRANCH:-main}"
KIT_GITHUB_REPO="$RAW_REPO"
KIT_UAT_HOST="${RAW_UAT:-the test environment}"
KIT_DEV_PORT="${RAW_PORT:-5173}"
KIT_PROTECTED_BRANCHES="$(printf '%s' "$RAW_PROTECTED" | tr '\037' '/')"
KIT_PROTECTED_BRANCHES="${KIT_PROTECTED_BRANCHES:-main/master}"
KIT_LIVE_HOSTS="${RAW_LIVE//$KIT_SEP/, }"

# owner/name on GitHub: githubRepo from the config, else read from the origin remote (no credentials kept).
kit_github_repo() {
  if [ -n "$KIT_GITHUB_REPO" ]; then
    printf '%s' "$KIT_GITHUB_REPO"
    return 0
  fi
  git -C "$HOOK_ROOT" remote get-url origin 2>/dev/null </dev/null |
    sed -nE 's#^(.*[/@])?github\.com[:/]([^/]+/[^/]+)/*$#\2#p' | sed -E 's#\.git$##'
}

# The compare link printed instead of opening a PR; empty when the repository isn't known.
kit_compare_link() {
  local repo
  repo="$(kit_github_repo)"
  [ -n "$repo" ] && printf 'https://github.com/%s/compare/%s...<branch>?expand=1' "$repo" "$KIT_DEFAULT_BRANCH"
  return 0
}

# The sentence that goes with a refused PR.
kit_compare_hint() {
  local link
  link="$(kit_compare_link)"
  if [ -n "$link" ]; then
    printf 'Print the compare link instead: %s' "$link"
  else
    printf 'Push the branch and give the user its compare link (githubRepo is not set in .claude/wajiha-kit.json).'
  fi
}

# Reads the whole hook input once; every helper below reads from HOOK_INPUT. A guard that gets something that is
# not one JSON object (empty, truncated, an array, two of them) refuses: Claude Code always sends an object, so
# anything else means the call can't be judged, and an unjudged call must not go through.
hook_read_input() {
  HOOK_INPUT="$(cat)"
  if [ "${HOOK_KIND:-}" = guard ] && ! printf '%s' "$HOOK_INPUT" | jq -es 'length == 1 and (.[0] | type == "object")' >/dev/null 2>&1; then
    echo "Blocked: the ${0##*/} hook got input it can't read, so this call is refused." >&2
    exit 2
  fi
}

# Guards that decide on the project's config (live hosts, protected branches) refuse when that file exists but
# can't be read: reading it as "empty" would silently switch the protections off. Fixing the file with the
# Edit tool stays possible: the user is asked, because the change can't be compared with what was there.
kit_config_guard() {
  case "$KIT_CONFIG_STATE" in
    broken) hook_deny "Blocked: .claude/wajiha-kit.json is not valid JSON, so the guards can't read the live hosts and protected branches. Fix the file first (Edit tool), or run /wajiha-kit:setup again." ;;
    types) hook_deny "Blocked: in .claude/wajiha-kit.json srcDirs, protectedBranches, liveHosts, protectedPaths and generatedPaths are lists of text, and one of them is something else. Fix the file first (Edit tool)." ;;
  esac
  return 0
}

# kit_switch <name> → 0 when that check is on. The user turns one off with {"guards": {"<name>": false}} in
# .claude/wajiha-kit.json, and is asked when Claude changes one. The switches:
#   integrity        writes into the gate state and the git hooks
#   gitExtras        git work-loss and tag rules, programs git is told to run (never the branch, push and PR rules)
#   pipedCode        code piped or downloaded straight into a shell or interpreter
#   packageManager   installs with another package manager than the project's
#   remoteWrites     publish, deploy, database reset, gh writes to the remote
#   secretsInCode    credentials written into files
#   egress           network tools (curl, wget, nc, scp, Invoke-WebRequest ...) aimed at a host that is not on the allowlist
#   promptSecrets    the warning about a key pasted into a prompt
#   codeChecks       post-edit's notes about the code
#   subagentContext  the rules handed to a subagent
#   visualGate       the Stop check that changed screens passed visual-qa (only in a project with a reference)
#   findSkills       the hint to look for an installable skill (find-skills) when no skill fits the prompt
kit_switch() {
  case "$KIT_SEP$RAW_OFF$KIT_SEP" in *"$KIT_SEP$1$KIT_SEP"*) return 1 ;; esac
  return 0
}

# The folders no file tool and no shell write may touch when protectedPaths isn't set. server/ counts as deploy
# config, except where the framework keeps the app's own code there (Nuxt, Nitro and the like).
kit_default_protected() {
  printf '.github/**\ndeploy/**\n'
  local config
  for config in nuxt.config.ts nuxt.config.js nuxt.config.mjs nitro.config.ts; do
    [ -f "$HOOK_ROOT/$config" ] && return 0
  done
  if [ -f "$HOOK_ROOT/package.json" ] &&
    grep -Eq '"(nuxt|nitropack|nitro|vinxi|@solidjs/start|@analogjs/platform)"[[:space:]]*:' "$HOOK_ROOT/package.json"; then
    return 0
  fi
  printf 'server/**\n'
}

# --- Names that hold secrets (one answer for the file and the shell guard) -----------------------------
# A caller that wants case ignored turns nocasematch on, or passes the name in lower case.

# A template of an env file: names and defaults, never a secret. A glob never counts as one.
kit_env_template() {
  case "$1" in
    *'*'* | *'?'* | *'['* | *'{'* | *'$'* | *'`'*) return 1 ;;
    .env.example | .env.sample | .env.template | .env.dist | .env.defaults | .env.schema | .env.d.ts | .env.*.example | .env.*.sample | .env.*.template) return 0 ;;
  esac
  return 1
}

kit_secret_name() {
  kit_env_template "$1" && return 1
  case "$1" in .env | .env.* | .envrc | .dev.vars | .dev.vars.* | .netrc | .git-credentials) return 0 ;; esac
  return 1
}

# Names that are only refused where a file is being read: as words they are common (jq '.key', process.env).
kit_key_file() {
  case "$1" in
    *example* | *sample* | *template* | process.env | *.meta.env | *.pub) return 1 ;;
    *?.env | .env-* | .env_* | *.key | id_rsa | id_ecdsa | id_ed25519 | privkey.pem | *-key.pem | *private*key*.pem | *.p12 | *.pfx) return 0 ;;
  esac
  return 1
}

# The shapes of real credentials, from the issuers' documentation. Publishable keys (Firebase AIza, pk_live_) are not here.
KIT_TOKEN_RE='ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,}|gh[ousr]_[A-Za-z0-9]{36}|AKIA[0-9A-Z]{16}|(sk|rk)_live_[A-Za-z0-9]{24,}|xox[baprs]-[A-Za-z0-9-]{20,}|xapp-[A-Za-z0-9-]{20,}|sk-ant-(api|admin)[0-9]{2}-[A-Za-z0-9_-]{40,}|glpat-[A-Za-z0-9_-]{20}|npm_[A-Za-z0-9]{36}|sb_secret_[A-Za-z0-9_-]{20,}|cf(at|k|ut)_[A-Za-z0-9]{40}|hf_[A-Za-z0-9]{30,}'
# A private key is its header with key material behind it: a parser that only names the header is not one.
KIT_PEM_RE='-----BEGIN [A-Z ]*PRIVATE KEY-----(\\[rn]|[[:space:]]|["'"'"'`+,])*[A-Za-z0-9+/]{20,}'

# The first credential in stdin, or nothing.
kit_token_hit() {
  local text
  text="$(cat)"
  printf '%s' "$text" | LC_ALL=C grep -Eo -- "$KIT_TOKEN_RE" | grep -vi 'example' | head -n 1
  case "$text" in
    *'PRIVATE KEY-----'*)
      printf '%s' "$text" | LC_ALL=C tr '\r\n' '  ' | LC_ALL=C grep -Eq -- "$KIT_PEM_RE" && printf '%s\n' 'private key' ;;
  esac
  return 0
}

# hook_field '.tool_input.command' → the value, or empty when absent.
hook_field() {
  printf '%s' "$HOOK_INPUT" | jq -r "$1 // empty" 2>/dev/null
}

# Denies a PreToolUse call with a reason Claude reads. Always exits: with the JSON deny (exit 0), or,
# when the JSON can't be built, with the reason on stderr and exit 2 (which blocks just the same).
hook_deny() {
  local json
  json="$(jq -n --arg reason "$1" \
    '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: $reason}}' 2>/dev/null)"
  if [ $? -eq 0 ] && [ -n "$json" ]; then
    printf '%s\n' "$json"
    exit 0
  fi
  printf '%s\n' "$1" >&2
  exit 2
}

# A change of the kit's own protections is the user's decision: the call is put to them. It is noted here and
# answered by hook_finish at the end of the guard, so that a later deny in the same call still wins. Where nobody
# can be asked, it is refused.
HOOK_ASK=""
hook_ask_later() {
  [ -n "$HOOK_ASK" ] || HOOK_ASK="$1"
}

hook_finish() {
  [ -n "$HOOK_ASK" ] || exit 0
  case "$(hook_field '.permission_mode')" in
    bypassPermissions | dontAsk) hook_deny "Blocked: $HOOK_ASK The user can't be asked in this permission mode, so tell them the change and let them make it." ;;
  esac
  local json
  json="$(jq -n --arg reason "wajiha-kit: $HOOK_ASK Approve it only if you asked for this change." \
    '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: $reason}}' 2>/dev/null)"
  if [ -n "$json" ]; then
    printf '%s\n' "$json"
    exit 0
  fi
  printf '%s\n' "$HOOK_ASK" >&2
  exit 2
}

# The file behind links: follows a linked file, and the linked folders of the part of the path that exists.
hook_physical_path() {
  local path="$1" target parent rest="" hops=0
  while [ -L "$path" ] && [ "$hops" -lt 40 ]; do
    target="$(readlink "$path")" || break
    case "$target" in
      /*) path="$target" ;;
      *) path="${path%/*}/$target" ;;
    esac
    hops=$((hops + 1))
  done
  parent="$path"
  while [ -n "$parent" ] && [ ! -d "$parent" ]; do
    rest="/${parent##*/}$rest"
    parent="${parent%/*}"
  done
  parent="$(cd "${parent:-/}" 2>/dev/null && pwd -P)" || { printf '%s' "$1"; return 0; }
  printf '%s%s' "${parent%/}" "$rest"
}

# Claude Code keeps 10,000 characters of hook context and swaps the rest for a file path plus the first 2,000
# characters, which would drop the hard rules of a long block. The tail (modes, rules text) is cut first instead.
hook_cap() {
  jq -Rjs 'if length > 9500 then .[0:9380] + "\n[cut: the hook context limit is 10,000 characters; list the rest with kit-rules.sh list]" else . end'
}

# Adds context for Claude on events that accept it (UserPromptSubmit, PostToolUse, SessionStart).
hook_context() {
  printf '%s' "$2" | hook_cap | jq -Rs --arg event "$1" \
    '{hookSpecificOutput: {hookEventName: $event, additionalContext: .}}'
}

# The project-relative form of an absolute path, or empty when it lies outside the project.
# On Windows Claude Code sends C:\proj\src\a.ts while HOOK_ROOT is /c/proj: compare both in the same spelling.
hook_rel_path() {
  local path
  path="$(hook_unix_path "$1")"
  case "$path" in
    "$HOOK_ROOT"/*) printf '%s' "${path#"$HOOK_ROOT"/}" ;;
    /*) printf '' ;;
    *) printf '%s' "${path#./}" ;;
  esac
}

# Lexically normalises a path: resolves . and .. (no symlinks); a relative path is taken from the
# project root. src/../.github/x → <root>/.github/x
hook_normalise_path() {
  local path out="" part
  path="$(hook_unix_path "$1")"
  case "$path" in
    /*) ;;
    *) path="$HOOK_ROOT/$path" ;;
  esac
  set -f
  local IFS='/'
  for part in $path; do
    case "$part" in
      "" | .) ;;
      ..) out="${out%/*}" ;;
      *) out="$out/$part" ;;
    esac
  done
  printf '%s' "${out:-/}"
}

# --- What changed under the source folders ----------------------------------------------------------
# Names come NUL-separated from git: otherwise Arabic and other non-ASCII names arrive quoted and escaped.
# They are relative to the project, which can be a folder inside its repository.

# Code is watched wherever it is, beside those folders, when srcDirs isn't set or none of its folders exists
# (a template's "src" in a project whose code is in client/). Folders that exist are the project's word.
KIT_ANYWHERE="$KIT_SRC_UNSET"
if [ -z "$KIT_ANYWHERE" ]; then
  KIT_ANYWHERE=1
  while IFS= read -r dir; do
    [ -n "$dir" ] && [ -d "$HOOK_ROOT/$dir" ] && KIT_ANYWHERE=""
  done <<<"$KIT_SRC_DIRS"
fi
KIT_CODE_TYPES="ts tsx js jsx mjs cjs mts cts vue svelte astro html css scss sass less"
# Never source: installed, built or tool-owned. The first list at any depth, the second at the project root only
# (a feature may well be called build or out).
KIT_NOT_SOURCE="node_modules dist"
KIT_NOT_SOURCE_ROOT="build out coverage playwright-report test-results storybook-static"

# True when the gate and post-edit watch this project-relative file (guard-paths keeps to kit_in_src).
kit_watched() {
  local name
  if [ -z "$KIT_ANYWHERE" ]; then kit_in_src "$1"; return; fi
  case "/$1" in */.*/* | *.min.js | *.min.css) return 1 ;; esac
  for name in $KIT_NOT_SOURCE; do case "/$1" in */"$name"/*) return 1 ;; esac; done
  for name in $KIT_NOT_SOURCE_ROOT; do case "$1" in "$name"/*) return 1 ;; esac; done
  kit_in_src "$1" && return 0
  for name in $KIT_CODE_TYPES; do case "$1" in *."$name") return 0 ;; esac; done
  return 1
}

KIT_SRC_PATHS=()
while IFS= read -r dir; do
  [ -n "$dir" ] && KIT_SRC_PATHS+=("$dir")
done <<<"$KIT_SRC_DIRS"
if [ -n "$KIT_ANYWHERE" ]; then
  # The same files as kit_watched, as git pathspecs.
  for name in $KIT_CODE_TYPES; do KIT_SRC_PATHS+=(":(glob)**/*.$name"); done
  for name in $KIT_NOT_SOURCE; do KIT_SRC_PATHS+=(":(exclude,glob)**/$name/**"); done
  for name in $KIT_NOT_SOURCE_ROOT; do KIT_SRC_PATHS+=(":(exclude,glob)$name/**"); done
  KIT_SRC_PATHS+=(':(exclude,glob)**/.*/**' ':(exclude,glob)**/*.min.js' ':(exclude,glob)**/*.min.css')
fi

# Uncommitted changes (tracked edits and deletions + untracked), one project-relative path per line.
hook_changed_src_files() {
  {
    if git -C "$HOOK_ROOT" rev-parse -q --verify HEAD >/dev/null 2>&1; then
      git -C "$HOOK_ROOT" diff -z --name-only --relative --no-renames HEAD -- "${KIT_SRC_PATHS[@]}" 2>/dev/null
    else
      git -C "$HOOK_ROOT" ls-files -z --cached -- "${KIT_SRC_PATHS[@]}" 2>/dev/null # no commit yet
    fi
    git -C "$HOOK_ROOT" ls-files -z --others --exclude-standard -- "${KIT_SRC_PATHS[@]}" 2>/dev/null
  } | tr '\0' '\n' | sed '/^$/d' | sort -u
}

# hook_committed_src_files <since commit> <since epoch seconds> → the files of the commits made after both,
# leaving out what is already on origin/<defaultBranch> (a pull or a sync is not this session's work).
hook_committed_src_files() {
  local since="$1" epoch="$2" range=(HEAD) main="refs/remotes/origin/$KIT_DEFAULT_BRANCH"
  case "$epoch" in '' | *[!0-9]*) return 0 ;; esac
  git -C "$HOOK_ROOT" rev-parse -q --verify HEAD >/dev/null 2>&1 || return 0
  if [ -n "$since" ] && git -C "$HOOK_ROOT" rev-parse -q --verify "$since^{commit}" >/dev/null 2>&1; then range+=("^$since"); fi
  if git -C "$HOOK_ROOT" rev-parse -q --verify "$main" >/dev/null 2>&1; then range+=("^$main"); fi
  git -C "$HOOK_ROOT" log -z --format= --name-only --relative --no-renames --since="@$epoch" \
    "${range[@]}" -- "${KIT_SRC_PATHS[@]}" 2>/dev/null | tr '\0' '\n' | sed '/^$/d' | sort -u
}

hook_hash() {
  if command -v shasum >/dev/null 2>&1; then shasum; else sha1sum; fi | cut -c1-16
}

# "<hash> <file>" for each listed file that exists (stdin, one project-relative path per line). The files go to the
# hash tool together: a process per file takes minutes on Windows for a new project, where every file is uncommitted.
# The hash is the one hook_hash gives for the same content, whichever of the two tools is on the PATH.
hook_hash_files() {
  local file files=() tool=sha1sum
  while IFS= read -r file; do
    [ -n "$file" ] && [ -f "$HOOK_ROOT/$file" ] && files+=("$file")
  done
  [ ${#files[@]} -gt 0 ] || return 0
  command -v shasum >/dev/null 2>&1 && tool=shasum
  (cd "$HOOK_ROOT" && printf '%s\0' "${files[@]}" | xargs -0 "$tool" -- 2>/dev/null) |
    sed -E 's/^\\?([0-9a-f]{16})[0-9a-f]* [ *]/\1 /'
}

# A fingerprint of the content of the listed files (stdin, one path per line). It doesn't change when the same
# content gets committed. A deleted file counts as "deleted".
hook_files_fingerprint() {
  local files file
  IFS= read -r -d '' files
  {
    while IFS= read -r file; do
      [ -z "$file" ] || [ -f "$HOOK_ROOT/$file" ] || printf '(deleted) %s\n' "$file"
    done <<<"$files"
    hook_hash_files <<<"$files"
  } | hook_hash
}

# The fingerprint of every uncommitted change under the source folders.
hook_src_fingerprint() {
  hook_changed_src_files | hook_files_fingerprint
}

# --- Windows spellings, credential stores and network hosts (guard-bash.sh, guard-paths.sh) ---------------------

# One lower-case POSIX spelling of a path: C:\x, C:/x, \?\C:\x, //c/x, /mnt/c/x and /c/x all become /c/x; %USERPROFILE%,
# $env:USERPROFILE, $HOME and ~ become ~; . and .. steps are folded; trailing dots, blanks and alternate data streams
# (file.txt:stream) are cut from every part; a short 8.3 name (PROGRA~1) is expanded when cygpath can.
kit_norm_path() {
  local p="$1" out="" part parts rest
  p="${p//\\//}"
  case "$p" in '//?/'* | '//./'*) p="${p:4}" ;; esac
  p="$(printf '%s' "$p" | tr 'A-Z' 'a-z')"
  case "$p" in
    *'~'[0-9]*) if [ -z "${KIT_NORM_DEPTH:-}" ] && command -v cygpath >/dev/null 2>&1; then
      rest="$(LC_ALL=C.UTF-8 cygpath -m -l "$1" 2>/dev/null)" && [ -n "$rest" ] && [ "$rest" != "$1" ] && { KIT_NORM_DEPTH=1 kit_norm_path "$rest"; return 0; }
    fi ;;
  esac
  case "$p" in
    '%userprofile%'* ) p="~${p#'%userprofile%'}" ;;
    '%homepath%'*) p="~${p#'%homepath%'}" ;;
    '$env:userprofile'*) p="~${p#'$env:userprofile'}" ;;
    '$env:home'*) p="~${p#'$env:home'}" ;;
    '${home}'*) p="~${p#'${home}'}" ;;
    '$home'*) p="~${p#'$home'}" ;;
    '$userprofile'*) p="~${p#'$userprofile'}" ;;
  esac
  case "$p" in
    '%appdata%'*) p="~/appdata/roaming${p#'%appdata%'}" ;;
    '%localappdata%'*) p="~/appdata/local${p#'%localappdata%'}" ;;
    [a-z]:/*) p="/${p%%:*}${p#?:}" ;;
    [a-z]:) p="/${p%%:*}" ;;
    //[a-z]/*) p="${p#/}" ;;
    /mnt/[a-z]/*) p="${p#/mnt}" ;;
  esac
  set -f
  local IFS='/'
  for part in $p; do
    case "$part" in
      '' | .) ;;
      ..) out="${out%/*}" ;;
      *)
        part="${part%%:*}"
        while case "$part" in *. | *' ') true ;; *) false ;; esac; do part="${part%?}"; done
        [ -n "$part" ] && out="$out/$part"
        ;;
    esac
  done
  case "$p" in /*) ;; '~'*) out="${out#/}" ;; esac
  printf '%s' "${out:-/}"
}

# True when the path (any spelling) is a credential store of the user's account: SSH and cloud keys, the git and
# registry login files, the GitHub CLI's token. A project's own .npmrc counts only when it holds a token (kit_npmrc_token).
kit_secret_path() {
  local p parent
  p="$(kit_norm_path "$1")"
  case "$p" in *.pub) return 1 ;; esac
  case "$p" in
    */.ssh | */.ssh/* | */.aws | */.aws/* | */.azure | */.azure/* | */.gnupg | */.gnupg/* | */.kube/config | */.docker/config.json) return 0 ;;
    */.config/gh | */.config/gh/* | */.config/gcloud | */.config/gcloud/* | */appdata/roaming/gh/* | */appdata/roaming/gcloud/*) return 0 ;;
    */.git-credentials | */.pypirc | */.netrc | */_netrc) return 0 ;;
    */id_rsa* | */id_ecdsa* | */id_ed25519* | */id_dsa*) case "$p" in *.pub) return 1 ;; esac; return 0 ;;
    */.npmrc)
      parent="${p%/*}"
      case "$parent" in
        '~' | /root | /home/?* | /users/?*) case "${parent#/home/}" in */*) ;; *) return 0 ;; esac; case "${parent#/users/}" in */*) ;; *) return 0 ;; esac ;;
        /[a-z]/users/?*) case "${parent#/?/users/}" in */*) ;; *) return 0 ;; esac ;;
      esac ;;
  esac
  return 1
}

# True when the .npmrc file holds a login (an _authToken, _auth or _password line).
kit_npmrc_token() {
  [ -f "$1" ] && grep -Eiq '(_authtoken|_auth|_password)[[:space:]]*=' "$1" 2>/dev/null
}

# The host of a URL (or of "//host/x", "host:port/x", "user@host"), lower case, without credentials, port and trailing
# dot; %2e is a dot. Empty when the word names no host.
kit_url_host() {
  local w="$1" host
  w="$(printf '%s' "$w" | tr 'A-Z' 'a-z' | sed 's/%2e/./g')"
  case "$w" in \'* | \"*) w="${w#?}" ;; esac
  case "$w" in *://*) w="${w#*://}" ;; //*) w="${w#//}" ;; esac
  w="${w%%[/?#\\]*}"
  w="${w##*@}"
  case "$w" in
    \[*\]*) host="${w%%]*}"; host="${host#\[}" ;;
    *) host="${w%%:*}" ;;
  esac
  while case "$host" in *.) true ;; *) false ;; esac; do host="${host%.}"; done
  printf '%s' "$host"
}

KIT_EGRESS_LIST=""
KIT_EGRESS_LOADED=""
# True when a network tool may talk to this host: the machine itself, private networks, the project's test host,
# the package registry and GitHub, and the "egressHosts" of .claude/wajiha-kit.json (a "*.example.com" entry covers subdomains).
kit_egress_allowed() {
  local host="$1" entry
  [ -n "$host" ] || return 1
  case "$host" in localhost | *.localhost | ::1 | 0.0.0.0 | registry.npmjs.org | registry.yarnpkg.com | github.com | api.github.com | raw.githubusercontent.com) return 0 ;; esac
  [[ "$host" =~ ^127(\.[0-9]{1,3}){3}$ ]] && return 0
  [[ "$host" =~ ^10(\.[0-9]{1,3}){3}$ ]] && return 0
  [[ "$host" =~ ^192\.168(\.[0-9]{1,3}){2}$ ]] && return 0
  [[ "$host" =~ ^172\.(1[6-9]|2[0-9]|3[01])(\.[0-9]{1,3}){2}$ ]] && return 0
  [[ "$host" =~ ^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])(\.[0-9]{1,3}){2}$ ]] && return 0
  if [ -z "$KIT_EGRESS_LOADED" ]; then
    KIT_EGRESS_LOADED=1
    KIT_EGRESS_LIST="$(kit_list '.egressHosts' | tr 'A-Z' 'a-z')
$(kit_url_host "$RAW_UAT")"
  fi
  while IFS= read -r entry; do
    [ -n "$entry" ] || continue
    entry="${entry%.}"
    case "$entry" in
      '*.'*) case "$host" in *"${entry#\*}") return 0 ;; esac ;;
      *) [ "$host" = "$entry" ] && return 0 ;;
    esac
  done <<<"$KIT_EGRESS_LIST"
  return 1
}
