# Roadmap

This roadmap describes work for the observability product. The legacy demo remains available at tag `v0.1.0-demo`. Phase 1 trace ingestion and a minimal trace console are implemented.

## Milestone 0 — Preserve and establish the baseline

**Status: Documentation bootstrap and baseline tooling complete.**

- [x] Preserve the legacy commit with a demo tag.
- [x] Establish project instructions, memory, handoff, and initial architecture/product records.
- [x] Verify the legacy production build and current unit tests.
- [x] Resolve the pnpm ignored-build-script policy so frozen installation exits cleanly (`allowBuilds` for `esbuild`).
- [x] Resolve the legacy Biome and Stylelint baseline failures by replacing the legacy `src/`; current lint and stylelint run clean.

## Phase 1 — Generic secure ingestion foundation

**Goal:** prove end-to-end trace ingestion without relying on an external provider or framework.

**Status: receiver (HTTP JSON/protobuf and gRPC protobuf), query API, trace console, mock, and health counters implemented; durable storage pending.**

Foundation decisions are accepted in ADR 0001 and ADR 0002: OTLP/HTTP trace ingestion received by a Node.js + TypeScript app, in-memory spike storage, and a single-workspace, tenancy-ready posture.

- [x] Define minimal source, credential, trace/span, and health boundaries.
- [x] Add OTLP/HTTP JSON trace ingestion and server-side tenant/source binding in the app.
- [x] Accept OTLP/HTTP protobuf trace encoding.
- [x] Add the OTLP gRPC transport.
- [x] Preserve source IDs and attributes; normalize a minimal supported field set.
- [x] Add a deterministic mock runtime that exports telemetry through the same authenticated OTLP path.
- [x] Show received, rejected, processed, and last-seen health information.
- [x] Expose stored traces to the console and render the span tree.
- [ ] Replace in-memory storage with a durable engine.

## Phase 2 — Self-service integrations

**Goal:** let users connect runtimes by following tested setup profiles without changing Agent Orchestrator.

- Add Integrations/Data Sources management and scoped credential lifecycle.
- Add Generic OTLP setup and a connectivity/valid-telemetry wizard.
- Add versioned capability profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph by language.
- Mark beta, unsupported, and unverified signal capabilities explicitly.
- Add observed-attribute discovery and mapping preview.

## Phase 3 — Agent identity and execution interpretation

**Goal:** make traces useful as agent/subagent activity while preserving uncertainty.

- Add versioned custom attribute mappings.
- Build product-owned agent profiles separate from source telemetry.
- Add automatic mapping suggestions and manual identity/avatar overrides.
- Reconstruct executions and handoffs only from explicit or well-supported relationships.
- Show provenance/confidence and gracefully fall back to trace/span views.
- Add avatar configuration and event-driven visual transitions.

## Phase 4 — More signals and operational hardening

**Goal:** expand only where user needs and load measurements justify it.

- Add metrics and log ingestion with per-signal privacy and retention controls.
- Add configurable retention, stronger redaction, quotas, and backpressure.
- Introduce durable queueing or horizontal scaling if reliability/volume requires it.
- Add workflow graph and analytics views when collected telemetry supports them.
- Evaluate cost estimates from available usage attributes; label them as estimates.

## Not yet decided

- Durable storage engine (PostgreSQL is the leading candidate), queue, deployment topology, and expected throughput.
- Multi-workspace/project provisioning and isolation beyond the Phase 1 single-workspace posture.
- Live-update transport from backend to the console.
- Reprocessing behavior after a mapping changes.
- Which language/runtime version is the first integration target.
- Which avatar upload formats and storage limits to support.
