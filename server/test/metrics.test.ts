import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { buildTracePayload } from "../src/dev/mock.ts";
import type { MetricsSummary } from "../src/storage/store.ts";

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

async function ingest(app: FastifyInstance): Promise<void> {
	const response = await app.inject({
		method: "POST",
		url: "/v1/traces",
		headers: { authorization: "Bearer test-token" },
		payload: buildTracePayload("metrics"),
	});
	expect(response.statusCode).toBe(StatusCodes.OK);
}

async function pushRun(app: FastifyInstance, run: Record<string, unknown>): Promise<void> {
	const response = await app.inject({
		method: "POST",
		url: "/v1/runs",
		headers: { authorization: "Bearer test-token" },
		payload: { runs: [run] },
	});
	expect(response.statusCode).toBe(StatusCodes.OK);
}

function metrics(app: FastifyInstance, token?: string): Promise<MetricsSummary> {
	return app
		.inject({ method: "GET", url: "/v1/runs/metrics", headers: token ? { authorization: `Bearer ${token}` } : {} })
		.then((response) => {
			expect(response.statusCode).toBe(StatusCodes.OK);
			return response.json() as MetricsSummary;
		});
}

const baseRun = {
	startTimeUnixNano: "1700000000100000000",
	endTimeUnixNano: "1700000000140000000",
};

describe("GET /v1/runs/metrics", () => {
	it("returns zeroed metrics before ingestion", async () => {
		const body = await metrics(makeServer());

		expect(body).toEqual({
			totals: { runs: 0, errors: 0, inputTokens: 0, outputTokens: 0 },
			agents: [],
			models: [],
			tools: [],
		});
	});

	it("aggregates runs and tool calls by agent, model, and tool", async () => {
		const app = makeServer();
		await ingest(app);

		const body = await metrics(app);

		expect(body.totals).toEqual({ runs: 2, errors: 0, inputTokens: 184, outputTokens: 48 });
		expect(body.agents).toEqual([
			{ key: "planner", runs: 1, errors: 0, inputTokens: 120, outputTokens: 32 },
			{ key: "researcher", runs: 1, errors: 0, inputTokens: 64, outputTokens: 16 },
		]);
		expect(body.models).toEqual([{ key: "mock-model", runs: 2, errors: 0, inputTokens: 184, outputTokens: 48 }]);
		expect(body.tools).toEqual([{ key: "search", calls: 1, errors: 0 }]);
	});

	it("counts errors from pushed runs and keeps groups ordered by volume", async () => {
		const app = makeServer();
		await ingest(app);
		await pushRun(app, { ...baseRun, runId: "run-error", agentName: "planner", model: "other-model", inputTokens: 10, outputTokens: 5, statusCode: "2" });

		const body = await metrics(app);

		expect(body.totals).toEqual({ runs: 3, errors: 1, inputTokens: 194, outputTokens: 53 });
		expect(body.agents).toEqual([
			{ key: "planner", runs: 2, errors: 1, inputTokens: 130, outputTokens: 37 },
			{ key: "researcher", runs: 1, errors: 0, inputTokens: 64, outputTokens: 16 },
		]);
		expect(body.models).toEqual([
			{ key: "mock-model", runs: 2, errors: 0, inputTokens: 184, outputTokens: 48 },
			{ key: "other-model", runs: 1, errors: 1, inputTokens: 10, outputTokens: 5 },
		]);
	});

	it("groups missing agents and models under a null key last", async () => {
		const app = makeServer();
		await ingest(app);
		await pushRun(app, { ...baseRun, runId: "run-anon", statusCode: "0" });

		const body = await metrics(app);

		expect(body.agents.map((group) => group.key)).toEqual(["planner", "researcher", null]);
		expect(body.models.map((group) => group.key)).toEqual(["mock-model", null]);
	});

	it("enforces the query token when configured", async () => {
		const app = makeServer({ queryToken: "query-token" });

		const unauthorized = await app.inject({ method: "GET", url: "/v1/runs/metrics" });
		const authorized = await app.inject({ method: "GET", url: "/v1/runs/metrics", headers: { authorization: "Bearer query-token" } });

		expect(unauthorized.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(authorized.statusCode).toBe(StatusCodes.OK);
	});
});
