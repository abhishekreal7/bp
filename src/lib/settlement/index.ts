import { db, requireThat, type Tx } from "../db";
import { dodo, refundDodo } from "../dodo";
import { refundWhopPayment, retrieveWhopPayment, whopFullyRefunded, isWhopPaymentRefunded } from "../whop";
import { change, enqueue, lock } from "../auction-engine";
import {
  dispatchAfterCommit,
  offerWinner,
  syncCheckout,
} from "../auction-engine/checkout";
import { queuePublication } from "../indexnow";
export async function settle(id: string) {
  return db.begin(async (t) => {
    const a = await lock(t, id);
    if (
      !a.ends_at ||
      !["active", "closing"].includes(a.status) ||
      a.ends_at > a.now
    )
      return;
    const [open] =
      await t`select session from spotlight_checkouts where auction_id=${id} and state='open'`;
    if (open) {
      const result = await syncCheckout(t, a, open.session);
      if (!result.expired && !result.refunded) return;
    }
    const [bid] =
      await t`select * from bids where auction_id=${id} and review in ('approved','pending') order by cents desc limit 1`;
    if (bid && !a.sandbox) {
      await offerWinner(t, a, {
        id: bid.id,
        key: bid.key,
        email: bid.email,
        url: bid.url,
        name: bid.name,
        cents: bid.cents,
        fingerprint: bid.fingerprint,
        logo: bid.logo,
        tagline: bid.tagline,
      });
      return;
    }
    if (bid) await t`update bids set winner=true where id=${bid.id}`;
    await t`update auctions set status=${bid ? "settled" : "unsold"},closed_at=clock_timestamp(),highest_bid_cents=${bid?.cents || 0} where id=${id}`;
    await enqueue(t, a.org_id, "auction.settled", {
      auction: id,
      bid: bid?.id || "",
      cents: bid?.cents || 0,
    });
    await change(t, id);
    return bid?.id;
  });
}
type Locked = Awaited<ReturnType<typeof lock>>;
async function removePlacement(t: Tx, a: Locked, id: string, ref?: string) {
  const [b] = await t`select * from bids where id=${id} and auction_id=${a.id}`;
  if (!b || b.review === "rejected") return;
  if (ref) {
    await t`update payments set state='refunded',refund_id=${ref} where bid_id=${id}`;
    await t`insert into payout_ledger(org_id,bid_id,kind,cents,reference) values(${a.org_id},${id},'refund',${-b.cents},${ref}) on conflict do nothing`;
  }
  await t`update bids set winner=false,review=case when review='hidden' then review else 'rejected'::review end,
    manage_key=null,manage_until=null where id=${id}`;
  if (a.ends_at)
    await t`update auctions set status='refunded' where id=${a.id}`;
  else if (b.winner) {
    const [next] =
      await t`select id,cents from bids where auction_id=${a.id} and review='approved' order by cents desc,created_at,id limit 1`;
    if (next) await t`update bids set winner=true where id=${next.id}`;
    await t`update auctions set highest_bid_cents=${next?.cents || 0} where id=${a.id}`;
  }
  await change(t, a.id);
}
export async function recordRefund(owner: string, ref: string) {
  const r = await dodo(owner).refunds.retrieve(ref);
  if (r.is_partial || !["succeeded", "failed"].includes(r.status)) return;
  await db.begin(async (t) => {
    const [p] = await t`select * from payments where intent=${r.payment_id}`;
    if (!p) return;
    const a = await lock(t, p.auction_id);
    requireThat(owner === a.external_id, "Invalid merchant", 403);
    if (r.status === "succeeded") await removePlacement(t, a, p.bid_id, ref);
    else {
      await t`update payments set state='refund_failed' where id=${p.id} and refund_id=${ref} and state='refund_pending'`;
      await change(t, a.id);
    }
  });
}
export async function recordWhopRefund(
  owner: string,
  paymentId: string,
  status: "succeeded" | "failed",
  refundId?: string,
) {
  await db.begin(async (t) => {
    const [p] = await t`select * from payments where intent=${paymentId}`;
    if (!p) return;
    const a = await lock(t, p.auction_id);
    requireThat(owner === a.external_id, "Invalid merchant", 403);
    if (status === "succeeded") {
      if (p.state === "refunded") return;
      const payment = await retrieveWhopPayment(owner, paymentId);
      requireThat(payment.id === paymentId && isWhopPaymentRefunded(payment), "Refund not confirmed yet", 503);
      if (!whopFullyRefunded(payment)) {
        await t`insert into audit_logs(org_id,actor,action,target,key)
          values(${a.org_id},'Whop','partial refund - review',${paymentId},${"whop-partial:" + (refundId || paymentId)})
          on conflict do nothing`;
        return;
      }
      await removePlacement(t, a, p.bid_id, refundId || paymentId);
    } else {
      await t`update payments set state='refund_failed' where id=${p.id} and state='refund_pending'`;
      await change(t, a.id);
    }
  });
}
export async function moderate(
  org: string,
  actor: string,
  bid: string,
  action: "approve" | "reject" | "refund" | "hide",
  key: string,
) {
  await db.begin(async (t) => {
    const [row] = await t`select auction_id from bids where id=${bid}`;
    requireThat(row, "Bid not found", 404);
    const a = await lock(t, row.auction_id);
    requireThat(a.org_id === org, "Forbidden", 403);
    const [prior] =
      await t`select * from audit_logs where org_id=${org} and key=${key}`;
    if (prior) {
      requireThat(
        prior.target === bid && prior.action === action,
        "Key conflict",
        409,
      );
      return;
    }
    const [b] =
      await t`select b.*,p.intent,p.state,p.confirmed_live from bids b left join payments p on p.bid_id=b.id where b.id=${bid}`;
    requireThat(
      ["pending", "approved"].includes(b.review) ||
        (action === "refund" && b.review === "hidden"),
      "Inactive bid",
    );
    if (action === "refund") {
      requireThat(
        !a.ends_at || (b.winner && a.status === "settled"),
        "Only paid placements can be refunded",
      );
      if (a.sandbox) await removePlacement(t, a, bid);
      else {
        requireThat(
          b.intent && b.state === "succeeded" && a.external_id,
          "No refundable payment",
          409,
        );
        const [checkout] =
          await t`select session, payload from spotlight_checkouts where auction_id=${a.id} and key=${b.key} and state='paid'`;
        requireThat(checkout, "Payment was not collected through checkout", 409);
        const isWhop =
          String(checkout.session).startsWith("ch_") ||
          checkout.payload?.provider === "whop";
        if (isWhop) {
          const refund = await refundWhopPayment(a.external_id, b.intent);
          if (whopFullyRefunded(refund)) {
            await removePlacement(t, a, bid, refund.refund_id || refund.id);
          } else {
            await t`update payments set state='refund_pending',refund_id=${refund.refund_id ?? null} where intent=${b.intent}`;
            await change(t, a.id);
          }
        } else {
          const refund = await refundDodo(a.external_id, b.intent);
          requireThat(refund.status !== "failed", "Dodo refund failed", 502);
          if (refund.status === "succeeded")
            await removePlacement(t, a, bid, refund.refund_id);
          else {
            await t`update payments set state='refund_pending',refund_id=${refund.refund_id} where intent=${b.intent}`;
            await change(t, a.id);
          }
        }
      }
    } else if (action === "hide") {
      requireThat(
        a.showcase && !a.ends_at && b.review === "approved",
        "Only public leaderboard listings can be hidden",
      );
      const hidden =
        await t`select winner from bids where auction_id=${a.id} and product_slug=${b.product_slug} and review='approved'`;
      await t`update bids set review='hidden', winner=false,manage_key=null,manage_until=null
        where auction_id=${a.id} and product_slug=${b.product_slug} and review='approved'`;
      if (hidden.some((row) => row.winner)) {
        const [next] =
          await t`select id,cents from bids where auction_id=${a.id} and review='approved'
          order by cents desc,created_at asc,id limit 1`;
        if (next) await t`update bids set winner=true where id=${next.id}`;
        await t`update auctions set highest_bid_cents=${next?.cents ?? 0} where id=${a.id}`;
      }
      await change(t, a.id);
    } else {
      if (action === "reject") {
        requireThat(
          !b.intent && a.ends_at && a.status === "active" && a.ends_at > a.now,
          "Disqualify before close or refund paid winners",
        );
        await t`update bids set review='rejected' where id=${bid}`;
        await t`update auctions set highest_bid_cents=coalesce((select max(cents) from bids where auction_id=${a.id} and review in ('approved','pending')),0) where id=${a.id}`;
      } else {
        await t`update bids set review='approved' where id=${bid}`;
        if (
          b.confirmed_live &&
          b.state === "succeeded" &&
          b.winner &&
          a.status === "settled"
        ) {
          const publication = await queuePublication(
            t,
            a.org_id,
            bid,
            b.product_slug,
          );
          if (publication) dispatchAfterCommit(publication);
        }
      }
      await change(t, a.id);
    }
    await t`insert into audit_logs(org_id,actor,action,target,key) values(${org},${actor},${action},${bid},${key})`;
  });
}
