CREATE TABLE "product_settings" (
  "product" text PRIMARY KEY,
  "hide_ratings" boolean NOT NULL DEFAULT false,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
