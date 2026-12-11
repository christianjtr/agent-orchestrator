# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `refactor/server/structure` (from `origin/main` `891030d`).
- **Current task:** Light backend structure refactor (ADR 0004), no behavior/API change.
- **Status:** Code moved into `domain/ingest/transport/storage/dev` boundaries, imports/scripts updated, ADR 0004 added, validation passing. Pending human review/commit approval.

## 2. Completed Work

- Added `server/src/domain.ts` for canonical records and shared errors (`TelemetrySource`, `StoredSpan`, `NormalizedRun`, `IngestionResult<T>`, `InvalidPayloadError`, `parseTimestamp`).
- Split ingestion: `server/src/ingest/otlp.ts`, `ingest/otlp-protobuf.ts`, `ingest/run-push.ts`. Normalizers return `{ records, rejected }`; run push no longer imports Drizzle row types.
- Split HTTP transport: `server/src/transport/http/{context,health,traces,runs}.ts`; `app.ts` now only builds Fastify and registers routes.
- Moved gRPC adapter to `server/src/transport/grpc.ts`; moved persistence to `server/src/storage/{db,schema,store,projections}.ts`; moved mock/seed to `server/src/dev/`.
- Updated `drizzle.config.ts` schema path and package scripts (`server:mock`, `server:seed`).
- Updated server tests for new import paths and the `IngestionResult.records` shape.
- Added ADR 0004 and linked it in `docs/adr/README.md`; updated `server/README.md` structure/conventions.

## 3. Remaining Work

### Required next steps

- Review and commit this refactor branch.
- Then continue Phase 2: user-owned integration profiles as versioned data (`feat/integrations/profiles`).

### Outstanding design work

- Metrics query API and dashboards over runs.
- Integration-profile schema and Data Sources management (Decision 0002).
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, credential lifecycle, live updates, deployment topology.

### Known limitations

- No behavior change intended; this is structure/convention only.
- Counters are in-memory and reset on restart; rows persist in SQLite.
- No TLS, Collector, durable queue, metrics UI, integration profiles, or live updates.
- Prompts, responses, tool inputs, and tool outputs are not stored or accepted.

## 4. Blockers and Dependencies

- None for this refactor. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (26 files).
- `pnpm server:test`: passed, 7 files / 30 tests.
- `pnpm test --run`: passed, 8 files / 35 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- Not run: manual server smoke (covered by route/gRPC/storage tests).

## 6. Git Status

- **Branch:** `refactor/server/structure` (tracking `origin/main`, `891030d`).
- **Changed:** `drizzle.config.ts`, `package.json`, `server/src/app.ts`, `server/src/index.ts`, server tests, moved server modules, `server/README.md`, `docs/adr/README.md`, `memory.md`, `HANDOFF.md`.
- **Created:** `server/src/domain.ts`, `server/src/transport/http/*`, `docs/adr/0004-server-module-boundaries.md`.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`refactor(server): organize backend by domain, ingest, transport, and storage`

Then start `feat/integrations/profiles`.
