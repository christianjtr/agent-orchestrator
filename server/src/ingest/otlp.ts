import { z } from "zod";
import type { IngestionResult, NormalizedSpan, TelemetryAttribute, TelemetrySource } from "../domain.ts";
import { invalidPayloadError, isRecord, timestampSchema, toAttributes } from "./validation.ts";

export interface OtlpSpan {
	traceId?: string;
	spanId?: string;
	parentSpanId?: string;
	name?: string;
	kind?: number | string;
	startTimeUnixNano?: string | number;
	endTimeUnixNano?: string | number;
	attributes?: TelemetryAttribute[];
	status?: { code?: number | string; message?: string };
	[key: string]: unknown;
}

export interface OtlpScopeSpans {
	scope?: { name?: string; version?: string };
	spans?: OtlpSpan[];
}

export interface OtlpResourceSpans {
	resource?: { attributes?: TelemetryAttribute[] };
	scopeSpans?: OtlpScopeSpans[];
}

export interface OtlpTraceRequest {
	resourceSpans?: OtlpResourceSpans[];
}

const TRACE_ID = /^[0-9a-f]{32}$/i;
const SPAN_ID = /^[0-9a-f]{16}$/i;

const traceRequestSchema = z.object({
	resourceSpans: z.array(
		z.object({
			resource: z.unknown().optional(),
			scopeSpans: z
				.array(
					z.object({
						scope: z.unknown().optional(),
						spans: z
							.array(z.unknown())
							.nullish()
							.transform((value) => value ?? []),
					}),
				)
				.nullish()
				.transform((value) => value ?? []),
		}),
	),
});

const spanSchema = z.object({
	traceId: z.string().regex(TRACE_ID),
	spanId: z.string().regex(SPAN_ID),
	name: z.string(),
	startTimeUnixNano: timestampSchema,
	endTimeUnixNano: timestampSchema,
	parentSpanId: z
		.unknown()
		.optional()
		.transform((value) => (typeof value === "string" && value.length > 0 ? value : null)),
	kind: z
		.unknown()
		.optional()
		.transform((value) => {
			return typeof value === "number" || typeof value === "string" ? value : null;
		}),
	status: z
		.unknown()
		.optional()
		.transform((value) => {
			const status = isRecord(value) ? value : {};
			return {
				code: typeof status.code === "number" || typeof status.code === "string" ? status.code : null,
				message: typeof status.message === "string" ? status.message : null,
			};
		}),
	attributes: z.unknown().optional().transform(toAttributes),
});

export function normalizeTraceRequest(body: unknown, source: TelemetrySource, receivedAt: string): IngestionResult<NormalizedSpan> {
	const parsed = traceRequestSchema.safeParse(body);
	if (!parsed.success) {
		throw invalidPayloadError(parsed.error);
	}

	const records: NormalizedSpan[] = [];
	let rejected = 0;

	for (const resourceSpans of parsed.data.resourceSpans) {
		const resourceAttributes = toAttributes(isRecord(resourceSpans.resource) ? resourceSpans.resource.attributes : undefined);

		for (const scopeEntry of resourceSpans.scopeSpans) {
			const scope = isRecord(scopeEntry.scope) ? scopeEntry.scope : {};

			for (const rawSpan of scopeEntry.spans) {
				const span = spanSchema.safeParse(rawSpan);
				if (!span.success) {
					rejected += 1;
					continue;
				}

				records.push({
					...source,
					...span.data,
					resourceAttributes,
					scope: {
						name: typeof scope.name === "string" ? scope.name : null,
						version: typeof scope.version === "string" ? scope.version : null,
					},
					receivedAt,
				});
			}
		}
	}

	return { records, rejected };
}
