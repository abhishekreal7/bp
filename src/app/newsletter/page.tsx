import { redirect } from "next/navigation";
import { Archive } from "@/components/archive";
import { confirmNewsletter, unsubscribeNewsletter } from "@/lib/newsletter";

export const metadata = {
  title: "Bidapest newsletter",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function submit(data: FormData) {
  "use server";
  const token = String(data.get("token") ?? "");
  const unsubscribe = data.get("mode") === "unsubscribe";
  const ok = unsubscribe
    ? await unsubscribeNewsletter(token)
    : await confirmNewsletter(token);
  redirect(
    "/newsletter?status=" +
      (ok ? (unsubscribe ? "unsubscribed" : "subscribed") : "invalid"),
  );
}

export default async function NewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{
    confirm?: string;
    unsubscribe?: string;
    status?: string;
  }>;
}) {
  const { confirm, unsubscribe, status } = await searchParams;
  return (
    <Archive>
      <div className="lbIntro">
        <h1>Bidapest Monday Digest</h1>
      </div>
      <section className="aboutProduct">
        {status ? (
          <p role="status">
            {status === "subscribed"
              ? "You’re subscribed. Look out for the next Monday issue."
              : status === "unsubscribed"
                ? "You’ve unsubscribed."
                : "This link is invalid, expired, or already used."}
          </p>
        ) : confirm || unsubscribe ? (
          <form action={submit} className="stack">
            <input type="hidden" name="token" value={unsubscribe || confirm} />
            <input
              type="hidden"
              name="mode"
              value={unsubscribe ? "unsubscribe" : "confirm"}
            />
            <button className="btn primary" type="submit">
              {unsubscribe
                ? "Unsubscribe from the digest"
                : "Confirm subscription"}
            </button>
          </form>
        ) : (
          <a href="/digest" className="lbBlue">
            View the Weekly Digest →
          </a>
        )}
      </section>
    </Archive>
  );
}
