import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { isAuthorized } from "../../auth.ts";
import type { HttpContext } from "./context.ts";

/** Read-only aggregates over retained runs and tool calls. */
export function registerMetricsRoutes(app: FastifyInstance, { config, store, pricing }: HttpContext): void {
	app.get("/v1/runs/metrics", async (request, reply) => {
		if (config.queryToken && !isAuthorized(request.headers.authorization, config.queryToken)) {
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		return store.metrics(pricing);
	});
}
