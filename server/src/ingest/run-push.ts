import { z } from "zod";
import type { IngestionResult, NormalizedRun, TelemetrySource } from "../domain.ts";
import { invalidPayloadError, optionalBoundedString, optionalStatusCode, optionalTokenCount, timestampSchema } from "./validation.ts";

const MAX_ID_LENGTH = 256;
const MAX_TEXT_LENGTH = 512;

/**
 * Normalized run-push contract: `POST /v1/runs`.
 * Sources that cannot emit OTLP push runs directly. Unknown or malformed required fields are
 * rejected per run; optional fields are stored as null when absent or invalid.
 */
const runPushRequestSchema = z.object({
	runs: z.array(z.unknown()),
});

const runPushRunSchema = z.object({
	runId: z
		.string()
		.max(MAX_ID_LENGTH)
		.refine((value) => value.trim().length > 0),
	startTimeUnixNano: timestampSchema,
	endTimeUnixNano: timestampSchema,
	traceId: optionalBoundedString(MAX_ID_LENGTH),
	agentName: optionalBoundedString(MAX_TEXT_LENGTH),
	provider: optionalBoundedString(MAX_TEXT_LENGTH),
	model: optionalBoundedString(MAX_TEXT_LENGTH),
	inputTokens: optionalTokenCount,
	outputTokens: optionalTokenCount,
	statusCode: optionalStatusCode,
	statusMessage: optionalBoundedString(MAX_TEXT_LENGTH),
});

export function normalizeRunPush(body: unknown, source: TelemetrySource, receivedAt: string): IngestionResult<NormalizedRun> {
	const parsed = runPushRequestSchema.safeParse(body);
	if (!parsed.success) {
		throw invalidPayloadError(parsed.error);
	}

	const records: NormalizedRun[] = [];
	let rejected = 0;

	for (const raw of parsed.data.runs) {
		const run = runPushRunSchema.safeParse(raw);
		if (!run.success) {
			rejected += 1;
			continue;
		}

		records.push({ ...source, ...run.data, receivedAt });
	}

	return { records, rejected };
}
