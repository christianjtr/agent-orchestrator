# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/metrics/provider-usage` (from `origin/main`).
- **Current task:** B1 provider/model usage (backend) implemented; pending user review/commit approval.
- **Status:** Working tree has B1 changes (uncommitted).

## 2. Completed Work

- Merged PR #20–#27 through slice 1b.2 and frontend refactor on `main` (synced through PR #28 docs sync).
- B1 (this branch, pending review): added nullable `provider` to runs (schema+migration), projected from `gen_ai.provider.name` / `gen_ai.system` (no inference), accepted optional `provider` in `POST /v1/runs`, added `providers[]` aggregates to `GET /v1/runs/metrics`, updated mock/docs/tests.

## 3. Remaining Work

### Required next steps

- **B2 (next):** Metrics UI “Providers (top)” section (runs/errors/tokens/total/cost) using existing `providers[]` API; no new deps.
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

- B1 (this branch): `pnpm server:typecheck`, `pnpm lint:server`, `pnpm server:test` (10 files / 56 tests), `pnpm test --run` (11 files / 61 tests), `pnpm build`, `pnpm lint`, `pnpm lint:css` passed.

## 6. Git Status

- **Branch:** `feat/metrics/provider-usage` (tracking `origin/main`).
- **Uncommitted changes:** B1 provider usage changes + drizzle migration (see review summary).
- **Stash:** none.

## 7. Recommended Next Action

Review B1 diff/validation; if approved, commit. Then implement B2 (Metrics UI providers top) on a follow-up branch.
