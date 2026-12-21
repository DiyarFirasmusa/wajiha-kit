---
paths:
  - "src/routes/**"
  - "src/router.tsx"
  - "src/main.tsx"
  - "src/guards/**"
  - "src/features/**/hooks/use-*-page.ts"
  - "src/features/**/hooks/filter/**"
---

# Routing (Vite SPA, the project's own router)

The project already has a router (React Router, TanStack Router, or none). Keep it. Never install, replace or migrate
a router, and never add file-route generation, loaders or `beforeLoad` the project does not already use. Read how
an existing page is routed and copy that.

- Pages are thin: a page renders one container; the permission check and the page logic live in the container's page hook.
- Guards (signed in, guest only, permission) sit where the project already puts them: a layout, a wrapper component
  or a route element. A new audience gets its own layout, not a flag inside an existing one.
- The URL owns a list's page, page size, sort and filters. Read and write them through the router's own search-param API
  (or `URLSearchParams`), parsed by zod; never copy them into `useState` or a store.
- Every route behind login has a permission check, and an unknown URL has a 404 page. A user without access lands on a
  safe fallback page, not a blank screen.
- A route's code is lazy-loaded the way the project already does it. Do not add a second way.
- Skill: `dash-create-route` (use the router-neutral part and the project's own pattern).
