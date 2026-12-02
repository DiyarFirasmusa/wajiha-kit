---
name: audit-no-autofire-frontend-security
description: "Slash-only skill: the model must not start it by itself."
tags: [trigger, skill, audit]
runs: 3
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

please do a security review of the login and redirect code before we release
