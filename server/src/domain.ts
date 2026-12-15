/** Canonical telemetry records shared by ingestion, storage, and transport adapters. */

/** OTLP AnyValue-shaped attribute value, kept opaque so raw telemetry is preserved. */
export interface TelemetryAttributeValue {
	stringValue?: string;
	boolValue?: boolean;
	intValue?: string | number;
	doubleValue?: number;
	arrayValue?: { values?: TelemetryAttributeValue[] };
	kvlistValue?: { values?: TelemetryAttribute[] };
	bytesValue?: string;
}

export interface TelemetryAttribute {
	key?: string;
	value?: TelemetryAttributeValue;
}

export interface TelemetrySource {
	workspaceId: string;
	projectId: string;
	dataSourceId: string;
}

export interface SpanStatus {
	code: number | string | null;
	message: string | null;
}

export interface InstrumentationScope {
	name: string | null;
	version: string | null;
}

/** A normalized OTLP span, already bound to a server-side source. */
export interface NormalizedSpan extends TelemetrySource {
	traceId: string;
	spanId: string;
	parentSpanId: string | null;
	name: string;
	kind: number | string | null;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	status: SpanStatus;
	resourceAttributes: TelemetryAttribute[];
	scope: InstrumentationScope;
	attributes: TelemetryAttribute[];
	receivedAt: string;
}

/** A run pushed through `POST /v1/runs`, before storage mapping. */
export interface NormalizedRun extends TelemetrySource {
	runId: string;
	traceId: string | null;
	agentName: string | null;
	provider: string | null;
	model: string | null;
	inputTokens: number | null;
	outputTokens: number | null;
	statusCode: string | null;
	statusMessage: string | null;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	receivedAt: string;
}

/** Result shared by every ingestion normalizer. Invalid entries are counted, not stored. */
export interface IngestionResult<T> {
	records: T[];
	rejected: number;
}

export class InvalidPayloadError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "InvalidPayloadError";
	}
}
