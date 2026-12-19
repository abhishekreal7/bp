import type { MetadataRoute } from "next";
import { archiveDates, absolute } from "@/lib/archive";
import { spotlightPath, spotlights } from "@/lib/spotlights";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await archiveDates();
  const lastModified = rows[0]?.updated || new Date();
  return [
    { url: absolute("/"), lastModified },
    { url: absolute("/directory"), lastModified },
    { url: absolute("/digest") },
    { url: absolute("/founders") },
    ...spotlights.map((post) => ({ url: absolute(spotlightPath(post.slug)) })),
    ...rows.map((p) => ({
      url: absolute("/p/" + p.slug),
      lastModified: p.updated,
    })),
  ];
}
