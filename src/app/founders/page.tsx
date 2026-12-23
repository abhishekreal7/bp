import { ArrowRight, Newspaper } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { founderUpdates } from "@/lib/archive";
import { editorialPosts as founderEditorialPosts } from "@/lib/editorial";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Founder Newsletter | Bidapest",
  description: "Read founder updates and practical launch notes from Bidapest.",
};

const editorialPosts = founderEditorialPosts;

export default async function FoundersPage() {
  const updates = await founderUpdates();
  return (
    <Archive page="founders">
      <div className="lbIntro">
        <div>
          <h1>Founder Newsletter</h1>
          <p>Launches, milestones, and practical notes for founders.</p>
        </div>
        <a className="lbSecondary" href="/manage#founder-update">
          Publish an update <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <div className="lbPublicationFeed">
        {updates.length > 0 && (
          <section aria-label="Founder updates" className="lbPublicationFeed">
            {updates.map((update) => (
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
            ))}
          </section>
        )}
        <section aria-label="From Bidapest" className="lbPublicationFeed">
          {editorialPosts.map((post) => (
            <article
              className="lbPublicationCard"
              key={post.slug}
              id={post.slug}
            >
              <div className="lbFounderByline">
                <Newspaper size={16} aria-hidden="true" />
                <span>Bidapest editorial</span>
              </div>
              <h2>{post.title}</h2>
              <p className="lbFounderText">{post.body}</p>
              <div className="lbEditorialLinks">
                <a href={"/founders/" + post.slug}>Read more <ArrowRight size={15} aria-hidden="true" /></a>
                {post.link && (
                  <a href={post.link.href} rel={post.link.rel}>
                    {post.link.label}
                  </a>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </Archive>
  );
}
