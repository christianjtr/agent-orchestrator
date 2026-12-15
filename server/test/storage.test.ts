import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { buildTracePayload } from "../src/dev/mock.ts";
import { normalizeTraceRequest } from "../src/ingest/otlp.ts";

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

async function ingest(app: FastifyInstance, seed: string): Promise<void> {
	const response = await app.inject({
		method: "POST",
		url: "/v1/traces",
		headers: { authorization: "Bearer test-token" },
		payload: buildTracePayload(seed),
	});
	expect(response.statusCode).toBe(StatusCodes.OK);
}

describe("SQLite trace store", () => {
	it("persists spans across server restarts", async () => {
		const directory = mkdtempSync(join(tmpdir(), "ao-store-"));
		const dbPath = join(directory, "ao.sqlite");
		try {
			server = buildServer({ ...config, dbPath });
			await ingest(server, "persist");
			expect(server.traceStore.storedSpans).toBe(3);
			await server.close();
			server = undefined;

			server = buildServer({ ...config, dbPath });
			expect(server.traceStore.storedSpans).toBe(3);
			expect(server.traceStore.traces(10)[0]?.spans.map((span) => span.name)).toEqual(["invoke_agent planner", "invoke_agent researcher", "execute_tool search"]);
		} finally {
			await server?.close();
			server = undefined;
			rmSync(directory, { recursive: true, force: true });
		}
	});

	it("projects runs and tool calls from gen_ai attributes", async () => {
		server = buildServer(config);
		await ingest(server, "projection");

		expect(server.traceStore.runs.map((run) => ({ agentName: run.agentName, operation: run.operationName, provider: run.provider, model: run.model, input: run.inputTokens, output: run.outputTokens }))).toEqual([
			{ agentName: "planner", operation: "invoke_agent", provider: "mock-provider", model: "mock-model", input: 120, output: 32 },
			{ agentName: "researcher", operation: "invoke_agent", provider: "mock-provider", model: "mock-model", input: 64, output: 16 },
		]);
		expect(server.traceStore.toolCalls.map((call) => call.toolName)).toEqual(["search"]);
	});

	it("prunes spans and projections older than the retention window", async () => {
		server = buildServer({ ...config, retentionDays: 7 });
		await ingest(server, "fresh");

		const old = new Date(Date.now() - 8 * 86_400_000).toISOString();
		const expired = normalizeTraceRequest(buildTracePayload("expired"), { workspaceId: "ws-1", projectId: "proj-1", dataSourceId: "ds-1" }, old);
		server.traceStore.add(expired.records);
		expect(server.traceStore.storedSpans).toBe(6);

		expect(server.traceStore.prune()).toBe(3);
		expect(server.traceStore.storedSpans).toBe(3);
		expect(server.traceStore.runs).toHaveLength(2);
		expect(server.traceStore.toolCalls).toHaveLength(1);
		expect(server.traceStore.spans.every((span) => span.receivedAt !== old)).toBe(true);
	});
});
