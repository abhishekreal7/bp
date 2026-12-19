import { Archive } from "@/components/archive";
import { NewsletterSignup } from "@/components/newsletter";
import { archivedDigests } from "@/lib/newsletter";
import { directory } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Weekly Digest | Bidapest",
  description:
    "Browse Bidapest's Monday digest of new #1s and paid SaaS listings.",
};

export default async function DigestPage() {
  const [issues, published] = await Promise.all([
    archivedDigests(),
    directory(),
  ]);
  const visible = new Set(published.map((product) => product.slug));
  return (
    <Archive page="digest">
      <div className="lbIntro">
        <div>
          <h1>Weekly Digest</h1>
          <p>New #1s and paid listings from Bidapest, every Monday.</p>
        </div>
      </div>
      <div className="lbPublicationLayout">
        <section aria-label="Past issues" className="lbPublicationFeed">
          {issues.length ? (
            issues.map((issue) => {
              const entries = issue.entries.filter((entry) =>
                visible.has(entry.slug),
              );
              return (
                <article
                  className="lbPublicationCard"
                  key={issue.monday.toISOString()}
                >
                  <time dateTime={issue.monday.toISOString()}>
                    {issue.monday.toLocaleDateString("en-US", {
                      dateStyle: "long",
                      timeZone: "UTC",
                    })}
                  </time>
                  <h2>{issue.subject}</h2>
                  {entries.length ? (
                    <ul>
                      {entries.map((entry) => (
                        <li key={entry.slug}>
                          <a href={"/p/" + entry.slug}>{entry.name}</a>
                          {entry.top && (
                            <span className="categoryBadge">New #1</span>
                          )}
                          {entry.tagline && <p>{entry.tagline}</p>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Listings in this issue are no longer available.</p>
                  )}
                </article>
              );
            })
          ) : (
            <div className="lbPublicationCard">
              <h2>The first issue is on its way</h2>
              <p>Past issues will appear here as they’re published.</p>
            </div>
          )}
        </section>
        <NewsletterSignup />
      </div>
    </Archive>
  );
}
