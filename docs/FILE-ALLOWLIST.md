# File allowlist (pilot)

Keeps Edit, Write, MultiEdit and NotebookEdit to the files a task is meant to touch. Off unless the project turns it on.
No published evaluation of this kind of hook was found, so it is a pilot: start in warn mode and count false hits.

## Turn it on

In `.claude/wajiha-kit.json`:

```json
{
  "fileAllowlist": {
    "enabled": true,
    "mode": "warn",
    "paths": ["src/features/units/**", "src/locales/*.json", "package.json"]
  }
}
```

- `mode`: `warn` (default) lets the edit through, tells Claude the file is off the list, and logs it. `block` refuses it.
- `paths`: relative to the project root. A folder covers everything in it, `*` also crosses folders, case is ignored.
- Files outside the project are not judged. A path under `.claude/worktrees/<name>/` is judged like the project's own.
- While it is on, an edit of `.claude/wajiha-kit.json` or a Claude Code settings file asks the user first.

## What it does not do

It sees only the file tools. A shell command (`sed -i`, `>`, `git checkout -- file`, a generator script) writes
without it seeing anything. It is a check on drift, not a security boundary.

## Judge the pilot

Every hit is one line in `.claude/state/file-allowlist.log`: time, mode, tool, file. Mark each line as a right catch or
a false one. Move a project to `block` only after a few tasks show that false hits are rare.
