export type MediaType = 'movie' | 'series' | 'anime';

export type MediaFilter = 'all' | MediaType;

export type SortKey = 'rating' | 'popular' | 'newest' | 'oldest' | 'title';

export interface Title {
  /** URL-safe unique identifier, e.g. "movie-157336" or a readable slug. */
  id: string;
  /** Identifier in the upstream catalogue (TMDB or AniList). */
  sourceId: number;
  title: string;
  originalTitle?: string;
  type: MediaType;
  genres: string[];
  year: number;
  endYear?: number;
  /** Normalised to a 0–10 scale. */
  rating: number;
  voteCount: number;
  /** Minutes. For films this is total runtime; for shows it is episode length. */
  runtime?: number;
  seasons?: number;
  episodes?: number;
  status: string;
  overview: string;
  tagline?: string;
  poster: string;
  backdrop?: string;
  director?: string;
  cast: string[];
  country?: string;
  ageRating?: string;
  studio?: string;
  /** Higher means more popular. Used by the "Most popular" sort and trending rail. */
  popularity: number;
  source: 'TMDB' | 'Kitsu';
}

export interface WatchlistEntry {
  titleId: string;
  addedAt: number;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  salt: string;
  passwordHash: string;
}

export interface AuthState {
  users: StoredUser[];
  session: { userId: string } | null;
}

export interface CatalogFilters {
  query: string;
  type: MediaFilter;
  genre: string;
  sort: SortKey;
}

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastInput {
  message: string;
  tone?: ToastTone;
  action?: ToastAction;
  duration?: number;
}

export interface ToastItem extends Required<Pick<ToastInput, 'message' | 'tone' | 'duration'>> {
  id: string;
  action?: ToastAction;
}

export interface AuthResult {
  ok: boolean;
  user?: PublicUser;
  error?: string;
  field?: 'name' | 'email' | 'password' | 'form';
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}
