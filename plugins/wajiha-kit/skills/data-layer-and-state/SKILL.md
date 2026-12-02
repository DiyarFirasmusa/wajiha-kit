---
name: data-layer-and-state
description: Review how a feature loads and holds data - who owns each piece of state, query keys, staleTime, invalidation, per-request QueryClient on the server, no fetch in effects. Slash-only, run it when a page feels slow, double-fetches or shows stale data.
disable-model-invocation: true
---

# Data layer and state review

1. Scan (read-only): `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-audit.sh" data <app folder>`. A hit is a place to read.
2. Read the rules that apply: `"${CLAUDE_PLUGIN_ROOT}/scripts/kit-rules.sh" show api-layer`, and `data-loading` or
   `routing` when the project has them. For a new hook or key use the `create-hook` skill and its references.
3. Check each state against this table, one owner each:

| State | Lives in |
|---|---|
| Server data | the query cache, never copied into `useState` |
| Filters, page, sort, tab | the URL (search params) |
| Open dialog, draft input | the component |
| Shared client-only state | a small store, only when two distant components need it |

4. Check by reading: query keys come from one factory; `staleTime` is set deliberately (the default of 0 refetches on
   every mount); a mutation invalidates through one central place, not with `refetch` in each caller; optimistic updates
   only for a low-risk toggle; on the server a `QueryClient` is made per request, never at module scope; no request
   starts inside `useEffect`; page size is 20 with pagination or infinite scroll, never a loop of large pages.
5. Report: file and line, what happens to the user (extra request, stale row, flicker), the smallest fix. Name any
   endpoint or field the backend must add instead of working around it.
