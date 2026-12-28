import { ArrowUpDown, ChevronDown, Search, X } from 'lucide-react';
import { MEDIA_FILTERS, SORT_OPTIONS } from '../lib/catalog';
import type { MediaFilter, SortKey } from '../types';

interface FilterBarProps {
  query: string;
  type: MediaFilter;
  genre: string;
  sort: SortKey;
  genres: ReadonlyArray<{ name: string; count: number }>;
  typeCounts: Record<MediaFilter, number>;
  onQueryChange: (query: string) => void;
  onTypeChange: (type: MediaFilter) => void;
  onGenreChange: (genre: string) => void;
  onSortChange: (sort: SortKey) => void;
}

export function FilterBar({
  query,
  type,
  genre,
  sort,
  genres,
  typeCounts,
  onQueryChange,
  onTypeChange,
  onGenreChange,
  onSortChange,
}: FilterBarProps) {
  return (
    <div className="filter-panel" role="search" aria-label="Filter the library">
      <div className="filter-panel__top">
        <div className="search-field">
          <Search size={18} className="search-field__icon" aria-hidden="true" />
          <label htmlFor="library-search" className="sr-only">
            Search titles, genres, directors or cast
          </label>
          <input
            id="library-search"
            type="search"
            className="search-field__input"
            placeholder="Search titles, genres, directors…"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            maxLength={80}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-field__clear"
              aria-label="Clear search"
              onClick={() => onQueryChange('')}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="sort-field">
          <label htmlFor="library-sort" className="sort-field__label">
            <ArrowUpDown size={15} aria-hidden="true" />
            <span>Sort by</span>
          </label>
          <div className="select-wrap">
            <select
              id="library-sort"
              className="select-wrap__select"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as SortKey)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="select-wrap__chevron" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="filter-panel__row">
        <div className="segmented" role="group" aria-label="Filter by type">
          {MEDIA_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`segmented__option${type === filter.value ? ' is-active' : ''}`}
              aria-pressed={type === filter.value}
              onClick={() => onTypeChange(filter.value)}
            >
              <span>{filter.label}</span>{' '}
              <span className="segmented__count">{typeCounts[filter.value]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-panel__row filter-panel__row--genres">
        <span className="filter-panel__label" id="genre-filter-label">
          Genre
        </span>
        <div className="chip-row" role="group" aria-labelledby="genre-filter-label">
          <button
            type="button"
            className={`chip${genre === 'all' ? ' is-active' : ''}`}
            aria-pressed={genre === 'all'}
            onClick={() => onGenreChange('all')}
          >
            All genres
          </button>
          {genres.map((item) => (
            <button
              key={item.name}
              type="button"
              className={`chip${genre === item.name ? ' is-active' : ''}`}
              aria-pressed={genre === item.name}
              onClick={() => onGenreChange(item.name)}
            >
              {item.name}{' '}
              <span className="chip__count">{item.count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
