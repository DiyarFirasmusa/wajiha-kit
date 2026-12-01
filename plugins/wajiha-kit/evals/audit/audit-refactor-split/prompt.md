---
name: audit-refactor-split
description: Splitting a long file fires refactor.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

split this 600 line component into smaller files, behaviour must stay the same
