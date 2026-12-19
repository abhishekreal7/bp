import { notFound } from "next/navigation";
import { profile } from "@/lib/archive";
import { board } from "@/lib/showcase";
import { Logo } from "@/components/ui";
import Reclaim from "./reclaim";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Reclaim #1 | Bidapest Publisher Studio",
  robots: { index: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = await profile((await params).slug);
  if (!p?.spotlight) notFound();
  const b = await board();
  return (
    <main
      className="theme1 center"
      style={{ background: "var(--bg)", color: "var(--ink)" }}
    >
      <div className="panel pad stack">
        <Logo />
        <small>Publisher Studio</small>
        <h1>{p.name}</h1>
        {p.current ? (
          <p>You’re already #1.</p>
        ) : b.reserved || !b.connected ? (
          <p>Checkout is unavailable. Please refresh in a moment.</p>
        ) : (
          <Reclaim
            auction={JSON.parse(JSON.stringify(b.auction))}
            product={{
              name: p.name,
              url: p.url,
              logo: p.logo || "",
              tagline: p.tagline,
              category: p.category,
              description: p.description || "",
            }}
          />
        )}
        <a href="/">Back to leaderboard →</a>
      </div>
    </main>
  );
}
