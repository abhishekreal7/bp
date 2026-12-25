import type { MetadataRoute } from "next";
import { archiveDates, absolute } from "@/lib/archive";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await archiveDates();
  const lastModified = rows[0]?.updated || new Date();
  return [
    { url: absolute("/"), lastModified },
    { url: absolute("/pricing") },
    { url: absolute("/directory"), lastModified },
    { url: absolute("/hall-of-fame") },
    { url: absolute("/digest") },
    { url: absolute("/founders") },
    ...rows.map((p) => ({
      url: absolute("/p/" + p.slug),
      lastModified: p.updated,
    })),
  ];
}
