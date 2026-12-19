CREATE TABLE "products" (
	"slug" text PRIMARY KEY NOT NULL,
	"website" text NOT NULL,
	CONSTRAINT "products_website_unique" UNIQUE("website"),
	CONSTRAINT "clean_slug" CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "product_slug" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "held_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "held_ms" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bids" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
-- Resolve the identity at insert time for every writer, including seed imports.
-- The two unique keys serialize simultaneous claims for a name or website.
CREATE FUNCTION slotbid_product(product_name text, destination text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  site text := split_part(destination, '#', 1);
  host text := substring(site from '^https://[^/?]+');
  stem text;
  candidate text;
  found_slug text;
BEGIN
  IF host IS NOT NULL THEN
    site := lower(host) || CASE WHEN site = host || '/' THEN '' ELSE substr(site, length(host)+1) END;
  END IF;
  stem := trim(both '-' from left(regexp_replace(lower(regexp_replace(normalize(product_name, NFKD), U&'[\0300-\036f]', '', 'g')), '[^a-z0-9]+', '-', 'g'), 60));
  IF stem = '' THEN stem := 'product'; END IF;
  candidate := stem;
  LOOP
    SELECT slug INTO found_slug FROM products WHERE website=site;
    IF FOUND THEN RETURN found_slug; END IF;
    INSERT INTO products(slug,website) VALUES(candidate,site) ON CONFLICT DO NOTHING;
    IF FOUND THEN RETURN candidate; END IF;
    candidate := stem || '-' || left(gen_random_uuid()::text, 6);
  END LOOP;
END $$;
--> statement-breakpoint
UPDATE bids SET product_slug=slotbid_product(name,url), updated_at=created_at;
--> statement-breakpoint
WITH history AS (
  SELECT b.id, b.created_at, b.winner,
    lead(b.created_at) OVER (PARTITION BY auction_id ORDER BY b.created_at,b.cents) AS displaced
  FROM bids b JOIN auctions a ON a.id=b.auction_id WHERE a.ends_at IS NULL
)
UPDATE bids b SET
  held_since=CASE WHEN h.winner THEN h.created_at END,
  held_ms=CASE WHEN h.winner THEN 0 ELSE coalesce(extract(epoch FROM h.displaced-h.created_at)*1000,0) END,
  updated_at=coalesce(h.displaced,h.created_at)
FROM history h WHERE h.id=b.id;
--> statement-breakpoint
ALTER TABLE bids ALTER COLUMN product_slug SET NOT NULL;
--> statement-breakpoint
CREATE FUNCTION slotbid_bid_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  IF TG_OP='INSERT' THEN
    NEW.product_slug := slotbid_product(NEW.name, NEW.url);
    IF NEW.winner THEN NEW.held_since := NEW.created_at; END IF;
  ELSIF NEW.winner AND NOT OLD.winner THEN
    NEW.held_since := NEW.updated_at;
  ELSIF OLD.winner AND NOT NEW.winner THEN
    NEW.held_ms := OLD.held_ms + greatest(0,extract(epoch FROM NEW.updated_at-OLD.held_since)*1000)::bigint;
    NEW.held_since := NULL;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER bid_archive BEFORE INSERT OR UPDATE ON bids FOR EACH ROW EXECUTE FUNCTION slotbid_bid_history();
--> statement-breakpoint
ALTER TABLE "bids" ADD CONSTRAINT "bids_product_slug_products_slug_fk" FOREIGN KEY ("product_slug") REFERENCES "public"."products"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_history" ON "bids" USING btree ("product_slug","created_at");
