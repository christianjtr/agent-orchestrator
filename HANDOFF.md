# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 ingestion foundation (merged).
- **Active branch:** `main` (clean after PR #3).
- **Current task:** Plan the query API and span-tree UI.
- **Status:** The Phase 1 receiver, in-memory store, health endpoint, and deterministic mock are merged to `main`. The UI is not connected and storage is not durable.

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

## 3. Remaining Work

### Required next steps

- Add a query API and a span-tree UI for the stored traces.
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
- No Collector, durable queue, UI integration, or deployment container.
- Fastify 5 supports Node 20/22/24/26; the repo pins Node 24 because the local Node 25 is outside that matrix.

## 4. Blockers and Dependencies

- `pnpm` installs still exit nonzero with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; Fastify was installed and tests run despite the nonzero exit.
- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.

## 5. Validation Status

Commands run on the Phase 1 branch before merge:

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 2 files / 8 tests.
- `pnpm lint:server`: passed, 8 files.
- `pnpm test --run`: passed, 3 files / 10 tests.
- `pnpm build`: passed (`vue-tsc -b` + Vite).
- End-to-end CLI: mock returned `200 {}`; health reported 3 stored spans bound to the configured source.

The merged diff matched the reviewed snapshot exactly (`e10abe4d3309`). Not run: `pnpm lint` and `pnpm lint:css` over the legacy `src/`, which remain failing on frozen legacy files.

## 6. Git Status

- **Branch:** `main`, clean, at `0208d5f`.
- **Merged:** PR #3 (`feat/ingestion/otlp-foundation`), content commit `dd3a3df`.
- **Working tree:** no modified, untracked, or staged files.
- **Review:** Phase 1 ingestion foundation is merged; this handoff update is the only pending change.

## 7. Recommended Next Action

Start the query API and span-tree UI branch. After that, add OTLP protobuf/gRPC support. Both touch server files, so they must be sequential rather than parallel.
