import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { createHmac, randomUUID } from "node:crypto";
import { POST as whopWebhook } from "../src/app/api/whop/route";
import {
  isWhopPaymentPaid,
  whopAmountMatches,
  whopReady,
  whopPreferred,
  type WhopPayment,
} from "../src/lib/whop";

import {
  archiveDates,
  directory,
  founderUpdates,
  profile,
  trackProduct,
} from "../src/lib/archive";
import { db } from "../src/lib/db";
import { verifyCheckout } from "../src/lib/auction-engine/checkout";
import { place } from "../src/lib/auction-engine";
import { settle } from "../src/lib/settlement";
import { Webhook } from "standardwebhooks";
import { dodo } from "../src/lib/dodo";
import { POST as webhook } from "../src/app/api/dodo/route";
import { awardEarlyBacker } from "../src/lib/early-backer";

const sendEmail = vi.hoisted(() =>
  vi.fn(async (_message: unknown, _options: unknown) => ({ error: null })),
);
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendEmail };
  },
}));

const org = randomUUID(),
  evt = "evt_" + randomUUID();
beforeAll(async () => {
  if (process.env.DATABASE_URL)
    throw Error("Use the local isolated PostgreSQL instance for tests");
  await db`insert into organizations (id,name,sandbox) values (${org},'Integration test',true)`;
});
afterAll(async () => {
  if (process.env.DATABASE_URL) return;
  await db`delete from webhook_events where id=${evt}`;
  await cleanOrg(org);
  await db.end();
});
async function cleanOrg(org: string) {
  await db.begin(async (t) => {
    await t`delete from audit_logs where org_id=${org}`;
    await t`delete from early_backers where org_id=${org}`;
    await t`delete from payout_ledger where org_id=${org}`;
    await t`delete from outbox where org_id=${org}`;
    const ids =
      await t`select a.id from auctions a join slots s on a.slot_id=s.id where org_id=${org}`;
    for (const { id } of ids) {
      await t`delete from spotlight_checkouts where auction_id=${id}`;
      await t`delete from founder_updates where bid_id in (select id from bids where auction_id=${id})`;
      await t`delete from listing_publications where bid_id in (select id from bids where auction_id=${id})`;
      await t`delete from payments where auction_id=${id}`;
      await t`delete from clicks where bid_id in (select id from bids where auction_id=${id})`;
      const removed =
        await t`delete from bids where auction_id=${id} returning product_slug`;
      for (const slug of new Set(removed.map((row) => row.product_slug))) {
        await t`delete from products where slug=${slug} and website like 'https://%.archive.invalid%' and not exists(select 1 from bids where product_slug=${slug})`;
      }
      await t`delete from auctions where id=${id}`;
    }
    await t`delete from slots where org_id=${org}`;
    await t`delete from organizations where id=${org}`;
  });
}
async function fixture(workspace = org) {
  const [s] =
    await db`insert into slots(org_id,name,kind,theme,radius,accent,domains) values(${workspace},'Pin','SaaS Directory','Linear Dark',10,'#233444','{}') returning id`;
  const [a] =
    await db`insert into auctions(slot_id,reserve,increment,buy_now,soft_close,ends_at) values(${s.id},100,100,10000,120,now()+interval '60 seconds') returning *`;
  return a;
}
const bid = (id: string, cents = 100) => ({
  id,
  cents,
  buy: false,
  email: "bidder@example.org",
  name: "Example",
  url: "https://example.org",
});
it("fails closed on paused or incomplete Whop settings and inconsistent amounts", () => {
  try {
    vi.stubEnv("PAYMENT_PROVIDER", "whop");
    vi.stubEnv("WHOP_PRODUCT_ID", "");
    expect(whopPreferred()).toBe(true);
    expect(whopReady()).toBe(false);
    vi.stubEnv("WHOP_LIVE_BIDS_PAUSED", "1");
    expect(whopReady()).toBe(false);
    for (const status of ["pending", "draft", "failed", "void", "open"]) {
      expect(
        isWhopPaymentPaid({ id: "pay_1", status, substatus: "succeeded" }),
      ).toBe(false);
    }
    const p = {
      id: "pay_1",
      currency: "usd",
      subtotal: { amount: "1.00", currency: "usd" },
      total: 1.18,
    };
    expect(whopAmountMatches(p, 100)).toBe(true);
    expect(whopAmountMatches(p, 118)).toBe(false);
    expect(whopAmountMatches({ ...p, total: 0.8 }, 100)).toBe(false);
    expect(
      whopAmountMatches({ ...p, currency: "inr", usd_total: 3.75 }, 375),
    ).toBe(true);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("settles Whop listings and outbids exactly once, handles late payments and reconciles refunds", async () => {
  const org = randomUUID();
  await db`insert into organizations (id,name,sandbox) values (${org},'Whop integration test',true)`;
  const { id, slot_id } = await fixture(org);
  await db`update slots set showcase=true where id=${slot_id}`;
  await db`update auctions set ends_at=null,soft_close=0,buy_now=null where id=${id}`;
  await db`update organizations set external_id=${org},sandbox=false where id=${org}`;
  const secret = "ws_" + randomUUID();
  for (const [k, v] of Object.entries({
    SHOWCASE_ORG_ID: org,
    APP_URL: "https://bidapest.example",
    PAYMENT_PROVIDER: "whop",
    WHOP_API_KEY: "test_key",
    WHOP_COMPANY_ID: "biz_test",
    WHOP_PRODUCT_ID: "prod_test",
    WHOP_WEBHOOK_SECRET: secret,
    WHOP_LIVE_BIDS_PAUSED: "0",
  }))
    vi.stubEnv(k, v);
  const events = new Set<string>();
  const refunds: string[] = [],
    prices: number[] = [];
  const requests = new Set<string>();
  let session = "",
    variant = "";
  let p: WhopPayment | undefined;
  let metadata: Record<string, string> = {};
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input);
    expect(url.origin).toBe("https://api.whop.com");
    if (init.method === "POST") {
      const key = new Headers(init.headers).get("Idempotency-Key");
      expect(key).toBeTruthy();
      expect(requests.has(key!)).toBe(false);
      requests.add(key!);
    }
    const body = JSON.parse(String(init.body || "{}"));
    if (url.pathname === "/api/v1/variants") {
      expect(body).toMatchObject({
        stock: 1,
        unlimited_stock: false,
        billing_type: "one_time",
        currency: "usd",
        product_id: "prod_test",
      });
      prices.push(body.initial_price);
      variant = "plan_" + randomUUID();
      return Response.json({ id: variant });
    }
    if (url.pathname === "/api/v1/checkout_configurations") {
      expect(body.variant_id).toBe(variant);
      metadata = body.metadata;
      expect(body.redirect_url).toContain("?claim=" + metadata.claim_token);
      session = "ch_" + randomUUID();
      return Response.json({
        id: session,
        purchase_url: "https://whop.com/checkout/" + session,
      });
    }
    if (url.pathname === "/api/v1/payments") {
      expect(url.searchParams.get("variant_id")).toBe(variant);
      return Response.json({ data: p ? [p] : [] });
    }
    if (p && url.pathname === "/api/v1/payments/" + p.id + "/refund") {
      refunds.push(p.id);
      return Response.json(p);
    }
    if (p && url.pathname === "/api/v1/payments/" + p.id)
      return Response.json(p);
    throw Error("Unexpected Whop API call");
  });
  function deliver(
    type: string,
    data: unknown,
    eventId = randomUUID(),
    valid = true,
  ) {
    const raw = JSON.stringify({ type, data });
    events.add("whop:" + eventId);
    const time = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", valid ? secret : "invalid")
      .update(eventId + "." + time + "." + raw)
      .digest("base64");
    return whopWebhook(
      new Request("https://bidapest.example/api/whop", {
        method: "POST",
        body: raw,
        headers: {
          "webhook-id": eventId,
          "webhook-timestamp": String(time),
          "webhook-signature": "v1," + sig,
        },
      }),
    );
  }
  const listing = (cents: number) => ({
    ...bid(id, cents),
    name: "Product " + cents,
    url: "https://" + randomUUID() + ".archive.invalid",
    tagline: "Demo",
  });
  const paid = (total: number): WhopPayment => ({
    id: "pay_" + randomUUID(),
    status: "paid",
    substatus: "succeeded",
    currency: "usd",
    total,
    account_id: "biz_test",
    product_id: "prod_test",
    variant_id: variant,
    checkout_configuration_id: session,
    metadata,
  });
  try {
    const data = listing(100),
      key = randomUUID();
    const [one, two] = await Promise.all([
      place(data, key, true),
      place(data, key, true),
    ]);
    expect(one.url).toBeTruthy();
    expect(two.url).toBe(one.url);
    expect(prices).toEqual([1]);
    p = { ...paid(1), status: "pending" };
    expect((await verifyCheckout(session)).url).toBe(one.url);
    expect(
      (await deliver("payment.succeeded", p, randomUUID(), false)).status,
    ).toBe(400);
    expect(
      await db`select * from payments where auction_id=${id}`,
    ).toHaveLength(0);
    p = { ...p, status: "paid", checkout_configuration_id: "ch_wrong" };
    await expect(verifyCheckout(session, undefined, p.id, org)).rejects.toThrow(
      "mismatch",
    );
    p.checkout_configuration_id = session;
    const event = randomUUID();
    const [receipt, first, replay] = await Promise.all([
      verifyCheckout(session),
      deliver("payment.succeeded", p, event),
      deliver("payment.succeeded", p, event),
    ]);
    expect(receipt.token).toBeTruthy();
    expect([first.status, replay.status]).toEqual([200, 200]);
    const [leader] =
      await db`select product_slug from bids where auction_id=${id} and winner`;
    p = paid(1);
    await deliver("payment.succeeded", p);
    await deliver("payment.succeeded", p);
    expect(refunds).toEqual([p.id]);
    p = undefined;
    const outbid = { ...listing(375), targetSlug: leader.product_slug };
    await expect(
      place({ ...outbid, cents: 199 }, randomUUID(), true),
    ).rejects.toThrow("minimum");
    await place(outbid, randomUUID(), true);
    expect(prices).toEqual([1, 3.75]);
    p = paid(3.75);
    expect((await deliver("payment.succeeded", p)).status).toBe(200);
    const [winner] =
      await db`select id,cents from bids where auction_id=${id} and winner`;
    expect(winner.cents).toBe(375);
    expect(
      (
        await db`select cents from payments where auction_id=${id} and confirmed_live order by cents`
      ).map((x) => x.cents),
    ).toEqual([100, 375]);
    await moderate(org, "test", winner.id, "refund", randomUUID());
    expect(
      (await db`select state from payments where bid_id=${winner.id}`)[0].state,
    ).toBe("refund_pending");
    p.refunded_amount = 1;
    await deliver("refund.updated", {
      id: "re_partial",
      payment: { id: p.id },
      status: "succeeded",
    });
    expect(
      await db`select 1 from bids where id=${winner.id} and winner`,
    ).toHaveLength(1);
    p.refunded_amount = 3.75;
    await deliver("refund.updated", {
      id: "re_full",
      payment_id: p.id,
      status: "succeeded",
    });
    expect(
      (await db`select cents from bids where auction_id=${id} and winner`)[0]
        .cents,
    ).toBe(100);
    expect(
      (
        await db`select cents from payout_ledger where bid_id=${winner.id} order by cents`
      ).map((x) => x.cents),
    ).toEqual([-375, 375]);
    p = undefined;
    await place(listing(100), randomUUID(), true);
    expect((await verifyCheckout(session, metadata.claim_token)).expired).toBe(
      true,
    );
    p = paid(1);
    await deliver("payment.succeeded", p);
    expect(refunds).toHaveLength(3);
    expect(
      await db`select 1 from payments where auction_id=${id}`,
    ).toHaveLength(2);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    for (const key of events)
      await db`delete from webhook_events where id=${key}`;
    await cleanOrg(org);
  }
}, 20000);
it("serializes 18 contenders, persists every accepted bid and rejects stale offers", async () => {
  const { id } = await fixture();
  const attempts = await Promise.allSettled(
    Array.from({ length: 18 }, (_, i) =>
      place(bid(id, (1 + i) * 100), randomUUID()),
    ),
  );
  const rows =
    await db`select cents,token from bids where auction_id=${id} order by created_at`;
  expect(rows.map((r) => r.token).sort()).toEqual(
    attempts
      .flatMap((r) => (r.status === "fulfilled" ? [r.value.token] : []))
      .sort(),
  );
  for (const r of attempts)
    if (r.status === "rejected") expect(r.reason.status).toBe(409);
  const [a] = await db`select * from auctions where id=${id}`;
  expect(a.version).toBe(rows.length);
  expect(a.highest_bid_cents).toBe(1800);
  expect(rows.map((b) => b.cents)).toEqual(
    rows.map((b) => b.cents).sort((x, y) => x - y),
  );
});
it("soft closes once even on concurrent replays", async () => {
  const a = await fixture(),
    key = randomUUID();
  const tokens = await Promise.all(
    Array.from({ length: 12 }, () => place(bid(a.id), key)),
  );
  expect(new Set(tokens.map((r) => r.token)).size).toBe(1);
  const [current] = await db`select * from auctions where id=${a.id}`;
  expect(+current.ends_at - +a.ends_at).toBe(120000);
  await expect(place(bid(a.id, 200), key)).rejects.toMatchObject({
    status: 409,
  });
});
it("buy now excludes later bids and closes once", async () => {
  const { id } = await fixture();
  await place({ ...bid(id, 10000), buy: true }, randomUUID());
  await expect(place(bid(id, 200), randomUUID())).rejects.toMatchObject({
    status: 409,
  });
  await Promise.all([settle(id), settle(id)]);
  expect(
    await db`select id from bids where auction_id=${id} and winner`,
  ).toHaveLength(1);
});
it("caps Early Backer awards at ten distinct products", async () => {
  const rollback = new Error("Discard Early Backer fixtures");
  await expect(
    db.begin(async (t) => {
      const workspace = randomUUID();
      await t`insert into organizations(id,name) values(${workspace},'Temporary Early Backers')`;
      const slugs = Array.from({ length: 11 }, () => "backer-" + randomUUID());
      for (const slug of slugs) {
        await t`insert into products(slug,website) values(${slug},${"https://" + slug + ".example"})`;
        await awardEarlyBacker(t, workspace, slug);
        await awardEarlyBacker(t, workspace, slug);
      }
      expect(
        await t`select product_slug from early_backers where org_id=${workspace} order by place`,
      ).toEqual(slugs.slice(0, 10).map((product_slug) => ({ product_slug })));
      throw rollback;
    }),
  ).rejects.toBe(rollback);
});

