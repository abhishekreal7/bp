import { after } from "next/server";
import { createHmac } from "node:crypto";
import { db, base, requireThat, type Tx } from "../db";
import { checkProduct, merchant, dodo, refundDodo, spotlightCheckoutPaused } from "../dodo";
import {
  createWhopCheckout,
  findWhopPaymentForCheckout,
  isWhopPaymentFailed,
  isWhopPaymentPaid,
  isWhopPaymentRefunded,
  refundWhopPayment,
  retrieveWhopPayment,
  whopAmountMatches,
  whopSessionMatches,
  whopCheckoutPaused,
  whopConfig,
  whopPreferred,
} from "../whop";
import { bidInput, listingMinimumCents, rankIncrement, type BidInput } from "../shared";
import { change, enqueue, lock, type Result } from "./index";
import { issueListingLink } from "../listing-access";
import { awardEarlyBacker } from "../early-backer";
import { queuePublication } from "../indexnow";
import { directorySpotlights, featuredSites } from "../featured";
type Locked = Awaited<ReturnType<typeof lock>>;
type Kind = "spotlight" | "buy_now" | "winner";
type Candidate = {
  id: string;
  key: string;
  fingerprint: string;
  name: string;
  email: string;
  url: string;
  cents: number;
  tagline?: string;
  logo?: string;
};
const permanent = (a: Locked) => a.showcase && a.ends_at === null;

export async function showcaseAllowed(t: Tx, a: Locked, data: BidInput) {
  const hosts = [new URL(data.url).hostname];
  if (data.logo) hosts.push(new URL(data.logo).hostname);
  const destination = data.url.split("#", 1)[0];
  const origin = destination.match(/^https:\/\/[^/?]+/)?.[0] ?? "";
  const website =
    origin.toLowerCase() +
    (destination === origin + "/" ? "" : destination.slice(origin.length));
  const [result] = await t`select not (
    exists(select 1 from moderation_rules r where r.org_id=${a.org_id}
      and exists(select 1 from unnest(${hosts}::text[]) h(host)
        where h.host=r.domain or right(h.host,length(r.domain)+1)='.'||r.domain))
    or exists(select 1 from bids b join products p on p.slug=b.product_slug
      join auctions x on x.id=b.auction_id join slots s on s.id=x.slot_id
      where s.org_id=${a.org_id} and b.review='hidden' and p.website=${website})
  ) as allowed`;
  return result.allowed === true;
}

// Undefined uses timed auction pricing. Null means the requested target is ineligible.
// Both callers hold the same auction lock.
export async function targetMinimum(t: Tx, a: Locked, data: BidInput) {
  if (!data.targetSlug && !data.targetStarterDomain)
    return permanent(a) && !data.buy ? listingMinimumCents : undefined;
  if (!permanent(a) || data.buy) return null;
  if (data.targetStarterDomain) {
    const starter = [...featuredSites, ...directorySpotlights].find(
      (site) => site.domain === data.targetStarterDomain,
    );
    if (!starter || starter.placementCents <= 0) return null;
    // Keep the quoted minimum valid if the same site placed a bid after the page loaded.
    const [{ cents }] = await t<{ cents: number | null }[]>`
      select max(cents)::int cents from bids
      where auction_id=${a.id} and review='approved'
        and regexp_replace(substring(lower(url) from '^https://([^/:?#]+)'), '^www[.]', '')=${starter.domain}`;
    return Math.max(
      listingMinimumCents,
      Math.max(starter.placementCents, cents ?? 0) + rankIncrement,
    );
  }
  const [{ cents }] = await t`select max(cents)::int cents from bids
    where auction_id=${a.id} and product_slug=${data.targetSlug ?? null} and review='approved'`;
  return cents === null ? null : cents + rankIncrement;
}

