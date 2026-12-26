import { verifyCheckout } from "@/lib/auction-engine/checkout";
import { z } from "zod";
import { base, db } from "@/lib/db";
import { NextResponse } from "next/server";
import { founderCheckoutCookie } from "@/lib/listing-access";
export async function GET(r: Request) {
  const token = new URL(r.url).searchParams.get("claim");
  if (!token || !z.uuid().safeParse(token).success)
    return Response.redirect(base() + "/", 303);
  const [row] =
    await db`select c.session,a.slot_id,a.ends_at from spotlight_checkouts c join auctions a on a.id=c.auction_id where c.cancel_token=${token}`;
  const session = row?.session;
  if (session) {
    const back = base() + (row.ends_at ? "/slot/" + row.slot_id : "/");
    try {
      const result = await verifyCheckout(session);
      if (result.expired)
        return Response.redirect(back + "?checkout=expired", 303);
      if (result.refunded)
        return Response.redirect(back + "?checkout=refund", 303);
      if (result.token) {
        const receipt = new URL("/receipt/" + result.token, base());
        const response = NextResponse.redirect(receipt, 303);
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        if (!row.ends_at) {
          response.cookies.set(founderCheckoutCookie, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: receipt.protocol === "https:",
            path: receipt.pathname,
            maxAge: 60 * 60,
          });
        }
        return response;
      }
    } catch (e) {
      console.error("Checkout reconciliation failed", e);
    }
  }
  return new Response(
    '<!doctype html><html><head><title>Confirming payment · Bidapest</title><meta http-equiv="refresh" content="6"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#0b0c0f;color:#f4f5fa;font:16px system-ui;text-align:center;padding:15vh 5vw"><h1>Confirming your payment</h1><p>Waiting for payment confirmation. This page will refresh automatically.</p><p>Please avoid paying twice. Check your email for a receipt.</p><a href="/" style="color:#82a5ff">Return to the spotlight</a></body></html>',
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    },
  );
}
