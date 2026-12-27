import { db, base, sandboxId, local, requireThat } from "./db";
import { profile, absolute } from "./archive";
import { shareIntent } from "./rank";
import { merchant } from "./dodo";
import { lockShowcaseWorkspace, showcaseOwner } from "./showcase-owner";
import { digest } from "./auction-engine";
import type { StudioData, Auction } from "./shared";
export async function identity(req?: Request) {
  const bearer = req?.headers.get("authorization");
  if (bearer) {
    const [k] =
      await db`select org_id,id from api_keys where digest=${digest(bearer.replace(/^Bearer /, ""))}`;
    requireThat(k, "Invalid API key", 401);
    return { org: k.org_id as string, user: "key:" + k.id, admin: false };
  }
  if (
    local &&
    process.env.NODE_ENV !== "production" &&
    !process.env.CLERK_SECRET_KEY
  )
    return { org: sandboxId, user: "Alex Morgan", admin: true };
  requireThat(process.env.CLERK_SECRET_KEY, "Publisher sign-in unavailable", 401);
  const { auth } = await import("@clerk/nextjs/server");
  const { orgId, userId, orgRole } = await auth();
  requireThat(userId && orgId, "Sign in and select a Clerk organization", 401);
  const admin = orgRole === "org:admin";
  const owner = showcaseOwner();
  const managesShowcase =
    !local && orgId === (process.env.SHOWCASE_ADMIN_ORG_ID || owner);
  requireThat(
    local || orgId !== owner || managesShowcase,
    "Admin access required",
    403,
  );
  if (managesShowcase) {
    requireThat(admin, "Admin access required", 403);
  }
  return db.begin(async (t) => {
    let org: string;
    if (managesShowcase) {
      org = await lockShowcaseWorkspace(t);
    } else {
      const [workspace] = await t<{ id: string }[]>`
        insert into organizations(name, external_id) values ('My workspace', ${orgId})
        on conflict (external_id) do update set external_id=excluded.external_id returning id
      `;
      org = workspace.id;
    }
    await t`insert into memberships values(${org},${userId},${admin ? "admin" : "member"}) on conflict(org_id,user_id) do update set role=excluded.role`;
    return { org, user: userId, admin };
  });
}
export async function auctions(org?: string, slot?: string) {
  const rows = await db<
    Auction[]
  >`select s.showcase,s.name,s.kind,s.theme,s.accent,s.domains,s.radius,a.*,o.sandbox,
 (select count(*)::int from bids b where b.auction_id=a.id) bid_count,
 (select name from bids b where b.auction_id=a.id and review='approved' and b.cents=a.highest_bid_cents order by created_at desc limit 1) leader,
 (select b.id from bids b where b.auction_id=a.id and winner and review='approved') winner_id,
 coalesce(i.count,0)::int views,(select count(*)::int from clicks c join bids b on b.id=c.bid_id where b.auction_id=a.id) clicks
 from slots s join auctions a on a.slot_id=s.id join organizations o on o.id=s.org_id left join impressions i on i.auction_id=a.id
 where ${org ? db`s.org_id=${org}` : db`s.id=${slot!}`} order by (a.status='active') desc,a.ends_at asc`;
  return rows.map(row => ({ ...row, turnstileKey: process.env.NEXT_PUBLIC_TURNSTILE_KEY }));
}
export async function studio(
  who: Awaited<ReturnType<typeof identity>>,
): Promise<StudioData> {
  const { org, user, admin } = who;
  requireThat(admin || user.startsWith("key:"), "Admin access required", 403);
  const [[o], list, bids, keys, logs, rules, deliveries] = await Promise.all([
    db`select name,external_id,sandbox,endpoint from organizations where id=${org}`,
    auctions(org),
    db<
      StudioData["bids"]
    >`select b.id,b.auction_id,b.name,b.email,b.logo,b.tagline,b.url,b.cents,b.review,b.created_at,b.winner,p.state,s.name slot from bids b join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id left join payments p on p.bid_id=b.id where s.org_id=${org} order by b.created_at desc limit 2500`,
    db<
      StudioData["keys"]
    >`select id,label,suffix from api_keys where org_id=${org}`,
    db<
      StudioData["logs"]
    >`select actor,action,target,created_at from audit_logs where org_id=${org} order by created_at desc limit 100`,
    db`select domain from moderation_rules where org_id=${org}`,
    db<
      StudioData["deliveries"]
    >`select id,kind,error,sent_at,attempts from outbox where org_id=${org} and kind like 'auction.%' order by due_at desc limit 20`,
  ]);
  const winner = list.find(
    (a) => a.showcase && !a.ends_at && a.winner_id,
  )?.winner_id;
  const [entry] = winner
    ? await db`select product_slug from bids where id=${winner}`
    : [];
  const top = entry ? await profile(entry.product_slug) : null;
  const m = o.external_id ? merchant(o.external_id) : undefined;
  return {
    rankShare: top?.current
      ? {
          name: top.name,
          href: shareIntent(absolute("/p/" + top.slug), top.clicks, true),
        }
      : undefined,
    dodoMode: m?.mode,
    productId: m?.productId,
    merchantId: o.external_id,
    webhookUrl: o.external_id
      ? base() +
        "/api/dodo" +
        (o.external_id === showcaseOwner()
          ? ""
          : "?publisher=" + encodeURIComponent(o.external_id))
      : undefined,
    org: o.name,
    sandbox: o.sandbox,
    admin,
    user,
    auctions: list,
    bids,
    keys,
    logs,
    rules: rules.map((r) => r.domain),
    deliveries,
    endpoint: o.endpoint || "",
    now: Date.now(),
  };
}
