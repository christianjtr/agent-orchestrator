import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import type { OtlpSpan, OtlpTraceRequest } from "../src/ingest/otlp.ts";
import { encodeTraceRequest } from "../src/ingest/otlp-protobuf.ts";

const config: ServerConfig = {
	ingestToken: "test-token",
	workspaceId: "ws-1",
	projectId: "proj-1",
	dataSourceId: "ds-1",
	maxBodyBytes: 64 * 1024,
	maxSpans: 100,
	dbPath: ":memory:",
	retentionDays: 7,
	host: "127.0.0.1",
	port: 0,
	grpcPort: 0,
};

let server: FastifyInstance | undefined;

afterEach(async () => {
	await server?.close();
	server = undefined;
});

function makeServer(overrides: Partial<ServerConfig> = {}): FastifyInstance {
	server = buildServer({ ...config, ...overrides });
	return server;
}

function payloadWithSpans(spans: OtlpSpan[]): OtlpTraceRequest {
	return {
		resourceSpans: [
			{
				resource: { attributes: [{ key: "service.name", value: { stringValue: "proto-test" } }] },
				scopeSpans: [{ scope: { name: "test", version: "1" }, spans }],
			},
		],
	};
}

const validSpan = {
	traceId: "a".repeat(32),
	spanId: "b".repeat(16),
	name: "proto-root",
	kind: 1,
	startTimeUnixNano: "1700000000000000000",
	endTimeUnixNano: "1700000000010000000",
	attributes: [{ key: "gen_ai.agent.name", value: { stringValue: "planner" } }],
	status: { code: 1 },
};

function sendProtobuf(app: FastifyInstance, body: Uint8Array, token = "test-token") {
	return app.inject({
		method: "POST",
		url: "/v1/traces",
		headers: { authorization: `Bearer ${token}`, "content-type": "application/x-protobuf" },
		payload: Buffer.from(body),
	});
}

describe("OTLP/HTTP protobuf ingestion", () => {
	it("decodes spans, binds the source server-side, and preserves attributes", async () => {
		const app = makeServer();
		const response = await sendProtobuf(app, encodeTraceRequest(payloadWithSpans([validSpan])));

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toEqual({});
		expect(app.traceStore.storedSpans).toBe(1);
		expect(app.traceStore.spans[0]).toMatchObject({
			workspaceId: "ws-1",
			projectId: "proj-1",
			dataSourceId: "ds-1",
			traceId: validSpan.traceId,
			spanId: validSpan.spanId,
			name: "proto-root",
			status: { code: 1 },
		});
		expect(app.traceStore.spans[0]?.attributes).toEqual([{ key: "gen_ai.agent.name", value: { stringValue: "planner" } }]);
		expect(app.traceStore.spans[0]?.resourceAttributes).toEqual([{ key: "service.name", value: { stringValue: "proto-test" } }]);
	});

	it("reports invalid spans as partial success", async () => {
		const app = makeServer();
		const response = await sendProtobuf(app, encodeTraceRequest(payloadWithSpans([validSpan, { ...validSpan, spanId: "abcd" }])));

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ partialSuccess: { rejectedSpans: 1 } });
		expect(app.traceStore.storedSpans).toBe(1);
		expect(app.traceStore.counters.rejectedSpans).toBe(1);
	});

	it("rejects a malformed protobuf body without storing spans", async () => {
		const app = makeServer();
		const response = await sendProtobuf(app, Uint8Array.from([0xff, 0xff, 0xff]));

		expect(response.statusCode).toBe(StatusCodes.BAD_REQUEST);
		expect(response.json()).toMatchObject({ error: "invalid_payload" });
		expect(app.traceStore.storedSpans).toBe(0);
		expect(app.traceStore.counters.rejectedRequests).toBe(1);
	});

	it("requires the ingestion token", async () => {
		const app = makeServer();
		const response = await sendProtobuf(app, encodeTraceRequest(payloadWithSpans([validSpan])), "wrong-token");

		expect(response.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(app.traceStore.storedSpans).toBe(0);
	});
});
