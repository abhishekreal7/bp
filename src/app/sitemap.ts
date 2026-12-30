import type { MetadataRoute } from "next";
import { archiveDates, absolute } from "@/lib/archive";
import { directorySpotlights, featuredSites } from "@/lib/featured";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await archiveDates();
  const seen = new Set(rows.map((p) => p.slug));
  const standalone = [...featuredSites, ...directorySpotlights]
    .filter((site) => !seen.has(site.domain))
    .map((site) => ({
      url: absolute("/p/" + site.domain),
      lastModified: new Date(site.listed),
    }));
  const lastModified = rows[0]?.updated || new Date();
  return [
    { url: absolute("/"), lastModified },
    { url: absolute("/pricing") },
    { url: absolute("/directory"), lastModified },
    { url: absolute("/directories") },
    { url: absolute("/hall-of-fame") },
    { url: absolute("/digest") },
    { url: absolute("/founders") },
    ...rows.map((p) => ({
      url: absolute("/p/" + p.slug),
      lastModified: p.updated,
    })),
    ...standalone,
  ];
}
