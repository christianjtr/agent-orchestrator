# Agent Orchestrator

A provider-agnostic observability console for multi-agent systems. It ingests OpenTelemetry/OTLP telemetry from user-owned runtimes and presents traces; it does not execute or orchestrate agents.

Phase 1 is a trace-ingestion spike: an authenticated OTLP receiver over HTTP (JSON and protobuf) and gRPC (protobuf), an in-memory store, a query API, a deterministic mock, and a minimal Vue console with a span tree. Phase 2 is planned: SQLite durable storage through Drizzle (ADR 0003), a documented normalized run-push contract, and user-owned integration profiles (Decision 0002). See `docs/architecture/overview.md`, the ADRs in `docs/adr/`, and the product decisions in `docs/decisions/`.

## Requirements

- Node.js 24 (`.nvmrc`)
- pnpm

## Run

```sh
pnpm install

# Terminal 1: authenticated OTLP receiver (HTTP 4318 and gRPC 4317 on 127.0.0.1)
export AO_INGEST_TOKEN="change-me"
pnpm server:start

# Terminal 2: console on localhost:5173 (proxies /v1 to the receiver)
pnpm dev

# Terminal 3: send deterministic telemetry through the real ingestion path
AO_INGEST_TOKEN="change-me" pnpm server:mock
```

Configuration is documented in `server/README.md`. The mock requires no provider credentials.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Vue console in development. |
| `pnpm build` | Type-check and build the console. |
| `pnpm test` | Vitest: console and server tests. |
| `pnpm lint` | Biome over `src/`. |
| `pnpm lint:css` | Stylelint over console CSS. |
| `pnpm lint:server` | Biome over `server/`. |
| `pnpm server:start` | Start the receiver from TypeScript. |
| `pnpm server:dev` | Receiver in watch mode. |
| `pnpm server:mock` | Send the deterministic OTLP payload. |
| `pnpm server:test` | Server tests. |
| `pnpm server:typecheck` | Type-check the server. |

## Structure

```text
src/        Vue 3 console: trace list, span tree, span attributes
server/     Fastify 5 OTLP/HTTP receiver, OTLP/gRPC receiver, in-memory store, query API, mock
docs/       Architecture, ADRs, product decisions, roadmap
```

## Limits

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf); TLS is not configured.
- In-memory storage: data is lost on restart and capped by `AO_MAX_SPANS`.
- No Collector, durable storage, live updates, or production deployment. Durable storage, run ingestion, and integration profiles are planned (ADR 0003, Decision 0002).
- Ingestion requires `AO_INGEST_TOKEN`; `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set. The server binds `127.0.0.1` by default.

The legacy demo is preserved at tag `v0.1.0-demo`.
