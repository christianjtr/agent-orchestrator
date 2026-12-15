import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const sourceColumns = {
	workspaceId: text("workspace_id").notNull(),
	projectId: text("project_id").notNull(),
	dataSourceId: text("data_source_id").notNull(),
};

export const spans = sqliteTable(
	"spans",
	{
		id: integer("id").primaryKey({ autoIncrement: true }),
		...sourceColumns,
		traceId: text("trace_id").notNull(),
		spanId: text("span_id").notNull(),
		parentSpanId: text("parent_span_id"),
		name: text("name").notNull(),
		kind: text("kind"),
		startTimeUnixNano: text("start_time_unix_nano").notNull(),
		endTimeUnixNano: text("end_time_unix_nano").notNull(),
		statusCode: text("status_code"),
		statusMessage: text("status_message"),
		resourceAttributes: text("resource_attributes").notNull(),
		scopeName: text("scope_name"),
		scopeVersion: text("scope_version"),
		attributes: text("attributes").notNull(),
		receivedAt: text("received_at").notNull(),
	},
	(table) => [index("spans_trace_id_idx").on(table.traceId), index("spans_received_at_idx").on(table.receivedAt)],
);

/** Agent invocations derived from `gen_ai.operation.name = invoke_agent` spans. */
export const runs = sqliteTable(
	"runs",
	{
		id: integer("id").primaryKey({ autoIncrement: true }),
		...sourceColumns,
		/** Stable run ID: the span ID for OTLP-derived runs, or the client `runId` for pushed runs. */
		runId: text("run_id").notNull(),
		/** `span` for OTLP-derived runs, `push` for the normalized run-push contract. */
		source: text("source").notNull().default("span"),
		traceId: text("trace_id"),
		spanId: text("span_id"),
		parentSpanId: text("parent_span_id"),
		agentName: text("agent_name"),
		/** `gen_ai.operation.name` for OTLP-derived runs; null for pushed runs. */
		operationName: text("operation_name"),
		/** Provider name as reported (`gen_ai.provider.name` / `gen_ai.system`); null when unknown. */
		provider: text("provider"),
		model: text("model"),
		inputTokens: integer("input_tokens"),
		outputTokens: integer("output_tokens"),
		statusCode: text("status_code"),
		statusMessage: text("status_message"),
		startTimeUnixNano: text("start_time_unix_nano").notNull(),
		endTimeUnixNano: text("end_time_unix_nano").notNull(),
		receivedAt: text("received_at").notNull(),
	},
	(table) => [
		index("runs_trace_id_idx").on(table.traceId),
		index("runs_received_at_idx").on(table.receivedAt),
		// Partial unique index makes the run-push contract idempotent per source without
		// constraining OTLP-derived runs, which may legitimately share a span ID across traces.
		uniqueIndex("runs_push_run_id_idx")
			.on(table.workspaceId, table.projectId, table.dataSourceId, table.runId)
			.where(sql`source = 'push'`),
	],
);

/** Tool executions derived from `gen_ai.operation.name = execute_tool` spans. */
export const toolCalls = sqliteTable(
	"tool_calls",
	{
		id: integer("id").primaryKey({ autoIncrement: true }),
		...sourceColumns,
		traceId: text("trace_id").notNull(),
		spanId: text("span_id").notNull(),
		parentSpanId: text("parent_span_id"),
		toolName: text("tool_name"),
		statusCode: text("status_code"),
		statusMessage: text("status_message"),
		startTimeUnixNano: text("start_time_unix_nano").notNull(),
		endTimeUnixNano: text("end_time_unix_nano").notNull(),
		receivedAt: text("received_at").notNull(),
	},
	(table) => [index("tool_calls_trace_id_idx").on(table.traceId), index("tool_calls_received_at_idx").on(table.receivedAt)],
);

/** Product-owned identity records, kept separate from source telemetry. */
export const agentIdentities = sqliteTable("agent_identity", {
	id: text("id").primaryKey(),
	...sourceColumns,
	name: text("name").notNull(),
	role: text("role"),
	avatarUrl: text("avatar_url"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

/** User-owned integration profile assignments. */
export const integrations = sqliteTable("integrations", {
	id: text("id").primaryKey(),
	...sourceColumns,
	name: text("name").notNull(),
	kind: text("kind").notNull(),
	profileId: text("profile_id"),
	profileVersion: text("profile_version"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export type SpanRow = typeof spans.$inferSelect;
export type NewSpanRow = typeof spans.$inferInsert;
export type RunRow = typeof runs.$inferSelect;
export type NewRunRow = typeof runs.$inferInsert;
export type ToolCallRow = typeof toolCalls.$inferSelect;
export type NewToolCallRow = typeof toolCalls.$inferInsert;
