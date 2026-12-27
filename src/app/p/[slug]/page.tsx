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
  Globe,
  Layers,
  MousePointerClick,
  Trophy,
} from "lucide-react";
import { Archive, ProductGrid } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import { ProductReviews } from "@/components/product-reviews";
import {
  productPageSettings,
  standaloneProduct,
} from "@/lib/product-reviews";
import { SAMPLE_BANNER_POOL } from "@/lib/banner-styles";
import {
  parseTechStack,
  sampleTechStack,
} from "@/lib/tech-stack";
import { TechIcon } from "@/components/tech-icon";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { featuredClickCounts } from "@/lib/showcase";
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
  if (site) {
    const title = site.name + " — " + site.tagline + " | Bidapest";
    const url = absolute("/p/" + site.domain);
    const description = site.tagline.replace(/\s+/g, " ").slice(0, 160);
    const card = absolute("/api/og/rank/" + site.domain);
    if (site.example) {
      return { title, description, robots: { index: false } };
    }
    return {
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
          {
            url: card,
            width: 1200,
            height: 630,
            alt: site.name + " on Bidapest",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [card],
      },
    };
  }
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

function TechStackSection({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="techStackCard" aria-label="Tech stack">
      <div className="techStackHead">
        <h2>
          <Layers size={15} aria-hidden="true" />
          Built with
        </h2>
        <span>
          {items.length} {items.length === 1 ? "tool" : "tools"}
        </span>
      </div>
      <ul className="techStackList">
        {items.map((tech) => (
          <li key={tech} className="techChip">
            <TechIcon name={tech} />
            <span>{tech}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const site = await standaloneProduct(slug);
  if (site) {
    const [clickMap, settings, related] = await Promise.all([
      site.example ? Promise.resolve({}) : featuredClickCounts().catch(() => ({})),
      site.example
        ? Promise.resolve({ bannerStyle: null, techStack: null })
        : productPageSettings(slug).catch(() => ({
            bannerStyle: null,
            techStack: null,
          })),
      directory(slug).catch(() => []),
    ]);
    const clicks = site.example
      ? site.clicks
      : (clickMap as Record<string, number>)[site.domain] ?? 0;
    const banner = site.example
      ? SAMPLE_BANNER_POOL[site.sampleIndex % SAMPLE_BANNER_POOL.length]
      : settings.bannerStyle && settings.bannerStyle !== "default"
        ? settings.bannerStyle
        : undefined;
    const stack = site.example
      ? sampleTechStack(site.sampleIndex)
      : parseTechStack(settings.techStack);
    const listedLabel = site.listed
      ? new Date(site.listed).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
          day: "numeric",
          timeZone: "UTC",
        })
      : "Local example";
    const siblingSpotlights = [...featuredSites, ...directorySpotlights].filter(
      (item) => item.domain !== site.domain,
    );
    const snippet = badgeSnippet(
      absolute("/p/" + site.domain),
      false,
      false,
    );
    const siteSchema = !site.example
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          "@id": absolute("/p/" + site.domain) + "#product",
          name: site.name,
          description: site.tagline,
          category: site.category,
          image: site.logo ? absolute(site.logo) : absolute("/og-image.png"),
          url: site.url,
          mainEntityOfPage: absolute("/p/" + site.domain),
        }
      : null;
    return (
      <Archive name={site.name}>
        {siteSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(siteSchema).replace(/</g, "\\u003c"),
            }}
          />
        )}
        <article>
          <section className="lbChampion archiveHero" data-banner={banner}>
            <div className="lbTop">
              <div className="lbSpotlightBadges">
                {splitTags(site.category).map(tag => (
                  <span className="categoryBadge" key={tag}>{tag}</span>
                ))}
              </div>
              <span>{site.example ? "Local example" : "Listed " + listedLabel}</span>
            </div>
            <div className="lbIdentity">
              <div
                className="lbMark"
                style={site.example ? { background: site.color, color: "white" } : undefined}
              >
                {site.example ? <site.icon aria-hidden="true" /> : <Avatar product={site} />}
              </div>
              <div>
                <h1>{site.name}</h1>
                <p>{site.tagline}</p>
              </div>
              <div className="rankActions">
                {site.url && (
                  <a
                    className="lbPrimary"
                    href={site.url}
                    target="_blank"
                    rel="noopener sponsored"
                  >
                    Visit site <ArrowRight />
                  </a>
                )}
                {!site.example && (
                  <a
                    className="lbSecondary"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={shareIntent(
                      absolute("/p/" + site.domain),
                      clicks,
                      false,
                      false,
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
                  {site.example ? "Sample Bid" : "Placement"}
                </dt>
                <dd>
                  {site.placementCents > 0
                    ? (site.placementCents / 100).toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })
                    : "Featured"}
                </dd>
              </div>
              <div>
                <dt>
                  <MousePointerClick />
                  Outbound Clicks
                </dt>
                <dd>{clicks.toLocaleString("en-US")}</dd>
              </div>
              <div>
                <dt>
                  <Trophy />
                  Status
                </dt>
                <dd>
                  {site.example ? "Preview listing" : site.placementCents > 0 ? "Spotlight" : "Featured"}
                </dd>
              </div>
              <div>
                <dt>
                  <Globe />
                  Website
                </dt>
                <dd>{site.domain}</dd>
              </div>
            </dl>
          </section>
          <section className="aboutProduct">
            <h2>About {site.name}</h2>
            <p>
              {site.example
                ? site.description
                : `${site.name} — ${site.tagline} Featured on Bidapest since ${listedLabel}. Visit ${site.domain} to explore the product.`}
            </p>
          </section>
          <TechStackSection items={stack} />
        </article>
        <ProductReviews slug={slug} />
        {!site.example && (
          <section className="featureCode">
            <div>
              <h2>
                <Crown size={17} /> Featured on Bidapest
              </h2>
              <p>Copy this badge to link back to your product page.</p>
          <p style={{ marginTop: 8, fontSize: 13 }}>
            Own this listing?{" "}
            <a href="/manage" className="underline">
              Manage listing →
            </a>
          </p>
            </div>
            <CopyText value={snippet} />
          </section>
        )}
        {(related.length > 0 || siblingSpotlights.length > 0) && (
          <section>
            <div className="lbHeading">
              <h2>More Featured Products</h2>
              <a href="/directory" className="lbBlue">
                View all <ArrowRight size={15} />
              </a>
            </div>
            {related.length > 0 ? (
              <ProductGrid items={related} />
            ) : (
              <div className="productGrid">
                {siblingSpotlights.map((item) => (
                  <a
                    key={item.domain}
                    className="archiveTile"
                    href={"/p/" + item.domain}
                  >
                    <div className="lbTop">
                      <div className="lbMark">
                        <Avatar product={item} />
                      </div>
                      <ArrowRight size={17} />
                    </div>
                    <h3>{item.name}</h3>
                    <p>{item.tagline}</p>
                    <div className="lbSpotlightBadges">
                      {splitTags(item.category).map((tag) => (
                        <small className="categoryBadge" key={tag}>
                          {tag}
                        </small>
                      ))}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}
      </Archive>
    );
  }
  const p = await profile(slug);
  if (!p) notFound();
  const former = !p.current && p.spotlight && p.held > 0;
  const snippet = badgeSnippet(
    absolute("/p/" + p.slug),
    former,
    p.early_backer,
  );
  const [related, settings] = await Promise.all([
    directory(p.slug),
    productPageSettings(p.slug).catch(() => ({
      bannerStyle: null,
      techStack: null,
    })),
  ]);
  const bannerStyle = settings.bannerStyle;
  const stack = parseTechStack(settings.techStack);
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
        <TechStackSection items={stack} />
      </article>
      <ProductReviews slug={p.slug} />
      <section className="featureCode">
        <div>
          <h2>
            <Crown size={17} />{" "}
            {former ? "Former #1 on Bidapest" : "Featured on Bidapest"}
          </h2>
          <p>Copy this badge to link back to your product page.</p>
          <p style={{ marginTop: 8, fontSize: 13 }}>
            Own this listing?{" "}
            <a href="/manage" className="underline">
              Manage listing →
            </a>
          </p>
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
