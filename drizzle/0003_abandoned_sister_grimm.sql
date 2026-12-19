CREATE TABLE "spotlight_checkouts" (
	"session" text PRIMARY KEY NOT NULL,
	"auction_id" uuid NOT NULL,
	"key" text NOT NULL,
	"fingerprint" text NOT NULL,
	"payload" jsonb,
	"state" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancel_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	CONSTRAINT "single_checkout" UNIQUE("auction_id","key")
);
--> statement-breakpoint
ALTER TABLE "auctions" ALTER COLUMN "ends_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "spotlight_checkouts" ADD CONSTRAINT "spotlight_checkouts_auction_id_auctions_id_fk" FOREIGN KEY ("auction_id") REFERENCES "public"."auctions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_reservation" ON "spotlight_checkouts" USING btree ("auction_id") WHERE state='open';--> statement-breakpoint
-- Only convert empty showcases. Existing paid rounds keep their original terms.
UPDATE auctions a SET ends_at=NULL, soft_close=0
FROM slots s WHERE s.id=a.slot_id AND s.showcase AND a.status='active'
AND NOT EXISTS (SELECT 1 FROM bids b WHERE b.auction_id=a.id)
AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.auction_id=a.id);
