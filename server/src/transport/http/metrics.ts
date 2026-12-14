import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { isAuthorized } from "../../auth.ts";
import type { MetricsWindow } from "../../storage/store.ts";
import type { HttpContext } from "./context.ts";

/** Read-only aggregates over retained runs and tool calls. */
export function registerMetricsRoutes(app: FastifyInstance, { config, store, pricing }: HttpContext): void {
	app.get("/v1/runs/metrics", async (request, reply) => {
		if (config.queryToken && !isAuthorized(request.headers.authorization, config.queryToken)) {
			return reply.code(StatusCodes.UNAUTHORIZED).send({ error: "unauthorized" });
		}

		const parsed = parseWindow(request.query);
		if ("error" in parsed) {
			return reply.code(StatusCodes.BAD_REQUEST).send({ error: parsed.error });
		}

		return store.metrics(pricing, parsed.window);
	});
}

function parseWindow(query: unknown): { window: MetricsWindow } | { error: string } {
	const value = (query ?? {}) as Record<string, unknown>;
	const from = parseTimeParam(value.from, "from");
	if ("error" in from) {
		return from;
	}
	const to = parseTimeParam(value.to, "to");
	if ("error" in to) {
		return to;
	}
	if (from.value && to.value && from.value > to.value) {
		return { error: "`from` must be before or equal to `to`" };
	}
	return { window: { from: from.value, to: to.value } };
}

function parseTimeParam(value: unknown, name: "from" | "to"): { value: string | null } | { error: string } {
	if (value === undefined) {
		return { value: null };
	}
	if (typeof value !== "string" || value.trim() === "") {
		return { error: `\`${name}\` must be an ISO-8601 date-time` };
	}
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		return { error: `\`${name}\` must be an ISO-8601 date-time` };
	}
	return { value: date.toISOString() };
}
