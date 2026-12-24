---
paths:
  - 'src/features/admin/**'
  - 'src/shared/components/table/**'
  - 'src/shared/**/admin/**'
  - 'src/shared/store/**'
  - 'src/components/table/**'
---

# Long sessions

A dashboard stays open all day. What grows or repeats slowly breaks it.

- An effect undoes what it did: listener, interval, observer, socket, chart instance, object URL.
- No `gcTime: Infinity`. No cache, `Map` or array that only grows; give a live feed a cap.
- `useInfiniteQuery` sets `maxPages`, unless the person must keep every loaded row.
- Tables are paged by the server (the page sizes the project already offers). Virtualise only a "show all" view, and
  never fetch per row.
- No polling unless a screen needs it; then 30 s or slower, stopped in a hidden tab (no
  `refetchIntervalInBackground`). Never retry a 4xx.
- Browsers throttle timers in hidden tabs: never rely on a countdown being on time.
- A heavy library (chart, spreadsheet, PDF) is never in the first load.
- Say "faster" or "no leak" only with a measured number before and after.
- `npm run test` runs `scripts/perf-patterns.test.ts`; a real exception goes in its `ALLOWED` list, per file and rule.
- A timer delay over 2^31-1 ms (about 24.8 days) fires at once: clamp a scheduled token refresh, and give test tokens an
  expiry about an hour ahead, never a far year.
