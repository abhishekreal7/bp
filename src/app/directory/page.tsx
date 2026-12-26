import { splitTags } from "@/lib/shared";
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { directory, absolute } from "@/lib/archive";
import { db } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Product directory | Bidapest",
  description:
    "Browse the SaaS products, newsletters and independent projects featured on Bidapest.",
  alternates: { canonical: absolute("/directory") },
};
type BadgeRow = {
  slug: string;
  name: string;
  url: string;
  domain: string;
  tagline: string;
  category: string;
  logo: string | null;
};
export default async function Page() {
  const [products, community] = await Promise.all([
    directory(),
    db<BadgeRow[]>`
      select slug, name, url, domain, tagline, category, logo
      from badge_listings
      where active = true
      order by created_at desc
      limit 100
    `.catch(() => [] as BadgeRow[]),
  ]);
  const paidDomains = new Set(
    products.map((product) => {
      try {
        return new URL(product.url).hostname.replace(/^www\./i, "").toLowerCase();
      } catch {
        return "";
      }
    }),
  );
  const spotlights = [...featuredSites, ...directorySpotlights].filter(
    (site) => !paidDomains.has(site.domain.toLowerCase()),
  );
  const categories = Map.groupBy(
    products.flatMap((product) =>
      splitTags(product.category).map((category) => ({ ...product, category })),
    ),
    (product) => product.category,
  );
  return (
    <Archive>
      <div className="lbIntro">
        <div>
          <h1>Product directory</h1>
          <p>
            Discover the tools, newsletters and projects featured on Bidapest.
          </p>
        </div>
      </div>

      {!products.length && (
        <section className="dirCtaBanner" aria-label="Claim the top spot">
          <div className="dirCtaCopy">
            <span className="dirCtaIcon" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div>
              <h2>Claim the #1 leaderboard spot</h2>
              <p>
                Bid once from $1 to pin your product on top and keep a permanent
                directory page.
              </p>
            </div>
          </div>
          <a href="/" className="lbPrimary">
            View leaderboard <ArrowRight size={16} aria-hidden="true" />
          </a>
        </section>
      )}

      {products.length > 0 && (
        <div className="categoryRankings">
          {[...categories.entries()]
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([category, items]) => (
              <section className="categoryRanking" key={category}>
                <div className="lbHeading">
                  <h2>{category}</h2>
                  <span>
                    {items.length} {items.length === 1 ? "product" : "products"}
                  </span>
                </div>
                <ol>
                  {items.map((item, index) => (
                    <li key={item.slug}>
                      <span className="categoryRankNumber">{index + 1}</span>
                      <a className="categoryRankProduct" href={"/p/" + item.slug}>
                        <span className="lbMark">
                          <Avatar product={item} />
                        </span>
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.tagline}</small>
                        </span>
                      </a>
                      <span className="categoryRankBid">
                        {item.current ? "Current #1" : "Featured"}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
        </div>
      )}

      {spotlights.length > 0 && (
        <section className="dirSection" aria-label="Featured on Bidapest">
          <div className="lbHeading">
            <h2>Featured on Bidapest</h2>
            <span>
              {spotlights.length}{" "}
              {spotlights.length === 1 ? "product" : "products"}
            </span>
          </div>
          <div className="dirGrid">
            {spotlights.map((site) => (
              <article
                className="dirCard"
                id={"featured-" + site.domain.replaceAll(".", "-")}
                key={site.domain}
              >
                <a className="dirCardMain" href={"/p/" + site.domain}>
                  <span className="dirMark">
                    <Avatar product={site} />
                  </span>
                  <span className="dirCardText">
                    <span className="dirCardHead">
                      <strong>{site.name}</strong>
                      <span className="dirTag">{site.category}</span>
                    </span>
                    <small>{site.tagline}</small>
                  </span>
                </a>
                <a
                  className="dirVisit"
                  href={"/p/" + site.domain}
                  aria-label={`View ${site.name} on Bidapest`}
                >
                  Details <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="categoryRanking dirCommunity" id="community-badges">
        <div className="lbHeading">
          <h2>
            <ShieldCheck
              aria-hidden="true"
              style={{
                width: 16,
                height: 16,
                display: "inline",
                verticalAlign: "-2px",
                marginRight: 6,
              }}
            />
            Community (Free with badge)
          </h2>
          <a href="/badges" className="underline">
            List free with badge →
          </a>
        </div>
        {community.length ? (
          <ol>
            {community.map((item, index) => (
              <li key={item.slug}>
                <span className="categoryRankNumber">{index + 1}</span>
                <a
                  className="categoryRankProduct"
                  href={item.url}
                  target="_blank"
                  rel="noopener"
                >
                  <span className="lbMark">
                    <Avatar product={item} />
                  </span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.tagline}</small>
                  </span>
                </a>
                <a href="/" className="categoryRankBid">
                  Upgrade from $1 →
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <div className="dirEmptyNote">
            No community badge listings yet.{" "}
            <a href="/badges" className="underline">
              Add the Bidapest badge to your site to list free
            </a>
            .
          </div>
        )}
      </section>
    </Archive>
  );
}
