CREATE TABLE "product_reviews" (
  "product" text NOT NULL,
  "reviewer" uuid NOT NULL,
  "stars" integer NOT NULL CHECK ("stars" BETWEEN 1 AND 5),
  "body" text NOT NULL CHECK (char_length("body") <= 1000),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("product", "reviewer")
);
--> statement-breakpoint
CREATE INDEX "product_reviews_recent" ON "product_reviews" ("product", "updated_at" DESC);
