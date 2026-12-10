# ADR 0003: Durable Storage with SQLite and Drizzle

- **Date:** 2026-12-10
- **Status:** Accepted
- **Supersedes:** the storage decision of [ADR 0002](0002-backend-runtime-and-phase-1-storage.md); the runtime and tenancy decisions stand.

## Context

Phase 1 proved OTLP ingestion with an in-memory store, which loses data on restart and cannot support trace history or metrics. The product needs a short, inspectable record of traces and runs: enough for a lightweight, Sentry-like view of agent activity, without prompts or tool content.

The runtime is a single Node.js + TypeScript process (ADR 0002) and the first prototype runs locally for one workspace. Adding an external database service raises setup cost before any load measurement justifies it, while keeping data only in memory blocks the product's core value.

## Options considered

1. **SQLite through `better-sqlite3`, with Drizzle ORM.** Embedded, no external service, with a prebuilt native binary. Drizzle provides a typed schema, versioned migrations, and a path to PostgreSQL later. Single-writer and not suited to distributed or multi-instance deployments.
2. **PostgreSQL from the start.** Strong concurrency, richer types, and a natural fit for a hosted multi-user product. Requires a running service and operational work that the single-workspace prototype does not yet need.
3. **Keep the in-memory store.** Cheapest, but loses data on restart and cannot support trace history or metrics; it does not meet the requirement.

## Decision

- **Engine:** SQLite through `better-sqlite3`, using Drizzle ORM's `better-sqlite3` driver. No external database process. Drizzle's stable release does not yet ship a `node:sqlite` driver; `better-sqlite3` is the mature supported option.
- **Location and migrations:** the database file is set by `AO_DB_PATH` (default `./data/ao.sqlite`); tests use `:memory:`. Schema and SQL migrations are versioned in `server/drizzle/` and applied at startup.
- **Initial tables:** `spans` (normalized spans), `runs`, `tool_calls`, `agent_identity`, and `integrations`.
- **Projections:** `runs` and `tool_calls` are derived at ingestion time from standard `gen_ai.*` semantic conventions. Missing fields stay empty; the product does not infer agent identity, usage, or relationships.
- **Content policy:** prompts, model responses, tool inputs, and tool outputs are not stored by default.
- **Retention:** configured by the user per workspace/deployment, enforced server-side with scheduled deletion. The product does not impose a fixed retention window; implementation supplies a conservative, explicit default.
- **Scale path:** SQLite is the prototype choice. Moving to PostgreSQL for hosted or multi-workspace scale requires a new ADR; the Drizzle schema should keep that migration cheap.
- **Scope:** this record supersedes only the storage decision of ADR 0002. Node.js + TypeScript, the direct OTLP edge, and the tenancy-ready posture remain accepted.

## Consequences and trade-offs

- Data survives restarts and supports trace history and metrics without extra infrastructure, which keeps the prototype self-contained.
- SQLite serializes writes and is not shared across instances; ingestion and query load must stay bounded until a measured need justifies PostgreSQL or queueing.
- `better-sqlite3` is a native module, so the host needs a prebuilt binary or a C++ toolchain for its Node version. If that becomes a problem, Drizzle's `node:sqlite` driver can replace it without changing the schema.
- Retention is user-owned, so a careless setting can grow the file; the default and the UI guidance must make the trade-off visible.
- No raw content is stored by default, which limits storage growth and privacy exposure but also limits debugging of prompt-level behavior.

## Related records

- [ADR 0001 — OTLP ingestion architecture](0001-otlp-ingestion-architecture.md)
- [ADR 0002 — Backend runtime, Phase 1 storage, and tenancy posture](0002-backend-runtime-and-phase-1-storage.md) (storage decision superseded)
- [Decision 0002 — Integration ownership and profiles](../decisions/0002-integration-ownership-and-profiles.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/roadmap.md)
