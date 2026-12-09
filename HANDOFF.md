# Development Handoff

## 1. Current Context

- **Milestone:** Bootstrap v2 documentation and legacy preservation.
- **Active branch:** `chore/project/bootstrap-v2`.
- **Current task:** Establish operating instructions and initial architecture/product docs.
- **Status:** Documentation setup is complete and awaiting human review; no v2 application code has been implemented.

## 2. Completed Work

- Tagged the legacy snapshot as `v0.1.0-demo`.
- Created branch `chore/project/bootstrap-v2` from the clean `main` branch.
- Added project instructions, memory, architecture overview, a proposed ingestion ADR, product-scope decision, roadmap, and this handoff.
- Captured the self-service OTLP direction and the requirement that the mock use the same ingestion path.
- Verified the legacy unit tests and production build; both pass.

## 3. Remaining Work

### Required next steps

- Review the documentation-only diff and approve or correct the proposed architecture and product records.
- Decide how to handle the pnpm policy that blocks the `esbuild` install script; do not approve dependency build scripts without review.
- Track the existing lint failures separately; do not silently mix source cleanup into the bootstrap task.

### Outstanding design work

- Choose the initial storage technology and deployment topology.
- Define credential lookup, tenant binding, retention, and redaction details.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.
- Define the first canonical trace/span projection and mapping schema.

### Tests, validation, and technical debt

- `pnpm test --run`: passed (1 file, 2 tests).
- `pnpm build`: passed (`vue-tsc -b` and Vite production build).
- `pnpm lint`: failed after a Biome internal parser panic in `src/components/AgentStatusBoard.vue`; diagnostics also appeared for legacy source.
- `pnpm lint:css`: failed with 37 style errors in the existing `src/styles` files.
- `pnpm install --frozen-lockfile`: exited nonzero with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; dependencies were linked and the lockfile was not changed.
- The legacy mock is timer-based and does not exercise OTLP.

## 4. Blockers and Dependencies

- No blocker for documentation review.
- No persistent storage or ingestion service exists yet.
- Collector authentication must resolve each credential to a trusted source/workspace; client-supplied tenant attributes must not be trusted.
- The direct Claude API and LangGraph JavaScript instrumentation profiles need capability verification before being advertised.

## 5. Validation Status

- Tests: **passed**, 1 file / 2 tests.
- Type checking and build: **passed** as part of `pnpm build`.
- Biome lint: **failed** with an internal parser panic.
- CSS lint: **failed**, 37 legacy style errors.
- Frozen dependency install: **nonzero exit** because pnpm requires review of the `esbuild` build script.

## 6. Git Status

- **Branch:** `chore/project/bootstrap-v2`.
- **Tag:** `v0.1.0-demo` points to the pre-bootstrap legacy commit.
- **Modified tracked files:** None.
- **Untracked files:** `AGENTS.md`, `HANDOFF.md`, `memory.md`, `docs/architecture/overview.md`, `docs/adr/README.md`, `docs/adr/0001-otlp-ingestion-architecture.md`, `docs/decisions/README.md`, `docs/decisions/0001-product-scope.md`, `docs/roadmap/roadmap.md`.
- **Deleted files:** None.
- **Staged files:** None.
- **Commit:** None.
- **Review:** Human review required; no staging or commit has been performed.

## 7. Recommended Next Action

Review this documentation-only diff and the proposed ADR. After the architecture direction is accepted, define a separate, scoped OTLP ingestion spike; keep existing lint cleanup and pnpm build-script policy decisions out of that spike unless explicitly included.
