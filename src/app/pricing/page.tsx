import "@fontsource-variable/inter/standard.css";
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
  "Permanent product page & directory link",
  "Ranked on the live leaderboard (8 engraved #5+ silver plates)",
  "Outbound click tracking & optional tech stack card",
  "Included in Founder Newsletter & Monday digest",
];

const freeFeatures = [
  "Community directory listing (below paid)",
  "No bid amount shown",
  "Verified via website badge or X post",
];

export default function PricingPage() {
  return (
    <Archive>
      <div className="pricingShell">
        <header className="pricingIntro">
          <h1>Pricing</h1>
          <p>Simple one-time payment. No subscriptions or hidden fees.</p>
        </header>

        <section className="pricingGrid" aria-label="Plans">
          <article className="pricingCard pricingCardFeatured">
            <div className="pricingTop">
              <span className="pricingLabel pricingLabelBlue">Paid listing</span>
              <div className="pricingPrice">
                <span className="pricingValue">{money(listingMinimumCents)}+</span>
                <span className="pricingUnit">USD · one-time</span>
              </div>
              <p className="pricingSub">
                Bid higher to climb the leaderboard. Being outbid never removes
                your page.
              </p>
            </div>
            <ul className="pricingList">
              {paidFeatures.map((item) => (
                <li key={item}>
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a className="lbPrimary pricingBtn" href="/">
              Claim a spot <ArrowRight size={15} aria-hidden="true" />
            </a>
          </article>

          <article className="pricingCard">
            <div className="pricingTop">
              <span className="pricingLabel">Free with badge</span>
              <div className="pricingPrice">
                <span className="pricingValue">$0</span>
                <span className="pricingUnit">forever</span>
              </div>
              <p className="pricingSub">
                Add our badge to your homepage or share on X to get listed free.
              </p>
            </div>
            <ul className="pricingList">
              {freeFeatures.map((item) => (
                <li key={item}>
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <a className="lbSecondary pricingBtn" href="/badges">
              Get website badge <ArrowRight size={15} aria-hidden="true" />
            </a>
          </article>
        </section>

        <p className="pricingFootnote">
          Paid spots start at {money(listingMinimumCents)} USD. Bid at least{" "}
          {money(rankIncrement)} USD more to move ahead; older listings win
          ties. Taxes, if any, are calculated at checkout. See our{" "}
          <a href="/refunds">Refund policy</a>, <a href="/terms">Terms</a>,{" "}
          <a href="/privacy">Privacy</a>, and <a href="/contact">Contact</a>.
        </p>
      </div>
    </Archive>
  );
}
