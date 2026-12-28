import { Bookmark, BookmarkX, ChevronDown, Clapperboard, SearchX, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { MediaGrid } from '../components/MediaGrid';
import { MediaModal } from '../components/MediaModal';
import { useAuth } from '../context/AuthContext';
import { useWatchlist } from '../context/WatchlistContext';
import { useWatchlistActions } from '../hooks/useWatchlistActions';
import { getTitleById, getTypeCounts } from '../lib/catalog';
import { TYPE_LABELS_PLURAL, firstName, pluralize } from '../lib/format';
import type { MediaFilter, Title } from '../types';

type WatchlistSort = 'recent' | 'rating' | 'newest' | 'title';

const WATCHLIST_SORT_OPTIONS: ReadonlyArray<{ value: WatchlistSort; label: string }> = [
  { value: 'recent', label: 'Recently added' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'newest', label: 'Newest release' },
  { value: 'title', label: 'Title A–Z' },
];

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

interface SavedItem {
  title: Title;
  addedAt: number;
}

export function WatchlistPage() {
  const { currentUser } = useAuth();
  const { entries } = useWatchlist();
  const { toggleTitle, isSaved } = useWatchlistActions();
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState<MediaFilter>('all');
  const [sort, setSort] = useState<WatchlistSort>('recent');
  const [selectedTitle, setSelectedTitle] = useState<Title | null>(null);

  const savedItems = useMemo<SavedItem[]>(
    () =>
      entries.flatMap((entry) => {
        const title = getTitleById(entry.titleId);
        return title ? [{ title, addedAt: entry.addedAt }] : [];
      }),
    [entries],
  );

  const typeCounts = useMemo(
    () => getTypeCounts(savedItems.map((item) => item.title)),
    [savedItems],
  );

  const stats = useMemo(() => {
    const titles = savedItems.map((item) => item.title);
    if (titles.length === 0) return null;
    const average = titles.reduce((sum, title) => sum + title.rating, 0) / titles.length;
    const genreCounts = new Map<string, number>();
    for (const title of titles) {
      for (const genre of title.genres) genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
    }
    const topGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '—';
    return { average, topGenre };
  }, [savedItems]);

  const visibleItems = useMemo(() => {
    const items = savedItems.filter((item) => typeFilter === 'all' || item.title.type === typeFilter);
    return [...items].sort((a, b) => {
      switch (sort) {
        case 'rating':
          return b.title.rating - a.title.rating || b.addedAt - a.addedAt;
        case 'newest':
          return b.title.year - a.title.year || b.title.rating - a.title.rating;
        case 'title':
          return collator.compare(a.title.title, b.title.title);
        case 'recent':
        default:
          return b.addedAt - a.addedAt;
      }
    });
  }, [savedItems, sort, typeFilter]);

  const leadTitle = savedItems[0]?.title;
  const heroImage = leadTitle?.backdrop ?? leadTitle?.poster;

  const openTitle = (title: Title) => setSelectedTitle(title);

  return (
    <div className="watchlist-page">
      <section className="page-hero page-hero--watchlist" aria-labelledby="watchlist-title">
        {heroImage && (
          <div
            className="page-hero__bg"
            style={{ backgroundImage: `url("${heroImage}")` }}
            aria-hidden="true"
          />
        )}
        <div className="page-hero__scrim" aria-hidden="true" />
        <div className="container page-hero__inner">
          <p className="eyebrow">
            <span className="eyebrow__spark" aria-hidden="true" />
            Your collection
          </p>
          <h1 id="watchlist-title" className="page-hero__title">
            Watchlist
          </h1>
          <p className="page-hero__desc">
            {currentUser ? `${firstName(currentUser.name)}, ` : ''}
            {savedItems.length === 0
              ? 'a blank canvas for your next great watch.'
              : `you have ${pluralize(savedItems.length, 'title')} saved for later.`}
          </p>

          {stats && (
            <dl className="watchlist-stats">
              <div className="watchlist-stat">
                <dt>
                  <Bookmark size={15} aria-hidden="true" />
                  Saved titles
                </dt>
                <dd>{savedItems.length}</dd>
              </div>
              <div className="watchlist-stat">
                <dt>
                  <Star size={15} aria-hidden="true" />
                  Average rating
                </dt>
                <dd>{stats.average.toFixed(1)}</dd>
              </div>
              <div className="watchlist-stat">
                <dt>
                  <Clapperboard size={15} aria-hidden="true" />
                  Top genre
                </dt>
                <dd>{stats.topGenre}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      <section className="section watchlist-section" aria-labelledby="watchlist-collection-title">
        <div className="container">
          <h2 id="watchlist-collection-title" className="sr-only">
            Saved titles
          </h2>

          {savedItems.length === 0 ? (
            <div className="watchlist-empty">
              <EmptyState
                icon={BookmarkX}
                title="Your watchlist is waiting for its first scene"
                message="Tap the bookmark on any film, series or anime and it will be kept here for your next movie night."
                actionLabel="Discover titles"
                onAction={() => navigate('/')}
              />
            </div>
          ) : (
            <>
              <div className="watchlist-toolbar">
                <div className="segmented segmented--compact" role="group" aria-label="Filter watchlist by type">
                  {(['all', 'movie', 'series', 'anime'] as MediaFilter[]).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      className={`segmented__option${typeFilter === filter ? ' is-active' : ''}`}
                      aria-pressed={typeFilter === filter}
                      onClick={() => setTypeFilter(filter)}
                    >
                      <span>{filter === 'all' ? 'All' : TYPE_LABELS_PLURAL[filter]}</span>{' '}
                      <span className="segmented__count">{typeCounts[filter]}</span>
                    </button>
                  ))}
                </div>

                <div className="sort-field sort-field--compact">
                  <label htmlFor="watchlist-sort" className="sort-field__label">
                    <span>Sort by</span>
                  </label>
                  <div className="select-wrap">
                    <select
                      id="watchlist-sort"
                      className="select-wrap__select"
                      value={sort}
                      onChange={(event) => setSort(event.target.value as WatchlistSort)}
                    >
                      {WATCHLIST_SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="select-wrap__chevron" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <div className="results-bar">
                <p className="results-bar__summary" aria-live="polite">
                  Showing <strong>{visibleItems.length}</strong> of <strong>{savedItems.length}</strong>{' '}
                  {savedItems.length === 1 ? 'saved title' : 'saved titles'}
                  {typeFilter !== 'all' ? ` · ${TYPE_LABELS_PLURAL[typeFilter]}` : ''}
                </p>
              </div>

              {visibleItems.length > 0 ? (
                <MediaGrid
                  titles={visibleItems.map((item) => item.title)}
                  isSaved={isSaved}
                  onOpen={openTitle}
                  onToggleSave={toggleTitle}
                />
              ) : (
                <EmptyState
                  compact
                  icon={SearchX}
                  title={`No ${typeFilter === 'all' ? 'titles' : TYPE_LABELS_PLURAL[typeFilter].toLowerCase()} in your watchlist yet`}
                  message="Try another type filter, or head back to the library to add something new."
                  actionLabel="Show all saved"
                  onAction={() => setTypeFilter('all')}
                />
              )}
            </>
          )}
        </div>
      </section>

      <MediaModal title={selectedTitle} onClose={() => setSelectedTitle(null)} onSelect={setSelectedTitle} />
    </div>
  );
}
