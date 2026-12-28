import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getPageTokens } from '../lib/catalog';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** Frontend-only pagination: every page is rendered from the already-filtered array. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const tokens = getPageTokens(page, totalPages);

  return (
    <nav className="pagination" aria-label={`Pagination — page ${page} of ${totalPages}`}>
      <button
        type="button"
        className="pagination__arrow"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={19} aria-hidden="true" />
      </button>

      <div className="pagination__pages">
        {tokens.map((token) =>
          typeof token === 'number' ? (
            <button
              key={token}
              type="button"
              className={`pagination__page${token === page ? ' is-active' : ''}`}
              onClick={() => onChange(token)}
              aria-label={`Page ${token}`}
              aria-current={token === page ? 'page' : undefined}
            >
              {token}
            </button>
          ) : (
            <span key={token} className="pagination__ellipsis" aria-hidden="true">
              …
            </span>
          ),
        )}
      </div>

      <button
        type="button"
        className="pagination__arrow"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
      >
        <ChevronRight size={19} aria-hidden="true" />
      </button>
    </nav>
  );
}
