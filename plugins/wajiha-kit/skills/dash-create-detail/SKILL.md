---
name: dash-create-detail
description: Dashboard profile - add a detail page for an entity - header with status and gated actions, tabs kept in the URL, summary, items and history sections, state transitions with confirm, optimistic-lock conflicts. Use for a details, view or show page, an order or user page, a record with history.
---

# Dashboard: detail page with actions

**Where do global folders live?** Look for a `structure` rule: `.claude/rules/structure.md`, or what
`"${CLAUDE_PLUGIN_ROOT}/scripts/kit-rules.sh" show structure` prints. A Next.js or TanStack Start dashboard has one, and its path map renames
the global folders and the feature's `services/` (Start: `src/shared/…`, `api/<entity>.api.ts`; Next: `layouts/`, `modals/`, `wrappers/`): use
its names wherever this skill says `src/components/…`, `src/api/…` or `services/`. With `no such rule`, as in a project from the dashboard or
fullstack foundation, look on the disk: when `src/shared/components/` exists, the global folders below are under `src/shared/` (all but `src/api/`,
`src/layout/` and `src/routes/`); when it does not, the names below stand.

Rules this follows: `.claude/rules/routing.md`, `.claude/rules/permissions.md`,
`.claude/rules/forms-crud.md` (conflicts), `.claude/rules/api-layer.md`.
Route wiring: `dash-create-route`. Edit forms: `dash-create-crud`.

## 0. Gather

- The entity, its detail endpoint, and which actions the backend really offers (status change, notes, delete).
- Does the backend return the **allowed transitions**? If not, say so (scope.md, `backend-request`) and mirror the
  state machine in one pure file `utils/transitions.ts`; never scatter status checks through components.
- Does it return `updatedAt` / a version for optimistic locking? Same rule: report it if missing.
- Which tabs (if any) and which permission each action needs (`canX(row, perms)` in `hooks/<entity>-actions.ts`).

## 1. Files

```text
features/<group>/<entity>/pages/detail/
├── index.tsx                  container: JSX + one useDetailPage()
├── hooks/use-detail-page.ts   route params + search (tab), detail query, actions, dialogs
├── hooks/query/               <entity>DetailQueryOptions, status/note mutations
├── components/                header, summary, items table, history, transition dialog
└── utils/transitions.ts       allowed next states per current state (pure)
```

## 2. Steps

1. **Route**: `$<entity>Id/index.tsx`, loader `query({ ...detailQueryOptions(id), staleTime: 'static' })` (Query below
   5.102: `ensureQueryData`; Next.js: no loader, see `routing.md`), a 404 from the API becomes `notFound()`. `validateSearch` owns `tab` (`z.enum([...]).catch('summary').default('summary')`, stripped).
2. **Page hook**: reads params with `getRouteApi` (Next.js: `useParams` + zod), `useSuspenseQuery(detailQueryOptions(id))`, derives `actions` with
   `getDetailActions(detail, perms)`. The container never calls `can()`.
3. **Header**: title, status badge (one `StatusBadge` with a static `Record<Status, string>` of `t()` keys), and the
   actions as buttons. A role that may view but not act sees the page without buttons plus no notice noise.
4. **Transitions**: each opens a confirm dialog naming the new state; single-flight; on success `setQueryData` with
   the returned record and invalidate the list key. Illegal transitions are never rendered, not disabled.
5. **Conflicts**: send `expectedUpdatedAt`; on 409 stale open the conflict dialog from `forms-crud.md` (load latest /
   overwrite / keep editing). Mutations handling 409 set `silentErrorStatuses: [409]`.
6. **History and notes**: one timeline component; a note and a transition render differently. If the backend mixes them
   in one list with no type, report it.
7. **Loading/error/empty**: the `<Wrapper>` for each section that can fail on its own; sections do not block each other.
8. **Locales**: group `<entity>` in both languages; statuses and actions as static keys.

## 3. Checklist

- [ ] Guard on the route and `canX` on every action; a viewer opens the page and sees no mutating control
- [ ] Tab in the URL; reload and share work
- [ ] 409 path tested (MSW returns the stale error once)
- [ ] Transition table has a unit test (every state's allowed set)
- [ ] RTL and LTR, phone width; `verify` passes
