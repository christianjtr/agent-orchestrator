import { loadStorageConfig } from "../config.ts";
import { normalizeTraceRequest } from "../ingest/otlp.ts";
import { TraceStore } from "../storage/store.ts";
import { buildTracePayload } from "./mock.ts";

const store = new TraceStore(loadStorageConfig());
const result = normalizeTraceRequest(
	buildTracePayload(process.env.AO_MOCK_SEED ?? "seed"),
	{
		workspaceId: process.env.AO_WORKSPACE_ID ?? "workspace-local",
		projectId: process.env.AO_PROJECT_ID ?? "project-default",
		dataSourceId: process.env.AO_DATA_SOURCE_ID ?? "datasource-default",
	},
	new Date().toISOString(),
);

store.add(result.records);
store.recordRequest(true);
store.recordRejectedSpans(result.rejected);
console.log(JSON.stringify({ spans: result.records.length, rejected: result.rejected, runs: store.runs.length, toolCalls: store.toolCalls.length, storedSpans: store.storedSpans }));
store.close();
