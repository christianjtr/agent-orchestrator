import type { FastifyInstance } from "fastify";
import type { HttpContext } from "./context.ts";

export function registerHealthRoute(app: FastifyInstance, { store, source }: HttpContext): void {
	app.get("/health", async () => ({
		status: "ok",
		source,
		counters: { ...store.counters, storedSpans: store.storedSpans },
	}));
}
