import { createHash, randomBytes } from "node:crypto";
import { db, local, type Tx } from "./db";
import { z } from "zod";
import { BANNER_STYLE_IDS } from "./banner-styles";
import { parseTechStack } from "./tech-stack";

const token = () => randomBytes(32).toString("base64url");
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const valid = (value: string) => /^[\w-]{43}$/.test(value);

export async function issueListingLink(t: Tx, bid: string) {
  const value = token();
  await t`update bids set manage_key=${"link:" + hash(value)}, manage_until=now()+interval '7 days' where id=${bid}`;
  return value;
}

export async function redeemListingLink(value: string) {
  if (!valid(value)) return;
  const session = token();
  const [bid] =
    await db`update bids b set manage_key=${"session:" + hash(session)}, manage_until=now()+interval '30 days'
    where b.manage_key=${"link:" + hash(value)} and b.manage_until>now() and b.review='approved'
      and exists(select 1 from payments p where p.bid_id=b.id and p.state='succeeded')
    returning id`;
  if (bid) return session;
}

export async function requestListingLink(receipt: string) {
  return db.begin(async (t) => {
    const [bid] = await t`select b.id,s.org_id from bids b
      join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id
      join payments p on p.bid_id=b.id and p.state='succeeded'
      where b.token=${receipt} and b.review='approved' and s.showcase and a.ends_at is null
      for update of b`;
    if (!bid) return;
    const [recent] =
      await t`select 1 from outbox where org_id=${bid.org_id} and kind in ('mail.receipt','mail.manage')
      and payload->>'bid'=${bid.id} and (sent_at is null or sent_at>now()-interval '10 minutes') limit 1`;
    if (recent) return;
    const manage = await issueListingLink(t, bid.id);
    await t`insert into outbox(org_id,kind,payload) values(${bid.org_id},'mail.manage',${t.json({ bid: bid.id, manage })})`;
  });
}

export async function managedListing(session: string) {
  if (!valid(session)) return;
  const [row] =
    await db`select b.id,b.name,b.url,b.tagline,b.description,b.product_slug,b.winner,b.held_ms,
      f.title as update_title,f.body as update_body,
      coalesce(ps.hide_ratings, false) as hide_ratings,
      coalesce(ps.banner_style, 'default') as banner_style,
      coalesce(ps.tech_stack, '') as tech_stack,
      exists(select 1 from early_backers e where e.org_id=s.org_id and e.product_slug=b.product_slug) as early_backer
    from bids b join payments p on p.bid_id=b.id and p.state='succeeded'
    join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id
    left join founder_updates f on f.bid_id=b.id
    left join product_settings ps on ps.product=b.product_slug
    where b.manage_key=${"session:" + hash(session)} and b.manage_until>now() and b.review='approved'`;
  return row;
}

export const listingEdits = z.object({
  tagline: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n]+$/),
  description: z.string().trim().max(1600),
  hideRatings: z.boolean().optional(),
  bannerStyle: z.enum(BANNER_STYLE_IDS).optional(),
  techStack: z.string().max(320).optional(),
});

export const founderUpdate = z.object({
  title: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[^\r\n]+$/),
  body: z.string().trim().min(10).max(1200),
});

export const founderCheckoutCookie = "slotbid_founder_checkout";

function paidFounderCheckout(receipt: string, claim: string) {
  return db`from bids b
    join auctions a on a.id=b.auction_id
    join slots s on s.id=a.slot_id
    join organizations o on o.id=s.org_id
    join payments p on p.bid_id=b.id and p.state='succeeded'
    join spotlight_checkouts c on c.auction_id=b.auction_id and c.key=b.key
    where b.token=${receipt} and c.cancel_token=${claim} and c.state='paid'
      and b.review='approved' and s.showcase and a.ends_at is null
      and b.fingerprint<>'seed' and (not o.sandbox or ${local})`;
}

