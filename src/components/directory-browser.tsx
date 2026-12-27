"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  LayoutGrid,
  MousePointerClick,
  Search,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Pagination } from "@/components/pagination";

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

type SortMode = "top" | "newest" | "clicks";

const PAGE_SIZE = 30;
const defaultFilters = {
  selectedCategory: "",
  tier: "all" as "all" | DirectoryTier,
  sort: "top" as SortMode,
  query: "",
};

export function DirectoryBrowser({
  items,
  categories,
}: {
  items: DirectoryRowItem[];
  categories: { name: string; count: number }[];
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const { selectedCategory, tier, sort, query } = filters;
  const [page, setPage] = useState(1);
  const resultsHeading = useRef<HTMLHeadingElement>(null);

  function updateFilters(changes: Partial<typeof defaultFilters>) {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage(1);
  }

  const tierCounts = useMemo(() => {
    const out = { leaderboard: 0, featured: 0, community: 0 };
    for (const item of items) out[item.tier] += 1;
    return out;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (selectedCategory && !item.tags.includes(selectedCategory))
        return false;
      if (tier !== "all" && item.tier !== tier) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q)
      );
    });

    const tierRank = (t: DirectoryTier) =>
      t === "leaderboard" ? 0 : t === "featured" ? 1 : 2;

    return list.sort((a, b) => {
      if (sort === "newest") {
        return Date.parse(b.listedIso) - Date.parse(a.listedIso);
      }
      if (sort === "clicks") {
        return b.clicks - a.clicks || tierRank(a.tier) - tierRank(b.tier);
      }
      return (
        Number(Boolean(b.current)) - Number(Boolean(a.current)) ||
        tierRank(a.tier) - tierRank(b.tier) ||
        b.clicks - a.clicks ||
        Date.parse(b.listedIso) - Date.parse(a.listedIso)
      );
    });
  }, [items, selectedCategory, tier, sort, query]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const offset = (currentPage - 1) * PAGE_SIZE;
  const visibleItems = filtered.slice(offset, offset + PAGE_SIZE);

  function goToPage(next: number) {
    setPage(next);
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "start" });
  }

  const hasFilters =
    selectedCategory !== "" ||
    tier !== "all" ||
    sort !== "top" ||
    query.trim() !== "";

  function resetAll() {
    updateFilters(defaultFilters);
  }

  return (
    <div className="dirCatalog">
      <div className="dirHero">
        <div className="dirHeroCopy">
          <h1>
            Product <span>directory</span>
          </h1>
          <div className="dirSearchBar" role="search">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => updateFilters({ query: e.target.value })}
              placeholder="Search products, domains or categories"
              aria-label="Search products"
            />
          </div>
        </div>
        <div className="dirArt" aria-hidden="true">
          <div className="dirFolder">
            <div className="dirPapers" />
            <div className="dirFolderFront">
              <LayoutGrid />
            </div>
          </div>
        </div>
      </div>

      <div className="dirMain">
        <div className="dirFilters">
          <h2 ref={resultsHeading} tabIndex={-1} aria-live="polite">
            {selectedCategory || "All products"} <span>{filtered.length}</span>
          </h2>
          {hasFilters && (
            <button type="button" className="dirResetBtn" onClick={resetAll}>
              Reset
            </button>
          )}
          <div className="dirSelect dirCategorySelect">
            <select
              className="dirFilterSelect"
              value={selectedCategory}
              onChange={(e) =>
                updateFilters({ selectedCategory: e.target.value })
              }
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map(({ name, count }) => (
                <option key={name} value={name}>
                  {name} ({count})
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </div>
          <div className="dirSelect">
            <select
              className="dirFilterSelect"
              value={tier}
              onChange={(e) =>
                updateFilters({
                  tier: e.target.value as "all" | DirectoryTier,
                })
              }
              aria-label="Filter by listing type"
            >
              <option value="all">All listings</option>
              {tierCounts.leaderboard > 0 && (
                <option value="leaderboard">
                  Leaderboard ({tierCounts.leaderboard})
                </option>
              )}
              {tierCounts.featured > 0 && (
                <option value="featured">
                  Featured ({tierCounts.featured})
                </option>
              )}
              {tierCounts.community > 0 && (
                <option value="community">
                  Community ({tierCounts.community})
                </option>
              )}
            </select>
            <ChevronDown aria-hidden="true" />
          </div>
          <div className="dirSelect">
            <select
              className="dirFilterSelect"
              value={sort}
              onChange={(e) =>
                updateFilters({ sort: e.target.value as SortMode })
              }
              aria-label="Sort products"
            >
              <option value="top">Sort: Top ranked</option>
              <option value="newest">Sort: Newest</option>
              <option value="clicks">Sort: Most clicks</option>
            </select>

            <ChevronDown aria-hidden="true" />
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="dirCardGrid">
            {visibleItems.map((item) => (
              <a
                key={item.id}
                href={item.detailHref}
                target={item.isExternalDetail ? "_blank" : undefined}
                rel={item.isExternalDetail ? "noopener" : undefined}
                className="dirProductCard"
                data-tone={item.domain.charCodeAt(0) % 4}
              >
                <div className="dirCardTop">
                  <span className="lbMark dirCardIcon">
                    <Avatar product={item} />
                  </span>
                  <div className="dirCardHeading">
                    <strong className="dirCardTitle">{item.name}</strong>
                    <span className="dirCardDomain">{item.domain}</span>
                  </div>
                  <span className="dirOpen">
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </div>

                <p className="dirCardDesc">{item.tagline}</p>

                <div className="dirCardMeta">
                  <div className="dirCardTags">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span className="dirCardTag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="dirCardStat">
                    {item.tier !== "community" ? (
                      <>
                        <MousePointerClick size={13} aria-hidden="true" />
                        {item.clicks.toLocaleString("en-US")}
                        {item.clicks === 1 ? " click" : " clicks"}
                      </>
                    ) : (
                      "Badge"
                    )}
                  </span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="dirEmptyState">
            <p>No products match your filters.</p>
            <button type="button" className="dirResetBtn" onClick={resetAll}>
              Reset filters
            </button>
          </div>
        )}
        <Pagination
          label="Directory pages"
          page={currentPage}
          totalPages={totalPages}
          offset={offset}
          count={visibleItems.length}
          total={filtered.length}
          goToPage={goToPage}
        />
      </div>
    </div>
  );
}
