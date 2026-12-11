import { InvalidPayloadError, parseTimestamp, type TelemetrySource } from "./otlp.ts";
import type { NewRunRow } from "./schema.ts";

const MAX_ID_LENGTH = 256;
const MAX_TEXT_LENGTH = 512;

/**
 * Normalized run-push contract: `POST /v1/runs`.
 * Sources that cannot emit OTLP push runs directly. Unknown or malformed required fields are
 * rejected per run; optional fields are stored as null when absent or invalid.
 */
export function normalizeRunPush(body: unknown, source: TelemetrySource, receivedAt: string): { runs: NewRunRow[]; rejected: number } {
	if (!isRecord(body)) {
		throw new InvalidPayloadError("Request body must be a JSON object");
	}
	if (!Array.isArray(body.runs)) {
		throw new InvalidPayloadError("runs must be an array");
	}

	const runs: NewRunRow[] = [];
	let rejected = 0;

	for (const raw of body.runs) {
		const run = normalizeRun(raw, source, receivedAt);
		if (run) {
			runs.push(run);
		} else {
			rejected += 1;
		}
	}

	return { runs, rejected };
}

function normalizeRun(raw: unknown, source: TelemetrySource, receivedAt: string): NewRunRow | null {
	if (!isRecord(raw)) {
		return null;
	}

	const runId = boundedString(raw.runId, MAX_ID_LENGTH);
	const start = parseTimestamp(raw.startTimeUnixNano);
	const end = parseTimestamp(raw.endTimeUnixNano);
	if (runId === null || start === null || end === null) {
		return null;
	}

	return {
		...source,
		runId,
		source: "push",
		traceId: boundedString(raw.traceId, MAX_ID_LENGTH),
		spanId: null,
		parentSpanId: null,
		agentName: boundedString(raw.agentName, MAX_TEXT_LENGTH),
		operationName: null,
		model: boundedString(raw.model, MAX_TEXT_LENGTH),
		inputTokens: tokenCount(raw.inputTokens),
		outputTokens: tokenCount(raw.outputTokens),
		statusCode: statusCode(raw.statusCode),
		statusMessage: boundedString(raw.statusMessage, MAX_TEXT_LENGTH),
		startTimeUnixNano: start,
		endTimeUnixNano: end,
		receivedAt,
	};
}

function boundedString(value: unknown, max: number): string | null {
	return typeof value === "string" && value.trim().length > 0 && value.length <= max ? value : null;
}

function tokenCount(value: unknown): number | null {
	if (typeof value === "number") {
		return Number.isSafeInteger(value) && value >= 0 ? value : null;
	}
	if (typeof value === "string" && /^\d+$/.test(value)) {
		const parsed = Number(value);
		return Number.isSafeInteger(parsed) ? parsed : null;
	}
	return null;
}

function statusCode(value: unknown): string | null {
	if (typeof value === "number" || typeof value === "string") {
		return String(value);
	}
	return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
