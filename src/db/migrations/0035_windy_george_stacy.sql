CREATE TABLE `food_barcodes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`code` text NOT NULL,
	`custom_food_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_food_barcodes_user_code` ON `food_barcodes` (`user_id`,`code`);--> statement-breakpoint
CREATE INDEX `idx_food_barcodes_food` ON `food_barcodes` (`custom_food_id`);