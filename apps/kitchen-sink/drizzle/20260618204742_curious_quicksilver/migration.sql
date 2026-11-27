CREATE TABLE `Attachment` (
	`id` text PRIMARY KEY,
	`filename` text DEFAULT '' NOT NULL,
	`size` integer DEFAULT 0 NOT NULL,
	`mime` text DEFAULT 'application/octet-stream' NOT NULL,
	`createdAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updatedAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `MemoAttachment` (
	`memoId` text NOT NULL,
	`attachmentId` text NOT NULL,
	CONSTRAINT `MemoAttachment_pk` PRIMARY KEY(`memoId`, `attachmentId`)
);
--> statement-breakpoint
CREATE TABLE `Type` (
	`id` text PRIMARY KEY,
	`name` text DEFAULT '' NOT NULL,
	`color` text DEFAULT '' NOT NULL,
	`createdAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updatedAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `Memo` ADD `typeId` text;