import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { isAuthorized } from "../../auth.ts";
import type { HttpContext } from "./context.ts";

/** Read-only profile catalog: setup guidance and capability declarations, not connector code. */
export function registerIntegrationRoutes(app: FastifyInstance, { config, profiles }: HttpContext): void {
	app.get("/v1/integrations/profiles", async (request, reply) => {
		if (config.queryToken && !isAuthorized(request.headers.authorization, config.queryToken)) {
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		return { profiles };
	});
}
