---
paths:
  - "**/src/**/*.{js,jsx,ts,tsx}"
  - "app/**/*.{js,jsx,ts,tsx}"
  - "{components,pages,hooks,lib}/**/*.{js,jsx,ts,tsx}"
---

# React + TypeScript

The project's own pattern wins over the file, export and folder examples here (`project.md`, the nearest code).
The examples and the router lines (`createFileRoute`, `beforeLoad`, `Route`, `src/routes/`) are TanStack Router and Query.
In another stack keep the intent (thin routes, guards in the route layer, params validated once): the project's
framework rule in this folder wins for directives, imports, default exports and navigation.
Website and dashboard (except the Next.js variant): no Server Components, no `'use client'`, no Next.js imports.

## TypeScript

- Strict, with no `any` and no `@ts-ignore` (the bar: `quality-bar.md`). Use `unknown` and narrow.
- Data from outside the type system (`JSON.parse`, `response.json()`, storage, URL, env) is `unknown` until the project's
  schema library parses it; auth, permission and money responses too, whatever their generated type says. No cast after.
- Type-only imports use `import type`.
- `interface` for object shapes, `type` for unions and aliases.
- Backend shapes come from the generated API types (never hand-edit).
  Fields stay exactly as the API sends them.
- Enum-like values: `const X = { … } as const` + a union type. Config
  objects: `as const satisfies T`.
- Avoid non-null `!`; check and narrow instead.

## Components

- Function components (the one error boundary excepted), props typed with an interface above the component.
- React 19: `ref` is a prop (no new `forwardRef`), callback refs use a block body, `useRef` takes an argument, and
  `ref.current` is never touched during render.
- Every component is a **named** export, one exported component per file. The one exception is a container: the
  `index.tsx` of a page folder default-exports `<Entity><Page>Container`.
  Route files export `Route` (TanStack Router) and nothing else that renders.
- Markup used once stays inline in its page as a local, non-exported function.
  Create a `components/` file only when it is reused or the page grows past
  readability.
- Presentational components take data via props and report via callbacks
  (`onRemove`, `onSelect`). They never fetch or mutate.

## Route components render, hooks think

```tsx
export const Route = createFileRoute('/orders/$orderId')({
  loader: ({ context, params }) =>
    context.queryClient.query({ ...orderQueryOptions(params.orderId), staleTime: 'static' }),
  component: OrderDetailPage,
})

function OrderDetailPage() {
  const { t } = useTranslation()
  const page = useOrderDetailPage()
  return <>{/* JSX only */}</>
}
```

Query 5.102+: `query()` replaces `ensureQueryData` and waits when the cache is stale. `staleTime: 'static'` at the call
serves the cache instead; never put it on shared options (invalidation would refetch nothing). A detail loader like
this one may wait for the record to exist; a list loader only starts the fetch
(`void context.queryClient.query(options).catch(() => null)`, or `prefetchQuery`) and returns, so the page keeps its
own loading, error and empty states and the previous page stays on screen.

The page hook (`use-<page>-page.ts`) owns router state (params, search,
`useNavigate`), queries and mutations, local UI state,
derived values and callbacks, and returns one object. Outside the route file it reads params and search through
`getRouteApi('<route id>')`, never by importing the `Route` object (the route file imports the page: a cycle). The page component
holds no `useState`, `useEffect` or query. The route config owns params and
search validation, `beforeLoad` guards, the `loader` and (website) `head()`.

## Hooks

- `hooks/query/` holds every `useQuery` / `useMutation`; the page hook and
  pure `*-actions.ts` helpers stay at the `hooks/` root.
- No hand-rolled fetch in `useEffect`: use the project's data layer (a query library, route loaders, Server Components).
  No server data in a client store.
- Derive during render; reset state with a `key` on the entity id; store the id, not the object. External stores use
  `useSyncExternalStore`. Every effect cleans up.
