---
paths:
  - 'src/features/**'
  - 'src/shared/**'
---

# Folder structure

- A feature folder is one page: `src/features/<app>/<page>/` holds that page's component, hook, service, queries,
  validations, locales and tests, and nothing another page needs.
- Whatever more than one page uses lives in `src/shared/`, grouped by kind: `api`, `components`, `config`,
  `constants`, `hooks`, `lib`, `locales`, `store`, `style`, `types`, `utils`, `validation`, `mocks`. It never sits
  inside a feature folder. The website and the dashboard are one app and share these folders.
- When a second page needs a piece that lives in one feature, move it to `src/shared/` in the same change (with its
  test), give it plain props, and update the first page's imports. Never copy it and never import across features.
- Code only the dashboard uses (its table kit, its API client) still goes in `src/shared/`, under a clearly named
  subfolder, so the bundle check can fail when it reaches a public page.
- The other rules name the places the foundation starts with (`src/components/`, `src/style/`, `src/features/admin/api/`,
  `guards/`, `store/` …). Once such a folder has moved to `src/shared/`, they mean it there.
- When several files do the same job or belong to the same thing, put them in one folder with a name that says what
  it is (`delete-dialog/`, `use-filters/`, `export/`), not in the middle of a folder of unrelated files.
  Do not make a folder for one file, and do not use catch-all names such as `misc`, `helpers` or `common-stuff`.
- A folder that grows past about eight loose files of one kind is a sign to look for groups.
