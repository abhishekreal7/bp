import { ArrowRight, Check } from "lucide-react";
import { Archive } from "@/components/archive";
import { absolute } from "@/lib/archive";
import { listingMinimumCents, money, rankIncrement } from "@/lib/shared";

export const metadata = {
  title: "Pricing | Bidapest",
  description:
    "Simple one-time pricing for Bidapest SaaS launch profiles. Start from $1 USD with no recurring subscription.",
  alternates: { canonical: absolute("/pricing") },
};

const paidFeatures = [
  "Permanent public product profile page (/p/your-product)",
  "Ranked placement on the live Bidapest leaderboard",
  "Outbound website click tracking",
  "Custom banner preset & optional “Built with” tech stack card",
  "Founder update slot in the Founder Newsletter & Monday digest",
  "No recurring subscription — one-time payment only",
];

const freeFeatures = [
  "Community directory listing (ranks below paid listings)",
  "No bid amount shown",
  "Verified via our website badge or an X post",
];

export default function PricingPage() {
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Pricing</h1>
          <p>
            One-time pricing for Bidapest launch profiles. No recurring
            subscriptions or hidden fees.
          </p>
        </div>
        <a className="lbPrimary" href="/">
          View leaderboard <ArrowRight aria-hidden="true" />
        </a>
      </div>

      <section className="pricingGrid" aria-label="Plans">
        <article className="pricingCard pricingCardFeatured">
          <div className="pricingHead">
            <span className="pricingBadge">Most popular</span>
            <h2>Paid Launch Profile</h2>
            <p>Pay once from {money(listingMinimumCents)} USD. Higher bids rank higher.</p>
          </div>
          <div className="pricingAmount">
            <span className="pricingValue">From {money(listingMinimumCents)}</span>
            <span className="pricingNote">USD · one-time</span>
          </div>
          <ul className="pricingList">
            {paidFeatures.map((item) => (
              <li key={item}>
                <Check size={16} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <a className="lbPrimary pricingCta" href="/">
            Claim a spot <ArrowRight aria-hidden="true" />
          </a>
        </article>

        <article className="pricingCard">
          <div className="pricingHead">
            <span className="pricingBadge pricingBadgeMuted">Community</span>
            <h2>Free Badge Listing</h2>
            <p>Place our badge on your homepage or share on X to get listed free.</p>
          </div>
          <div className="pricingAmount">
            <span className="pricingValue">$0</span>
            <span className="pricingNote">Forever · no card required</span>
          </div>
          <ul className="pricingList">
            {freeFeatures.map((item) => (
              <li key={item}>
                <Check size={16} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <a className="lbSecondary pricingCta" href="/badges">
            Get website badge <ArrowRight aria-hidden="true" />
          </a>
        </article>
      </section>

      <section className="aboutProduct">
        <h2>How bidding works</h2>
        <p>
          Paid placements start at {money(listingMinimumCents)} USD. To move
          ahead of an existing listing, bid at least {money(rankIncrement)} USD
          more than it. Older listings win ties. Applicable taxes, if any, are
          calculated at checkout.
        </p>
        <p>
          Being outbid never deletes your product — you keep your permanent
          profile page and directory link. See our{" "}
          <a href="/refunds" className="underline">
            Refund policy
          </a>
          ,{" "}
          <a href="/terms" className="underline">
            Listing terms
          </a>
          ,{" "}
          <a href="/privacy" className="underline">
            Privacy policy
          </a>
          , and{" "}
          <a href="/contact" className="underline">
            Contact page
          </a>{" "}
          for full details.
        </p>
      </section>
    </Archive>
  );
}
