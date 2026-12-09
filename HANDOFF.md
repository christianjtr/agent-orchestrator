# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 foundation decisions.
- **Active branch:** `docs/architecture/phase-1-foundation`.
- **Current task:** Record the accepted Phase 1 technical decisions before writing v2 code.
- **Status:** The bootstrap is merged to `main` (PR #1). ADR 0001 is accepted (staged OTLP/HTTP ingestion) and ADR 0002 is accepted (Node.js + TypeScript backend, in-memory spike storage, single-workspace tenancy-ready posture). No v2 application or ingestion code exists. The legacy `src/` will be replaced wholesale and is not being patched.

## 2. Completed Work

- Tagged the legacy snapshot as `v0.1.0-demo` (annotated) and published the tag to `origin`.
- Merged the bootstrap docs to `main` via PR #1.
- Accepted ADR 0001: OTLP/HTTP traces first; the app receives OTLP directly in Phase 1; Collector is the deferred target edge.
- Accepted ADR 0002: Node.js + TypeScript backend, in-memory Phase 1 storage, single-workspace tenancy-ready schema.
- Captured the self-service OTLP direction and the requirement that the mock use the same ingestion path.
- Verified the legacy unit tests and production build; both pass.
- Ran a full repository audit. Decision: do not patch the legacy app; replacing `src/` removes its findings.

## 3. Remaining Work

### Required next steps

- Review and commit this decision-record branch.
- Start the Phase 1 implementation on a new branch, replacing the legacy `src/` scaffold.
- Decide how to handle the pnpm policy that blocks the `esbuild` install script; do not approve dependency build scripts without review.
- Re-verify `pnpm lint`, `pnpm lint:css`, and `pnpm build` on the new code. The current Biome panic and Stylelint errors belong to legacy files and should disappear with the replacement.

### Outstanding design work

- Choose the durable storage engine (PostgreSQL is the leading candidate), retention, and whether a queue is required.
- Define credential lookup, tenant binding, and redaction details.
- Choose the backend-to-console live-update transport.
- Define the first canonical trace/span projection and mapping schema.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.

### Legacy baseline validation (not re-run)

These results describe the frozen legacy code only.

- `pnpm test --run`: passed (1 file, 2 tests).
- `pnpm build`: passed (`vue-tsc -b` and Vite production build).
- `pnpm lint`: failed after a Biome internal parser panic in `src/components/AgentStatusBoard.vue`; diagnostics also appeared for legacy source.
- `pnpm lint:css`: failed with 37 style errors in the existing `src/styles` files.
- `pnpm install --frozen-lockfile`: exited nonzero with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; dependencies were linked and the lockfile was not changed.
- The legacy mock is timer-based and does not exercise OTLP.

## 4. Blockers and Dependencies

- The decision-record branch is not yet committed or pushed.
- No persistent storage or ingestion service exists yet; Phase 1 storage is deliberately in-memory.
- Ingestion credentials must resolve server-side to a trusted workspace/project; client-supplied tenant attributes must not be trusted.
- The direct Claude API and LangGraph JavaScript instrumentation profiles need capability verification before being advertised.

## 5. Validation Status

No v2 code exists yet, so there is nothing to validate for the new product. This change is documentation only; the results in Section 3 describe the frozen legacy app and were not re-run.

## 6. Git Status

- **Branch:** `docs/architecture/phase-1-foundation`, created from `main` at `8b6ff19`.
- **Modified/created:** ADR 0001 status and Phase 1 note, ADR 0002 (new), ADR index, architecture overview, memory, roadmap, and this handoff.
- **Tag:** `v0.1.0-demo` is published on `origin`.
- **Review:** pending human review; nothing staged or committed on this branch.

## 7. Recommended Next Action

Review and commit this decision-record branch, then create the Phase 1 implementation branch and start the OTLP/HTTP receiver plus deterministic mock on the same path. Do not repair legacy code; it is frozen at `v0.1.0-demo`.
