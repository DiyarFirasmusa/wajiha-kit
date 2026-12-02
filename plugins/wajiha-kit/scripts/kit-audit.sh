#!/bin/bash
# Read-only scan behind /wajiha-kit:frontend-security, :data-layer-and-state and :i18n-rtl-build.
#   kit-audit.sh security | data | i18n [folder]
# Prints "file:line: what to look at", at most 25 hits per check, and changes nothing. A hit is a place to read, not a
# verdict: the matching rule (kit-rules.sh show <name>) says what is allowed. Always exits 0.
set -u
KIND="${1:-}"
ROOT="${2:-.}"
case "$KIND" in security | data | i18n) ;; *)
  echo "usage: kit-audit.sh security|data|i18n [folder]" >&2
  exit 64
  ;;
esac
[ -d "$ROOT" ] || { echo "kit-audit: $ROOT is not a folder" >&2; exit 64; }

SRC='--include=*.ts --include=*.tsx --include=*.js --include=*.jsx'
STYLE='--include=*.css --include=*.scss --include=*.ts --include=*.tsx --include=*.jsx'
SKIP='--exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build --exclude-dir=.git --exclude-dir=.next --exclude-dir=.output --exclude-dir=coverage --exclude=*.test.* --exclude=*.spec.* --exclude=*.gen.ts --exclude=*.d.ts'

hits() {
  local title="$1" pattern="$2" include="$3" extra="${4:-}" out
  # shellcheck disable=SC2086
  out="$(LC_ALL=C grep -rnE $include $SKIP $extra -e "$pattern" "$ROOT" 2>/dev/null | cut -c1-200 | head -n 25)"
  [ -n "$out" ] || return 0
  printf '\n## %s\n%s\n' "$title" "$out"
  FOUND=$((FOUND + 1))
}

FOUND=0
case "$KIND" in
  security)
    hits "Raw HTML (only written in the repo or sanitised)" 'dangerouslySetInnerHTML|\.innerHTML *=|v-html' "$SRC"
    hits "Code from a string" '\beval\(|new Function\(' "$SRC"
    hits "javascript: or data: in a link" '(href|src)=.?(javascript|data):' "$SRC"
    hits "A secret behind a public prefix" '(VITE|NEXT_PUBLIC|PUBLIC|REACT_APP)_[A-Z0-9_]*(SECRET|PASSWORD|PRIVATE|TOKEN|API_KEY)' "$SRC --include=.env* --include=*.json"
    hits "A token in browser storage" '(local|session)Storage\.setItem\([^)]*(token|jwt|auth|session)' "$SRC" "-i"
    hits "A redirect from input without safeRedirect" '(window\.)?location(\.href)? *= *[^=]*(searchParams|query|params|redirect|returnTo|next)' "$SRC" "-i"
    hits "postMessage with any origin" 'postMessage\([^)]*, *.\*.\)' "$SRC"
    hits "target=_blank without rel" 'target="_blank"' "$SRC"
    tracked="$( (cd "$ROOT" && git ls-files '.env*' '*.pem' '*.key' 2>/dev/null) | grep -v '\.example$\|\.sample$' | head -n 10)"
    [ -n "$tracked" ] && { printf '\n## Env or key files tracked by git\n%s\n' "$tracked"; FOUND=$((FOUND + 1)); }
    ;;
  data)
    hits "A request body or page size loop" 'page_size=1[0-9][0-9]|limit=[1-9][0-9][0-9]|pageSize: *[1-9][0-9][0-9]' "$SRC"
    hits "A QueryClient made at module scope (shared between requests on the server)" '^(export )?const [a-zA-Z]*[qQ]ueryClient *= *new QueryClient' "$SRC"
    hits "QueryClient without default options (staleTime, retry)" 'new QueryClient\(\)' "$SRC"
    hits "Per-call mutation callbacks that refresh by hand" 'onSuccess: *\(?[^)]*\)? *=> *\{?[^}]*(refetch|invalidateQueries)' "$SRC"
    hits "useEffect that starts a request" 'useEffect\(.*(fetch|axios|api)\b' "$SRC"
    files="$(LC_ALL=C grep -rlE $SRC $SKIP -e 'useEffect' "$ROOT" 2>/dev/null | xargs grep -lE '\b(fetch|axios)\(' 2>/dev/null | head -n 15)"
    [ -n "$files" ] && { printf '\n## Files with both useEffect and fetch( or axios( (read them: is the request inside the effect?)\n%s\n' "$files"; FOUND=$((FOUND + 1)); }
    hits "A query key written inline (use the key factory)" 'queryKey: *\[' "$SRC"
    hits "State copied from server data into useState" 'useState\([a-zA-Z.]*(data|query)\b' "$SRC"
    ;;
  i18n)
    hits "Physical CSS (use margin-inline, padding-inline, inset-inline, text-align: start)" '(margin|padding)-(left|right) *:|float *: *(left|right)|text-align *: *(left|right)|\b(left|right) *: *[0-9-]' "--include=*.css --include=*.scss"
    hits "Number or date formatted outside the formatter module" 'toLocale(Date|Time)?String\(|new Intl\.(NumberFormat|DateTimeFormat)\(' "$SRC" "--exclude=format*.ts --exclude=*formatter*"
    hits "A hardcoded Latin sentence in JSX" '>[ ]*[A-Z][a-z]+( [A-Za-z]+){1,}[ ]*<' "--include=*.tsx --include=*.jsx"
    hits "Arabic text in a component (belongs in the locale files)" '[\xD8-\xDB][\x80-\xBF]' "--include=*.tsx --include=*.jsx" "--exclude-dir=locales --exclude-dir=i18n --exclude-dir=messages"
    hits "A fixed text direction" 'dir=.?(ltr|rtl).?[ >]|direction: *(ltr|rtl)' "$STYLE"
    hits "Plural by hand (Arabic has six forms)" '(count|length|n) *(===?|>|<=?) *1 *\?' "--include=*.tsx --include=*.jsx --include=*.ts"
    ;;
esac

[ "$FOUND" -eq 0 ] && echo "kit-audit $KIND: nothing to look at in $ROOT."
exit 0
