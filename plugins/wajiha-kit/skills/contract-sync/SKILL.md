---
name: contract-sync
description: Check the frontend against the backend's OpenAPI file - endpoints the code calls that the backend does not have, a wrong HTTP method, and what changed in the contract since the code was written, with the files that call each changed operation. Use before and after writing API calls, when the backend changed or was updated, when a call returns 404 or 405, or to list what the backend team must add
argument-hint: "[--save]"
---

# Contract sync

The rule behind it: never invent an endpoint or a field, and never work around missing backend behaviour. Tell the backend team exactly what to add.
This skill turns that rule into a check you can run.

## Run

```sh
node ${CLAUDE_PLUGIN_ROOT}/scripts/kit-contract.mjs            # report
node ${CLAUDE_PLUGIN_ROOT}/scripts/kit-contract.mjs --save     # report, then keep this contract as the one the code matches
node ${CLAUDE_PLUGIN_ROOT}/scripts/kit-contract.mjs --json     # the same as JSON
```

It reads the OpenAPI file (JSON): `contract.spec` in `.claude/wajiha-kit.json`, else `docs/api/openapi.json`, `docs/api/swagger.json` or `openapi.json`. A YAML
file or a URL is first saved as `docs/api/openapi.json` (the `setup` skill's `references/openapi-to-entities.md` says how). The base path of
`servers[0].url` (for example `/api/v1`) is understood in the code's paths with or without it. Offline, read-only; `--save` writes only
`.claude/state/contract-snapshot.json`.

## What it says, and what you do

| Report line | Meaning | You |
| ----------- | ------- | --- |
| `NOT IN THE SPEC` | The code calls a path the spec does not have | Do not keep it. Remove or replace the call; list it as "backend must add `METHOD /path` returning …". Never fake it with mock data in the shipped code |
| `WRONG METHOD` | The path exists, the method does not | Use the method the spec offers, or list the missing method for the backend |
| `Since the snapshot … added` | New operations since the last `--save` | Say which screens could use them; build only what was asked |
| `Since the snapshot … changed / removed` | The request or the 2xx response of an operation changed, with `called from` | Open each caller, update the types and the validation, run the checks; a removed operation is a blocker to report |
| `not called yet` | In the spec, no call in the code | Information only |

A "changed" operation means its parameters, request body or success response changed (names, types, required fields, nesting). A change in a description or an
error response does not count.

## Steps

1. **Before writing a call**: run it, find the operation in the spec, copy its exact path, method, parameters and response shape. A field the spec lacks is not used.
2. **After writing or changing calls**: run it again; exit code 1 means a not-in-spec call or a wrong method, fix before you say done.
3. **When the backend changed** (a new openapi file): run it, work through every `called from` line, then `--save`.
4. Finish with the list the user needs: the endpoints used and at which page or step, and exactly what the backend must add or return.

Limits, said plainly: it finds string paths in calls it can recognise (`axios`, `fetch`, the project's `privateApi`/`publicApi`, a file under `api/` or `services/`).
A project that keeps its paths in one map (`endpoints.users.list`, `endpoints.users.detail(id)`) is covered too: the key a call names is resolved to its path, and the
method is checked when the key is the first argument of the HTTP call (`privateApi.post(endpoints.users.create, body)`, also over several lines) or sits next to `method:`.
A key handed to a helper of the project (`step(endpoints.run.start(id))`) or picked at run time (`endpoints.cups[kind]`) has no method to read and is skipped.
A path built from pieces at run time, or a generated client, is not seen; the report says how many calls it found, and a count of zero means it saw nothing.
The check compares paths and methods, and a hash of the request and success response; it does not prove the code reads the right fields.
