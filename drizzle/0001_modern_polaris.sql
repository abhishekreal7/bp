ALTER TABLE "bids" ADD COLUMN "tagline" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "logo" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "submission" jsonb;--> statement-breakpoint
ALTER TABLE "slots" ADD COLUMN "showcase" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "showcase_round" ON "slots" USING btree ("org_id","showcase","created_at");--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "single_winner_id" UNIQUE("id","auction_id");