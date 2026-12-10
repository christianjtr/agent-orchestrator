# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 trace ingestion complete over HTTP and gRPC.
- **Active branch:** `feat/ingestion/grpc-otlp` (from `main` `3cbc724`).
- **Current task:** Review and commit the OTLP/gRPC transport.
- **Status:** `main` contains the HTTP receiver, query API, span-tree console, protobuf, and repository cleanup. This branch adds the OTLP/gRPC receiver; durable storage and live updates remain pending.

## 2. Completed Work

- Merged the bootstrap docs and Phase 1 decisions to `main` (PR #1 and PR #2).
- Accepted ADR 0001 (OTLP/HTTP traces first; app receives directly in Phase 1) and ADR 0002 (Node.js + TypeScript, in-memory storage, single-workspace tenancy-ready).
- Added `server/` with Fastify 5, Node 24 pin, and TypeScript type checking.
- Added `POST /v1/traces` for OTLP/HTTP JSON with bearer-token auth and server-side workspace/project/data-source binding.
- Added minimal span validation/normalization that preserves source IDs, resource attributes, and span attributes; invalid spans are skipped and reported as partial success.
- Added a capped in-memory store and `GET /health` counters.
- Added a deterministic mock that posts through the same authenticated receiver.
- Added 8 server tests covering auth, tenant binding, structural rejection, partial success, the span cap, determinism, and an end-to-end mock roundtrip.
- Merged the Phase 1 receiver, mock, tests, and documentation to `main` (PR #3, content commit `dd3a3df`).
- Added `GET /v1/traces`, grouping stored spans by trace (newest first, bounded by `?limit=`), with an optional `AO_QUERY_TOKEN` guard.
- Replaced the legacy `src/` with a minimal Vue console: trace list, span tree built from `parentSpanId` with cycle protection, status, timing, and span attributes.
- Added Vite dev proxy for `/v1` and `/health`; the console reads the receiver through it.
- Added 5 console tests and 5 server tests for the query API and timestamp validation; 18 tests total.
- Added OTLP/HTTP protobuf ingestion (`application/x-protobuf`) with a vendored OTLP trace schema subset decoded via `protobufjs`.
- Decoded protobuf requests reuse the JSON normalizer, so source binding, validation, partial success, and the span cap behave identically.
- Added an encoder and 4 protobuf server tests; 22 tests total.
- Updated README, server README, architecture overview, roadmap, and handoff.
- Merged PR #4 (`cf58633`, handoff docs), PR #5 (`3c4171d`, query API + console), and PR #6 (`67c30ca`, protobuf) in order.
- Verified `main`'s tree equals the reviewed `8af0d45` tree (`bb35f9f4b9f0`) and re-ran the full validation suite on `main`.
- Merged PR #7 (`c250925`, Phase 1 handoff) and PR #8 (`551022b`, legacy challenge/demo assets removal).
- Removed the legacy Docker block (`Dockerfile`, `docker-compose.yml`, `docker:build`, `.env.development`).
- Removed unused direct dependencies `@ngneat/falso`, `lodash`, and `@types/lodash`.
- Added `pnpm-workspace.yaml` with `allowBuilds` for `esbuild`; installs now exit 0.
- Added OTLP/gRPC `TraceService/Export` (`@grpc/grpc-js`) on `AO_HOST:AO_GRPC_PORT` (default `127.0.0.1:4317`).
- The gRPC handler reuses the vendored protobuf schema, normalizer, store, and counters; it reads the bearer token from the `authorization` metadata.
- gRPC status mapping: `UNAUTHENTICATED` for a missing/wrong token, `INVALID_ARGUMENT` for a malformed payload, and `partialSuccess` for invalid spans.
- Added 5 gRPC tests; 27 tests total.
- Extracted the constant-time bearer check to `server/src/auth.ts` so HTTP and gRPC share it.

## 3. Remaining Work

### Required next steps

- Replace in-memory storage with a durable engine.

### Outstanding design work

- Durable storage engine (PostgreSQL leading candidate), retention, and queue decision.
- Credential lifecycle (issuance, revocation, rotation) and multi-workspace provisioning.
- Exact normalized span projection and mapping/reprocessing behavior.
- Backend-to-console live-update transport.
- Deployment container and production topology.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.

### Known limitations

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf). Neither transport configures TLS; both bind `127.0.0.1` by default.
- In-memory store: data is lost on restart and capped by `AO_MAX_SPANS`.
- No Collector, durable queue, live updates, or deployment container.
- The console refreshes on demand; it does not poll or subscribe.
- `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Fastify 5 supports Node 20/22/24/26; the repo pins Node 24 because the local Node 25 is outside that matrix.

## 4. Blockers and Dependencies

- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.

## 5. Validation Status

Commands run on this branch:

- `pnpm install --frozen-lockfile`: passed (exit 0; `allowBuilds` permits `esbuild` and denies the `protobufjs@7` postinstall check).
- `pnpm test --run`: passed, 6 files / 27 tests.
- `pnpm build`: passed.
- `pnpm lint`: passed (6 files).
- `pnpm lint:css`: passed.
- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (14 files).

## 6. Git Status

- **Branch:** `feat/ingestion/grpc-otlp`, based on `main` (`3cbc724`).
- **Created:** `server/src/auth.ts`, `server/src/grpc.ts`, `server/test/grpc.test.ts`.
- **Modified:** `server/src/app.ts`, `server/src/config.ts`, `server/src/index.ts`, `server/src/otlp-protobuf.ts`, `server/test/*.test.ts`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `README.md`, `server/README.md`, `HANDOFF.md`, `memory.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit the OTLP/gRPC transport, then replace in-memory storage with a durable engine (ADR required). The deterministic mock still posts over HTTP; it can exercise gRPC later if needed.
