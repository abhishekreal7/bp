CREATE TABLE "badge_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"domain" text NOT NULL,
	"tagline" text NOT NULL,
	"category" text DEFAULT 'Project' NOT NULL,
	"logo" text,
	"email" text NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "badge_listings_slug_unique" UNIQUE("slug"),
	CONSTRAINT "badge_listings_url_unique" UNIQUE("url"),
	CONSTRAINT "badge_listings_domain_unique" UNIQUE("domain")
);
--> statement-breakpoint
CREATE INDEX "badge_active_created" ON "badge_listings" USING btree ("active","created_at");