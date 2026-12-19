import type { Tx } from "./db";

export async function awardEarlyBacker(t: Tx, org: string, slug: string) {
  // Serialize across showcase rounds for the same publisher.
  await t`select pg_advisory_xact_lock(hashtextextended('slotbid-early-backer:' || ${org}::text,0))`;
  await t`insert into early_backers(org_id,product_slug,place)
    select ${org},${slug},coalesce(max(place),0)+1
    from early_backers where org_id=${org}
    having coalesce(max(place),0)<10
    on conflict (org_id,product_slug) do nothing`;
}
