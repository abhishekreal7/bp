import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  managedListing,
  redeemListingLink,
  requestListingLinkByEmail,
  listingEdits,
  updateManagedListing,
  founderUpdate,
  saveFounderUpdate,
  removeFounderUpdate,
} from "@/lib/listing-access";
import { badgeSnippet } from "@/lib/badge";
import { absolute } from "@/lib/archive";
import { Logo, CopyText } from "@/components/ui";
import { PlatePicker } from "@/components/plate-picker";
import { TechStackPicker } from "@/components/tech-stack-picker";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Manage your listing | Bidapest",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
const cookieName = "slotbid_listing";

async function openListing(data: FormData) {
  "use server";
  const session = await redeemListingLink(String(data.get("key") || ""));
  if (!session) redirect("/manage?status=expired");
  (await cookies()).set(cookieName, session, {
    httpOnly: true,
    secure: absolute("/").startsWith("https:"),
    sameSite: "lax",
    path: "/manage",
    maxAge: 30 * 86400,
  });
  redirect("/manage#founder-update");
}

async function sendManageLink(data: FormData) {
  "use server";
  const result = await requestListingLinkByEmail(
    String(data.get("email") || ""),
  );
  if (result.invalid) redirect("/manage?status=invalid-email");
  redirect("/manage?status=sent");
}

async function save(data: FormData) {
  "use server";
  const session = (await cookies()).get(cookieName)?.value || "";
  const edits = listingEdits.safeParse({
    tagline: data.get("tagline"),
    description: data.get("description"),
    hideRatings: data.get("hideRatings") === "on",
    plateStyle: data.get("plateStyle") || "classic",
    techStack: String(data.get("techStack") || ""),
  });
  if (!edits.success) redirect("/manage?status=invalid");
  if (!(await updateManagedListing(session, edits.data)))
    redirect("/manage?status=expired");
  redirect("/manage?status=saved");
}

async function publishUpdate(data: FormData) {
  "use server";
  const session = (await cookies()).get(cookieName)?.value || "";
  if (data.get("intent") === "remove") {
    if (!(await removeFounderUpdate(session)))
      redirect("/manage?status=expired");
    redirect("/manage?status=update-removed#founder-update");
  }
  const update = founderUpdate.safeParse({
    title: data.get("title"),
    body: data.get("body"),
  });
  if (!update.success) redirect("/manage?status=update-invalid#founder-update");
  if (!(await saveFounderUpdate(session, update.data)))
    redirect("/manage?status=expired");
  redirect("/manage?status=update-published#founder-update");
}

export default async function Manage({
  searchParams,
}: {
  searchParams: Promise<{ key?: string; status?: string }>;
}) {
  const { key, status } = await searchParams;
  const listing =
    key || status === "expired"
      ? undefined
      : await managedListing((await cookies()).get(cookieName)?.value || "");
  return (
    <main
      className="theme1 center"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <section className="panel pad stack" style={{ width: "min(92%, 540px)" }}>
        <Logo />
        <h1>Manage your listing</h1>
        {key ? (
          <form action={openListing} className="stack">
            <p>
              Open the private link from your payment email to edit your
              listing.
            </p>
            <input type="hidden" name="key" value={key} />
            <button className="btn primary">Open my listing</button>
          </form>
        ) : listing ? (
          <>
            <h2>{listing.name}</h2>
            <p>{listing.url}</p>
            <form action={save} className="stack">
              <label>
                Tagline
                <input
                  name="tagline"
                  required
                  maxLength={80}
                  defaultValue={listing.tagline || ""}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  maxLength={1600}
                  rows={4}
                  defaultValue={listing.description || ""}
                />
              </label>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  name="hideRatings"
                  defaultChecked={Boolean(listing.hide_ratings)}
                  style={{ width: "auto", margin: 0 }}
                />
                Hide ratings &amp; reviews on my product page and listings
              </label>
              <PlatePicker initial={listing.banner_style} />
              <TechStackPicker initial={listing.tech_stack} />
              {status === "saved" && <p role="status">Changes saved.</p>}
              {status === "invalid" && (
                <p role="alert">
                  Enter a single-line tagline of up to 80 characters and a
                  description of up to 1,600 characters.
                </p>
              )}
              <button className="btn primary">Save changes</button>
            </form>
            <h2>Website badge</h2>
            <CopyText
              value={badgeSnippet(
                absolute("/p/" + listing.product_slug),
                !listing.winner && Number(listing.held_ms) > 0,
                listing.early_backer,
              )}
            />
            <a href={"/p/" + listing.product_slug}>View public listing →</a>
            <form
              action={publishUpdate}
              className="stack archiveFields"
              id="founder-update"
            >
              <h2>Founder Newsletter</h2>
              <p>
                Share a launch, milestone, or product update. You can revise or
                remove this update after publishing.
              </p>
              <label>
                Title{" "}
                <input
                  name="title"
                  required
                  minLength={3}
                  maxLength={80}
                  defaultValue={listing.update_title || ""}
                />
              </label>
              <label>
                Update{" "}
                <textarea
                  name="body"
                  required
                  minLength={10}
                  maxLength={1200}
                  rows={5}
                  defaultValue={listing.update_body || ""}
                />
              </label>
              {status === "update-invalid" && (
                <p role="alert">
                  Enter a title of 3–80 characters and an update of 10–1,200
                  characters.
                </p>
              )}
              {status === "update-published" && (
                <p role="status">Update published.</p>
              )}
              {status === "update-removed" && (
                <p role="status">Update removed.</p>
              )}
              <div className="row wrap">
                <button className="btn primary" type="submit">
                  {listing.update_title ? "Save update" : "Publish update"}
                </button>
                {listing.update_title && (
                  <button
                    className="btn"
                    type="submit"
                    name="intent"
                    value="remove"
                    formNoValidate
                  >
                    Remove update
                  </button>
                )}
              </div>
              <a href="/founders">View Founder Newsletter →</a>
            </form>
          </>
        ) : (
          <div className="stack">
            <p>
              {status === "expired"
                ? "This link has expired, was already used, or the listing is no longer available."
                : "Use the private link in your Bidapest payment email, or request a fresh one below."}
            </p>
            <form action={sendManageLink} className="stack">
              <label>
                Email used at checkout
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  placeholder="you@yourstartup.com"
                  maxLength={254}
                />
              </label>
              {status === "invalid-email" && (
                <p role="alert">Enter a valid email address.</p>
              )}
              {status === "sent" && (
                <p role="status">
                  If there&apos;s a paid listing for that email, we just sent a
                  private manage link. Check your inbox (and spam folder).
                </p>
              )}
              <button className="btn primary" type="submit">
                Send me a new manage link
              </button>
            </form>
          </div>
        )}
      </section>
    </main>
  );
}
