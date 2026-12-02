---
name: audit-no-autofire-data-layer-and-state
description: "Slash-only skill: the model must not start it by itself."
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

this list page double fetches and shows stale data after I edit a row, review the data layer
