import { Archive } from "@/components/archive";

export const metadata = { title: "Listing terms | Bidapest" };

export default function Terms() {
  return (
    <Archive>
      <div className="lbIntro">
        <h1>Listing terms</h1>
      </div>
      <section className="aboutProduct">
        <h2>What you can list</h2>
        <p>
          Submit a product or website you have permission to promote. Listings
          and their destinations must accurately describe the product and be
          suitable for a general audience.
        </p>
        <p>
          Spam, gambling and casino links, crypto scams, phishing, malware,
          deceptive redirects, impersonation, and sexually explicit content are
          prohibited. These rules also apply to logos and later edits.
        </p>
      </section>
      <section className="aboutProduct" id="refunds">
        <h2>Removal, refunds, and cancellations</h2>
        <p>
          Paid placements on Bidapest are one-time bids processed through our
          payment processor (Whop). There is no recurring subscription to cancel
          and you will never be automatically rebilled.
        </p>
        <p>
          Once a paid listing is published live, all bids are final and
          non-refundable. Refunds are only issued if you were charged for a
          listing that failed to publish, experienced a duplicate charge, or had
          a verified billing error — contact{" "}
          <a href="mailto:support@bidapest.lol" className="underline">
            support@bidapest.lol
          </a>{" "}
          within 7 days of payment with your receipt ID and product URL.
          Approved refunds are issued back to the original payment method
          through our payment processor. If a paid bid cannot claim the
          spotlight due to a conflict during checkout, a refund is automatically
          requested.
        </p>
        <p>
          Bidapest may hide or remove a listing, suspend its access, or block its
          destination if it violates these rules. Hiding a listing does not
          automatically initiate a refund; moderation cases are reviewed case by
          case. Nothing in this policy limits applicable statutory consumer
          rights.
        </p>
      </section>
      <section className="aboutProduct">
        <h2>Paid placement</h2>
        <p>
          Confirmed bids determine leaderboard rank. The spotlight belongs to
          the highest paid eligible bid and can change whenever another product
          outbids it. Being outbid does not trigger a refund — your product
          keeps its permanent directory entry and public product page.
        </p>
        <p>
          Paid listings give your product visibility on the leaderboard and a
          public product page with tracked website visits. Paid links are
          marked as sponsored. Search engines decide whether to index pages
          and how to treat links.
        </p>
        <p>
          See also our{" "}
          <a href="/privacy" className="underline">
            Privacy policy
          </a>{" "}
          and{" "}
          <a href="/contact" className="underline">
            Contact page
          </a>
          .
        </p>
      </section>
    </Archive>
  );
}