export async function checkoutFounderUpdate(receipt: string, claim: string) {
  if (!z.uuid().safeParse(receipt).success || !z.uuid().safeParse(claim).success)
    return;
  const [row] = await db<{ title: string | null; body: string | null }[]>`
    with eligible as (select b.id ${paidFounderCheckout(receipt, claim)})
    select f.title,f.body from eligible e left join founder_updates f on f.bid_id=e.id`;
  return row;
}

export async function publishCheckoutFounderUpdate(
  receipt: string,
  claim: string,
  update: z.infer<typeof founderUpdate>,
) {
  if (!z.uuid().safeParse(receipt).success || !z.uuid().safeParse(claim).success)
    return;
  const [row] = await db<{ slug: string }[]>`
    with eligible as (
      select b.id,b.product_slug ${paidFounderCheckout(receipt, claim)} for update of b,p
    ), published as (
      insert into founder_updates(bid_id,title,body)
      select id,${update.title},${update.body} from eligible
      on conflict (bid_id) do update set title=excluded.title,body=excluded.body,updated_at=now()
      returning bid_id
    )
    select e.product_slug as slug from published p join eligible e on e.id=p.bid_id`;
  return row?.slug;
}

export async function saveFounderUpdate(
  session: string,
  update: z.infer<typeof founderUpdate>,
) {
  if (!valid(session)) return false;
  const [row] = await db`insert into founder_updates(bid_id,title,body)
    select b.id,${update.title},${update.body} from bids b
    join payments p on p.bid_id=b.id and p.state='succeeded'
    where b.manage_key=${"session:" + hash(session)} and b.manage_until>now() and b.review='approved'
    on conflict (bid_id) do update set title=excluded.title,body=excluded.body,updated_at=now()
    returning bid_id`;
  return !!row;
}

export async function removeFounderUpdate(session: string) {
  if (!valid(session)) return false;
  const [row] = await db`delete from founder_updates f using bids b
    where f.bid_id=b.id and b.manage_key=${"session:" + hash(session)}
      and b.manage_until>now() and b.review='approved' returning f.bid_id`;
  return !!row;
}

export async function updateManagedListing(
  session: string,
  edits: z.infer<typeof listingEdits>,
) {
  if (!valid(session)) return false;
  return db.begin(async (t) => {
    const [row] = await t<{ id: string; product_slug: string }[]>`with owner as (
        select b.auction_id,b.product_slug,b.email from bids b
        join payments p on p.bid_id=b.id and p.state='succeeded'
        where b.manage_key=${"session:" + hash(session)} and b.manage_until>now() and b.review='approved'
      )
      update bids b set tagline=${edits.tagline},description=${edits.description || null}
      from owner where b.auction_id=owner.auction_id and b.product_slug=owner.product_slug
        and b.email=owner.email and b.review='approved'
        and exists(select 1 from payments p where p.bid_id=b.id and p.state='succeeded')
      returning b.id, b.product_slug`;
    if (!row) return false;
    if (
      edits.hideRatings !== undefined ||
      edits.bannerStyle !== undefined ||
      edits.techStack !== undefined
    ) {
      const hideVal = edits.hideRatings ?? false;
      const bannerVal =
        edits.bannerStyle && edits.bannerStyle !== "default"
          ? edits.bannerStyle
          : null;
      const parsedStack =
        edits.techStack !== undefined ? parseTechStack(edits.techStack) : [];
      const stackVal = parsedStack.length ? parsedStack.join(", ") : null;
      await t`insert into product_settings (product, hide_ratings, banner_style, tech_stack, updated_at)
        values (${row.product_slug}, ${hideVal}, ${bannerVal}, ${stackVal}, now())
        on conflict (product) do update
        set hide_ratings = case when ${edits.hideRatings !== undefined} then excluded.hide_ratings else product_settings.hide_ratings end,
            banner_style = case when ${edits.bannerStyle !== undefined} then excluded.banner_style else product_settings.banner_style end,
            tech_stack = case when ${edits.techStack !== undefined} then excluded.tech_stack else product_settings.tech_stack end,
            updated_at = now()`;
    }
    return true;
  });
}
