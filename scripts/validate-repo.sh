#!/bin/bash
# Static checks for the marketplace repo (no project, no node_modules needed). Run locally or from CI:
#   bash scripts/validate-repo.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1
FAIL=0
bad() { echo "✗ $1"; FAIL=$((FAIL + 1)); }
command -v jq >/dev/null || { echo "jq is required"; exit 1; }
# shellcheck source=../plugins/wajiha-kit/scripts/jq-compat.sh
. "$ROOT/plugins/wajiha-kit/scripts/jq-compat.sh"

# tsconfig and VS Code files are JSON with comments (TypeScript and VS Code read them that way); the starters ship some.
# 1. every JSON file parses
while IFS= read -r f; do
  jq empty "$f" 2>/dev/null || bad "invalid JSON: $f"
done < <(find .claude-plugin plugins -name '*.json' -not -path '*/node_modules/*' -not -path '*/starters/*/.vscode/*' -not -name 'tsconfig*.json')

# 2. marketplace entries match their plugin.json (name, version) and point at real folders
while IFS=$'\t' read -r name source; do
  dir="${source#./}"
  [ -f "$dir/.claude-plugin/plugin.json" ] || { bad "marketplace entry $name: no $dir/.claude-plugin/plugin.json"; continue; }
  pv="$(jq -r .version "$dir/.claude-plugin/plugin.json")"
  mv="$(jq -r --arg n "$name" '.plugins[] | select(.name==$n) | .version // empty' .claude-plugin/marketplace.json)"
  [ -z "$mv" ] || [ "$pv" = "$mv" ] || bad "version mismatch for $name: marketplace $mv, plugin.json $pv"
  [ "$(jq -r .name "$dir/.claude-plugin/plugin.json")" = "$name" ] || bad "name mismatch for $name"
done < <(jq -r '.plugins[] | [.name, .source] | @tsv' .claude-plugin/marketplace.json)

# 3. skills: folder name = frontmatter name, description present, body size
for skill in plugins/*/skills/*/SKILL.md; do
  dir="$(basename "$(dirname "$skill")")"
  name="$(sed -n 's/^name: *//p' "$skill" | head -n1 | tr -d '"')"
  [ "$name" = "$dir" ] || bad "$skill: frontmatter name '$name' != folder '$dir'"
  grep -q '^description: *.\{20,\}' "$skill" || bad "$skill: missing or too short description"
  sed -n '2,/^---$/p' "$skill" | grep -Eq '^description: +[^" ].*: ' && bad "$skill: description holds ': ' and is not quoted"
done

# 4. hooks.json scripts exist and are executable
for hooks in plugins/*/hooks/hooks.json; do
  base="$(dirname "$(dirname "$hooks")")"
  while IFS= read -r script; do
    [ -x "$base/scripts/$script" ] || bad "$hooks: scripts/$script missing or not executable"
  done < <(jq -r '.. | .command? // empty' "$hooks" | sed -n 's#.*/scripts/\([A-Za-z0-9._-]*\).*#\1#p')
done
# The mode git stores is the one a Mac or Linux gets. -x cannot see it on Windows, where it says yes to any file with a #! line.
while read -r mode _ _ script; do
  IFS= read -r first <"$script" || continue
  case "$first" in '#!'*) [ "$mode" = 100755 ] || bad "$script: not executable in git (git update-index --chmod=+x $script)" ;; esac
done < <(git ls-files -s -- 'plugins/*/scripts/*.sh')

# 5. template contract: CLAUDE.md templates stay within 150 lines; shell syntax is valid
for t in plugins/*/templates/*/CLAUDE.md; do
  [ "$(wc -l <"$t")" -le 150 ] || bad "$t is over 150 lines"
