---
name: pattern-miner
description: Find out how this project already writes each kind of file (page, table, form, dialog, data hook, API call, store, schema) and keep the answer in .claude/patterns.md, so new code copies a real example of the project instead of a guess. Use before writing code in an existing project, when asked to follow the project's pattern or style, or when code you wrote does not look like the rest of the project
argument-hint: "[refresh]"
---

# Pattern miner

The user's rule: read how the project already does it and copy that pattern; never invent a new one. This skill makes that a step you can
run, not a promise.

## Run

```sh
node ${CLAUDE_PLUGIN_ROOT}/scripts/kit-patterns.mjs            # writes .claude/patterns.md
node ${CLAUDE_PLUGIN_ROOT}/scripts/kit-patterns.mjs --check    # "fresh" or "stale", writes nothing
```

It reads the source folders named in `.claude/wajiha-kit.json` (`srcDir`, `srcDirs`; default `src`), skips tests, generated paths and `node_modules`,
and writes `.claude/patterns.md`: first the project's habits (file naming, alias or relative imports, default or named exports, where tests live,
translations, styling, left/right against start/end), then for each kind of file the best example and a second one, with the libraries it uses, the
project imports it makes, what it exports and what sits in its folder. Offline, no dependency, nothing else is touched.

## Use

1. If `.claude/patterns.md` is missing or `--check` says stale, run it first. Do not re-run it for every small edit.
2. For the file you are about to write, open the **best example** of its kind (the file itself, not only the summary) and copy its shape: the same
   imports, the same hook and component split, the same names, the same folder layout, the same way it handles loading, empty and error.
3. The table of habits wins over your own taste. File names, import style and export style follow it.
4. An example is the project's most typical file by how often it is imported and its size, not a guarantee it is good. If it breaks a rule of the kit
   (`.claude/rules/`) or the user's rules, follow the rule in the new file and say so in one line; never copy the bad part.
5. A kind with no example (a first table, a first form): say so, and use the kit's reference for it; do not borrow from another kind.

Never edit `.claude/patterns.md` by hand: it is rebuilt from the code. It is project memory about the code, not a rule file.
