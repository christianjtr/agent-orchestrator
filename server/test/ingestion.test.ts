import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { buildTracePayload } from "../src/dev/mock.ts";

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

function payloadWithSpans(spans: unknown[]): object {
	return {
		resourceSpans: [
			{
				resource: { attributes: [{ key: "service.name", value: { stringValue: "test-service" } }] },
				scopeSpans: [{ scope: { name: "test" }, spans }],
			},
		],
	};
}

const validSpan = {
	traceId: "a".repeat(32),
	spanId: "b".repeat(16),
	name: "root",
	startTimeUnixNano: "1000",
	endTimeUnixNano: "2000",
};

describe("OTLP/HTTP ingestion", () => {
	it("reports empty health before any telemetry", async () => {
		const response = await makeServer().inject({ method: "GET", url: "/health" });
		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({
			status: "ok",
			source: { workspaceId: "ws-1", projectId: "proj-1", dataSourceId: "ds-1" },
			counters: { acceptedRequests: 0, acceptedSpans: 0, storedSpans: 0 },
		});
	});

	it("rejects missing and invalid credentials without storing spans", async () => {
		const app = makeServer();
		const missing = await app.inject({ method: "POST", url: "/v1/traces", payload: buildTracePayload() });
		const invalid = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer wrong-token" },
			payload: buildTracePayload(),
		});

		expect(missing.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(invalid.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(app.traceStore.storedSpans).toBe(0);
		expect(app.traceStore.counters.rejectedRequests).toBe(2);
	});

	it("binds the source server-side and ignores tenant attributes from the client", async () => {
		const app = makeServer();
		const payload = payloadWithSpans([{ ...validSpan, attributes: [{ key: "tenant.id", value: { stringValue: "evil" } }] }]);
		const response = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload,
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toEqual({});
		expect(app.traceStore.spans).toHaveLength(1);
		expect(app.traceStore.spans[0]).toMatchObject({
			workspaceId: "ws-1",
			projectId: "proj-1",
			dataSourceId: "ds-1",
			traceId: validSpan.traceId,
			spanId: validSpan.spanId,
		});
		expect(app.traceStore.spans[0]?.attributes).toEqual([{ key: "tenant.id", value: { stringValue: "evil" } }]);
	});

	it("rejects a structurally invalid body", async () => {
		const response = await makeServer().inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: { resourceSpans: "not-an-array" },
		});
		expect(response.statusCode).toBe(StatusCodes.BAD_REQUEST);
	});

	it("accepts valid spans and reports invalid ones as partial success", async () => {
		const app = makeServer();
		const response = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: payloadWithSpans([validSpan, { ...validSpan, spanId: "too-short" }]),
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ partialSuccess: { rejectedSpans: 1 } });
		expect(app.traceStore.storedSpans).toBe(1);
		expect(app.traceStore.counters.rejectedSpans).toBe(1);
	});

	it("rejects spans whose timestamps are not numeric", async () => {
		const app = makeServer();
		const response = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: payloadWithSpans([
				{ ...validSpan, startTimeUnixNano: "yesterday" },
				{ ...validSpan, spanId: "c".repeat(16), startTimeUnixNano: "1".repeat(21) },
			]),
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ partialSuccess: { rejectedSpans: 2 } });
		expect(app.traceStore.storedSpans).toBe(0);
	});

	it("bounds stored spans to maxSpans and drops the oldest", async () => {
		const app = makeServer({ maxSpans: 2 });
		const response = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: buildTracePayload("cap"),
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.storedSpans).toBe(2);
		expect(app.traceStore.counters.acceptedSpans).toBe(3);
		expect(app.traceStore.spans[0]?.name).toBe("invoke_agent researcher");
	});

	it("treats nullish scopeSpans and spans as empty", async () => {
		const app = makeServer();
		const nullishScope = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: { resourceSpans: [{ resource: null, scopeSpans: null }] },
		});
		const nullishSpans = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: { resourceSpans: [{ scopeSpans: [{ spans: null }] }] },
		});

		expect(nullishScope.statusCode).toBe(StatusCodes.OK);
		expect(nullishSpans.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.storedSpans).toBe(0);
	});

	it("rejects non-array scopeSpans and spans", async () => {
		const app = makeServer();
		const invalidScope = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: { resourceSpans: [{ scopeSpans: "nope" }] },
		});
		const invalidSpans = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: { resourceSpans: [{ scopeSpans: [{ spans: "nope" }] }] },
		});

		expect(invalidScope.statusCode).toBe(StatusCodes.BAD_REQUEST);
		expect(invalidSpans.statusCode).toBe(StatusCodes.BAD_REQUEST);
		expect(app.traceStore.storedSpans).toBe(0);
	});

	it("preserves raw attribute objects", async () => {
		const app = makeServer();
		const attribute = { key: "gen_ai.custom", value: { stringValue: "x", extra: { nested: [1, 2] } } };
		const response = await app.inject({
			method: "POST",
			url: "/v1/traces",
			headers: { authorization: "Bearer test-token" },
			payload: payloadWithSpans([{ ...validSpan, attributes: [attribute] }]),
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.spans[0]?.attributes).toEqual([attribute]);
	});
});
