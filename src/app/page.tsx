import Showcase from "@/components/showcase";
import {
  productSettingsFor,
  ratingsFor,
} from "@/lib/product-reviews";
import { featuredSites, directorySpotlights } from "@/lib/featured";
import { samples } from "@/lib/showcase-samples";
import { headers } from "next/headers";
import { BOARD_PAGE_SIZE, board, featuredClickCounts, type Board } from "@/lib/showcase";
import { absolute, directory, founderUpdates } from "@/lib/archive";
import { archivedDigests } from "@/lib/newsletter";
import { editorialPosts } from "@/lib/editorial";
import type { SidebarUpdate } from "@/components/showcase";
import { Problem } from "@/lib/db";
import { listingMinimumCents, rankIncrement } from "@/lib/shared";
import { listedDateFilter } from "@/lib/listed-date";
import "./showcase.css";
import "./leaderboard.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "bidapest.lol — Put your product on top",
  alternates: { canonical: absolute("/") },
  description:
    "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
  openGraph: {
    title: "bidapest.lol — Put your product on top",
    description:
      "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
    url: absolute("/"),
    siteName: "Bidapest",
    type: "website",
    images: [
      {
        url: absolute("/og-image.png"),
        width: 1200,
        height: 630,
        alt: "bidapest.lol — Pay-to-rank SaaS leaderboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "bidapest.lol — Put your product on top",
    description:
      "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
    images: [absolute("/og-image.png")],
  },
};
export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    category?: string;
    listed?: string;
    sort?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};
  const pageNumber = Math.max(1, Math.trunc(Number(params.page) || 1));
  const offset = (pageNumber - 1) * BOARD_PAGE_SIZE;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const category =
    typeof params.category === "string"
      ? params.category.trim().slice(0, 40)
      : "";
  const sort = params.sort === "newest" ? "newest" : "top";
  const listed = listedDateFilter(params.listed);
  const showLocalPreview =
    process.env.NODE_ENV === "development" &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(
      (await headers()).get("host") ?? "",
    );
  const [snapshot, items, updates, digests] = await Promise.all([
    board({ limit: BOARD_PAGE_SIZE, offset, q, category, sort, listed }).catch(
      (error: unknown) => {
        if (error instanceof Problem && error.status === 503) return null;
        throw error;
      },
    ),
    pageNumber === 1 ? directory(undefined, BOARD_PAGE_SIZE) : Promise.resolve([]),
    founderUpdates().catch(() => []),
    archivedDigests().catch(() => []),
  ]);
  const ratingKeys = [
    ...(snapshot?.leaders ?? []).map(p => p.slug),
    ...items.map(p => p.slug),
    ...[...featuredSites, ...directorySpotlights].map(s => s.domain),
    ...(showLocalPreview ? samples.map(([name]) => name.toLowerCase() + ".example") : []),
  ];
  const [ratings, { hiddenRatings, bannerStyles }] = await Promise.all([
    ratingsFor(ratingKeys).catch(() => {
      console.error("Could not load leaderboard ratings");
      return {};
    }),
    productSettingsFor(ratingKeys).catch(() => ({
      hiddenRatings: new Set<string>(),
      bannerStyles: {} as Record<string, string>,
    })),
  ]);
  const latestUpdates: SidebarUpdate[] = [
    ...digests.slice(0, 2).map((issue) => ({
      id: "digest:" + issue.monday.toISOString(),
      kind: "digest" as const,
      title: issue.subject,
      sub: "Weekly digest",
      href: "/digest",
      at: issue.monday.toISOString(),
    })),
    ...updates.slice(0, 4).map((u) => ({
      id: "founder:" + u.slug,
      kind: "newsletter" as const,
      title: u.title,
      sub: u.name,
      href: "/founders#update-" + encodeURIComponent(u.slug),
      at: u.updated_at.toISOString(),
    })),
  ]
    .sort((left, right) => Date.parse(right.at ?? "") - Date.parse(left.at ?? ""))
    .slice(0, 4);
  if (latestUpdates.length < 4) {
    for (const post of editorialPosts) {
      if (latestUpdates.length >= 4) break;
      latestUpdates.push({
        id: "editorial:" + post.slug,
        kind: "editorial",
        title: post.title,
        sub: "Founder Newsletter",
        href: "/founders/" + post.slug,
      });
    }
  }
  const now = Date.now();
  const preview: Board = {
    now,
    auction: {
      id: "",
      slot_id: "",
      name: "Bid to Showcase",
      kind: "SaaS Directory",
      theme: "Pearl Light",
      accent: "#4b76ff",
      radius: 18,
      domains: [],
      reserve: listingMinimumCents,
      increment: rankIncrement,
      buy_now: null,
      soft_close: 0,
      starts_at: new Date(now).toISOString(),
      ends_at: null,
      highest_bid_cents: 0,
      status: "pending",
      version: 0,
      bid_count: 0,
      sandbox: false,
      showcase: true,
      views: 0,
      clicks: 0,
    },
    leaders: [],
    featuredClicks: snapshot ? undefined : await featuredClickCounts(),
    connected: false,
    reserved: false,
  };
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Bidapest",
    url: absolute("/"),
    description:
      "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema).replace(/</g, "\\u003c"),
        }}
      />
      <Showcase
      ratings={ratings}
      hiddenRatings={[...hiddenRatings]}
      bannerStyles={bannerStyles}
      latestUpdates={latestUpdates}
      setupPending={!snapshot}
      streamUpdates={process.env.CLOUDFLARE_WORKER !== "1"}
      showLocalPreview={showLocalPreview}
      initialQuery={q}
      initialCategory={category}
      initialListed={listed}
      initialSort={sort === "newest" ? "Newest" : "Top bids"}
      catalog={items.map(
        ({
          slug,
          category,
          listed,
          logo,
          name,
          tagline,
          url,
          cents,
          clicks,
          early_backer,
        }) => ({
          slug,
          category,
          listed: listed.toISOString(),
          logo,
          name,
          tagline,
          url,
          cents,
          clicks,
          early_backer,
        }),
      )}
        initial={JSON.parse(JSON.stringify(snapshot ?? preview))}
      />
    </>
  );
}
