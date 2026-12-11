# Development Handoff

## 1. Current Context

- **Milestone:** Phase 1 complete; Phase 2 in progress.
- **Active branch:** `feat/integrations/profiles` (from `origin/main` `cb190ad`).
- **Current task:** Versioned integration-profile catalog as data (ADR 0006).
- **Status:** Implementation and local validation complete. Pending full validation and human review/commit approval.

## 2. Completed Work

- Added `config/integration-profiles.json` with the `generic-otlp` profile: signal capabilities, setup steps, `gen_ai.*` mapping suggestions, and limitations. No provider-specific profiles yet.
- Added `server/src/integrations/profiles.ts`: Zod schema, `parseIntegrationProfiles`, file loader, `AO_INTEGRATION_PROFILES_PATH` override, and duplicate `id@version` rejection.
- Added read-only `GET /v1/integrations/profiles` with the query API's auth posture. `buildServer` now accepts an optional profile list; `index.ts` loads the catalog at startup.
- Added 6 tests: default catalog, file loading, invalid capability, duplicate versions, endpoint listing, and auth.
- Added ADR 0006 and linked it in `docs/adr/README.md`; updated `server/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, and `memory.md`.

## 3. Remaining Work

### Required next steps

- Run the full validation command set.
- Review and commit this branch.
- Then add verified provider- and language-specific profiles using the catalog format.

### Outstanding design work

- Integrations/Data Sources management, profile assignment, and scoped credential lifecycle.
- Generic OTLP setup and connectivity/valid-telemetry wizard.
- Metrics query API and dashboards over runs.
- PostgreSQL/queueing only if measured scale requires it (ADR 0003).
- Retention UI guidance, live updates, deployment topology.

### Known limitations

- The catalog is a single user-editable file; it is not tenant-scoped or stored in SQLite.
- Only `generic-otlp` is included. No provider capability is claimed without verification.
- Profiles are guidance data; they do not execute mappings, detect providers, or create connectors.
- Counters are in-memory and reset on restart; rows persist in SQLite.
- No TLS, Collector, durable queue, metrics UI, management UI, or live updates.
- Prompts, responses, tool inputs, and tool outputs are not stored or accepted.

## 4. Blockers and Dependencies

- None. Explicit commit approval required before staging/committing.

## 5. Validation Status

- `pnpm server:typecheck`: passed.
- `pnpm lint:server`: passed (30 files).
- `pnpm server:test`: passed, 8 files / 41 tests.
- `pnpm test --run`: passed, 9 files / 46 tests.
- `pnpm build`: passed.
- `pnpm lint` and `pnpm lint:css`: passed.
- `pnpm install --frozen-lockfile`: passed.
- Not run: manual server smoke (covered by route tests).

## 6. Git Status

- **Branch:** `feat/integrations/profiles` (tracking `origin/main`, `cb190ad`).
- **Changed:** `server/src/app.ts`, `server/src/index.ts`, `server/src/transport/http/context.ts`, `docs/adr/README.md`, `docs/architecture/overview.md`, `docs/roadmap/roadmap.md`, `memory.md`, `HANDOFF.md`.
- **Created:** `config/integration-profiles.json`, `server/src/integrations/profiles.ts`, `server/src/transport/http/integrations.ts`, `server/test/integrations.test.ts`, `docs/adr/0006-integration-profile-data.md`.
- **Review:** pending; nothing staged or committed.

## 7. Recommended Next Action

Review and, if approved, commit with:

`feat(integrations): add versioned integration profile catalog`

Then add provider-specific profiles as data after verifying their documentation.
