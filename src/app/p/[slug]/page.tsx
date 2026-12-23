import { splitTags } from "@/lib/shared";
import { shareIntent, timeAtTop } from "@/lib/rank";
import { badgeSnippet } from "@/lib/badge";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Clock3,
  Crown,
  Gavel,
  MousePointerClick,
  Trophy,
} from "lucide-react";
import { Archive, ProductGrid } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { ProductReviews } from "@/components/product-reviews";
import { bannerStyleFor, standaloneProduct } from "@/lib/product-reviews";
import { EarlyBackerBadge } from "@/components/early-backer";
import { CopyText } from "@/components/ui";
import { Visit } from "@/components/archive-visit";
import { profile, directory, absolute, type Profile } from "@/lib/archive";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const summary = (p: Profile) =>
  p.description ||
  p.tagline +
    " · Discover " +
    p.name +
    " and its placement history on Bidapest.";
const picture = (p: Profile) => p.logo || absolute("/p/" + p.slug + "/share");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await standaloneProduct(slug);
  if (site) return {
    title: site.name + " reviews | Bidapest",
    description: site.tagline,
    robots: site.example ? { index: false } : undefined,
  };
  const p = await profile(slug);
  if (!p) notFound();
  const title = p.name + " — " + p.tagline + " | Bidapest";
  const url = absolute("/p/" + p.slug);
  const description = summary(p).replace(/\s+/g, " ").slice(0, 160);
  const card = absolute("/api/og/rank/" + p.slug);
  return {
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [card],
    },
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Bidapest",
      type: "website",
      images: [
        { url: card, width: 1200, height: 630, alt: p.name + " on Bidapest" },
      ],
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const site = await standaloneProduct(slug);
  if (site) return (
    <Archive name={site.name}>
      <section className="lbChampion archiveHero">
        <div className="lbTop">
          {splitTags(site.category).map(tag => <span className="categoryBadge" key={tag}>{tag}</span>)}
          {site.example && <span>Local example</span>}
        </div>
        <div className="lbIdentity">
          <div className="lbMark" style={site.example ? { background: site.color, color: "white" } : undefined}>
            {site.example ? <site.icon aria-hidden="true" /> : <Avatar product={site} />}
          </div>
          <div><h1>{site.name}</h1><p>{site.tagline}</p></div>
          {site.url && <a className="lbPrimary" href={site.url} target="_blank" rel="noopener sponsored">Visit site <ArrowRight /></a>}
        </div>
      </section>
      <ProductReviews slug={slug} />
    </Archive>
  );
  const p = await profile(slug);
  if (!p) notFound();
  const former = !p.current && p.spotlight && p.held > 0;
  const snippet = badgeSnippet(
    absolute("/p/" + p.slug),
    former,
    p.early_backer,
  );
  const [related, bannerStyle] = await Promise.all([
    directory(p.slug),
    bannerStyleFor(p.slug).catch(() => null),
  ]);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": absolute("/p/" + p.slug) + "#product",
    name: p.name,
    description: summary(p),
    category: p.category,
    image: picture(p),
    url: p.url,
    mainEntityOfPage: absolute("/p/" + p.slug),
  };
  const date = p.listed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  return (
    <Archive name={p.name}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <article>
        <section
          className="lbChampion archiveHero"
          data-banner={
            bannerStyle && bannerStyle !== "default" ? bannerStyle : undefined
          }
        >
          <div className="lbTop">
            <div className="lbSpotlightBadges">
              {splitTags(p.category).map(tag => <span className="categoryBadge" key={tag}>{tag}</span>)}
              {p.early_backer && <EarlyBackerBadge />}
            </div>
            <span>Listed {date}</span>
          </div>
          <div className="lbIdentity">
            <div className="lbMark">
              <Avatar product={p} />
            </div>
            <div>
              <h1>{p.name}</h1>
              <p>{p.tagline}</p>
            </div>
            <div className="rankActions">
              <Visit slug={p.slug} url={p.url} />
              {p.spotlight && (
                <a
                  className="lbSecondary"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={shareIntent(
                    absolute("/p/" + p.slug),
                    p.clicks,
                    p.current,
                    p.held > 0,
                  )}
                >
                  Share on X
                </a>
              )}
            </div>
          </div>
          <dl className="archiveStats">
            <div>
              <dt>
                <Gavel />
                Highest Bid
              </dt>
              <dd>
                {(p.cents / 100).toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })}
              </dd>
            </div>
            <div>
              <dt>
                <Clock3 />
                Time at #1
              </dt>
              <dd>{p.current || p.held > 0 ? timeAtTop(p.held) : "—"}</dd>
            </div>
            <div>
              <dt>
                <MousePointerClick />
                Outbound Clicks
              </dt>
              <dd>{p.clicks.toLocaleString("en-US")}</dd>
            </div>
            <div>
              <dt>
                <Trophy />
                Status
              </dt>
              <dd>
                {p.current ? (
                  <span className="lbGold">
                    <Crown />
                    Currently #1
                  </span>
                ) : p.spotlight ? (
                  p.held > 0 ? (
                    "Former #1"
                  ) : (
                    "Ranked on Bidapest"
                  )
                ) : (
                  "Timed auction winner"
                )}
              </dd>
            </div>
          </dl>
        </section>
        <section className="aboutProduct">
          <h2>About {p.name}</h2>
          <p>
            {p.description ||
              p.name +
                " was first featured on Bidapest on " +
                date +
                ". Visit " +
                new URL(p.url).hostname +
                " to learn more."}
          </p>
        </section>
      </article>
      <ProductReviews slug={p.slug} />
      <section className="featureCode">
        <div>
          <h2>
            <Crown size={17} />{" "}
            {former ? "Former #1 on Bidapest" : "Featured on Bidapest"}
          </h2>
          <p>Copy this badge to link back to your product page.</p>
        </div>
        <CopyText value={snippet} />
      </section>
      {related.length > 0 && (
        <section>
          <div className="lbHeading">
            <h2>More Featured Products</h2>
            <a href="/directory" className="lbBlue">
              View all <ArrowRight size={15} />
            </a>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </Archive>
  );
}
