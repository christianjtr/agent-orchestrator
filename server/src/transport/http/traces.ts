import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { isAuthorized } from "../../auth.ts";
import { InvalidPayloadError } from "../../domain.ts";
import { normalizeTraceRequest } from "../../ingest/otlp.ts";
import { decodeTraceRequest } from "../../ingest/otlp-protobuf.ts";
import type { HttpContext } from "./context.ts";

const DEFAULT_QUERY_LIMIT = 100;
const MAX_QUERY_LIMIT = 500;

export function registerTraceRoutes(app: FastifyInstance, { config, store, source }: HttpContext): void {
	app.get("/v1/traces", async (request, reply) => {
		if (config.queryToken && !isAuthorized(request.headers.authorization, config.queryToken)) {
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		const limit = readLimit((request.query as { limit?: string }).limit);
		return {
			traces: store.traces(limit),
			counters: { ...store.counters, storedSpans: store.storedSpans },
		};
	});

	app.post("/v1/traces", async (request, reply) => {
		if (!isAuthorized(request.headers.authorization, config.ingestToken)) {
			store.recordRequest(false);
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		const receivedAt = new Date().toISOString();
		let payload: unknown = request.body;
		if (isProtobuf(request.headers["content-type"])) {
			try {
				if (!Buffer.isBuffer(payload)) {
					throw new Error("Expected a protobuf body");
				}
				payload = decodeTraceRequest(payload);
			} catch {
				store.recordRequest(false);
				return reply.code(StatusCodes.BAD_REQUEST).send({ error: "invalid_payload", message: "Invalid OTLP protobuf payload" });
			}
		}

		let result: ReturnType<typeof normalizeTraceRequest>;
		try {
			result = normalizeTraceRequest(payload, source, receivedAt);
		} catch (error) {
			if (error instanceof InvalidPayloadError) {
				store.recordRequest(false);
				return reply.code(StatusCodes.BAD_REQUEST).send({ error: "invalid_payload", message: error.message });
			}
			throw error;
		}

		store.add(result.records);
		store.recordRequest(true);
		store.recordRejectedSpans(result.rejected);

		if (result.rejected > 0) {
			return reply.code(StatusCodes.OK).send({
				partialSuccess: {
					rejectedSpans: result.rejected,
					errorMessage: "Some spans were invalid and were not stored.",
				},
			});
		}

		// OTLP/HTTP success response: an empty ExportTraceServiceResponse.
		return reply.code(StatusCodes.OK).send({});
	});
}

function readLimit(raw: string | undefined): number {
	const value = raw ? Number.parseInt(raw, 10) : Number.NaN;
	if (!Number.isFinite(value)) {
		return DEFAULT_QUERY_LIMIT;
	}
	return Math.min(Math.max(value, 1), MAX_QUERY_LIMIT);
}

function isProtobuf(contentType: string | undefined): boolean {
	return contentType?.split(";")[0].trim().toLowerCase() === "application/x-protobuf";
}
