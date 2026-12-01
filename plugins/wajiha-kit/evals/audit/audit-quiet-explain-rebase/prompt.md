---
name: audit-quiet-explain-rebase
description: Explaining git rebase must not fire sync-main or any skill.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

explain in two sentences what git rebase does
