import Fastify, { type FastifyInstance } from "fastify";
import type { ServerConfig } from "./config.ts";
import type { TelemetrySource } from "./domain.ts";
import type { IntegrationProfile } from "./integrations/profiles.ts";
import type { PricingConfig } from "./pricing/pricing.ts";
import { TraceStore } from "./storage/store.ts";
import type { HttpContext } from "./transport/http/context.ts";
import { registerHealthRoute } from "./transport/http/health.ts";
import { registerIntegrationRoutes } from "./transport/http/integrations.ts";
import { registerMetricsRoutes } from "./transport/http/metrics.ts";
import { registerRunRoutes } from "./transport/http/runs.ts";
import { registerTraceRoutes } from "./transport/http/traces.ts";

declare module "fastify" {
	interface FastifyInstance {
		traceStore: TraceStore;
	}
}

/** Builds the Fastify app: source binding, store lifecycle, body parsers, and route registration. */
export function buildServer(config: ServerConfig, profiles: IntegrationProfile[] = [], pricing: PricingConfig | null = null): FastifyInstance {
	const store = new TraceStore({ dbPath: config.dbPath, maxSpans: config.maxSpans, retentionDays: config.retentionDays });
	const source: TelemetrySource = {
		workspaceId: config.workspaceId,
		projectId: config.projectId,
		dataSourceId: config.dataSourceId,
	};
	const app = Fastify({ bodyLimit: config.maxBodyBytes });
	app.decorate("traceStore", store);
	app.addHook("onClose", () => store.close());
	app.addContentTypeParser("application/x-protobuf", { parseAs: "buffer" }, (_request, body, done) => {
		done(null, body);
	});

	const context: HttpContext = { config, store, source, profiles, pricing };
	registerHealthRoute(app, context);
	registerTraceRoutes(app, context);
	registerRunRoutes(app, context);
	registerMetricsRoutes(app, context);
	registerIntegrationRoutes(app, context);

	return app;
}
