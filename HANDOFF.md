# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `chore/repo/organize-layout` (from `origin/main`).
- **Current task:** Repo layout cleanup (config/docs placement and stale status docs).
- **Status:** Changes ready for review; no commit/push.

## 2. Completed Work

- Merged into `main` before this task: PR #19 metrics API/dashboard, PR #18 provider profiles, PR #17 integrations view, PR #16 profile catalog.
- Moved DB config from root to server scope: `drizzle.config.ts` -> `server/drizzle.config.ts` (paths adjusted; `pnpm db:generate` uses `--config server/drizzle.config.ts`).
- Updated docs/setup references: `README.md`, `server/README.md`, `package.json` description/script, `docs/architecture/overview.md` status.
- WIP from approved slice 1a (estimated cost) is stashed on `feat/metrics/estimated-cost` as `wip: metrics estimated cost (1a)`.

## 3. Remaining Work

### Required next steps

- Review/commit this cleanup.
- Resume slice 1a on `feat/metrics/estimated-cost` (`git stash pop`) and complete review/commit flow.

### Outstanding design work

- Cost estimation from user-provided pricing (slice 1a in progress, stashed) and trend/time-window views.
- Integrations/Data Sources management, profile assignment, scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Observed-attribute discovery and mapping preview.
- End-to-end provider profile verification with real telemetry.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (33 files).
- `pnpm server:test`: passed (9 files / 47 tests).
- `pnpm test --run`: passed (10 files / 52 tests).
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- `pnpm db:generate`: passed (no schema changes).

## 6. Git Status

- **Branch:** `chore/repo/organize-layout` (tracking `origin/main`).
- **Created:** `server/drizzle.config.ts`.
- **Changed:** `README.md`, `docs/architecture/overview.md`, `package.json`, `server/README.md`, `HANDOFF.md`.
- **Deleted:** `drizzle.config.ts`.
- **Stash:** `stash@{0}` on `feat/metrics/estimated-cost` (`wip: metrics estimated cost (1a)`, includes untracked pricing files).
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`chore(repo): organize server config and align docs`
