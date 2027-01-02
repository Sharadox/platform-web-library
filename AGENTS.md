# platform-web-library: agent guide

Read the workspace guide first, [`../sharadox-tool/AGENTS.md`](https://github.com/Sharadox/sharadox-tool/blob/index/AGENTS.md): its rules are never broken, and its topic files in `../sharadox-tool/agent/topic/` (`library.md` and `engineering-standard.md` here) hold the details. This file holds only what is particular to this repository.

## What it is for

A generic work-management platform for web applications: quotations, jobs, tasks, stock, payments, invoices and teams composed from the domain libraries, with its screens, API and migrations, configured per company.

## Commands

`pnpm install`, then `pnpm verify` runs every quick check (format, lint, type check, unit tests, build); `ship` runs it before pushing. Also:

- **Test:** `pnpm test:unit` (Vitest, 100% coverage), `pnpm test:benchmark`.
- **Build:** `pnpm build`.
- **Documentation:** `pnpm documentation:build` (`documentation-generate`: `documentation.json`, `llms.txt` and the README from the JSDoc and `source/guide/index.md`; never edit those three by hand, `pnpm lint` fails while they are stale).

## Particular to it

- **One schema, many libraries:** each domain library keeps its own tables and migrations; this library adds only what joins them (link tables, the foreign keys of their `*_OUTSIDE_REFERENCES`, `PLATFORM_OUTSIDE_KEYS`) and never edits their tables. A new outside reference in a library needs a new platform migration (a test fails until it has one).
- **Account functions** run through `onAccountPath` (the account schema first): never on the platform's search path.
- **Who calls is never input:** the account, Roles and proofs come from the trusted context the application fills from the session (as work-web-library's `OperationContext`).

## Specialist

An agent opened here is this repository's specialist (the workspace guide's "Agents and worktrees"): it changes only this repository, ships with `ship`, `check` and `merge`, and reports back to the orchestrator.

## License

Sharadox Open Source License (Licença de Código Aberto Sharadox), version 0.3.0 (`LICENSE.md`; see `license.md`).
