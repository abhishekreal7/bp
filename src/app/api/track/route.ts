import { z } from "zod";
import { trackProduct } from "@/lib/archive";
import { protect, handle, redis } from "@/lib/http";
import { db, requireThat } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { Ratelimit } from "@upstash/ratelimit";
const clicks =
  redis &&
  new Ratelimit({
    redis,
    prefix: "slotbid:archive",
    limiter: Ratelimit.slidingWindow(40, "1 m"),
  });
export async function POST(req: Request) {
  return handle(async () => {
    const site = req.headers.get("sec-fetch-site");
    requireThat(!site || site === "same-origin", "Cross-site click", 403);
    const params = new URL(req.url).searchParams;
    if (clicks) {
      const ip =
        req.headers.get("x-real-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0] ||
        "unknown";
      requireThat((await clicks.limit(ip)).success, "Too many clicks", 429);
    } else await protect(req, false);
    const domain = params.get("featured");
    if (domain !== null) {
      requireThat(
        [...featuredSites, ...directorySpotlights].some(
          (s) => s.domain === domain,
        ),
        "Unknown featured website",
        404,
      );
      const [row] =
        await db`insert into featured_clicks(domain,count) values (${domain},1)
        on conflict (domain) do update set count=featured_clicks.count+1 returning count`;
      return { count: Number(row.count) };
    }
    const slug = z
      .string()
      .max(67)
      .regex(/^[a-z0-9-]+$/)
      .parse(params.get("slug"));
    const mobile = /mobile|android/i.test(req.headers.get("user-agent") || "");
    await trackProduct(slug, mobile ? "mobile" : "desktop");
    return { ok: true };
  });
}
