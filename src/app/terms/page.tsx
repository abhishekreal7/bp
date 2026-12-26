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
      <section className="aboutProduct">
        <h2>Removal and refunds</h2>
        <p>
          Bidapest may hide or remove a listing, suspend its access, or block its
          destination if it violates these rules. Bidapest may issue a refund
          through the original payment processor. Hiding a listing does not
          automatically
          initiate a refund. This policy does not limit applicable consumer
          rights.
        </p>
      </section>
      <section className="aboutProduct">
        <h2>Paid placement</h2>
        <p>
          Confirmed bids determine leaderboard rank. The spotlight belongs to
          the highest paid eligible bid and can change whenever another product
          outbids it. Being outbid does not trigger a refund.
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
          </a>
          ,{" "}
          <a href="/refunds" className="underline">
            Refund policy
          </a>
          , and{" "}
          <a href="/contact" className="underline">
            Contact page
          </a>
          .
        </p>
      </section>
    </Archive>
  );
}
