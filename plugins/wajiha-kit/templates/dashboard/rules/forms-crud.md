---
paths:
  - "src/features/**/components/dialog/**"
  - "src/features/**/hooks/form/**"
  - "src/features/**/hooks/query/use-*-mutations.ts"
  - "src/features/**/validations/**"
  - "src/features/**/pages/create/**"
  - "src/features/**/pages/edit/**"
  - "src/components/dialog/**"
  - "src/components/fields/**"
  - "src/hooks/use-unsaved-changes-guard.ts"
  - "src/shared/components/dialog/**"
  - "src/shared/components/fields/**"
  - "src/components/modals/**"
  - "src/shared/hooks/use-unsaved-changes-guard.ts"
---

# Forms and CRUD

> Paths below are the default layout. A project with `.claude/rules/structure.md` (the Next.js and TanStack Start variants)
> reads them through that file's path map (`src/shared/…`, `layouts/`, `api/client/`, …).

Create, edit and delete follow one shape in every feature. Form mechanics
(react-hook-form + zod 4, field wrappers, inline errors) are in the shared
`create-form` skill; this rule decides the dashboard-specific parts.
Skill: `dash-create-crud`.

## Dialog or page

| Use a dialog when                                  | Use a page (`pages/create`, `pages/edit`) when       |
| -------------------------------------------------- | ---------------------------------------------------- |
| up to ~8 fields, one column, no sub-lists          | sections, tabs, nested rows, file uploads            |
| the user stays on the list afterwards              | the user goes to the new record afterwards           |
| no deep link is needed                             | the form must be linkable or survive a reload        |

- One dialog serves create and edit: `mode: { kind: 'create' } | { kind: 'edit'; id: string }`.
  Which dialog is open is page-hook state, a single union, not three booleans. The dialog is rendered with a `key`
  of mode plus id, so each opening starts clean.
- Edit loads the record by id with the detail query (not the possibly stale
  row object) and fills the form once data arrives: the `values` option with
  `resetOptions: { keepDirtyValues: true }`, so a background refetch never overwrites what the user typed. Show a
  skeleton in the dialog body until then and an inline error if it fails; the submit stays disabled in both.
- Closing a dirty form asks to discard. `Esc` and the backdrop follow the same rule.

## Schema and values

- `validations/validations.ts`: `xSchema`, `XFormValues`, `defaultXForm`,
  `toXPayload(values)` and `toXFormValues(detail)`. The two mappers are pure and
  unit-tested; the backend payload and the form shape are allowed to differ.
- Messages are i18n keys in both `ar` and `en`.
- With `.default`, `.transform` or `z.coerce` the schema's input and output differ:
  `useForm<z.input<typeof xSchema>, unknown, z.output<typeof xSchema>>`, and the submit handler gets the output.
- Backend validation errors (400/422 with field details) are mapped onto the
  fields with `setError` in the form hook, through one shared helper; the
  client still toasts the summary.

## Submit

- **Single-flight.** The submit button is disabled and shows progress while
  `mutation.isPending`, but the guard is a ref, not `isPending`: that is a render-time value, still false for the first
  milliseconds, so quick Enters or a double click all pass it. One shared hook (`useSingleFlight()`: `if (!flight.start())
  return;` in the handler, `onSettled: flight.end` on the mutation) serves every submit and every confirm.
  The dialog blocks `Esc` and the backdrop while the request is pending.
- Submission goes through a mutation hook in `hooks/query/`. Never call the
  service from a component; never toast (the client does).
- On success the mutation's `onSuccess` invalidates and **returns that promise**, so `isPending` lasts until the list
  has refetched; then the dialog closes (or the page navigates). On error: keep the form open with the user's input.

## Invalidate or optimistic

- **Default: invalidate.** `onSuccess: () => qc.invalidateQueries({ queryKey: qk.x.all })` for create and update.
  Correct for anything the server computes (totals, ordering, audit fields, paging).
