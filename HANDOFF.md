# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/metrics/provider-usage-ui` (from `origin/main`).
- **Current task:** B2 provider usage UI implemented; pending user review/commit approval.
- **Status:** Working tree has B2 changes (uncommitted).

## 2. Completed Work

- Merged PR #20–#29 through B1 (provider field + metrics aggregates) on `main`.
- B2 (this branch, pending review): added “Providers (top)” section in Metrics panel (provider, runs, error rate, input/output/total tokens, estimated cost); no API/deps changes.

## 3. Remaining Work

### Required next steps

- **2a:** register Data Sources in SQLite (seeded from current config), expose `GET /v1/data-sources` (same auth posture), show a Data Sources section in Integrations. No secrets/CRUD.
- **2b:** Data Source CRUD + scoped credential lifecycle (generate/rotate/revoke; never log or return full secret).
- **2c:** profile assignment + generic OTLP setup wizard (connectivity + valid-telemetry check).

### Outstanding design work

- Observed-attribute discovery and mapping preview.
- End-to-end provider profile verification with real telemetry.
- Frontend polish: agent/model cost columns (API already provides), optional custom date range, traces filters/pagination.

## 4. Blockers and Dependencies

- None. Commit/push needs explicit user approval after review.

## 5. Validation Status

- B2 (this branch): `pnpm test --run` (11 files / 61 tests), `pnpm build`, `pnpm lint`, `pnpm lint:css` passed. No manual UI smoke run.

## 6. Git Status

- **Branch:** `feat/metrics/provider-usage-ui` (tracking `origin/main`).
- **Uncommitted changes:** MetricsPanel UI + docs sync (see review summary).
- **Stash:** none.

## 7. Recommended Next Action

Review B2 diff/validation; if approved, commit. Then propose/approve slice 2a (read-only Data Sources).
