-- Do not silently strand authorizations or convert them to a second charge.
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM payments WHERE intent LIKE 'pi\_%' AND state NOT IN ('canceled','succeeded','refunded')) OR EXISTS (SELECT 1 FROM outbox WHERE kind='release' AND sent_at IS NULL)
 THEN RAISE EXCEPTION 'Resolve pending legacy payments and releases before upgrading'; END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "organizations" DROP CONSTRAINT "organizations_stripe_account_unique";--> statement-breakpoint
ALTER TABLE "payments" DROP CONSTRAINT "one_hold";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "stripe_account";--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "one_payment" UNIQUE("auction_id","key");

--> statement-breakpoint
UPDATE slots SET theme='Pearl Light' WHERE theme='Stripe Light';
--> statement-breakpoint
UPDATE bids SET name='Pitch', email='hello@pitch.example', url='https://pitch.com'
WHERE fingerprint='seed' AND name='Stripe' AND email='hello@stripe.example';
