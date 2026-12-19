import { ArrowRight, ChevronRight, Crown } from "lucide-react";
import { PublicHeader } from "./public-header";
import { Avatar } from "./avatar";
import { EarlyBackerBadge } from "./early-backer";
import type { Listing } from "@/lib/archive";
import "@/app/leaderboard.css";
import "@/app/archive.css";

export function Archive({
  name,
  page,
  children,
}: {
  name?: string;
  page?: "digest" | "founders";
  children: React.ReactNode;
}) {
  return (
    <div className="lb theme1 archive">
      <PublicHeader page={page ?? (name ? "product" : "directory")} />
      <main className="lbWrap">
        {name && (
          <nav className="archiveCrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <ChevronRight />
            <a href="/directory">Directory</a>
            <ChevronRight />
            <span aria-current="page">{name}</span>
          </nav>
        )}
        {children}
        <footer>
          <a href="/directory">Bidapest · Product directory</a>
          <a href="/">
            Leaderboard <ArrowRight />
          </a>
        </footer>
      </main>
    </div>
  );
}

export function ProductGrid({ items }: { items: Listing[] }) {
  return (
    <div className="productGrid">
      {items.map((item) => (
        <a key={item.slug} className="archiveTile" href={"/p/" + item.slug}>
          <div className="lbTop">
            <div className="lbMark">
              <Avatar product={item} />
            </div>
            {item.current ? (
              <span className="lbGold">
                <Crown />
                #1
              </span>
            ) : (
              <ArrowRight size={17} />
            )}
          </div>
          <h3>{item.name}</h3>
          <p>{item.tagline}</p>
          <div className="lbSpotlightBadges">
            <small className="categoryBadge">{item.category}</small>
            {item.early_backer && <EarlyBackerBadge />}
          </div>
        </a>
      ))}
    </div>
  );
}
