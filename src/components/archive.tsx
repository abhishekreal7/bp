import { splitTags } from "@/lib/shared";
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
  page?: "digest" | "founders" | "hall-of-fame";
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
        <footer className="lbFooter">
          <a href="/" className="lbFooterBrand">
            © 2026 Bidapest
          </a>
          <nav className="lbFooterLinks" aria-label="Footer">
            <a href="/directory">Directory</a>
            <a href="/directories">Launch list</a>
            <a href="/pricing">Pricing</a>
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="/contact">Contact</a>
          </nav>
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
            {splitTags(item.category).map(tag => <small className="categoryBadge" key={tag}>{tag}</small>)}
            {item.early_backer && <EarlyBackerBadge />}
          </div>
        </a>
      ))}
    </div>
  );
}
