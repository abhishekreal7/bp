CREATE TABLE "founder_updates" (
	"bid_id" uuid PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "newsletter_issues" ADD COLUMN "subject" text;--> statement-breakpoint
ALTER TABLE "newsletter_issues" ADD COLUMN "entries" jsonb;--> statement-breakpoint
ALTER TABLE "founder_updates" ADD CONSTRAINT "founder_updates_bid_id_bids_id_fk" FOREIGN KEY ("bid_id") REFERENCES "public"."bids"("id") ON DELETE no action ON UPDATE no action;