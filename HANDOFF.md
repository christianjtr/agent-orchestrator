# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/console/integrations-view` (from `origin/main` `0ed2d7e`).
- **Current task:** Read-only Integrations view in the console.
- **Status:** Implementation and validation complete. Pending human review/commit approval.

## 2. Completed Work

- Added profile types and `fetchIntegrationProfiles()` in `src/`.
- Added Traces/Integrations tabs to `App.vue`. The Integrations view lists each profile's name/version, documentation link, signal capabilities, setup steps, mapping suggestions, and limitations.
- Refreshing now loads traces and profiles together; the existing trace view is unchanged.
- Updated `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `server/README.md`, `memory.md`, and `HANDOFF.md`.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Then choose between provider-specific profiles, metrics API/dashboard, or Data Sources management.

### Outstanding design work

- Integrations/Data Sources management, profile assignment, and scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Provider- and language-specific profiles after verifying capabilities.
- Metrics query API and dashboards over runs.
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, live updates, deployment topology.

### Known limitations

- The Integrations view is read-only: no editing, assignment, or connectivity check.
- Capabilities are whatever the profile file declares; only `generic-otlp` exists today.
- The console still refreshes on demand; no polling or live updates.
- Counters are in-memory and reset on restart; rows persist in SQLite.
- No TLS, Collector, durable queue, metrics UI, management UI, or workflow graph.
- Prompts, responses, tool inputs, and tool outputs are not stored or accepted.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm build`: passed.
- `pnpm lint`: passed (6 files).
- `pnpm lint:css`: passed.
- `pnpm test --run`: passed, 9 files / 46 tests.
- Server checks unchanged from the profile catalog branch; no server code changed here.
- Not run: manual browser smoke of the new view.

## 6. Git Status

- **Branch:** `feat/console/integrations-view` (tracking `origin/main`, `0ed2d7e`).
- **Changed:** `src/App.vue`, `src/api.ts`, `src/types.ts`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `server/README.md`, `memory.md`, `HANDOFF.md`.
- **Created:** none.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`feat(console): show versioned integration profiles`

Then pick the next Phase 2 slice. Recommended: provider-specific profiles as data, followed by the metrics API/dashboard.
