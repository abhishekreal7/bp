import { after } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";
export async function GET(
  r: Request,
  { params }: { params: Promise<{ clickId: string }> },
) {
  const { clickId } = await params;
  if (!z.uuid().safeParse(clickId)) return new Response(null, { status: 404 });
  const [bid] =
    await db`select b.url from bids b join auctions a on b.auction_id=a.id join slots s on a.slot_id=s.id where b.id=${clickId} and b.review='approved' and ((not s.showcase and b.winner) or (s.showcase and ((a.status='active' and (a.ends_at is null or a.ends_at>now())) or (b.winner and a.status='settled' and a.closed_at>now()-interval '24 hours'))))`;
  if (!bid) return new Response(null, { status: 404 });
  const url = new URL(bid.url);
  const utm: Record<string, string> = {};
  for (const [key, value] of new URL(r.url).searchParams)
    if (/^utm_(source|medium|campaign|term|content)$/.test(key)) {
      utm[key] = value.slice(0, 128);
      url.searchParams.set(key, utm[key]);
    }
  let ref = "";
  try {
    ref = new URL(r.headers.get("referer")!).hostname;
  } catch {}
  const device = /mobile|android/i.test(r.headers.get("user-agent") || "")
    ? "mobile"
    : "desktop";
  const geo = r.headers.get("x-vercel-ip-country")?.slice(0, 2) || null;
  after(async () => {
    await db`insert into clicks(bid_id,referrer,country,device,utm) values(${clickId},${ref},${geo},${device},${db.json(utm)})`;
  });
  return Response.redirect(url, 302);
}
