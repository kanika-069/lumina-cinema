import { describe, expect, it } from 'vitest';
import {
  PAGE_SIZE,
  catalog,
  filterAndSortTitles,
  getCatalogStats,
  getFeaturedTitles,
  getGenres,
  getPageTokens,
  getRelatedTitles,
  getTitleById,
  getTitleBySource,
  getTrendingTitles,
  getTypeCounts,
  matchesQuery,
  paginate,
} from './catalog';

const filters = (overrides: Partial<Parameters<typeof filterAndSortTitles>[1]> = {}) => ({
  query: '',
  type: 'all' as const,
  genre: 'all',
  sort: 'rating' as const,
  ...overrides,
});

describe('catalogue data', () => {
  it('contains 66 unique, complete titles across all three media types', () => {
    expect(catalog).toHaveLength(66);
    expect(new Set(catalog.map((title) => title.id)).size).toBe(66);
    expect(catalog.filter((t) => t.type === 'movie')).toHaveLength(24);
    expect(catalog.filter((t) => t.type === 'series')).toHaveLength(22);
    expect(catalog.filter((t) => t.type === 'anime')).toHaveLength(20);

    for (const title of catalog) {
      expect(title.title.length).toBeGreaterThan(0);
      expect(title.genres.length).toBeGreaterThan(0);
      expect(title.rating).toBeGreaterThanOrEqual(0);
      expect(title.rating).toBeLessThanOrEqual(10);
      expect(title.year).toBeGreaterThan(1900);
      expect(title.overview.length).toBeGreaterThan(20);
      expect(title.poster).toMatch(/media\/posters\/.+\.webp$/);
      expect(title.backdrop).toMatch(/media\/backdrops\/.+\.webp$/);
    }
  });

  it('indexes titles by id and upstream source id', () => {
    expect(getTitleById('interstellar')?.title).toBe('Interstellar');
    expect(getTitleById('missing')).toBeUndefined();
    expect(getTitleBySource('movie', 157336)?.id).toBe('interstellar');
    expect(getTitleBySource('anime', 46474)?.title).toContain('Frieren');
    expect(getTitleBySource('series', 1396)?.id).toBe('breaking-bad');
    expect(getTitleBySource('movie', 1396)).toBeUndefined();
  });

  it('reports type counts and catalogue statistics', () => {
    expect(getTypeCounts(catalog)).toEqual({ all: 66, movie: 24, series: 22, anime: 20 });
    const stats = getCatalogStats(catalog);
    expect(stats.total).toBe(66);
    expect(stats.genreCount).toBeGreaterThan(10);
    expect(stats.averageRating).toBeGreaterThan(7);
    expect(stats.averageRating).toBeLessThan(9);
  });
});

describe('filterAndSortTitles', () => {
  it('filters by media type', () => {
    const movies = filterAndSortTitles(catalog, filters({ type: 'movie' }));
    expect(movies).toHaveLength(24);
    expect(movies.every((title) => title.type === 'movie')).toBe(true);
  });

  it('filters by genre', () => {
    const anime = filterAndSortTitles(catalog, filters({ type: 'anime', genre: 'Science Fiction' }));
    expect(anime.length).toBeGreaterThan(0);
    expect(anime.every((title) => title.type === 'anime' && title.genres.includes('Science Fiction'))).toBe(true);
  });

  it('combines type, genre and search query', () => {
    const results = filterAndSortTitles(
      catalog,
      filters({ type: 'movie', genre: 'Science Fiction', query: 'nolan' }),
    );
    expect(results.map((title) => title.id)).toEqual(['interstellar', 'inception']);
  });

  it('matches every whitespace-separated token across title, people and overview', () => {
    const interstellar = getTitleById('interstellar')!;
    expect(matchesQuery(interstellar, '')).toBe(true);
    expect(matchesQuery(interstellar, '  NOLAN  space ')).toBe(true);
    expect(matchesQuery(interstellar, 'nolan horror')).toBe(false);
    expect(matchesQuery(interstellar, '2014')).toBe(true);
  });

  it('sorts by rating (highest first) across the whole catalogue', () => {
    const sorted = filterAndSortTitles(catalog, filters());
    expect(sorted[0].id).toBe('breaking-bad');
    for (let index = 1; index < sorted.length; index += 1) {
      expect(sorted[index - 1].rating).toBeGreaterThanOrEqual(sorted[index].rating);
    }
  });

  it('sorts movies by rating and exposes the expected podium', () => {
    const movies = filterAndSortTitles(catalog, filters({ type: 'movie', sort: 'rating' }));
    expect(movies.slice(0, 3).map((title) => title.id)).toEqual([
      'the-shawshank-redemption',
      'the-godfather',
      'the-dark-knight',
    ]);
  });

  it('supports newest, oldest, title A–Z and popularity sorts', () => {
    expect(filterAndSortTitles(catalog, filters({ type: 'movie', sort: 'newest' }))[0].id).toBe('dune-part-two');
    expect(filterAndSortTitles(catalog, filters({ sort: 'oldest' }))[0].id).toBe('the-godfather');
    expect(filterAndSortTitles(catalog, filters({ sort: 'title' }))[0].id).toBe('arcane');

    const popular = filterAndSortTitles(catalog, filters({ sort: 'popular' }));
    for (let index = 1; index < popular.length; index += 1) {
      expect(popular[index - 1].popularity).toBeGreaterThanOrEqual(popular[index].popularity);
    }
  });

  it('returns an empty array when nothing matches and never mutates the input', () => {
    const before = catalog.map((title) => title.id);
    expect(filterAndSortTitles(catalog, filters({ query: 'no-such-title-anywhere' }))).toEqual([]);
    filterAndSortTitles(catalog, filters({ sort: 'title', query: 'the' }));
    expect(catalog.map((title) => title.id)).toEqual(before);
  });
});

