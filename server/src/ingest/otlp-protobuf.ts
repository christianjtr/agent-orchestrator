import * as protobuf from "protobufjs";
import type { TelemetryAttribute, TelemetryAttributeValue } from "../domain.ts";
import type { OtlpResourceSpans, OtlpSpan, OtlpTraceRequest } from "./otlp.ts";

// Minimal OTLP trace schema subset. Field numbers are the protocol contract; package names are local.
const SCHEMA = `
syntax = "proto3";
package opentelemetry.proto.collector.trace.v1;

message ExportTraceServiceRequest { repeated ResourceSpans resource_spans = 1; }
message ExportTraceServiceResponse { ExportTracePartialSuccess partial_success = 1; }
message ExportTracePartialSuccess { int64 rejected_spans = 1; string error_message = 2; }
message ResourceSpans { Resource resource = 1; repeated ScopeSpans scope_spans = 2; string schema_url = 3; }
message ScopeSpans { Scope scope = 1; repeated Span spans = 2; string schema_url = 3; }
message Resource { repeated KeyValue attributes = 1; uint32 dropped_attributes_count = 2; }
message Scope { string name = 1; string version = 2; repeated KeyValue attributes = 3; uint32 dropped_attributes_count = 4; }
message Span {
  bytes trace_id = 1;
  bytes span_id = 2;
  string trace_state = 3;
  bytes parent_span_id = 4;
  string name = 5;
  int32 kind = 6;
  fixed64 start_time_unix_nano = 7;
  fixed64 end_time_unix_nano = 8;
  repeated KeyValue attributes = 9;
  uint32 dropped_attributes_count = 10;
  repeated Event events = 11;
  uint32 dropped_events_count = 12;
  repeated Link links = 13;
  uint32 dropped_links_count = 14;
  Status status = 15;
  fixed32 flags = 16;
}
message Event { fixed64 time_unix_nano = 1; string name = 2; repeated KeyValue attributes = 3; uint32 dropped_attributes_count = 4; }
message Link { bytes trace_id = 1; bytes span_id = 2; string trace_state = 3; repeated KeyValue attributes = 4; uint32 dropped_attributes_count = 5; fixed32 flags = 6; }
message Status { string message = 2; int32 code = 3; }
message KeyValue { string key = 1; AnyValue value = 2; }
message AnyValue {
  oneof value {
    string string_value = 1;
    bool bool_value = 2;
    int64 int_value = 3;
    double double_value = 4;
    ArrayValue array_value = 5;
    KeyValueList kvlist_value = 6;
    bytes bytes_value = 7;
  }
}
message ArrayValue { repeated AnyValue values = 1; }
message KeyValueList { repeated KeyValue values = 1; }
`;

const ROOT = protobuf.parse(SCHEMA).root;
const ExportTraceServiceRequest = ROOT.lookupType("opentelemetry.proto.collector.trace.v1.ExportTraceServiceRequest");
const ExportTraceServiceResponse = ROOT.lookupType("opentelemetry.proto.collector.trace.v1.ExportTraceServiceResponse");

/** OTLP export response. A missing `partialSuccess` means every span was accepted. */
export interface TraceExportResponse {
	partialSuccess?: {
		rejectedSpans: number;
		errorMessage?: string;
	};
}

/** Decodes an OTLP/HTTP protobuf export request into the JSON-shaped model the normalizer already validates. */
export function decodeTraceRequest(body: Uint8Array): OtlpTraceRequest {
	const message = ExportTraceServiceRequest.decode(body);
	const raw = ExportTraceServiceRequest.toObject(message, {
		longs: String,
		enums: Number,
		bytes: String,
		defaults: false,
		arrays: true,
		objects: true,
	}) as Record<string, unknown>;

	const resourceSpans = records(raw.resourceSpans).map((entry): OtlpResourceSpans => {
		const resource = isRecord(entry.resource) ? entry.resource : undefined;
		return {
			resource: resource ? { attributes: attributes(resource.attributes) } : undefined,
			scopeSpans: records(entry.scopeSpans).map((scopeEntry) => {
				const scope = isRecord(scopeEntry.scope) ? scopeEntry.scope : undefined;
				return {
					scope: scope ? { name: stringOrUndefined(scope.name), version: stringOrUndefined(scope.version) } : undefined,
					spans: records(scopeEntry.spans).map(span),
				};
			}),
		};
	});

	return { resourceSpans };
}

