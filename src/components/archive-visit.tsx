"use client";
import { ArrowUpRight } from "lucide-react";
export function Visit({
  slug,
  url,
  featured,
}: {
  slug: string;
  url: string;
  featured?: boolean;
}) {
  function track() {
    const endpoint =
      "/api/track?" +
      (featured ? "featured=" : "slug=") +
      encodeURIComponent(slug);
    if (!navigator.sendBeacon?.(endpoint))
      void fetch(endpoint, { method: "POST", keepalive: true }).catch(() => {});
  }
  return (
    <a
      className="lbPrimary archiveVisit"
      href={url}
      target="_blank"
      rel={featured ? "noopener" : "noopener sponsored"}
      onClick={track}
      onAuxClick={(e) => {
        if (e.button === 1) track();
      }}
    >
      Visit Website <ArrowUpRight />
    </a>
  );
}
