import { db } from "@/lib/db";
import { money } from "@/lib/shared";
import { notFound, redirect } from "next/navigation";
import {
  checkoutFounderUpdate,
  founderCheckoutCookie,
  founderUpdate,
  publishCheckoutFounderUpdate,
  requestListingLink,
} from "@/lib/listing-access";
import { cookies } from "next/headers";
import { z } from "zod";
import { IndexingStatus } from "@/components/indexing-status";
import { indexNowKey } from "@/lib/indexnow";
export const metadata = { robots: { index: false }, referrer: "no-referrer" };
async function sendListingLink(data: FormData) {
  "use server";
  const token = z.uuid().parse(data.get("receipt"));
  await requestListingLink(token);
  redirect("/receipt/" + token + "?manage=requested");
}
async function publishUpdate(token: string, data: FormData) {
  "use server";
  const update = founderUpdate.safeParse({
    title: data.get("title"),
    body: data.get("body"),
  });
  const receipt = "/receipt/" + token;
  if (!update.success) redirect(receipt + "?update=invalid#founder-update");
  const claim = (await cookies()).get(founderCheckoutCookie)?.value || "";
  const slug = await publishCheckoutFounderUpdate(token, claim, update.data);
  if (!slug) redirect(receipt + "?update=expired#founder-update");
  redirect("/founders#update-" + encodeURIComponent(slug));
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ manage?: string; update?: string }>;
}) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const [b] =
    await db`select b.*,s.id slot,s.showcase,s.name placement,a.status,p.state,o.sandbox from bids b join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id join organizations o on s.org_id=o.id left join payments p on p.bid_id=b.id where token=${token}`;
  if (!b) notFound();
  const status = await searchParams;
  const paidShowcase =
    b.showcase && b.review === "approved" && b.state === "succeeded";
  const composer = paidShowcase
    ? await checkoutFounderUpdate(
        token,
        (await cookies()).get(founderCheckoutCookie)?.value || "",
      )
    : undefined;
  const [publication] =
    b.review === "approved" && b.state === "succeeded"
      ? await db`
    select l.digested_at,j.payload->>'accepted' as accepted
    from listing_publications l
    join outbox j on j.kind='indexnow.publish' and j.payload->>'bid'=l.bid_id::text
    where l.bid_id=${b.id}`
      : [];
  const [offer] =
    await db`select payload->>'url' url,created_at+interval '30 minutes' deadline from spotlight_checkouts where auction_id=${b.auction_id} and key=${b.key} and state='open' and payload->>'kind'='winner' and created_at>now()-interval '30 minutes'`;
  return (
    <main className="center theme1">
      <div className="panel pad stack">
        <small>
          {b.sandbox
            ? "Sandbox · No charge"
            : b.state?.replaceAll("_", " ") ||
              (offer ? "Payment due · Dodo Payments" : "No payment due")}
        </small>
        <h1>
          {b.showcase
            ? "Leaderboard receipt"
            : b.winner
              ? "Winner receipt"
              : "Bid confirmation"}
        </h1>
        <h2>{b.placement}</h2>
        <strong>{money(b.cents)} USD</strong>
        <p>
          {b.name} · {b.email}
        </p>
        <p>
          {b.created_at.toISOString()} · {b.review}
        </p>
        <code>{b.id}</code>
        {publication && (
          <IndexingStatus
            slug={b.product_slug}
            submitted={publication.accepted === "true"}
            pending={!!indexNowKey() && publication.accepted == null}
            digest={!publication.digested_at}
          />
        )}
        {offer && (
          <>
            <p>
              Pay by {offer.deadline.toUTCString()} to confirm your placement.
              Applicable taxes appear at checkout.
            </p>
            <a className="btn primary" href={offer.url} rel="noreferrer">
              Pay with Dodo Payments
            </a>
          </>
        )}
        {b.review === "failed" && (
          <p>
            The payment window has closed. The offer has passed to the next
            bidder.
          </p>
        )}
        {paidShowcase && (
          <section id="founder-update" className="stack">
            <h2>Write a founder update</h2>
            <p>Share your launch or product story in the Founder Newsletter.</p>
            {status.update === "expired" && (
              <p role="alert">Use your private listing link to publish.</p>
            )}
            {composer && (
              <form action={publishUpdate.bind(null, token)} className="stack">
                <label>
                  Title
                  <input
                    name="title"
                    required
                    minLength={3}
                    maxLength={80}
                    defaultValue={composer.title ?? ""}
                  />
                </label>
                <label>
                  Your update
                  <textarea
                    name="body"
                    required
                    minLength={10}
                    maxLength={1200}
                    rows={5}
                    defaultValue={composer.body ?? ""}
                  />
                </label>
                {status.update === "invalid" && (
                  <p role="alert">
                    Enter a title of 3–80 characters and an update of 10–1,200
                    characters.
                  </p>
                )}
                <button className="btn primary">
                  {composer.title ? "Save update" : "Publish to Founder Newsletter"}
                </button>
              </form>
            )}
          </section>
        )}
        {paidShowcase &&
          (status.manage === "requested" ? (
            <p role="status">
              Check your payment email for a listing link. Only one link can be
              requested every ten minutes.
            </p>
          ) : (
            <form action={sendListingLink}>
              <input type="hidden" name="receipt" value={token} />
              <button className="btn">Email my private listing link</button>
            </form>
          ))}
        <a className="btn primary" href={b.showcase ? "/" : "/slot/" + b.slot}>
          {b.showcase
            ? "View leaderboard"
            : b.status === "active"
              ? "Bid again"
              : "View placement"}
        </a>
      </div>
    </main>
  );
}