describe('paginate (frontend-only pagination)', () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1);

  it('slices the requested page without touching a server', () => {
    const page2 = paginate(items, 2, 10);
    expect(page2).toMatchObject({
      items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      page: 2,
      totalPages: 3,
      totalItems: 25,
      pageSize: 10,
      startIndex: 11,
      endIndex: 20,
    });
  });

  it('handles a partial last page', () => {
    const last = paginate(items, 3, 10);
    expect(last.items).toEqual([21, 22, 23, 24, 25]);
    expect(last.endIndex).toBe(25);
    expect(last.startIndex).toBe(21);
  });

  it('clamps page numbers below 1 and above the last page', () => {
    expect(paginate(items, 0, 10).page).toBe(1);
    expect(paginate(items, -7, 10).page).toBe(1);
    expect(paginate(items, 99, 10).page).toBe(3);
    expect(paginate(items, 99, 10).items).toEqual([21, 22, 23, 24, 25]);
    expect(paginate(items, Number.NaN, 10).page).toBe(1);
  });

  it('returns a safe empty page for an empty result set', () => {
    expect(paginate([], 4, PAGE_SIZE)).toEqual({
      items: [],
      page: 1,
      totalPages: 1,
      totalItems: 0,
      pageSize: PAGE_SIZE,
      startIndex: 0,
      endIndex: 0,
    });
  });

  it('paginates the full catalogue into 6 pages of 12 with 6 titles on the last page', () => {
    const first = paginate(catalog, 1, PAGE_SIZE);
    expect(first.totalPages).toBe(6);
    expect(first.items).toHaveLength(12);
    expect(first.startIndex).toBe(1);
    expect(first.endIndex).toBe(12);

    const last = paginate(catalog, 6, PAGE_SIZE);
    expect(last.items).toHaveLength(6);
    expect(last.startIndex).toBe(61);
    expect(last.endIndex).toBe(66);
  });
});

describe('getPageTokens', () => {
  it('lists every page for short ranges', () => {
    expect(getPageTokens(1, 1)).toEqual([1]);
    expect(getPageTokens(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageTokens(1, 0)).toEqual([]);
  });

  it('collapses long ranges near the start', () => {
    expect(getPageTokens(1, 12)).toEqual([1, 2, 3, 'ellipsis-3', 12]);
    expect(getPageTokens(2, 12)).toEqual([1, 2, 3, 'ellipsis-3', 12]);
  });

  it('keeps a window around the current page in the middle', () => {
    expect(getPageTokens(6, 12)).toEqual([1, 'ellipsis-1', 5, 6, 7, 'ellipsis-7', 12]);
  });

  it('collapses long ranges near the end', () => {
    expect(getPageTokens(12, 12)).toEqual([1, 'ellipsis-1', 10, 11, 12]);
    expect(getPageTokens(11, 12)).toEqual([1, 'ellipsis-1', 10, 11, 12]);
  });

  it('keeps the 6-page catalogue compact near the edges and lists all pages in the middle', () => {
    expect(getPageTokens(1, 6)).toEqual([1, 2, 3, 'ellipsis-3', 6]);
    expect(getPageTokens(3, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(getPageTokens(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(getPageTokens(6, 6)).toEqual([1, 'ellipsis-1', 4, 5, 6]);
  });
});

describe('discovery helpers', () => {
  it('orders genres by frequency then name', () => {
    const genres = getGenres(catalog);
    expect(genres[0].name).toBe('Drama');
    for (let index = 1; index < genres.length; index += 1) {
      expect(genres[index - 1].count).toBeGreaterThanOrEqual(genres[index].count);
    }
  });

  it('returns four related titles that never include the current one', () => {
    const current = getTitleById('interstellar')!;
    const related = getRelatedTitles(current, catalog, 4);
    expect(related).toHaveLength(4);
    expect(related.every((title) => title.id !== current.id)).toBe(true);
    expect(new Set(related.map((title) => title.id)).size).toBe(4);
    const sharesGenre = related.some((title) => title.genres.some((genre) => current.genres.includes(genre)));
    expect(sharesGenre).toBe(true);
  });

  it('builds a popularity-ordered trending list', () => {
    const trending = getTrendingTitles(catalog, 10);
    expect(trending).toHaveLength(10);
    for (let index = 1; index < trending.length; index += 1) {
      expect(trending[index - 1].popularity).toBeGreaterThanOrEqual(trending[index].popularity);
    }
  });

  it('picks the three featured slides in a deliberate movie / series / movie mix', () => {
    const featured = getFeaturedTitles(catalog, 3);
    expect(featured.map((title) => title.id)).toEqual(['interstellar', 'breaking-bad', 'dune-part-two']);
  });
});
