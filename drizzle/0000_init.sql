CREATE TABLE `activity_events` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text,
	`type` text NOT NULL,
	`summary` text NOT NULL,
	`detail` text,
	`actor` text DEFAULT 'QA' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `activity_release_idx` ON `activity_events` (`release_id`);--> statement-breakpoint
CREATE INDEX `activity_created_idx` ON `activity_events` (`created_at`);--> statement-breakpoint
CREATE TABLE `defects` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`severity` text DEFAULT 'major' NOT NULL,
	`priority` text DEFAULT 'P2' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`area` text NOT NULL,
	`is_blocker` integer DEFAULT false NOT NULL,
	`reported_at` integer NOT NULL,
	`resolved_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `defects_key_unique` ON `defects` (`key`);--> statement-breakpoint
CREATE INDEX `defects_release_idx` ON `defects` (`release_id`);--> statement-breakpoint
CREATE INDEX `defects_status_idx` ON `defects` (`status`);--> statement-breakpoint
CREATE INDEX `defects_severity_idx` ON `defects` (`severity`);--> statement-breakpoint
CREATE TABLE `features` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`area` text NOT NULL,
	`type` text DEFAULT 'feature' NOT NULL,
	`risk_level` text DEFAULT 'medium' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `features_release_idx` ON `features` (`release_id`);--> statement-breakpoint
CREATE INDEX `features_area_idx` ON `features` (`area`);--> statement-breakpoint
CREATE TABLE `release_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text NOT NULL,
	`decision` text NOT NULL,
	`score_snapshot` integer NOT NULL,
	`decided_by` text DEFAULT 'Release Owner' NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `release_decisions_release_idx` ON `release_decisions` (`release_id`);--> statement-breakpoint
CREATE TABLE `releases` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`version` text NOT NULL,
	`status` text DEFAULT 'in_qa' NOT NULL,
	`target_date` integer NOT NULL,
	`scope_summary` text NOT NULL,
	`release_notes` text,
	`risk_notes` text,
	`manual_risk_adjustment` integer DEFAULT 0 NOT NULL,
	`manual_risk_note` text,
	`is_demo` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `releases_status_idx` ON `releases` (`status`);--> statement-breakpoint
CREATE INDEX `releases_target_idx` ON `releases` (`target_date`);--> statement-breakpoint
CREATE TABLE `risk_factors` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text NOT NULL,
	`label` text NOT NULL,
	`category` text NOT NULL,
	`severity` text DEFAULT 'medium' NOT NULL,
	`note` text,
	`mitigated` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `risk_factors_release_idx` ON `risk_factors` (`release_id`);--> statement-breakpoint
CREATE TABLE `test_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`release_id` text NOT NULL,
	`title` text NOT NULL,
	`area` text NOT NULL,
	`priority` text DEFAULT 'P2' NOT NULL,
	`type` text DEFAULT 'functional' NOT NULL,
	`status` text DEFAULT 'not_run' NOT NULL,
	`is_regression` integer DEFAULT false NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`release_id`) REFERENCES `releases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `test_cases_release_idx` ON `test_cases` (`release_id`);--> statement-breakpoint
CREATE INDEX `test_cases_area_idx` ON `test_cases` (`area`);--> statement-breakpoint
CREATE INDEX `test_cases_status_idx` ON `test_cases` (`status`);--> statement-breakpoint
CREATE TABLE `test_results` (
	`id` text PRIMARY KEY NOT NULL,
	`test_case_id` text NOT NULL,
	`status` text NOT NULL,
	`note` text,
	`executed_by` text DEFAULT 'QA' NOT NULL,
	`executed_at` integer NOT NULL,
	FOREIGN KEY (`test_case_id`) REFERENCES `test_cases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `test_results_case_idx` ON `test_results` (`test_case_id`);