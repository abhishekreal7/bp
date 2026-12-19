export const directorySpotlights = [
  {
    name: "iKerala",
    logo: "https://ikerala.in/wp-content/uploads/2025/09/cropped-IMG_2289-1-1-192x192.png",
    url: "https://ikerala.in/",
    domain: "ikerala.in",
    listed: "2026-12-18",
    placementCents: 100,
    category: "News",
    tagline: "Malayalam news and local coverage from across Kerala.",
  },
  {
    name: "Soluto",
    logo: null,
    url: "https://soluto.in/",
    domain: "soluto.in",
    listed: "2026-12-19",
    placementCents: 100,
    category: "Marketing",
    tagline: "Marketing for people",
  },
  {
    name: "deadtechguy",
    logo: null,
    url: "https://deadtechguy.fun/",
    domain: "deadtechguy.fun",
    listed: "2026-12-19T00:01:00Z",
    placementCents: 100,
    category: "Project",
    tagline: "Personal portfolio",
  },
];

export const featuredSites = [
  {
    name: "BuyerWatch",
    logo: "https://www.buyerwatch.co/buyerwatch-icon.png",
    url: "https://www.buyerwatch.co/",
    domain: "buyerwatch.co",
    listed: "2026-12-18",
    placementCents: 200,
    category: "Sales & Marketing",
    tagline: "Find buyer-intent conversations on Reddit, Bluesky, and X.",
  },
];

export function rankedFeaturedSites(clicks?: Record<string, number>) {
  return featuredSites
    .map((site) => ({ ...site, clicks: clicks?.[site.domain] ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks || a.listed.localeCompare(b.listed))
    .map((site, index) => ({ ...site, rank: index + 1 }));
}
