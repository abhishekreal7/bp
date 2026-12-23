import { Archive } from "@/components/archive";
import { absolute } from "@/lib/archive";

export const metadata = {
  title: "Contact | Bidapest",
  description:
    "Get in touch with Bidapest for billing, refunds, listing updates, or general support.",
  alternates: { canonical: absolute("/contact") },
};

export default function ContactPage() {
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Contact Bidapest</h1>
          <p>Support for listings, billing, refunds, and moderation.</p>
        </div>
      </div>

      <section className="aboutProduct">
        <h2>Email support</h2>
        <p>
          Reach us directly at{" "}
          <a href="mailto:support@bidapest.lol" className="underline">
            support@bidapest.lol
          </a>
          . We typically reply within 1–2 business days.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>What to include for faster help</h2>
        <p>
          For billing, checkout, or refund questions, please include your Dodo
          Payments receipt ID (or the email used at checkout) and your product
          URL. For listing edits or removals, include the link to your product
          page on Bidapest.
        </p>
      </section>

      <section className="aboutProduct">
        <h2>Policies</h2>
        <p>
          <a href="/terms" className="underline">
            Listing terms
          </a>{" "}
          ·{" "}
          <a href="/privacy" className="underline">
            Privacy policy
          </a>{" "}
          ·{" "}
          <a href="/refunds" className="underline">
            Refund policy
          </a>{" "}
          ·{" "}
          <a href="/badges" className="underline">
            Free badge listings
          </a>
        </p>
      </section>
    </Archive>
  );
}
