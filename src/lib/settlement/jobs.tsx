import React from "react";
import { Html, Body, Text, Button } from "@react-email/components";
import { Resend } from "resend";
import { request } from "node:https";
import { lookup } from "node:dns/promises";
import { createHmac, randomUUID } from "node:crypto";
import ipaddr from "ipaddr.js";
import { db, base, requireThat } from "../db";
import { redis } from "../http";
import { timeAtTop } from "../rank";
import { money } from "../shared";
import { submitIndexNow } from "../indexnow";
import { deliverNewsletter } from "../newsletter";

import { settle, recordRefund } from "./index";
async function deliver(
  endpoint: string,
  secret: string,
  id: string,
  kind: string,
  data: unknown,
) {
  const target = new URL(endpoint);
  requireThat(
    target.protocol === "https:" &&
      !target.username &&
      !target.password &&
      !target.port,
    "Invalid endpoint",
  );
  const { address } = await lookup(target.hostname, { family: 4 });
  requireThat(
    ipaddr.parse(address).range() === "unicast",
    "Public endpoint required",
  );
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ id, type: kind, data });
  const signature = createHmac("sha256", secret)
    .update(timestamp + "." + body)
    .digest("hex");
  await new Promise<void>((resolve, reject) => {
    const req = request(
      {
        hostname: address,
        servername: target.hostname,
        path: target.pathname + target.search,
        method: "POST",
        agent: false,
        signal: AbortSignal.timeout(5000),
        headers: {
          host: target.host,
          "content-type": "application/json",
          "slotbid-timestamp": timestamp,
          "slotbid-signature": signature,
        },
      },
      (r) => {
        r.resume();
        if (r.statusCode && r.statusCode >= 200 && r.statusCode < 300)
          resolve();
        else reject(Error("Delivery failed: HTTP " + r.statusCode));
      },
    );
    req.on("error", reject);
    req.end(body);
  });
}

type Takeover = {
  slug: string;
  name: string;
  cents: number;
  next: number;
  seconds: number;
  clicks: number;
};
async function mail(
  id: string,
  kind: string,
  bid: string,
  run?: Takeover,
  manage?: string,
) {
  const [b] =
    await db`select b.email,b.token,b.cents,s.id,s.name from bids b join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id where b.id=${bid}`;
  const receipt = kind === "mail.receipt";
  const renewal = kind === "mail.manage";
  const offer = kind === "mail.payment";
  if (
    offer &&
    !(
      await db`select 1 from spotlight_checkouts where state='open' and created_at>now()-interval '30 minutes' and payload->>'bidId'=${bid}`
    ).length
  )
    return;
  const subject = run
    ? "You've been outbid on Bidapest — " +
      run.name.replace(/[\r\n]+/g, " ") +
      " just took #1"
    : offer
      ? "Your winning bid · Complete payment"
      : renewal
        ? "Your private Bidapest listing link"
        : receipt
          ? "Your placement receipt"
          : "You have been outbid";
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(
    {
      from: process.env.MAIL_FROM!,
      to: b.email,
      subject,
      react: run ? (
        <Html>
          <Body
            style={{
              fontFamily: "Arial,sans-serif",
              color: "#141b2b",
              padding: "24px",
            }}
          >
            <Text>
              {run.name} took #1 with a bid of {money(run.cents)}.
            </Text>
            <Text>
              Your product held #1 for {timeAtTop(run.seconds * 1000)} and
              received {run.clicks.toLocaleString("en-US")} outbound clicks
              during that run.
            </Text>
            <Button
              style={{
                backgroundColor: "#315fe6",
                color: "#ffffff",
                padding: "14px 22px",
                borderRadius: "10px",
                fontWeight: 600,
              }}
              href={base() + "/dashboard/reclaim/" + run.slug}
            >
              Reclaim #1 for {money(run.next)} →
            </Button>
          </Body>
        </Html>
      ) : (
        <Html>
          <Body>
            <Text>
              {subject} · {b.name}
            </Text>
            <Text>Your bid was {money(b.cents)} USD.</Text>
            {offer && (
              <Text>
                Your offer lasts 30 minutes from issue. Pay through Dodo
                Payments to secure the placement, or it will pass to the next
                bidder.
              </Text>
            )}
            <Button
              href={
                base() +
                (receipt || renewal || offer
                  ? "/receipt/" + b.token
                  : "/slot/" + b.id)
              }
            >
              {offer
                ? "Review and pay"
                : receipt || renewal
                  ? "View receipt"
                  : "Bid again"}
            </Button>
            {(receipt || renewal) && manage && (
              <>
                <Text>
                  Use your private listing link to publish a founder update or
                  edit your listing. The link is valid for seven days.
                </Text>
                <Button
                  href={base() + "/manage?key=" + encodeURIComponent(manage)}
                >
                  Write a founder update
                </Button>
              </>
            )}
          </Body>
        </Html>
      ),
    },
    { idempotencyKey: id },
  );
  if (error) throw Error(error.name);
}
export async function dispatch(jobId?: string) {
  return db.begin(async (t) => {
    const [j] =
      await t`select j.*,o.endpoint,o.signing_secret from outbox j join organizations o on o.id=j.org_id where sent_at is null and due_at<=now() ${jobId ? t`and j.id=${jobId}` : t``} order by due_at limit 1 for update of j skip locked`;
    if (!j) return false;
    try {
      if (j.kind === "indexnow.publish") {
        const accepted = await submitIndexNow(j.payload.slug);
        await t`update outbox set payload=jsonb_set(payload,'{accepted}',to_jsonb(${accepted}::boolean)) where id=${j.id}`;
      } else if (j.kind.startsWith("newsletter."))
        await deliverNewsletter(t, j.id, j.kind, j.payload);
      else if (j.kind.startsWith("mail."))
        await mail(
          j.id,
          j.kind,
          j.payload.bid,
          j.kind === "mail.outbid" && j.payload.slug ? j.payload : undefined,
          j.payload.manage,
        );
      else if (j.endpoint)
        await deliver(j.endpoint, j.signing_secret, j.id, j.kind, j.payload);
      await t`update outbox set attempts=attempts+1,sent_at=now(),error=null,payload=payload-'manage'-'token' where id=${j.id}`;
    } catch (e) {
      await t`update outbox set attempts=attempts+1,due_at=now()+least(3600,power(2,least(attempts,12))) * interval '1 second',error=${(e as Error).message.slice(0, 150)} where id=${j.id}`;
    }
    return true;
  });
}
export async function closeDue(id: string) {
  const key = "settle:" + id,
    owner = randomUUID();
  if (redis && !(await redis.set(key, owner, { nx: true, ex: 120 }))) return;
  try {
    await settle(id);
  } finally {
    if (redis)
      await redis.eval(
        "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end return 0",
        [key],
        [owner],
      );
  }
}
export async function sweep() {
  const rows =
    await db`select p.refund_id,o.external_id from payments p join auctions a on a.id=p.auction_id join slots s on s.id=a.slot_id join organizations o on o.id=s.org_id where p.state='refund_pending' and p.refund_id is not null order by p.created_at limit 50`;
  for (const r of rows) await recordRefund(r.external_id, r.refund_id);
}
