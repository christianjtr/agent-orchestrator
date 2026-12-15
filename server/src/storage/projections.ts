import type { NormalizedSpan, TelemetryAttribute, TelemetryAttributeValue } from "../domain.ts";
import type { NewRunRow, NewToolCallRow } from "./schema.ts";

/**
 * Derives runs and tool calls from standard `gen_ai.*` span attributes.
 * Missing attributes stay null; nothing is inferred beyond what the span provides.
 */
export function projectTelemetry(spans: NormalizedSpan[]): { runs: NewRunRow[]; toolCalls: NewToolCallRow[] } {
	const runs: NewRunRow[] = [];
	const toolCalls: NewToolCallRow[] = [];

	for (const span of spans) {
		const operation = stringAttribute(span.attributes, "gen_ai.operation.name");
		if (operation === "invoke_agent") {
			runs.push({
				...source(span),
				runId: span.spanId,
				source: "span",
				agentName: stringAttribute(span.attributes, "gen_ai.agent.name"),
				operationName: operation,
				provider: stringAttribute(span.attributes, "gen_ai.provider.name") ?? stringAttribute(span.attributes, "gen_ai.system"),
				model: stringAttribute(span.attributes, "gen_ai.request.model") ?? stringAttribute(span.attributes, "gen_ai.response.model"),
				inputTokens: intAttribute(span.attributes, "gen_ai.usage.input_tokens"),
				outputTokens: intAttribute(span.attributes, "gen_ai.usage.output_tokens"),
			});
		} else if (operation === "execute_tool") {
			toolCalls.push({
				...source(span),
				toolName: stringAttribute(span.attributes, "gen_ai.tool.name"),
			});
		}
	}

	return { runs, toolCalls };
}

function source(span: NormalizedSpan) {
	return {
		workspaceId: span.workspaceId,
		projectId: span.projectId,
		dataSourceId: span.dataSourceId,
		traceId: span.traceId,
		spanId: span.spanId,
		parentSpanId: span.parentSpanId,
		statusCode: span.status.code === null ? null : String(span.status.code),
		statusMessage: span.status.message,
		startTimeUnixNano: span.startTimeUnixNano,
		endTimeUnixNano: span.endTimeUnixNano,
		receivedAt: span.receivedAt,
	};
}

function stringAttribute(attributes: TelemetryAttribute[], key: string): string | null {
	const value = attributeValue(attributes, key);
	return typeof value?.stringValue === "string" ? value.stringValue : null;
}

function intAttribute(attributes: TelemetryAttribute[], key: string): number | null {
	const value = attributeValue(attributes, key)?.intValue;
	if (typeof value === "number") {
		return Number.isSafeInteger(value) ? value : null;
	}
	if (typeof value === "string" && /^\d+$/.test(value)) {
		const parsed = Number(value);
		return Number.isSafeInteger(parsed) ? parsed : null;
	}
	return null;
}

function attributeValue(attributes: TelemetryAttribute[], key: string): TelemetryAttributeValue | undefined {
	for (const attribute of attributes) {
		if (attribute.key === key) {
			return attribute.value;
		}
	}
	return undefined;
}
