import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { StatusCodes } from "http-status-codes";
import type { TelemetryAttribute } from "../domain.ts";
import type { OtlpTraceRequest } from "../ingest/otlp.ts";

const BASE_TIME_UNIX_NANO = 1_700_000_000_000_000_000n;

interface ScenarioSpan {
	name: string;
	parentIndex: number | null;
	offsetMs: number;
	durationMs: number;
	attributes: TelemetryAttribute[];
	status: { code: number; message?: string };
}

const SCENARIO: ScenarioSpan[] = [
	{
		name: "invoke_agent planner",
		parentIndex: null,
		offsetMs: 0,
		durationMs: 40,
		attributes: [
			stringAttribute("gen_ai.operation.name", "invoke_agent"),
			stringAttribute("gen_ai.agent.name", "planner"),
			stringAttribute("gen_ai.provider.name", "mock-provider"),
			stringAttribute("gen_ai.request.model", "mock-model"),
			intAttribute("gen_ai.usage.input_tokens", 120),
			intAttribute("gen_ai.usage.output_tokens", 32),
		],
		status: { code: 1 },
	},
	{
		name: "invoke_agent researcher",
		parentIndex: 0,
		offsetMs: 2,
		durationMs: 30,
		attributes: [
			stringAttribute("gen_ai.operation.name", "invoke_agent"),
			stringAttribute("gen_ai.agent.name", "researcher"),
			stringAttribute("gen_ai.provider.name", "mock-provider"),
			stringAttribute("gen_ai.request.model", "mock-model"),
			intAttribute("gen_ai.usage.input_tokens", 64),
			intAttribute("gen_ai.usage.output_tokens", 16),
		],
		status: { code: 1 },
	},
	{
		name: "execute_tool search",
		parentIndex: 1,
		offsetMs: 5,
		durationMs: 10,
		attributes: [stringAttribute("gen_ai.operation.name", "execute_tool"), stringAttribute("gen_ai.tool.name", "search")],
		status: { code: 1 },
	},
];

/** Deterministic OTLP/HTTP JSON payload for the same seed. */
export function buildTracePayload(seed = "demo"): OtlpTraceRequest {
	const traceId = hex(seed, "trace", 16);
	const spanIds = SCENARIO.map((_, index) => hex(seed, `span-${index}`, 8));

	return {
		resourceSpans: [
			{
				resource: {
					attributes: [
						stringAttribute("service.name", "agent-orchestrator-mock"),
						stringAttribute("telemetry.sdk.name", "agent-orchestrator-mock"),
						stringAttribute("telemetry.sdk.language", "typescript"),
					],
				},
				scopeSpans: [
					{
						scope: { name: "agent-orchestrator.mock", version: "0.1.0" },
						spans: SCENARIO.map((span, index) => ({
							traceId,
							spanId: spanIds[index],
							parentSpanId: span.parentIndex === null ? undefined : spanIds[span.parentIndex],
							name: span.name,
							kind: 1,
							startTimeUnixNano: (BASE_TIME_UNIX_NANO + BigInt(span.offsetMs) * 1_000_000n).toString(),
							endTimeUnixNano: (BASE_TIME_UNIX_NANO + BigInt(span.offsetMs + span.durationMs) * 1_000_000n).toString(),
							attributes: span.attributes,
							status: span.status,
						})),
					},
				],
			},
		],
	};
}

export async function sendMock(baseUrl: string, token: string, seed = "demo"): Promise<{ status: number; body: unknown }> {
	const response = await fetch(new URL("/v1/traces", baseUrl), {
		method: "POST",
		headers: {
			"content-type": "application/json",
			authorization: `Bearer ${token}`,
		},
		body: JSON.stringify(buildTracePayload(seed)),
	});
	const text = await response.text();
	let body: unknown = text;
	try {
		body = JSON.parse(text);
	} catch {
		// Keep the raw text for non-JSON responses.
	}
	return { status: response.status, body };
}

function stringAttribute(key: string, value: string): TelemetryAttribute {
	return { key, value: { stringValue: value } };
}

function intAttribute(key: string, value: number): TelemetryAttribute {
	return { key, value: { intValue: value } };
}

function hex(seed: string, label: string, bytes: number): string {
	return createHash("sha256")
		.update(`${seed}:${label}`)
		.digest("hex")
		.slice(0, bytes * 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const token = process.env.AO_INGEST_TOKEN;
	if (!token) {
		console.error("AO_INGEST_TOKEN is required");
		process.exit(1);
	}
	const host = process.env.AO_HOST ?? "127.0.0.1";
	const port = process.env.AO_PORT ?? "4318";
	const baseUrl = process.env.AO_BASE_URL ?? `http://${host}:${port}`;
	const result = await sendMock(baseUrl, token, process.env.AO_MOCK_SEED ?? "demo");
	console.log(JSON.stringify(result, null, 2));
	if (result.status !== StatusCodes.OK) {
		process.exit(1);
	}
}
