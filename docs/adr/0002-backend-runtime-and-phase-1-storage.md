# ADR 0002: Backend Runtime, Phase 1 Storage, and Tenancy Posture

- **Date:** 2026-12-09
- **Status:** Accepted

## Context

ADR 0001 accepts authenticated OTLP/HTTP ingestion in the application for Phase 1. The architecture overview still left the application language, storage engine, and tenancy model undecided. Phase 1 is a spike to prove end-to-end trace ingestion, not a production deployment, so the choices must be cheap to change later.

The frontend is Vue 3 + TypeScript with pnpm, Vitest, and Biome. Adding a second language would duplicate tooling and slow the spike without a measured need.

## Options considered

1. **Node.js + TypeScript backend.** Reuses the existing language and tooling and has adequate OTLP/JavaScript support. Single-threaded, but Phase 1 volume is small.
2. **Go backend.** Strong concurrency and a mature OpenTelemetry ecosystem, but adds a second language, build system, and lint/test setup.
3. **Python backend.** Common in AI tooling, but fits the current TypeScript stack poorly and duplicates tooling.

For storage: in-memory for the spike, versus PostgreSQL or SQLite up front.

## Decision

- **Backend runtime:** Node.js + TypeScript. Share pnpm, Vitest, and Biome with the frontend.
- **Phase 1 storage:** in-memory, explicitly a spike. A durable engine (PostgreSQL is the leading candidate) is deferred to a separate decision after the ingestion path is proven.
- **OTLP edge:** the Node.js application exposes the authenticated OTLP/HTTP receiver directly; the Collector remains the target edge per ADR 0001, not a Phase 1 dependency.
- **Tenancy:** a single workspace per deployment, but every stored record and query carries `workspace_id` and `project_id` from the start, bound server-side from the credential. No multi-tenant UI or provisioning in Phase 1.

## Consequences and trade-offs

- In-memory storage loses data on restart and caps usable volume; acceptable because Phase 1 only proves the path. Do not present it as durable.
- Tenancy-ready fields avoid a costly retrofit, but Phase 1 does not enforce multiple workspaces or provide isolation UI.
- Choosing Node.js means CPU-heavy parsing must stay bounded; if load measurements later justify it, the ingestion edge moves to the Collector rather than rewriting in another language.
- The durable storage engine, retention, queue, and deployment topology remain open and will be recorded before production ingestion.
- The deterministic mock must go through the same authenticated OTLP/HTTP receiver, not an internal shortcut.

## Related decisions

- [ADR 0003 — Durable storage with SQLite and Drizzle](0003-sqlite-durable-storage.md): supersedes the storage decision in this record; the runtime and tenancy decisions stand.
- [ADR 0001 — OTLP ingestion architecture](0001-otlp-ingestion-architecture.md)
- [Product scope and integration philosophy](../decisions/0001-product-scope.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/roadmap.md)