it("sends a single opt-in email and supports unsubscribe", async () => {
  const { subscribeNewsletter, confirmNewsletter, unsubscribeNewsletter } =
    await import("../src/lib/newsletter");
  const { dispatch } = await import("../src/lib/settlement/jobs");
  const email = randomUUID() + "@example.org";
  vi.stubEnv("APP_URL", "https://slotbid.example");
  vi.stubEnv("RESEND_API_KEY", "re_newsletter_test");
  vi.stubEnv("MAIL_FROM", "SlotBid <digest@example.org>");
  try {
    await Promise.all([subscribeNewsletter(email), subscribeNewsletter(email)]);
    const [subscriber] =
      await db`select * from newsletter_subscribers where email=${email}`;
    expect(subscriber.confirmed_at).toBeNull();
    const jobs =
      await db`select id,payload from outbox where kind='newsletter.confirm' and payload->>'subscriber'=${subscriber.id}`;
    expect(jobs).toHaveLength(1);
    await dispatch(jobs[0].id);
    expect(sendEmail.mock.calls.at(-1)?.[0]).toMatchObject({
      to: email,
      text: expect.stringContaining(
        "/newsletter?confirm=" + jobs[0].payload.token,
      ),
    });
    expect(await confirmNewsletter(jobs[0].payload.token)).toBe(true);
    expect(await confirmNewsletter(jobs[0].payload.token)).toBe(false);
    expect(await unsubscribeNewsletter(subscriber.unsubscribe_token)).toBe(
      true,
    );
    expect(
      (
        await db`select unsubscribed_at from newsletter_subscribers where id=${subscriber.id}`
      )[0].unsubscribed_at,
    ).toBeTruthy();
  } finally {
    await db.begin(async (t) => {
      const [subscriber] =
        await t`select id from newsletter_subscribers where email=${email}`;
      if (!subscriber) return;
      await t`delete from outbox where payload->>'subscriber'=${subscriber.id}`;
      await t`delete from newsletter_subscribers where id=${subscriber.id}`;
    });
    sendEmail.mockClear();
    vi.unstubAllEnvs();
  }
});

