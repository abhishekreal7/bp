import { db } from "@/lib/db";
import { verifyCheckout } from "@/lib/auction-engine/checkout";
import { recordWhopRefund } from "@/lib/settlement";
import { showcaseOwner } from "@/lib/showcase-owner";
import { verifyWhopWebhookSignature, whopConfig } from "@/lib/whop";

type WhopWebhookEvent = {
  id?: string;
  type?: string;
  data?: {
    id?: string;
    payment_id?: string;
    payment?: { id?: string } | null;
    status?: string | null;
    checkout_configuration_id?: string | null;
    checkout_configuration?: { id?: string | null } | null;
    metadata?: Record<string, unknown> | null;
  };
};

export async function POST(r: Request) {
  const owner = showcaseOwner();
  const cfg = owner ? whopConfig(owner) : undefined;
  if (!owner || !cfg) {
    return new Response("Whop not configured", { status: 404 });
  }
  const rawBody = await r.text();
  if (!verifyWhopWebhookSignature(rawBody, r.headers, cfg.webhookSecret)) {
    return new Response("Invalid signature", { status: 400 });
  }
  let event: WhopWebhookEvent;
  try {
    event = JSON.parse(rawBody) as WhopWebhookEvent;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  const id = r.headers.get("webhook-id") || event.id;
  if (!id) return new Response("Missing webhook ID", { status: 400 });
  const key = "whop:" + id;
  if ((await db`select 1 from webhook_events where id=${key}`).length) {
    return Response.json({ received: true });
  }

  const type = String(event.type || "");
  const data = event.data || {};
  const meta = data.metadata || {};

  if (
    type === "payment.succeeded" ||
    type === "payment.failed" ||
    type === "payment.canceled" ||
    type === "payment.cancelled"
  ) {
    const kind = String(meta.kind || "");
    const ours = ["spotlight", "winner", "buy_now"].includes(kind);
    if (ours || data.checkout_configuration_id || data.checkout_configuration?.id) {
      const sessionHint =
        data.checkout_configuration_id ||
        data.checkout_configuration?.id ||
        (typeof meta.session === "string" ? meta.session : "");
      const claimToken =
        typeof meta.claim_token === "string" ? meta.claim_token : "";

      let session = "";
      if (sessionHint) {
        const [known] =
          await db`select session from spotlight_checkouts where session=${sessionHint}`;
        if (known?.session) session = known.session;
      }
      if (!session && ours && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(claimToken)) {
        const [known] =
          await db`select session from spotlight_checkouts where cancel_token=${claimToken}`;
        if (known?.session) session = known.session;
      }
      if (ours && !session && type === "payment.succeeded")
        return new Response("Checkout not yet available", { status: 503 });
      if (session && session.startsWith("ch_")) {
        if (type === "payment.succeeded" && !data.id)
          return new Response("Missing payment ID", { status: 400 });
        await verifyCheckout(
          session,
          undefined,
          type === "payment.succeeded" ? data.id : undefined,
          owner,
        );
      }
    }
  }

  if (
    type === "refund.succeeded" ||
    type === "refund.failed" ||
    type === "refund.created" ||
    type === "refund.updated"
  ) {
    const paymentId = data.payment_id || data.payment?.id;
    const rawStatus = String(data.status || "").toLowerCase();
    const isSucceeded =
      type === "refund.succeeded" ||
      rawStatus === "succeeded" ||
      rawStatus === "completed" ||
      rawStatus === "refunded";
    const isFailed =
      type === "refund.failed" ||
      rawStatus === "failed" ||
      rawStatus === "canceled" ||
      rawStatus === "cancelled";
    if (paymentId && (isSucceeded || isFailed)) {
      await recordWhopRefund(
        owner,
        paymentId,
        isSucceeded ? "succeeded" : "failed",
        data.id,
      );
    }
  }

  if (type.startsWith("dispute.") || type.startsWith("dispute_alert.")) {
    const paymentId = data.payment_id || data.payment?.id;
    if (paymentId) {
      await db`insert into audit_logs(org_id,actor,action,target,key)
        select o.id,'Whop',${type},${paymentId},${key}
        from payments p
        join auctions a on a.id=p.auction_id
        join slots s on s.id=a.slot_id
        join organizations o on o.id=s.org_id
        where p.intent=${paymentId} and o.external_id=${owner}
        on conflict do nothing`;
    }
  }

  await db`insert into webhook_events(id,type) values(${key},${type}) on conflict do nothing`;
  return Response.json({ received: true });
}
