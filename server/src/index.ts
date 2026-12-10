import { buildServer } from "./app.ts";
import { loadConfig } from "./config.ts";
import { startGrpcServer } from "./grpc.ts";

const config = loadConfig();
const app = buildServer(config);

try {
	const grpc = await startGrpcServer(config, app.traceStore);
	await app.listen({ host: config.host, port: config.port });
	app.log.info(`OTLP/gRPC listening on ${config.host}:${grpc.port}`);

	const shutdown = (): void => {
		void app.close();
		grpc.server.tryShutdown((error) => {
			if (error) {
				app.log.error(error);
				process.exit(1);
			}
			process.exit(0);
		});
	};
	process.once("SIGINT", shutdown);
	process.once("SIGTERM", shutdown);
} catch (error) {
	app.log.error(error);
	process.exit(1);
}
