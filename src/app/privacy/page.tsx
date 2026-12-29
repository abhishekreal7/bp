import { Archive } from "@/components/archive";
import { absolute } from "@/lib/archive";

export const metadata = {
  title: "Privacy policy | Bidapest",
  description:
    "How Bidapest collects, uses, and protects your listing and contact information.",
  alternates: { canonical: absolute("/privacy") },
};

export default function PrivacyPage() {
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Privacy policy</h1>
          <p>Last updated December 29, 2026.</p>
        </div>
      </div>

      <section className="aboutProduct">
        <h2>What we collect</h2>
        <p>
          When you submit a product listing, we store the public details you
          provide: product name, website URL, tagline, category, description,
          and logo. For free badge listings, we also store the proof link used
          to verify your listing.
        </p>
        <p>
          If you subscribe to the Weekly Digest or submit a contact email for a
          listing, we store that email address solely to send confirmations,
          requested updates, and the Monday digest. You can unsubscribe at any
          time using the link in any digest email.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>Payments and third-party services</h2>
        <p>
          Paid bids and checkout are processed by Whop, our payment processor.
          Bidapest never sees or stores your full card number or banking
          credentials.
        </p>
        <p>
          We use Cloudflare Turnstile to protect public forms from automated
          abuse, Cloudflare Workers for hosting and edge rate limiting, Upstash
          Redis for temporary rate-limit counters where configured, and Supabase
          (PostgreSQL) for application data.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>Click counts and logs</h2>
        <p>
          We record aggregate outbound click counts on listed products so
          founders can see visits referred from Bidapest. We also use Microsoft
          Clarity on public pages (excluding private management, dashboard, and
          receipt pages) for basic usage heatmaps and session replays to improve
          the site. We do not sell personal information or run third-party
          ad-tracking profiles.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>Your choices and deletion requests</h2>
        <p>
          You may request access to, correction of, or deletion of your personal
          email or listing data by emailing{" "}
          <a href="mailto:support@bidapest.lol" className="underline">
            support@bidapest.lol
          </a>
          . Please also review our{" "}
          <a href="/terms" className="underline">
            Listing terms
          </a>{" "}
          (including{" "}
          <a href="/terms#refunds" className="underline">
            refunds
          </a>
          ).
        </p>
      </section>
    </Archive>
  );
}