async function createSession(
  t: Tx,
  a: Locked,
  data: BidInput,
  key: string,
  fingerprint: string,
  kind: Kind,
  bidId?: string,
) {
  const owner: string = a.external_id;
  if (whopPreferred(owner)) {
    const wc = whopConfig(owner);
    requireThat(wc, "Configure Whop for this publisher", 503);
    if (kind === "spotlight")
      requireThat(!whopCheckoutPaused(), "Live bidding is not open yet", 503);
    const hex = createHmac("sha256", wc.apiKey)
      .update(a.id + ":" + key)
      .digest("hex");
    const token = [
      hex.slice(0, 8),
      hex.slice(8, 12),
      "4" + hex.slice(13, 16),
      "a" + hex.slice(17, 20),
      hex.slice(20, 32),
    ].join("-");
    const created = await createWhopCheckout(owner, {
      amountCents: data.cents,
      title: `Bidapest placement — ${data.name}`,
      description: `One-time spotlight placement for ${data.name}`,
      metadata: {
        auction: a.id,
        fingerprint,
        kind,
        claim_token: token,
      },
      redirectUrl: base() + "/checkout/return?claim=" + token,
    });
    const payload = {
      provider: "whop",
      variant: created.variantId,
      account: wc.companyId,
      kind,
      bid: data,
      bidId: bidId || null,
      url: created.url,
      product: wc.productId || null,
    };
    await t`insert into spotlight_checkouts(session,auction_id,key,fingerprint,payload,state,cancel_token,created_at) values(${created.id},${a.id},${key},${fingerprint},${t.json(payload)},'open',${token},clock_timestamp())`;
    await change(t, a.id);
    return { url: created.url };
  }

  const m = owner && merchant(owner);
  requireThat(m, "Configure Dodo Payments for this publisher", 503);
  if (kind === "spotlight")
    requireThat(!spotlightCheckoutPaused(m.mode), "Live bidding is not open yet", 503);
  const product = kind === "spotlight" ? m.spotlightProductId : m.productId;
  requireThat(product, "Missing Dodo product", 503);
  if (kind === "spotlight") await checkProduct(owner, data.cents, product);
  const hex = createHmac("sha256", m.apiKey)
    .update(a.id + ":" + key)
    .digest("hex");
  const token = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    "a" + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join("-");
  const session = await dodo(owner).checkoutSessions.create(
    {
      product_cart: [{ product_id: product, quantity: 1, amount: data.cents }],
      customer: { email: data.email },
      billing_currency: "USD",
      customization: { theme: "dark" },
      feature_flags: {
        allow_currency_selection: false,
        allow_discount_code: false,
        allow_customer_editing_email: false,
      },
      metadata: { auction: a.id, fingerprint, kind },
      return_url: base() + "/checkout/return?claim=" + token,
      cancel_url: base() + "/checkout/cancel?cancel=" + token,
    },
    { headers: { "Idempotency-Key": "slotbid-" + a.id + "-" + key } },
  );
  requireThat(session.checkout_url, "Dodo did not return a checkout URL", 502);
  const payload = {
    kind,
    bid: data,
    bidId: bidId || null,
    url: session.checkout_url,
    product,
  };
  await t`insert into spotlight_checkouts(session,auction_id,key,fingerprint,payload,state,cancel_token,created_at) values(${session.session_id},${a.id},${key},${fingerprint},${t.json(payload)},'open',${token},clock_timestamp())`;
  await change(t, a.id);
  return { url: session.checkout_url };
}

