# Decision 0001: Product Scope and Integration Philosophy

- **Date:** 2026-12-07
- **Status:** Accepted

## Decision

Agent Orchestrator is a self-service visual observability platform for multi-agent systems. It receives, correlates, and presents telemetry from runtimes controlled by the user; it is not an agent framework or orchestration runtime.

Prefer open telemetry standards and user-configured instrumentation. Framework-specific integration profiles provide setup guides, configuration defaults, capability declarations, and mapping suggestions. They must not require a dedicated Agent Orchestrator backend adapter for each runtime.

A deterministic mock must make the product demonstrable without provider credentials. Agent presentation metadata—including role, avatar, and visual theme—is configurable product data and remains separate from raw telemetry.

## Context

The legacy repository is a time-boxed Vue demo. The product direction is a broader, provider-agnostic observability console with self-service ingestion and visual inspection.

## Consequences

- Integration support is measured by supported telemetry capabilities, not a provider-name badge alone.
- Incomplete telemetry must be shown as incomplete; the product must not invent execution or agent relationships.
- Model-provider credentials remain in the user's environment. Agent Orchestrator issues only its own scoped ingestion credentials.
- The mock must exercise the same ingest and normalization path as external telemetry.
- Data privacy, retention, and source-specific limitations are part of the integration experience.

## Related records

- [ADR 0001 — OTLP ingestion architecture](../adr/0001-otlp-ingestion-architecture.md)
- [Architecture overview](../architecture/overview.md)
