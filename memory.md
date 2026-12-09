# Project Memory

## Product and scope

Agent Orchestrator is a visual, provider-agnostic observability console for multi-agent systems. It ingests user-exported telemetry and helps inspect agents, traces, handoffs, failures, and resource use. It is not an agent runtime or orchestration framework.

Integration support should primarily be self-service instrumentation/configuration profiles over OpenTelemetry/OTLP and OpenInference, not one maintained backend adapter per framework. A deterministic mock must work without external providers and use the same ingestion path.

## Current milestone

**Bootstrap v2 documentation and preserve the legacy demo.** The legacy commit is tagged `v0.1.0-demo`. New setup work is on `chore/project/bootstrap-v2`. No v2 application or ingestion implementation exists yet.

## Proposed architecture

External runtime or mock → OTLP ingestion edge / OpenTelemetry Collector → validation, tenant binding, mapping and normalization → source-preserving storage and projections → query API / live updates → Vue console.

The Collector is a proposed standard protocol edge, not the product database or query API. Start with traces and OTLP/HTTP; add other signals and infrastructure only as justified. See `docs/architecture/overview.md` and proposed `docs/adr/0001-otlp-ingestion-architecture.md`.

## Legacy modules

- `src/App.vue`, `src/layout/`, `src/styles/`: single-page demo shell and styling.
- `src/components/`: agent cards, status board, log panel, and demo controls.
- `src/composables/useAgentData.ts`, `src/services/agentFeedService.ts`: local simulated state and updates.
- `src/infrastructure/websocket/mockWebSocket.ts`: timer-based mock transport, not a real WebSocket or OTLP receiver.
- `src/generators/agentGenerators.ts`, `src/types/`: random demo data and minimal `Agent`/`LogEntry` types.
- `src/composables/__tests__/useLogFiltering.test.ts`: the only test found during the initial assessment.

Reuse the visual shell selectively. Replace the random generator/transport; refactor the data flow and domain types.

## Technology and decisions

- Existing frontend: Vue 3, TypeScript, Vite, Tailwind CSS, Vitest, Biome, and Stylelint.
- Product scope is recorded in `docs/decisions/0001-product-scope.md`.
- OTLP Collector architecture remains **Proposed**, not Accepted; no database, queue, or deployment topology has been chosen.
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
