import { splitTags } from "@/lib/shared";
import { ArrowRight, ArrowUpRight, Crown, Layers, ShieldCheck } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import {
  DirectoryBrowser,
  type DirectoryRowItem,
} from "@/components/directory-browser";
import { directory, absolute } from "@/lib/archive";
import { db } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { featuredClickCounts } from "@/lib/showcase";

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
  created_at: Date;
};

function shortDate(value: Date | string) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function monthDay(value: Date | string) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return { month: "—", day: "—" };
  return {
    month: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
    day: String(d.getUTCDate()).padStart(2, "0"),
  };
}

function extractDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return url;
  }
}

export default async function Page() {
  const [products, community, featuredClicks] = await Promise.all([
    directory(),
    db<BadgeRow[]>`
      select slug, name, url, domain, tagline, category, logo, created_at
      from badge_listings
      where active = true
      order by created_at desc
      limit 100
    `.catch(() => [] as BadgeRow[]),
    featuredClickCounts().catch(() => ({} as Record<string, number>)),
  ]);

  const paidDomains = new Set(products.map((p) => extractDomain(p.url)));
  const paidRows: DirectoryRowItem[] = products.map((item, idx) => {
    const tags = splitTags(item.category);
    return {
      id: "paid:" + item.slug,
      name: item.name,
      domain: extractDomain(item.url),
      url: item.url,
      detailHref: "/p/" + item.slug,
      isExternalDetail: false,
      logo: item.logo,
      tagline: item.tagline,
      category: item.category,
      tags: tags.length ? tags : ["Project"],
      tier: "leaderboard",
      rank: idx + 1,
      current: item.current,
      clicks: Number(item.clicks || 0),
      listedIso: item.listed.toISOString(),
      listedShort: shortDate(item.listed),
    };
  });

  const spotlightRows: DirectoryRowItem[] = [
    ...featuredSites,
    ...directorySpotlights,
  ]
    .filter((site) => !paidDomains.has(site.domain.toLowerCase()))
    .map((site, idx) => {
      const tags = splitTags(site.category);
      const isSpotlightLeader = paidRows.length === 0 && idx === 0;
      return {
        id: "spot:" + site.domain,
        name: site.name,
        domain: site.domain,
        url: site.url,
        detailHref: "/p/" + site.domain,
        isExternalDetail: false,
        logo: site.logo,
        tagline: site.tagline,
        category: site.category,
        tags: tags.length ? tags : ["Project"],
        tier: "featured",
        current: isSpotlightLeader,
        clicks: Number(featuredClicks[site.domain] ?? 0),
        listedIso: new Date(site.listed).toISOString(),
        listedShort: shortDate(site.listed),
      };
    });

  const communityRows: DirectoryRowItem[] = community.map((item) => {
    const tags = splitTags(item.category);
    return {
      id: "badge:" + item.slug,
      name: item.name,
      domain: item.domain,
      url: item.url,
      detailHref: item.url,
      isExternalDetail: true,
      logo: item.logo,
      tagline: item.tagline,
      category: item.category,
      tags: tags.length ? tags : ["Community"],
      tier: "community",
      clicks: 0,
      listedIso: new Date(item.created_at).toISOString(),
      listedShort: shortDate(item.created_at),
    };
  });

  const allItems = [...paidRows, ...spotlightRows, ...communityRows];
  const totalCount = allItems.length;
  const totalClicks = allItems.reduce((sum, item) => sum + item.clicks, 0);

  // Category aggregation (real counts only)
  const categoryCounts = new Map<string, number>();
  for (const item of allItems) {
    for (const tag of item.tags) {
      categoryCounts.set(tag, (categoryCounts.get(tag) ?? 0) + 1);
    }
  }
  const sortedCategories = [...categoryCounts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const categoryNames = sortedCategories
    .map(([name]) => name)
    .sort((a, b) => a.localeCompare(b));
  const chartCategories = sortedCategories.slice(0, 5);
  const maxCatCount = Math.max(1, chartCategories[0]?.[1] ?? 1);

  // Directory mix donut slices
  const mixSlices = [
    {
      label: "Leaderboard",
      count: paidRows.length,
      color: "#0f172a",
    },
    {
      label: "Featured",
      count: spotlightRows.length,
      color: "#2563eb",
    },
    {
      label: "Community",
      count: communityRows.length,
      color: "#60a5fa",
    },
  ];
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSegments = mixSlices
    .filter((s) => s.count > 0 && totalCount > 0)
    .map((s) => {
      const length = (s.count / totalCount) * circumference;
      const seg = {
        ...s,
        dashArray: `${Math.max(0, length - 2)} ${circumference}`,
        dashOffset: -runningOffset,
      };
      runningOffset += length;
      return seg;
    });

  // Top spotlight card (#1 paid if exists, else top featured spotlight)
  const heroItem = allItems.find((item) => item.current) ?? allItems[0];

  // Recently added (up to 4 newest real items)
  const recentItems = [...allItems]
    .sort((a, b) => Date.parse(b.listedIso) - Date.parse(a.listedIso))
    .slice(0, 4);

  return (
    <Archive>
      <div className="bdHeader">
        <div>
          <h1>Product directory</h1>
          <p>
            {totalCount} {totalCount === 1 ? "product" : "products"} ·{" "}
            {sortedCategories.length}{" "}
            {sortedCategories.length === 1 ? "category" : "categories"} ·{" "}
            {totalClicks.toLocaleString("en-US")} tracked clicks
          </p>
        </div>
        <div className="bdHeaderActions">
          <a href="/badges" className="bdGhostBtn">
            <ShieldCheck size={14} aria-hidden="true" />
            List free
          </a>
          <a href="/" className="bdDarkBtn">
            + Claim #1 spot
          </a>
        </div>
      </div>

      {/* Top 3-card Bento row */}
      <div className="bdTopGrid">
        {/* Card 1: Dark obsidian category bar chart */}
        <section className="bdCard bdDarkCard" aria-label="Products by category">
          <div className="bdCardHead">
            <span>By category</span>
            <span className="bdGlassPill">
              {sortedCategories.length}{" "}
              {sortedCategories.length === 1 ? "tag" : "tags"}
            </span>
          </div>
          <div className="bdMiniStats">
            <div>
              <small>Tracked clicks</small>
              <strong>{totalClicks.toLocaleString("en-US")}</strong>
            </div>
            <div>
              <small>Leaderboard</small>
              <strong>{paidRows.length}</strong>
            </div>
            <div>
              <small>Featured</small>
              <strong>{spotlightRows.length}</strong>
            </div>
          </div>
          <div className="bdBarRow">
            <div className="bdBigStat">
              <strong>{totalCount}</strong>
              <span>products listed</span>
            </div>
            <div className="bdBars" aria-label="Top categories chart">
              {chartCategories.map(([cat, count], index) => {
                const pct = Math.max(24, Math.round((count / maxCatCount) * 100));
                const shortLabel =
                  cat.length > 8 ? cat.slice(0, 7) + "…" : cat;
                return (
                  <div className="bdBarCol" key={cat} title={`${cat}: ${count}`}>
                    <span className="bdBarVal">{count}</span>
                    <div
                      className={index === 0 ? "bdBar isLead" : "bdBar"}
                      style={{ height: `${pct}%` }}
                    />
                    <span className="bdBarLbl">{shortLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Card 2: Crisp white Directory mix donut */}
        <section className="bdCard bdWhiteCard" aria-label="Directory mix">
          <div className="bdCardHead">
            <span>Directory mix</span>
            <span className="bdSoftTag">Live</span>
          </div>
          <div className="bdMixBody">
            <div className="bdDonutWrap" aria-hidden="true">
              <svg viewBox="0 0 112 112" className="bdDonutSvg">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#eef2f8"
                  strokeWidth="12"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    transform="rotate(-90 56 56)"
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="bdDonutCenter">
                <strong>{totalCount}</strong>
                <span>total</span>
              </div>
            </div>
            <ul className="bdMixLegend">
              {mixSlices.map((slice) => {
                const pct = totalCount
                  ? Math.round((slice.count / totalCount) * 100)
                  : 0;
                return (
                  <li key={slice.label}>
                    <span className="bdLegendLabel">
                      <i style={{ background: slice.color }} />
                      {slice.label}
                    </span>
                    <span className="bdLegendNums">
                      <strong>{slice.count}</strong>
                      <small>{pct}%</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="bdCardFoot">
            <span>Add your badge for a free entry</span>
            <a href="/badges">
              Badges <ArrowRight size={13} aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Card 3: Bold Bidapest blue spotlight card */}
        <section className="bdCard bdSpotlightCard" aria-label="Current spotlight">
          <div className="bdCardHead">
            <span className="bdSpotEyebrow">
              <Crown size={14} aria-hidden="true" />
              {paidRows.length > 0 ? "Current #1" : "Featured spotlight"}
            </span>
            <span className="bdSpotPill">
              {heroItem ? heroItem.tags[0] : "Open"}
            </span>
          </div>
          {heroItem ? (
            <>
              <div className="bdSpotBody">
                <span className="bdSpotAvatar">
                  <Avatar product={heroItem} />
                </span>
                <div className="bdSpotText">
                  <strong>{heroItem.name}</strong>
                  <small>{heroItem.domain}</small>
                  <p>{heroItem.tagline}</p>
                </div>
              </div>
              <div className="bdSpotFoot">
                <span className="bdSpotMetric">
                  <strong>{heroItem.clicks.toLocaleString("en-US")}</strong>
                  <span>clicks</span>
                </span>
                <div className="bdSpotBtns">
                  <a href={heroItem.detailHref} className="bdWhiteBtn">
                    View <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </>
          ) : (
            <div className="bdSpotBody">
              <div className="bdSpotText">
                <strong>No listings yet</strong>
                <p>Claim the #1 spot on the leaderboard starting at $1.</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Middle Row: Searchable / Filterable Products Table */}
      <DirectoryBrowser items={allItems} categories={categoryNames} />

      {/* Bottom 2-card Bento row */}
      <div className="bdBottomGrid">
        {/* Left: Dark obsidian Recently added */}
        <section className="bdCard bdDarkCard" aria-label="Recently added">
          <div className="bdCardHead">
            <span>Recently added</span>
            <span className="bdGlassPill">{recentItems.length} shown</span>
          </div>
          <div className="bdAvatarStack" aria-hidden="true">
            {allItems.slice(0, 5).map((item) => (
              <span className="bdStackItem" key={item.id}>
                <Avatar product={item} />
              </span>
            ))}
            {totalCount > 5 && (
              <span className="bdStackMore">+{totalCount - 5}</span>
            )}
          </div>
          <ul className="bdRecentList">
            {recentItems.map((item) => {
              const md = monthDay(item.listedIso);
              return (
                <li key={item.id}>
                  <a
                    href={item.detailHref}
                    target={item.isExternalDetail ? "_blank" : undefined}
                    rel={item.isExternalDetail ? "noopener" : undefined}
                    className="bdRecentRow"
                  >
                    <span className="bdDateBadge">
                      <small>{md.month}</small>
                      <strong>{md.day}</strong>
                    </span>
                    <span className="bdRecentMeta">
                      <strong>{item.name}</strong>
                      <small>{item.domain}</small>
                    </span>
                    <span className="bdRecentPill">
                      {item.current
                        ? "#1"
                        : item.tier === "featured"
                          ? "Featured"
                          : item.tier === "community"
                            ? "Badge"
                            : "Listed"}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right: Crisp white Category coverage */}
        <section className="bdCard bdWhiteCard" aria-label="Category coverage">
          <div className="bdCardHead">
            <span>
              <Layers
                size={14}
                aria-hidden="true"
                style={{ display: "inline", verticalAlign: "-2px", marginRight: 6 }}
              />
              Category breakdown
            </span>
            <span className="bdMutedSmall">
              {sortedCategories.length} active
            </span>
          </div>
          <ul className="bdProgressList">
            {sortedCategories.slice(0, 5).map(([cat, count], index) => {
              const share = totalCount
                ? Math.round((count / totalCount) * 100)
                : 0;
              return (
                <li key={cat}>
                  <div className="bdProgLabel">
                    <strong>{cat}</strong>
                    <small>
                      {count} {count === 1 ? "product" : "products"}
                    </small>
                  </div>
                  <div className="bdProgTrack">
                    <span
                      className={index === 0 ? "bdProgFill isAccent" : "bdProgFill"}
                      style={{ width: `${Math.max(8, share)}%` }}
                    />
                  </div>
                  <span className="bdProgPct">{share}%</span>
                </li>
              );
            })}
          </ul>
          <div className="bdInlineCta">
            <div>
              <strong>Put your product on top</strong>
              <small>One-time bid from $1 · permanent directory listing</small>
            </div>
            <a href="/" className="bdDarkBtn">
              Bid now
            </a>
          </div>
        </section>
      </div>
    </Archive>
  );
}
