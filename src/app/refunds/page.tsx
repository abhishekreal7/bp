import { Archive } from "@/components/archive";
import { absolute } from "@/lib/archive";

export const metadata = {
  title: "Refund policy | Bidapest",
  description:
    "Refund and cancellation policy for paid Bidapest leaderboard listings.",
  alternates: { canonical: absolute("/refunds") },
};

export default function RefundsPage() {
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Refund &amp; cancellation policy</h1>
          <p>Last updated December 27, 2026.</p>
        </div>
      </div>

      <section className="aboutProduct">
        <h2>One-time bids — no recurring subscription</h2>
        <p>
          Paid placements on Bidapest are one-time bids processed through our
          payment processor (Whop). There is no recurring subscription to cancel
          and you will never be automatically rebilled.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>When refunds apply</h2>
        <p>
          Once a paid listing is published live, all bids are final and
          non-refundable. Refunds are only issued if you were charged for a
          listing that failed to publish, experienced a duplicate charge, or
          had a verified billing error — contact{" "}
          <a href="mailto:support@bidapest.lol" className="underline">
            support@bidapest.lol
          </a>{" "}
          within 7 days of payment with your receipt ID and product URL.
          Approved refunds are issued back to the original payment method
          through our payment processor.
        </p>
        <p>
          If a paid bid cannot claim the spotlight due to a conflict during
          checkout, a refund is automatically requested.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>Outbid listings and moderation</h2>
        <p>
          Leaderboard rank changes whenever another eligible product places a
          higher bid. Being outbid does not trigger a refund — your product
          keeps its permanent directory entry and public product page.
        </p>
        <p>
          If Bidapest hides or removes a listing for violating our{" "}
          <a href="/terms" className="underline">
            Listing terms
          </a>{" "}
          (for example, spam, scams, malware, or prohibited content), refunds
          are reviewed case by case. Nothing in this policy limits your
          statutory consumer rights.
        </p>
      </section>
    </Archive>
  );
}
