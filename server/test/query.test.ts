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

async function ingest(app: FastifyInstance, seed: string): Promise<void> {
	const response = await app.inject({
		method: "POST",
		url: "/v1/traces",
		headers: { authorization: "Bearer test-token" },
		payload: buildTracePayload(seed),
	});
	expect(response.statusCode).toBe(StatusCodes.OK);
}

describe("GET /v1/traces", () => {
	it("returns no traces before ingestion", async () => {
		const response = await makeServer().inject({ method: "GET", url: "/v1/traces" });
		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ traces: [], counters: { storedSpans: 0 } });
	});

	it("groups spans by trace and orders spans by start time", async () => {
		const app = makeServer();
		await ingest(app, "seed-1");

		const response = await app.inject({ method: "GET", url: "/v1/traces" });
		const body = response.json() as { traces: { traceId: string; startTimeUnixNano: string; endTimeUnixNano: string; spans: { name: string }[] }[] };

		expect(body.traces).toHaveLength(1);
		expect(body.traces[0].spans.map((span) => span.name)).toEqual(["invoke_agent planner", "invoke_agent researcher", "execute_tool search"]);
		expect(body.traces[0].startTimeUnixNano).toBe("1700000000000000000");
		expect(body.traces[0].endTimeUnixNano).toBe("1700000000040000000");
	});

	it("caps the number of traces returned", async () => {
		const app = makeServer();
		await ingest(app, "seed-1");
		await ingest(app, "seed-2");

		const response = await app.inject({ method: "GET", url: "/v1/traces?limit=1" });
		expect((response.json() as { traces: unknown[] }).traces).toHaveLength(1);
	});

	it("enforces a query token when one is configured", async () => {
		const app = makeServer({ queryToken: "query-token" });

		const unauthorized = await app.inject({ method: "GET", url: "/v1/traces" });
		const authorized = await app.inject({ method: "GET", url: "/v1/traces", headers: { authorization: "Bearer query-token" } });

		expect(unauthorized.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(authorized.statusCode).toBe(StatusCodes.OK);
	});
});
