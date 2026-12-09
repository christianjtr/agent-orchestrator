# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 trace console.
- **Active branch:** `feat/query/span-tree-ui` (stacked on `docs/handoff/phase-1-merged`).
- **Current task:** Review and commit the query API and span-tree console.
- **Status:** `GET /v1/traces` and a minimal Vue console now replace the legacy `src/`. The console lists traces and renders a span tree with attributes. Storage is still in-memory.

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
- Updated README, server README, architecture overview, roadmap, and handoff.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Add OTLP protobuf/gRPC support.
- Replace in-memory storage with a durable engine.

### Outstanding design work

- Durable storage engine (PostgreSQL leading candidate), retention, and queue decision.
- Credential lifecycle (issuance, revocation, rotation) and multi-workspace provisioning.
- Exact normalized span projection and mapping/reprocessing behavior.
- Backend-to-console live-update transport.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.

### Known limitations

- OTLP/HTTP JSON only; protobuf and gRPC are rejected.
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
- `pnpm server:test`: passed, 3 files / 13 tests.
- `pnpm lint:server`: passed, 9 files.
- `pnpm test --run`: passed, 4 files / 18 tests.
- `pnpm build`: passed (`vue-tsc -b` + Vite).
- `pnpm lint`: passed over the new `src/`.
- `pnpm lint:css`: passed over `src/styles.css`.
- End-to-end CLI: mock returned `200 {}`; `GET /v1/traces` returned one trace with the three deterministic spans; the same response came through the Vite proxy; the dev server served the console HTML.

## 6. Git Status

- **Branch:** `feat/query/span-tree-ui`, stacked on `docs/handoff/phase-1-merged` (`02d6eb0`), which is stacked on `main` (`0208d5f`).
- **Created:** `src/api.ts`, `src/tree.ts`, `src/types.ts`, `src/App.vue`, `src/main.ts`, `src/styles.css`, `src/__tests__/tree.test.ts`, `server/test/query.test.ts`.
- **Deleted:** the legacy `src/` tree (recoverable at tag `v0.1.0-demo`).
- **Modified:** `server/src/{app,config,store,otlp}.ts`, `server/test/ingestion.test.ts`, `server/README.md`, `vite.config.ts`, `tsconfig.app.json`, `package.json`, `README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, this handoff.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this branch, then merge the stacked branches in order. After that, add OTLP protobuf/gRPC support. Both remaining branches touch server files, so keep them sequential.
