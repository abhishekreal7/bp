import { z } from "zod";
import { trackProduct } from "@/lib/archive";
import { handle, redis } from "@/lib/http";
import { db, requireThat } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { Ratelimit } from "@upstash/ratelimit";
const clicksPerMinute = 40;
const clicks =
  redis &&
  new Ratelimit({
    redis,
    prefix: "slotbid:archive",
    limiter: Ratelimit.slidingWindow(clicksPerMinute, "1 m"),
  });
// Bound the fallback to one minute of counters on hosts without Redis.
const fallbackCounts = new Map<string, number>();
let fallbackMinute = -1;

async function limitClick(req: Request) {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (clicks) {
    requireThat((await clicks.limit(ip)).success, "Too many clicks", 429);
    return;
  }

  const minute = Math.floor(Date.now() / 60_000);
  if (minute !== fallbackMinute) {
    fallbackCounts.clear();
    fallbackMinute = minute;
  }
  const bucket = fallbackCounts.has(ip) || fallbackCounts.size < 4096
    ? ip
    : "overflow";
  const count = fallbackCounts.get(bucket) ?? 0;
  requireThat(count < clicksPerMinute, "Too many clicks", 429);
  fallbackCounts.set(bucket, count + 1);
}

export async function POST(req: Request) {
  return handle(async () => {
    const site = req.headers.get("sec-fetch-site");
    requireThat(!site || site === "same-origin", "Cross-site click", 403);
    const params = new URL(req.url).searchParams;
    const domain = params.get("featured");
    if (domain !== null) {
      requireThat(
        [...featuredSites, ...directorySpotlights].some(
          (s) => s.domain === domain,
        ),
        "Unknown featured website",
        404,
      );
      await limitClick(req);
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
    await limitClick(req);
    const mobile = /mobile|android/i.test(req.headers.get("user-agent") || "");
    await trackProduct(slug, mobile ? "mobile" : "desktop");
    return { ok: true };
  });
}
