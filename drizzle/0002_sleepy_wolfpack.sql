ALTER TABLE "bids" DROP CONSTRAINT "single_winner_id";--> statement-breakpoint
CREATE UNIQUE INDEX "one_winner" ON "bids" USING btree ("auction_id") WHERE winner;