// The winner's offer references the existing bid. No charge is made at bid time.
export async function offerWinner(t: Tx, a: Locked, b: Candidate) {
  const data = bidInput.parse({
    id: a.id,
    name: b.name,
    email: b.email,
    url: b.url,
    cents: b.cents,
    buy: false,
    tagline: b.tagline ?? undefined,
    logo: b.logo ?? undefined,
  });
  await createSession(t, a, data, b.key, b.fingerprint, "winner", b.id);
  await t`update auctions set status='closing',highest_bid_cents=${b.cents} where id=${a.id}`;
  await enqueue(t, a.org_id, "mail.payment", { bid: b.id });
}
async function award(
  t: Tx,
  a: Locked,
  data: BidInput,
  key: string,
  fingerprint: string,
  payment?: string,
  bidId?: string,
  paymentProvider: "dodo" | "whop" = "dodo",
) {
  const { id, cents, name, email, url, buy, logo, tagline } = data;
  requireThat(a.sandbox || payment, "Confirmed payment required", 402);
  const spot = permanent(a);
  const [prev] =
    await t`select id,email,product_slug,held_since::text as held_since,cents from bids where auction_id=${id} and review in ('pending','approved') and (not ${spot} or winner) order by cents desc limit 1`;
  const takesSpotlight = spot && cents > a.highest_bid_cents;
  if (takesSpotlight)
    await t`update bids set winner=false where auction_id=${id} and winner`;
  const [bid] = bidId
    ? await t`update bids set winner=true where id=${bidId} and auction_id=${id} and key=${key} and review in ('pending','approved') returning id,token,product_slug,review`
    : await t`insert into bids(auction_id,key,cents,email,name,url,fingerprint,tagline,logo,category,description,buy,winner,review,created_at)
 values(${id},${key},${cents},${email},${name},${url},${fingerprint},${tagline ?? null},${logo ?? null},${data.category ?? null},${data.description ?? null},${buy},${!spot || takesSpotlight},${spot ? "approved" : "pending"},clock_timestamp()) returning id,token,product_slug,review`;
  requireThat(bid, "Bid is no longer eligible", 409);
  if (spot && data.bannerStyle && data.bannerStyle !== "default" && bid.product_slug) {
    await t`insert into product_settings (product, hide_ratings, banner_style, updated_at)
      values (${bid.product_slug}, false, ${data.bannerStyle}, now())
      on conflict (product) do update
      set banner_style = excluded.banner_style, updated_at = now()`;
  }
  if (payment) {
    const live =
      !a.sandbox &&
      (paymentProvider === "whop" ||
        merchant(a.external_id)?.mode === "live_mode");
    await t`insert into payments(auction_id,bid_id,intent,key,fingerprint,cents,state,confirmed_live) values(${id},${bid.id},${payment},${key},${fingerprint},${cents},'succeeded',${live})`;
    await t`insert into payout_ledger(org_id,bid_id,kind,cents,reference) values(${a.org_id},${bid.id},'capture',${cents},${payment})`;
    if (live && bid.review === "approved") {
      if (spot) await awardEarlyBacker(t, a.org_id, bid.product_slug);
      const publication = await queuePublication(
        t,
        a.org_id,
        bid.id,
        bid.product_slug,
      );
      if (publication) dispatchAfterCommit(publication);
    }
    const manage = spot ? await issueListingLink(t, bid.id) : undefined;
    const payload = { bid: bid.id, ...(manage ? { manage } : {}) };
    const [job] =
      await t`insert into outbox(org_id,kind,payload) values(${a.org_id},'mail.receipt',${t.json(payload)}) returning id`;
    dispatchAfterCommit(job.id);
  }
  const event = { auction: id, bid: bid.id, cents };
  if (!bidId) {
    await enqueue(t, a.org_id, "auction.bid_placed", event);
    if (prev && (!spot || takesSpotlight)) {
      await enqueue(t, a.org_id, "auction.outbid", {
        ...event,
        previous: prev.id,
      });
      if (!a.sandbox && prev.email.toLowerCase() !== email.toLowerCase()) {
        if (!spot) await enqueue(t, a.org_id, "mail.outbid", { bid: prev.id });
        else if (prev.held_since && cents > prev.cents) {
          // Use the trigger's exact end timestamp, before another takeover or reinstatement.
          const [run] =
            await t`select greatest(0,extract(epoch from (b.updated_at - ${prev.held_since}::timestamptz)))::int seconds,
            (select count(*)::int from clicks c join bids origin on origin.id=c.bid_id
             where origin.product_slug=b.product_slug and c.created_at >= ${prev.held_since} and c.created_at <= b.updated_at) clicks
            from bids b where b.id=${prev.id}`;
          const payload = {
            bid: prev.id,
            slug: prev.product_slug,
            seconds: run.seconds,
            clicks: run.clicks,
            name,
            cents,
            next: cents + a.increment,
          };
          const [job] =
            await t`insert into outbox(org_id,kind,payload) values(${a.org_id},'mail.outbid',${t.json(payload)}) returning id`;
          dispatchAfterCommit(job.id);
        }
      }
    }
  }
  if (takesSpotlight)
    await t`update auctions set highest_bid_cents=${cents} where id=${id}`;
  if (!spot) {
    await t`update auctions set highest_bid_cents=${cents},status='settled',ends_at=least(ends_at,clock_timestamp()),closed_at=clock_timestamp() where id=${id}`;
    await enqueue(t, a.org_id, "auction.settled", event);
  }
  await change(t, id);
  return { token: bid.token };
}
export function dispatchAfterCommit(id: string) {
  // Only a committed job is visible to the dispatcher.
  try {
    after(async () => {
      const { dispatch } = await import("../settlement/jobs");
      await dispatch(id);
    });
  } catch {
    // Outside a request, Inngest drains the committed outbox.
  }
}
export async function startClaim(
  t: Tx,
  a: Locked,
  data: BidInput,
  key: string,
  fingerprint: string,
  prepare: boolean,
): Promise<Result> {
  if (a.sandbox) return award(t, a, data, key, fingerprint);
  requireThat(prepare, "Start checkout first", 402);
  const [prior] =
    await t`select * from spotlight_checkouts where auction_id=${a.id} and key=${key}`;
  if (prior) {
    requireThat(prior.fingerprint === fingerprint, "Key already used", 409);
    return syncCheckout(t, a, prior.session);
  }
  // On the permanent leaderboard, allow concurrent checkouts so a window-shopper
  // never blocks other buyers; syncCheckout() handles conflicts atomically under lock.
  if (!permanent(a)) {
    const [open] =
      await t`select session from spotlight_checkouts where auction_id=${a.id} and state='open'`;
    if (open) {
      const result = await syncCheckout(t, a, open.session);
      if (!result.expired) return { busy: true };
    }
  }
  return createSession(
    t,
    a,
    data,
    key,
    fingerprint,
    permanent(a) ? "spotlight" : "buy_now",
  );
}
// Caller owns the auction row lock. A redirect, cron and webhook can arrive in any order.
export async function syncCheckout(
  t: Tx,
  a: Locked,
  session: string,
  cancel = false,
  paidId?: string,
): Promise<Result> {
  const [c] =
    await t`select * from spotlight_checkouts where session=${session} and auction_id=${a.id} for update`;
  requireThat(c, "Unknown checkout", 404);
  const isWhop =
    c.payload?.provider === "whop" || String(session).startsWith("ch_");
  if (isWhop && paidId && (c.state === "paid" || c.state === "refund_requested")) {
    // A second payment id on an old reusable link is not a webhook retry.
    const [known] = await t`select 1 from payments where intent=${paidId}
      union all select 1 from audit_logs where org_id=${a.org_id}
        and actor='Whop' and target=${paidId} and action='late or mismatched payment refund'`;
    if (!known) {
      const extra = await retrieveWhopPayment(a.external_id, paidId);
      requireThat(extra.id === paidId && isWhopPaymentPaid(extra) &&
        whopSessionMatches(extra, session, c.cancel_token) &&
        extra.metadata?.auction === a.id && extra.metadata?.fingerprint === c.fingerprint &&
        (!extra.account_id || extra.account_id === whopConfig(a.external_id)?.companyId),
      "Unverified duplicate payment", 409);
      if (!isWhopPaymentRefunded(extra)) {
        const [logged] = await t`insert into audit_logs(org_id, actor, action, target, key)
          values(${a.org_id}, 'Whop', 'duplicate payment refund', ${paidId}, ${"whop-duplicate:" + paidId})
          on conflict do nothing returning id`;
        if (logged) await refundWhopPayment(a.external_id, paidId);
      }
      return { refunded: true };
    }
  }
  if (c.state === "paid") {
    const [b] =
      await t`select token from bids where auction_id=${a.id} and key=${c.key}`;
    return { token: b.token };
  }
  if (c.state === "refund_requested") return { refunded: true };
  requireThat(a.external_id, "Missing publisher", 503);

  const kind: Kind = c.payload.kind || "spotlight";
  const offer = kind === "winner";
  const failOffer = async () => {
    if (offer)
      await t`update bids set review='failed' where id=${c.payload.bidId} and review in ('approved','pending')`;
    await change(t, a.id);
  };

  if (isWhop) {
    const p = paidId
      ? await retrieveWhopPayment(a.external_id, paidId)
      : await findWhopPaymentForCheckout(a.external_id, session, c.cancel_token, c.payload.variant);
    if (paidId)
      requireThat(isWhopPaymentPaid(p), "Waiting for payment confirmation", 503);
    if (!p || !isWhopPaymentPaid(p)) {
      if (c.state === "expired") return { expired: true };
      const due = +a.now - +c.created_at >= (offer ? 1800000 : 180000);
      const failed = isWhopPaymentFailed(p);
      const pending =
        p?.status === "pending" ||
        p?.status === "processing" ||
        p?.substatus === "processing";
      if ((cancel || due || failed) && !pending) {
        await t`update spotlight_checkouts set state='expired' where session=${session}`;
        await failOffer();
        return { expired: true };
      }
      return { url: c.payload.url };
    }
    const data = bidInput.parse(c.payload.bid);
    const meta = p.metadata || {};
    const item = p.line_items?.[0];
    requireThat(
      !!p.id && (!paidId || p.id === paidId) &&
        whopSessionMatches(p, session, c.cancel_token) &&
        (!p.account_id || p.account_id === (c.payload.account ?? whopConfig(a.external_id)?.companyId)) &&
        (!p.product_id || p.product_id === c.payload.product) &&
        (!item?.product_id || item.product_id === c.payload.product) &&
        (!c.payload.variant || ((!p.variant_id || p.variant_id === c.payload.variant) &&
          (!item?.variant_id || item.variant_id === c.payload.variant))) &&
        String(meta.auction || "") === data.id &&
        data.id === a.id &&
        String(meta.fingerprint || "") === c.fingerprint,
      "Payment session mismatch",
      409,
    );
    const valid = whopAmountMatches(p, data.cents) &&
      (!p.line_items?.length || (p.line_items.length === 1 && (item?.quantity ?? 1) === 1));
    const target = await targetMinimum(t, a, data);
    const eligible = offer
      ? a.status === "closing" && data.cents === a.highest_bid_cents
      : a.status === "active" &&
        (kind === "buy_now"
          ? a.buy_now === data.cents
          : target !== null &&
            data.cents >=
              (target ??
                (a.highest_bid_cents
                  ? a.highest_bid_cents + a.increment
                  : a.reserve)));
    const allowed = kind !== "spotlight" || (await showcaseAllowed(t, a, data));
    if (
      c.state === "expired" ||
      !eligible ||
      !valid ||
      !allowed ||
      isWhopPaymentRefunded(p)
    ) {
      if (!isWhopPaymentRefunded(p)) {
        await refundWhopPayment(a.external_id, p.id);
      }
      await t`update spotlight_checkouts set state='refund_requested',payload=null where session=${session}`;
      await t`insert into audit_logs(org_id,actor,action,target) values(${a.org_id},'Whop','late or mismatched payment refund',${p.id})`;
      if (c.state === "open") await failOffer();
      return { refunded: true };
    }
    const result = await award(
      t,
      a,
      data,
      c.key,
      c.fingerprint,
      p.id,
      c.payload.bidId,
      "whop",
    );
    await t`update spotlight_checkouts set state='paid',payload=null where session=${session}`;
    return result;
  }

  const api = dodo(a.external_id);
  const s = await api.checkoutSessions.retrieve(session);
  requireThat(s.id === session, "Checkout session mismatch", 409);
  const paymentId = paidId || s.payment_id;
  const p = paymentId ? await api.payments.retrieve(paymentId) : null;
  if (paidId)
    requireThat(
      p?.status === "succeeded",
      "Waiting for payment confirmation",
      503,
    );
  if (!p || p.status !== "succeeded") {
    if (c.state === "expired") return { expired: true };
    const due = +a.now - +c.created_at >= (offer ? 1800000 : 180000);
    const failed = p?.status === "failed" || p?.status === "cancelled";
    if ((cancel || due || failed) && p?.status !== "processing") {
      await t`update spotlight_checkouts set state='expired' where session=${session}`;
      await failOffer();
      return { expired: true };
    }
    return { url: c.payload.url };
  }
  const data = bidInput.parse(c.payload.bid);
  requireThat(
    p.payment_id === paymentId &&
      p.checkout_session_id === session &&
      p.metadata?.auction === data.id &&
      data.id === a.id &&
      p.metadata?.fingerprint === c.fingerprint,
    "Payment session mismatch",
    409,
  );
  const product = p.product_cart?.[0];
  const valid =
    product &&
    p.product_cart?.length === 1 &&
    product.product_id === c.payload.product &&
    product.quantity === 1 &&
    p.currency === "USD" &&
    (p.total_amount === data.cents ||
      p.total_amount - (p.tax || 0) === data.cents);
  const target = await targetMinimum(t, a, data);
  const eligible = offer
    ? a.status === "closing" && data.cents === a.highest_bid_cents
    : a.status === "active" &&
      (kind === "buy_now"
        ? a.buy_now === data.cents
        : target !== null &&
          data.cents >=
            (target ??
              (a.highest_bid_cents
                ? a.highest_bid_cents + a.increment
                : a.reserve)));
  const allowed = kind !== "spotlight" || (await showcaseAllowed(t, a, data));
  if (
    c.state === "expired" ||
    !eligible ||
    !valid ||
    !allowed ||
    p.refund_status
  ) {
    const ref = p.refund_status
      ? null
      : await refundDodo(a.external_id, p.payment_id);
    requireThat(ref?.status !== "failed", "Refund failed", 502);
    await t`update spotlight_checkouts set state='refund_requested',payload=null where session=${session}`;
    await t`insert into audit_logs(org_id,actor,action,target) values(${a.org_id},'Dodo','late or mismatched payment refund',${p.payment_id})`;
    if (c.state === "open") await failOffer();
    return { refunded: true };
  }
  const result = await award(
    t,
    a,
    data,
    c.key,
    c.fingerprint,
    p.payment_id,
    c.payload.bidId,
  );
  await t`update spotlight_checkouts set state='paid',payload=null where session=${session}`;
  return result;
}
export async function verifyCheckout(
  session: string,
  cancelToken?: string,
  paidId?: string,
  owner?: string,
) {
  return db.begin(async (t) => {
    const [c] =
      await t`select auction_id,cancel_token from spotlight_checkouts where session=${session}`;
    requireThat(c, "Unknown checkout", 404);
    const a = await lock(t, c.auction_id);
    if (owner !== undefined)
      requireThat(a.external_id === owner, "Invalid merchant", 403);
    if (cancelToken !== undefined)
      requireThat(
        cancelToken === c.cancel_token,
        "Invalid cancellation token",
        403,
      );
    return syncCheckout(t, a, session, cancelToken !== undefined, paidId);
  });
}
export async function expireCheckouts() {
  const rows =
    await db`select session from spotlight_checkouts where state='open' and created_at<now()-interval '3 minutes' order by created_at limit 100`;
  const errors = [];
  for (const row of rows) {
    try {
      await verifyCheckout(row.session);
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length) throw new AggregateError(errors, "Checkout recovery incomplete");
}
