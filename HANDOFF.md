# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/integrations/provider-profiles` (from `origin/main` `ba6ff0a`).
- **Current task:** Provider integration profiles as versioned data.
- **Status:** Implementation and validation complete. Pending human review/commit approval.

## 2. Completed Work

- Added three profiles to `config/integration-profiles.json` using the existing catalog schema; no code or schema changes:
  - `claude-agent-sdk` — traces `beta`; setup through Claude Code's built-in OTLP export (`CLAUDE_CODE_ENABLE_TELEMETRY`, `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA`, `OTEL_*` variables). Verified against the Python and TypeScript SDK docs.
  - `openai-agents-sdk` — traces `unverified`; the Python SDK has built-in tracing but no documented OTLP exporter, so an application-owned `TracingExporter`/`TracingProcessor` is required. Only Python docs verified.
  - `langgraph` — traces `unverified`; the docs describe LangSmith tracing, not OTLP to a custom backend. Only Python docs verified.
- Provider profiles keep `mappingSuggestions` empty because their spans do not use `gen_ai.*`; limitations state that traces are stored but runs and tool calls are not projected.
- Added one test asserting the default catalog's conservative trace capability per profile. Server suite: 8 files / 42 tests; full suite: 9 files / 47 tests.
- Updated `docs/roadmap/roadmap.md`, `server/README.md` (including a truthful note that span attributes are stored as received), `memory.md`, and `HANDOFF.md`.

## 3. Remaining Work

### Required next steps

- Review and commit this branch.
- Split provider profiles by language and verify each runtime end to end before promoting capabilities beyond `beta`/`unverified`.

### Outstanding design work

- Integrations/Data Sources management, profile assignment, and scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Observed-attribute discovery and mapping preview.
- Metrics query API and dashboards over runs.
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, live updates, deployment topology.

### Known limitations

- Profiles are documentation-verified, not runtime-tested. Claude traces are beta; OpenAI and LangGraph are `unverified`.
- OpenAI and LangGraph require application-owned exporters; Agent Orchestrator provides no connector code.
- Provider spans use their own conventions, so `runs`/`tool_calls` are not projected from them.
- Only one profile per provider; language-specific splits are pending.
- The console refresh is on demand; no polling or live updates.
- Counters are in-memory and reset on restart; rows persist in SQLite.
- No TLS, Collector, durable queue, metrics UI, management UI, or workflow graph.
- Span attributes are stored as received; avoid exporting prompts, responses, or tool I/O.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (30 files).
- `pnpm server:test`: passed, 8 files / 42 tests.
- `pnpm test --run`: passed, 9 files / 47 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- `config/integration-profiles.json` parsed successfully.
- Not run: live export from any provider SDK (no credentials), manual browser smoke.

## 6. Git Status

- **Branch:** `feat/integrations/provider-profiles` (tracking `origin/main`, `ba6ff0a`).
- **Changed:** `config/integration-profiles.json`, `server/test/integrations.test.ts`, `docs/roadmap/roadmap.md`, `server/README.md`, `memory.md`, `HANDOFF.md`.
- **Created:** none.
- **Deleted:** none.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`feat(integrations): add provider integration profiles`

Then either split verified profiles by language, or start the metrics query API/dashboard over runs.
