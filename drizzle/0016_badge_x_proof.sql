ALTER TABLE "badge_listings" ADD COLUMN "proof_type" text DEFAULT 'badge' NOT NULL;--> statement-breakpoint
ALTER TABLE "badge_listings" ADD COLUMN "proof_url" text;