# Roadmap

This roadmap describes work for the observability product. The legacy demo remains available at tag `v0.1.0-demo`. Phase 1 trace ingestion and a minimal trace console are implemented. Phase 2 is planned; its decisions are recorded in ADR 0003 and Decision 0002.

## Milestone 0 — Preserve and establish the baseline

**Status: Documentation bootstrap and baseline tooling complete.**

- [x] Preserve the legacy commit with a demo tag.
- [x] Establish project instructions, memory, handoff, and initial architecture/product records.
- [x] Verify the legacy production build and current unit tests.
- [x] Resolve the pnpm ignored-build-script policy so frozen installation exits cleanly (`allowBuilds` for `esbuild`).
- [x] Resolve the legacy Biome and Stylelint baseline failures by replacing the legacy `src/`; current lint and stylelint run clean.

## Phase 1 — Generic secure ingestion foundation

**Goal:** prove end-to-end trace ingestion without relying on an external provider or framework.

**Status: receiver (HTTP JSON/protobuf and gRPC protobuf), query API, trace console, mock, and health counters implemented; durable storage deferred to Phase 2.**

Foundation decisions are accepted in ADR 0001 and ADR 0002: OTLP/HTTP trace ingestion received by a Node.js + TypeScript app, in-memory spike storage, and a single-workspace, tenancy-ready posture.

- [x] Define minimal source, credential, trace/span, and health boundaries.
- [x] Add OTLP/HTTP JSON trace ingestion and server-side tenant/source binding in the app.
- [x] Accept OTLP/HTTP protobuf trace encoding.
- [x] Add the OTLP gRPC transport.
- [x] Preserve source IDs and attributes; normalize a minimal supported field set.
- [x] Add a deterministic mock runtime that exports telemetry through the same authenticated OTLP path.
- [x] Show received, rejected, processed, and last-seen health information.
- [x] Expose stored traces to the console and render the span tree.

## Phase 2 — Durable storage and self-service integrations

**Goal:** keep a short, user-configured history of traces and runs, and let users connect runtimes through profiles and a documented contract without changing Agent Orchestrator.

**Status: in progress. Durable SQLite storage, ingestion-time projections, the normalized run-push contract, retention, mock seeding, a validated versioned integration-profile catalog with generic and provider profiles, a read-only console view of profiles, and a run metrics API/dashboard with optional estimated cost are implemented (ADR 0003, ADR 0006, Decisions 0002–0004). Trends/time windows, profile assignment, management UI, language splits, and deeper provider verification remain pending.**

- [x] Replace in-memory storage with SQLite through Drizzle (`better-sqlite3`), with versioned migrations (ADR 0003).
- [x] Derive `runs` and `tool_calls` at ingestion from standard `gen_ai.*` conventions, without inventing missing fields.
- [x] Expose user-configured retention and enforce it server-side.
- [x] Add the documented normalized run-push contract (`POST /v1/runs`).
- [x] Reuse the deterministic mock to seed the local database.
- [x] Add a validated, versioned integration-profile catalog as data (schema + generic OTLP profile), served read-only.
- [x] Show profile capabilities, setup steps, mapping suggestions, and limitations in a read-only console view.
- [x] Add a metrics query API and read-only dashboard over runs: agents, models, tools, reported tokens, and errors.
- [x] Add cost estimation from user-provided pricing (Decision 0004); expose clearly in the Metrics UI.
- [x] Add time-window filter (`from`/`to`) and console presets for metrics (Decision 0005).
- [x] Add daily UTC trend buckets/series over the selected window (slice 1b.2).
- [x] Add provider field and provider usage aggregates in runs/metrics (reported from telemetry/run-push; never inferred) (slice B1).
- [x] Show provider usage/top section in Metrics UI (slice B2).
- [ ] Add Integrations/Data Sources management and scoped credential lifecycle.
- [ ] Add Generic OTLP setup and a connectivity/valid-telemetry wizard.
- [x] Add provider profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph using the catalog format, with explicitly conservative capabilities.
- [x] Mark beta, unsupported, and unverified signal capabilities explicitly.
- [ ] Split provider profiles by language and complete end-to-end verification with each runtime.
- [ ] Add observed-attribute discovery and mapping preview.

## Phase 3 — Agent identity and execution interpretation

**Goal:** make traces useful as agent/subagent activity while preserving uncertainty.

- [ ] Add versioned custom attribute mappings.
- [ ] Build product-owned agent profiles separate from source telemetry.
- [ ] Add automatic mapping suggestions and manual identity/avatar overrides.
- [ ] Reconstruct executions and handoffs only from explicit or well-supported relationships.
- [ ] Show provenance/confidence and gracefully fall back to trace/span views.
- [ ] Add avatar configuration and event-driven visual transitions.

## Phase 4 — More signals and operational hardening

**Goal:** expand only where user needs and load measurements justify it.

- [ ] Add metrics and log ingestion with per-signal privacy and retention controls.
- [ ] Add stronger redaction, quotas, and backpressure as needs are measured.
- [ ] Introduce durable queueing or horizontal scaling if reliability/volume requires it.
- [ ] Add workflow graph and analytics views when collected telemetry supports them.
- [x] Evaluate cost estimates from available usage attributes; label them as estimates (user-provided pricing, Decision 0004).

## Not yet decided

- PostgreSQL and durable queueing for hosted or multi-workspace scale; SQLite is the prototype choice (ADR 0003).
- Base aggregates/cost/window/bucket semantics are defined in Decisions 0003–0005. Cost UI polish and deeper trend views remain optional; next focus is slice 2 (Integrations/Data Sources management). The integration-profile catalog format is decided in ADR 0006, while untested provider runtimes and language-specific profile content remain open.
- Multi-workspace/project provisioning and isolation beyond the Phase 1 single-workspace posture.
- Live-update transport from backend to the console.
- Reprocessing behavior after a mapping changes.
- Which language/runtime version is the first integration target.
- Which avatar upload formats and storage limits to support.
