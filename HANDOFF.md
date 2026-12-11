# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/metrics/run-metrics` (from `origin/main` `abf8341`).
- **Current task:** Run metrics API and read-only dashboard.
- **Status:** Implementation and full validation complete. Pending human review/commit approval.

## 2. Completed Work

- Added `TraceStore.metrics()` in `server/src/storage/store.ts` using SQLite group-by aggregates over `runs` and `tool_calls`: totals, agents, models, and tools.
- Added read-only `GET /v1/runs/metrics` with the query API auth posture (`AO_QUERY_TOKEN` when set).
- Aggregate semantics (Decision 0003): errors are status code `"2"`; tokens sum only reported values; missing agent/model/tool values group under a null key; groups sort by volume then key with unknown last; cost is not calculated.
- Added a Metrics tab to `src/App.vue` with summary cards and agent/model/tool tables; profile and trace views are unchanged.
- Added 5 backend tests: empty response, mock aggregates, pushed-run error counting and ordering, null-key grouping, and auth.
- Added `docs/decisions/0003-run-metrics-semantics.md` and its index entry; updated `server/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `memory.md`, and `HANDOFF.md`.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Then choose the next Phase 2 slice: Data Sources management, cost estimation (needs user-provided pricing), or provider language splits/end-to-end verification.

### Outstanding design work

- Cost estimation from user-provided pricing, explicitly labeled as an estimate.
- Trend/time-window views and filters; current aggregates cover all retained rows.
- Integrations/Data Sources management, profile assignment, and scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Observed-attribute discovery and mapping preview.
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, live updates, deployment topology.

### Known limitations

- No cost, trends, time windows, filters, or drill-down from metrics to runs.
- Token totals can be zero because no usage was reported; the UI labels them as reported values.
- Missing agent/model/tool values are grouped as `(unknown)`, not inferred.
- Metrics reflect retention and `AO_MAX_SPANS`; totals can shrink after pruning.
- Tool metrics exist only for `execute_tool` spans; pushed runs do not create tool calls.
- The console refresh is on demand; no polling or live updates.
- No TLS, Collector, durable queue, or workflow graph.
- Span attributes are stored as received; avoid exporting prompts, responses, or tool I/O.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (32 files).
- `pnpm server:test`: passed, 9 files / 47 tests.
- `pnpm test --run`: passed, 10 files / 52 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- Not run: manual browser smoke; covered by build/type checks and backend tests.

## 6. Git Status

- **Branch:** `feat/metrics/run-metrics` (tracking `origin/main`, `abf8341`).
- **Created:** `server/src/transport/http/metrics.ts`, `server/test/metrics.test.ts`, `docs/decisions/0003-run-metrics-semantics.md`.
- **Changed:** `server/src/storage/store.ts`, `server/src/app.ts`, `src/types.ts`, `src/api.ts`, `src/App.vue`, `server/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `docs/decisions/README.md`, `memory.md`, `HANDOFF.md`.
- **Deleted:** none.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`feat(metrics): add run metrics API and dashboard`

Then pick the next Phase 2 slice; Data Sources management is the largest remaining item.
