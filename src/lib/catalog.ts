import catalogData from '../data/catalog.json';
import type { CatalogFilters, MediaFilter, SortKey, Title } from '../types';

export const PAGE_SIZE = 12;

export const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'rating', label: 'Top rated' },
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
];

export const MEDIA_FILTERS: ReadonlyArray<{ value: MediaFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'series', label: 'Series' },
  { value: 'anime', label: 'Anime' },
];

export function isMediaFilter(value: string | null): value is MediaFilter {
  return value === 'all' || value === 'movie' || value === 'series' || value === 'anime';
}

export function isSortKey(value: string | null): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value);
}

/**
 * The catalogue is stored with root-relative media paths ("/media/posters/x.webp").
 * Prefixing them with Vite's BASE_URL keeps the build portable: it works at "/" in
 * development and under any base path on static hosts such as Vercel.
 */
function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${path.replace(/^\/+/, '')}`;
}

export const catalog: Title[] = (catalogData as Title[]).map((title) => ({
  ...title,
  poster: assetUrl(title.poster),
  backdrop: title.backdrop ? assetUrl(title.backdrop) : undefined,
}));

const byId = new Map(catalog.map((title) => [title.id, title]));
const bySource = new Map(catalog.map((title) => [`${title.type}:${title.sourceId}`, title]));

export function getTitleById(id: string | null | undefined): Title | undefined {
  return id ? byId.get(id) : undefined;
}

export function getTitleBySource(type: Title['type'], sourceId: number): Title | undefined {
  return bySource.get(`${type}:${sourceId}`);
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

const comparators: Record<SortKey, (a: Title, b: Title) => number> = {
  rating: (a, b) => b.rating - a.rating || b.voteCount - a.voteCount || collator.compare(a.title, b.title),
  popular: (a, b) => b.popularity - a.popularity || b.rating - a.rating,
  newest: (a, b) => b.year - a.year || b.rating - a.rating || collator.compare(a.title, b.title),
  oldest: (a, b) => a.year - b.year || b.rating - a.rating || collator.compare(a.title, b.title),
  title: (a, b) => collator.compare(a.title, b.title),
};

export function matchesQuery(title: Title, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  const haystack = [
    title.title,
    title.originalTitle ?? '',
    title.genres.join(' '),
    title.overview,
    title.director ?? '',
    title.studio ?? '',
    title.cast.join(' '),
    String(title.year),
  ]
    .join(' ')
    .toLowerCase();
  // Every whitespace-separated token must match somewhere in the record.
  return query.split(/\s+/).every((token) => haystack.includes(token));
}

/** Pure filter + sort pipeline. Never mutates the input array. */
export function filterAndSortTitles(titles: readonly Title[], filters: CatalogFilters): Title[] {
  const { query, type, genre, sort } = filters;
  return titles
    .filter((title) => {
      if (type !== 'all' && title.type !== type) return false;
      if (genre !== 'all' && !title.genres.includes(genre)) return false;
      return matchesQuery(title, query);
    })
    .sort(comparators[sort] ?? comparators.rating);
}

export interface PageResult<T> {
  items: T[];
  /** Clamped, 1-based page number. */
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
}

/** Frontend-only pagination. Out-of-range pages are clamped into a valid range. */
export function paginate<T>(items: readonly T[], requestedPage: number, pageSize = PAGE_SIZE): PageResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const rawPage = Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1;
  const page = Math.min(Math.max(1, rawPage), totalPages);
  const start = (page - 1) * safeSize;
  const end = Math.min(start + safeSize, totalItems);
  return {
    items: items.slice(start, end),
    page,
    totalPages,
    totalItems,
    pageSize: safeSize,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: end,
  };
}

export type PageToken = number | `ellipsis-${number}`;

/**
 * Compact pagination tokens, e.g. [1, "ellipsis-1", 4, 5, 6, "ellipsis-6", 9].
 * Up to 5 pages every page number is shown; longer ranges collapse to a
 * maximum of five page buttons plus ellipses so the control fits on phones.
 */
export function getPageTokens(current: number, total: number): PageToken[] {
  if (total <= 0) return [];
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);

  const safeCurrent = Math.min(Math.max(1, current), total);
  const pages = new Set<number>([1, total, safeCurrent]);
  if (safeCurrent <= 2) {
    pages.add(2);
    pages.add(3);
  } else if (safeCurrent >= total - 1) {
    pages.add(total - 2);
    pages.add(total - 1);
  } else {
    pages.add(safeCurrent - 1);
    pages.add(safeCurrent + 1);
  }

  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const tokens: PageToken[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (page - previous === 2) {
      tokens.push(previous + 1);
    } else if (page - previous > 2) {
      tokens.push(`ellipsis-${previous}`);
    }
    tokens.push(page);
    previous = page;
  }
  return tokens;
}

/** Genres ordered by how many titles use them, then alphabetically. */
export function getGenres(titles: readonly Title[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const title of titles) {
    for (const genre of title.genres) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || collator.compare(a.name, b.name));
}

export function getTypeCounts(titles: readonly Title[]): Record<MediaFilter, number> {
  const counts: Record<MediaFilter, number> = { all: titles.length, movie: 0, series: 0, anime: 0 };
  for (const title of titles) counts[title.type] += 1;
  return counts;
}

/** Titles that share a type and/or genres with the current one, ranked by overlap then rating. */
export function getRelatedTitles(current: Title, all: readonly Title[], limit = 4): Title[] {
  const currentGenres = new Set(current.genres);
  return all
    .filter((candidate) => candidate.id !== current.id)
    .map((candidate) => {
      const sharedGenres = candidate.genres.filter((genre) => currentGenres.has(genre)).length;
      const sameType = candidate.type === current.type ? 1 : 0;
      return { candidate, score: sharedGenres * 3 + sameType * 2 + candidate.rating / 10 };
    })
    .sort((a, b) => b.score - a.score || b.candidate.rating - a.candidate.rating)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

/** Ordered by popularity — powers the trending rail. */
export function getTrendingTitles(all: readonly Title[], limit = 10): Title[] {
  return [...all].sort((a, b) => b.popularity - a.popularity || b.rating - a.rating).slice(0, limit);
}

/** Titles hand-picked for the hero carousel. Falls back to the highest rated titles. */
export function getFeaturedTitles(all: readonly Title[], limit = 3): Title[] {
  const preferred: Array<[Title['type'], number]> = [
    ['movie', 157336], // Interstellar
    ['series', 1396], // Breaking Bad
    ['movie', 693134], // Dune: Part Two
  ];
  const picked = preferred
    .map(([type, sourceId]) => all.find((title) => title.type === type && title.sourceId === sourceId))
    .filter((t): t is Title => Boolean(t));
  if (picked.length > 0) return picked.slice(0, limit);
  return [...all].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

export function getCatalogStats(all: readonly Title[]) {
  const typeCounts = getTypeCounts(all);
  const genres = getGenres(all);
  const averageRating = all.length ? all.reduce((sum, title) => sum + title.rating, 0) / all.length : 0;
  return { total: all.length, typeCounts, genreCount: genres.length, averageRating };
}
