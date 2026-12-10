# Decision 0002: Integration Ownership and Profiles

- **Date:** 2026-12-10
- **Status:** Accepted

## Decision

Provider integration is owned by the user, not by Agent Orchestrator.

- Agent Orchestrator does not maintain per-provider backend adapters, pull connectors, or mandatory provider SDKs.
- Ingestion has three paths:
  1. **OTLP push** over HTTP or gRPC, the standard path for instrumented runtimes.
  2. **Normalized run push** through a documented contract (`POST /v1/runs`, [contract](../architecture/run-push-contract.md)) for sources that cannot emit OTLP.
  3. **Integration profiles** as versioned data: setup guidance, capability declarations, and mapping suggestions that the app presents. Profiles are not executable connector code.
- Profiles and their configuration are user-owned and editable (configuration first, management UI later).
- When a provider exposes only aggregate usage or cost, it is reconciled through the push contract or labeled as aggregate. The product does not invent agent attribution.

## Context

A built-in connector for a single provider (for example OpenCode, OpenAI, or Anthropic) was considered and rejected. Maintaining one adapter per provider duplicates integration work, contradicts the OTLP-first decision in Decision 0001 and ADR 0001, and quickly becomes outdated as provider APIs change.

The product boundary is observation: users run their agents and configure instrumentation; Agent Orchestrator receives, normalizes, stores, and presents telemetry.

## Consequences

- Adoption depends on users instrumenting their runtime or writing a small push script, so profiles and the push contract must be clear and well tested.
- The push contract needs strict validation and a versioned schema; different users may map different source fields.
- Model-provider credentials stay in the user's environment; Agent Orchestrator issues only its own ingestion credentials.
- Per-provider pull connectors remain out of scope. If they are added later, they must be user-configured data rather than maintained code.
- Integration quality is described by supported capabilities and known limitations, not by a provider-name badge.

## Related records

- [Decision 0001 — Product scope and integration philosophy](0001-product-scope.md)
- [ADR 0001 — OTLP ingestion architecture](../adr/0001-otlp-ingestion-architecture.md)
- [ADR 0003 — Durable storage with SQLite and Drizzle](../adr/0003-sqlite-durable-storage.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/roadmap.md)
