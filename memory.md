# Project Memory

## Product and scope

Agent Orchestrator is a visual, provider-agnostic observability console for multi-agent systems. It ingests user-exported telemetry and helps inspect agents, traces, handoffs, failures, and resource use. It is not an agent runtime or orchestration framework.

Integration support should primarily be self-service instrumentation/configuration profiles over OpenTelemetry/OTLP and OpenInference, not one maintained backend adapter per framework. A deterministic mock must work without external providers and use the same ingestion path.

## Current milestone

**Phase 1 foundation.** The legacy demo is frozen at tag `v0.1.0-demo` and published. Phase 1 decisions (OTLP/HTTP direct receiver, Node.js + TypeScript backend, in-memory spike storage, single-workspace tenancy-ready posture) are accepted in ADR 0001 and ADR 0002. No v2 application or ingestion code exists yet; the legacy `src/` will be replaced.

## Architecture

External runtime or mock → OTLP/HTTP receiver (Node.js + TypeScript app in Phase 1; OpenTelemetry Collector as the later edge) → validation, tenant binding, mapping and normalization → source-preserving storage and projections → query API / live updates → Vue console.

Phase 1 uses in-memory storage as a spike and binds every record to a server-side `workspace_id`/`project_id`. The Collector, a durable storage engine (PostgreSQL leading candidate), and the live-update transport are deferred. Start with traces and OTLP/HTTP; add other signals and infrastructure only as justified. See `docs/architecture/overview.md`, ADR 0001, and ADR 0002.

## Legacy modules

- `src/App.vue`, `src/layout/`, `src/styles/`: single-page demo shell and styling.
- `src/components/`: agent cards, status board, log panel, and demo controls.
- `src/composables/useAgentData.ts`, `src/services/agentFeedService.ts`: local simulated state and updates.
- `src/infrastructure/websocket/mockWebSocket.ts`: timer-based mock transport, not a real WebSocket or OTLP receiver.
- `src/generators/agentGenerators.ts`, `src/types/`: random demo data and minimal `Agent`/`LogEntry` types.
- `src/composables/__tests__/useLogFiltering.test.ts`: the only test found during the initial assessment.

Reference only: v2 replaces `src/` wholesale, so legacy findings are not being fixed. Do not copy the unsafe patterns found in the audit (user-regex filtering, `v-html` on telemetry, non-keyboard controls).

## Technology and decisions

- Existing frontend: Vue 3, TypeScript, Vite, Tailwind CSS, Vitest, Biome, and Stylelint.
- Backend runtime (Phase 1): Node.js + TypeScript, sharing pnpm/Vitest/Biome (ADR 0002).
- Product scope is recorded in `docs/decisions/0001-product-scope.md`.
- OTLP/HTTP trace ingestion is **Accepted** (ADR 0001), received by the app in Phase 1. Storage is **in-memory for the spike**; the durable engine, queue, and deployment topology remain open (ADR 0002).
- Runtime capabilities differ by language and SDK version. Claude Agent SDK traces were documented as beta; verify profile-specific support before claiming it.
- Agent presentation metadata (role, avatar, color, overrides) must remain separate from raw telemetry.

## Commands declared by the legacy package

- `pnpm dev`
- `pnpm build`
- `pnpm test`
- `pnpm lint`
- `pnpm lint:css`
- `pnpm check`
- `pnpm docker:build`

These are package scripts; their latest validation is recorded below. Dependencies are now linked in `node_modules`, although the frozen install exited nonzero because pnpm blocked an `esbuild` build script.

## Baseline validation

- `pnpm install --frozen-lockfile`: exit 1 with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; the lockfile stayed unchanged and dependencies were linked.
- `pnpm test --run`: passed, 1 file / 2 tests.
- `pnpm build`: passed, including `vue-tsc -b` and Vite production build.
- `pnpm lint`: failed; Biome reported an internal parser panic in `src/components/AgentStatusBoard.vue`, alongside diagnostics in legacy source.
- `pnpm lint:css`: failed with 37 existing style errors across `src/styles/_theme.css`, `_variables.css`, and `style.css`.

## Known constraints and open questions

- The legacy `Dockerfile` serves only static frontend assets; there is no backend, ingestion, persistence, auth, or multi-tenancy.
- The legacy build and current unit test pass; lint baselines are not clean.
- The current 200 ms throttle discards intermediate updates; random events are not a realistic multi-agent simulation.
- Decide deployment/tenant scale, storage, retention, credential lookup/revocation, and whether to introduce durable queueing after the ingestion spike.
- Verify instrumentation per runtime and language, especially direct Claude API and LangGraph JS.
- Keep raw prompt and tool content off by default; define redaction and retention before production ingestion.
