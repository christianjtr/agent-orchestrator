# Decision 0004: Estimated Run Cost from User Pricing

- **Date:** 2026-12-14
- **Status:** Accepted

## Decision

Run cost is an **estimate** derived only from user-owned pricing data and reported token counts. Agent Orchestrator does not fetch provider prices and does not infer prices from model names.

- Pricing is configured as versioned JSON (`config/pricing.json` by default, override with `AO_PRICING_PATH`). Missing default file means no pricing configured.
- Each model price defines `inputPer1MTokens` and `outputPer1MTokens` in a declared `currency`. Keys match `runs.model` exactly.
- `GET /v1/runs/metrics` includes `estimatedCost` per agent/model row and `estimatedTotalCost`/`currency`/`pricingVersion`/`unpricedModels` in totals.
- A row with no configured price for its model (or unknown model with usage) has `estimatedCost: null`. Totals become `null` when any model with usage is unpriced; the response lists those models in `unpricedModels`.
- The console labels values as estimates and shows `—` when pricing is missing or a group is unpriced.

## Context

Decision 0003 left cost out because no pricing metadata existed. The next Phase 2 slice needed cost visibility without turning the product into a pricing source.

## Consequences

- Cost is transparent and reproducible from user-provided data, but only as accurate as that data.
- Exact model-name matching is simple and safe; aliases/mappings can be added later if needed.
- Trends/time windows remain separate work (slice 1b).

## Related records

- [Decision 0003 — Run metrics semantics](0003-run-metrics-semantics.md) (cost portion superseded by this decision)
- [Decision 0002 — Integration ownership and profiles](0002-integration-ownership-and-profiles.md)
- [Architecture overview](../architecture/overview.md)
- [Roadmap](../roadmap/ROADMAP.md)
