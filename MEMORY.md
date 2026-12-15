# Project Memory

## Product and scope

Agent Orchestrator is a visual, provider-agnostic observability console for multi-agent systems. It ingests user-exported telemetry and helps inspect agents, traces, handoffs, failures, and resource use. It is not an agent runtime or orchestration framework.

Integration support should primarily be self-service instrumentation/configuration profiles over OpenTelemetry/OTLP and OpenInference, not one maintained backend adapter per framework. A deterministic mock must work without external providers and use the same ingestion path.

## Current milestone

**Phase 1 complete; Phase 2 in progress.** The legacy demo is frozen at tag `v0.1.0-demo`. Decisions (OTLP/HTTP direct receiver, Node.js + TypeScript backend, SQLite durable storage, single-workspace tenancy-ready posture) are accepted in ADR 0001, ADR 0002, and ADR 0003. Phase 1 includes a receiver accepting OTLP/HTTP JSON and protobuf and OTLP/gRPC protobuf, query API, health endpoint, deterministic mock, and a minimal Vue trace console that replaces the legacy `src/`. Phase 2 implements SQLite storage through Drizzle (`better-sqlite3`), versioned migrations, ingestion-time `runs`/`tool_calls` projections from `gen_ai.*`, the normalized run-push contract, user-configured retention, mock seeding, a validated versioned integration-profile catalog, and a run metrics API/dashboard with optional estimated cost (ADR 0003, ADR 0006, Decisions 0003–0004). User-owned integration profiles are data and shown in a read-only console view; generic, Claude Agent SDK, OpenAI Agents SDK, and LangGraph profiles exist with conservative capabilities. Trends/time windows, profile assignment, language splits, and management UI remain planned.

## Architecture

External runtime or mock → OTLP/HTTP or OTLP/gRPC receiver (Node.js + TypeScript app in Phase 1; OpenTelemetry Collector as the later edge) → validation, tenant binding, mapping and normalization → source-preserving storage and projections → query API / live updates → Vue console.

Phase 1 established in-memory storage bound to a server-side `workspace_id`/`project_id`. Phase 2 uses SQLite through Drizzle (`better-sqlite3`): migrations in `server/drizzle/`, store in `server/src/storage/` (`db`, `schema`, `store`, `projections`), and `gen_ai.*` projections for runs (`invoke_agent`) and tool calls (`execute_tool`). `POST /v1/runs` accepts normalized runs from sources that cannot emit OTLP; `server/src/ingest/run-push.ts` validates them and storage upserts by `(workspace, project, data source, run_id)` where `source = 'push'` (see `docs/architecture/run-push-contract.md`). Retention uses `AO_RETENTION_DAYS` (default 7) plus `AO_MAX_SPANS`. Backend modules follow ADR 0004: `domain.ts` (canonical records/errors), `ingest/` (normalizers/codecs), `transport/http|grpc` (adapters), `storage/` (SQLite/Drizzle), `dev/` (mock/seed). Integration profiles are versioned JSON data in `config/integration-profiles.json`, validated at startup and served read-only at `GET /v1/integrations/profiles` (ADR 0006); they are guidance, not connector code. `GET /v1/runs/metrics` aggregates retained runs and tool calls by agent, model, and tool; errors are status code `2`, tokens sum reported values, and estimated cost is calculated only from user-owned pricing (`config/pricing.json` / `AO_PRICING_PATH`, Decision 0004). `GET /v1/traces` and `/health` are unchanged; counters reset on restart while rows persist. Collector, PostgreSQL/queueing, trends/time windows, profile assignment, language splits, management UI, and live updates remain deferred. See `docs/architecture/overview.md` and ADRs 0001-0006.

## Legacy modules