- **Delete is different**: the deleted record's own queries must not refetch (each would 404 and toast "not found").
  `onSuccess` first cancels them and drops the ones nobody watches (one shared `forgetQueries(qc, [qk.x.detail(id)])`:
  `cancelQueries`, then `removeQueries({ type: 'inactive' })`), then invalidates `qk.x.lists()`. Never `removeQueries` a
  key a mounted component still watches: its observer creates and fetches it again. When the deleted record is the
  selected one, move the selection off it in the same `onSuccess`.
- **Optimistic** only for small, reversible, single-row toggles (active flag,
  pin, archive) where the server result is predictable:
  `onMutate` cancels `qk.x.all`, snapshots the affected list/detail, patches
  them; `onError` restores the snapshot; `onSettled` invalidates. Never
  optimistic for create, delete of a paged row, or anything with side effects.
- After create on page N, invalidating is enough; do not insert the new row
  into a cached page.

## Delete

- Always `ConfirmDialog`: names the record (`t('users.deleteConfirm', { name })`),
  says if it cannot be undone, destructive styling, focus starts on **Cancel**.
- The confirm button is single-flight and the dialog stays open until the
  request settles; close on success, stay open on error.
- After deleting the last row on a page > 1, go back one page.
- Bulk delete confirms with the count and uses the bulk endpoint, never a loop
  of single deletes from the client.

## Accessibility and direction

- Dialogs are the base-ui primitives: labelled title, focus trapped, focus
  returns to the opener on close.
- Every input has a visible `<label>`; required fields are marked in text,
  not colour only; errors are linked with `aria-describedby`.
- Phone, email, codes and numbers are `dir="ltr"` inputs inside RTL forms.
- Credential and address fields carry their `autocomplete` token. A single value the user may copy but not edit is text
  or `readOnly`; a whole read-only form keeps the fieldset of `permissions.md`.
- Footer buttons use logical order: primary at the inline end in both directions.


## Edit pages: conflicts and unsaved changes

**Optimistic locking** (when the backend has `updatedAt` / a version and rejects stale writes):

- Mount the form with `key={detail.updatedAt}` instead of resetting it from a refetch: a background refetch must not
  clobber what the user is typing.
- Send `expectedUpdatedAt` with the update; on success `setQueryData` the returned record.
- On a 409 stale error open a conflict dialog with three outcomes: load the latest (discard my edits), overwrite
  (resend with the newest timestamp), keep editing. The client treats that status as handled
  (`silentErrorStatuses: [409]`), so no generic error toast fires.
- Report a backend that offers no such check (scope.md); do not fake one.

**Dirty-form guard** (pages; dialogs just confirm on close): block in-app navigation and tab close while the form is
dirty (`useBlocker({ shouldBlockFn, enableBeforeUnload, withResolver: true })`), with a bypass for the navigation
that follows a successful save or create. One shared hook (`use-unsaved-changes-guard`), not one per form.

**Field arrays, uploads, cross-field rules:**

- `useFieldArray` for repeating rows (variants, addresses); keep a stable id per row, never the index, as key.
- Numbers are strings in the form and parsed once in `toXPayload`; the schema (`superRefine`) mirrors the server's
  cross-field rules (end after start, unique SKUs) so the user sees them before the round trip.
- Uploads: multipart through the same client, a preview from the response URL, progress only if the API gives it.
- `applyApiFieldErrors(error, setError, fields)` puts the backend's `errors` under the inputs for the form's own field
  names (`fields: readonly FieldPath<T>[]`, dotted array paths such as `variants.1.sku` included), so no cast is needed;
  an error for a field the form does not show stays with the toast the client already raised. It reads both common
  shapes (`errors: { field: string[] }` and `errors: [{ field, message }]`). Backend text arrives in the UI language
  (`Accept-Language`); when the backend sends codes or English only, map them to i18n keys inside this one helper.

## Don't

- No `watch()` re-render storms; use `useWatch` for dependent fields.
- No form state copied into Zustand or the URL.
- No `setTimeout` to wait for a refetch before closing.
