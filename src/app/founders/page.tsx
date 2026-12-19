import { ArrowRight } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { founderUpdates } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Founder Newsletter | Bidapest",
  description: "Read product updates from founders listed on Bidapest.",
};

export default async function FoundersPage() {
  const updates = await founderUpdates();
  return (
    <Archive page="founders">
      <div className="lbIntro">
        <div>
          <h1>Founder Newsletter</h1>
          <p>
            Launches, milestones, and product updates in founders’ own words.
          </p>
        </div>
        <a className="lbSecondary" href="/manage#founder-update">
          Publish an update <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <section aria-label="Founder updates" className="lbPublicationFeed">
        {updates.length ? (
          updates.map((update) => (
            <article
              className="lbPublicationCard"
              key={update.slug}
              id={"update-" + update.slug}
            >
              <div className="lbFounderByline">
                <span className="lbMark">
                  <Avatar product={update} />
                </span>
                <a href={"/p/" + update.slug}>{update.name}</a>
                <time dateTime={update.updated_at.toISOString()}>
                  {update.updated_at.toLocaleDateString("en-US", {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })}
                </time>
              </div>
              <h2>{update.title}</h2>
              <p className="lbFounderText">{update.body}</p>
            </article>
          ))
        ) : (
          <div className="lbPublicationCard">
            <h2>No founder updates yet</h2>
            <p>
              Listed founders can use the private link in their payment email to
              publish their first update.
            </p>
          </div>
        )}
      </section>
    </Archive>
  );
}
