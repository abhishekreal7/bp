import { db, local, sandboxId, type Tx } from "./db";
import { lockShowcaseWorkspace, showcaseOwner } from "./showcase-owner";
import { listingMinimumCents, rankIncrement, type Auction } from "./shared";

import { dodoReady } from "./dodo";
import { rateLimitReady } from "./http";
export type Product = {
  id: string | null;
  name: string | null;
  slug: string;
  category?: string | null;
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
export type BoardQuery = {
  limit?: number;
  offset?: number;
  q?: string;
  category?: string;
  sort?: "top" | "newest";
};
export const BOARD_PAGE_SIZE = 100;
export const BOARD_MAX_PAGE_SIZE = 100;
export type Board = {
  auction: Auction;
  now: number;
  connected: boolean;
  leaders: Product[];
  totalLeaders?: number;
  hasMore?: boolean;
  offset?: number;
  limit?: number;
  availableCategories?: string[];
  activity?: BoardEvent[];
  earlyBackersRemaining?: number;
  featuredClicks?: Record<string, number>;
  former?: Product[];
  reserved: boolean;
  testMode?: boolean;
};
function escapeLike(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}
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
    const org = await lockShowcaseWorkspace(t);
    let a = await round(t, org);
    if (!a || !["active", "closing"].includes(a.status)) {
      const [slot] =
        await t`insert into slots(org_id,showcase,name,kind,theme,accent,radius,domains)
 values(${org},true,'Bid to Showcase','SaaS Directory','Linear Dark','#4b76ff',18,'{}') returning id`;
      await t`insert into auctions(slot_id,reserve,increment,soft_close,ends_at) values(${slot.id},${listingMinimumCents},${rankIncrement},0,null)`;
      a = await round(t, org);
    }
    return { a, org };
  });
}
async function readActiveRound() {
  const [org] = local
    ? await db<{ id: string }[]>`select id from organizations where id=${sandboxId} and sandbox`
    : await db<{ id: string }[]>`select id from organizations where external_id=${showcaseOwner()} and not sandbox`;
  if (!org) return null;
  const [a] = await db`select a.*,s.name,s.kind,s.domains,s.radius,s.accent,s.theme,s.showcase,o.sandbox,
 (select count(*)::int from bids where auction_id=a.id and review in ('approved','pending')) bid_count
 from slots s join auctions a on a.slot_id=s.id join organizations o on o.id=s.org_id
 where s.org_id=${org.id} and s.showcase and a.ends_at is null order by s.created_at desc limit 1`;
  if (!a || !["active", "closing"].includes(a.status)) return null;
  return { a, org: org.id };
}
export async function board(options: BoardQuery = {}): Promise<Board> {
  const limit = Math.max(
    1,
    Math.min(BOARD_MAX_PAGE_SIZE, Math.trunc(options.limit ?? BOARD_PAGE_SIZE)),
  );
  const offset = Math.max(0, Math.trunc(options.offset ?? 0));
  const q = (options.q ?? "").trim().slice(0, 100);
  const category = (options.category ?? "").trim().slice(0, 40);
  const sort = options.sort === "newest" ? "newest" : "top";
  const pattern = q ? `%${escapeLike(q)}%` : null;

  const { a, org } = (await readActiveRound()) ?? (await ensureRound());

  const filterClause = db`
    where true
    ${category ? db`and ${category} = any(regexp_split_to_array(coalesce(nullif(ranked.category, ''), 'Project'), ' *, *'))` : db``}
    ${
      pattern
        ? db`and (
            ranked.name ilike ${pattern} escape '\\'
            or coalesce(ranked.tagline, '') ilike ${pattern} escape '\\'
            or coalesce(ranked.category, '') ilike ${pattern} escape '\\'
            or coalesce(ranked.url, '') ilike ${pattern} escape '\\'
          )`
        : db``
    }`;
  const orderClause =
    sort === "newest"
      ? db`order by ranked.listed_at desc, ranked.cents desc, ranked.winner desc, ranked.created_at asc, ranked.id`
      : db`order by ranked.cents desc, ranked.winner desc, ranked.created_at asc, ranked.id`;

  const [
    featuredClicks,
    backers,
    categoryRows,
    totalRows,
    leaders,
    activity,
    activeRows,
  ] = await Promise.all([
    featuredClickCounts(),
    db<{ product_slug: string }[]>`select product_slug from early_backers where org_id=${org}`,
    db<{ category: string }[]>`
      select distinct trim(tag) as category
      from bids b cross join lateral unnest(string_to_array(coalesce(nullif(b.category, ''), 'Project'), ',')) as tags(tag)
      where b.auction_id=${a.id} and b.review='approved'
      order by category`,
    db<{ total: number }[]>`
      with ranked as (
        select distinct on (product_slug)
          product_slug, name, tagline, category, url
        from bids b
        where auction_id=${a.id} and review='approved'
        order by product_slug, cents desc, winner desc, created_at asc, id
      )
      select count(*)::int as total from ranked ${filterClause}`,
    db<Product[]>`
      with ranked as (
        select distinct on (product_slug)
          id, name, url, tagline, logo, category, cents, winner, product_slug slug,
          coalesce(held_since, created_at) created_at,
          min(b.created_at) over (partition by product_slug) listed_at
        from bids b
        where auction_id=${a.id} and review='approved'
        order by product_slug, cents desc, winner desc, created_at asc, id
      )
      select id, name, url, tagline, logo, category, cents, winner, slug, created_at, listed_at
      from ranked
      ${filterClause}
      ${orderClause}
      limit ${limit} offset ${offset}`,
    // Keep repeat bids in the feed even though the rankings group by product.
    db<BoardEvent[]>`
      select b.id, b.product_slug slug, b.name, b.cents,
        coalesce(b.held_since, b.created_at) as "at",
        (b.winner or b.held_ms > 0) as spotlight
      from bids b
      where b.auction_id=${a.id} and b.review='approved' and b.fingerprint <> 'seed'
        and exists (
          select 1 from payments p
          where p.bid_id=b.id and p.state='succeeded' and p.confirmed_live
        )
      order by "at" desc, b.id desc limit 10`,
    db`select 1 from spotlight_checkouts where auction_id=${a.id} and state='open' and created_at>now()-interval '3 minutes'`,
  ]);

  const backerSlugs = new Set(backers.map((row) => row.product_slug));
  const availableCategories = categoryRows.map((r) => r.category);
  const total = totalRows[0]?.total ?? 0;
  const active = activeRows[0];

  if (leaders.length) {
    const stats = await db<{ slug: string; clicks: number }[]>`
      select b.product_slug slug, count(*)::int clicks
      from clicks c join bids b on b.id=c.bid_id
      where b.auction_id=${a.id} and b.review='approved'
        and b.product_slug in ${db(leaders.map((p) => p.slug))}
      group by b.product_slug`;
    const totals = new Map(stats.map((row) => [row.slug, row.clicks]));
    for (const p of leaders) {
      p.clicks = totals.get(p.slug) ?? 0;
      p.earlyBacker = backerSlugs.has(p.slug);
    }
  }
  const ready =
    a.sandbox ||
    !!(
      dodoReady() &&
      rateLimitReady() &&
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
    totalLeaders: total,
    hasMore: offset + leaders.length < total,
    offset,
    limit,
    availableCategories,
    reserved: !!active,
  };
}
