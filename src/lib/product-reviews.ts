import { headers, cookies } from "next/headers";
import { z } from "zod";
import { db, local } from "./db";
import { directorySpotlights, featuredSites } from "./featured";
import { samples } from "./showcase-samples";

export const reviewerCookie = "bidapest-reviewer";

export async function reviewerId() {
  const value = (await cookies()).get(reviewerCookie)?.value;
  return z.uuid().safeParse(value).data ?? null;
}

export async function standaloneProduct(slug: string) {
  const site = [...featuredSites, ...directorySpotlights].find(s => s.domain === slug);
  if (site) return { ...site, example: false as const };
  if (process.env.NODE_ENV !== "development" || !local) return;
  const host = (await headers()).get("host") ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return;
  const idx = samples.findIndex(([name]) => name.toLowerCase() + ".example" === slug);
  if (idx < 0) return;
  const sample = samples[idx];
  return {
    name: sample[0],
    tagline: sample[1],
    category: sample[2],
    domain: slug,
    listed: "",
    placementCents: sample[3],
    description: sample[6],
    clicks: sample[7],
    sampleIndex: idx,
    logo: null,
    url: null,
    example: true,
    icon: sample[4],
    color: sample[5],
  } as const;
}

export type Rating = { average: number; count: number };

export async function ratingsFor(products: string[]): Promise<Record<string, Rating>> {
  if (!products.length) return {};
  const rows = await db<(Rating & { product: string })[]>`
    select product, avg(stars)::float8 as average, count(*)::int as count
    from product_reviews where product in ${db(products)} group by product`;
  return Object.fromEntries(rows.map(({ product, average, count }) => [product, { average, count }]));
}

export async function ratingsHiddenFor(products: string[]): Promise<Set<string>> {
  if (!products.length) return new Set();
  const rows = await db<{ product: string }[]>`
    select product from product_settings
    where product in ${db(products)} and hide_ratings = true`;
  return new Set(rows.map((r) => r.product));
}

export async function ratingsHidden(product: string): Promise<boolean> {
  const [row] = await db<{ hide_ratings: boolean }[]>`
    select hide_ratings from product_settings where product = ${product}`;
  return Boolean(row?.hide_ratings);
}

export async function bannerStylesFor(
  products: string[],
): Promise<Record<string, string>> {
  if (!products.length) return {};
  const rows = await db<{ product: string; banner_style: string }[]>`
    select product, banner_style from product_settings
    where product in ${db(products)} and banner_style is not null`;
  return Object.fromEntries(rows.map((r) => [r.product, r.banner_style]));
}

export async function productSettingsFor(
  products: string[],
): Promise<{ hiddenRatings: Set<string>; bannerStyles: Record<string, string> }> {
  if (!products.length) return { hiddenRatings: new Set(), bannerStyles: {} };
  const rows = await db<
    { product: string; hide_ratings: boolean; banner_style: string | null }[]
  >`
    select product, hide_ratings, banner_style from product_settings
    where product in ${db(products)} and (hide_ratings = true or banner_style is not null)`;
  const hiddenRatings = new Set<string>();
  const bannerStyles: Record<string, string> = {};
  for (const r of rows) {
    if (r.hide_ratings) hiddenRatings.add(r.product);
    if (r.banner_style) bannerStyles[r.product] = r.banner_style;
  }
  return { hiddenRatings, bannerStyles };
}

export async function bannerStyleFor(product: string): Promise<string | null> {
  const [row] = await db<{ banner_style: string | null }[]>`
    select banner_style from product_settings where product = ${product}`;
  return row?.banner_style ?? null;
}

export async function productPageSettings(
  product: string,
): Promise<{ bannerStyle: string | null; techStack: string | null }> {
  const [row] = await db<
    { banner_style: string | null; tech_stack: string | null }[]
  >`select banner_style, tech_stack from product_settings where product = ${product}`;
  return {
    bannerStyle: row?.banner_style ?? null,
    techStack: row?.tech_stack ?? null,
  };
}

export async function reviewsFor(product: string) {
  const reviewer = await reviewerId();
  return db<{ stars: number; body: string; updated_at: Date; mine: boolean }[]>`
    select stars, body, updated_at, reviewer is not distinct from ${reviewer}::uuid as mine
    from product_reviews where product = ${product}
      and (body <> '' or reviewer = ${reviewer}::uuid)
    order by mine desc, updated_at desc limit 30`;
}
