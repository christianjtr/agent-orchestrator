import { StatusCodes } from "http-status-codes";
import { expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { buildTracePayload, sendMock } from "../src/dev/mock.ts";

const config: ServerConfig = {
	ingestToken: "mock-token",
	workspaceId: "ws-mock",
	projectId: "proj-mock",
	dataSourceId: "ds-mock",
	maxBodyBytes: 64 * 1024,
	maxSpans: 100,
	dbPath: ":memory:",
	retentionDays: 7,
	host: "127.0.0.1",
	port: 0,
	grpcPort: 0,
};

it("is deterministic for the same seed", () => {
	expect(buildTracePayload("seed-1")).toEqual(buildTracePayload("seed-1"));
	expect(buildTracePayload("seed-1")).not.toEqual(buildTracePayload("seed-2"));
});

it("sends the mock through the authenticated OTLP receiver", async () => {
	const app = buildServer(config);
	await app.listen({ host: "127.0.0.1", port: 0 });

	try {
		const address = app.server.address();
		if (!address || typeof address === "string") {
			throw new Error("Expected a TCP address");
		}
		const result = await sendMock(`http://127.0.0.1:${address.port}`, config.ingestToken, "seed-1");

		expect(result.status).toBe(StatusCodes.OK);
		expect(app.traceStore.storedSpans).toBe(3);
		expect(app.traceStore.counters.acceptedRequests).toBe(1);
		expect(app.traceStore.spans.every((span) => span.workspaceId === "ws-mock")).toBe(true);
		expect(app.traceStore.spans.every((span) => span.projectId === "proj-mock")).toBe(true);
	} finally {
		await app.close();
	}
});
