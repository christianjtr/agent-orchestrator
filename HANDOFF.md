# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress (durable storage implemented).
- **Active branch:** `feat/storage/sqlite-durable` (from `main` `e471a90`).
- **Current task:** Review and commit durable SQLite storage with Drizzle.
- **Status:** SQLite storage, migrations, `gen_ai.*` run/tool projections, configurable retention, and mock seeding are implemented and validated. The normalized run-push contract, integration profiles, metrics UI, and live updates remain planned.

## 2. Completed Work

- Merged Phase 1 HTTP/protobuf/gRPC ingestion, query API, span-tree console, and repository cleanup to `main`.
- Documented Phase 2 in ADR 0003 and Decision 0002 (PR #11, `e471a90`).
- Replaced the in-memory store with SQLite through Drizzle.
- Accepted ADR 0003 and recorded the driver change: Drizzle's stable release has no `node:sqlite` driver, so the implementation uses `better-sqlite3`; the schema is driver-portable.
- Added `server/src/schema.ts` with `spans`, `runs`, `tool_calls`, `agent_identity`, and `integrations`.
- Added versioned SQL migrations in `server/drizzle/` and apply them at startup (`server/src/db.ts`).
- Preserved the store/query API (`add`, `spans`, `storedSpans`, `traces`, counters) over SQLite.
- Added `server/src/projections.ts`: `invoke_agent` spans become runs (agent, model, token usage, status, timing) and `execute_tool` spans become tool calls. Missing attributes stay null.
- Added user-configured retention (`AO_RETENTION_DAYS`, default 7), enforced at startup and hourly, plus the existing `AO_MAX_SPANS` cap for spans and projections.
- Added `pnpm server:seed`, which reuses `buildTracePayload` to populate the database without a running server.
- Added `pnpm db:generate` and `drizzle.config.ts`.
- Added persistence, projection, and retention tests. Full suite: 7 files / 30 tests.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Add the normalized run-push contract (`POST /v1/runs`) and map pushed runs into the existing `runs` table.
- Add user-owned integration profiles as versioned data (Decision 0002).
- Add the metrics query API and dashboards over runs.

### Outstanding design work

- PostgreSQL and queueing for hosted or multi-workspace scale; SQLite is the prototype choice (ADR 0003).
- Retention UI guidance and per-workspace configuration; retention is user-configured and enforced server-side.
- Credential lifecycle (issuance, revocation, rotation) and multi-workspace provisioning.
- Refining the span projection beyond `invoke_agent`/`execute_tool` and the edge cases of `gen_ai.*` extraction.
- Metrics aggregate definitions (error rate, p95, cost estimation) and the integration-profile schema.
- Backend-to-console live-update transport.
- Deployment container and production topology.

### Known limitations

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf). Neither transport configures TLS; both bind `127.0.0.1` by default.
- SQLite is single-writer and local; it is not shared across instances.
- Counters (`acceptedRequests`, `acceptedSpans`, and so on) are in memory and reset on restart; spans, runs, and tool calls persist.
- `agent_identity` and `integrations` exist as schema only; nothing populates them from telemetry.
- Prompts, responses, tool inputs, and tool outputs are not stored by default.
- No Collector, durable queue, live updates, metrics UI, run-push contract, integration profiles, or deployment container.
- The console refreshes on demand; it does not poll or subscribe.
- `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Fastify 5 supports Node 20/22/24/26; the repo pins Node 24 because the local Node 25 is outside that matrix. `better-sqlite3` needs a prebuilt binary or toolchain for the host Node version.

## 4. Blockers and Dependencies

- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.
- No external database or provider credentials are required.

## 5. Validation Status

- `pnpm install --frozen-lockfile`: passed.
- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 6 files / 25 tests.
- `pnpm lint:server`: passed (19 files).
- `pnpm test --run`: passed, 7 files / 30 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- Seed: `pnpm server:seed` stored 3 spans, 2 runs, and 1 tool call.
- End-to-end: mock ingest returned `200 {}`, the temp database held 3 spans, and the trace survived a server restart while counters reset.

## 6. Git Status

- **Branch:** `feat/storage/sqlite-durable`, based on `main` (`e471a90`).
- **Created:** `drizzle.config.ts`, `server/src/db.ts`, `server/src/schema.ts`, `server/src/projections.ts`, `server/src/seed.ts`, `server/drizzle/`, `server/test/storage.test.ts`.
- **Modified:** `package.json`, `pnpm-lock.yaml`, `server/src/store.ts`, `server/src/config.ts`, `server/src/app.ts`, `server/src/index.ts`, `server/src/mock.ts`, five existing server test configs, `README.md`, `server/README.md`, `docs/adr/0003-sqlite-durable-storage.md`, `docs/adr/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `HANDOFF.md`, `memory.md`.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this branch with:

`feat(storage): add durable SQLite storage with Drizzle`

Then start the normalized run-push contract branch (`feat/ingestion/run-events`) and map pushed runs into the existing `runs` table.
