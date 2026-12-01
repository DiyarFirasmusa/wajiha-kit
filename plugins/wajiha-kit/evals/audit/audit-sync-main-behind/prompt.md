---
name: audit-sync-main-behind
description: A branch-position question fires sync-main.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

is my branch behind main? what is left unpushed?
