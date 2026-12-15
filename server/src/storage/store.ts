import { and, asc, count, gte, lt, lte, sql, type SQL } from "drizzle-orm";
import type { NormalizedRun, NormalizedSpan } from "../domain.ts";
import { type DatabaseHandle, openDatabase } from "./db.ts";
import { projectTelemetry } from "./projections.ts";
import { type NewRunRow, type RunRow, runs as runsTable, type SpanRow, spans as spansTable, type ToolCallRow, toolCalls as toolCallsTable } from "./schema.ts";
import type { PricingConfig } from "../pricing/pricing.ts";

export interface TraceSummary {
	traceId: string;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	spans: NormalizedSpan[];
}

export interface StoreCounters {
	acceptedRequests: number;
	rejectedRequests: number;
	acceptedSpans: number;
	rejectedSpans: number;
	acceptedRuns: number;
	rejectedRuns: number;
	lastSeenAt: string | null;
}

export interface RunMetrics {
	runs: number;
	errors: number;
	inputTokens: number;
	outputTokens: number;
}

export interface RunGroupMetrics extends RunMetrics {
	key: string | null;
}

export interface ToolGroupMetrics {
	key: string | null;
	calls: number;
	errors: number;
}

export interface CostSummary {
	estimatedInputCost: number | null;
	estimatedOutputCost: number | null;
	estimatedTotalCost: number | null;
	currency: string | null;
	pricingVersion: number | null;
	/** Models seen in runs that have no configured price. */
	unpricedModels: string[];
}

export interface RunGroupMetricsWithCost extends RunGroupMetrics {
	estimatedCost: number | null;
}

export interface MetricsWindow {
	from: string | null;
	to: string | null;
}

export interface MetricsBucket extends RunMetrics {
	bucketStart: string;
	estimatedCost: number | null;
}

export interface MetricsSummary {
	window: MetricsWindow;
	totals: RunMetrics & CostSummary;
	agents: RunGroupMetricsWithCost[];
	providers: RunGroupMetricsWithCost[];
	models: RunGroupMetricsWithCost[];
	tools: ToolGroupMetrics[];
	buckets: MetricsBucket[];
}

export interface TraceStoreOptions {
	dbPath: string;
	maxSpans: number;
	retentionDays: number;
}

/**
 * SQLite-backed trace store with Drizzle migrations applied on open.
 * Oldest spans are dropped once `maxSpans` is exceeded; `prune()` deletes rows older than `retentionDays`.
 */
