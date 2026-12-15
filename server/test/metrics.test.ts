import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { buildTracePayload } from "../src/dev/mock.ts";
import type { PricingConfig } from "../src/pricing/pricing.ts";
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

function makeServer(overrides: Partial<ServerConfig> = {}, pricing: PricingConfig | null = null): FastifyInstance {
	server = buildServer({ ...config, ...overrides }, [], pricing);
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

function metrics(app: FastifyInstance, token?: string, query = ""): Promise<MetricsSummary> {
	return app
		.inject({ method: "GET", url: `/v1/runs/metrics${query}`, headers: token ? { authorization: `Bearer ${token}` } : {} })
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
			window: { from: null, to: null },
			totals: {
				runs: 0,
				errors: 0,
				inputTokens: 0,
				outputTokens: 0,
				estimatedInputCost: null,
				estimatedOutputCost: null,
				estimatedTotalCost: null,
				currency: null,
				pricingVersion: null,
				unpricedModels: [],
			},
			agents: [],
			providers: [],
			models: [],
			tools: [],
			buckets: [],
		});
	});

	it("aggregates runs and tool calls by agent, model, and tool", async () => {
		const app = makeServer();
		await ingest(app);

		const body = await metrics(app);

		expect(body.totals).toMatchObject({ runs: 2, errors: 0, inputTokens: 184, outputTokens: 48, estimatedTotalCost: null, currency: null });
		expect(body.agents).toEqual([
			{ key: "planner", runs: 1, errors: 0, inputTokens: 120, outputTokens: 32, estimatedCost: null },
			{ key: "researcher", runs: 1, errors: 0, inputTokens: 64, outputTokens: 16, estimatedCost: null },
		]);
		expect(body.models).toEqual([{ key: "mock-model", runs: 2, errors: 0, inputTokens: 184, outputTokens: 48, estimatedCost: null }]);
		expect(body.tools).toEqual([{ key: "search", calls: 1, errors: 0 }]);
	});

	it("counts errors from pushed runs and keeps groups ordered by volume", async () => {
		const app = makeServer();
		await ingest(app);
		await pushRun(app, { ...baseRun, runId: "run-error", agentName: "planner", model: "other-model", inputTokens: 10, outputTokens: 5, statusCode: "2" });

		const body = await metrics(app);

		expect(body.totals).toMatchObject({ runs: 3, errors: 1, inputTokens: 194, outputTokens: 53 });
		expect(body.agents).toEqual([
			{ key: "planner", runs: 2, errors: 1, inputTokens: 130, outputTokens: 37, estimatedCost: null },
			{ key: "researcher", runs: 1, errors: 0, inputTokens: 64, outputTokens: 16, estimatedCost: null },
		]);
		expect(body.models).toEqual([
			{ key: "mock-model", runs: 2, errors: 0, inputTokens: 184, outputTokens: 48, estimatedCost: null },
			{ key: "other-model", runs: 1, errors: 1, inputTokens: 10, outputTokens: 5, estimatedCost: null },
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

	it("estimates cost from pricing config and leaves unpriced models unknown", async () => {
		const pricing: PricingConfig = { version: 1, currency: "USD", models: { "mock-model": { inputPer1MTokens: 1, outputPer1MTokens: 2 } } };
		const app = makeServer({}, pricing);
		await ingest(app);
		await pushRun(app, { ...baseRun, runId: "run-other", agentName: "planner", model: "other-model", inputTokens: 10, outputTokens: 5, statusCode: "0" });

		const body = await metrics(app);

		expect(body.totals).toMatchObject({ currency: "USD", pricingVersion: 1, estimatedTotalCost: null, unpricedModels: ["other-model"] });
		expect(body.models).toEqual([
			{ key: "mock-model", runs: 2, errors: 0, inputTokens: 184, outputTokens: 48, estimatedCost: 0.00028 },
			{ key: "other-model", runs: 1, errors: 0, inputTokens: 10, outputTokens: 5, estimatedCost: null },
		]);
		expect(body.agents).toEqual([
			{ key: "planner", runs: 2, errors: 0, inputTokens: 130, outputTokens: 37, estimatedCost: null },
			{ key: "researcher", runs: 1, errors: 0, inputTokens: 64, outputTokens: 16, estimatedCost: 0.000096 },
		]);
	});

	it("filters metrics by receivedAt window and echoes the normalized window", async () => {
		const app = makeServer();
		await ingest(app);

		const from = "2000-01-01T00:00:00.000Z";
		const to = "2099-01-01T00:00:00.000Z";
		const inside = await metrics(app, undefined, `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
		expect(inside.window).toEqual({ from, to });
		expect(inside.totals.runs).toBe(2);

		const before = await metrics(app, undefined, "?to=2000-01-01T00:00:00.000Z");
		expect(before.window).toEqual({ from: null, to: "2000-01-01T00:00:00.000Z" });
		expect(before.totals.runs).toBe(0);
		expect(before.tools).toEqual([]);

		const after = await metrics(app, undefined, "?from=2099-01-01T00:00:00.000Z");
		expect(after.totals.runs).toBe(0);
	});

	it("rejects invalid metric windows", async () => {
		const app = makeServer();

		const badDate = await app.inject({ method: "GET", url: "/v1/runs/metrics?from=nope" });
		expect(badDate.statusCode).toBe(StatusCodes.BAD_REQUEST);

		const badRange = await app.inject({ method: "GET", url: "/v1/runs/metrics?from=2099-01-01T00:00:00.000Z&to=2000-01-01T00:00:00.000Z" });
		expect(badRange.statusCode).toBe(StatusCodes.BAD_REQUEST);
	});

	it("returns daily UTC buckets ordered and respects window", async () => {
		const pricing: PricingConfig = { version: 1, currency: "USD", models: { "mock-model": { inputPer1MTokens: 1, outputPer1MTokens: 2 } } };
		const app = makeServer({}, pricing);
		const source = { workspaceId: "ws-1", projectId: "proj-1", dataSourceId: "ds-1" } as const;
		app.traceStore.upsertRuns([
			{ ...source, runId: "r1", traceId: null, agentName: "planner", provider: "acme", model: "mock-model", inputTokens: 1000, outputTokens: 1000, statusCode: "0", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-10T10:00:00.000Z" },
			{ ...source, runId: "r2", traceId: null, agentName: "planner", provider: "acme", model: "mock-model", inputTokens: 1000, outputTokens: 1000, statusCode: "2", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-12T09:00:00.000Z" },
			{ ...source, runId: "r3", traceId: null, agentName: "planner", provider: null, model: "unknown", inputTokens: 10, outputTokens: 0, statusCode: "0", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-10T23:59:59.000Z" },
		]);

		const body = await metrics(app, undefined, "?from=2026-12-10T00:00:00.000Z&to=2026-12-12T23:59:59.999Z");

		expect(body.buckets).toEqual([
			{ bucketStart: "2026-12-10T00:00:00.000Z", runs: 2, errors: 0, inputTokens: 1010, outputTokens: 1000, estimatedCost: null },
			{ bucketStart: "2026-12-12T00:00:00.000Z", runs: 1, errors: 1, inputTokens: 1000, outputTokens: 1000, estimatedCost: 0.003 },
		]);
	});

	it("groups usage by provider without inferring cost", async () => {
		const pricing: PricingConfig = { version: 1, currency: "USD", models: { "mock-model": { inputPer1MTokens: 1, outputPer1MTokens: 2 } } };
		const app = makeServer({}, pricing);
		const source = { workspaceId: "ws-1", projectId: "proj-1", dataSourceId: "ds-1" } as const;
		app.traceStore.upsertRuns([
			{ ...source, runId: "p1", traceId: null, agentName: "planner", provider: "openai", model: "mock-model", inputTokens: 100, outputTokens: 50, statusCode: "0", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-12T10:00:00.000Z" },
			{ ...source, runId: "p2", traceId: null, agentName: "planner", provider: "openai", model: "mock-model", inputTokens: 200, outputTokens: 50, statusCode: "2", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-12T10:01:00.000Z" },
			{ ...source, runId: "p3", traceId: null, agentName: "planner", provider: null, model: "mock-model", inputTokens: 10, outputTokens: 5, statusCode: "0", statusMessage: null, startTimeUnixNano: "0", endTimeUnixNano: "1", receivedAt: "2026-12-12T10:02:00.000Z" },
		]);

		const body = await metrics(app);
		expect(body.providers).toEqual([
			{ key: "openai", runs: 2, errors: 1, inputTokens: 300, outputTokens: 100, estimatedCost: 0.0005 },
			{ key: null, runs: 1, errors: 0, inputTokens: 10, outputTokens: 5, estimatedCost: 0.00002 },
		]);
	});
});