/** Encodes a JSON-shaped trace request into OTLP protobuf. Used by tests and tooling. */
export function encodeTraceRequest(body: OtlpTraceRequest): Buffer {
	const message = {
		resourceSpans: (body.resourceSpans ?? []).map((resourceSpans) => ({
			resource: resourceSpans.resource ? { attributes: attributesToProto(resourceSpans.resource.attributes) } : undefined,
			scopeSpans: (resourceSpans.scopeSpans ?? []).map((scopeSpans) => ({
				scope: scopeSpans.scope ? { name: scopeSpans.scope.name, version: scopeSpans.scope.version } : undefined,
				spans: (scopeSpans.spans ?? []).map((value) => ({
					traceId: hexToBase64(value.traceId),
					spanId: hexToBase64(value.spanId),
					parentSpanId: hexToBase64(value.parentSpanId),
					name: value.name,
					kind: typeof value.kind === "number" ? value.kind : undefined,
					startTimeUnixNano: value.startTimeUnixNano === undefined ? undefined : String(value.startTimeUnixNano),
					endTimeUnixNano: value.endTimeUnixNano === undefined ? undefined : String(value.endTimeUnixNano),
					attributes: attributesToProto(value.attributes),
					status: value.status ? { code: typeof value.status.code === "number" ? value.status.code : undefined, message: value.status.message } : undefined,
				})),
			})),
		})),
	};

	return Buffer.from(ExportTraceServiceRequest.encode(ExportTraceServiceRequest.fromObject(message)).finish());
}

/** Encodes an OTLP export response. An empty response encodes to an empty message. */
export function encodeTraceResponse(body: TraceExportResponse = {}): Buffer {
	if (!body.partialSuccess) {
		return Buffer.alloc(0);
	}
	const message = ExportTraceServiceResponse.fromObject(body);
	return Buffer.from(ExportTraceServiceResponse.encode(message).finish());
}

/** Decodes an OTLP export response. Used by tests and tooling. */
export function decodeTraceResponse(body: Uint8Array): TraceExportResponse {
	const raw = ExportTraceServiceResponse.toObject(ExportTraceServiceResponse.decode(body), {
		longs: Number,
		defaults: false,
		objects: true,
	}) as Record<string, unknown>;
	const partial = isRecord(raw.partialSuccess) ? raw.partialSuccess : undefined;
	if (!partial) {
		return {};
	}
	return {
		partialSuccess: {
			rejectedSpans: numberOrUndefined(partial.rejectedSpans) ?? 0,
			errorMessage: stringOrUndefined(partial.errorMessage),
		},
	};
}

function span(raw: Record<string, unknown>): OtlpSpan {
	const status = isRecord(raw.status) ? raw.status : undefined;
	return {
		traceId: bytesToHex(raw.traceId),
		spanId: bytesToHex(raw.spanId),
		parentSpanId: bytesToHex(raw.parentSpanId) ?? "",
		name: stringOrUndefined(raw.name),
		kind: numberOrUndefined(raw.kind),
		startTimeUnixNano: stringOrUndefined(raw.startTimeUnixNano),
		endTimeUnixNano: stringOrUndefined(raw.endTimeUnixNano),
		attributes: attributes(raw.attributes),
		status: status ? { code: numberOrUndefined(status.code), message: stringOrUndefined(status.message) } : undefined,
	};
}

function attributes(value: unknown): TelemetryAttribute[] {
	return records(value)
		.map((entry): TelemetryAttribute => ({ key: stringOrUndefined(entry.key), value: anyValue(entry.value) }))
		.filter((attribute) => attribute.key !== undefined);
}

function anyValue(value: unknown): TelemetryAttributeValue | undefined {
	if (!isRecord(value)) {
		return undefined;
	}
	if (typeof value.stringValue === "string") {
		return { stringValue: value.stringValue };
	}
	if (typeof value.boolValue === "boolean") {
		return { boolValue: value.boolValue };
	}
	if (value.intValue !== undefined) {
		return { intValue: String(value.intValue) };
	}
	if (value.doubleValue !== undefined) {
		return { doubleValue: Number(value.doubleValue) };
	}
	if (isRecord(value.arrayValue)) {
		const values = records(value.arrayValue.values)
			.map(anyValue)
			.filter((item): item is TelemetryAttributeValue => item !== undefined);
		return { arrayValue: { values } };
	}
	if (isRecord(value.kvlistValue)) {
		return { kvlistValue: { values: attributes(value.kvlistValue.values) } };
	}
	if (typeof value.bytesValue === "string") {
		return { bytesValue: value.bytesValue };
	}
	return undefined;
}

function attributesToProto(value: TelemetryAttribute[] | undefined): unknown[] {
	return (value ?? []).map((attribute) => ({
		key: attribute.key,
		value: attribute.value,
	}));
}

function bytesToHex(value: unknown): string | undefined {
	if (typeof value !== "string" || value.length === 0) {
		return undefined;
	}
	return Buffer.from(value, "base64").toString("hex");
}

function hexToBase64(value: string | undefined): string | undefined {
	if (!value) {
		return undefined;
	}
	return Buffer.from(value, "hex").toString("base64");
}

function records(value: unknown): Record<string, unknown>[] {
	return Array.isArray(value) ? value.filter(isRecord) : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringOrUndefined(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function numberOrUndefined(value: unknown): number | undefined {
	return typeof value === "number" ? value : undefined;
}
