import "@fontsource-variable/inter/standard.css";
import { ArrowRight, Check } from "lucide-react";
import { Archive } from "@/components/archive";
import { absolute } from "@/lib/archive";
import { listingMinimumCents, money, rankIncrement } from "@/lib/shared";

export const metadata = {
  title: "Pricing | Bidapest",
  description:
    "Simple one-time pricing to engrave your product on a permanent Bidapest silver plaque. From $1 USD, no recurring subscription.",
  alternates: { canonical: absolute("/pricing") },
};

const paidFeatures = [
  "Permanent product listing on an engraved silver plate",
  "Choose from 8 engraved corner border designs",
  "Top four take the stage on the live leaderboard",
  "Outbound click tracking & Founder Newsletter updates",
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
        <div className="pricingIntro">
          <h1>Pricing</h1>
          <p>Engrave your product once on a permanent silver plaque. No subscriptions or hidden fees.</p>
        </div>

        <section className="pricingGrid" aria-label="Plans">
          <article className="pricingCard pricingCardFeatured">
            <div className="pricingTop">
              <span className="pricingLabel pricingLabelBlue">Silver plaque</span>
              <div className="pricingPrice">
                <span className="pricingValue">{money(listingMinimumCents)}+</span>
                <span className="pricingUnit">USD · one-time</span>
              </div>
              <p className="pricingSub">
                Top four take the stage. Being outbid never deletes your
                engraved plaque or product page.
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
              Claim your plaque <ArrowRight size={15} aria-hidden="true" />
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
          <a href="/terms#refunds">Terms &amp; refunds</a>,{" "}
          <a href="/privacy">Privacy</a>, and <a href="/contact">Contact</a>.
        </p>
      </div>
    </Archive>
  );
}
