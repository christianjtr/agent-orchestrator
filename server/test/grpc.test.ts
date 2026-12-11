import {
	ChannelCredentials,
	Metadata,
	type Server,
	type ServiceDefinition,
	type ServiceError,
	makeGenericClientConstructor,
	status,
} from "@grpc/grpc-js";
import type { FastifyInstance } from "fastify";
import { StatusCodes } from "http-status-codes";
import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/app.ts";
import type { ServerConfig } from "../src/config.ts";
import { clientMethod, startGrpcServer, TRACE_SERVICE } from "../src/transport/grpc.ts";
import type { OtlpSpan, OtlpTraceRequest } from "../src/ingest/otlp.ts";
import type { TraceExportResponse } from "../src/ingest/otlp-protobuf.ts";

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

const ExportClient = makeGenericClientConstructor({ export: clientMethod } as unknown as ServiceDefinition, TRACE_SERVICE);
type ExportClientInstance = InstanceType<typeof ExportClient>;
const RawExportClient = makeGenericClientConstructor(
	{
		export: {
			path: clientMethod.path,
			requestStream: false,
			responseStream: false,
			requestSerialize: (value: Buffer) => Buffer.from(value),
			responseDeserialize: clientMethod.responseDeserialize,
		},
	} as unknown as ServiceDefinition,
	TRACE_SERVICE,
);

interface ExportCall {
	response?: TraceExportResponse;
	error?: { code: number; details: string };
}

let app: FastifyInstance | undefined;
let grpcServer: Server | undefined;
let client: ExportClientInstance | undefined;
let grpcAddress: string | undefined;

afterEach(async () => {
	client?.close();
	client = undefined;
	await new Promise<void>((resolve) => {
		if (!grpcServer) {
			resolve();
			return;
		}
		grpcServer.tryShutdown(() => resolve());
	});
	grpcServer = undefined;
	grpcAddress = undefined;
	await app?.close();
	app = undefined;
});

async function start(): Promise<FastifyInstance> {
	const started = buildServer(config);
	app = started;
	const grpc = await startGrpcServer(config, started.traceStore);
	grpcServer = grpc.server;
	grpcAddress = `127.0.0.1:${grpc.port}`;
	client = new ExportClient(grpcAddress, ChannelCredentials.createInsecure());
	return started;
}

function payloadWithSpans(spans: OtlpSpan[]): OtlpTraceRequest {
	return {
		resourceSpans: [
			{
				resource: { attributes: [{ key: "service.name", value: { stringValue: "grpc-test" } }] },
				scopeSpans: [{ scope: { name: "test", version: "1" }, spans }],
			},
		],
	};
}

const validSpan = {
	traceId: "a".repeat(32),
	spanId: "b".repeat(16),
	name: "grpc-root",
	kind: 1,
	startTimeUnixNano: "1700000000000000000",
	endTimeUnixNano: "1700000000010000000",
	attributes: [{ key: "gen_ai.agent.name", value: { stringValue: "planner" } }],
	status: { code: 1 },
};

function exportTrace(request: OtlpTraceRequest, token?: string): Promise<ExportCall> {
	return new Promise((resolve, reject) => {
		if (!client) {
			reject(new Error("gRPC client is not started"));
			return;
		}
		const metadata = new Metadata();
		if (token !== undefined) {
			metadata.set("authorization", `Bearer ${token}`);
		}
		client.export(request, metadata, (error: ServiceError | null, response: TraceExportResponse) => {
			resolve(error ? { error: { code: error.code, details: error.details } } : { response });
		});
	});
}

function exportMalformed(): Promise<ExportCall> {
	return new Promise((resolve, reject) => {
		if (!grpcAddress) {
			reject(new Error("gRPC client is not started"));
			return;
		}
		const raw = new RawExportClient(grpcAddress, ChannelCredentials.createInsecure());
		const metadata = new Metadata();
		metadata.set("authorization", "Bearer test-token");
		raw.export(Uint8Array.from([0xff, 0xff, 0xff]), metadata, (error: ServiceError | null, response: TraceExportResponse) => {
			raw.close();
			resolve(error ? { error: { code: error.code, details: error.details } } : { response });
		});
	});
}

describe("OTLP/gRPC ingestion", () => {
	it("stores spans, binds the source server-side, and preserves attributes", async () => {
		const started = await start();
		const result = await exportTrace(payloadWithSpans([validSpan]), "test-token");

		expect(result.error).toBeUndefined();
		expect(result.response).toEqual({});
		expect(started.traceStore.storedSpans).toBe(1);
		expect(started.traceStore.spans[0]).toMatchObject({
			workspaceId: "ws-1",
			projectId: "proj-1",
			dataSourceId: "ds-1",
			traceId: validSpan.traceId,
			spanId: validSpan.spanId,
			name: "grpc-root",
			status: { code: 1 },
		});
		expect(started.traceStore.spans[0]?.attributes).toEqual([{ key: "gen_ai.agent.name", value: { stringValue: "planner" } }]);
		expect(started.traceStore.spans[0]?.resourceAttributes).toEqual([{ key: "service.name", value: { stringValue: "grpc-test" } }]);
	});

	it("reports invalid spans as partial success", async () => {
		const started = await start();
		const result = await exportTrace(payloadWithSpans([validSpan, { ...validSpan, spanId: "abcd" }]), "test-token");

		expect(result.error).toBeUndefined();
		expect(result.response?.partialSuccess).toMatchObject({ rejectedSpans: 1 });
		expect(started.traceStore.storedSpans).toBe(1);
		expect(started.traceStore.counters.rejectedSpans).toBe(1);
	});

	it("rejects a wrong ingestion token without storing spans", async () => {
		const started = await start();
		const result = await exportTrace(payloadWithSpans([validSpan]), "wrong-token");

		expect(result.error).toMatchObject({ code: status.UNAUTHENTICATED, details: "unauthorized" });
		expect(started.traceStore.storedSpans).toBe(0);
		expect(started.traceStore.counters.rejectedRequests).toBe(1);
	});

	it("returns INVALID_ARGUMENT for malformed protobuf bytes", async () => {
		const started = await start();
		const result = await exportMalformed();

		expect(result.error).toMatchObject({ code: status.INVALID_ARGUMENT });
		expect(started.traceStore.storedSpans).toBe(0);
		expect(started.traceStore.counters.rejectedRequests).toBe(1);
	});

	it("shares the store with the HTTP query API", async () => {
		const started = await start();
		await exportTrace(payloadWithSpans([validSpan]), "test-token");

		const response = await started.inject({ method: "GET", url: "/v1/traces" });

		expect(response.statusCode).toBe(StatusCodes.OK);
		expect(response.json()).toMatchObject({ traces: [{ traceId: validSpan.traceId }] });
	});
});