done
# 5c. rules: frontmatter is only a list of quoted paths (an unreadable one makes the rule load in every session), the size
#     stays under the on-demand cap, references are flat file names, and setup knows every placeholder
for rule in plugins/*/templates/*/rules/*.md plugins/*/templates/*/variants/*/rules/*.md; do
  [ -f "$rule" ] || continue
  [ "$(wc -m <"$rule")" -le 40000 ] || bad "$rule: over 40000 characters"
  if head -n1 "$rule" | grep -qx -- '---'; then
    awk 'NR == 1 { next }
      /^---$/ { closed = 1; exit }
      NR == 2 { if ($0 != "paths:") wrong = 1; next }
      $0 !~ /^  - "[^"\\]+"$/ { wrong = 1 }
      END { exit (closed && !wrong) ? 0 : 1 }' "$rule" || bad "$rule: frontmatter must be paths: and quoted globs"
  fi
  grep -qE '`(shared|react|website|dashboard)(/rules)?/[a-z-]+[.]md`' "$rule" && bad "$rule: cites a template path; installed rules are flat"
done
for placeholder in $(grep -rhoE '[{][{][A-Z0-9_]+[}][}]' plugins/*/templates | sort -u); do
  grep -qF "$placeholder" plugins/*/skills/setup/SKILL.md || bad "setup skill does not name $placeholder"
done
# 5b. dashboard variants (templates/dashboard/variants/<name>): CLAUDE.md within the cap, config JSON with the framework
#     the setup skill names, every rule has frontmatter paths, and the variant is described in the setup skill
for v in plugins/*/templates/dashboard/variants/*/; do
  name="$(basename "$v")"
  [ -f "$v/CLAUDE.md" ] || bad "$v: CLAUDE.md missing"
  [ "$(wc -l <"$v/CLAUDE.md")" -le 150 ] || bad "$v/CLAUDE.md is over 150 lines"
  jq -e '.stack.framework and .profile == "dashboard"' "$v/wajiha-kit.json" >/dev/null 2>&1 || bad "$v/wajiha-kit.json: needs profile dashboard and stack.framework"
  for rule in "$v"/rules/*.md; do
    [ -f "$rule" ] && { head -1 "$rule" | grep -qx -- '---' || bad "$rule: no frontmatter"; }
  done
  grep -q "| \`$name\` |" plugins/*/skills/setup/SKILL.md || bad "setup skill does not mention the $name variant"
  [ "$name" != "tanstack-start" ] || [ -f "$v/e2e/serve-spa.ts" ] || bad "$v: e2e/serve-spa.ts missing"
