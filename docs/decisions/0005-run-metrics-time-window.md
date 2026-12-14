# Decision 0005: Run Metrics Time Window

- **Date:** 2026-12-14
- **Status:** Accepted

## Decision

`GET /v1/runs/metrics` accepts optional `from` and `to` ISO-8601 date-time query params. When present, aggregates include only rows whose `receivedAt` is within the inclusive window (`from <= receivedAt <= to`). Omitted bounds mean unbounded on that side; no params keeps the previous “all retained rows” behavior.

The response echoes the normalized window as `window: { from, to }` (ISO strings or `null`).

## Context

Decision 0003 defined aggregates over all retained rows with no time window. Operators need to inspect recent periods without changing retention.

## Consequences

- Windowing uses `receivedAt` (ingest time), not span start time, because it is always present and indexed-friendly.
- Invalid dates or `from > to` return `400`.
- Trend buckets remain follow-up work (slice 1b.2).

## Related records

- [Decision 0003 — Run metrics semantics](0003-run-metrics-semantics.md)
- [Roadmap](../roadmap/roadmap.md)
