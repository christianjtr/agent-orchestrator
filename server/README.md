# Ingestion Server (Phase 1)

Node.js + TypeScript + Fastify 5 + `@grpc/grpc-js`. Receives OTLP traces over HTTP (JSON or protobuf) and gRPC (protobuf), binds the source server-side from the bearer token, and stores spans in memory. This is a Phase 1 spike: storage is **not durable**. Both transports share the same normalizer, store, and counters.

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

- `POST /v1/traces` — OTLP/HTTP traces (`Authorization: Bearer <AO_INGEST_TOKEN>`). Accepts `application/json` and `application/x-protobuf`.
- `GET /v1/traces` — stored traces grouped by trace ID, newest first (`?limit=`, default 100, max 500).
- `GET /health` — source binding and received/rejected/processed counters.
- gRPC `opentelemetry.proto.collector.trace.v1.TraceService/Export` — OTLP/gRPC traces on `AO_HOST:AO_GRPC_PORT`. The token goes in the `authorization` metadata (`Bearer <AO_INGEST_TOKEN>`). Missing or wrong tokens return `UNAUTHENTICATED`; malformed protobuf returns `INVALID_ARGUMENT`; invalid spans are reported in `partialSuccess`.

The Phase 1 console (`pnpm dev`) reads `GET /v1/traces` through Vite's dev proxy.

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `AO_INGEST_TOKEN` | required | Bearer token for ingestion. |
| `AO_QUERY_TOKEN` | unset | When set, `GET /v1/traces` requires this bearer token. Leave unset for the local console. |
| `AO_WORKSPACE_ID` | `workspace-local` | Workspace bound server-side. |
| `AO_PROJECT_ID` | `project-default` | Project bound server-side. |
| `AO_DATA_SOURCE_ID` | `datasource-default` | Data source bound server-side. |
| `AO_MAX_BODY_BYTES` | `5242880` | Request body limit. |
| `AO_MAX_SPANS` | `10000` | In-memory span cap; oldest are dropped. |
| `AO_HOST` | `127.0.0.1` | Listen host. |
| `AO_PORT` | `4318` | HTTP listen port. |
| `AO_GRPC_PORT` | `4317` | gRPC listen port. |
| `AO_BASE_URL` | `http://$AO_HOST:$AO_PORT` | Mock target only. |
| `AO_MOCK_SEED` | `demo` | Mock seed; same seed produces the same payload. |

## Limits

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf). TLS is not configured; both transports bind `127.0.0.1` by default.
- No durable storage, queue, or Collector.
- The console does not embed a query token. `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default.
- Client-supplied tenant attributes are preserved as telemetry but never used for tenant binding.
