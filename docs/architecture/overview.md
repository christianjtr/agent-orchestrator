# Architecture Overview

**Status: Phase 1 complete; Phase 2 in progress.** A Node.js + TypeScript receiver (OTLP/HTTP and gRPC), durable SQLite storage through Drizzle, the normalized run-push contract, query API, health endpoint, deterministic mock, and a Vue console (traces, metrics, integrations) exist. User-owned integration profiles are implemented as versioned data (Decision 0002, ADR 0006).

## Product boundary

Agent Orchestrator observes and visualizes telemetry from user-owned agent runtimes. It does not host or orchestrate those runtimes. Users configure instrumentation and export in their own environments. Integration profiles provide tested setup guidance, signal/capability declarations, and mapping suggestions rather than requiring a backend adapter for every framework.

The first usable product must include a deterministic mock runtime that requires no provider account. The mock should emit through the same OTLP ingestion path as external sources so it exercises authentication, parsing, mapping, and visualization end to end.

## Data flow

```text
User runtime + OTel/OpenInference instrumentation ──┐
                                                     │ OTLP (HTTP and gRPC, traces first)
User script / webhook ───────────────────────────────┤ POST /v1/runs (normalized runs)
                                                     │
Deterministic mock runtime ──────────────────────────┘
                              |
              Ingestion edge / Collector
         TLS · source credential · limits · redaction
                              |
            Telemetry normalization and mapping
                    |                   |
      Source-preserving storage     Health counters
      (SQLite + Drizzle)
                    |
          Query API / live updates
                    |
             Vue observability UI
```

Phase 1 implemented the receiver in `server/` with OTLP/HTTP JSON and protobuf, OTLP/gRPC protobuf, and in-memory storage; both transports shared the normalizer and store. The deterministic mock posted through HTTP, and the Vue console read `GET /v1/traces` and rendered a span tree. Phase 2 replaces the in-memory store with SQLite via Drizzle (ADR 0003), with versioned migrations and ingestion-time `runs`/`tool_calls` projections. The normalized run-push contract ([run-push-contract.md](run-push-contract.md)), user-owned integration profiles (Decision 0002, ADR 0006), and run metrics with optional estimated cost (`GET /v1/runs/metrics`, Decisions 0003, 0004) are implemented. The Collector and live updates remain deferred.

## Responsibilities

### Integration profiles and user runtime

Profiles explain supported instrumentation, runtime/language versions, enabled signals, expected semantic attributes, export settings, and known limitations. They should not pull framework SDKs into the Agent Orchestrator runtime. Profiles are data consumed by the app, not connector code: users own and edit them, and Agent Orchestrator does not maintain per-provider adapters or pull connectors (Decision 0002).

### Ingestion edge

An OpenTelemetry Collector is the target OTLP receiver and generic processing edge. For Phase 1, the Node.js application in `server/` exposes the authenticated OTLP/HTTP and OTLP/gRPC receivers directly; the Collector is added when shared batching, TLS termination, or load justifies it (ADR 0001). A Collector can receive standard signals and apply bounded processing such as batching, memory limits, and configured redaction. It does not provide Agent Orchestrator's tenant-aware connection management, persistent query model, mapping UI, or product API.

Each credential must be resolved server-side to a trusted project, workspace, and data source. Do not trust tenant IDs supplied in OTLP resource attributes. Start with traces; add metrics/logs when retention, query, and privacy requirements are defined.

### Telemetry processing and storage

The application processing layer validates and preserves source identity/attributes, applies a versioned mapping, records data-source provenance, and creates normalized projections. Unknown attributes should not invalidate otherwise valid telemetry. Raw content fields that can contain prompts, responses, or tool data are excluded or redacted by default. Ingestion payloads are validated with Zod at the HTTP/gRPC boundary ([ADR 0005](../adr/0005-zod-validation.md)); envelope errors reject the request, while invalid individual spans or runs are counted and reported as partial success.

The system should distinguish receipt at the edge from successful normalization and persistence. Health is based on valid telemetry arriving and being processed, not merely endpoint reachability.

Phase 1 stored traces in memory and bound every record to a server-side `workspace_id`/`project_id`. Phase 2 replaces this with SQLite through Drizzle (ADR 0003): a durable file selected by `AO_DB_PATH`, versioned migrations in `server/drizzle/`, and ingestion-time projections into `runs` and `tool_calls` from standard `gen_ai.*` conventions. Sources that cannot emit OTLP push normalized runs through `POST /v1/runs` ([contract](run-push-contract.md)); repeat pushes update by `runId`. Retention is user-configured (`AO_RETENTION_DAYS`, default 7) and enforced server-side at startup and hourly. Raw prompt, response, and tool content stay out by default.

Integration profiles are user-editable, versioned JSON data (`config/integration-profiles.json`, ADR 0006) served read-only at `GET /v1/integrations/profiles`. Each profile declares signal capabilities, setup guidance, mapping suggestions, and limitations. Profiles are not executable connectors and do not change ingestion behavior.

### Frontend

The Vue console provides trace exploration in Phase 1: a trace list plus a span tree with status, timing, and attributes. Phase 2 adds a read-only Integrations view listing profile capabilities, setup steps, and mapping suggestions, plus a run metrics view over agents, models, tools, errors, reported tokens, and estimated cost when pricing is configured. Trends, management of Integrations/Data Sources, agent overview, activity, execution interpretation, and agent presentation settings come later. Use a span tree when parent-child telemetry exists; only render a workflow graph when enough explicit topology is present. GSAP animations must be driven by real events/state and must not imply missing relationships.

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
- The Phase 1 query endpoint is unauthenticated unless `AO_QUERY_TOKEN` is set; the server binds `127.0.0.1` by default and the console does not embed tokens.
- Bind tenant identity from authenticated connection metadata; isolate every query and stored record by tenant/source.
- Apply TLS, request and decompressed-payload limits, quotas, rate limits, redaction, retention, and bounded backpressure. Retention is a user setting enforced server-side.
- Do not store prompt/response/tool payloads by default.
- Keep accepted/rejected/processed counts and last-seen timestamps by source and signal.
- Add durable queueing or more signals only after load/reliability requirements justify them.

## Legacy code and migration

The legacy demo is frozen at tag `v0.1.0-demo`. Its `src/` is replaced wholesale for v2; the tag is the reference snapshot, not a code base to patch. No deployment container is defined; containerization is deferred until the runtime and storage topology are decided.

## Open decisions

- Collector topology and per-source authentication implementation (deferred past Phase 1).
- PostgreSQL and durable queueing for hosted or multi-workspace scale; SQLite is the prototype choice (ADR 0003).
- Refining the normalized span projection and the edge cases of run/tool extraction from `gen_ai.*` attributes beyond the initial `invoke_agent` and `execute_tool` mapping.
- Trend/time-window metrics, cost UI polish, and the integration-profile schema evolution. Base cost semantics are defined in Decision 0004.
- Mapping migration/reprocessing behavior after a mapping changes.
- Multi-workspace/project provisioning and isolation beyond the Phase 1 single-workspace posture.
- Live-update transport from backend to the Vue console.
- Profile capability matrix by framework, SDK version, and language.
- Metrics/logs scope beyond initial trace ingestion.