- `src/App.vue`, `src/layout/`, `src/styles/`: single-page demo shell and styling.
- `src/components/`: agent cards, status board, log panel, and demo controls.
- `src/composables/useAgentData.ts`, `src/services/agentFeedService.ts`: local simulated state and updates.
- `src/infrastructure/websocket/mockWebSocket.ts`: timer-based mock transport, not a real WebSocket or OTLP receiver.
- `src/generators/agentGenerators.ts`, `src/types/`: random demo data and minimal `Agent`/`LogEntry` types.
- `src/composables/__tests__/useLogFiltering.test.ts`: the only test found during the initial assessment.

Reference only: v2 replaces `src/` wholesale, so legacy findings are not being fixed. Do not copy the unsafe patterns found in the audit (user-regex filtering, `v-html` on telemetry, non-keyboard controls).

## Technology and decisions

- Existing frontend: Vue 3, TypeScript, Vite, Tailwind CSS, Vitest, Biome, and Stylelint.
- Backend runtime (Phase 1): Node.js + TypeScript with Fastify 5, sharing pnpm/Vitest/Biome (ADR 0002). Node is pinned to 24 LTS via `.nvmrc`; Fastify 5 supports Node 20/22/24/26.
- Product scope is recorded in `docs/decisions/0001-product-scope.md`.
- OTLP/HTTP trace ingestion is **Accepted** (ADR 0001), received by the app in Phase 1. Storage is **SQLite + Drizzle over `better-sqlite3`** with user-configured retention (ADR 0003, Accepted). PostgreSQL and queueing remain open for hosted/multi-workspace scale.
- Provider integration is **user-owned** (Decision 0002, Accepted): no per-provider backend adapters or pull connectors; ingestion goes through OTLP, a documented normalized run-push contract, or versioned integration-profile data.
- Ingestion payloads are validated with Zod 4 in `server/src/ingest/validation.ts` (ADR 0005, Accepted). `domain.ts` stays provider-agnostic (`NormalizedSpan`, `TelemetryAttribute*`); OTLP wire types live in `ingest/otlp.ts`. HTTP adapters and tests use `StatusCodes` from `http-status-codes` instead of numeric literals.
- Runtime capabilities differ by language and SDK version. Claude Agent SDK traces are documented as beta; OpenAI Agents SDK and LangGraph require an application-owned OTLP exporter, so their profiles stay `unverified` until tested end to end.
- Agent presentation metadata (role, avatar, color, overrides) must remain separate from raw telemetry.

## Commands

Legacy frontend scripts:

- `pnpm dev`
- `pnpm build`
- `pnpm test`
- `pnpm lint`
- `pnpm lint:css`
- `pnpm check`

Phase 1 server scripts:

- `pnpm server:start` — run the receiver from TypeScript on Node 24.
- `pnpm server:dev` — watch mode.
- `pnpm server:mock` — send the deterministic mock through the receiver.
- `pnpm server:seed` — seed the SQLite database from the deterministic mock.
- `pnpm db:generate` — generate a Drizzle migration after a schema change.
- `pnpm server:test` — server tests.
- `pnpm server:typecheck` — `tsc --noEmit`.
- `pnpm lint:server` — Biome over `server/`.

Installs exit cleanly: `allowBuilds` in `pnpm-workspace.yaml` permits the `esbuild` build script.

## Validation

### Legacy baseline (frozen; not re-run)

- `pnpm install --frozen-lockfile`: exit 1 with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; the lockfile stayed unchanged and dependencies were linked. Resolved on 2026-12-10 via `allowBuilds` in `pnpm-workspace.yaml`.
- `pnpm test --run`: passed, 1 file / 2 tests.
- `pnpm build`: passed, including `vue-tsc -b` and Vite production build.
- `pnpm lint`: failed; Biome reported an internal parser panic in `src/components/AgentStatusBoard.vue`, alongside diagnostics in legacy source.
- `pnpm lint:css`: failed with 37 existing style errors across `src/styles/_theme.css`, `_variables.css`, and `style.css`.

