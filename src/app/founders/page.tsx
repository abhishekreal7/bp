import { ArrowRight, Newspaper } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { founderUpdates } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Founder Newsletter | Bidapest",
  description: "Read founder updates and practical launch notes from Bidapest.",
};

const editorialPosts = [
  {
    slug: "buyerwatch-spotlight",
    title: "BuyerWatch: Find conversations where people are ready to buy",
    body: "A founder asking for a recommendation or looking for an alternative is giving you a clearer signal than a casual mention. BuyerWatch helps you find those conversations on Reddit, Bluesky, and X. Start with one problem your product solves, then read the thread before jumping in. An answer that addresses the question gives people a reason to hear from you.",
    link: { href: "https://www.buyerwatch.co/", label: "Visit BuyerWatch" },
  },
  {
    slug: "ikerala-spotlight",
    title: "iKerala: Local news from across Kerala, in Malayalam",
    body: "iKerala is a Malayalam news site with local coverage from across Kerala. Its focus gives readers a place to follow stories closer to home in the language they use every day. For founders building a publication, it’s a useful example of how choosing whom you serve can make the purpose of a site clear at a glance.",
    link: { href: "https://ikerala.in/", label: "Visit iKerala" },
  },
  {
    slug: "write-a-launch-update",
    title: "What to write in your first launch update",
    body: "Open with what you shipped and who it helps. Give readers one concrete example they can try, then share the next thing you’re working on. If you’re looking for feedback, ask one specific question so readers know how to help.",
  },
  {
    slug: "make-your-listing-count",
    title: "Make your listing count beyond launch day",
    body: "Use a tagline that explains the job your product does, and send readers to a page where they can see it in action. Your product keeps its profile when its rank changes, so you can keep sharing the same link in future updates.",
    link: { href: "/directory", label: "Browse the product directory" },
  },
  {
    slug: "inside-the-weekly-digest",
    title: "What goes into the Monday digest",
    body: "The weekly digest rounds up products that reached #1 and newly published paid listings. When there’s something new to share, subscribers get an email on Monday. Past issues stay available on the site.",
    link: { href: "/digest", label: "Explore the Weekly Digest" },
  },
];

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
              {post.link && <a href={post.link.href}>{post.link.label}</a>}
            </article>
          ))}
        </section>
      </div>
    </Archive>
  );
}
