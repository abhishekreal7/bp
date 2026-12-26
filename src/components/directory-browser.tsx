"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, Search, X } from "lucide-react";
import { Avatar } from "@/components/avatar";

export type DirectoryTier = "leaderboard" | "featured" | "community";

export type DirectoryRowItem = {
  id: string;
  name: string;
  domain: string;
  url: string;
  detailHref: string;
  isExternalDetail: boolean;
  logo: string | null;
  tagline: string;
  category: string;
  tags: string[];
  tier: DirectoryTier;
  rank?: number;
  current?: boolean;
  clicks: number;
  listedIso: string;
  listedShort: string;
};

const TIER_FILTERS: { id: "all" | DirectoryTier; label: string }[] = [
  { id: "all", label: "All" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "featured", label: "Featured" },
  { id: "community", label: "Community" },
];

export function DirectoryBrowser({
  items,
  categories,
}: {
  items: DirectoryRowItem[];
  categories: string[];
}) {
  const [tier, setTier] = useState<"all" | DirectoryTier>("all");
  const [category, setCategory] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  const counts = useMemo(() => {
    const out = { all: items.length, leaderboard: 0, featured: 0, community: 0 };
    for (const item of items) out[item.tier] += 1;
    return out;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (tier !== "all" && item.tier !== tier) return false;
      if (category && !item.tags.includes(category)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, tier, category, query]);

  const hasFilters = tier !== "all" || category !== "" || query.trim() !== "";

  return (
    <section className="bdTableCard" aria-label="Directory listings">
      <div className="bdTableTop">
        <div className="bdTableTitle">
          <h2>Products</h2>
          <span className="bdCountPill">{filtered.length}</span>
        </div>

        <div className="bdTableControls">
          <label className="bdSearch" aria-label="Search products">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products..."
            />
            {query && (
              <button
                type="button"
                className="bdSearchClear"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </label>

          {categories.length > 0 && (
            <select
              className="bdSelect"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          <div className="bdSegments" role="tablist" aria-label="Filter by tier">
            {TIER_FILTERS.filter((f) => f.id === "all" || counts[f.id] > 0).map(
              (f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={tier === f.id}
                  className={tier === f.id ? "bdSeg isActive" : "bdSeg"}
                  onClick={() => setTier(f.id)}
                >
                  {f.label}
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      <div className="bdTableWrap">
        <table className="bdTable">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Status</th>
              <th className="isNum">Clicks</th>
              <th>Listed</th>
              <th className="isActions" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((item) => {
                const statusLabel = item.current
                  ? "#1 Spotlight"
                  : item.tier === "leaderboard"
                    ? "Listed"
                    : item.tier === "featured"
                      ? "Featured"
                      : "Badge";
                const statusClass = item.current
                  ? "bdStatus isTop"
                  : item.tier === "featured"
                    ? "bdStatus isFeatured"
                    : item.tier === "community"
                      ? "bdStatus isBadge"
                      : "bdStatus isListed";
                return (
                  <tr key={item.id}>
                    <td>
                      <a
                        className="bdProductCell"
                        href={item.detailHref}
                        target={item.isExternalDetail ? "_blank" : undefined}
                        rel={item.isExternalDetail ? "noopener" : undefined}
                      >
                        <span className="bdAvatar">
                          <Avatar product={item} />
                        </span>
                        <span className="bdProductMeta">
                          <strong>{item.name}</strong>
                          <small>{item.domain}</small>
                        </span>
                      </a>
                    </td>
                    <td>
                      <span className="bdCatCell">{item.tags[0] || item.category}</span>
                    </td>
                    <td>
                      <span className={statusClass}>{statusLabel}</span>
                    </td>
                    <td className="isNum bdNumCell">
                      {item.tier === "community"
                        ? "—"
                        : item.clicks.toLocaleString("en-US")}
                    </td>
                    <td className="bdDateCell">{item.listedShort}</td>
                    <td className="isActions">
                      <div className="bdRowActions">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener sponsored"
                          className="bdIconBtn"
                          title={`Visit ${item.domain}`}
                          aria-label={`Visit ${item.name}`}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                        {!item.isExternalDetail && (
                          <a
                            href={item.detailHref}
                            className="bdIconBtn isSolid"
                            title={`View ${item.name} profile`}
                            aria-label={`View ${item.name} profile`}
                          >
                            <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="bdEmptyRow">
                  No products match your filters.{" "}
                  {hasFilters && (
                    <button
                      type="button"
                      className="bdResetLink"
                      onClick={() => {
                        setTier("all");
                        setCategory("");
                        setQuery("");
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
