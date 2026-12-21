---
paths:
  - "src/**"
---

# Folder structure (keep the project's own)

The folder structure in `project.md` and the code that already exists is the source of truth. This rule never asks for a
different one.

- Do not move, rename or delete existing folders or files, and do not add a second structure beside the first.
- New code goes into the existing folders, next to the files of the same kind, with the same naming and one exported
  component per file.
- The kit's own paths in other rules and skills (`src/shared/…`, `layouts/`, `api/client/`, …) are examples. Read them
  through the project's real folders.
- When one project holds both a website and an admin, each part keeps its own folder, router and conventions as they
  are. Shared code stays where it already is.
- Do not touch `vite.config`, `tsconfig`, path aliases or `package.json` scripts, and do not add or upgrade a
  dependency, unless the task asks for it. If a task needs a new library or a structure change, stop and ask first.
