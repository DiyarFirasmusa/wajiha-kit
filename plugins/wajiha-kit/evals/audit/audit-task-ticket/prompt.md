---
name: audit-task-ticket
description: A ticket link starts task.
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

new task: https://acme.atlassian.net/browse/CS-123 add an export button to the users list
