ALTER TYPE "public"."review" ADD VALUE 'hidden' BEFORE 'pending';--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "manage_key" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "manage_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_manage_key_unique" UNIQUE("manage_key");