export class TraceStore {
	readonly #store: DatabaseHandle;
	readonly #maxSpans: number;
	readonly #retentionDays: number;
	readonly #counters: StoreCounters = {
		acceptedRequests: 0,
		rejectedRequests: 0,
		acceptedSpans: 0,
		rejectedSpans: 0,
		acceptedRuns: 0,
		rejectedRuns: 0,
		lastSeenAt: null,
	};

	constructor(options: TraceStoreOptions) {
		this.#store = openDatabase(options.dbPath);
		this.#maxSpans = Math.max(1, options.maxSpans);
		this.#retentionDays = Math.max(1, options.retentionDays);
		this.prune();
	}

	add(spans: NormalizedSpan[]): void {
		const projected = projectTelemetry(spans);
		this.#store.db.transaction((tx) => {
			if (spans.length > 0) {
				tx.insert(spansTable).values(spans.map(toSpanRow)).run();
			}
			if (projected.runs.length > 0) {
				tx.insert(runsTable).values(projected.runs).run();
			}
			if (projected.toolCalls.length > 0) {
				tx.insert(toolCallsTable).values(projected.toolCalls).run();
			}
			trimToCap(tx, spansTable, this.#maxSpans);
			trimToCap(tx, runsTable, this.#maxSpans);
			trimToCap(tx, toolCallsTable, this.#maxSpans);
		});

		this.#counters.acceptedSpans += spans.length;
		if (spans.length > 0) {
			this.#counters.lastSeenAt = new Date().toISOString();
		}
	}

	recordRequest(accepted: boolean): void {
		if (accepted) {
			this.#counters.acceptedRequests += 1;
		} else {
			this.#counters.rejectedRequests += 1;
		}
	}

	recordRejectedSpans(count: number): void {
		this.#counters.rejectedSpans += count;
	}

	/**
	 * Inserts pushed runs, or updates them when the same source re-sends the same `runId`.
	 * Only rows from the run-push contract (`source = 'push'`) conflict; OTLP-derived runs are untouched.
	 */
	upsertRuns(records: NormalizedRun[]): void {
		if (records.length === 0) {
			return;
		}
		const rows = records.map(toPushRunRow);
		this.#store.db.transaction((tx) => {
			tx.insert(runsTable)
				.values(rows)
				.onConflictDoUpdate({
					target: [runsTable.workspaceId, runsTable.projectId, runsTable.dataSourceId, runsTable.runId],
					targetWhere: sql`source = 'push'`,
					set: {
						traceId: sql`excluded.trace_id`,
						agentName: sql`excluded.agent_name`,
						provider: sql`excluded.provider`,
						model: sql`excluded.model`,
						inputTokens: sql`excluded.input_tokens`,
						outputTokens: sql`excluded.output_tokens`,
						statusCode: sql`excluded.status_code`,
						statusMessage: sql`excluded.status_message`,
						startTimeUnixNano: sql`excluded.start_time_unix_nano`,
						endTimeUnixNano: sql`excluded.end_time_unix_nano`,
						receivedAt: sql`excluded.received_at`,
					},
				})
				.run();
			trimToCap(tx, runsTable, this.#maxSpans);
		});

		this.#counters.acceptedRuns += records.length;
		this.#counters.lastSeenAt = new Date().toISOString();
	}

	recordRejectedRuns(count: number): void {
		this.#counters.rejectedRuns += count;
	}

	/** Deletes rows received before the retention cutoff. Returns the number of deleted spans. */
	prune(now = new Date()): number {
		const cutoff = new Date(now.getTime() - this.#retentionDays * 86_400_000).toISOString();
		return this.#store.db.transaction((tx) => {
			const deletedSpans = tx.delete(spansTable).where(lt(spansTable.receivedAt, cutoff)).run().changes;
			tx.delete(runsTable).where(lt(runsTable.receivedAt, cutoff)).run();
			tx.delete(toolCallsTable).where(lt(toolCallsTable.receivedAt, cutoff)).run();
			return deletedSpans;
		});
	}

	/** Groups stored spans by trace, newest trace first. Spans inside a trace are ordered by start time. */
	traces(limit: number): TraceSummary[] {
		const groups = new Map<string, NormalizedSpan[]>();
		for (const span of this.spans) {
			const group = groups.get(span.traceId);
			if (group) {
				group.push(span);
			} else {
				groups.set(span.traceId, [span]);
			}
		}

		return [...groups.entries()]
			.map(([traceId, spans]) => {
				let start = spans[0].startTimeUnixNano;
				let end = spans[0].endTimeUnixNano;
				for (const span of spans) {
					if (compareNano(span.startTimeUnixNano, start) < 0) {
						start = span.startTimeUnixNano;
					}
					if (compareNano(span.endTimeUnixNano, end) > 0) {
						end = span.endTimeUnixNano;
					}
				}
				spans.sort((a, b) => compareNano(a.startTimeUnixNano, b.startTimeUnixNano));
				return { traceId, startTimeUnixNano: start, endTimeUnixNano: end, spans };
			})
			.sort((a, b) => compareNano(b.startTimeUnixNano, a.startTimeUnixNano))
			.slice(0, limit);
	}

	/** Run and tool-call aggregates over retained rows. Errors are OTLP status code 2. */
	metrics(pricing: PricingConfig | null = null, window: MetricsWindow = { from: null, to: null }): MetricsSummary {
		const db = this.#store.db;
		const runAggregates = {
			runs: count(),
			errors: sql<number>`coalesce(sum(case when ${runsTable.statusCode} = '2' then 1 else 0 end), 0)`,
			inputTokens: sql<number>`coalesce(sum(${runsTable.inputTokens}), 0)`,
			outputTokens: sql<number>`coalesce(sum(${runsTable.outputTokens}), 0)`,
		};
		const toolAggregates = {
			calls: count(),
			errors: sql<number>`coalesce(sum(case when ${toolCallsTable.statusCode} = '2' then 1 else 0 end), 0)`,
		};

		const runWhere = receivedAtWindow(runsTable.receivedAt, window);
		const toolWhere = receivedAtWindow(toolCallsTable.receivedAt, window);

		const totals = db.select(runAggregates).from(runsTable).where(runWhere).get();
		const agentRows = db
			.select({ agentName: runsTable.agentName, model: runsTable.model, ...runAggregates })
			.from(runsTable)
			.where(runWhere)
			.groupBy(runsTable.agentName, runsTable.model)
			.all();
		const providerRows = db
			.select({ key: runsTable.provider, model: runsTable.model, ...runAggregates })
			.from(runsTable)
			.where(runWhere)
			.groupBy(runsTable.provider, runsTable.model)
			.all();
		const models = db.select({ key: runsTable.model, ...runAggregates }).from(runsTable).where(runWhere).groupBy(runsTable.model).all();
		const tools = db
			.select({ key: toolCallsTable.toolName, ...toolAggregates })
			.from(toolCallsTable)
			.where(toolWhere)
			.groupBy(toolCallsTable.toolName)
			.all();

		const modelMetrics = models
			.map((row) => ({ key: row.key, ...toRunMetrics(row), ...estimateCost(row.key, row.inputTokens ?? 0, row.outputTokens ?? 0, pricing) }))
			.sort(compareRunGroups);
		const unpricedModels = pricing
			? modelMetrics
					.filter((row) => row.estimatedCost === null && (row.key !== null || row.inputTokens > 0 || row.outputTokens > 0))
					.map((row) => row.key ?? "(unknown)")
			: [];

		const bucketStart = sql<string>`strftime('%Y-%m-%dT00:00:00.000Z', ${runsTable.receivedAt})`;
		const bucketRows = db
			.select({ bucketStart, model: runsTable.model, ...runAggregates })
			.from(runsTable)
			.where(runWhere)
			.groupBy(bucketStart, runsTable.model)
			.all();

		return {
			window,
			totals: { ...toRunMetrics(totals), ...sumCosts(modelMetrics, pricing, unpricedModels) },
			agents: rollupAgentCosts(agentRows, pricing),
			providers: rollupProviderCosts(providerRows, pricing),
			models: modelMetrics,
			tools: tools
				.map((row) => ({ key: row.key, calls: row.calls, errors: row.errors ?? 0 }))
				.sort((a, b) => b.calls - a.calls || compareKeys(a.key, b.key)),
			buckets: rollupBucketCosts(bucketRows, pricing),
		};
	}

	get spans(): readonly NormalizedSpan[] {
		return this.#store.db.select().from(spansTable).orderBy(asc(spansTable.id)).all().map(fromSpanRow);
	}

	get runs(): readonly RunRow[] {
		return this.#store.db.select().from(runsTable).orderBy(asc(runsTable.id)).all();
	}

	get toolCalls(): readonly ToolCallRow[] {
		return this.#store.db.select().from(toolCallsTable).orderBy(asc(toolCallsTable.id)).all();
	}

	get storedSpans(): number {
		return this.#store.db.select({ value: count() }).from(spansTable).get()?.value ?? 0;
	}

	get counters(): Readonly<StoreCounters> {
		return { ...this.#counters };
	}

	close(): void {
		this.#store.close();
	}
}

