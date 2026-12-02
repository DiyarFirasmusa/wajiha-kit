#!/bin/bash
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)" || exit 1
HOOK="$ROOT/plugins/wajiha-kit/scripts/file-allowlist.sh"
BOX="$(mktemp -d "${TMPDIR:-/tmp}/kit-allow.XXXXXX")" || exit 1
case "${BOX##*/}" in kit-allow.?*) ;; *) exit 1 ;; esac
BOX="$(cd -- "$BOX" && pwd -P)" || exit 1
case "${BOX##*/}" in kit-allow.?*) trap 'rm -rf -- "$BOX"' EXIT ;; *) exit 1 ;; esac

PASS=0
FAIL=0
ok() { PASS=$((PASS + 1)); }
ko() {
  FAIL=$((FAIL + 1))
  echo "  ✗ $1 (exit $CODE: $OUT)"
}

PROJECT="$BOX/project"
mkdir -p "$PROJECT/.claude" "$PROJECT/src/features/units" "$PROJECT/src/features/units-extra"

config() { printf '%s' "$1" >"$PROJECT/.claude/wajiha-kit.json"; }

call() {
  local json
  json="$(jq -n --arg tool "$1" --arg file "$2" --arg key "${3:-file_path}" --arg mode "${4:-default}" \
    '{tool_name: $tool, permission_mode: $mode, tool_input: {($key): $file}}')"
  OUT="$(printf '%s' "$json" | CLAUDE_PROJECT_DIR="$PROJECT" bash -p "$HOOK" 2>&1)"
  CODE=$?
}

decision() { printf '%s' "$OUT" | jq -r '.hookSpecificOutput.permissionDecision // empty' 2>/dev/null; }
context() { printf '%s' "$OUT" | jq -r '.hookSpecificOutput.additionalContext // empty' 2>/dev/null; }

silent() { if [ "$CODE" = 0 ] && [ -z "$OUT" ]; then ok; else ko "$1"; fi; }
denied() { if [ "$(decision)" = deny ]; then ok; else ko "$1"; fi; }
asked() { if [ "$(decision)" = ask ]; then ok; else ko "$1"; fi; }
warned() { if [ -z "$(decision)" ] && [ -n "$(context)" ]; then ok; else ko "$1"; fi; }

call Edit "$PROJECT/src/other.ts"
silent "no config file: off"

config '{"guards": {}}'
call Edit "$PROJECT/src/other.ts"
silent "no fileAllowlist key: off"

config '{broken'
call Edit "$PROJECT/src/other.ts"
silent "a broken config without the key is left to the other guards"

config '{"fileAllowlist": {"enabled": false, "mode": "block", "paths": []}}'
call Edit "$PROJECT/src/other.ts"
silent "enabled false: off"

config '{"fileAllowlist": {"mode": "block", "paths": []}}'
call Edit "$PROJECT/src/other.ts"
silent "enabled missing: off"

config '{"fileAllowlist": {"enabled": true, "paths": ["src/features/units/**", "src/locales/*.json", "./package.json"]}}'
call Edit "$PROJECT/src/features/units/index.tsx"
silent "a listed folder is allowed"
call Write "$PROJECT/src/locales/ar.json"
silent "a glob is allowed"
call Edit "$PROJECT/package.json"
silent "a ./ pattern is allowed"
call Edit "$PROJECT/SRC/Features/Units/A.tsx"
silent "names compare without case"
call Edit "$PROJECT/src/other.ts"
warned "warn mode adds a note and does not deny"
call Edit "$PROJECT/src/features/units-extra/a.ts"
warned "a prefix of a folder name is not the folder"
call Edit "$PROJECT/src/features/units/../../other.ts"
warned "dot-dot is resolved before matching"
call Edit "$BOX/elsewhere/notes.md"
silent "files outside the project are not judged"
call Edit "$PROJECT/.claude/worktrees/w1/src/features/units/a.ts"
silent "a worktree path matches like the project path"
call Edit "$PROJECT/.claude/worktrees/w1/src/other.ts"
warned "a worktree path outside the list is caught"
if grep -q "$(printf 'warn\tEdit\tsrc/other.ts')" "$PROJECT/.claude/state/file-allowlist.log"; then ok; else ko "warn mode logs the hit"; fi

config '{"fileAllowlist": {"enabled": true, "mode": "block", "paths": ["src/features/units"]}}'
call Edit "$PROJECT/src/features/units/a.ts"
silent "block mode allows a listed file"
for tool in Edit Write MultiEdit; do
  call "$tool" "$PROJECT/src/other.ts"
  denied "block mode denies $tool outside the list"
done
call NotebookEdit "$PROJECT/notes.ipynb" notebook_path
denied "block mode reads notebook_path"
call Edit "src/other.ts"
denied "a relative path is judged from the project root"
if command -v cygpath >/dev/null 2>&1; then
  call Edit "$(cygpath -w "$PROJECT/src/other.ts")"
  denied "a Windows path is judged"
  call Edit "$(cygpath -w "$PROJECT/src/features/units/a.ts")"
  silent "a listed Windows path is allowed"
  unix_project="$PROJECT"
  PROJECT="$(cygpath -w "$unix_project")"
  call Edit "$(cygpath -w "$unix_project/src/other.ts")"
  denied "a Windows project dir keeps the list on"
  PROJECT="$unix_project"
fi
call Edit "$PROJECT/.claude/wajiha-kit.json"
asked "widening the list asks the user"
call Write "$PROJECT/.claude/settings.local.json"
asked "a settings edit asks while the list is on"
call Edit "$PROJECT/.claude/wajiha-kit.json" file_path bypassPermissions
denied "where nobody can be asked, the config edit is denied"

config '{"fileAllowlist": {"enabled": true, "paths": "src"}}'
call Edit "$PROJECT/src/a.ts"
denied "a list that is not a list is refused, not ignored"

config '{"fileAllowlist": {"enabled": true, "paths": ["src"]'
call Edit "$PROJECT/src/a.ts"
denied "a broken config that names the list is refused"

HOOKS_JSON="$ROOT/plugins/wajiha-kit/hooks/hooks.json"
if jq -e '[.hooks.PreToolUse[] | select(any(.hooks[]; .command | contains("file-allowlist.sh"))) | .matcher] == ["^(Edit|Write|MultiEdit|NotebookEdit)$"]' "$HOOKS_JSON" >/dev/null; then ok; else CODE=-; OUT=-; ko "hooks.json runs the guard on the edit tools only"; fi

echo "file allowlist: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
