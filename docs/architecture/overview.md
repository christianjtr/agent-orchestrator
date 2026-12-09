# Architecture Overview

**Status: Proposed target architecture.** The current repository is a frontend-only demo; this document describes the intended direction, not implemented services.

## Product boundary

Agent Orchestrator observes and visualizes telemetry from user-owned agent runtimes. It does not host or orchestrate those runtimes. Users configure instrumentation and export in their own environments. Integration profiles provide tested setup guidance, signal/capability declarations, and mapping suggestions rather than requiring a backend adapter for every framework.

The first usable product must include a deterministic mock runtime that requires no provider account. The mock should emit through the same OTLP ingestion path as external sources so it exercises authentication, parsing, mapping, and visualization end to end.

## Data flow

```text
User runtime + OTel/OpenInference instrumentation
                        \
                         \ OTLP (HTTP first; traces first)
                          \
                    Deterministic mock runtime
                              |
              Ingestion edge / Collector
         TLS · source credential · limits · redaction
                              |
            Telemetry normalization and mapping
                    |                   |
        Source-preserving storage   Health counters
                    |
          Query API / live updates
                    |
             Vue observability UI
```

The exact Collector deployment, application language, storage engine, and live-update transport are not yet selected.

## Responsibilities

### Integration profiles and user runtime

Profiles explain supported instrumentation, runtime/language versions, enabled signals, expected semantic attributes, export settings, and known limitations. They should not pull framework SDKs into the Agent Orchestrator runtime.

### Ingestion edge

An OpenTelemetry Collector is the proposed OTLP receiver and generic processing edge. It can receive standard signals and apply bounded processing such as batching, memory limits, and configured redaction. It does not provide Agent Orchestrator's tenant-aware connection management, persistent query model, mapping UI, or product API.

Each credential must be resolved server-side to a trusted project, workspace, and data source. Do not trust tenant IDs supplied in OTLP resource attributes. Start with traces; add metrics/logs when retention, query, and privacy requirements are defined.

### Telemetry processing and storage

The application processing layer validates and preserves source identity/attributes, applies a versioned mapping, records data-source provenance, and creates normalized projections. Unknown attributes should not invalidate otherwise valid telemetry. Raw content fields that can contain prompts, responses, or tool data are excluded or redacted by default.

The system should distinguish receipt at the edge from successful normalization and persistence. Health is based on valid telemetry arriving and being processed, not merely endpoint reachability.

### Frontend

The Vue console will provide Integrations/Data Sources, agent overview, activity, execution/trace exploration, and agent presentation settings. Use a span tree when parent-child telemetry exists; only render a workflow graph when enough explicit topology is present. GSAP animations must be driven by real events/state and must not imply missing relationships.

## Canonical concepts

- **Project / Workspace:** tenant-scoped boundary for configuration and data access.
- **DataSource:** connection identity, profile, signal capabilities, credential metadata, health, and mapping version.
- **Trace / Span:** source trace and span IDs, parent link, timestamps, status, name, resource/service data, original attributes, and source versions.
- **Execution:** a product-level run only when an explicit field or configured mapping supports it; otherwise present the trace without claiming it is a complete execution.
- **AgentProfile:** product-owned display name, role, description, category, character/avatar, theme, and overrides. Separate from raw runtime telemetry.
- **Workflow / Tool / ResourceUsage:** normalized only when source fields or user mappings support them.

Store provenance for normalized values: source-provided, convention-derived, user-mapped, or inferred. Inferences must be visible and reversible. A span parent-child relation alone is not proof of an agent-to-agent handoff.

## Mapping and graceful degradation

Mappings are scoped to a data source and versioned. A mapping identifies the source attribute and scope (resource, span, or event), target field, type, and required/optional status. The UI discovers observed attributes, suggests likely matches, previews normalized spans, and reports missing semantics. Unknown fields remain available as bounded source attributes; incomplete data degrades to a trace/span view rather than fabricated agents or workflows.

## Mock runtime

The mock uses named scenarios such as success, handoff, retry, delay, and failure. Scenario plus seed should produce stable IDs and ordered telemetry for tests and repeatable demos. It should export OTel/OpenInference-shaped spans through the same ingestion boundary rather than bypassing the normalizer.

## Security and operations

- Ingestion credentials are separate from model-provider credentials, scoped per source, revocable, and never included in browser bundles.
- Bind tenant identity from authenticated connection metadata; isolate every query and stored record by tenant/source.
- Apply TLS, request and decompressed-payload limits, quotas, rate limits, redaction, retention, and bounded backpressure.
- Do not store prompt/response/tool payloads by default.
- Keep accepted/rejected/processed counts and last-seen timestamps by source and signal.
- Add durable queueing or more signals only after load/reliability requirements justify them.

## Legacy code and migration

The legacy demo is frozen at tag `v0.1.0-demo`. Reuse its layout, styles, and selected presentation components. Replace `src/infrastructure/websocket/mockWebSocket.ts` and the random event flow in `src/generators/agentGenerators.ts`; refactor `useAgentData`, `agentFeedService`, and the minimal types. The current Docker image serves only static frontend files and is not an ingestion deployment.

## Open decisions

- Collector topology and per-source authentication implementation.
- Storage engine, retention, and whether/when a durable queue is required.
- Exact normalized span projection and mapping migration/reprocessing behavior.
- Workspace and project tenancy model.
- Profile capability matrix by framework, SDK version, and language.
- Metrics/logs scope beyond initial trace ingestion.