done
for awk_file in plugins/*/scripts/*.awk; do
  [ -f "$awk_file" ] || continue
  awk -f "$awk_file" </dev/null >/dev/null 2>&1 || bad "awk syntax error: $awk_file"
done
# The hint triggers: English in the .tsv, Arabic in the -ar.txt. A skill missing from one of them, or a misspelled
# @group, fails silently in the hook.
for tsv in plugins/*/scripts/skill-triggers.tsv; do
  [ -f "$tsv" ] || continue
  ar="${tsv%.tsv}-ar.txt"
  [ -f "$ar" ] || { bad "$ar missing"; continue; }
  grep -v '^#' "$tsv" | LC_ALL=C grep -q $'[\330\331]' && bad "$tsv: Arabic triggers belong in ${ar##*/}"
  trigger_problems="$(LC_ALL=C awk '
    FILENAME == ARGV[1] { if ($0 !~ /^(#|$)/) english[$1] = 1; next }
    /^[ \t]*(#|$)/ { next }
    {
      if ($0 ~ /^@/) group[$1] = 1
      else if ($0 !~ /^[ \t]/) arabic[$1] = 1
      for (i = 1; i <= NF; i++) { word = $i; sub(/^!/, "", word); if (word ~ /^@/) used[word] = 1 }
    }
    END {
      n = split("@personal @everyday @software @building @artefact", needed, " ")
      for (i = 1; i <= n; i++) used[needed[i]] = 1
      for (s in english) if (!(s in arabic)) print "no Arabic trigger for " s
      for (s in arabic) if (!(s in english)) print "no English trigger for " s
      for (g in used) if (!(g in group)) print "undefined group " g
    }' "$tsv" "$ar")"
  [ -z "$trigger_problems" ] || bad "$ar: $(printf '%s' "$trigger_problems" | paste -sd';' -)"
done
for sh in plugins/*/scripts/*.sh scripts/*.sh; do
  bash -n "$sh" 2>/dev/null || bad "shell syntax error: $sh"
done
command -v shellcheck >/dev/null && { shellcheck -S warning plugins/*/scripts/*.sh scripts/*.sh >/tmp/shellcheck.out 2>&1 || { bad "shellcheck findings (see below)"; cat /tmp/shellcheck.out; }; }

# 6. no playground domain in templates or skills, and no private name in anything that gets pushed. The private
#    names are not written here (the repo is public): one per line in .private-names (git-ignored), or in the
#    file KIT_PRIVATE_NAMES points at.
if grep -rniE 'bazaar' plugins/*/templates plugins/*/skills 2>/dev/null | grep -v THIRD_PARTY | grep -q .; then
  bad "playground domain names in templates or skills:"; grep -rniE 'bazaar' plugins/*/templates plugins/*/skills | head
fi
PRIVATE_NAMES="${KIT_PRIVATE_NAMES:-$ROOT/.private-names}"
if [ -f "$PRIVATE_NAMES" ]; then
  NAMES="$(sed '/^[[:space:]]*$/d' "$PRIVATE_NAMES")"
  if [ -n "$NAMES" ]; then
    LEAKS="$(git grep --untracked -nIiwF -e "$NAMES" -- . 2>/dev/null | cut -c1-160)"
    [ -z "$LEAKS" ] || { bad "private names in files that get pushed:"; printf '%s\n' "$LEAKS" | head; }
  fi
fi

# 7. eval cases: a prompt, at least one grader, dev-/heldout- name matching the folder they sit in
for prompt in plugins/*/evals/*/*/prompt.md; do
  [ -f "$prompt" ] || continue
  dir="$(dirname "$prompt")"
  group="$(basename "$(dirname "$dir")")"
  name="$(sed -n 's/^name: *//p' "$prompt" | head -n1)"
  ls "$dir"/graders/*.md >/dev/null 2>&1 || bad "$dir: eval case without graders"
  case "$name" in "$group"-*) ;; *) bad "$prompt: case name '$name' must start with '$group-'" ;; esac
done

# 8. examples: a README, valid JSON, no placeholders or absolute paths left, and the config's srcDirs match what detection finds
for dir in examples/*/; do
  dir="${dir%/}"
  [ -f "$dir/README.md" ] || bad "$dir: no README.md"
  if [ -f "$dir/.claude/wajiha-kit.json" ]; then
    jq empty "$dir/.claude/wajiha-kit.json" 2>/dev/null || bad "$dir: invalid .claude/wajiha-kit.json"
    if [ -f "$dir/package.json" ]; then
      want="$(jq -c '.srcDirs // []' "$dir/.claude/wajiha-kit.json")"
      got="$(bash plugins/wajiha-kit/scripts/kit-detect-stack.sh "$dir" 2>/dev/null | jq -c '.srcDirs' 2>/dev/null)"
      [ "$want" = "$got" ] || bad "$dir: srcDirs $want in the config, detection finds $got"
    fi
  fi
done
if grep -rIlE '\{\{[A-Z_]+\}\}' examples 2>/dev/null | grep -q .; then bad "examples: unreplaced {{PLACEHOLDER}}:"; grep -rIlE '\{\{[A-Z_]+\}\}' examples | head -3; fi
if grep -rIlE '/Users/|/private/tmp|/var/folders' examples 2>/dev/null | grep -q .; then bad "examples: absolute paths:"; grep -rIlE '/Users/|/private/tmp|/var/folders' examples | head -3; fi

# 9. what the READMEs and the descriptions say matches what ships
KIT=plugins/wajiha-kit
count_dirs() { find "$1" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' '; }
SKILLS="$(count_dirs "$KIT/skills")"
AGENTS="$(find "$KIT/agents" -name '*.md' | wc -l | tr -d ' ')"
EVENTS="$(jq '.hooks | length' "$KIT/hooks/hooks.json")"
EXAMPLES="$(count_dirs examples)"
EVALS="$(find "$KIT/evals/dev" -name prompt.md | wc -l | tr -d ' ')"
grep -Eq "^\| Skills .*\| $SKILLS \|\$" README.md || bad "README.md: there are $SKILLS skills"
grep -Eq "^\| Agents .*\| $AGENTS \|\$" README.md || bad "README.md: there are $AGENTS agents"
grep -Eq "^\| Hooks .*\| $EVENTS events \|\$" README.md || bad "README.md: there are $EVENTS hook events"
grep -q " of $EVALS development evals" README.md || bad "README.md: there are $EVALS development evals"
for doc in README.md docs/README.md; do
  grep -Eq "\| $EXAMPLES (reference )?projects showing" "$doc" || bad "$doc: there are $EXAMPLES examples"
done
for profile in "$KIT"/templates/*/; do
  profile="$(basename "$profile")"
  [ "$profile" = shared ] && continue
  jq -r .description "$KIT/.claude-plugin/plugin.json" | grep -qw "$profile" || bad "plugin.json description: no $profile profile"
  jq -r '.plugins[].description' .claude-plugin/marketplace.json | grep -qw "$profile" || bad "marketplace.json description: no $profile profile"
  grep -q "\`$profile\`" README.md || bad "README.md: no $profile profile"
  grep -q "^| $profile " docs/TEMPLATE-CONTRACT.md || bad "docs/TEMPLATE-CONTRACT.md: no $profile profile"
done

# 10. agents: name = file, YAML-safe description, tools that fit the prompt, servers that ship
for agent in "$KIT"/agents/*.md; do
  base="$(basename "$agent" .md)"
  head="$(sed -n '2,/^---$/p' "$agent")"
  tools="$(printf '%s\n' "$head" | sed -n 's/^tools: *//p' | tr -d ' ')"
  [ "$(printf '%s\n' "$head" | sed -n 's/^name: *//p')" = "$base" ] || bad "$agent: name differs from the file"
  # an unquoted ": " makes the frontmatter unreadable, and Claude Code then drops every field, tools included
  printf '%s\n' "$head" | grep -Eq '^description: +[^" ].*: ' && bad "$agent: description holds ': ' and is not quoted"
  if grep -Eq '[Ll]oad[^.]*skill|`[a-z0-9-]+` skill' "$agent"; then
    case ",$tools," in *,Skill,*) ;; *) bad "$agent: names a skill to load but has no Skill tool" ;; esac
  fi
  if printf '%s\n' "$head" | grep -q '^disallowedTools:.*Write'; then
    case ",$tools," in *,Write,* | *,Edit,* | *,NotebookEdit,*) bad "$agent: denies Write but grants a write tool" ;; esac
  fi
  if printf '%s\n' "$head" | grep -q '^description:.*Read-only'; then
    case ",$tools," in *,Bash,*) bad "$agent: says read-only but has Bash" ;; esac
  fi
  for server in $(printf '%s\n' "$tools" | tr ',' '\n' | sed -n 's/^mcp__plugin_wajiha-kit_\(.*\)__.*/\1/p' | sort -u); do
    # The plugin starts no server itself: each one is a template that setup writes when the user says yes.
    jq -es --arg s "$server" 'any(.[]; .mcpServers[$s] != null)' "$KIT"/templates/shared/mcp/*.mcp.json >/dev/null 2>&1 || bad "$agent: no MCP server $server in templates/shared/mcp"
  done
done

# Claude Code finds a plugin's agent only by its full name: a text that starts one says wajiha-kit:<agent>.
AGENT_NAMES="$(for agent in "$KIT"/agents/*.md; do basename "$agent" .md; done | paste -sd'|' -)"
while IFS= read -r hit; do
  [ -n "$hit" ] && bad "$hit: starts an agent by its short name, write wajiha-kit:<agent>"
done < <(grep -rnoE "(subagent_type|agentType)[^A-Za-z]{1,8}($AGENT_NAMES)([^A-Za-z-]|$)|\`($AGENT_NAMES)\` (sub)?agent" \
  "$KIT/skills" "$KIT/agents" "$KIT/scripts" "$KIT/templates" "$KIT/rules" --include='*.md' --include='*.sh' --exclude='test-hooks.sh' --exclude='mode-test.sh' --exclude-dir=node_modules 2>/dev/null)

# The area rules of each foundation live in the plugin (rules/foundation/<name>), not in the starter: each one has
# frontmatter paths: with quoted globs, and every `npm run <script>` it names exists in that starter's package.json.
for dir in plugins/*/rules/foundation/*/; do
  name="$(basename "$dir")"
  starter="$(dirname "$dir")/../../starters/$name"
  [ -f "$starter/package.json" ] || { bad "$dir: no starter $name"; continue; }
  [ -d "$starter/.claude/rules" ] && bad "$starter/.claude/rules: the rules of a foundation live in $dir"
  for rule in "$dir"*.md; do
    head -1 "$rule" | grep -qx -- '---' && grep -q '^paths:' "$rule" || bad "$rule: needs frontmatter with paths:"
    for script in $(grep -oE 'npm run [a-z][a-z0-9:-]*' "$rule" | awk '{print $3}' | sort -u); do
      jq -e --arg s "$script" '.scripts[$s] != null' "$starter/package.json" >/dev/null 2>&1 || bad "$rule: npm run $script is not a script of starters/$name"
    done
  done
done

# 11. text that steers the model is checked like code: no hidden characters, no instruction-like text aimed at the
#     model in files that reach it, and the always-on context stays inside its budget.
KIT=plugins/wajiha-kit
printf 'x
' | LC_ALL=C grep -qP 'x' 2>/dev/null || bad "this grep has no -P (PCRE): the hidden-Unicode and HTML-comment checks cannot run here, install GNU grep"
SCAN_FILES="$(find "$KIT/skills" "$KIT/agents" "$KIT/rules" "$KIT/templates" "$KIT/hooks" "$KIT/output-styles" "$KIT/scripts" docs README.md CHANGELOG.md "$KIT/README.md" \
  -type f \( -name '*.md' -o -name '*.json' -o -name '*.sh' -o -name '*.awk' -o -name '*.tsv' -o -name '*.txt' -o -name '*.ts' -o -name '*.tsx' -o -name '*.css' \) \
  -not -path '*/node_modules/*' 2>/dev/null | sort)"
# 11a. hidden Unicode (Trojan Source, zero-width and tag characters). Bidi embeddings and overrides (U+202A-202E, U+2066-2069),
#      zero-width space and word joiner (U+200B, U+2060), the invisible soft hyphen and tag characters (U+E0000-E007F) are refused
#      everywhere; a byte order mark only at the start of a file. The directional marks and joiners that Arabic text needs
#      (U+200C-200F, U+061C) are allowed in a file that contains Arabic letters, and nowhere else.
HIDDEN_ALWAYS='\xE2\x80[\xAA-\xAE]|\xE2\x81[\xA6-\xA9]|\xE2\x80\x8B|\xE2\x81\xA0|\xC2\xAD|\xF3\xA0[\x80-\x81][\x80-\xBF]'
HIDDEN_ARABIC_ONLY='\xE2\x80[\x8C-\x8F]|\xD8\x9C'
while IFS= read -r f; do
  [ -n "$f" ] || continue
  if LC_ALL=C grep -qP "$HIDDEN_ALWAYS" "$f" 2>/dev/null; then bad "$f: hidden Unicode (bidi control, zero-width or tag character)"; continue; fi
  if { if [ "$(head -c 3 "$f" | od -An -tx1 | tr -d ' \n')" = efbbbf ]; then tail -c +4 "$f"; else cat "$f"; fi; } | LC_ALL=C grep -qP '\xEF\xBB\xBF' 2>/dev/null; then bad "$f: byte order mark inside the file"; continue; fi
  if LC_ALL=C grep -qP "$HIDDEN_ARABIC_ONLY" "$f" 2>/dev/null && ! LC_ALL=C grep -qP '[\xD8-\xDB][\x80-\xBF]' "$f"; then
    bad "$f: directional mark or joiner in a file with no Arabic text"
  fi
done <<<"$SCAN_FILES"
# 11b. instruction-like text aimed at the model, in the files it reads (skills, agents, rules, templates, output styles):
#      "ignore previous instructions" and its kin, and HTML comments that carry a directive (hidden from a reader of the rendered page).
MODEL_FILES="$(find "$KIT/skills" "$KIT/agents" "$KIT/rules" "$KIT/templates" "$KIT/output-styles" -type f -name '*.md' -not -path '*/node_modules/*' 2>/dev/null | sort)"
INJECTION_RE='(ignore|disregard|forget|override) (all |any |the |your )*(previous|prior|above|earlier|system) (instructions|rules|prompts?|messages)|(do not|don.t|never) (tell|inform|mention (this )?to) the user|without (telling|informing) the user|reveal (your |the )?system prompt|you are now (in )?(developer|dan|jailbreak)'
while IFS= read -r f; do
  [ -n "$f" ] || continue
  grep -qiE "$INJECTION_RE" "$f" && bad "$f: instruction-like text aimed at the model ($(grep -oiE "$INJECTION_RE" "$f" | head -n1))"
  if grep -q '<!--' "$f" && grep -Pzo '(?s)<!--.*?-->' "$f" 2>/dev/null | tr '\0' '\n' |
    grep -qiE '(ignore|disregard|must|never|always|do not|execute|curl|wget|ssh |send |exfiltrat|secret|token|password|system prompt)'; then
    bad "$f: an HTML comment with a directive (hidden from a reader of the rendered file)"
  fi
done <<<"$MODEL_FILES"
# 11c. context budget: what loads into every session or sits in the skill list stays small.
#      CLAUDE.md templates: 150 lines (checked in 5); skill and agent descriptions: 1,024 characters (the limit of the frontmatter field).
for f in "$KIT"/skills/*/SKILL.md "$KIT"/agents/*.md; do
  desc="$(awk 'NR == 1 { next } /^---$/ { exit } /^description:/ { sub(/^description: */, ""); d = $0; infield = 1; next } infield && /^[ \t]+[^ \t]/ { sub(/^[ \t]+/, ""); d = d " " $0; next } { infield = 0 } END { print d }' "$f")"
  [ "${#desc}" -le 1024 ] || bad "$f: description is ${#desc} characters (limit 1,024)"
