import Fastify, { type FastifyInstance } from "fastify";
import { isAuthorized } from "./auth.ts";
import type { ServerConfig } from "./config.ts";
import { InvalidPayloadError, normalizeTraceRequest, type TelemetrySource } from "./otlp.ts";
import { decodeTraceRequest } from "./otlp-protobuf.ts";
import { normalizeRunPush } from "./runs.ts";
import { TraceStore } from "./store.ts";

declare module "fastify" {
	interface FastifyInstance {
		traceStore: TraceStore;
	}
}

const DEFAULT_QUERY_LIMIT = 100;
const MAX_QUERY_LIMIT = 500;

export function buildServer(config: ServerConfig): FastifyInstance {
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

	app.get("/health", async () => ({
		status: "ok",
		source,
		counters: { ...store.counters, storedSpans: store.storedSpans },
	}));

	app.get("/v1/traces", async (request, reply) => {
		if (config.queryToken && !isAuthorized(request.headers.authorization, config.queryToken)) {
			return reply.code(401).send({ error: "unauthorized" });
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
			return reply.code(401).send({ error: "unauthorized" });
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
				return reply.code(400).send({ error: "invalid_payload", message: "Invalid OTLP protobuf payload" });
			}
		}

		let result: ReturnType<typeof normalizeTraceRequest>;
		try {
			result = normalizeTraceRequest(payload, source, receivedAt);
		} catch (error) {
			if (error instanceof InvalidPayloadError) {
				store.recordRequest(false);
				return reply.code(400).send({ error: "invalid_payload", message: error.message });
			}
			throw error;
		}

		store.add(result.spans);
		store.recordRequest(true);
		store.recordRejectedSpans(result.rejected);

		if (result.rejected > 0) {
			return reply.code(200).send({
				partialSuccess: {
					rejectedSpans: result.rejected,
					errorMessage: "Some spans were invalid and were not stored.",
				},
			});
		}

		// OTLP/HTTP success response: an empty ExportTraceServiceResponse.
		return reply.code(200).send({});
	});

	app.post("/v1/runs", async (request, reply) => {
		if (!isAuthorized(request.headers.authorization, config.ingestToken)) {
			store.recordRequest(false);
			return reply.code(401).send({ error: "unauthorized" });
		}

		let result: ReturnType<typeof normalizeRunPush>;
		try {
			result = normalizeRunPush(request.body, source, new Date().toISOString());
		} catch (error) {
			if (error instanceof InvalidPayloadError) {
				store.recordRequest(false);
				return reply.code(400).send({ error: "invalid_payload", message: error.message });
			}
			throw error;
		}

		store.recordRequest(true);
		store.upsertRuns(result.runs);
		store.recordRejectedRuns(result.rejected);

		if (result.rejected > 0) {
			return reply.code(200).send({
				partialSuccess: {
					rejectedRuns: result.rejected,
					errorMessage: "Some runs were invalid and were not stored.",
				},
			});
		}

		return reply.code(200).send({ acceptedRuns: result.runs.length });
	});

	return app;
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
