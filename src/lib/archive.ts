import { cache } from "react";
import { db, local, base } from "./db";

export type Listing = {
  slug: string;
  name: string;
  url: string;
  logo: string | null;
  category: string;
  description: string | null;
  tagline: string;
  current: boolean;
  spotlight: boolean;
  early_backer: boolean;
  cents: number;
  clicks: number;
  listed: Date;
  updated: Date;
};
export type Profile = Listing & { held: number };
export const absolute = (path: string) => new URL(path, base()).href;

// Shared publication rules for HTML, discovery and click attribution. A timed
// offer is only published once it wins, clears payment and passes moderation.
const placements = (slug?: string) => db`
 select b.id,b.product_slug slug,b.name,b.url,b.logo,b.cents,
 b.tagline,b.category,b.description,b.held_ms,b.held_since,b.updated_at,
 a.ends_at is null as spotlight, b.winner and a.ends_at is null as current,
 exists(select 1 from early_backers e where e.org_id=o.id and e.product_slug=b.product_slug) as early_backer,
 coalesce(p.created_at,b.created_at) as paid_at
 from bids b join auctions a on a.id=b.auction_id
 join slots s on s.id=a.slot_id join organizations o on o.id=s.org_id
 left join payments p on p.bid_id=b.id
 where b.review='approved' and b.fingerprint<>'seed'
 and ((s.showcase and a.ends_at is null) or (b.winner and a.status='settled'))
 and ((not o.sandbox and p.state in ('succeeded','refund_pending','refund_failed')) or (o.sandbox and ${local}))
 ${slug ? db`and b.product_slug=${slug}` : db``}`;

// Preserve previously supplied details when a repeat buyer leaves fields blank.
// Aggregate clicks once per eligible bid instead of a correlated subquery per row.
const listings = db`
 select eligible.slug,(array_agg(eligible.name order by eligible.current desc,eligible.paid_at desc))[1] as name,
 (array_agg(eligible.url order by eligible.current desc,eligible.paid_at desc))[1] as url,
 (array_agg(eligible.logo order by eligible.paid_at desc) filter (where eligible.logo is not null))[1] as logo,
 coalesce((array_agg(eligible.tagline order by eligible.paid_at desc) filter (where eligible.tagline is not null))[1],'Featured on Bidapest') as tagline,
 coalesce((array_agg(eligible.category order by eligible.paid_at desc) filter (where eligible.category is not null))[1],'Project') as category,
 (array_agg(eligible.description order by eligible.paid_at desc) filter (where eligible.description is not null))[1] as description,
 bool_or(eligible.current) as current,bool_or(eligible.spotlight) as spotlight,bool_or(eligible.early_backer) as early_backer,
 coalesce(sum(cc.click_count),0)::int as clicks,
 max(eligible.cents) as cents,min(eligible.paid_at) as listed,max(eligible.updated_at) as updated
 from eligible
 left join (
   select bid_id, count(*)::int as click_count
   from clicks
   where bid_id in (select id from eligible)
   group by bid_id
 ) cc on cc.bid_id = eligible.id
 group by eligible.slug`;

export function directory(exclude?: string, limit?: number) {
  const safeLimit =
    limit != null && Number.isFinite(limit) && limit > 0
      ? Math.trunc(limit)
      : undefined;
  return db<
    Listing[]
  >`with eligible as (${placements()}) select * from (${listings}) as catalog
 ${exclude ? db`where slug<>${exclude}` : db``}
 order by current desc,updated desc,slug ${
   exclude ? db`limit 4` : safeLimit ? db`limit ${safeLimit}` : db``
 }`;
}
export const profile = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,67}$/.test(slug)) return;
  const [row] = await db<Profile[]>`
 with eligible as (${placements(slug)}) select catalog.*,
 (select coalesce(sum(held_ms + coalesce(extract(epoch from now()-held_since)*1000,0)) filter(where spotlight),0)::float8 from eligible) held
 from (${listings}) catalog`;
  return row;
});
export function archiveDates() {
  return db<
    { slug: string; updated: Date }[]
  >`select slug,max(updated_at) updated from (${placements()}) e group by slug order by updated desc,slug`;
}
export type HallOfFameEntry = {
  slug: string;
  name: string;
  logo: string | null;
  url: string;
  current: boolean;
  held: number;
};

export function hallOfFame() {
  return db<HallOfFameEntry[]>`
    with eligible as (${placements()}), reigns as (
      select slug, bool_or(current) as current,
        sum(held_ms + coalesce(greatest(extract(epoch from now()-held_since)*1000,0),0))::float8 as held
      from eligible
      where spotlight
        and exists (select 1 from payments p where p.bid_id=eligible.id and p.state='succeeded' and p.confirmed_live)
        and (current or held_ms>0)
      group by slug
    )
    select catalog.slug,catalog.name,catalog.logo,catalog.url,reigns.current,reigns.held
    from (${listings}) catalog join reigns using (slug)
    order by reigns.held desc,catalog.slug`;
}
export function founderUpdates() {
  return db<
    {
      slug: string;
      name: string;
      logo: string | null;
      title: string;
      body: string;
      updated_at: Date;
    }[]
  >`
    with eligible as (${placements()})
    select * from (
      select distinct on (e.slug) e.slug,e.name,e.logo,f.title,f.body,f.updated_at
      from founder_updates f join eligible e on e.id=f.bid_id
      join payments p on p.bid_id=e.id and p.state='succeeded'
      order by e.slug,f.updated_at desc,f.bid_id
    ) updates order by updated_at desc,slug limit 40`;
}
export async function trackProduct(slug: string, device: string) {
  await db`insert into clicks(bid_id,referrer,device,utm)
 select id,${new URL(base()).hostname},${device},'{}'::jsonb from (${placements(slug)}) e
 order by current desc, paid_at desc limit 1`;
}
