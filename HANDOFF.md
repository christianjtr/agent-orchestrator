# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 ingestion foundation.
- **Active branch:** `feat/ingestion/otlp-foundation`.
- **Current task:** Implement the first authenticated OTLP/HTTP trace receiver and deterministic mock.
- **Status:** Receiver, in-memory store, health endpoint, and deterministic mock are implemented under `server/` with passing tests. The UI is not connected and storage is not durable.

## 2. Completed Work

- Merged the bootstrap docs and Phase 1 decisions to `main` (PR #1 and PR #2).
- Accepted ADR 0001 (OTLP/HTTP traces first; app receives directly in Phase 1) and ADR 0002 (Node.js + TypeScript, in-memory storage, single-workspace tenancy-ready).
- Added `server/` with Fastify 5, Node 24 pin, and TypeScript type checking.
- Added `POST /v1/traces` for OTLP/HTTP JSON with bearer-token auth and server-side workspace/project/data-source binding.
- Added minimal span validation/normalization that preserves source IDs, resource attributes, and span attributes; invalid spans are skipped and reported as partial success.
- Added a capped in-memory store and `GET /health` counters.
- Added a deterministic mock that posts through the same authenticated receiver.
- Added 8 server tests covering auth, tenant binding, structural rejection, partial success, the span cap, determinism, and an end-to-end mock roundtrip.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Expose stored traces to the console and render a span tree.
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
- The branch is not committed or pushed.
- Ingestion credentials currently come from `AO_INGEST_TOKEN`; multi-source credential lookup is not implemented.

## 5. Validation Status

Commands actually run on this branch:

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 2 files / 8 tests.
- `pnpm lint:server`: passed, 8 files.
- `pnpm test --run`: passed, 3 files / 10 tests.
- `pnpm build`: passed (`vue-tsc -b` + Vite).
- End-to-end CLI: mock returned `200 {}`; health reported 3 stored spans bound to the configured source.

Not run: `pnpm lint` and `pnpm lint:css` over the legacy `src/`, which remain failing on frozen legacy files.

## 6. Git Status

- **Branch:** `feat/ingestion/otlp-foundation`, created from `main` at `114680c`.
- **Created:** `.nvmrc`, `server/` (README, tsconfig, 6 source files, 2 test files).
- **Modified:** `package.json`, `pnpm-lock.yaml`, `biome.json`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `memory.md`, this handoff.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this branch. Then either add the query API plus span-tree UI, or add protobuf support, depending on whether the next demo priority is visibility or external SDK compatibility.
