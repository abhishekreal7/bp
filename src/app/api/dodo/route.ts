import { dodo, merchant } from "@/lib/dodo";
import { verifyCheckout } from "@/lib/auction-engine/checkout";
import { recordRefund } from "@/lib/settlement";
import { db } from "@/lib/db";
import { showcaseOwner } from "@/lib/showcase-owner";
export async function POST(r: Request) {
  const owner =
    new URL(r.url).searchParams.get("publisher") || showcaseOwner();
  if (!owner || !merchant(owner))
    return new Response("Unknown merchant", { status: 404 });
  const id = r.headers.get("webhook-id");
  if (!id) return new Response("Missing webhook ID", { status: 400 });
  let event;
  try {
    event = dodo(owner).webhooks.unwrap(await r.text(), {
      headers: Object.fromEntries(r.headers),
    });
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  const key =
    owner === showcaseOwner()
      ? "dodo:" + id
      : "dodo:" + owner + ":" + id;
  if ((await db`select 1 from webhook_events where id=${key}`).length)
    return Response.json({ received: true });
  // Mutations also deduplicate under the auction lock in case deliveries race.
  if (
    event.type === "payment.succeeded" ||
    event.type === "payment.failed" ||
    event.type === "payment.cancelled"
  ) {
    if (
      ["spotlight", "winner", "buy_now"].includes(
        String(event.data.metadata?.kind || ""),
      )
    ) {
      const session = event.data.checkout_session_id;
      if (!session)
        return new Response("Missing checkout session", { status: 422 });
      // A merchant can send events for other brands to the same webhook.
      const [known] = await db`select 1 from spotlight_checkouts where session=${session}`;
      if (known)
        await verifyCheckout(
          session,
          undefined,
          event.type === "payment.succeeded" ? event.data.payment_id : undefined,
          owner,
        );
    }
  }
  if (event.type === "refund.succeeded" || event.type === "refund.failed") {
    const [known] = await db`select 1 from payments where intent=${event.data.payment_id}`;
    if (known) await recordRefund(owner, event.data.refund_id);
  }
  if (event.type.startsWith("dispute.")) {
    const payment = (event.data as { payment_id?: string }).payment_id;
    if (payment)
      await db`insert into audit_logs(org_id,actor,action,target,key) select o.id,'Dodo',${event.type},${payment},${key} from payments p join auctions a on a.id=p.auction_id join slots s on s.id=a.slot_id join organizations o on o.id=s.org_id where p.intent=${payment} and o.external_id=${owner} on conflict do nothing`;
  }
  await db`insert into webhook_events(id,type) values(${key},${event.type}) on conflict do nothing`;
  return Response.json({ received: true });
}
