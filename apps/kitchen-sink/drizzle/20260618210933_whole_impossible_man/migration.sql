PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_Memo` (
	`id` text PRIMARY KEY,
	`title` text DEFAULT '' NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`link` text DEFAULT '' NOT NULL,
	`typeId` text,
	`metadata` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`archived` integer DEFAULT false NOT NULL,
	`createdAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updatedAt` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_Memo`(`id`, `title`, `content`, `link`, `typeId`, `metadata`, `tags`, `pinned`, `archived`, `createdAt`, `updatedAt`) SELECT `id`, `title`, `content`, `link`, `typeId`, `metadata`, `tags`, `pinned`, `archived`, `createdAt`, `updatedAt` FROM `Memo`;--> statement-breakpoint
DROP TABLE `Memo`;--> statement-breakpoint
ALTER TABLE `__new_Memo` RENAME TO `Memo`;--> statement-breakpoint
PRAGMA foreign_keys=ON;