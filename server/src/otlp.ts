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

export interface OtlpSpan {
	traceId?: string;
	spanId?: string;
	parentSpanId?: string;
	name?: string;
	kind?: number | string;
	startTimeUnixNano?: string | number;
	endTimeUnixNano?: string | number;
	attributes?: OtlpAttribute[];
	status?: { code?: number | string; message?: string };
	[key: string]: unknown;
}

export interface OtlpScopeSpans {
	scope?: { name?: string; version?: string };
	spans?: OtlpSpan[];
}

export interface OtlpResourceSpans {
	resource?: { attributes?: OtlpAttribute[] };
	scopeSpans?: OtlpScopeSpans[];
}

export interface OtlpTraceRequest {
	resourceSpans?: OtlpResourceSpans[];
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

export type TelemetrySource = Pick<StoredSpan, "workspaceId" | "projectId" | "dataSourceId">;

export class InvalidPayloadError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "InvalidPayloadError";
	}
}

const TRACE_ID = /^[0-9a-f]{32}$/i;
const SPAN_ID = /^[0-9a-f]{16}$/i;

export function normalizeTraceRequest(body: unknown, source: TelemetrySource, receivedAt: string): { spans: StoredSpan[]; rejected: number } {
	if (!isRecord(body)) {
		throw new InvalidPayloadError("Request body must be a JSON object");
	}
	if (!Array.isArray(body.resourceSpans)) {
		throw new InvalidPayloadError("resourceSpans must be an array");
	}

	const spans: StoredSpan[] = [];
	let rejected = 0;

	for (const resourceSpans of body.resourceSpans) {
		if (!isRecord(resourceSpans)) {
			throw new InvalidPayloadError("resourceSpans entries must be objects");
		}
		const resourceAttributes = attributeArray(isRecord(resourceSpans.resource) ? resourceSpans.resource.attributes : undefined);
		const scopeSpans = resourceSpans.scopeSpans ?? [];
		if (!Array.isArray(scopeSpans)) {
			throw new InvalidPayloadError("scopeSpans must be an array");
		}

		for (const scopeEntry of scopeSpans) {
			if (!isRecord(scopeEntry)) {
				throw new InvalidPayloadError("scopeSpans entries must be objects");
			}
			const scope: Record<string, unknown> = isRecord(scopeEntry.scope) ? scopeEntry.scope : {};
			const rawSpans = scopeEntry.spans ?? [];
			if (!Array.isArray(rawSpans)) {
				throw new InvalidPayloadError("spans must be an array");
			}

			for (const rawSpan of rawSpans) {
				const span = normalizeSpan(rawSpan, source, receivedAt, {
					resourceAttributes,
					scope: {
						name: typeof scope.name === "string" ? scope.name : null,
						version: typeof scope.version === "string" ? scope.version : null,
					},
				});
				if (span) {
					spans.push(span);
				} else {
					rejected += 1;
				}
			}
		}
	}

	return { spans, rejected };
}

function normalizeSpan(raw: unknown, source: TelemetrySource, receivedAt: string, context: Pick<StoredSpan, "resourceAttributes" | "scope">): StoredSpan | null {
	if (!isRecord(raw)) {
		return null;
	}
	if (typeof raw.traceId !== "string" || !TRACE_ID.test(raw.traceId)) {
		return null;
	}
	if (typeof raw.spanId !== "string" || !SPAN_ID.test(raw.spanId)) {
		return null;
	}
	if (typeof raw.name !== "string") {
		return null;
	}

	const start = parseTimestamp(raw.startTimeUnixNano);
	const end = parseTimestamp(raw.endTimeUnixNano);
	if (start === null || end === null) {
		return null;
	}

	const status: Record<string, unknown> = isRecord(raw.status) ? raw.status : {};

	return {
		...source,
		traceId: raw.traceId,
		spanId: raw.spanId,
		parentSpanId: typeof raw.parentSpanId === "string" && raw.parentSpanId.length > 0 ? raw.parentSpanId : null,
		name: raw.name,
		kind: typeof raw.kind === "number" || typeof raw.kind === "string" ? raw.kind : null,
		startTimeUnixNano: start,
		endTimeUnixNano: end,
		status: {
			code: typeof status.code === "number" || typeof status.code === "string" ? status.code : null,
			message: typeof status.message === "string" ? status.message : null,
		},
		resourceAttributes: context.resourceAttributes,
		scope: context.scope,
		attributes: attributeArray(raw.attributes),
		receivedAt,
	};
}

export function parseTimestamp(value: unknown): string | null {
	if (typeof value === "string" && /^\d{1,20}$/.test(value)) {
		return value;
	}
	if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
		return String(value);
	}
	return null;
}

function attributeArray(value: unknown): OtlpAttribute[] {
	return Array.isArray(value) ? (value as OtlpAttribute[]) : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
