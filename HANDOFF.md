# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `refactor/server/zod-validation` (from `origin/main` `4da32cd`).
- **Current task:** Validate ingestion payloads with Zod and replace hardcoded HTTP status codes (ADR 0005).
- **Status:** Implementation and validation complete. Pending human review/commit approval.

## 2. Completed Work

- Added `zod@^4.6.7` and `http-status-codes@^2.3.0` as server runtime dependencies.
- Kept `server/src/domain.ts` provider-agnostic: canonical records/errors only. Renamed `StoredSpan` to `NormalizedSpan` and `OtlpAttribute*` to `TelemetryAttribute*`; moved OTLP wire types into `ingest/otlp.ts`.
- Added `server/src/ingest/validation.ts` with the shared timestamp schema, optional-field transforms (`null` on missing/invalid), opaque attribute handling, and `ZodError` -> `InvalidPayloadError` mapping.
- Rewrote OTLP envelope/span validation and run-push validation with Zod `safeParse`; envelope errors still return `400`/`INVALID_ARGUMENT`, invalid entries still count as partial success.
- Replaced numeric HTTP status codes with `StatusCodes` in HTTP adapters, the mock client, and HTTP tests.
- Added 5 tests: non-object run body, invalid optional run fields, nullish OTLP arrays, non-array OTLP arrays, raw attribute preservation.
- Added ADR 0005 and linked it in `docs/adr/README.md`; updated `server/README.md`, `docs/architecture/overview.md`, and `memory.md`.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Then continue Phase 2: user-owned integration profiles as versioned data (`feat/integrations/profiles`).

### Outstanding design work

- Metrics query API and dashboards over runs.
- Integration-profile schema and Data Sources management (Decision 0002).
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, credential lifecycle, live updates, deployment topology.

### Known limitations

- Optional run fields that are invalid are stored as `null`; required fields reject only that run.
- Error `message` text changed for some `400` responses; codes and statuses did not.
- Attributes are validated only as arrays; raw entries are preserved without deep validation.
- Counters are in-memory and reset on restart; rows persist in SQLite.
- No TLS, Collector, durable queue, metrics UI, integration profiles, or live updates.
- Prompts, responses, tool inputs, and tool outputs are not stored or accepted.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (27 files).
- `pnpm server:test`: passed, 7 files / 35 tests.
- `pnpm test --run`: passed, 8 files / 40 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- Not run: manual server smoke (covered by route/gRPC/storage tests).

## 6. Git Status

- **Branch:** `refactor/server/zod-validation` (tracking `origin/main`, `4da32cd`).
- **Changed:** `package.json`, `pnpm-lock.yaml`, `server/src/{domain.ts,dev/mock.ts,ingest/otlp.ts,ingest/otlp-protobuf.ts,ingest/run-push.ts,storage/projections.ts,storage/store.ts,transport/http/runs.ts,transport/http/traces.ts}`, server tests, `docs/adr/README.md`, `docs/architecture/overview.md`, `server/README.md`, `memory.md`, `HANDOFF.md`.
- **Created:** `server/src/ingest/validation.ts`, `docs/adr/0005-zod-validation.md`.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`refactor(server): validate payloads with zod and named status codes`

Then start `feat/integrations/profiles`.
