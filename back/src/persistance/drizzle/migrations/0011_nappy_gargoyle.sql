CREATE TABLE IF NOT EXISTS "emoji_rotating" (
	"emoji" varchar(10) PRIMARY KEY NOT NULL,
	"position" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "emoji_usage" (
	"emoji" varchar(10) NOT NULL,
	"month" varchar(7) NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "emoji_usage_emoji_month_pk" PRIMARY KEY("emoji","month")
);

--> statement-breakpoint
INSERT INTO "emoji_rotating" ("emoji", "position") VALUES
 ('😂', 0), ('😄', 1), ('😍', 2), ('😠', 3), ('💡', 4), ('⚡', 5), ('✨', 6);
