# Ingestion Server (Phase 1)

Node.js + TypeScript + Fastify 5. Receives OTLP/HTTP JSON traces, binds the source server-side from the bearer token, and stores spans in memory. This is a Phase 1 spike: storage is **not durable**.

## Run

```sh
export AO_INGEST_TOKEN="change-me"
pnpm server:start
```

Send the deterministic mock through the same authenticated receiver:

```sh
pnpm server:mock
```

## Endpoints

- `POST /v1/traces` — OTLP/HTTP JSON (`Authorization: Bearer <AO_INGEST_TOKEN>`).
- `GET /health` — source binding and received/rejected/processed counters.

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `AO_INGEST_TOKEN` | required | Bearer token for ingestion. |
| `AO_WORKSPACE_ID` | `workspace-local` | Workspace bound server-side. |
| `AO_PROJECT_ID` | `project-default` | Project bound server-side. |
| `AO_DATA_SOURCE_ID` | `datasource-default` | Data source bound server-side. |
| `AO_MAX_BODY_BYTES` | `5242880` | Request body limit. |
| `AO_MAX_SPANS` | `10000` | In-memory span cap; oldest are dropped. |
| `AO_HOST` | `127.0.0.1` | Listen host. |
| `AO_PORT` | `4318` | Listen port. |
| `AO_BASE_URL` | `http://$AO_HOST:$AO_PORT` | Mock target only. |
| `AO_MOCK_SEED` | `demo` | Mock seed; same seed produces the same payload. |

## Limits

- JSON encoding only; protobuf and gRPC are not accepted yet.
- No durable storage, queue, Collector, or UI integration.
- Client-supplied tenant attributes are preserved as telemetry but never used for tenant binding.