it("enforces the showcase creative, floor and increment even under same-price contention", async () => {
  const a = await fixture();
  await db`update slots set showcase=true where id=${a.slot_id}`;
  await db`update auctions set reserve=500,ends_at=null,soft_close=0 where id=${a.id}`;
  const data = {
    ...bid(a.id, 500),
    logo: "https://example.org/image.png",
    tagline: "One line",
  };
  await expect(place(bid(a.id, 500), randomUUID())).rejects.toThrow();
  await expect(
    place({ ...data, tagline: "x".repeat(81) }, randomUUID()),
  ).rejects.toThrow();
  await expect(
    place({ ...data, cents: 99 }, randomUUID()),
  ).rejects.toMatchObject({ status: 409 });
  const results = await Promise.allSettled(
    Array.from({ length: 14 }, () => place(data, randomUUID())),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(14);
  const [leader] =
    await db`select product_slug from bids where auction_id=${a.id} and winner`;
  const target = { ...data, targetSlug: leader.product_slug };
  await expect(
    place({ ...target, cents: 599 }, randomUUID()),
  ).rejects.toMatchObject({ status: 409 });
  await place({ ...target, cents: 600 }, randomUUID());
  const rows =
    await db`select cents,tagline,logo from bids where auction_id=${a.id} order by cents desc`;
  expect(rows.map((b) => b.cents)).toEqual([600, ...Array(14).fill(500)]);
  expect(rows[0].tagline).toBe(data.tagline);
  await settle(a.id);
  const current =
    await db`select b.cents from bids b join auctions a on a.id=b.auction_id where b.auction_id=${a.id} and b.winner and a.status='active' and a.ends_at is null`;
  expect(current).toHaveLength(1);
  expect(current[0].cents).toBe(600);
});
it("keeps a permanent slug, time at #1 and click history through outbids and refunds", async () => {
  const { id, slot_id } = await fixture();
  await db`update slots set showcase=true where id=${slot_id}`;
  await db`update auctions set ends_at=null where id=${id}`;
  const key = randomUUID().slice(0, 8);
  const item = {
    ...bid(id, 500),
    name: "Ácme AI! " + key,
    url: "https://" + key + ".archive.invalid",
    tagline: "Useful tools",
    logo: "https://example.org/logo.png",
    category: "AI",
    description: "A helpful app.",
  };
  await place(item, randomUUID());
  const slug = "acme-ai-" + key;
  expect(await profile(slug)).toMatchObject({
    current: true,
    category: "AI",
    description: item.description,
  });
  await trackProduct(slug, "desktop");
  await db`update bids set held_since=now()-interval '2 hours' where auction_id=${id}`;
  await place({ ...item, cents: 600, url: item.url + "/other" }, randomUUID());
  const [other] =
    await db`select product_slug,id from bids where auction_id=${id} and winner`;
  expect(other.product_slug).toMatch(new RegExp("^" + slug + "-[0-9a-f]{6}$"));
  const old = await profile(slug);
  expect(old).toMatchObject({ current: false, clicks: 1 });
  expect(old!.held).toBeGreaterThanOrEqual(7200000);
  expect((await archiveDates()).some((x) => x.slug === slug)).toBe(true);
  expect((await directory(slug)).every((x) => x.slug !== slug)).toBe(true);
  await moderate(org, "admin", other.id, "refund", randomUUID());
  expect(await profile(other.product_slug)).toBeUndefined();
  expect(await profile(slug)).toMatchObject({ current: true });
  await place(
    { ...item, cents: 700, url: item.url + "/", description: undefined },
    randomUUID(),
  );
  expect(await profile(slug)).toMatchObject({
    current: true,
    cents: 700,
    clicks: 1,
    description: item.description,
  });
  expect((await directory()).filter((x) => x.slug === slug)).toHaveLength(1);
});
it("fulfills a signed Dodo payment once when the return and duplicate webhooks race", async () => {
  const { id, slot_id } = await fixture();
  const session = "cks_" + randomUUID(),
    eventId = "msg_" + randomUUID(),
    payment = "pay_" + randomUUID();
  await db`update slots set showcase=true where id=${slot_id}`;
  await db`update auctions set reserve=500,ends_at=null,soft_close=0 where id=${id}`;
  await db`update organizations set sandbox=false where id=${org}`;
  const secret = "whsec_" + Buffer.from(randomUUID()).toString("base64");
  vi.stubEnv("SHOWCASE_ORG_ID", org);
  await db`update organizations set external_id=${org} where id=${org}`;
  vi.stubEnv("APP_URL", "https://slotbid.example");
  vi.stubEnv("DODO_PAYMENTS_API_KEY", "test_fixture");
  vi.stubEnv("DODO_PAYMENTS_ENVIRONMENT", "live_mode");
  vi.stubEnv("DODO_SPOTLIGHT_PRODUCT_ID", "pdt_test");
  vi.stubEnv("DODO_PAYMENTS_WEBHOOK_KEY", secret);
  const api = dodo();
  const product = vi.spyOn(api.products, "retrieve").mockResolvedValue({
    is_recurring: false,
    price: {
      type: "one_time_price",
      currency: "USD",
      price: 500,
      pay_what_you_want: true,
    },
  } as never);
  const open = {
    session_id: session,
    checkout_url: "https://test.checkout.dodopayments.com/" + session,
  };
  const create = vi
    .spyOn(api.checkoutSessions, "create")
    .mockResolvedValue(open as never);
  const retrieve = vi
    .spyOn(api.checkoutSessions, "retrieve")
    .mockResolvedValue({ id: session } as never);
  const getPayment = vi.spyOn(api.payments, "retrieve");
  try {
    const data = {
      ...bid(id, 500),
      tagline: "Demo",
      logo: "https://example.org/logo",
    };
    const key = randomUUID();
    product.mockResolvedValueOnce({ is_recurring: true } as never);
    await expect(place(data, key, true)).rejects.toThrow("one-time");
    expect(create).not.toHaveBeenCalled();
    const [one, two] = await Promise.all([
      place(data, key, true),
      place(data, key, true),
    ]);
    expect(one.url).toBe(open.checkout_url);
    expect(two.url).toBe(open.checkout_url);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({
      product_cart: [{ product_id: "pdt_test", quantity: 1, amount: 500 }],
    });
    expect((await place(data, randomUUID(), true)).busy).toBe(true);
    expect(await db`select * from bids where auction_id=${id}`).toHaveLength(0);
    const [row] =
      await db`select * from spotlight_checkouts where auction_id=${id}`;
    const object = {
      checkout_session_id: session,
      status: "succeeded",
      product_cart: [{ product_id: "pdt_test", quantity: 1 }],
      total_amount: 500,
      currency: "USD",
      metadata: {
        kind: "spotlight",
        auction: id,
        fingerprint: row.fingerprint,
      },
      payment_id: payment,
    };
    retrieve.mockResolvedValue({ id: session, payment_id: payment } as never);
    getPayment.mockResolvedValue(object as never);
    const payload = JSON.stringify({ type: "payment.succeeded", data: object });
    const now = new Date();
    const signature = new Webhook(secret).sign(eventId, now, payload);
    const send = (body: string) =>
      webhook(
        new Request("https://slotbid.example/api/dodo", {
          method: "POST",
          body,
          headers: {
            "webhook-id": eventId,
            "webhook-timestamp": String(Math.floor(+now / 1000)),
            "webhook-signature": signature,
          },
        }),
      );
    expect((await send(payload + " ")).status).toBe(400);
    const [first, second, ret] = await Promise.all([
      send(payload),
      send(payload),
      verifyCheckout(session),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(ret.token).toBeTruthy();
    expect(
      await db`select * from webhook_events where id=${"dodo:" + eventId}`,
    ).toHaveLength(1);
    expect(
      await db`select * from bids where auction_id=${id} and winner`,
    ).toHaveLength(1);
    expect(
      await db`select * from payout_ledger where reference=${payment} and cents=500`,
    ).toHaveLength(1);
    const late = "cks_" + randomUUID();
    create.mockResolvedValue({ ...open, session_id: late } as never);
    const refund = vi
      .spyOn(api.refunds, "create")
      .mockResolvedValue({ status: "pending" } as never);
    await place({ ...data, cents: 600 }, randomUUID(), true);
    const [l] =
      await db`select * from spotlight_checkouts where session=${late}`;
    retrieve.mockResolvedValue({ id: late } as never);
    expect((await verifyCheckout(late, l.cancel_token)).expired).toBe(true);
    getPayment.mockResolvedValue({
      ...object,
      total_amount: 600,
      checkout_session_id: late,
      payment_id: "pay_late",
      metadata: { ...object.metadata, fingerprint: l.fingerprint },
    } as never);
    expect((await verifyCheckout(late, undefined, "pay_late")).refunded).toBe(
      true,
    );
    expect(refund).toHaveBeenCalledTimes(1);
    expect(await db`select * from bids where auction_id=${id}`).toHaveLength(1);
    const [old] =
      await db`select id,product_slug from bids where auction_id=${id}`;
    await db`update bids set held_since=now()-interval '12 minutes' where id=${old.id}`;
    await db`insert into clicks(bid_id,referrer,device,utm) values(${old.id},'','desktop','{}')`;
    const nextSession = "cks_" + randomUUID(),
      newPayment = "pay_" + randomUUID();
    create.mockResolvedValue({ ...open, session_id: nextSession } as never);
    await place(
      {
        ...data,
        email: "second@example.org",
        name: "New Tool",
        url: "https://" + randomUUID() + ".archive.invalid",
        cents: 600,
      },
      randomUUID(),
      true,
    );
    const [claim] =
      await db`select fingerprint from spotlight_checkouts where session=${nextSession}`;
    retrieve.mockResolvedValue({
      id: nextSession,
      payment_id: newPayment,
    } as never);
    getPayment.mockResolvedValue({
      ...object,
      checkout_session_id: nextSession,
      payment_id: newPayment,
      total_amount: 600,
      metadata: { ...object.metadata, fingerprint: claim.fingerprint },
    } as never);
    await Promise.all([
      verifyCheckout(nextSession),
      verifyCheckout(nextSession),
    ]);
    const jobs =
      await db`select id,payload from outbox where kind='mail.outbid' and payload->>'bid'=${old.id}`;
    expect(jobs).toHaveLength(1);
    expect(jobs[0].payload).toMatchObject({
      slug: old.product_slug,
      name: "New Tool",
      clicks: 1,
      cents: 600,
      next: 700,
    });
    expect(jobs[0].payload.seconds).toBeGreaterThanOrEqual(720);
    const { dispatch } = await import("../src/lib/settlement/jobs");
    const [indexJob] =
      await db`select id from outbox where kind='indexnow.publish' and payload->>'bid'=${old.id}`;
    expect(indexJob).toBeTruthy();
    vi.stubEnv("INDEXNOW_KEY", "fixture-indexnow-key");
    const ping = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", ping);
    try {
      await dispatch(indexJob.id);
      expect(ping).toHaveBeenCalledWith(
        "https://api.indexnow.org/indexnow",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            host: "slotbid.example",
            key: "fixture-indexnow-key",
            keyLocation: "https://slotbid.example/fixture-indexnow-key.txt",
            urlList: ["https://slotbid.example/p/" + old.product_slug],
          }),
        }),
      );
      expect(
        (await db`select payload from outbox where id=${indexJob.id}`)[0]
          .payload.accepted,
      ).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
    await Promise.all([dispatch(jobs[0].id), dispatch(jobs[0].id)]);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: data.email,
        subject: "You've been outbid on Bidapest — New Tool just took #1",
      }),
      { idempotencyKey: jobs[0].id },
    );
    const [leader] =
      await db`select id,held_since::text as held_since from bids where auction_id=${id} and winner`;
    const rankedBid = {
      ...data,
      name: "Ranked Tool",
      url: "https://" + randomUUID() + ".archive.invalid",
      email: "ranked@example.org",
      targetSlug: old.product_slug,
      cents: 600,
    };
    await expect(
      place({ ...rankedBid, cents: 599 }, randomUUID(), true),
    ).rejects.toThrow("Price changed");
    await expect(
      place({ ...rankedBid, targetSlug: "missing" }, randomUUID(), true),
    ).rejects.toThrow("no longer ranked");

    async function payRanked(offer: typeof rankedBid) {
      const session = "cks_" + randomUUID();
      const payment = "pay_" + randomUUID();
      create.mockResolvedValue({ ...open, session_id: session } as never);
      await place(offer, randomUUID(), true);
      const [claim] =
        await db`select fingerprint from spotlight_checkouts where session=${session}`;
      retrieve.mockResolvedValue({ id: session, payment_id: payment } as never);
      getPayment.mockResolvedValue({
        ...object,
        checkout_session_id: session,
        payment_id: payment,
        total_amount: offer.cents,
        metadata: { ...object.metadata, fingerprint: claim.fingerprint },
      } as never);
      expect((await verifyCheckout(session)).token).toBeTruthy();
    }
    await payRanked(rankedBid);
    expect(
      await db`select id,held_since::text as held_since from bids where auction_id=${id} and winner`,
    ).toEqual([leader]);
    expect(
      await db`select id from outbox where kind='mail.outbid' and payload->>'bid'=${leader.id}`,
    ).toHaveLength(0);
    await payRanked({ ...rankedBid, cents: 650 });
    expect(
      await db`select name,cents from bids where auction_id=${id} and winner`,
    ).toEqual([{ name: "Ranked Tool", cents: 650 }]);
    const [winner] =
      await db`select id,product_slug from bids where auction_id=${id} and winner`;
    expect((await profile(old.product_slug))?.early_backer).toBe(true);
    expect((await profile(winner.product_slug))?.early_backer).toBe(true);
    expect(
      await db`select place from early_backers where org_id=${org} order by place`,
    ).toEqual([{ place: 1 }, { place: 2 }, { place: 3 }]);
    const [receipt] =
      await db`select id,payload from outbox where kind='mail.receipt' and payload->>'bid'=${winner.id}`;
    const { redeemListingLink, managedListing, updateManagedListing } =
      await import("../src/lib/listing-access");
    const { renderToStaticMarkup } = await import("react-dom/server");
    await dispatch(receipt.id);
    const email = sendEmail.mock.calls.at(-1)?.[0] as {
      react: Parameters<typeof renderToStaticMarkup>[0];
    };
    expect(renderToStaticMarkup(email.react)).toContain(
      "/manage?key=" + receipt.payload.manage,
    );
    expect(
      (await db`select payload from outbox where id=${receipt.id}`)[0].payload
        .manage,
    ).toBeUndefined();
    const sessions = await Promise.all([
      redeemListingLink(receipt.payload.manage),
      redeemListingLink(receipt.payload.manage),
    ]);
    expect(sessions.filter(Boolean)).toHaveLength(1);
    const listingSession = sessions.find(Boolean)!;
    expect(
      await updateManagedListing(listingSession, {
        tagline: "Updated by its founder",
        description: "New details",
      }),
    ).toBe(true);
    expect((await managedListing(listingSession))?.tagline).toBe(
      "Updated by its founder",
    );
    const {
      checkoutFounderUpdate,
      publishCheckoutFounderUpdate,
      saveFounderUpdate,
      removeFounderUpdate,
    } = await import("../src/lib/listing-access");
    const update = {
      title: "A new founder update",
      body: "We shipped a faster onboarding flow.",
    };
    expect(await saveFounderUpdate("invalid", update)).toBe(false);
    const [access] = await db`
      select b.token,c.cancel_token from bids b join spotlight_checkouts c
        on c.auction_id=b.auction_id and c.key=b.key where b.id=${winner.id}`;
    const { GET: checkoutReturn } =
      await import("../src/app/checkout/return/route");
    const response = await checkoutReturn(
      new Request(
        "http://localhost/checkout/return?claim=" + access.cancel_token,
      ),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("set-cookie")).toContain(
      "slotbid_founder_checkout=" + access.cancel_token,
    );
    expect(
      await publishCheckoutFounderUpdate(access.token, randomUUID(), update),
    ).toBeUndefined();
    expect(
      await checkoutFounderUpdate(access.token, access.cancel_token),
    ).toEqual({
      title: null,
      body: null,
    });
    expect(
      await publishCheckoutFounderUpdate(
        access.token,
        access.cancel_token,
        update,
      ),
    ).toBe(winner.product_slug);
    expect(
      (await founderUpdates()).find(
        (post) => post.slug === winner.product_slug,
      ),
    ).toMatchObject(update);
    expect(await removeFounderUpdate(listingSession)).toBe(true);
    expect(
      (await founderUpdates()).some(
        (post) => post.slug === winner.product_slug,
      ),
    ).toBe(false);
    expect(await saveFounderUpdate(listingSession, update)).toBe(true);
    expect((await profile(winner.product_slug))?.tagline).toBe(
      "Updated by its founder",
    );
    const { prepareDigest } = await import("../src/lib/newsletter");
    const discard = new Error("Rollback digest test");
    await expect(
      db.begin(async (t) => {
        const monday = new Date(Date.now() + 7 * 86400_000);
        monday.setUTCHours(9, 0, 0, 0);
        monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
        const [subscriber] =
          await t`insert into newsletter_subscribers(email,unsubscribe_token,confirmed_at)
        values(${randomUUID() + "@example.org"},${randomUUID()},now()) returning id`;
        await prepareDigest(t, monday);
        expect(await prepareDigest(t, monday)).toBe(0);
        const messages =
          await t`select payload from outbox where kind='newsletter.digest' and payload->>'subscriber'=${subscriber.id}`;
        expect(messages).toHaveLength(1);
        expect(messages[0].payload.text).toContain("New #1s");
        expect(
          messages[0].payload.text.match(
            new RegExp("/p/" + winner.product_slug, "g"),
          ),
        ).toHaveLength(1);
        expect(messages[0].payload.text).toContain("/p/" + old.product_slug);
        const [archive] =
          await t`select subject,entries from newsletter_issues where monday=${monday}`;
        expect(archive.subject).toMatch(/New #1s/);
        expect(archive.entries).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ slug: winner.product_slug, top: true }),
          ]),
        );
        throw discard;
      }),
    ).rejects.toBe(discard);
    await moderate(org, "integration admin", winner.id, "hide", randomUUID());
    expect(await managedListing(listingSession)).toBeUndefined();
    expect(await profile(winner.product_slug)).toBeUndefined();
    expect(
      (await founderUpdates()).some(
        (post) => post.slug === winner.product_slug,
      ),
    ).toBe(false);
    expect(
      await db`select place from early_backers where org_id=${org} and product_slug=${winner.product_slug}`,
    ).toEqual([{ place: 3 }]);
    expect(
      await db`select review from bids where auction_id=${id} and product_slug=${winner.product_slug}`,
    ).toEqual([{ review: "hidden" }, { review: "hidden" }]);
    expect(
      await db`select id from bids where auction_id=${id} and winner`,
    ).toEqual([{ id: leader.id }]);
    await expect(
      place({ ...rankedBid, cents: 700 }, randomUUID(), true),
    ).rejects.toThrow("blocked");
  } finally {
    await db`delete from webhook_events where id=${"dodo:" + eventId}`;
    await db`delete from audit_logs where org_id=${org}`;
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
});
import { moderate, recordRefund } from "../src/lib/settlement";
import { merchant, checkProduct } from "../src/lib/dodo";
async function publisher() {
  vi.stubEnv("APP_URL", "https://slotbid.example");
  vi.stubEnv("SHOWCASE_ORG_ID", "org_primary");
  vi.stubEnv(
    "DODO_PUBLISHERS_JSON",
    JSON.stringify({
      [org]: {
        apiKey: "test_key",
        webhookKey: "test_webhook",
        mode: "test_mode",
        productId: "pdt_timed",
      },
    }),
  );
  await db`update organizations set sandbox=false,external_id=${org} where id=${org}`;
  const api = dodo(org);
  const session = () => ({
    session_id: "cks_" + randomUUID(),
    checkout_url: "https://test.checkout.dodopayments.com/test",
  });
  const create = vi
    .spyOn(api.checkoutSessions, "create")
    .mockResolvedValueOnce(session())
    .mockResolvedValue(session());
  const lookup = vi.spyOn(api.checkoutSessions, "retrieve");
  const payment = vi.spyOn(api.payments, "retrieve");
  async function paid(id: string) {
    const [c] =
      await db`select * from spotlight_checkouts where auction_id=${id} and state='open'`;
    const payment_id = "pay_" + randomUUID();
    lookup.mockResolvedValue({ id: c.session, payment_id } as never);
    payment.mockResolvedValue({
      payment_id,
      checkout_session_id: c.session,
      metadata: { auction: id, fingerprint: c.fingerprint },
      product_cart: [{ product_id: "pdt_timed", quantity: 1 }],
      currency: "USD",
      total_amount: c.payload.bid.cents,
      status: "succeeded",
    } as never);
    return { session: c.session, payment_id };
  }
  return { api, create, lookup, paid };
}
async function cleanupPublisher() {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await db`delete from audit_logs where org_id=${org}`;
  await db`update organizations set sandbox=true where id=${org}`;
}
it("isolates Dodo credentials and validates each publisher's product minimum", async () => {
  try {
    const { api } = await publisher();
    expect(merchant("another_workspace")).toBeUndefined();
    expect(() => dodo("another_workspace")).toThrow();
    vi.spyOn(api.products, "retrieve").mockResolvedValue({
      is_recurring: false,
      price: {
        type: "one_time_price",
        currency: "USD",
        price: 500,
        pay_what_you_want: true,
      },
    } as never);
    await expect(checkProduct(org, 499)).rejects.toThrow("minimum");
    expect(await checkProduct(org, 500)).toBe(500);
  } finally {
    await cleanupPublisher();
  }
});
it("opens one timed checkout, preserves it on timeout, then passes the unpaid offer to the runner-up", async () => {
  try {
    const { create, lookup, paid } = await publisher();
    const { id } = await fixture();
    const second = await place(bid(id, 500), randomUUID(), true);
    await place(bid(id, 600), randomUUID(), true);
    expect(create).not.toHaveBeenCalled();
    await db`update auctions set starts_at=now()-interval '2 hours',ends_at=now() where id=${id}`;
    await settle(id);
    const [first] =
      await db`select * from spotlight_checkouts where auction_id=${id} and state='open'`;
    expect(first.payload.bid.cents).toBe(600);
    expect(first.payload.kind).toBe("winner");
    expect(
      await db`select * from outbox where kind='mail.payment' and payload->>'bid'=${first.payload.bidId}`,
    ).toHaveLength(1);
    lookup.mockRejectedValueOnce(Error("network timeout"));
    await expect(settle(id)).rejects.toThrow("network timeout");
    lookup.mockResolvedValue({ id: first.session } as never);
    await settle(id);
    expect(create).toHaveBeenCalledTimes(1);
    await db`update spotlight_checkouts set created_at=now()-interval '31 minutes' where session=${first.session}`;
    await settle(id);
    expect(create).toHaveBeenCalledTimes(2);
    const { session } = await paid(id);
    await expect(
      verifyCheckout(session, undefined, undefined, "different"),
    ).rejects.toMatchObject({ status: 403 });
    const results = await Promise.all([
      verifyCheckout(session),
      verifyCheckout(session),
      settle(id),
    ]);
    expect(results[0]).toMatchObject({ token: second.token });
    const [a] = await db`select * from auctions where id=${id}`;
    expect(a.status).toBe("settled");
    expect(a.highest_bid_cents).toBe(500);
    expect(
      await db`select * from payments where auction_id=${id}`,
    ).toHaveLength(1);
    expect(
      await db`select * from bids where winner and auction_id=${id}`,
    ).toHaveLength(1);
  } finally {
    await cleanupPublisher();
  }
});
it("verifies Buy Now before closing and reconciles a pending Dodo refund exactly once", async () => {
  try {
    const { api, create, paid } = await publisher();
    const { id } = await fixture();
    const data = {
      ...bid(id, 10000),
      buy: true,
      url: "https://" + randomUUID() + ".archive.invalid",
      category: "Tools",
      description: "Dark mode for your inbox",
    };
    const key = randomUUID();
    expect((await place(data, key, true)).url).toBeTruthy();
    expect(create.mock.calls[0][0]).toMatchObject({
      metadata: { kind: "buy_now" },
      product_cart: [{ product_id: "pdt_timed", amount: 10000, quantity: 1 }],
    });
    expect(await db`select * from bids where auction_id=${id}`).toHaveLength(0);
    const { session, payment_id } = await paid(id);
    await verifyCheckout(session);
    await expect(place(bid(id), randomUUID(), true)).rejects.toMatchObject({
      status: 409,
    });
    const [win] =
      await db`select * from bids where auction_id=${id} and winner`;
    expect(await profile(win.product_slug)).toBeUndefined();
    await moderate(org, "admin", win.id, "approve", randomUUID());
    expect(await profile(win.product_slug)).toMatchObject({
      cents: 10000,
      category: data.category,
      description: data.description,
    });
    const ref = "ref_" + randomUUID();
    const refund = vi
      .spyOn(api.refunds, "create")
      .mockResolvedValue({ refund_id: ref, status: "pending" } as never);
    const requestKey = randomUUID();
    await moderate(org, "admin", win.id, "refund", requestKey);
    await moderate(org, "admin", win.id, "refund", requestKey);
    expect(refund).toHaveBeenCalledTimes(1);
    vi.spyOn(api.refunds, "retrieve").mockResolvedValue({
      payment_id,
      status: "succeeded",
      is_partial: false,
    } as never);
    await Promise.all([recordRefund(org, ref), recordRefund(org, ref)]);
    expect(await profile(win.product_slug)).toBeUndefined();
    expect(
      (await db`select status from auctions where id=${id}`)[0].status,
    ).toBe("refunded");
    expect(
      await db`select * from payout_ledger where bid_id=${win.id} and cents=-10000`,
    ).toHaveLength(1);
  } finally {
    await cleanupPublisher();
  }
});
