---
name: audit-no-autofire-task
description: "Slash-only skill: the model must not start it by itself."
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

new task: https://acme.atlassian.net/browse/CS-123 add an export button to the users list
