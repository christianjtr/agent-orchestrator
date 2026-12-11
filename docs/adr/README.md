# Architecture Decision Records

ADRs document consequential technical choices and their trade-offs.

Each record includes a number, title, date, status (`Proposed`, `Accepted`, `Superseded`, or `Deprecated`), context, options, decision, consequences, and related records.

Accepted ADRs are not silently rewritten. If a decision changes, create a new ADR and link the superseded record. Keep recommendations as `Proposed` until explicitly accepted.

## Records

- [0001 — OTLP ingestion architecture](0001-otlp-ingestion-architecture.md) — Accepted
- [0002 — Backend runtime, Phase 1 storage, and tenancy posture](0002-backend-runtime-and-phase-1-storage.md) — Accepted
- [0003 — Durable storage with SQLite and Drizzle](0003-sqlite-durable-storage.md) — Accepted
- [0004 — Server module boundaries and transport convention](0004-server-module-boundaries.md) — Accepted
- [0005 — Runtime validation with Zod and named HTTP status codes](0005-zod-validation.md) — Accepted
- [0006 — Versioned integration profile data](0006-integration-profile-data.md) — Accepted
