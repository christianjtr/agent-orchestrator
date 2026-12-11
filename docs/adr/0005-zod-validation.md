# ADR 0005: Runtime Validation with Zod and Named HTTP Status Codes

- **Date:** 2026-12-11
- **Status:** Accepted

## Context

Ingestion payloads are untrusted input from OTLP/HTTP, OTLP/gRPC, and `POST /v1/runs`. Before this change, run-push validation and OTLP span parsing were hand-written checks spread across `ingest/otlp.ts` and `ingest/run-push.ts`. They were correct but repetitive, and the rules (required fields, optional-field fallbacks, partial success) were hard to read and easy to drift.

HTTP route adapters and tests also used bare numeric status codes (`200`, `400`, `401`), which hides intent and makes protocol-level changes noisy to review.

The backend must stay small: no schema-to-type generation pipeline, no validation framework layered over the transport, and no per-provider adapters.

## Decision

- Add `zod` as a server runtime dependency and use it only at ingestion trust boundaries: the OTLP envelope/span schema and the run-push request/run schema.

- Keep shared schemas and helpers in `server/src/ingest/validation.ts`:
  - `timestampSchema` normalizes a decimal string or safe non-negative integer to a string.
  - Optional run fields use `.optional().transform(...)`, storing invalid or missing values as `null`.
  - Attribute arrays stay opaque: only the container is validated, and raw entries are preserved.

- Use `safeParse` per run and per span so one invalid entry is counted in `rejected` while valid entries are stored. Envelope-level failures still throw `InvalidPayloadError` and map to `400`/`INVALID_ARGUMENT`.

- Move OTLP wire types (`OtlpSpan`, `OtlpScopeSpans`, `OtlpResourceSpans`, `OtlpTraceRequest`) into `ingest/otlp.ts`. Keep `domain.ts` provider-agnostic with canonical records, and rename `StoredSpan` to `NormalizedSpan` and `OtlpAttribute*` to `TelemetryAttribute*`.

- Add `http-status-codes` and import `StatusCodes` in HTTP adapters, the mock client, and HTTP tests instead of numeric literals. gRPC keeps its own `@grpc/grpc-js` status enum.

## Consequences

- Validation rules are declarative and colocated with the normalizers they protect; partial-success semantics are explicit.
- Invalid optional run fields still become `null` and are accepted; malformed required fields still reject only that run.
- Error `message` text changes, but response status codes, `invalid_payload`/`invalid_argument` codes, and stored data shape do not.
- Raw OTLP attributes remain unfiltered, so unknown or nested attributes do not drop telemetry.
- Two small runtime dependencies are added to the server. No Fastify type provider, `drizzle-zod`, config validation, or response schema is introduced.
- Numeric status literals remain in non-HTTP contexts (gRPC, test fixtures' expected payloads) where they are protocol values rather than response codes.

## Alternatives considered

- Keep hand-written validation: fewer dependencies, but duplicated rules and easier drift as ingestion paths grow.
- Fastify JSON Schema or a Zod type provider: adds transport coupling and schema duplication without changing normalizer behavior, which is shared with gRPC.
- Validate configuration and query parameters with Zod in the same pass: useful, but a separate concern from untrusted ingestion payloads; deferred.

## Related records

- [ADR 0004 — Server module boundaries and transport convention](0004-server-module-boundaries.md)
- [ADR 0001 — OTLP ingestion architecture](0001-otlp-ingestion-architecture.md)
- [Run-push contract](../architecture/run-push-contract.md)
- [Architecture overview](../architecture/overview.md)
