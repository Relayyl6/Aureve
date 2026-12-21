CREATE TABLE `admin_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_email` text NOT NULL,
	`action` text NOT NULL,
	`entity_id` text,
	`meta` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `assets` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`r2_key` text NOT NULL,
	`bucket` text NOT NULL,
	`bytes` integer NOT NULL,
	`sha256` text NOT NULL,
	`licence` text NOT NULL,
	`source_url` text,
	`author` text,
	`commercial_use_ok` integer DEFAULT false NOT NULL,
	`attribution_required` integer DEFAULT false NOT NULL,
	`attribution_text` text,
	`evidence_key` text,
	`validator_report` text,
	`verified_by` text,
	`verified_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `assets_key_uq` ON `assets` (`bucket`,`r2_key`);--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`enquiry_id` text NOT NULL,
	`requested_start` text NOT NULL,
	`tz` text NOT NULL,
	`status` text NOT NULL,
	FOREIGN KEY (`enquiry_id`) REFERENCES `enquiries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `design_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text NOT NULL,
	`viewpoint_id` text NOT NULL,
	`r2_key` text NOT NULL,
	`width` integer,
	`height` integer,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `designs` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`room_version` integer NOT NULL,
	`theme_id` text NOT NULL,
	`mode` text NOT NULL,
	`state_json` text NOT NULL,
	`edit_token_hash` text NOT NULL,
	`owner_user_id` text,
	`title` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`last_viewed_at` text,
	`expires_at` text,
	`ip_hash` text
);
--> statement-breakpoint
CREATE INDEX `designs_room_idx` ON `designs` (`room_id`,`theme_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`design_id` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`whatsapp_ok` integer,
	`property_type` text,
	`ownership` text,
	`city` text,
	`service` text,
	`message` text NOT NULL,
	`preferred_time` text,
	`lifestyle_text` text,
	`source` text,
	`consent_at` text NOT NULL,
	`email_status` text DEFAULT 'pending' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`internal_notes` text,
	`ip_hash` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`handled_at` text,
	FOREIGN KEY (`design_id`) REFERENCES `designs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `enq_status_idx` ON `enquiries` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`design_id` text,
	`props_json` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `families` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE TABLE `faqs` (
	`id` text PRIMARY KEY NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `item_parts` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`part_id` text NOT NULL,
	`label` text NOT NULL,
	`allowed_material_groups` text NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `item_variants` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`label` text NOT NULL,
	`parts_json` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`source_no` integer NOT NULL,
	`category` text NOT NULL,
	`name` text NOT NULL,
	`change_text` text NOT NULL,
	`rooms` text NOT NULL,
	`build_type` text NOT NULL,
	`phase` integer NOT NULL,
	`wave` text NOT NULL,
	`slot_class` text NOT NULL,
	`reversibility` text NOT NULL,
	`family_id` text,
	`budget_class` text NOT NULL,
	`theme_tags` text DEFAULT '[]' NOT NULL,
	`flags` text DEFAULT '[]' NOT NULL,
	`client_decision` text,
	`description` text,
	`dims_w` real,
	`dims_d` real,
	`dims_h` real,
	`model_asset_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`model_asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_source_no_uq` ON `items` (`source_no`);--> statement-breakpoint
CREATE INDEX `items_wave_idx` ON `items` (`wave`,`status`);--> statement-breakpoint
CREATE INDEX `items_slot_idx` ON `items` (`slot_class`,`status`);--> statement-breakpoint
CREATE TABLE `materials` (
	`id` text PRIMARY KEY NOT NULL,
	`source_no` integer NOT NULL,
	`group_name` text NOT NULL,
	`name` text NOT NULL,
	`best_used_on` text NOT NULL,
	`theme_fit` text NOT NULL,
	`kind` text NOT NULL,
	`base_colour` text,
	`roughness` real,
	`metalness` real,
	`extras_json` text,
	`real_size_m` real,
	`maps_asset_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	FOREIGN KEY (`maps_asset_id`) REFERENCES `assets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `materials_source_no_uq` ON `materials` (`source_no`);--> statement-breakpoint
CREATE TABLE `pages_content` (
	`key` text PRIMARY KEY NOT NULL,
	`value_md` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`excerpt` text,
	`body_md` text NOT NULL,
	`cover_media_id` text,
	`tags` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` text
);
--> statement-breakpoint
CREATE TABLE `project_media` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`kind` text NOT NULL,
	`r2_key` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`alt` text NOT NULL,
	`thumbhash` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`room_type` text,
	`property_type` text,
	`style` text,
	`location` text,
	`summary` text,
	`body_md` text,
	`cover_media_id` text,
	`room_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` text
);
--> statement-breakpoint
CREATE TABLE `room_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`room_id` text NOT NULL,
	`version` integer NOT NULL,
	`manifest_json` text NOT NULL,
	`shell_asset_id` text,
	`panorama_asset_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` text,
	FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `room_version_uq` ON `room_versions` (`room_id`,`version`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`room_type` text NOT NULL,
	`wave` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `site_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`owner_name` text,
	`contact_email` text,
	`phone_display` text,
	`whatsapp_e164` text,
	`address` text,
	`maps_place_id` text,
	`instagram_url` text,
	`facebook_url` text,
	`tiktok_url` text,
	`pinterest_url` text,
	`linkedin_url` text,
	`x_url` text,
	`show_portfolio` integer DEFAULT false NOT NULL,
	`show_journal` integer DEFAULT false NOT NULL,
	`show_shop` integer DEFAULT false NOT NULL,
	`accept_designs` integer DEFAULT true NOT NULL,
	`accounts_enabled` integer DEFAULT false NOT NULL,
	`consent_text` text,
	`design_retention_days` integer,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `theme_items` (
	`theme_id` text NOT NULL,
	`room_id` text NOT NULL,
	`slot_id` text NOT NULL,
	`item_id` text,
	`variant_id` text,
	`material_id` text,
	`surface_id` text,
	`tint` text,
	`weight` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`theme_id`) REFERENCES `themes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `themes` (
	`id` text PRIMARY KEY NOT NULL,
	`parent_id` text,
	`name` text NOT NULL,
	`tagline` text,
	`accent_hex` text,
	`wash_hex` text,
	`lighting_preset` text DEFAULT 'daylight' NOT NULL,
	`mood_asset_id` text,
	`copy_json` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`disabled_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_uq` ON `users` (`email`);