import { verifyCheckout } from "@/lib/auction-engine/checkout";
import { base, db } from "@/lib/db";
import { z } from "zod";
export async function GET(r: Request) {
  const params = new URL(r.url).searchParams;
  const cancel = params.get("cancel");
  if (cancel && z.uuid().safeParse(cancel).success) {
    const [c] =
      await db`select c.session,a.slot_id,a.ends_at from spotlight_checkouts c join auctions a on a.id=c.auction_id where c.cancel_token=${cancel}`;
    if (c) {
      const result = await verifyCheckout(c.session, cancel);
      if (result.token)
        return Response.redirect(base() + "/receipt/" + result.token, 303);
      if (c.ends_at)
        return Response.redirect(base() + "/slot/" + c.slot_id, 303);
    }
  }
  return Response.redirect(base() + "/", 303);
}
