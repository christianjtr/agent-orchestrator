# Agent Orchestrator — Agent Instructions

## Product objective and boundaries

Agent Orchestrator is a visual, provider-agnostic observability console for multi-agent systems. It ingests and presents telemetry from user-owned runtimes.

- This product observes agent systems; it does not execute, orchestrate, or provide agents.
- Prefer OpenTelemetry/OTLP and OpenInference instrumentation over framework-specific backend adapters.
- Treat integration profiles as versioned setup guidance, capability declarations, and mapping suggestions.
- Provider integration is user-owned. Do not add per-provider backend adapters or pull connectors; extend ingestion through OTLP, the documented normalized run-push contract, or versioned integration-profile data.
- Preserve source telemetry and provenance alongside normalized fields.
- Never invent agent identities, execution relationships, metrics, or workflow edges when telemetry does not provide enough evidence.
- A deterministic mock runtime must be available without provider credentials and must exercise the same ingestion path as external sources.

## Architecture principles

- Keep transport, ingestion, normalization, storage/query, and presentation responsibilities separate.
- Treat all external telemetry as untrusted input. Validate payloads and enforce tenant identity from server-side credentials, not client-supplied attributes.
- Keep raw telemetry and presentation metadata separate. Agent names, roles, avatars, and manual overrides belong to product identity records.
- Make missing or inferred telemetry visible as such.
- Do not store prompts, model responses, tool inputs, or tool outputs by default. Redaction and retention must be explicit.
- GSAP animations must reflect real application state and events. Avoid animating every telemetry update; respect reduced-motion preferences and clean up animations with component lifecycle.
- Keep the initial implementation small. Add queues, extra signals, or other infrastructure only when a measured requirement justifies them.

The target architecture and Phase 1 decisions are recorded in `docs/architecture/overview.md`, `docs/adr/0001-otlp-ingestion-architecture.md`, `docs/adr/0002-backend-runtime-and-phase-1-storage.md`, and `docs/adr/0003-sqlite-durable-storage.md`; their implementation status must not be overstated.

## Coding and dependency conventions

- Use Vue 3, TypeScript, Vite, and the existing styling/tooling; use Node.js + TypeScript for the backend (ADR 0002). Change stack choices only with a new accepted decision.
- Follow the existing Biome, Stylelint, and TypeScript configuration. Keep changes scoped to the task.
- Validate data at trust boundaries and represent unknown telemetry without dropping otherwise valid records.
- Before using a library-specific API, check current documentation. Evaluate dependencies against the existing stack and record consequential choices in an ADR.
- Do not add framework SDKs as mandatory Agent Orchestrator runtime dependencies merely to support an integration profile.
- Keep secrets out of source, browser bundles, logs, documentation examples, and committed configuration.

## Git workflow

- `main` is the primary integration branch. Use one short-lived branch per coherent task.
- Branch names follow `<type>/<domain>/<short-description>`, for example `feat/ingestion/otlp-traces`.
- Inspect status, branches, existing work, and affected modules before starting. Never discard or overwrite unrelated work.
- Use Conventional Commits: `<type>(<scope>): <imperative description>`.
- Do not stage, commit, amend, rebase, or merge until the user has reviewed the complete diff and explicitly approved the commit.
- After approval, stage only reviewed files, inspect the staged diff, create the commit, and report its hash.
- Do not create parallel workstreams or delegate overlapping changes without explicit coordination and agreed file/interface ownership.

## Testing and validation

- Add tests for new behavior, especially ingestion validation, mapping, correlation, deduplication, and lifecycle transitions.
- Before completion, run relevant tests, type checking, linting, and build checks; report only commands actually executed.
- Do not weaken or remove tests to make a change pass.
- Verify the complete diff, including untracked files, for unrelated changes, generated files, secrets, and documentation drift.
- Verify the legacy baseline rather than assuming the demo builds or passes lint.

## Documentation and decisions

- Read this file, `memory.md`, `HANDOFF.md`, relevant ADRs, and product decisions before implementation.
- Keep `memory.md` concise and update it after meaningful project-level decisions or milestones.
- Maintain `HANDOFF.md` at the end of meaningful tasks, before pausing, and when blockers or plans change.
- Use numbered ADRs for cross-cutting technical decisions. Accepted ADRs are not silently rewritten; supersede them with a new record.
- Use `docs/decisions/` for product scope, terminology, UX, and feature behavior.
- Update architecture docs and the roadmap when implementation or accepted decisions change them.
- Keep documentation truthful about what is proposed, implemented, tested, and deployed.

## Definition of done and human approval

A task is ready for review only when its acceptance criteria, relevant tests, type checks, linting, build checks, and required documentation are complete or their limitations are explicit.

Before asking for review, report:

- Files created, changed, and deleted.
- What changed and why.
- Actual validation results.
- Remaining work and limitations.
- Current branch and Git status.
- A proposed Conventional Commit message.

Stop after presenting the review summary. Wait for explicit approval before any commit operation.
