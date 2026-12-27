import "@fontsource-variable/inter/standard.css";
import { headers } from "next/headers";
import { splitTags } from "@/lib/shared";
import { Archive } from "@/components/archive";
import {
  DirectoryBrowser,
  type DirectoryRowItem,
} from "@/components/directory-browser";
import { directory, absolute } from "@/lib/archive";
import { db, local } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { featuredClickCounts } from "@/lib/showcase";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Directory | Bidapest",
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

function extractDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return url;
  }
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const [products, community, featuredClicks] = await Promise.all([
    directory(),
    db<BadgeRow[]>`
      select slug, name, url, domain, tagline, category, logo, created_at
      from badge_listings
      where active = true
      order by created_at desc, slug
    `.catch(() => [] as BadgeRow[]),
    featuredClickCounts().catch(() => ({}) as Record<string, number>),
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
  if (
    process.env.NODE_ENV === "development" &&
    local &&
    (await searchParams).preview === "1" &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(
      (await headers()).get("host") ?? "",
    )
  ) {
    const { samples } = await import("@/lib/showcase-samples");
    for (const edition of ["", " Pro", " Studio", " Teams"]) {
      for (const [name, tagline, category, , , , , clicks] of samples) {
        const domain = name.toLowerCase() + ".example";
        const listed = new Date(
          Date.UTC(2025, 0, 1) - allItems.length * 86400000,
        );
        allItems.push({
          id: "sample:" + name + edition,
          name: name + edition,
          domain,
          url: "",
          detailHref: "/p/" + domain,
          isExternalDetail: false,
          logo: null,
          tagline,
          category,
          tags: [...splitTags(category), "Example"],
          tier: edition ? "community" : "featured",
          clicks: edition ? 0 : clicks,
          listedIso: listed.toISOString(),
          listedShort: shortDate(listed),
        });
      }
    }
  }
  const categoryCounts = new Map<string, number>();
  for (const item of allItems) {
    for (const tag of item.tags) {
      categoryCounts.set(tag, (categoryCounts.get(tag) ?? 0) + 1);
    }
  }
  const categories = [...categoryCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return (
    <Archive>
      <DirectoryBrowser items={allItems} categories={categories} />
    </Archive>
  );
}
