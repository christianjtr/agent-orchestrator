export interface OtlpAttributeValue {
	stringValue?: string;
	boolValue?: boolean;
	intValue?: string | number;
	doubleValue?: number;
	arrayValue?: { values?: OtlpAttributeValue[] };
	kvlistValue?: { values?: OtlpAttribute[] };
	bytesValue?: string;
}

export interface OtlpAttribute {
	key?: string;
	value?: OtlpAttributeValue;
}

export interface StoredSpan {
	workspaceId: string;
	projectId: string;
	dataSourceId: string;
	traceId: string;
	spanId: string;
	parentSpanId: string | null;
	name: string;
	kind: number | string | null;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	status: { code: number | string | null; message: string | null };
	resourceAttributes: OtlpAttribute[];
	scope: { name: string | null; version: string | null };
	attributes: OtlpAttribute[];
	receivedAt: string;
}

export interface TraceSummary {
	traceId: string;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	spans: StoredSpan[];
}

export interface StoreCounters {
	acceptedRequests: number;
	rejectedRequests: number;
	acceptedSpans: number;
	rejectedSpans: number;
	lastSeenAt: string | null;
	storedSpans: number;
}

export interface TracesResponse {
	traces: TraceSummary[];
	counters: StoreCounters;
}

export type SignalCapability = "supported" | "beta" | "unverified" | "unsupported";

export interface IntegrationSignals {
	traces: SignalCapability;
	metrics: SignalCapability;
	logs: SignalCapability;
}

export interface MappingSuggestion {
	sourceAttribute: string;
	targetField: string;
	required: boolean;
	note?: string;
}

export interface IntegrationProfile {
	id: string;
	version: string;
	name: string;
	description: string;
	docsUrl?: string;
	signals: IntegrationSignals;
	setupSteps: string[];
	mappingSuggestions: MappingSuggestion[];
	limitations: string[];
}

export interface IntegrationProfilesResponse {
	profiles: IntegrationProfile[];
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
