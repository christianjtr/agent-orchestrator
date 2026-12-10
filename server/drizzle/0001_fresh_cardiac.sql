PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workspace_id` text NOT NULL,
	`project_id` text NOT NULL,
	`data_source_id` text NOT NULL,
	`run_id` text NOT NULL,
	`source` text DEFAULT 'span' NOT NULL,
	`trace_id` text,
	`span_id` text,
	`parent_span_id` text,
	`agent_name` text,
	`operation_name` text,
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
INSERT INTO `__new_runs`("id", "workspace_id", "project_id", "data_source_id", "run_id", "source", "trace_id", "span_id", "parent_span_id", "agent_name", "operation_name", "model", "input_tokens", "output_tokens", "status_code", "status_message", "start_time_unix_nano", "end_time_unix_nano", "received_at") SELECT "id", "workspace_id", "project_id", "data_source_id", "span_id", 'span', "trace_id", "span_id", "parent_span_id", "agent_name", "operation_name", "model", "input_tokens", "output_tokens", "status_code", "status_message", "start_time_unix_nano", "end_time_unix_nano", "received_at" FROM `runs`;--> statement-breakpoint
DROP TABLE `runs`;--> statement-breakpoint
ALTER TABLE `__new_runs` RENAME TO `runs`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `runs_trace_id_idx` ON `runs` (`trace_id`);--> statement-breakpoint
CREATE INDEX `runs_received_at_idx` ON `runs` (`received_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `runs_push_run_id_idx` ON `runs` (`workspace_id`,`project_id`,`data_source_id`,`run_id`) WHERE source = 'push';