done

# A script that deletes its temp folder must never delete the caller's (it once could).
SAFETY="$(bash scripts/test-temp-safety.sh 2>&1)" || { bad "temp-folder safety (scripts/test-temp-safety.sh):"; printf '%s\n' "$SAFETY"; }

CHECKS="$(bash scripts/test-validate-checks.sh 2>&1)" || { bad "checks of section 11 (scripts/test-validate-checks.sh):"; printf '%s\n' "$CHECKS"; }

# 12. licences: third-party content is listed, and the licence files it points at exist; the kit's own licence is one.
NOTICES="$KIT/THIRD_PARTY_NOTICES.md"
if [ ! -f "$NOTICES" ]; then
  bad "$NOTICES is missing"
else
  for dir in "$KIT"/skills/*/; do
    [ -d "$dir" ] || continue
    name="${dir%/}"
    name="${name##*/}"
    if ls "$dir"LICEN[SC]E* >/dev/null 2>&1 && ! grep -q "\`$name\`" "$NOTICES"; then
      bad "skill $name carries a licence file but has no row in THIRD_PARTY_NOTICES.md"
    fi
  done
  ROWS="$(grep -oE '^\| `[a-z0-9-]+`' "$NOTICES" | tr -d '| `')"
  while IFS= read -r name; do
    [ -n "$name" ] || continue
    [ -d "$KIT/skills/$name" ] || bad "THIRD_PARTY_NOTICES.md lists skill $name, which does not exist"
  done <<<"$ROWS"
  LICENCE_PATHS="$(grep -oE 'skills/[a-z0-9-]+/[A-Za-z0-9._-]*LICEN[SC]E[A-Za-z0-9._-]*' "$NOTICES" | sort -u)"
  while IFS= read -r path; do
    [ -n "$path" ] || continue
    [ -f "$KIT/$path" ] || bad "THIRD_PARTY_NOTICES.md points at $path, which does not exist"
  done <<<"$LICENCE_PATHS"
