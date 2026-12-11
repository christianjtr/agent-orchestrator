import {
	type Metadata,
	type MethodDefinition,
	Server,
	ServerCredentials,
	type ServerUnaryCall,
	type sendUnaryData,
	status,
} from "@grpc/grpc-js";
import { isAuthorized } from "../auth.ts";
import type { ServerConfig } from "../config.ts";
import { InvalidPayloadError, type TelemetrySource } from "../domain.ts";
import { normalizeTraceRequest, type OtlpTraceRequest } from "../ingest/otlp.ts";
import { decodeTraceRequest, decodeTraceResponse, encodeTraceRequest, encodeTraceResponse, type TraceExportResponse } from "../ingest/otlp-protobuf.ts";
import type { TraceStore } from "../storage/store.ts";

export const TRACE_SERVICE = "opentelemetry.proto.collector.trace.v1.TraceService";
export const TRACE_EXPORT_METHOD = `/${TRACE_SERVICE}/Export`;

// The server receives raw bytes so a malformed protobuf payload can be answered with INVALID_ARGUMENT
// instead of the INTERNAL status grpc-js uses when a request deserializer throws.
const serverMethod: MethodDefinition<Buffer, TraceExportResponse> = {
	path: TRACE_EXPORT_METHOD,
	requestStream: false,
	responseStream: false,
	requestSerialize: (value) => value,
	requestDeserialize: (bytes) => bytes,
	responseSerialize: (value) => encodeTraceResponse(value),
	responseDeserialize: (bytes) => decodeTraceResponse(bytes),
};

/** Full method definition, usable by both the client and the server. */
export const clientMethod: MethodDefinition<OtlpTraceRequest, TraceExportResponse> = {
	path: TRACE_EXPORT_METHOD,
	requestStream: false,
	responseStream: false,
	requestSerialize: encodeTraceRequest,
	requestDeserialize: decodeTraceRequest,
	responseSerialize: encodeTraceResponse,
	responseDeserialize: decodeTraceResponse,
};

/** Starts the OTLP/gRPC receiver on `config.host:config.grpcPort`. Port 0 binds an ephemeral port. */
export async function startGrpcServer(config: ServerConfig, store: TraceStore): Promise<{ server: Server; port: number }> {
	const source: TelemetrySource = {
		workspaceId: config.workspaceId,
		projectId: config.projectId,
		dataSourceId: config.dataSourceId,
	};
	const server = new Server();
	server.addService({ export: serverMethod }, { export: exportHandler(config, store, source) });
	const port = await new Promise<number>((resolve, reject) => {
		server.bindAsync(`${config.host}:${config.grpcPort}`, ServerCredentials.createInsecure(), (error, boundPort) => {
			if (error) {
				reject(error);
				return;
			}
			resolve(boundPort);
		});
	});
	return { server, port };
}

function exportHandler(config: ServerConfig, store: TraceStore, source: TelemetrySource) {
	return (call: ServerUnaryCall<Buffer, TraceExportResponse>, callback: sendUnaryData<TraceExportResponse>): void => {
		if (!isAuthorized(readAuthorization(call.metadata), config.ingestToken)) {
			store.recordRequest(false);
			callback({ code: status.UNAUTHENTICATED, message: "unauthorized" });
			return;
		}

		let payload: OtlpTraceRequest;
		try {
			payload = decodeTraceRequest(call.request);
		} catch {
			store.recordRequest(false);
			callback({ code: status.INVALID_ARGUMENT, message: "Invalid OTLP protobuf payload" });
			return;
		}

		try {
			const result = normalizeTraceRequest(payload, source, new Date().toISOString());
			store.add(result.records);
			store.recordRequest(true);
			store.recordRejectedSpans(result.rejected);
			callback(
				null,
				result.rejected > 0
					? {
							partialSuccess: {
								rejectedSpans: result.rejected,
								errorMessage: "Some spans were invalid and were not stored.",
							},
						}
					: {},
			);
		} catch (error) {
			if (error instanceof InvalidPayloadError) {
				store.recordRequest(false);
				callback({ code: status.INVALID_ARGUMENT, message: error.message });
				return;
			}
			callback({ code: status.INTERNAL, message: "Internal error" });
		}
	};
}

function readAuthorization(metadata: Metadata): string | undefined {
	const [value] = metadata.get("authorization");
	if (typeof value === "string") {
		return value;
	}
	return Buffer.isBuffer(value) ? value.toString("utf8") : undefined;
}
