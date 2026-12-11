# ADR 0004: Server Module Boundaries and Transport Convention

- **Date:** 2026-12-11
- **Status:** Accepted

## Context

The ingestion server grew from a spike into several transports (`OTLP/HTTP`, `OTLP/gRPC`, run push) and durable storage. The original flat `server/src/` mixed transport adapters, normalization, storage mapping, and dev helpers in the same layer. That made data flow and ownership harder to see, and it let storage/Drizzle types leak into ingestion.

The product still needs a small codebase. More layers, a DI container, repository interfaces, and framework abstractions would add cost without a measured need.

## Decision

Keep one Node.js process and split `server/src/` by responsibility:

- `domain.ts` — canonical records and shared errors (`TelemetrySource`, `StoredSpan`, `NormalizedRun`, `IngestionResult<T>`, `InvalidPayloadError`, `parseTimestamp`). No HTTP, gRPC, SQLite, or Drizzle.
- `ingest/` — input normalizers and codecs. They validate untrusted payloads and return `IngestionResult<T>` records bound to a server-side source.
- `transport/http/` — Fastify route adapters. They handle auth, request parsing, status codes, and counters; they do not write SQL.
- `transport/grpc.ts` — OTLP/gRPC adapter with the same normalizer and store contract.
- `storage/` — SQLite/Drizzle schema, DB open/migrations, store, and projections. It maps domain records to rows.
- `dev/` — deterministic mock and seed helpers. They use the same ingestion path/normalizers as real inputs.

Conventions:

- Tenant/source identity is bound server-side at the transport edge. Client payloads never decide workspace/project/data source.
- Normalizers return `{ records, rejected }`; invalid entries are counted, not stored.
- Dependencies point one way: `transport -> ingest -> domain` and `transport -> storage -> domain`. `ingest` does not import `storage`.
- The store owns persistence details (row mapping, upserts, caps, retention, counters). Transport owns protocol responses.

## Consequences

- Data flow is explicit and new ingestion paths have a clear home.
- Domain records stay stable even if storage schema changes.
- File moves break old import paths; in-repo scripts/imports were updated in the same change.
- This is a lightweight convention, not a full architecture. Add new layers only when a measured need justifies them.

## Related records

- [ADR 0002 — Backend runtime, Phase 1 storage, and tenancy posture](0002-backend-runtime-and-phase-1-storage.md)
- [ADR 0003 — Durable storage with SQLite and Drizzle](0003-sqlite-durable-storage.md)
- [Decision 0002 — Integration ownership and profiles](../decisions/0002-integration-ownership-and-profiles.md)
- [Architecture overview](../architecture/overview.md)