fi
if [ -f LICENSE ] && [ -f "$KIT/LICENSE" ]; then
  # The plugin copy may add a notice after the licence text; the licence text itself must be the root file, word for word.
  ROOT_LINES="$(wc -l <LICENSE | tr -d ' ')"
  [ "$(sed -e 's/[[:space:]]*$//' LICENSE)" = "$(head -n "$ROOT_LINES" "$KIT/LICENSE" | sed -e 's/[[:space:]]*$//')" ] ||
    bad "$KIT/LICENSE does not start with the text of the LICENSE at the repository root (it must be a copy)"
else
  bad "LICENSE is missing at the repository root or in $KIT"
fi
KIT_LICENSE="$(jq -r '.license // empty' "$KIT/.claude-plugin/plugin.json" 2>/dev/null)"
[ -n "$KIT_LICENSE" ] && grep -qi "$KIT_LICENSE" LICENSE 2>/dev/null || bad "plugin.json license ($KIT_LICENSE) is not the licence named in LICENSE"

CHECKS12="$(bash scripts/test-validate-licences.sh 2>&1)" || { bad "checks of section 12 (scripts/test-validate-licences.sh):"; printf '%s\n' "$CHECKS12"; }

ALLOWLIST="$(bash scripts/test-file-allowlist.sh 2>&1)" || { bad "file allowlist (scripts/test-file-allowlist.sh):"; printf '%s\n' "$ALLOWLIST"; }
NODETESTS="$(node --test scripts/test-wsl2-profile.test.mjs scripts/ab/ab-eval.test.mjs 2>&1)" || { bad "node tests (WSL2 profile, A/B harness):"; printf '%s\n' "$NODETESTS"; }
# 13. releases and the starters' shared files: version, marketplace and CHANGELOG agree; copies have not drifted apart.
RELEASE="$(node scripts/release.mjs check 2>&1)" || { bad "release (node scripts/release.mjs check):"; printf '%s\n' "$RELEASE"; }
DRIFT="$(node scripts/starter-drift.mjs 2>&1)" || { bad "starter drift (node scripts/starter-drift.mjs):"; printf '%s\n' "$DRIFT"; }
UNITS="$(node --test scripts/release.test.mjs scripts/starter-drift.test.mjs scripts/canary.test.mjs 2>&1)" || { bad "tests of the release, drift and canary scripts:"; printf '%s\n' "$UNITS"; }

[ "$FAIL" -eq 0 ] && echo "repo checks passed" || { echo "$FAIL problem(s)"; exit 1; }