function toRunMetrics(row: { runs: number; errors: number | null; inputTokens: number | null; outputTokens: number | null } | undefined): RunMetrics {
	return {
		runs: row?.runs ?? 0,
		errors: row?.errors ?? 0,
		inputTokens: row?.inputTokens ?? 0,
		outputTokens: row?.outputTokens ?? 0,
	};
}

function compareRunGroups(a: RunGroupMetrics, b: RunGroupMetrics): number {
	return b.runs - a.runs || compareKeys(a.key, b.key);
}

function receivedAtWindow(column: typeof runsTable.receivedAt | typeof toolCallsTable.receivedAt, window: MetricsWindow): SQL | undefined {
	const conditions: SQL[] = [];
	if (window.from) {
		conditions.push(gte(column, window.from));
	}
	if (window.to) {
		conditions.push(lte(column, window.to));
	}
	return conditions.length > 0 ? and(...conditions) : undefined;
}

function compareKeys(a: string | null, b: string | null): number {
	if (a === b) {
		return 0;
	}
	if (a === null) {
		return 1;
	}
	if (b === null) {
		return -1;
	}
	return a.localeCompare(b);
}

function estimateCost(
	model: string | null,
	inputTokens: number,
	outputTokens: number,
	pricing: PricingConfig | null,
): { estimatedCost: number | null } {
	if (!pricing || model === null) {
		return { estimatedCost: null };
	}
	const price = pricing.models[model];
	if (!price) {
		return { estimatedCost: null };
	}
	const cost = (inputTokens / 1_000_000) * price.inputPer1MTokens + (outputTokens / 1_000_000) * price.outputPer1MTokens;
	return { estimatedCost: roundCost(cost) };
}

function roundCost(value: number): number {
	return Math.round(value * 1_000_000) / 1_000_000;
}

