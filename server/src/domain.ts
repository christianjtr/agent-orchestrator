/** Canonical telemetry records shared by ingestion, storage, and transport adapters. */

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

export interface TelemetrySource {
	workspaceId: string;
	projectId: string;
	dataSourceId: string;
}

/** A normalized OTLP span, already bound to a server-side source. */
export interface StoredSpan extends TelemetrySource {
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

/** A run pushed through `POST /v1/runs`, before storage mapping. */
export interface NormalizedRun extends TelemetrySource {
	runId: string;
	traceId: string | null;
	agentName: string | null;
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

/** Accepts a decimal string or safe non-negative integer and normalizes it to a string. */
export function parseTimestamp(value: unknown): string | null {
	if (typeof value === "string" && /^\d{1,20}$/.test(value)) {
		return value;
	}
	if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
		return String(value);
	}
	return null;
}
