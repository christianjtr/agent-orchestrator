import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";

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

const validRun = {
	runId: "run-1",
	agentName: "planner",
	model: "mock-model",
	inputTokens: 120,
	outputTokens: 32,
	statusCode: "0",
	startTimeUnixNano: "1700000000000000000",
	endTimeUnixNano: "1700000000040000000",
};

function push(app: FastifyInstance, body: unknown, token = "test-token") {
	return app.inject({
		method: "POST",
		url: "/v1/runs",
		headers: { authorization: `Bearer ${token}` },
		payload: body as Record<string, unknown>,
	});
}

describe("POST /v1/runs", () => {
	it("requires the ingest token", async () => {
		const app = makeServer();
		const response = await push(app, { runs: [validRun] }, "wrong-token");
		expect(response.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(app.traceStore.runs).toHaveLength(0);
	});

	it("rejects a payload without a runs array", async () => {
		const app = makeServer();
		const response = await push(app, { runs: "nope" });
		expect(response.statusCode).toBe(StatusCodes.BAD_REQUEST);
		expect(response.json()).toMatchObject({ error: "invalid_payload" });
	});

	it("stores a normalized run bound to the server-side source", async () => {
		const app = makeServer();
		const response = await push(app, { runs: [validRun] });

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.runs).toHaveLength(1);
		expect(app.traceStore.runs[0]).toMatchObject({
			workspaceId: "ws-1",
			projectId: "proj-1",
			dataSourceId: "ds-1",
			runId: "run-1",
			source: "push",
			agentName: "planner",
			model: "mock-model",
			inputTokens: 120,
			outputTokens: 32,
			statusCode: "0",
			spanId: null,
			operationName: null,
			startTimeUnixNano: "1700000000000000000",
			endTimeUnixNano: "1700000000040000000",
		});
		expect(app.traceStore.counters).toMatchObject({ acceptedRuns: 1, rejectedRuns: 0 });
	});

	it("updates instead of duplicating when the same runId is re-sent", async () => {
		const app = makeServer();
		await push(app, { runs: [validRun] });
		const updated = { ...validRun, outputTokens: 99, statusCode: "2" };
		const response = await push(app, { runs: [updated] });

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.runs).toHaveLength(1);
		expect(app.traceStore.runs[0]).toMatchObject({ outputTokens: 99, statusCode: "2" });
		expect(app.traceStore.counters).toMatchObject({ acceptedRuns: 2 });
	});

	it("stores valid runs and reports invalid ones as partial success", async () => {
		const app = makeServer();
		const response = await push(app, {
			runs: [validRun, { runId: "", startTimeUnixNano: "1", endTimeUnixNano: "2" }, { runId: "run-3" }],
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ partialSuccess: { rejectedRuns: 2 } });
		expect(app.traceStore.runs.map((run) => run.runId)).toEqual(["run-1"]);
		expect(app.traceStore.counters).toMatchObject({ acceptedRuns: 1, rejectedRuns: 2 });
	});

	it("rejects a body that is not an object", async () => {
		const app = makeServer();
		const response = await push(app, []);

		expect(response.statusCode).toBe(StatusCodes.BAD_REQUEST);
		expect(response.json()).toMatchObject({ error: "invalid_payload" });
	});

	it("stores invalid optional fields as null and normalizes numeric timestamps", async () => {
		const app = makeServer();
		const response = await push(app, {
			runs: [
				{
					runId: "run-null",
					startTimeUnixNano: 1,
					endTimeUnixNano: "2",
					agentName: 42,
					model: "",
					inputTokens: "nope",
					outputTokens: -1,
					statusCode: true,
					statusMessage: " ",
					traceId: " ".repeat(3),
				},
			],
		});

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(app.traceStore.runs[0]).toMatchObject({
			runId: "run-null",
			startTimeUnixNano: "1",
			endTimeUnixNano: "2",
			agentName: null,
			provider: null,
			model: null,
			inputTokens: null,
			outputTokens: null,
			statusCode: null,
			statusMessage: null,
			traceId: null,
		});
	});
});