function sumCosts(rows: Array<{ estimatedCost: number | null }>, pricing: PricingConfig | null, unpricedModels: string[]): CostSummary {
	if (!pricing) {
		return { estimatedInputCost: null, estimatedOutputCost: null, estimatedTotalCost: null, currency: null, pricingVersion: null, unpricedModels: [] };
	}
	// Totals are derived from per-model rows so a missing model price keeps the total null-safe.
	let total: number | null = 0;
	for (const row of rows) {
		if (row.estimatedCost === null) {
			// Only unknown-priced rows with actual usage make totals unknowable; handled via unpricedModels length.
			continue;
		}
		total = (total ?? 0) + row.estimatedCost;
	}
	if (unpricedModels.length > 0) {
		total = null;
	}
	return {
		estimatedInputCost: null,
		estimatedOutputCost: null,
		estimatedTotalCost: total === null ? null : roundCost(total),
		currency: pricing.currency,
		pricingVersion: pricing.version,
		unpricedModels,
	};
}

function rollupBucketCosts(
	rows: Array<{ bucketStart: string; model: string | null; runs: number; errors: number | null; inputTokens: number | null; outputTokens: number | null }>,
	pricing: PricingConfig | null,
): MetricsBucket[] {
	const groups = new Map<string, MetricsBucket & { hasUnpricedUsage: boolean }>();
	for (const row of rows) {
		const current = groups.get(row.bucketStart) ?? { bucketStart: row.bucketStart, runs: 0, errors: 0, inputTokens: 0, outputTokens: 0, estimatedCost: pricing ? 0 : null, hasUnpricedUsage: false };
		current.runs += row.runs;
		current.errors += row.errors ?? 0;
		current.inputTokens += row.inputTokens ?? 0;
		current.outputTokens += row.outputTokens ?? 0;
		const { estimatedCost } = estimateCost(row.model, row.inputTokens ?? 0, row.outputTokens ?? 0, pricing);
		if (pricing) {
			const hasUsage = (row.inputTokens ?? 0) > 0 || (row.outputTokens ?? 0) > 0;
			const missingPrice = estimatedCost === null && (row.model === null ? hasUsage : true);
			if (missingPrice) {
				current.hasUnpricedUsage = true;
				current.estimatedCost = null;
			} else if (!current.hasUnpricedUsage) {
				current.estimatedCost = (current.estimatedCost ?? 0) + (estimatedCost ?? 0);
			}
		}
		groups.set(row.bucketStart, current);
	}
	return [...groups.values()]
		.map((row) => ({
			bucketStart: row.bucketStart,
			runs: row.runs,
			errors: row.errors,
			inputTokens: row.inputTokens,
			outputTokens: row.outputTokens,
			estimatedCost: row.hasUnpricedUsage || row.estimatedCost === null ? null : roundCost(row.estimatedCost),
		}))
		.sort((a, b) => a.bucketStart.localeCompare(b.bucketStart));
}

function rollupAgentCosts(
	rows: Array<{ agentName: string | null; model: string | null; runs: number; errors: number | null; inputTokens: number | null; outputTokens: number | null }>,
	pricing: PricingConfig | null,
): RunGroupMetricsWithCost[] {
	const groups = new Map<string | null, RunGroupMetricsWithCost & { hasUnpricedUsage: boolean }>();
	for (const row of rows) {
		const key = row.agentName;
		const current = groups.get(key) ?? { key, runs: 0, errors: 0, inputTokens: 0, outputTokens: 0, estimatedCost: pricing ? 0 : null, hasUnpricedUsage: false };
		current.runs += row.runs;
		current.errors += row.errors ?? 0;
		current.inputTokens += row.inputTokens ?? 0;
		current.outputTokens += row.outputTokens ?? 0;
		const { estimatedCost } = estimateCost(row.model, row.inputTokens ?? 0, row.outputTokens ?? 0, pricing);
		if (pricing) {
			const hasUsage = (row.inputTokens ?? 0) > 0 || (row.outputTokens ?? 0) > 0;
			const missingPrice = estimatedCost === null && (row.model === null ? hasUsage : true);
			if (missingPrice) {
				current.hasUnpricedUsage = true;
				current.estimatedCost = null;
			} else if (!current.hasUnpricedUsage) {
				current.estimatedCost = (current.estimatedCost ?? 0) + (estimatedCost ?? 0);
			}
		}
		groups.set(key, current);
	}
	return [...groups.values()]
		.map((row) => ({
			key: row.key,
			runs: row.runs,
			errors: row.errors,
			inputTokens: row.inputTokens,
			outputTokens: row.outputTokens,
			estimatedCost: row.hasUnpricedUsage || row.estimatedCost === null ? null : roundCost(row.estimatedCost),
		}))
		.sort(compareRunGroups);
}

