import { JSDOM } from "jsdom";
import { db, sandboxId } from "../src/lib/db";
import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { kinds, themes } from "../src/lib/shared";
const base = process.env.SMOKE_ORIGIN || "http://localhost:3000";
async function call(path: string, data?: unknown, key = randomUUID()) {
  const r = await fetch(
    base + path,
    data
      ? {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "Idempotency-Key": key,
          },
          body: JSON.stringify(data),
        }
      : {},
  );
  assert.ok(
    r.ok,
    path + " " + r.status + " " + (!r.ok ? (await r.text()).slice(0, 150) : ""),
  );
  return r;
}
async function smoke() {
  if (process.env.DATABASE_URL) throw Error("Local sandbox only");
  assert.equal(new URL(base).hostname, "localhost");
  const page = await (await call("/")).text();
  assert.match(page, /Time at #1/);
  assert.match(page, /Outbound Clicks/);
  assert.match(page, /SaaS leaderboard/);
  assert.ok(page.indexOf("#1 Spotlight") < page.indexOf("Top bids"));
  assert.match(page, /Permanent until outbid/);
  assert.ok(!page.includes("24 hours"));
  assert.match(await (await call("/dashboard")).text(), /Publisher Studio/);
  const spotlight = await (await call("/api/showcase")).json();
  assert.equal(spotlight.auction.ends_at, null);
  assert.equal(spotlight.auction.reserve, 100);
  const name = "Smoke " + randomUUID();
  const destination = "https://" + randomUUID() + ".example.org";
  const { target } = await (
    await call("/api/studio", {
      op: "create",
      data: {
        name,
        kind: kinds[0],
        theme: themes[0],
        accent: "#123456",
        radius: 12,
        reserve: 500,
        increment: 50,
        buy_now: 1000,
        domains: ["example.org"],
        duration: 1,
        soft_close: 60,
      },
    })
  ).json();
  try {
    const { auction } = await (
      await call("/api/slot/" + target + "?view")
    ).json();
    assert.equal(auction.name, name);
    assert.equal(
      (await call("/slot/" + target)).headers.get("content-security-policy"),
      "frame-ancestors 'self' https://example.org",
    );
    await call("/embed.js");
    const data = {
      id: auction.id,
      email: "publisher@example.org",
      url: destination,
      name: "Demo bidder",
      category: "Productivity",
      description: "A simple scheduler. </script><script>unsafe()</script>",
      cents: 500,
      buy: false,
    };
    const key = randomUUID();
    const { token } = await (await call("/api/bids", data, key)).json();
    assert.ok(token);
    assert.equal(
      (await (await call("/api/bids", data, key)).json()).token,
      token,
    );
    await call("/receipt/" + token);
    const [{ id }] = await db`select id from bids where token=${token}`;
    await call("/api/studio", { op: "moderate", action: "approve", id });
    assert.equal(
      (await (await call("/api/slot/" + target)).json()).auction.leader,
      data.name,
    );
    await call("/api/studio", { op: "moderate", action: "reject", id });
    await call("/api/bids", { ...data, buy: true, cents: 1000 });
    const [b] =
      await db`select id,product_slug from bids where auction_id=${auction.id} and winner`;
    assert.equal(
      (await fetch(base + "/r/" + b.id, { redirect: "manual" })).status,
      404,
    );
    await call("/api/studio", { op: "moderate", action: "approve", id: b.id });
    const path = "/p/" + b.product_slug;
    const html = await (await call(path)).text();
    const pageDOM = new JSDOM(html).window.document;
    assert.equal(
      pageDOM
        .querySelector('[role="banner"] nav [aria-current="location"]')
        ?.getAttribute("href"),
      "/directory",
    );
    assert.deepEqual(
      Array.from(
        pageDOM.querySelectorAll(".archiveStats dt"),
        (dt) => dt.textContent,
      ),
      ["Highest Bid", "Time at #1", "Outbound Clicks", "Status"],
    );
    assert.ok(
      pageDOM.querySelector(".featureCode code")?.textContent?.includes(path),
    );
    assert.equal(
      pageDOM.querySelector(".archiveVisit")?.getAttribute("href"),
      data.url,
    );
    assert.equal(
      pageDOM.querySelector(".archiveVisit")?.getAttribute("rel"),
      "noopener",
    );
    assert.equal(
      pageDOM.querySelector(".archiveVisit")?.getAttribute("target"),
      "_blank",
    );
    assert.ok(
      pageDOM
        .querySelector("link[rel=canonical]")
        ?.getAttribute("href")
        ?.endsWith(path),
    );
    const rankPath = "/api/og/rank/" + b.product_slug;
    assert.ok(
      pageDOM
        .querySelector("meta[property='og:image']")
        ?.getAttribute("content")
        ?.endsWith(rankPath),
    );
    const png = Buffer.from(await (await call(rankPath)).arrayBuffer());
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.equal((await call("/product/" + b.product_slug)).url, base + path);
    const image = await call(path + "/share");
    assert.equal(image.headers.get("content-type"), "image/png");
    assert.ok((await image.arrayBuffer()).byteLength > 1000);
    assert.equal(
      JSON.parse(
        pageDOM.querySelector("script[type='application/ld+json']")!
          .textContent!,
      ).description,
      data.description,
    );
    assert.ok(!html.includes("<script>unsafe()"));
    assert.ok(!html.includes(data.email));
    const directoryDOM = new JSDOM(await (await call("/directory")).text())
      .window.document;
    assert.equal(
      directoryDOM
        .querySelector('[role="banner"] nav [aria-current="page"]')
        ?.getAttribute("href"),
      "/directory",
    );
    assert.ok(directoryDOM.querySelector(`main a[href="${path}"]`));
    assert.ok(
      (await (await call("/sitemap.xml")).text()).includes(path + "</loc>"),
    );
    assert.match(
      await (await call("/robots.txt")).text(),
      /Disallow: \/dashboard/,
    );
    await call("/api/track?slug=" + b.product_slug, {});
    assert.equal(
      (await db`select count(*)::int n from clicks where bid_id=${b.id}`)[0].n,
      1,
    );
    const click = await fetch(base + "/r/" + b.id + "?utm_source=test", {
      redirect: "manual",
    });
    assert.equal(
      click.headers.get("location"),
      destination + "/?utm_source=test",
    );
    await call("/api/studio", { op: "moderate", action: "refund", id: b.id });
    assert.equal((await fetch(base + path)).status, 404);
    assert.ok(
      !(await (await call("/sitemap.xml")).text()).includes(path + "</loc>"),
    );
    console.log(
      "PASS create, embed, CSP, bid replay, receipt, moderation, buy now, directory, metadata, JSON-LD, tracking, sitemap, robots, redirect, refund",
    );
  } finally {
    await db.begin(async (t) => {
      const [a] =
        await t`select a.id from auctions a join slots s on a.slot_id=s.id where s.id=${target} and s.org_id=${sandboxId} and s.name=${name}`;
      if (!a) return;
      await t`delete from audit_logs where org_id=${sandboxId} and (target=${target} or target in (select id::text from bids where auction_id=${a.id}))`;
      await t`delete from clicks where bid_id in (select id from bids where auction_id=${a.id})`;
      await t`delete from bids where auction_id=${a.id}`;
      await t`delete from products where website=${destination}`;
      await t`delete from outbox where payload->>'auction'=${a.id}`;
      await t`delete from impressions where auction_id=${a.id}`;
      await t`delete from auctions where id=${a.id}`;
      await t`delete from slots where id=${target}`;
    });
  }
}
smoke().finally(() => db.end());
