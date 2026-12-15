# Decision 0003: Run Metrics Semantics

- **Date:** 2026-12-11
- **Status:** Superseded by [0004 — Estimated run cost from user pricing](0004-estimated-run-cost.md) (cost semantics)

## Decision

The console shows run metrics through a read-only aggregate endpoint, `GET /v1/runs/metrics`, computed over the rows currently retained after retention and caps.

- An **error** is a run or tool call whose OTLP-compatible status code is `"2"` (ERROR). Unset, missing, and OK (`"0"`/`"1"`) are not errors.
- Token totals sum only reported `input_tokens` and `output_tokens`. A zero can mean no usage was reported; the UI labels the totals as reported values.
- Volumes group by `agentName`, `model`, and `toolName`. Rows without a value group under a `null` key and are shown as unknown.
- Groups are ordered by volume (runs or calls) descending, then by key ascending, with unknown groups last.
- **Cost is not calculated.** The product stores no pricing metadata, and it does not infer prices from provider names or model names. *(Superseded for cost by Decision 0004; other semantics in this record remain the historical baseline.)*
- This first slice has no time window or time series; aggregates cover all retained rows.

## Context

The roadmap calls for a metrics query API and dashboard over runs. Runs and tool calls already store the fields needed for volume, error, and token aggregates. Cost was listed as a possible metric, but there is no reliable, user-owned pricing source in the current data model.

Aggregate semantics must be explicit so the console does not present inferred numbers as measured values.

## Consequences

- The endpoint and dashboard can evolve without changing ingestion or the SQLite schema.
- Cost estimation needs a separate decision and user-provided pricing data before it is shown. (Addressed by Decision 0004.)
- Trend and time-window views can be added later without changing these base definitions.
- Metrics reflect retention and span caps, so historical totals can shrink after pruning.

## Related records

- [ADR 0003 — Durable storage with SQLite and Drizzle](../adr/0003-sqlite-durable-storage.md)
- [Decision 0001 — Product scope and integration philosophy](0001-product-scope.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/ROADMAP.md)
