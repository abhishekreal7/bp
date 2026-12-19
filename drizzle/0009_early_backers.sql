CREATE TABLE "early_backers" (
	"org_id" uuid NOT NULL,
	"product_slug" text NOT NULL,
	"place" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "early_backers_org_id_product_slug_pk" PRIMARY KEY("org_id","product_slug"),
	CONSTRAINT "early_backer_place" UNIQUE("org_id","place"),
	CONSTRAINT "early_backer_limit" CHECK ("early_backers"."place" between 1 and 10)
);
--> statement-breakpoint
ALTER TABLE "early_backers" ADD CONSTRAINT "early_backers_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "early_backers" ADD CONSTRAINT "early_backers_product_slug_products_slug_fk" FOREIGN KEY ("product_slug") REFERENCES "public"."products"("slug") ON DELETE no action ON UPDATE no action;