# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `main` (synced with `origin/main`, `74baa41`).
- **Current task:** None in progress; docs synced after PR #20/#21 merges.
- **Status:** Clean baseline ready for next Phase 2 slice.

## 2. Completed Work

- Merged PR #20 (`chore/repo/organize-layout`, `985e7e0`): moved Drizzle config to `server/drizzle.config.ts`, aligned README/architecture/package/server docs.
- Merged PR #21 (`feat/metrics/estimated-cost`, `75723a8`, slice 1a): user-owned pricing config (`config/pricing.json`, `AO_PRICING_PATH`), estimated run cost in `GET /v1/runs/metrics` (totals/agents/models, `unpricedModels`, null when price missing), pricing loader/tests, console cost formatting support.
- Previously merged: PR #19 metrics API/dashboard, PR #18 provider profiles, PR #17 integrations view, PR #16 profile catalog.

## 3. Remaining Work

### Required next steps

- Pick next Phase 2 slice: 1b trends/time-window metrics, or 2 Data Sources management.

### Outstanding design work

- Trend/time-window metrics (slice 1b): define window/filter/bucket API and UI.
- Integrations/Data Sources management, profile assignment, scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Observed-attribute discovery and mapping preview.
- End-to-end provider profile verification with real telemetry.
- Cost UI polish: expose estimated cost/unpriced models clearly in Metrics view (backend/API already provides fields).

## 4. Blockers and Dependencies

- None. New implementation work requires scope/plan approval before editing code.

## 5. Validation Status

- Last recorded validation (PR #20 cleanup branch): `pnpm server:typecheck`, `pnpm lint:server`, `pnpm server:test` (9 files / 47 tests), `pnpm test --run` (10 files / 52 tests), `pnpm build`, `pnpm lint`, `pnpm lint:css`, `pnpm install --frozen-lockfile`, `pnpm db:generate` passed.
- PR #21 merged via GitHub PR flow; no local validation rerun in this docs-only sync.

## 6. Git Status

- **Branch:** `main` (or docs sync branch when this file is committed).
- **Uncommitted changes:** none expected before this docs sync.
- **Stash:** none.

## 7. Recommended Next Action

Start slice 1b (trends/time-window metrics) with a small approved scope, or split slice 2 (Data Sources management) into reviewable sub-slices.
