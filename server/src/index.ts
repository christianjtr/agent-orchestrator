import { buildServer } from "./app.ts";
import { loadConfig } from "./config.ts";
import { loadIntegrationProfiles } from "./integrations/profiles.ts";
import { loadPricingConfig } from "./pricing/pricing.ts";
import { startGrpcServer } from "./transport/grpc.ts";

const config = loadConfig();
const app = buildServer(config, loadIntegrationProfiles(), loadPricingConfig());

try {
	const grpc = await startGrpcServer(config, app.traceStore);
	await app.listen({ host: config.host, port: config.port });
	app.log.info(`OTLP/gRPC listening on ${config.host}:${grpc.port}`);

	const retentionSweep = setInterval(
		() => {
			const deleted = app.traceStore.prune();
			if (deleted > 0) {
				app.log.info(`Pruned ${deleted} spans past the ${config.retentionDays}-day retention window`);
			}
		},
		60 * 60 * 1000,
	);
	retentionSweep.unref();

	const shutdown = (): void => {
		clearInterval(retentionSweep);
		grpc.server.tryShutdown((error) => {
			if (error) {
				app.log.error(error);
				process.exit(1);
			}
			void app.close().then(() => process.exit(0));
		});
	};
	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
} catch (error) {
	app.log.error(error);
	process.exit(1);
}
