function pageWindow(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 2);
  const end = Math.min(total - 1, current + 2);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

type PaginationProps = {
  label: string;
  page: number;
  totalPages: number;
  offset: number;
  count: number;
  total: number;
  loadingPage?: boolean;
  goToPage: (page: number) => void;
};

export function Pagination({
  label,
  page,
  totalPages,
  offset,
  count,
  total,
  loadingPage = false,
  goToPage,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="lbPagination" aria-label={label}>
      <span className="lbPageSummary" aria-live="polite">
        Showing {(offset + 1).toLocaleString("en-US")}–
        {(offset + count).toLocaleString("en-US")} of{" "}
        {total.toLocaleString("en-US")}
      </span>
      <div className="lbPageControls">
        <button
          type="button"
          className="lbPageBtn"
          disabled={page <= 1 || loadingPage}
          onClick={() => void goToPage(page - 1)}
        >
          ← Prev
        </button>
        {pageWindow(page, totalPages).map((entry, idx) =>
          entry === "ellipsis" ? (
            <span className="lbPageGap" aria-hidden="true" key={`gap-${idx}`}>
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              className={
                entry === page ? "lbPageBtn lbPageActive" : "lbPageBtn"
              }
              aria-label={`Page ${entry}`}
              aria-current={entry === page ? "page" : undefined}
              disabled={loadingPage}
              onClick={() => void goToPage(entry)}
            >
              {entry.toLocaleString("en-US")}
            </button>
          ),
        )}
        <button
          type="button"
          className="lbPageBtn"
          disabled={page >= totalPages || loadingPage}
          onClick={() => void goToPage(page + 1)}
        >
          Next →
        </button>
      </div>
    </nav>
  );
}
