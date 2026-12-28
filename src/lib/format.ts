import type { MediaType, Title } from '../types';

export const TYPE_LABELS: Record<MediaType, string> = {
  movie: 'Movie',
  series: 'Series',
  anime: 'Anime',
};

export const TYPE_LABELS_PLURAL: Record<MediaType, string> = {
  movie: 'Movies',
  series: 'Series',
  anime: 'Anime',
};

/** "2h 22m" / "48m" */
export function formatRuntime(minutes?: number): string {
  if (!minutes || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** "2008–2013" for ended shows, "2008" for films / ongoing shows. */
export function formatYearRange(title: Pick<Title, 'year' | 'endYear'>): string {
  if (title.endYear && title.endYear > title.year) {
    return `${title.year}–${title.endYear}`;
  }
  return String(title.year);
}

/** Compact vote count: 32K, 1.2M. */
export function formatVotes(votes: number): string {
  if (!Number.isFinite(votes) || votes <= 0) return '0';
  if (votes >= 1_000_000) return `${(votes / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (votes >= 1_000) return `${(votes / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(votes);
}

/** A single compact "2010 · 2h 28m" style line for cards. */
export function formatCardMeta(title: Title): string {
  const year = title.year;
  if (title.type === 'movie') {
    const runtime = formatRuntime(title.runtime);
    return runtime ? `${year} · ${runtime}` : String(year);
  }
  if (title.type === 'anime') {
    if (title.episodes && title.episodes > 1) return `${year} · ${title.episodes} eps`;
    const runtime = formatRuntime(title.runtime);
    return runtime ? `${year} · ${runtime}` : String(year);
  }
  if (title.type === 'series' && title.seasons) {
    return `${year} · ${title.seasons} ${title.seasons === 1 ? 'season' : 'seasons'}`;
  }
  return String(year);
}

/** Longer meta parts used in hero and modal. */
export function getTitleMetaParts(title: Title): string[] {
  const parts: string[] = [formatYearRange(title)];
  if (title.type === 'movie' && title.runtime) {
    parts.push(formatRuntime(title.runtime));
  }
  if (title.seasons) {
    parts.push(`${title.seasons} ${title.seasons === 1 ? 'season' : 'seasons'}`);
  }
  const isAnimeFilm = title.type === 'anime' && title.episodes === 1;
  if (isAnimeFilm) {
    const runtime = formatRuntime(title.runtime);
    if (runtime) parts.push(runtime);
  } else if (title.episodes && title.type !== 'movie') {
    parts.push(`${title.episodes} ${title.episodes === 1 ? 'episode' : 'episodes'}`);
  }
  if (title.status) parts.push(title.status);
  return parts.filter(Boolean);
}

/** Length label for the modal: "2h 28m", "5 seasons · 62 eps" or "28 eps". */
export function formatLength(title: Title): string {
  if (title.type === 'movie') return formatRuntime(title.runtime);
  if (title.type === 'anime') {
    if (title.episodes && title.episodes > 1) return `${title.episodes} eps`;
    return formatRuntime(title.runtime);
  }
  const bits: string[] = [];
  if (title.seasons) bits.push(`${title.seasons} ${title.seasons === 1 ? 'season' : 'seasons'}`);
  if (title.episodes) bits.push(`${title.episodes} eps`);
  if (bits.length === 0 && title.runtime) bits.push(`${title.runtime}m eps`);
  return bits.join(' · ');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** "Added today" / "Added 3 days ago". */
export function formatAddedAt(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Added just now';
  if (minutes < 60) return `Added ${pluralize(minutes, 'minute')} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Added ${pluralize(hours, 'hour')} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Added yesterday';
  if (days < 30) return `Added ${days} days ago`;
  return `Added ${new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;
}

/** Only allow internal, single-slash paths as post-login destinations. */
export function safeNextPath(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  if (value.startsWith('/login') || value.startsWith('/signup')) return fallback;
  return value;
}