- oxlint enforces more than the lines above: `react/set-state-in-effect` refuses a `setState` called straight in an
  effect body (derive the value during render, or set it from the event or subscription callback), and
  `react/exhaustive-effect-dependencies` with `react/exhaustive-deps` want every value the effect reads in its list
  (move a function inside the effect or wrap it in `useEffectEvent`, never silence the rule).
- With Zustand: always subscribe with a selector (`useSettingsStore((state) => state.language)`). A selector that returns a
  new object or array needs `useShallow`, or the component re-renders forever.
- `use(promise)`: a stable promise (never created in render), a boundary above, no `try`. An update that suspends runs
  in a transition.
- `useMemo` / `useCallback` only when it is measurably needed or the value is
  a dependency of another hook / a memoised child. With the React Compiler on: no new memo calls for speed, don't remove
  existing ones in passing, keep render pure, give `'use no memo'` a reason.
- Floating promises get `void`: `onClick={() => { void navigate({ to: '/orders' }) }}`.
- `useEffectEvent` (19.2+, like `<Activity>`; `<ViewTransition>` is 19.3): declared at the top level, its function called
  only from effects or other Effect Events, never a dependency or a prop.
- One submit mechanism per form: `<form action>` (it resets uncontrolled fields) or the form library's handler.
- A handler over 50 ms is split and yields (`scheduler.yield()` where it exists, else a timeout).
- Single-flight actions (submit, OTP send, pay) guard on `isPending` **and**
  a ref, so a second tap during the request does nothing.

- A field's value is never the query cache (`setQueryData` in `onChange`): Query notifies on a later tick, React puts the
  old value back first, so fast typing drops characters and the cursor jumps. Keep form or draft state and write the cache
  when the save succeeds.

## Navigation

- `Link` / `useNavigate` from `@tanstack/react-router`, with typed `to` and
  `params`. Anything a user clicks to go to another page is a `<Link>` (a
  real `<a href>`), not a `div` or `button` with `navigate()`.
- URL state (tab, filter, page, sort) lives in search params, validated with
  `validateSearch` (zod) and read with `Route.useSearch()` in the route file,
  `getRouteApi('<route id>').useSearch()` elsewhere. Never copy it into `useState` or a store.
- Redirect after a mutation from the page hook (`onSuccess`), never from a
  query hook.
- Guards live in `beforeLoad` (`throw redirect(...)`) on a layout route;
  missing data → `throw notFound()`.
- Cross-route hand-off of an object goes through a small store
  (`{ value, setValue, clear }`), not long search params. The receiving page
  redirects away when the store is empty.

## Website only (TanStack Start)

- No `window`, `document` or `localStorage` during render — only in effects
  and event handlers. Anything that differs between server and client
  (dates, random ids) must not cause a hydration mismatch.
- Server-only code (secrets, direct backend calls with private keys) lives in
  server functions (`createServerFn`); never import it from client code.
- One router, query client and i18n instance per request on the server; no module-level state shared between
  requests.

## Edges

- Inline JSON in a script escapes `<`; a redirect target from input is validated after normalising (`security.md`).
- Numbers, money and dates go through the project's formatter (`formatting.md`).
- Deleted chunks after a deploy: with Vite one `vite:preloadError` listener reloads once per message (`sessionStorage`
  guard) and only then calls `preventDefault()`. Recommend that the host serves the HTML `no-cache`.

## Imports

Third-party, then the `@/…` alias, then relative (the formatter sorts).
Relative inside a feature, the alias across features and into shared code.
The HTTP library is imported only inside the API client.

## Never

- Class components, except one reusable error boundary (React has no hook for that). Default exports, except a container
  or where a tool requires one.
- `console.log`, `debugger`, commented-out code.
- Inline `style={{}}` except for truly dynamic values (a computed width,
  a CSS variable); never `!important`.
- `dangerouslySetInnerHTML` with unsanitised data from outside the repo.
- Files over 500 lines — split by extracting hooks first, then components.
