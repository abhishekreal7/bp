import {
  startClaim,
  syncCheckout,
  targetMinimum,
  showcaseAllowed,
} from "./checkout";
import { createHash } from "node:crypto";
import { db, requireThat, type Tx } from "../db";
import { bidInput, creative, type BidInput } from "../shared";
import { merchant } from "../dodo";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function lock(t: Tx, id: string) {
  const [a] =
    await t`select a.*,s.showcase,s.org_id,s.name,o.sandbox,o.external_id from auctions a join slots s on s.id=a.slot_id join organizations o on o.id=s.org_id where a.id=${id} for update of a`;
  requireThat(a, "Unknown auction", 404);
  const [{ now }] = await t`select clock_timestamp() as now`;
  return { ...a, now } as typeof a & { now: Date };
}
export async function enqueue(
  t: Tx,
  org: string,
  kind: string,
  payload: Record<string, string | number>,
) {
  await t`insert into outbox(org_id,kind,payload) values(${org},${kind},${t.json(payload)})`;
}
export async function change(t: Tx, id: string) {
  await t`update auctions set version=version+1 where id=${id}`;
}
export type Result = {
  token?: string;
  url?: string | null;
  refunded?: boolean;
  busy?: boolean;
  expired?: boolean;
};
export async function place(
  input: BidInput,
  key: string,
  prepare = false,
): Promise<Result> {
  const data = bidInput.parse(input);
  const { id, cents, buy, email, url, name } = data;
  requireThat(
    /^[a-zA-Z0-9_-]{16,100}$/.test(key),
    "Provide a unique Idempotency-Key",
  );
  const fingerprint = digest(JSON.stringify(data));
  return db.begin(async (t) => {
    const a = await lock(t, id);
    if (a.showcase) creative.parse(data);
    const [existing] =
      await t`select fingerprint,token from bids where auction_id=${id} and key=${key}`;
    if (existing) {
      requireThat(
        existing.fingerprint === fingerprint,
        "Key already used",
        409,
      );
      return { token: existing.token };
    }
    requireThat(
      a.status === "active" &&
        (a.now < a.ends_at || (a.showcase && a.ends_at === null)) &&
        a.now >= a.starts_at,
      "Auction closed",
      409,
    );
    const target = await targetMinimum(t, a, data);
    requireThat(
      target !== null,
      "That product is no longer ranked. Refresh the leaderboard.",
      409,
    );
    const min =
      target ??
      (a.highest_bid_cents ? a.highest_bid_cents + a.increment : a.reserve);
    requireThat(
      buy
        ? a.buy_now === cents
        : cents >= min && (!a.buy_now || cents < a.buy_now),
      "Price changed. Check the minimum bid or buy now.",
      409,
    );
    const host = new URL(url).hostname;
    const blocked =
      await t`select 1 from moderation_rules where org_id=${a.org_id} and (${host}=domain or right(${host},length(domain)+1)='.'||domain)`;
    requireThat(
      !blocked.length &&
        !/(^|[.@])(mailinator|guerrillamail|yopmail|tempmail|10minutemail|temp-mail|sharklasers|throwawaymail)\./i.test(
          email,
        ),
      "Use a business email and an allowed website",
    );
    if (a.showcase && a.ends_at === null) {
      requireThat(
        await showcaseAllowed(t, a, data),
        "This website or logo is blocked",
        403,
      );
      return startClaim(t, a, data, key, fingerprint, prepare);
    }
    if (!a.sandbox) {
      requireThat(
        a.external_id && merchant(a.external_id),
        "Publisher checkout is unavailable",
        503,
      );
      requireThat(prepare, "Submit a verified bid", 400);
      if (buy) return startClaim(t, a, data, key, fingerprint, true);
      const [open] =
        await t`select session from spotlight_checkouts where auction_id=${id} and state='open'`;
      if (open) {
        const result = await syncCheckout(t, a, open.session);
        if (!result.expired) return { busy: true };
      }
    }
    const [prev] =
      await t`select id,email from bids where auction_id=${id} and review in ('pending','approved') order by cents desc limit 1`;
    const [bid] =
      await t`insert into bids(auction_id,key,cents,email,name,url,buy,fingerprint,created_at,tagline,logo,category,description) values(${id},${key},${cents},${email},${name},${url},${buy},${fingerprint},${a.now},${data.tagline ?? null},${data.logo ?? null},${data.category ?? null},${data.description ?? null}) returning id,token`;
    if (a.sandbox && a.showcase)
      await t`update bids set review='approved' where id=${bid.id}`;
    const extended = !buy && +a.ends_at - +a.now <= a.soft_close * 1000;
    const end = buy
      ? a.now
      : new Date(+a.ends_at + (extended ? a.soft_close * 1000 : 0));
    await t`update auctions set highest_bid_cents=${cents},ends_at=${end},status=${buy ? "closing" : "active"} where id=${id}`;
    await change(t, id);
    const payload = {
      auction: id,
      bid: bid.id,
      cents,
      ends_at: end.toISOString(),
    };
    await enqueue(t, a.org_id, "auction.bid_placed", payload);
    if (extended) await enqueue(t, a.org_id, "auction.extended", payload);
    if (prev && prev.email !== email) {
      await enqueue(t, a.org_id, "auction.outbid", {
        ...payload,
        previous: prev.id,
      });
      if (!a.sandbox)
        await enqueue(t, a.org_id, "mail.outbid", { bid: prev.id });
    }
    return { token: bid.token };
  });
}
