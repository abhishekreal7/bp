import { headers } from "next/headers";
import { Archive } from "@/components/archive";
import { NewsletterSignup } from "@/components/newsletter";
import { archivedDigests } from "@/lib/newsletter";
import { directory } from "@/lib/archive";
import { directorySpotlights, featuredSites } from "@/lib/featured";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Weekly Digest | Bidapest",
  description:
    "Browse Bidapest's Monday digest of new #1s and paid SaaS listings.",
};

type PreviewIssue = {
  monday: Date;
  subject: string;
  entries: {
    slug: string;
    name: string;
    tagline: string;
    top: boolean;
    url: string;
  }[];
};

const previewIssues: PreviewIssue[] = [
  {
    monday: new Date("2026-12-21T00:00:00Z"),
    subject: "Monday Digest: BuyerWatch holds #1 + 2 new listings",
    entries: [
      {
        slug: "buyerwatch",
        name: featuredSites[0].name,
        tagline: featuredSites[0].tagline,
        top: true,
        url: featuredSites[0].url,
      },
      {
        slug: "soluto",
        name: directorySpotlights[1].name,
        tagline: directorySpotlights[1].tagline,
        top: false,
        url: directorySpotlights[1].url,
      },
      {
        slug: "deadtechguy",
        name: directorySpotlights[2].name,
        tagline: directorySpotlights[2].tagline,
        top: false,
        url: directorySpotlights[2].url,
      },
    ],
  },
  {
    monday: new Date("2026-12-14T00:00:00Z"),
    subject: "Monday Digest: iKerala joins the Bidapest board",
    entries: [
      {
        slug: "ikerala",
        name: directorySpotlights[0].name,
        tagline: directorySpotlights[0].tagline,
        top: true,
        url: directorySpotlights[0].url,
      },
      {
        slug: "buyerwatch",
        name: featuredSites[0].name,
        tagline: featuredSites[0].tagline,
        top: false,
        url: featuredSites[0].url,
      },
    ],
  },
];

export default async function DigestPage() {
  const [issues, published] = await Promise.all([
    archivedDigests(),
    directory(),
  ]);
  const showLocalPreview =
    process.env.NODE_ENV === "development" &&
    issues.length === 0 &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(
      (await headers()).get("host") ?? "",
    );
  const visible = new Set(published.map((product) => product.slug));
  return (
    <Archive page="digest">
      <div className="lbIntro">
        <div>
          <h1>Weekly Digest</h1>
          <p>New #1s and paid listings from Bidapest, every Monday.</p>
        </div>
        {showLocalPreview && (
          <span className="categoryBadge">Localhost preview</span>
        )}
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
          ) : showLocalPreview ? (
            previewIssues.map((issue) => (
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
                <ul>
                  {issue.entries.map((entry) => (
                    <li key={entry.slug}>
                      <a href={entry.url} target="_blank" rel="noopener sponsored">
                        {entry.name}
                      </a>
                      {entry.top && (
                        <span className="categoryBadge">New #1</span>
                      )}
                      {entry.tagline && <p>{entry.tagline}</p>}
                    </li>
                  ))}
                </ul>
              </article>
            ))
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
