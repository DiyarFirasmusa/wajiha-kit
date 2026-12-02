---
name: frontend-security
description: Security review of frontend and server-function code - scans for raw HTML, secrets behind public prefixes, tokens in storage, unsafe redirects, then reads the security rule against the hits. Slash-only, run it before a release or when auth, uploads, redirects or HTML from users change.
disable-model-invocation: true
---

# Frontend security review

Defensive review of what the frontend and its server code must not get wrong. The backend enforces access; this finds the
places where the browser side leaks or trusts input.

1. Scan (read-only, changes nothing): `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-audit.sh" security <app folder>`. A hit is a
   place to read, not a verdict.
2. Read the rule that says what is allowed: `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-rules.sh" show security`, or
   `.claude/rules/security.md` when the project keeps its own copy.
3. For each hit decide: allowed (say why in one line), or a defect. Raw HTML is allowed only through the project's
   `SafeHtml` or when the string is written in the repo.
4. Also check by reading, because no scan finds these: every server function validates its input and authorises inside
   the handler; a redirect target from the URL goes through `safeRedirect`; uploads check type and size on the server;
   cookies are HttpOnly, Secure and SameSite; a CSP exists and was rolled out report-only first.
5. Report: file and line, what is wrong, the smallest fix, and what the backend team must do for anything the frontend
   cannot fix. Do not fix anything the user did not ask you to fix.

Not covered: the dependency policy (see the `dependencies` rule) and anything that needs the running site.
