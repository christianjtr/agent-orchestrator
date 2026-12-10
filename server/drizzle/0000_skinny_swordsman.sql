CREATE TABLE `agent_identity` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text,
	`avatar_url` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`profile_id` text,
	`profile_version` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`trace_id` text NOT NULL,
	`span_id` text NOT NULL,
	`parent_span_id` text,
	`agent_name` text,
	`operation_name` text NOT NULL,
	`model` text,
	`input_tokens` integer,
	`output_tokens` integer,
	`status_code` text,
	`status_message` text,
	`start_time_unix_nano` text NOT NULL,
	`end_time_unix_nano` text NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `runs_trace_id_idx` ON `runs` (`trace_id`);--> statement-breakpoint
CREATE INDEX `runs_received_at_idx` ON `runs` (`received_at`);--> statement-breakpoint
CREATE TABLE `spans` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`trace_id` text NOT NULL,
	`span_id` text NOT NULL,
	`parent_span_id` text,
	`name` text NOT NULL,
	`kind` text,
	`start_time_unix_nano` text NOT NULL,
	`end_time_unix_nano` text NOT NULL,
	`status_code` text,
	`status_message` text,
	`resource_attributes` text NOT NULL,
	`scope_name` text,
	`scope_version` text,
	`attributes` text NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `spans_trace_id_idx` ON `spans` (`trace_id`);--> statement-breakpoint
CREATE INDEX `spans_received_at_idx` ON `spans` (`received_at`);--> statement-breakpoint
CREATE TABLE `tool_calls` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`trace_id` text NOT NULL,
	`span_id` text NOT NULL,
	`parent_span_id` text,
	`tool_name` text,
	`status_code` text,
	`status_message` text,
	`start_time_unix_nano` text NOT NULL,
	`end_time_unix_nano` text NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tool_calls_trace_id_idx` ON `tool_calls` (`trace_id`);--> statement-breakpoint
CREATE INDEX `tool_calls_received_at_idx` ON `tool_calls` (`received_at`);