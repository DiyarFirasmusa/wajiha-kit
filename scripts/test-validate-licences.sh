#!/bin/bash
# Tests the licence checks of validate-repo.sh (section 12) on a throwaway tree: every bad form must be reported and its
# clean twin must pass.
#   bash scripts/test-validate-licences.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/kit-licence-tests.XXXXXX")" || exit 1
case "${WORK##*/}" in kit-licence-tests.?*) trap 'rm -rf -- "$WORK"' EXIT ;; *) exit 1 ;; esac
PASS=0
FAIL=0
FAILED=""

sed -n '/^# 12\. /,/^CHECKS12=/p' "$ROOT/scripts/validate-repo.sh" | sed '$d' >"$WORK/section.sh"
[ -s "$WORK/section.sh" ] || { echo "test-validate-licences: section 12 not found in validate-repo.sh"; exit 1; }

fresh() {
  rm -rf "$WORK/t"
  mkdir -p "$WORK/t/plugins/wajiha-kit/skills/vendored" "$WORK/t/plugins/wajiha-kit/skills/own" "$WORK/t/plugins/wajiha-kit/.claude-plugin"
  cd "$WORK/t" || exit 1
  printf 'MIT License\n\nCopyright (c) Someone\n' >LICENSE
  cp LICENSE plugins/wajiha-kit/LICENSE
  printf '{"name": "wajiha-kit", "version": "1.0.0", "license": "MIT"}\n' >plugins/wajiha-kit/.claude-plugin/plugin.json
  printf 'Apache License\n' >plugins/wajiha-kit/skills/vendored/LICENSE.txt
  printf '# Third-party content\n\n| Skill | Origin | Licence |\n| --- | --- | --- |\n| `vendored` | upstream | Apache 2.0, `skills/vendored/LICENSE.txt` |\n' >plugins/wajiha-kit/THIRD_PARTY_NOTICES.md
}
run_section() {
  RESULT="$(
    FAIL=0
    bad() { echo "✗ $1"; }
    KIT=plugins/wajiha-kit
    # shellcheck disable=SC1091
    . "$WORK/section.sh"
  )"
}
expect_bad() { # <name> <text the report must contain>
  run_section
  case "$RESULT" in *"$2"*) PASS=$((PASS + 1)) ;; *) FAIL=$((FAIL + 1)); FAILED="$FAILED
  ✗ not reported: $1 (got: ${RESULT:-nothing})" ;; esac
}
expect_ok() {
  run_section
  if [ -z "$RESULT" ]; then PASS=$((PASS + 1)); else FAIL=$((FAIL + 1)); FAILED="$FAILED
  ✗ wrongly reported: $1 — $RESULT"; fi
}

fresh
expect_ok "a clean tree"

fresh
mkdir plugins/wajiha-kit/skills/extra
printf 'MIT\n' >plugins/wajiha-kit/skills/extra/LICENSE
expect_bad "a skill with a licence file and no row" "skill extra carries a licence file"

fresh
printf '| `ghost` | upstream | MIT |\n' >>plugins/wajiha-kit/THIRD_PARTY_NOTICES.md
expect_bad "a row for a skill that does not exist" "lists skill ghost"

fresh
rm plugins/wajiha-kit/skills/vendored/LICENSE.txt
printf 'x\n' >plugins/wajiha-kit/skills/vendored/OTHER.md
expect_bad "a row that points at a missing licence file" "points at skills/vendored/LICENSE.txt"

fresh
rm plugins/wajiha-kit/THIRD_PARTY_NOTICES.md
expect_bad "no notices file" "THIRD_PARTY_NOTICES.md is missing"

fresh
printf 'MIT License\n\nCopyright (c) Somebody else\n' >plugins/wajiha-kit/LICENSE
expect_bad "the plugin licence differs from the root one" "must be a copy"

fresh
printf 'MIT License\n\nCopyright (c) Someone\n\nSome skills come from other projects.\n' >plugins/wajiha-kit/LICENSE
expect_ok "a copy that adds a notice after the licence text"

fresh
printf 'MIT License\n\nCopyright (c) Someone   \n\n\n' >plugins/wajiha-kit/LICENSE
expect_ok "a copy with trailing spaces and blank lines"

fresh
printf '{"name": "wajiha-kit", "version": "1.0.0", "license": "GPL-3.0"}\n' >plugins/wajiha-kit/.claude-plugin/plugin.json
expect_bad "plugin.json names another licence" "is not the licence named in LICENSE"

fresh
rm LICENSE
expect_bad "no root licence" "LICENSE is missing"

echo "validate licence checks: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] || { printf '%s\n' "$FAILED"; exit 1; }
