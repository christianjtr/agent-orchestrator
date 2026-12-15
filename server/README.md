# Ingestion Server

Node.js + TypeScript + Fastify 5 + `@grpc/grpc-js`. Receives OTLP traces over HTTP (JSON or protobuf) and gRPC (protobuf), and normalized runs over HTTP. It binds the source server-side from the bearer token and stores records durably in SQLite through Drizzle. All ingestion paths share the same store and counters.

## Run

```sh
export AO_INGEST_TOKEN="change-me"
pnpm server:start
```

The database file defaults to `./data/ao.sqlite`; schema migrations in `server/drizzle/` are applied at startup.

Send the deterministic mock through the same authenticated receiver:

```sh
pnpm server:mock
```

Seed the database from the same mock without starting the server:

```sh
pnpm server:seed
```

After changing `server/src/storage/schema.ts`, generate a migration with `pnpm db:generate` (uses `server/drizzle.config.ts`) and commit the generated SQL.

## Structure

```text
src/
  domain.ts              # Canonical records + shared errors (no HTTP/gRPC/Drizzle)
  ingest/                # Payload normalizers/codecs -> IngestionResult<T>
    validation.ts        # Shared Zod schemas/helpers for untrusted payloads
  integrations/          # Versioned integration profile loader/schema
  transport/http/        # Fastify route adapters (auth, parsing, status codes)
  transport/grpc.ts      # OTLP/gRPC adapter
  storage/               # SQLite/Drizzle schema, db, store, projections
  dev/                   # Deterministic mock and DB seed
```

Conventions (ADR 0004, ADR 0005): source/tenant is bound server-side; normalizers return `{ records, rejected }`; dependencies go `transport -> ingest/storage -> domain`; only `storage/` imports Drizzle. Ingestion payloads are validated with Zod at the trust boundary, and HTTP response codes come from `http-status-codes` (`StatusCodes.OK`, `StatusCodes.BAD_REQUEST`, and so on) rather than numeric literals.

Integration profiles are user-editable JSON data in `config/integration-profiles.json`, validated at startup (ADR 0006). They are setup guidance and capability declarations, never executable connector code.

## Endpoints

- `POST /v1/traces` — OTLP/HTTP traces (`Authorization: Bearer <AO_INGEST_TOKEN>`). Accepts `application/json` and `application/x-protobuf`.
- `POST /v1/runs` — normalized run push (`Authorization: Bearer <AO_INGEST_TOKEN>`). See [`docs/architecture/run-push-contract.md`](../docs/architecture/run-push-contract.md). Repeating a `runId` updates the run.
- `GET /v1/traces` — stored traces grouped by trace ID, newest first (`?limit=`, default 100, max 500).
- `GET /v1/runs/metrics` — run and tool-call aggregates over retained rows: totals, agents, providers, models, tools, estimated cost when pricing is configured, and daily UTC `buckets`. Optional `from`/`to` ISO-8601 query params filter by `receivedAt`; response echoes `window`. Same auth as the query API. Provider comes from telemetry (`gen_ai.provider.name`/`gen_ai.system`) or run-push `provider` and is never inferred.
- `GET /v1/integrations/profiles` — versioned integration profile catalog from `config/integration-profiles.json`, read-only. Same auth as the query API.
- `GET /health` — source binding and received/rejected/processed counters.
- gRPC `opentelemetry.proto.collector.trace.v1.TraceService/Export` — OTLP/gRPC traces on `AO_HOST:AO_GRPC_PORT`. The token goes in the `authorization` metadata (`Bearer <AO_INGEST_TOKEN>`). Missing or wrong tokens return `UNAUTHENTICATED`; malformed protobuf returns `INVALID_ARGUMENT`; invalid spans are reported in `partialSuccess`.

The console reads `GET /v1/traces`, `GET /v1/runs/metrics`, and `GET /v1/integrations/profiles` through Vite's dev proxy.

## Data

