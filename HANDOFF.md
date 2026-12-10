# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress (durable storage and normalized run push implemented).
- **Active branch:** `feat/ingestion/run-events` (from `main` `8abde71`).
- **Current task:** Review and commit the normalized run-push contract.
- **Status:** `POST /v1/runs`, idempotent run storage, migrations, tests, and contract documentation are implemented and validated. Integration profiles, metrics UI, and live updates remain planned.

## 2. Completed Work

- Merged Phase 1 HTTP/protobuf/gRPC ingestion, query API, span-tree console, and repository cleanup to `main`.
- Merged durable SQLite storage through Drizzle (`better-sqlite3`), versioned migrations, `gen_ai.*` projections, retention, and mock seeding (PR #12, `8abde71`).
- Added `POST /v1/runs` with the ingest bearer token; workspace, project, and data source remain server-bound.
- Added `server/src/runs.ts`: validates normalized pushed runs, stores optional fields or null, and rejects runs missing `runId` or timestamps.
- Made pushed runs idempotent with a partial unique index on `(workspace_id, project_id, data_source_id, run_id) WHERE source = 'push'`; re-sends update the run.
- Added migration `0001_fresh_cardiac` for `run_id`/`source`, nullable span fields, and the partial unique index. Corrected the generated backfill to derive `run_id` from the old `span_id` and set `source = 'span'`.
- Documented the contract in `docs/architecture/run-push-contract.md` and linked it from the overview, Decision 0002, and server README.
- Added 5 tests (auth, payload validation, source binding, idempotent update, partial success). Full suite: 8 files / 35 tests.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Add user-owned integration profiles as versioned data (Decision 0002).
- Add the metrics query API and dashboards over runs.

### Outstanding design work

- PostgreSQL and queueing for hosted or multi-workspace scale; SQLite is the prototype choice (ADR 0003).
- Retention UI guidance and per-workspace configuration; retention is user-configured and enforced server-side.
- Credential lifecycle (issuance, revocation, rotation) and multi-workspace provisioning.
- Refining span projection and the edge cases of `gen_ai.*` extraction.
- Metrics aggregate definitions (error rate, p95, cost estimation) and the integration-profile schema.
- Backend-to-console live-update transport.
- Deployment container and production topology.

### Known limitations

- OTLP/HTTP (JSON and protobuf), OTLP/gRPC (protobuf), and the normalized run-push HTTP contract. No transport configures TLS; the server binds `127.0.0.1` by default.
- SQLite is single-writer and local; it is not shared across instances.
- Counters (`acceptedRequests`, `acceptedSpans`, `acceptedRuns`, and so on) are in memory and reset on restart; rows persist.
- `agent_identity` and `integrations` exist as schema only; nothing populates them from telemetry.
- Pushed runs have null `span_id`, `parent_span_id`, and `operation_name`; no execution topology is inferred for them.
- Prompts, responses, tool inputs, and tool outputs are not stored or accepted.
- No Collector, durable queue, live updates, metrics UI, integration profiles, or deployment container.
- The console refreshes on demand; it does not poll or subscribe.
- `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Fastify 5 supports Node 20/22/24/26; the repo pins Node 24 because the local Node 25 is outside that matrix. `better-sqlite3` needs a prebuilt binary or toolchain for the host Node version.

## 4. Blockers and Dependencies

- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.
- No external database or provider credentials are required.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 7 files / 30 tests.
- `pnpm lint:server`: passed (20 files).
- `pnpm test --run`: passed, 8 files / 35 tests.
- `pnpm build`, `pnpm lint`, `pnpm lint:css`: passed.
- Migration upgrade check: ran `0000` on a temp database with an existing run row, applied `0001`, and confirmed `run_id = span_id` and `source = 'span'`.

## 6. Git Status

- **Branch:** `feat/ingestion/run-events`, based on `main` (`8abde71`).
- **Created:** `server/src/runs.ts`, `server/test/runs.test.ts`, `server/drizzle/0001_fresh_cardiac.sql`, `server/drizzle/meta/0001_snapshot.json`, `docs/architecture/run-push-contract.md`.
- **Modified:** `server/src/schema.ts`, `server/src/store.ts`, `server/src/app.ts`, `server/src/projections.ts`, `server/src/otlp.ts`, `README.md`, `server/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `docs/decisions/0002-integration-ownership-and-profiles.md`, `HANDOFF.md`, `memory.md`, `server/drizzle/meta/_journal.json`.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this branch with:

`feat(ingestion): add normalized run-push contract`

Then add user-owned integration profiles as versioned data (`feat/integrations/profiles`).