### Phase 1 server (2026-12-09)

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 2 files / 8 tests.
- `pnpm lint:server`: passed (8 files).
- `pnpm test --run`: passed, 3 files / 10 tests (legacy + server).
- `pnpm build`: passed.
- End-to-end CLI: server started, mock returned `200 {}`, health reported 3 stored spans bound to the configured source.

### Phase 1 trace console (2026-12-09)

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 3 files / 13 tests.
- `pnpm lint:server`: passed (9 files).
- `pnpm test --run`: passed, 4 files / 18 tests.
- `pnpm build`: passed.
- `pnpm lint`: passed over the new `src/`.
- `pnpm lint:css`: passed over `src/styles.css`.
- End-to-end: mock ingested 3 spans; `GET /v1/traces` returned them grouped and ordered; the same response came through the Vite dev proxy.

### Phase 1 protobuf ingestion (2026-12-09)

- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 4 files / 17 tests.
- `pnpm lint:server`: passed (11 files).
- `pnpm test --run`: passed, 5 files / 22 tests.
- End-to-end: the deterministic mock encoded as protobuf returned `200 {}` and the three spans came back through `GET /v1/traces` with attributes intact.

### Repository hygiene (2026-12-10)

- `pnpm install` and `pnpm install --frozen-lockfile`: exit 0 with `allowBuilds` for `esbuild`.
- Removed unused direct dependencies: `@ngneat/falso`, `lodash`, `@types/lodash`.
- Removed the legacy Docker block (`Dockerfile`, `docker-compose.yml`, `docker:build`, `.env.development`); no deployment container is defined.

### Phase 1 gRPC transport (2026-12-10)

- Added OTLP/gRPC `TraceService/Export` on `AO_HOST:AO_GRPC_PORT` (default `127.0.0.1:4317`) with `@grpc/grpc-js`, reusing the vendored protobuf schema, normalizer, store, and counters.
- Bearer token is read from the `authorization` metadata; wrong/missing tokens return `UNAUTHENTICATED`, malformed protobuf returns `INVALID_ARGUMENT`, invalid spans return `partialSuccess`.
- Added 5 gRPC tests (server-side binding, partial success, auth, malformed payload, shared store with the HTTP query API); 27 tests total.
- `pnpm-workspace.yaml` also sets `allowBuilds: protobufjs: false` for the transitive `protobufjs@7` postinstall warning check.

### Phase 2 durable storage (2026-12-10)

- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm server:typecheck`: passed.
- `pnpm server:test`: passed, 6 files / 25 tests (new persistence, projection, and retention tests).
- `pnpm lint:server`: passed (19 files).
- `pnpm test --run`: passed, 7 files / 30 tests.
- `pnpm build`, `pnpm lint`, `pnpm lint:css`: passed.
- End-to-end: started the server on a temp database, ingested the mock over HTTP (`200 {}`), confirmed 3 spans on disk, restarted the server, and confirmed the trace survived while in-memory counters reset.
- `pnpm server:seed` on a temp database stored 3 spans, 2 runs, and 1 tool call.

### Phase 2 normalized run push (2026-12-10)

- `POST /v1/runs` accepts normalized runs with the ingest bearer token; workspace/project/data source stay server-bound.
- Added migration `0001_fresh_cardiac`: `run_id`/`source` columns, nullable span fields, and a partial unique index for pushed runs. The generated backfill was corrected to derive `run_id` from the old `span_id` and set `source = 'span'`.
- Re-sending a `runId` updates the pushed run instead of duplicating it; OTLP-derived runs are unaffected.
- Added 5 tests (auth, payload validation, source binding, idempotent update, partial success). Full suite: 8 files / 35 tests.

### Phase 2 Zod validation (2026-12-11)

- Added `zod@^4.6.7` and `http-status-codes@^2.3.0` as server runtime dependencies (ADR 0005).
- Moved OTLP wire types into `ingest/otlp.ts`; `domain.ts` now holds only canonical records, errors, and `IngestionResult`. Renamed `StoredSpan` to `NormalizedSpan` and `OtlpAttribute*` to `TelemetryAttribute*`.
- Added `ingest/validation.ts` with the shared timestamp schema and optional-field transforms. `safeParse` runs per run/span, preserving partial-success behavior; attributes stay opaque.
- HTTP adapters, the mock client, and HTTP tests use `StatusCodes` instead of numeric literals.
- Added 5 tests (non-object run body, invalid optional run fields, nullish OTLP arrays, non-array OTLP arrays, raw attribute preservation). Full suite: 8 files / 40 tests.
- `pnpm server:typecheck`, `pnpm lint:server`, `pnpm server:test`, `pnpm test --run`, `pnpm build`, `pnpm lint`, `pnpm lint:css`, and `pnpm install --frozen-lockfile`: passed.

### Phase 2 integration profile catalog (2026-12-11)

- Added `config/integration-profiles.json` with the `generic-otlp` profile: OTLP/HTTP and gRPC traces supported, metrics/logs unsupported, setup steps, `gen_ai.*` mapping suggestions, and limitations (ADR 0006).
- Added `server/src/integrations/profiles.ts`: Zod-validated catalog loader, duplicate `id@version` rejection, and `AO_INTEGRATION_PROFILES_PATH` override.
- Added read-only `GET /v1/integrations/profiles` with the same auth posture as the query API.
- Added 6 tests (default catalog, file loading, invalid capability, duplicate versions, catalog endpoint, auth). Full suite: 8 files / 41 tests.
- `pnpm server:typecheck`, `pnpm lint:server`, and `pnpm server:test`: passed.

### Phase 2 integrations console view (2026-12-11)

- Added `fetchIntegrationProfiles` and profile types to `src/`; `App.vue` now has Traces/Integrations tabs.
- The Integrations view lists name/version, signal capabilities, setup steps, mapping suggestions, and limitations. It is read-only; no editing or assignment.
- `pnpm build`, `pnpm lint`, `pnpm lint:css`, and `pnpm test --run` (9 files / 46 tests): passed.

### Phase 2 provider integration profiles (2026-12-11)

- Added `claude-agent-sdk` (traces `beta`; requires `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1`), `openai-agents-sdk` (traces `unverified`; requires an application-owned exporter), and `langgraph` (traces `unverified`; docs describe LangSmith, not OTLP) to `config/integration-profiles.json`.
- Provider profiles carry empty mapping suggestions because their spans do not use `gen_ai.*`; limitations state that traces are stored but runs/tool calls are not projected.
- Added one test asserting the default catalog's conservative capability per profile. Server suite: 8 files / 42 tests.
- `pnpm server:typecheck`, `pnpm lint:server`, and `pnpm server:test`: passed.

### Phase 2 run metrics API and dashboard (2026-12-11)

- Added `TraceStore.metrics()` with SQLite group-by aggregates over `runs` and `tool_calls`: totals, agents, models, and tools.
- Added `GET /v1/runs/metrics` with the query API auth posture. Errors are status code `2`; tokens sum reported values; unknown groups use a null key and sort last (Decision 0003).
- Added a Metrics tab with summary cards and agent/model/tool tables. Cost was initially not calculated (Decision 0003).
- Added 5 tests (empty, aggregates, error counting/order, null grouping, auth). Server suite: 9 files / 47 tests; full suite: 10 files / 52 tests.
- `pnpm server:typecheck`, `pnpm lint:server`, `pnpm server:test`, `pnpm test --run`, `pnpm build`, `pnpm lint`, `pnpm lint:css`, and `pnpm install --frozen-lockfile`: passed.

### Phase 2 estimated run cost (2026-12-14)

- Added user-owned pricing config (`config/pricing.json`, override `AO_PRICING_PATH`) parsed with Zod (`server/src/pricing/pricing.ts`); missing default file means no pricing.
- `TraceStore.metrics(pricing)` estimates cost per model/agent from reported tokens and configured per-1M-token input/output prices; unpriced usage yields `null` cost and `unpricedModels` (Decision 0004).
- `GET /v1/runs/metrics` returns cost fields; console types/helpers were added for cost display.
- Merged as PR #21 (`75723a8`).

### Phase 2 metrics time window (2026-12-14)

- `GET /v1/runs/metrics` accepts optional `from`/`to` ISO-8601 params; store filters by `receivedAt` (Decision 0005). Response echoes `window`.
- Console adds 24h/7d/30d/All presets and window label; no date library (native `Date`).
- Added tests for window filter and invalid windows.
- Merged as PR #23 (`fe1bdb5`).

### Phase 2 metrics trend buckets (2026-12-14)

- `GET /v1/runs/metrics` now includes daily UTC `buckets` (runs/errors/tokens/estimatedCost) over the selected window, ordered ascending.
- Console shows a "Trend (daily, UTC)" table and exposes estimated total cost/unpriced-model notes.
- Added bucket aggregation test; no new deps.
- Merged as PR #25 (`b68aac3`).

### Frontend console refactor (2026-12-14)

- Split `src/App.vue` into a shell plus `TracesPanel`, `MetricsPanel`, `IntegrationsPanel`, `composables/useConsole.ts`, and `utils/format.ts` (Vue 3 `<script setup>`, typed props/emits).
- No functional change; no new dependencies.
- Merged as PR #27 (`d285d96`).

### Provider usage metrics (B1, 2026-12-15)

- Added nullable `provider` to `runs` (Drizzle migration) and to the normalized run-push contract (`POST /v1/runs`).
- OTLP projection reads provider as reported from `gen_ai.provider.name`, falling back to `gen_ai.system`; missing stays `null` (never inferred from model name).
- `GET /v1/runs/metrics` now returns `providers[]` usage aggregates (runs/errors/tokens/estimated cost from model pricing). Mock trace seeds `mock-provider`.

### Provider usage UI (B2, 2026-12-15)

- Metrics panel shows a "Providers (top)" table (provider, runs, error rate, input/output/total tokens, estimated cost) from the existing `providers[]` API. No new deps.


## Known constraints and open questions

- No deployment container is defined; containerization is deferred. The `server/` adds OTLP ingestion (HTTP JSON/protobuf and gRPC protobuf), the normalized run-push contract, bearer auth, SQLite storage through Drizzle, a query API, a run metrics endpoint with optional estimated cost and daily buckets, and a read-only versioned integration-profile catalog. Profile assignment, language splits, management UI, and end-to-end provider verification remain planned.
- Retention is user-configured (`AO_RETENTION_DAYS`, default 7) and enforced at startup and hourly; the product does not impose a fixed window (ADR 0003).
- SQLite is single-writer and local; it is not shared across instances. PostgreSQL and queueing remain deferred until load justifies them.
- Counters are in memory and reset on restart; spans persist.
- gRPC and HTTP have no TLS configuration and bind `127.0.0.1` by default; production transport security is still open.
- The console refreshes on demand; it has no polling, live-update transport, or workflow graph. Metrics support time-window presets and a daily UTC trend table (no charts/live series yet).
- `GET /v1/traces`, `GET /v1/runs/metrics`, and `GET /v1/integrations/profiles` are unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Cost is estimated only from user-provided pricing (`config/pricing.json` / `AO_PRICING_PATH`); missing pricing or unpriced models yield `null` cost (Decision 0004). Time-window filter and daily UTC buckets exist (Decision 0005).
- Decide deployment/tenant scale, credential lookup/revocation, and when to introduce durable queueing or PostgreSQL; retention is user-configured (ADR 0003).
- Verify instrumentation end to end per runtime and language, especially Claude Agent SDK, OpenAI Agents SDK, and LangGraph JS.
- Keep raw prompt and tool content off by default; span attributes are stored as received, so avoid exporting sensitive content. Implement redaction and the user-configured retention defaults before production ingestion.
