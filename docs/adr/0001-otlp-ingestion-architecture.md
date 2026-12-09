# ADR 0001: OTLP Ingestion Architecture

- **Date:** 2026-12-07
- **Status:** Accepted (2026-12-09)

## Context

Agent Orchestrator must let users connect their own runtimes without requiring a separately maintained backend adapter for each framework. OTLP provides a standard telemetry transport, but it does not supply Agent Orchestrator's tenant model, storage, attribute mapping, or complete agent semantics.

The current repository is a static Vue demo with no ingestion backend. The target must preserve original telemetry, normalize only supported fields, and handle incomplete semantics without fabricating relationships.

## Options considered

1. **Implement native OTLP ingestion in the application.** Keeps deployment components fewer, but makes the application responsible for protocol handling, payload limits, batching/backpressure, and signal evolution.
2. **Deploy only an OpenTelemetry Collector.** Provides standard receiver/processor/exporter pipelines, but does not provide product-specific identity, persistence, query, mapping, or UI.
3. **Hybrid Collector plus Agent Orchestrator processing service.** Use a Collector as the protocol edge and generic processing layer; use the application backend for connection credentials, trusted tenant binding, normalization/mappings, storage, health, and queries.

## Decision

Adopt option 3 as the target, with a staged first implementation:

- Begin with OTLP/HTTP trace ingestion.
- **Phase 1:** expose an authenticated OTLP/HTTP receiver in the Node.js application and run the deterministic mock against it. The application resolves the credential to a data source and binds tenant/source server-side.
- **Target:** place an OpenTelemetry Collector in front as the standard protocol and bounded-processing edge when gRPC, shared batching, or load requirements justify it.
- Keep tenant/source authorization, mapping, normalization, persistence, health, and query APIs in Agent Orchestrator-owned services.
- Do not add a durable queue or metrics/logs pipelines until reliability and product requirements justify them.
- Make the deterministic mock emit through the same OTLP path.

## Consequences and trade-offs

- Avoids writing a framework-specific receiver or one backend adapter per framework.
- Adds a Collector deployment and still requires Agent Orchestrator-owned ingestion processing and storage.
- A Collector alone is not the queryable product backend.
- Collector authentication must be connected to per-source credential lookup; tenant identity cannot be trusted from client attributes.
- The first release intentionally supports fewer signals than OTLP can transport.
- Deployment topology, durable queue, and exact credential mechanism remain undecided. The durable storage engine is deferred until after the Phase 1 spike (see ADR 0002).

## Related decisions

- [ADR 0002 — Backend runtime and Phase 1 storage posture](0002-backend-runtime-and-phase-1-storage.md)
- [Product scope and integration philosophy](../decisions/0001-product-scope.md)
- [Architecture overview](../architecture/overview.md)
