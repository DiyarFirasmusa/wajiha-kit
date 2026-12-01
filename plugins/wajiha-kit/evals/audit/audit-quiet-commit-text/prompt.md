---
name: audit-quiet-commit-text
description: Writing a commit message as text must not fire commit-push or any skill.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

write a one-line commit message for: fix typo in README
