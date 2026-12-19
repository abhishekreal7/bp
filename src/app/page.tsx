import Showcase from "@/components/showcase";
import { board, featuredClickCounts, type Board } from "@/lib/showcase";
import { absolute, directory } from "@/lib/archive";
import { Problem } from "@/lib/db";
import { listingMinimumCents, rankIncrement } from "@/lib/shared";
import "./showcase.css";
import "./leaderboard.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "SaaS Leaderboard · Bidapest",
  alternates: { canonical: absolute("/") },
  description:
    "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
};
export default async function Page() {
  const [snapshot, items] = await Promise.all([
    board().catch((error: unknown) => {
      if (error instanceof Problem && error.status === 503) return null;
      throw error;
    }),
    directory(),
  ]);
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
  return (
    <Showcase
      setupPending={!snapshot}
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
  );
}
