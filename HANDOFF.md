# Development Handoff

## 1. Current Context

- **Milestone:** Bootstrap v2 and freeze the legacy demo.
- **Active branch:** `chore/project/bootstrap-v2`.
- **Current task:** Close the bootstrap docs and pause the legacy demo; the next task starts v2.
- **Status:** Legacy is frozen and published as tag `v0.1.0-demo`. Bootstrap docs are committed. No v2 application or ingestion code exists. The legacy app is intentionally paused: `src/` will be replaced, so its known bugs are not being fixed.

## 2. Completed Work

- Tagged the legacy snapshot as `v0.1.0-demo` (annotated) and published the tag to `origin`.
- Created branch `chore/project/bootstrap-v2` from the clean `main` branch.
- Added and committed project instructions, memory, architecture overview, a proposed ingestion ADR, product-scope decision, roadmap, and this handoff.
- Captured the self-service OTLP direction and the requirement that the mock use the same ingestion path.
- Verified the legacy unit tests and production build; both pass.
- Ran a full repository audit. Decision: do not patch the legacy app; replacing `src/` will remove its findings along with it. Only re-verify the lint gates on the new code.

## 3. Remaining Work

### Required next steps

- Push branch `chore/project/bootstrap-v2` to `origin` (needs explicit authorization).
- Start v2 on a new branch, replacing the legacy `src/` with the new scaffold.
- Decide how to handle the pnpm policy that blocks the `esbuild` install script; do not approve dependency build scripts without review.
- Re-verify `pnpm lint`, `pnpm lint:css`, and `pnpm build` on the new code. The current Biome panic and Stylelint errors belong to legacy files and are expected to disappear with the replacement.

### Outstanding design work

- Choose the initial storage technology and deployment topology.
- Define credential lookup, tenant binding, retention, and redaction details.
- Verify per-language setup profiles for Claude Agent SDK, OpenAI Agents SDK, and LangGraph.
- Define the first canonical trace/span projection and mapping schema.

### Legacy baseline validation (not re-run)

These results describe the frozen legacy code only.

- `pnpm test --run`: passed (1 file, 2 tests).
- `pnpm build`: passed (`vue-tsc -b` and Vite production build).
- `pnpm lint`: failed after a Biome internal parser panic in `src/components/AgentStatusBoard.vue`; diagnostics also appeared for legacy source.
- `pnpm lint:css`: failed with 37 style errors in the existing `src/styles` files.
- `pnpm install --frozen-lockfile`: exited nonzero with `ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`; dependencies were linked and the lockfile was not changed.
- The legacy mock is timer-based and does not exercise OTLP.

## 4. Blockers and Dependencies

- The bootstrap docs are committed; pushing the branch still needs explicit authorization.
- No persistent storage or ingestion service exists yet.
- Collector authentication must resolve each credential to a trusted source/workspace; client-supplied tenant attributes must not be trusted.
- The direct Claude API and LangGraph JavaScript instrumentation profiles need capability verification before being advertised.

## 5. Validation Status

No v2 code exists yet, so there is nothing to validate for the new product. The results in Section 3 describe the frozen legacy app only; they were not re-run.

## 6. Git Status

- **Branch:** `chore/project/bootstrap-v2`, clean.
- **Position:** two commits ahead of `origin/main`; the branch is **not pushed**.
- **Tag:** `v0.1.0-demo` is published on `origin` and points to the pre-bootstrap legacy commit.
- **Modified, untracked or staged files:** none.
- **Review:** committed docs are approved; this handoff update is pending review.

## 7. Recommended Next Action

Review and commit this handoff update, then push `chore/project/bootstrap-v2`. After that, create the v2 branch and start Phase 1 (OTLP trace ingestion plus a deterministic mock on the same path). Do not repair legacy code; it is frozen at `v0.1.0-demo`.