function rollupProviderCosts(
	rows: Array<{ key: string | null; model: string | null; runs: number; errors: number | null; inputTokens: number | null; outputTokens: number | null }>,
	pricing: PricingConfig | null,
): RunGroupMetricsWithCost[] {
	const groups = new Map<string | null, RunGroupMetricsWithCost & { hasUnpricedUsage: boolean }>();
	for (const row of rows) {
		const key = row.key;
		const current = groups.get(key) ?? { key, runs: 0, errors: 0, inputTokens: 0, outputTokens: 0, estimatedCost: pricing ? 0 : null, hasUnpricedUsage: false };
		current.runs += row.runs;
		current.errors += row.errors ?? 0;
		current.inputTokens += row.inputTokens ?? 0;
		current.outputTokens += row.outputTokens ?? 0;
		const { estimatedCost } = estimateCost(row.model, row.inputTokens ?? 0, row.outputTokens ?? 0, pricing);
		if (pricing) {
			const hasUsage = (row.inputTokens ?? 0) > 0 || (row.outputTokens ?? 0) > 0;
			const missingPrice = estimatedCost === null && (row.model === null ? hasUsage : true);
			if (missingPrice) {
				current.hasUnpricedUsage = true;
				current.estimatedCost = null;
			} else if (!current.hasUnpricedUsage) {
				current.estimatedCost = (current.estimatedCost ?? 0) + (estimatedCost ?? 0);
			}
		}
		groups.set(key, current);
	}
	return [...groups.values()]
		.map((row) => ({
			key: row.key,
			runs: row.runs,
			errors: row.errors,
			inputTokens: row.inputTokens,
			outputTokens: row.outputTokens,
			estimatedCost: row.hasUnpricedUsage || row.estimatedCost === null ? null : roundCost(row.estimatedCost),
		}))
		.sort(compareRunGroups);
}

function toPushRunRow(run: NormalizedRun): NewRunRow {
	return {
		...run,
		source: "push",
		spanId: null,
		parentSpanId: null,
		operationName: null,
	};
}

function toSpanRow(span: NormalizedSpan) {
	return {
		workspaceId: span.workspaceId,
		projectId: span.projectId,
		dataSourceId: span.dataSourceId,
		traceId: span.traceId,
		spanId: span.spanId,
		parentSpanId: span.parentSpanId,
		name: span.name,
		kind: span.kind === null ? null : JSON.stringify(span.kind),
		startTimeUnixNano: span.startTimeUnixNano,
		endTimeUnixNano: span.endTimeUnixNano,
		statusCode: span.status.code === null ? null : JSON.stringify(span.status.code),
		statusMessage: span.status.message,
		resourceAttributes: JSON.stringify(span.resourceAttributes),
		scopeName: span.scope.name,
		scopeVersion: span.scope.version,
		attributes: JSON.stringify(span.attributes),
		receivedAt: span.receivedAt,
	};
}

function fromSpanRow(row: SpanRow): NormalizedSpan {
	return {
		workspaceId: row.workspaceId,
		projectId: row.projectId,
		dataSourceId: row.dataSourceId,
		traceId: row.traceId,
		spanId: row.spanId,
		parentSpanId: row.parentSpanId,
		name: row.name,
		kind: decodeScalar(row.kind),
		startTimeUnixNano: row.startTimeUnixNano,
		endTimeUnixNano: row.endTimeUnixNano,
		status: { code: decodeScalar(row.statusCode), message: row.statusMessage },
		resourceAttributes: JSON.parse(row.resourceAttributes),
		scope: { name: row.scopeName, version: row.scopeVersion },
		attributes: JSON.parse(row.attributes),
		receivedAt: row.receivedAt,
	};
}

type Transaction = Parameters<Parameters<DatabaseHandle["db"]["transaction"]>[0]>[0];

function trimToCap(tx: Transaction, table: typeof spansTable | typeof runsTable | typeof toolCallsTable, maxRows: number): void {
	const total = tx.select({ value: count() }).from(table).get()?.value ?? 0;
	const overflow = total - maxRows;
	if (overflow > 0) {
		tx.run(sql`DELETE FROM ${table} WHERE id IN (SELECT id FROM ${table} ORDER BY id ASC LIMIT ${overflow})`);
	}
}

function decodeScalar<T extends number | string>(raw: string | null): T | null {
	return raw === null ? null : (JSON.parse(raw) as T);
}

function compareNano(a: string, b: string): number {
	const left = BigInt(a);
	const right = BigInt(b);
	return left < right ? -1 : left > right ? 1 : 0;
}
