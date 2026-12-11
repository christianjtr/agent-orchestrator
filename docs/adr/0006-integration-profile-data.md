# ADR 0006: Versioned Integration Profile Data

- **Date:** 2026-12-11
- **Status:** Accepted

## Context

Decision 0002 establishes that provider integration is user-owned and that profiles are versioned data, not executable connector code. The backend already stores an `integrations` table for future assignments, but there was no profile format, validation, or read path. The roadmap still lists the profile schema as undecided.

Without a schema, each setup guide or UI would invent its own shape, and unverified provider claims could leak into the product. The first slice must stay small: no management UI, no assignment to data sources, and no ingestion behavior change.

## Decision

- Ship a profile catalog as a JSON data file, `config/integration-profiles.json`, editable by the user. `AO_INTEGRATION_PROFILES_PATH` overrides the path.
- Validate the file at startup with Zod in `server/src/integrations/profiles.ts`. Invalid files or duplicate `id@version` pairs fail fast instead of serving partial data.
- Profile fields: `id`, `version` (semver), `name`, `description`, optional `docsUrl`, `signals` with an explicit capability per signal (`supported`, `beta`, `unverified`, `unsupported`), `setupSteps`, `mappingSuggestions` (`sourceAttribute`, `targetField`, `required`, optional `note`), and `limitations`.
- Expose a read-only catalog through `GET /v1/integrations/profiles`. It follows the query API's auth posture: public on localhost, `AO_QUERY_TOKEN` when configured.
- Keep mapping suggestions as guidance data only. Ingestion continues to normalize known `gen_ai.*` attributes; profiles do not execute mappings, detect providers, or create connectors.
- Start with one `generic-otlp` profile. Provider- and language-specific profiles are added as data after their documentation is verified.

## Consequences

- Users can add or edit profiles without code changes, and every profile declares its capabilities and limits explicitly.
- The schema is versioned per profile entry; multiple versions of the same `id` may coexist.
- A malformed file or schema error stops server startup; schema errors include the field path. This is preferable to silently serving incomplete guidance.
- The catalog is not tenant-scoped or persisted in SQLite yet; assignments remain future work in the reserved `integrations` table.
- No UI, connectivity wizard, mapping preview, or provider SDK is introduced by this record.
- Provider profiles must not claim support without verification; `unverified` and `beta` states are first-class values.

## Related records

- [Decision 0002 — Integration ownership and profiles](../decisions/0002-integration-ownership-and-profiles.md)
- [ADR 0001 — OTLP ingestion architecture](0001-otlp-ingestion-architecture.md)
- [ADR 0005 — Runtime validation with Zod and named HTTP status codes](0005-zod-validation.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/roadmap.md)
