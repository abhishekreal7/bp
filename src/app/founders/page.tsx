import { ArrowRight, Newspaper } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { EditorialCover } from "@/components/editorial-cover";
import { founderUpdates, absolute } from "@/lib/archive";
import { editorialPosts } from "@/lib/editorial";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Founder Newsletter | Bidapest",
  description: "Read founder updates and practical launch notes from Bidapest.",
  alternates: { canonical: absolute("/founders") },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function FoundersPage() {
  const updates = await founderUpdates();
  const [featured, ...rest] = editorialPosts;

  return (
    <Archive page="founders">
      <div className="lbIntro lbFounderIntro">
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

        <section aria-label="From Bidapest" className="editorialGrid">
          {featured && (
            <article
              className="editorialCard editorialCardFeatured"
              key={featured.slug}
              id={featured.slug}
            >
              <a
                className="editorialCoverLink"
                href={"/founders/" + featured.slug}
                aria-label={featured.title}
              >
                <EditorialCover post={featured} large />
              </a>
              <div className="editorialCardBody">
                <a
                  className="editorialTitleLink"
                  href={"/founders/" + featured.slug}
                >
                  <h2>{featured.title}</h2>
                </a>
                <p className="editorialExcerpt">{featured.body}</p>
                <div className="editorialMeta">
                  <span className="editorialAuthor">
                    <Newspaper size={14} aria-hidden="true" />
                    Bidapest editorial
                  </span>
                  <time dateTime={featured.date}>
                    {formatDate(featured.date)}
                  </time>
                </div>
              </div>
            </article>
          )}

          {rest.map((post) => (
            <article className="editorialCard" key={post.slug} id={post.slug}>
              <a
                className="editorialCoverLink"
                href={"/founders/" + post.slug}
                aria-label={post.title}
              >
                <EditorialCover post={post} />
              </a>
              <div className="editorialCardBody">
                <a
                  className="editorialTitleLink"
                  href={"/founders/" + post.slug}
                >
                  <h2>{post.title}</h2>
                </a>
                <p className="editorialExcerpt">{post.body}</p>
                <div className="editorialMeta">
                  <span className="editorialAuthor">
                    <Newspaper size={14} aria-hidden="true" />
                    Bidapest editorial
                  </span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </Archive>
  );
}
