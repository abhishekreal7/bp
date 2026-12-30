"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Crown, Search, X } from "lucide-react";
import type { StartupDirectory } from "@/lib/startup-directories";

const FILTERS = ["All", "Free", "Freemium", "Paid", "AI"] as const;
type Filter = (typeof FILTERS)[number];

export function DirectoriesTable({ items }: { items: StartupDirectory[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "AI" && item.category !== "AI") return false;
      if (
        (filter === "Free" || filter === "Freemium" || filter === "Paid") &&
        item.pricing !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  return (
    <div className="dirsPanel">
      <div className="dirsToolbar">
        <div className="dirsFilters" role="tablist" aria-label="Filter directories">
          {FILTERS.map((label) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={filter === label}
              onClick={() => setFilter(label)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="dirsSearch">
          <Search size={14} aria-hidden="true" />
          <input
            aria-label="Search directories"
            placeholder="Search directories"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      <div className="dirsTableWrap">
        <table className="dirsTable">
          <thead>
            <tr>
              <th>Directory</th>
              <th>DR (approx.)</th>
              <th>Pricing</th>
              <th>Focus</th>
              <th className="dirsActionCol">Submit</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.domain} className={item.pinned ? "dirsPinned" : undefined}>
                <td className="dirsNameCell">
                  <div className="dirsNameTop">
                    <strong>{item.name}</strong>
                    {item.pinned && (
                      <span className="dirsPinBadge">
                        <Crown size={11} aria-hidden="true" />
                        Featured
                      </span>
                    )}
                    <span className="dirsDomain">{item.domain}</span>
                  </div>
                  <p>{item.note}</p>
                </td>
                <td>
                  <span className={item.pinned ? "dirsDr dirsDrPinned" : "dirsDr"}>
                    {item.drLabel}
                  </span>
                </td>
                <td>
                  <span
                    className={`dirsPrice dirsPrice-${item.pricing.toLowerCase()}`}
                  >
                    {item.pricing}
                  </span>
                </td>
                <td className="dirsCat">{item.category}</td>
                <td className="dirsActionCol">
                  {item.pinned ? (
                    <a className="lbPrimary dirsCta" href={item.url}>
                      List for $1 <ArrowRight size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      className="dirsSubmitLink"
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Submit <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="dirsEmpty">
                  No directories match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
