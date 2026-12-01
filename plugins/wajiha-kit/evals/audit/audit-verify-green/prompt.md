---
name: audit-verify-green
description: Asking for all gates fires verify.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

run typecheck, lint and the tests and tell me if everything is green
