---
paths:
  - 'src/**/hooks/**'
  - 'src/**/api/**'
  - 'src/**/store/**'
  - 'src/lib/**'
  - 'src/layout/**'
---

# Long sessions

A dashboard stays open all day. What grows or repeats slowly breaks it.

- An effect undoes what it did: listener, interval, observer, socket, chart instance, object URL.
- No `gcTime: Infinity`. No cache, `Map` or array that only grows; give a live feed a cap.
- `useInfiniteQuery` sets `maxPages`, unless the person must keep every loaded row.
- Lists are paged by the server (page size 20). Virtualise only a "show all" view, and never fetch per row.
- Polling is 30 s or slower, in one shared hook, and stops in a hidden tab (no
  `refetchIntervalInBackground`). Never retry a 4xx.
- Timers are throttled in hidden tabs: refresh a token from its expiry time and on `visibilitychange`, not from a
  countdown.
- A heavy library (chart, spreadsheet, PDF) is never in the first load.
- Say "faster" or "no leak" only with a measured number before and after.
- `npm run test` runs `scripts/perf-patterns.test.ts`; a real exception goes in its `ALLOWED` list, per file and rule.
