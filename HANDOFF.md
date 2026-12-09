# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 OTLP/HTTP protobuf ingestion.
- **Active branch:** `feat/ingestion/protobuf-http` (stacked on `feat/query/span-tree-ui`).
- **Current task:** Review and commit OTLP/HTTP protobuf support.
- **Status:** `POST /v1/traces` accepts JSON and `application/x-protobuf`; both feed the same normalizer and store. gRPC and durable storage are still pending.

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

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Add the OTLP gRPC transport.
- Replace in-memory storage with a durable engine.

### Outstanding design work

- Durable storage engine (PostgreSQL leading candidate), retention, and queue decision.
- Credential lifecycle (issuance, revocation, rotation) and multi-workspace provisioning.
- Exact normalized span projection and mapping/reprocessing behavior.
- Backend-to-console live-update transport.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.

### Known limitations

- OTLP/HTTP JSON and protobuf; the gRPC transport (port 4317) is not accepted.
- In-memory store: data is lost on restart and capped by `AO_MAX_SPANS`.
- No Collector, durable queue, live updates, or deployment container.
- The console refreshes on demand; it does not poll or subscribe.
- `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Fastify 5 supports Node 20/22/24/26; the repo pins Node 24 because the local Node 25 is outside that matrix.

## 4. Blockers and Dependencies

- `pnpm` installs still exit nonzero with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; Fastify was installed and tests run despite the nonzero exit.
- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.

## 5. Validation Status

Commands run on this branch:

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 4 files / 17 tests.
- `pnpm lint:server`: passed, 11 files.
- `pnpm test --run`: passed, 5 files / 22 tests.
- End-to-end: encoded the deterministic mock as protobuf, posted it with `application/x-protobuf`, and read the three spans back through `GET /v1/traces` with attributes intact.

## 6. Git Status

- **Branch:** `feat/ingestion/protobuf-http`, stacked on `feat/query/span-tree-ui` (`1fa557e`), which is stacked on `docs/handoff/phase-1-merged` (`02d6eb0`) and `main` (`0208d5f`).
- **Created:** `server/src/otlp-protobuf.ts`, `server/test/protobuf.test.ts`.
- **Modified:** `server/src/app.ts`, `server/test/ingestion.test.ts`, `package.json`, `pnpm-lock.yaml`, `server/README.md`, `README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, this handoff.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this branch, then merge the stacked branches in order. After that, add the OTLP gRPC transport or start durable storage; both touch server files, so keep them sequential.
