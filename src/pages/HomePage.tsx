import { RotateCcw, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FilterBar } from '../components/FilterBar';
import { Hero } from '../components/Hero';
import { MediaGrid } from '../components/MediaGrid';
import { MediaModal } from '../components/MediaModal';
import { Pagination } from '../components/Pagination';
import { TrendingRow } from '../components/TrendingRow';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useWatchlistActions } from '../hooks/useWatchlistActions';
import {
  PAGE_SIZE,
  catalog,
  filterAndSortTitles,
  getFeaturedTitles,
  getGenres,
  getTitleById,
  getTrendingTitles,
  getTypeCounts,
  isMediaFilter,
  isSortKey,
  paginate,
} from '../lib/catalog';
import type { MediaFilter, SortKey, Title } from '../types';

const FEATURED = getFeaturedTitles(catalog, 3);
const TRENDING = getTrendingTitles(catalog, 10);
const ALL_GENRES = getGenres(catalog);

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();
  const resultsRef = useRef<HTMLDivElement>(null);
  const { toggleTitle, isSaved } = useWatchlistActions();

  // ----- URL is the single source of truth for filters, page and open modal -----
  const rawType = searchParams.get('type');
  const type: MediaFilter = isMediaFilter(rawType) ? rawType : 'all';

  const rawSort = searchParams.get('sort');
  const sort: SortKey = isSortKey(rawSort) ? rawSort : 'rating';

  const rawGenre = searchParams.get('genre');
  const genre = rawGenre && ALL_GENRES.some((item) => item.name === rawGenre) ? rawGenre : 'all';

  const query = (searchParams.get('q') ?? '').slice(0, 80);
  const parsedPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const requestedPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const selectedTitle = getTitleById(searchParams.get('title')) ?? null;

  const updateParams = useCallback(
    (updates: Record<string, string | null>, options: { replace?: boolean; keepPage?: boolean } = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === '') next.delete(key);
            else next.set(key, value);
          }
          if (!options.keepPage) next.delete('page');
          return next;
        },
        { replace: options.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const filteredTitles = useMemo(
    () => filterAndSortTitles(catalog, { query, type, genre, sort }),
    [genre, query, sort, type],
  );

  const pageResult = useMemo(() => paginate(filteredTitles, requestedPage, PAGE_SIZE), [filteredTitles, requestedPage]);

  // Type counts respect the active search + genre, but not the type filter itself.
  const typeCounts = useMemo(() => {
    const base = filterAndSortTitles(catalog, { query, type: 'all', genre, sort: 'rating' });
    return getTypeCounts(base);
  }, [genre, query]);

  // If someone lands on ?page=99 (or filters shrink the result set), normalise the URL.
  useEffect(() => {
    const current = searchParams.get('page');
    if (current === null) return;
    const normalised = pageResult.page > 1 ? String(pageResult.page) : null;
    if (current !== normalised) {
      updateParams({ page: normalised }, { replace: true, keepPage: true });
    }
  }, [pageResult.page, searchParams, updateParams]);

  const hasActiveFilters = type !== 'all' || genre !== 'all' || query.trim() !== '' || sort !== 'rating';

  const handleQueryChange = (value: string) => updateParams({ q: value || null }, { replace: true });
  const handleTypeChange = (value: MediaFilter) => updateParams({ type: value === 'all' ? null : value });
  const handleGenreChange = (value: string) => updateParams({ genre: value === 'all' ? null : value });
  const handleSortChange = (value: SortKey) => updateParams({ sort: value === 'rating' ? null : value });

  const resetFilters = () => {
    updateParams({ type: null, genre: null, q: null, sort: null, page: null });
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > pageResult.totalPages || nextPage === pageResult.page) return;
    updateParams({ page: nextPage <= 1 ? null : String(nextPage) }, { keepPage: true });
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }, 60);
  };

  const openTitle = useCallback(
    (title: Title, options: { replace?: boolean } = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set('title', title.id);
          return next;
        },
        { replace: options.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const closeModal = useCallback(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('title');
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  return (
    <div className="home-page">
      <Hero slides={FEATURED} isSaved={isSaved} onOpen={openTitle} onToggleSave={toggleTitle} />

      <TrendingRow titles={TRENDING} isSaved={isSaved} onOpen={openTitle} onToggleSave={toggleTitle} />

      <section className="section library" id="library" aria-labelledby="library-title">
        <div className="container">
          <div className="section-head section-head--split library__head">
            <div>
              <p className="eyebrow">The collection</p>
              <h2 id="library-title" className="section-title">
                Explore the library
              </h2>
            </div>
            <p className="section-head__desc">
              Hand-picked films, series and anime. Filter by mood, then find your next obsession.
            </p>
          </div>

          <FilterBar
            query={query}
            type={type}
            genre={genre}
            sort={sort}
            genres={ALL_GENRES}
            typeCounts={typeCounts}
            onQueryChange={handleQueryChange}
            onTypeChange={handleTypeChange}
            onGenreChange={handleGenreChange}
            onSortChange={handleSortChange}
          />

          <div className="results-bar" ref={resultsRef}>
            <p className="results-bar__summary" aria-live="polite">
              {pageResult.totalItems === 0 ? (
                'No titles found'
              ) : (
                <>
                  Showing <strong>{pageResult.startIndex}–{pageResult.endIndex}</strong> of{' '}
                  <strong>{pageResult.totalItems}</strong> {pageResult.totalItems === 1 ? 'title' : 'titles'}
                  {hasActiveFilters ? ' matching your filters' : ''}
                </>
              )}
            </p>
            {hasActiveFilters && (
              <button type="button" className="text-button" onClick={resetFilters}>
                <RotateCcw size={14} aria-hidden="true" />
                Reset filters
              </button>
            )}
          </div>

          {pageResult.items.length > 0 ? (
            <MediaGrid titles={pageResult.items} isSaved={isSaved} onOpen={openTitle} onToggleSave={toggleTitle} />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No titles match that mix"
              message="Try a different genre, broaden the type filter, or clear your search to see everything again."
              actionLabel="Reset filters"
              onAction={resetFilters}
            />
          )}

          <Pagination page={pageResult.page} totalPages={pageResult.totalPages} onChange={handlePageChange} />
        </div>
      </section>

      <MediaModal
        title={selectedTitle}
        onClose={closeModal}
        onSelect={(nextTitle) => openTitle(nextTitle, { replace: true })}
      />
    </div>
  );
}
