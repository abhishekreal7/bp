import Showcase from "@/components/showcase";
import { board } from "@/lib/showcase";
import { absolute, directory } from "@/lib/archive";
import { Problem } from "@/lib/db";
import { Logo } from "@/components/ui";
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
  try {
    const [snapshot, items] = await Promise.all([board(), directory()]);
    return (
      <Showcase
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
        initial={JSON.parse(JSON.stringify(snapshot))}
      />
    );
  } catch (e) {
    if (!(e instanceof Problem)) throw e;
    return (
      <main className="center">
        <div className="panel pad stack">
          <Logo />
          <h1>Bid to Showcase</h1>
          <p>The showcase is being set up. Bidding will open soon.</p>
          <a href="/directory" className="btn">
            Product directory →
          </a>
          <a href="/dashboard" className="btn">
            Publisher Studio →
          </a>
        </div>
      </main>
    );
  }
}
