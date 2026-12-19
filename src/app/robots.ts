import type { MetadataRoute } from "next";
import { absolute } from "@/lib/archive";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/directory", "/p/", "/api/og/rank/"],
      disallow: ["/api/", "/dashboard", "/receipt/", "/checkout/", "/manage"],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