- `spans` preserves the normalized OTLP record, source IDs, and attributes. Number-vs-string status/kind values survive the round trip.
- `runs` holds two kinds. OTLP-derived runs come from spans whose `gen_ai.operation.name` is `invoke_agent` and record agent name, model, token usage, status, and timing when those attributes exist (`source = "span"`, `run_id` = span ID). Pushed runs come from `POST /v1/runs` (`source = "push"`); `span_id`, `parent_span_id`, and `operation_name` stay null.
- `tool_calls` is projected from `execute_tool` spans and records `gen_ai.tool.name`, status, and timing.
- `GET /v1/runs/metrics` aggregates `runs` and `tool_calls` over retained rows: volume, errors (status code `2`), reported tokens, and estimated cost when user pricing is configured. It groups missing agent/provider/model/tool values under a null key; unpriced/unknown-priced usage leaves cost `null` and is listed in `unpricedModels` (Decisions 0003, 0004). Provider is stored as reported (`gen_ai.provider.name` / `gen_ai.system` / run-push) with no model-name inference.
- `agent_identity` and `integrations` are reserved for product-owned identity records and user-owned integration profiles. They are not populated from telemetry.
- Integration profiles live in `config/integration-profiles.json` as versioned guidance data; they are validated at startup and never executed as connector code. The catalog includes `generic-otlp`, `claude-agent-sdk`, `openai-agents-sdk`, and `langgraph`; provider capabilities stay conservative (`beta` or `unverified`) until tested end to end.
- Prompts, responses, tool inputs, and tool outputs are not extracted into dedicated fields; span attributes are stored as received. Missing `gen_ai.*` fields stay null; nothing is inferred.
- Oldest spans (and derived rows) are dropped once `AO_MAX_SPANS` is exceeded. Rows older than `AO_RETENTION_DAYS` are deleted at startup and hourly.

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `AO_INGEST_TOKEN` | required | Bearer token for ingestion. |
| `AO_QUERY_TOKEN` | unset | When set, `GET /v1/traces`, `GET /v1/runs/metrics`, and `GET /v1/integrations/profiles` require this bearer token. Leave unset for the local console. |
| `AO_INTEGRATION_PROFILES_PATH` | `config/integration-profiles.json` | Integration profile catalog file. Invalid JSON or schema stops startup. |
| `AO_PRICING_PATH` | `config/pricing.json` | Optional user-owned model pricing (`version`, `currency`, per-model `inputPer1MTokens`/`outputPer1MTokens`). Missing default file means no pricing/cost estimates. |
| `AO_WORKSPACE_ID` | `workspace-local` | Workspace bound server-side. |
| `AO_PROJECT_ID` | `project-default` | Project bound server-side. |
| `AO_DATA_SOURCE_ID` | `datasource-default` | Data source bound server-side. |
| `AO_MAX_BODY_BYTES` | `5242880` | Request body limit. |
| `AO_DB_PATH` | `./data/ao.sqlite` | SQLite database file; use `:memory:` for tests. |
| `AO_RETENTION_DAYS` | `7` | Delete rows older than this window at startup and hourly. |
| `AO_MAX_SPANS` | `10000` | Span cap; oldest spans and projections are dropped. |
| `AO_HOST` | `127.0.0.1` | Listen host. |
| `AO_PORT` | `4318` | HTTP listen port. |
| `AO_GRPC_PORT` | `4317` | gRPC listen port. |
| `AO_BASE_URL` | `http://$AO_HOST:$AO_PORT` | Mock target only. |
| `AO_MOCK_SEED` | `demo` | Mock seed; same seed produces the same payload. |

## Limits

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf). TLS is not configured; both transports bind `127.0.0.1` by default.
- SQLite is single-writer and local; it is not shared across instances.
- No queue, Collector, live updates, or deployment container.
- Counters (`acceptedRequests`, `acceptedSpans`, `acceptedRuns`, and so on) are in memory and reset on restart; stored rows persist.
- The console does not embed a query token. `GET /v1/traces`, `GET /v1/runs/metrics`, and `GET /v1/integrations/profiles` are unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default.
- Client-supplied tenant attributes are preserved as telemetry but never used for tenant binding.
