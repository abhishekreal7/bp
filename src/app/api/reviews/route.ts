import { cookies } from "next/headers";
import { z } from "zod";
import { profile } from "@/lib/archive";
import { db, requireThat } from "@/lib/db";
import { handle, protect } from "@/lib/http";
import {
  ratingsHidden,
  reviewerCookie,
  reviewerId,
  standaloneProduct,
} from "@/lib/product-reviews";

const review = z.object({
  slug: z.string().min(1).max(100),
  stars: z.number().int().min(1).max(5),
  body: z.string().trim().max(1000),
});

export function POST(req: Request) {
  return handle(async () => {
    requireThat(req.headers.get("sec-fetch-site") === "same-origin", "Invalid origin", 403);
    requireThat(req.headers.get("content-type")?.startsWith("application/json"), "Expected JSON");
    const { slug, stars, body } = review.parse(await req.json().catch(() => null));
    await protect(req, false);
    const product = await standaloneProduct(slug) ?? await profile(slug);
    requireThat(product, "Product unavailable", 404);
    requireThat(
      !(await ratingsHidden(slug)),
      "Ratings are disabled for this product.",
      403,
    );
    const reviewer = await reviewerId() ?? crypto.randomUUID();
    await db`
      insert into product_reviews (product, reviewer, stars, body)
      values (${slug}, ${reviewer}, ${stars}, ${body})
      on conflict (product, reviewer) do update
      set stars = excluded.stars, body = excluded.body, updated_at = now()`;
    (await cookies()).set(reviewerCookie, reviewer, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/", maxAge: 31536000,
    });
    return { ok: true };
  });
}
