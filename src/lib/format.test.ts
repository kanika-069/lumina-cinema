import { describe, expect, it } from 'vitest';
import {
  firstName,
  formatAddedAt,
  formatCardMeta,
  formatLength,
  formatRuntime,
  formatVotes,
  formatYearRange,
  getInitials,
  getTitleMetaParts,
  pluralize,
  safeNextPath,
} from './format';
import { getTitleById } from './catalog';

describe('runtime and year formatting', () => {
  it('formats minutes as hours and minutes', () => {
    expect(formatRuntime(142)).toBe('2h 22m');
    expect(formatRuntime(169)).toBe('2h 49m');
    expect(formatRuntime(48)).toBe('48m');
    expect(formatRuntime(120)).toBe('2h');
    expect(formatRuntime(0)).toBe('');
    expect(formatRuntime(undefined)).toBe('');
  });

  it('formats year ranges only when an end year adds information', () => {
    expect(formatYearRange({ year: 2008, endYear: 2013 })).toBe('2008–2013');
    expect(formatYearRange({ year: 2024 })).toBe('2024');
    expect(formatYearRange({ year: 2022, endYear: 2022 })).toBe('2022');
  });

  it('builds card, length and meta strings for each media type', () => {
    const interstellar = getTitleById('interstellar')!;
    const breakingBad = getTitleById('breaking-bad')!;
    const frieren = getTitleById('frieren-beyond-journeys-end')!;
    const yourName = getTitleById('your-name')!;

    expect(formatCardMeta(interstellar)).toBe('2014 · 2h 49m');
    expect(formatCardMeta(breakingBad)).toBe('2008 · 5 seasons');
    expect(formatCardMeta(frieren)).toBe('2023 · 28 eps');
    expect(formatCardMeta(yourName)).toBe('2016 · 1h 46m');

    expect(formatLength(interstellar)).toBe('2h 49m');
    expect(formatLength(breakingBad)).toBe('5 seasons · 62 eps');
    expect(formatLength(frieren)).toBe('28 eps');
    expect(formatLength(yourName)).toBe('1h 46m');
    expect(getTitleMetaParts(breakingBad)).toEqual(['2008–2013', '5 seasons', '62 episodes', 'Ended']);
  });
});

describe('numbers and text', () => {
  it('compacts vote counts', () => {
    expect(formatVotes(0)).toBe('0');
    expect(formatVotes(842)).toBe('842');
    expect(formatVotes(19424)).toBe('19.4K');
    expect(formatVotes(32000)).toBe('32K');
    expect(formatVotes(1_250_000)).toBe('1.3M');
    expect(formatVotes(2_000_000)).toBe('2M');
  });

  it('derives initials and a short first name', () => {
    expect(getInitials('Alex Mercer')).toBe('AM');
    expect(getInitials('Riya')).toBe('RI');
    expect(getInitials('  ')).toBe('?');
    expect(firstName('Alex Mercer')).toBe('Alex');
  });

  it('pluralizes labels', () => {
    expect(pluralize(1, 'title')).toBe('1 title');
    expect(pluralize(2, 'title')).toBe('2 titles');
    expect(pluralize(1, 'series', 'series')).toBe('1 series');
  });

  it('describes when a title was added', () => {
    const now = new Date('2026-06-01T12:00:00Z').getTime();
    expect(formatAddedAt(now - 10_000, now)).toBe('Added just now');
    expect(formatAddedAt(now - 5 * 60_000, now)).toBe('Added 5 minutes ago');
    expect(formatAddedAt(now - 3 * 3_600_000, now)).toBe('Added 3 hours ago');
    expect(formatAddedAt(now - 26 * 3_600_000, now)).toBe('Added yesterday');
    expect(formatAddedAt(now - 4 * 86_400_000, now)).toBe('Added 4 days ago');
    expect(formatAddedAt(now - 90 * 86_400_000, now)).toMatch(/^Added /);
  });
});

describe('safeNextPath', () => {
  it('accepts internal destinations and rejects open redirects or auth loops', () => {
    expect(safeNextPath('/watchlist')).toBe('/watchlist');
    expect(safeNextPath('/?type=anime&title=frieren-beyond-journeys-end')).toBe(
      '/?type=anime&title=frieren-beyond-journeys-end',
    );
    expect(safeNextPath(null)).toBe('/');
    expect(safeNextPath('')).toBe('/');
    expect(safeNextPath('https://evil.example')).toBe('/');
    expect(safeNextPath('//evil.example')).toBe('/');
    expect(safeNextPath('/login?next=/watchlist')).toBe('/');
    expect(safeNextPath('/signup')).toBe('/');
    expect(safeNextPath('watchlist')).toBe('/');
  });
});
