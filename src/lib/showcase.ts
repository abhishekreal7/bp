import { db, local, sandboxId, requireThat, type Tx } from "./db";

import { dodoReady } from "./dodo";
import type { Auction } from "./shared";
export type Product = {
  id: string | null;
  name: string | null;
  slug: string;
  tagline: string | null;
  logo: string | null;
  url: string | null;
  created_at: string;
  listed_at?: string;
  clicks?: number;
  earlyBacker?: boolean;
  cents: number;
};
export type BoardEvent = {
  id: string;
  slug: string;
  name: string;
  cents: number;
  at: string;
  spotlight: boolean;
};
export type Board = {
  auction: Auction;
  now: number;
  connected: boolean;
  leaders: Product[];
  activity?: BoardEvent[];
  earlyBackersRemaining?: number;
  featuredClicks?: Record<string, number>;
  former?: Product[];
  reserved: boolean;
  testMode?: boolean;
};
export async function featuredClickCounts(): Promise<Record<string, number>> {
  const rows = await db<{ domain: string; count: string | number }[]>`
    select domain, count from featured_clicks
  `;
  return Object.fromEntries(rows.map(({ domain, count }) => [domain, Number(count)]));
}
async function round(t: Tx, org: string) {
  const [a] =
    await t`select a.*,s.name,s.kind,s.domains,s.radius,s.accent,s.theme,s.showcase,o.sandbox,
 (select count(*)::int from bids where auction_id=a.id and review in ('approved','pending')) bid_count
 from slots s join auctions a on a.slot_id=s.id join organizations o on o.id=s.org_id
 where s.org_id=${org} and s.showcase and a.ends_at is null order by s.created_at desc limit 1`;
  return a;
}
export async function ensureRound() {
  return db.begin(async (t) => {
    const [o] =
      await t`select id from organizations where ${local ? t`id=${sandboxId}` : t`external_id=${process.env.SHOWCASE_ORG_ID || ""} and not sandbox`} for update`;
    requireThat(
      o,
      "Configure SHOWCASE_ORG_ID for your publisher workspace",
      503,
    );
    let a = await round(t, o.id);
    if (!a || !["active", "closing"].includes(a.status)) {
      const [slot] =
        await t`insert into slots(org_id,showcase,name,kind,theme,accent,radius,domains)
 values(${o.id},true,'Bid to Showcase','SaaS Directory','Linear Dark','#4b76ff',18,'{}') returning id`;
      await t`insert into auctions(slot_id,reserve,increment,soft_close,ends_at) values(${slot.id},100,100,0,null)`;
      a = await round(t, o.id);
    }
    return { a, org: o.id };
  });
}
export async function board(): Promise<Board> {
  const { a, org } = await ensureRound();
  const featuredClicks = await featuredClickCounts();
  const backers = await db<
    { product_slug: string }[]
  >`select product_slug from early_backers where org_id=${org}`;
  const backerSlugs = new Set(backers.map((row) => row.product_slug));
  const leaders = await db<Product[]>`select * from (
    select distinct on (product_slug) id,name,url,tagline,logo,cents,winner,product_slug slug,
      coalesce(held_since,created_at) created_at,
      min(b.created_at) over (partition by product_slug) listed_at
    from bids b where auction_id=${a.id} and review='approved'
    order by product_slug,cents desc,winner desc,created_at asc,id
    ) ranked order by cents desc,winner desc,created_at asc,id`;
  // Keep repeat bids in the feed even though the rankings group by product.
  const activity = await db<BoardEvent[]>`
    select b.id, b.product_slug slug, b.name, b.cents,
      coalesce(b.held_since, b.created_at) as "at",
      (b.winner or b.held_ms > 0) as spotlight
    from bids b
    where b.auction_id=${a.id} and b.review='approved' and b.fingerprint <> 'seed'
      and exists (
        select 1 from payments p
        where p.bid_id=b.id and p.state='succeeded' and p.confirmed_live
      )
    order by "at" desc, b.id desc limit 10`;
  const recent = leaders;
  if (recent.length) {
    const stats = await db<{ slug: string; clicks: number }[]>`
      select b.product_slug slug, count(*)::int clicks
      from clicks c join bids b on b.id=c.bid_id
      where b.auction_id=${a.id} and b.review='approved'
        and b.product_slug in ${db(recent.map((p) => p.slug))}
      group by b.product_slug`;
    const totals = new Map(stats.map((row) => [row.slug, row.clicks]));
    for (const p of recent) {
      p.clicks = totals.get(p.slug) ?? 0;
      p.earlyBacker = backerSlugs.has(p.slug);
    }
  }
  const [active] =
    await db`select 1 from spotlight_checkouts where auction_id=${a.id} and state='open' and created_at>now()-interval '3 minutes'`;
  const ready =
    a.sandbox ||
    !!(
      dodoReady() &&
      process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN &&
      process.env.TURNSTILE_SECRET &&
      process.env.NEXT_PUBLIC_TURNSTILE_KEY &&
      process.env.APP_URL
    );
  return {
    testMode:
      !a.sandbox && process.env.DODO_PAYMENTS_ENVIRONMENT === "test_mode",
    auction: { ...a, views: 0, clicks: leaders[0]?.clicks ?? 0 } as Auction,
    now: Date.now(),
    connected: ready,
    activity,
    earlyBackersRemaining: 10 - backers.length,
    featuredClicks,
    leaders,
    reserved: !!active,
  };
}
