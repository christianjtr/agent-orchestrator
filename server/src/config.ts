export interface StorageConfig {
	dbPath: string;
	maxSpans: number;
	retentionDays: number;
}

export interface ServerConfig extends StorageConfig {
	ingestToken: string;
	/** When set, GET /v1/traces requires this bearer token. Unset for the local Phase 1 console. */
	queryToken?: string;
	workspaceId: string;
	projectId: string;
	dataSourceId: string;
	maxBodyBytes: number;
	host: string;
	port: number;
	grpcPort: number;
}

const DEFAULT_MAX_BODY_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_SPANS = 10_000;
const DEFAULT_DB_PATH = "./data/ao.sqlite";
const DEFAULT_RETENTION_DAYS = 7;

export function loadStorageConfig(env: NodeJS.ProcessEnv = process.env): StorageConfig {
	return {
		dbPath: env.AO_DB_PATH ?? DEFAULT_DB_PATH,
		maxSpans: positiveInt(env.AO_MAX_SPANS, DEFAULT_MAX_SPANS),
		retentionDays: positiveInt(env.AO_RETENTION_DAYS, DEFAULT_RETENTION_DAYS),
	};
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
	const ingestToken = env.AO_INGEST_TOKEN;
	if (!ingestToken) {
		throw new Error("AO_INGEST_TOKEN is required");
	}

	return {
		...loadStorageConfig(env),
		ingestToken,
		queryToken: env.AO_QUERY_TOKEN,
		workspaceId: env.AO_WORKSPACE_ID ?? "workspace-local",
		projectId: env.AO_PROJECT_ID ?? "project-default",
		dataSourceId: env.AO_DATA_SOURCE_ID ?? "datasource-default",
		maxBodyBytes: positiveInt(env.AO_MAX_BODY_BYTES, DEFAULT_MAX_BODY_BYTES),
		host: env.AO_HOST ?? "127.0.0.1",
		port: positiveInt(env.AO_PORT, 4318),
		grpcPort: positiveInt(env.AO_GRPC_PORT, 4317),
	};
}

function positiveInt(raw: string | undefined, fallback: number): number {
	if (!raw) {
		return fallback;
	}
	const value = Number.parseInt(raw, 10);
	return Number.isFinite(value) && value > 0 ? value : fallback;
}
