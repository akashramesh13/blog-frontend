import React from "react";
import "./Pagination.scss";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (nextPage: number, scrollToTop?: boolean) => void;
  position: "top" | "bottom";
  disabled?: boolean;
  loading?: boolean;
}

function getPageNumbers(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const pages: Array<number | "ellipsis"> = [0];
  const start = Math.max(1, currentPage - 1);
  const end = Math.min(totalPages - 2, currentPage + 1);

  if (start > 1) {
    pages.push("ellipsis");
  }
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 2) {
    pages.push("ellipsis");
  }
  pages.push(totalPages - 1);
  return pages;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  position,
  disabled = false,
  loading = false,
}) => {
  if (totalPages <= 0) {
    return null;
  }

  const shouldScrollTop = position === "bottom";
  const pageItems = getPageNumbers(currentPage, totalPages);
  const padPage = (n: number) => String(n + 1).padStart(2, "0");
  const totalPad = String(Math.max(1, totalPages)).padStart(2, "0");

  return (
    <nav
      className={`typewriter-pager typewriter-pager--${position}${loading ? " is-loading" : ""}`}
      aria-label={`Pagination (${position})`}
      aria-busy={loading}
    >
      <div className="typewriter-pager__ledger">
        {loading ? (
          <progress aria-label="Loading page" className="typewriter-pager__spinner" />
        ) : (
          <span className="typewriter-pager__carriage" aria-hidden="true" />
        )}
        <span className="typewriter-pager__counter">
          SHEET {padPage(currentPage)} / {totalPad}
          {loading ? " · LOADING" : ""}
        </span>
      </div>

      <div className="typewriter-pager__keys">
        <button
          type="button"
          className="typewriter-key typewriter-key--nav"
          disabled={disabled || currentPage <= 0}
          onClick={() => onPageChange(currentPage - 1, shouldScrollTop)}
          aria-label="Previous page"
        >
          &larr; Prev
        </button>

        <div className="typewriter-pager__numbers">
          {pageItems.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`ellipsis-${idx}`} className="typewriter-pager__ellipsis" aria-hidden="true">
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={`typewriter-key ${item === currentPage ? "is-active" : ""}`}
                disabled={disabled}
                aria-current={item === currentPage ? "page" : undefined}
                aria-label={`Page ${item + 1}`}
                onClick={() => {
                  if (item !== currentPage) {
                    onPageChange(item, shouldScrollTop);
                  }
                }}
              >
                {padPage(item)}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="typewriter-key typewriter-key--nav"
          disabled={disabled || currentPage + 1 >= totalPages}
          onClick={() => onPageChange(currentPage + 1, shouldScrollTop)}
          aria-label="Next page"
        >
          Next &rarr;
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
