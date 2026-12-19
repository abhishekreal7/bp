import { ArrowRight, Layers } from "lucide-react";
import { Archive, ProductGrid } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { Visit } from "@/components/archive-visit";
import { directory, absolute } from "@/lib/archive";
import { directorySpotlights } from "@/lib/featured";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Product directory | Bidapest",
  description:
    "Browse the SaaS products, newsletters and independent projects featured on Bidapest.",
  alternates: { canonical: absolute("/directory") },
};
export default async function Page() {
  const products = await directory();
  const categories = Map.groupBy(products, (product) => product.category);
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
      {products.length ? (
        <div className="categoryRankings">
          {[...categories.entries()]
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([category, items]) => (
              <section className="categoryRanking" key={category}>
                <div className="lbHeading">
                  <h2>{category}</h2>
                  <span>{items.length} {items.length === 1 ? "product" : "products"}</span>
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
      ) : (
        <section className="lbChampion emptyArchive">
          <div className="lbMark">
            <Layers />
          </div>
          <h2>Be the first product featured</h2>
          <p>
            Claim the spotlight and keep your directory page even after someone
            outbids you.
          </p>
          <a href="/" className="lbPrimary">
            View leaderboard <ArrowRight />
          </a>
        </section>
      )}
      {directorySpotlights.map((site) => (
        <section
          className="aboutProduct"
          id={"featured-" + site.domain.replaceAll(".", "-")}
          key={site.domain}
        >
          <div className="lbIdentity">
            <div className="lbMark">
              <Avatar product={site} />
            </div>
            <div>
              <h2>{site.name}</h2>
              <p>{site.tagline}</p>
              <Visit slug={site.domain} url={site.url} featured />
            </div>
          </div>
        </section>
      ))}
    </Archive>
  );
}
