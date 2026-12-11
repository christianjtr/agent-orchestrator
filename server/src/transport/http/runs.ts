import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { isAuthorized } from "../../auth.ts";
import { InvalidPayloadError } from "../../domain.ts";
import { normalizeRunPush } from "../../ingest/run-push.ts";
import type { HttpContext } from "./context.ts";

export function registerRunRoutes(app: FastifyInstance, { config, store, source }: HttpContext): void {
	app.post("/v1/runs", async (request, reply) => {
		if (!isAuthorized(request.headers.authorization, config.ingestToken)) {
			store.recordRequest(false);
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		let result: ReturnType<typeof normalizeRunPush>;
		try {
			result = normalizeRunPush(request.body, source, new Date().toISOString());
		} catch (error) {
			if (error instanceof InvalidPayloadError) {
				store.recordRequest(false);
				return reply.code(StatusCodes.BAD_REQUEST).send({ error: "invalid_payload", message: error.message });
			}
			throw error;
		}

		store.recordRequest(true);
		store.upsertRuns(result.records);
		store.recordRejectedRuns(result.rejected);

		if (result.rejected > 0) {
			return reply.code(StatusCodes.OK).send({
				partialSuccess: {
					rejectedRuns: result.rejected,
					errorMessage: "Some runs were invalid and were not stored.",
				},
			});
		}

		return reply.code(StatusCodes.OK).send({ acceptedRuns: result.records.length });
	});
}
