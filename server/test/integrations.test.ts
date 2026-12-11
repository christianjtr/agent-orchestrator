import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { type IntegrationProfile, loadIntegrationProfiles, parseIntegrationProfiles } from "../src/integrations/profiles.ts";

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

function profile(overrides: Partial<IntegrationProfile> = {}): IntegrationProfile {
	return {
		id: "test-profile",
		version: "1.0.0",
		name: "Test profile",
		description: "Profile used by tests.",
		signals: { traces: "supported", metrics: "unsupported", logs: "unsupported" },
		setupSteps: ["Configure the exporter."],
		mappingSuggestions: [],
		limitations: [],
		...overrides,
	};
}

describe("integration profile catalog", () => {
	it("loads the default catalog with the generic OTLP profile", () => {
		const profiles = loadIntegrationProfiles();
		const generic = profiles.find((entry) => entry.id === "generic-otlp");

		expect(generic).toMatchObject({
			version: "1.0.0",
			signals: { traces: "supported", metrics: "unsupported", logs: "unsupported" },
		});
	});

	it("declares conservative capabilities for provider profiles", () => {
		const profiles = loadIntegrationProfiles();
		const tracesFor = (id: string) => profiles.find((entry) => entry.id === id)?.signals.traces;

		expect(tracesFor("claude-agent-sdk")).toBe("beta");
		expect(tracesFor("openai-agents-sdk")).toBe("unverified");
		expect(tracesFor("langgraph")).toBe("unverified");
	});

	it("loads a profile file from disk", () => {
		const directory = mkdtempSync(join(tmpdir(), "ao-profiles-"));
		const path = join(directory, "profiles.json");
		writeFileSync(path, JSON.stringify({ profiles: [profile()] }));

		try {
			expect(loadIntegrationProfiles(path)).toEqual([profile()]);
		} finally {
			rmSync(directory, { recursive: true, force: true });
		}
	});

	it("rejects an unknown signal capability", () => {
		const invalid = { ...profile(), signals: { traces: "sometimes", metrics: "unsupported", logs: "unsupported" } };

		expect(() => parseIntegrationProfiles({ profiles: [invalid] })).toThrow(/signals\.traces/);
	});

	it("rejects duplicate id and version pairs", () => {
		expect(() => parseIntegrationProfiles({ profiles: [profile(), profile()] })).toThrow("Duplicate integration profile test-profile@1.0.0");
	});

	it("serves the catalog", async () => {
		const expected = profile();
		server = buildServer(config, [expected]);

		const response = await server.inject({ method: "GET", url: "/v1/integrations/profiles" });

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toEqual({ profiles: [expected] });
	});

	it("enforces the query token when configured", async () => {
		server = buildServer({ ...config, queryToken: "query-token" }, [profile()]);

		const unauthorized = await server.inject({ method: "GET", url: "/v1/integrations/profiles" });
		const authorized = await server.inject({
			method: "GET",
			url: "/v1/integrations/profiles",
			headers: { authorization: "Bearer query-token" },
		});

		expect(unauthorized.statusCode).toBe(StatusCodes.UNAUTHORIZED);
		expect(authorized.statusCode).toBe(StatusCodes.OK);
	});
});
