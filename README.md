# Agent Orchestrator

A provider-agnostic observability console for multi-agent systems. It ingests OpenTelemetry/OTLP telemetry from user-owned runtimes and presents traces; it does not execute or orchestrate agents.

Phase 1 is complete: authenticated OTLP receiver over HTTP (JSON and protobuf) and gRPC (protobuf), a deterministic mock, and a Vue console. Phase 2 is in progress: durable SQLite storage through Drizzle, `gen_ai.*` run/tool projections, the normalized run-push contract, versioned integration profiles, and run metrics are implemented (ADR 0003, ADR 0006, Decision 0002, Decision 0003). See `docs/architecture/overview.md`, the ADRs in `docs/adr/`, and the product decisions in `docs/decisions/`.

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

# Or seed the SQLite database directly (no running server required)
AO_DB_PATH="./data/ao.sqlite" pnpm server:seed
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
| `pnpm server:seed` | Seed the SQLite database from the deterministic mock. |
| `pnpm db:generate` | Generate a Drizzle migration after a schema change (`server/drizzle.config.ts`). |
| `pnpm server:test` | Server tests. |
| `pnpm server:typecheck` | Type-check the server. |

## Structure

```text
src/        Vue 3 console: traces, metrics, integration profiles
server/     Fastify 5 OTLP/HTTP+gRPC receiver, SQLite/Drizzle store, query/metrics API, mock/seed
config/     User-owned versioned data (integration profiles, optional pricing)
docs/       Architecture, ADRs, product decisions, roadmap
```

## Limits

- OTLP/HTTP (JSON and protobuf) and OTLP/gRPC (protobuf); TLS is not configured.
- SQLite storage through Drizzle (`AO_DB_PATH`, default `./data/ao.sqlite`) capped by `AO_MAX_SPANS`.
- Retention is user-configured (`AO_RETENTION_DAYS`, default 7) and enforced at startup and hourly.
- No Collector, live updates, or production deployment. Integration profiles and pricing are user-owned data; estimated cost is available when pricing is configured, trends/time windows are still planned.
- Ingestion requires `AO_INGEST_TOKEN`; `GET /v1/traces` is unauthenticated unless `AO_QUERY_TOKEN` is set. The server binds `127.0.0.1` by default.

The legacy demo is preserved at tag `v0.1.0-demo`.
