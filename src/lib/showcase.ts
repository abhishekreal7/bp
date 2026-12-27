import { db, local, sandboxId, type Tx } from "./db";
import { lockShowcaseWorkspace, showcaseOwner } from "./showcase-owner";
import { listingMinimumCents, rankIncrement, type Auction } from "./shared";

import { dodoReady } from "./dodo";
import { whopPreferred, whopReady } from "./whop";
import { rateLimitReady } from "./http";
import { listedDateFilter, listedDateWindow } from "./listed-date";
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
  listed?: string;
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
  const [row] = local
    ? await db`
        select a.*,s.name,s.kind,s.domains,s.radius,s.accent,s.theme,s.showcase,o.sandbox,o.id as org_id_resolved,
          (select count(*)::int from bids where auction_id=a.id and review in ('approved','pending')) bid_count
        from organizations o
        join slots s on s.org_id=o.id and s.showcase
        join auctions a on a.slot_id=s.id and a.ends_at is null
        where o.id=${sandboxId} and o.sandbox
        order by s.created_at desc limit 1`
    : await db`
        select a.*,s.name,s.kind,s.domains,s.radius,s.accent,s.theme,s.showcase,o.sandbox,o.id as org_id_resolved,
          (select count(*)::int from bids where auction_id=a.id and review in ('approved','pending')) bid_count
        from organizations o
        join slots s on s.org_id=o.id and s.showcase
        join auctions a on a.slot_id=s.id and a.ends_at is null
        where o.external_id=${showcaseOwner()} and not o.sandbox
        order by s.created_at desc limit 1`;
  if (!row || !["active", "closing"].includes(row.status)) return null;
  const { org_id_resolved, ...a } = row;
  return { a, org: org_id_resolved as string };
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
  const now = Date.now();
  const dateWindow = listedDateWindow(listedDateFilter(options.listed), now);

  const { a, org } = (await readActiveRound()) ?? (await ensureRound());

  const filterClause = db`
    where true
    ${dateWindow ? db`and ranked.listed_at >= ${new Date(dateWindow.start)} and ranked.listed_at < ${new Date(dateWindow.end)}` : db``}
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

  const [payload] = await db<{
    featured_clicks: { domain: string; count: number }[];
    backers: string[];
    categories: string[];
    total: number;
    leaders: Product[];
    activity: BoardEvent[];
    reserved: boolean;
  }[]>`
    with ranked as (
      select distinct on (product_slug)
        id, name, url, tagline, logo, category, cents, winner, product_slug slug,
        coalesce(held_since, created_at) created_at,
        min(b.created_at) over (partition by product_slug) listed_at
      from bids b
      where auction_id=${a.id} and review='approved'
      order by product_slug, cents desc, winner desc, created_at asc, id
    ),
    filtered as (
      select id, name, url, tagline, logo, category, cents, winner, slug, created_at, listed_at
      from ranked
      ${filterClause}
    ),
    paged as (
      select *, row_number() over () as ord from (
        select * from filtered ranked
        ${orderClause}
        limit ${limit} offset ${offset}
      ) ordered
    ),
    click_totals as (
      select b.product_slug slug, count(*)::int clicks
      from clicks c join bids b on b.id=c.bid_id
      where b.auction_id=${a.id} and b.review='approved'
        and b.product_slug in (select slug from paged)
      group by b.product_slug
    )
    select
      coalesce((select json_agg(json_build_object('domain', domain, 'count', count)) from featured_clicks), '[]'::json) as featured_clicks,
      coalesce((select json_agg(product_slug) from early_backers where org_id=${org}), '[]'::json) as backers,
      coalesce((
        select json_agg(cat order by cat) from (
          select distinct trim(tag) as cat
          from ranked r cross join lateral unnest(string_to_array(coalesce(nullif(r.category, ''), 'Project'), ',')) as tags(tag)
        ) c
      ), '[]'::json) as categories,
      coalesce((select count(*)::int from filtered), 0) as total,
      coalesce((
        select json_agg(
          json_build_object(
            'id', p.id,
            'name', p.name,
            'url', p.url,
            'tagline', p.tagline,
            'logo', p.logo,
            'category', p.category,
            'cents', p.cents,
            'winner', p.winner,
            'slug', p.slug,
            'created_at', p.created_at,
            'listed_at', p.listed_at,
            'clicks', coalesce(ct.clicks, 0)
          ) order by p.ord
        )
        from paged p
        left join click_totals ct on ct.slug = p.slug
      ), '[]'::json) as leaders,
      coalesce((
        select json_agg(ev order by ev."at" desc, ev.id desc) from (
          select b.id, b.product_slug slug, b.name, b.cents,
            coalesce(b.held_since, b.created_at) as "at",
            (b.winner or b.held_ms > 0) as spotlight
          from bids b
          where b.auction_id=${a.id} and b.review='approved' and b.fingerprint <> 'seed'
            and exists (
              select 1 from payments p
              where p.bid_id=b.id and p.state='succeeded' and p.confirmed_live
            )
          order by "at" desc, b.id desc limit 10
        ) ev
      ), '[]'::json) as activity,
      exists(
        select 1 from spotlight_checkouts
        where auction_id=${a.id} and state='open' and created_at>now()-interval '3 minutes'
      ) as reserved`;

  const featuredClicks = Object.fromEntries(
    (payload?.featured_clicks ?? []).map(({ domain, count }) => [
      domain,
      Number(count),
    ]),
  );
  const backerSlugs = new Set(payload?.backers ?? []);
  const availableCategories = payload?.categories ?? [];
  const total = payload?.total ?? 0;
  const leaders = (payload?.leaders ?? []).map((p) => ({
    ...p,
    earlyBacker: backerSlugs.has(p.slug),
  }));
  const activity = payload?.activity ?? [];
  const active = payload?.reserved;
  const ready =
    a.sandbox ||
    !!(
      (whopPreferred() ? whopReady() : dodoReady()) &&
      rateLimitReady() &&
      process.env.TURNSTILE_SECRET &&
      process.env.NEXT_PUBLIC_TURNSTILE_KEY &&
      process.env.APP_URL
    );
  return {
    testMode:
      !a.sandbox &&
      !whopPreferred() &&
      process.env.DODO_PAYMENTS_ENVIRONMENT === "test_mode",
    // Cloudflare provides the public site key at request time, after the JS build.
    auction: { ...a, turnstileKey: process.env.NEXT_PUBLIC_TURNSTILE_KEY, views: 0, clicks: leaders[0]?.clicks ?? 0 } as Auction,
    now,
    connected: ready,
    activity,
    earlyBackersRemaining: 10 - backerSlugs.size,
    featuredClicks,
    leaders,
    totalLeaders: total,
    hasMore: offset + leaders.length < total,
    offset,
    limit,
    availableCategories,
    // Permanent leaderboard allows concurrent checkouts; never lock out other buyers.
    reserved: !a.showcase && !!active,
  };
}
