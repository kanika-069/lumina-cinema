import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DEMO_USER_ID } from '../lib/auth';
import { getTitleBySource } from '../lib/catalog';
import { readStorage, writeStorage } from '../lib/storage';
import type { MediaType, WatchlistEntry } from '../types';
import { useAuth } from './AuthContext';

export const WATCHLIST_STORAGE_KEY = 'lumina.watchlists.v1';

/** Per-user watchlists: { [userId]: WatchlistEntry[] }. */
export type WatchlistState = Record<string, WatchlistEntry[]>;

const EMPTY_ENTRIES: WatchlistEntry[] = [];
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The demo account starts with a small, varied watchlist so the feature is visible immediately. */
function createDemoEntries(now = Date.now()): WatchlistEntry[] {
  const seeds: Array<[MediaType, number, number]> = [
    ['movie', 693134, 2 * HOUR],
    ['series', 1396, 1 * DAY],
    ['anime', 46474, 2 * DAY], // Frieren: Beyond Journey's End (Kitsu id)
    ['movie', 496243, 4 * DAY],
    ['series', 95396, 6 * DAY],
  ];
  return seeds.flatMap(([type, sourceId, age]) => {
    const title = getTitleBySource(type, sourceId);
    return title ? [{ titleId: title.id, addedAt: now - age }] : [];
  });
}

export function createInitialWatchlistState(): WatchlistState {
  return { [DEMO_USER_ID]: createDemoEntries() };
}

function sanitizeEntries(value: unknown): WatchlistEntry[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const entries: WatchlistEntry[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Partial<WatchlistEntry>;
    if (typeof entry.titleId !== 'string' || typeof entry.addedAt !== 'number' || !Number.isFinite(entry.addedAt)) continue;
    if (seen.has(entry.titleId)) continue;
    seen.add(entry.titleId);
    entries.push({ titleId: entry.titleId, addedAt: entry.addedAt });
  }
  return entries;
}

export function loadWatchlistState(): WatchlistState {
  const stored = readStorage<Record<string, unknown>>(WATCHLIST_STORAGE_KEY);
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return createInitialWatchlistState();
  const state: WatchlistState = {};
  for (const [userId, entries] of Object.entries(stored)) {
    state[userId] = sanitizeEntries(entries);
  }
  return state;
}

interface WatchlistContextValue {
  /** Current user's entries, newest addition first. Empty for signed-out visitors. */
  entries: WatchlistEntry[];
  count: number;
  isSaved: (titleId: string) => boolean;
  getEntry: (titleId: string) => WatchlistEntry | undefined;
  /** Adds to the signed-in user, or to `forUserId` when a sign-in has just completed. */
  add: (titleId: string, forUserId?: string) => boolean;
  remove: (titleId: string) => void;
  restore: (entry: WatchlistEntry) => void;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const [state, setState] = useState<WatchlistState>(() => loadWatchlistState());
  const stateRef = useRef(state);

  const commit = useCallback((next: WatchlistState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const updateUserEntries = useCallback(
    (userId: string, updater: (entries: WatchlistEntry[]) => WatchlistEntry[]) => {
      const current = stateRef.current;
      const nextEntries = updater(current[userId] ?? []);
      commit({ ...current, [userId]: nextEntries });
    },
    [commit],
  );

  useEffect(() => {
    writeStorage(WATCHLIST_STORAGE_KEY, state);
  }, [state]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== WATCHLIST_STORAGE_KEY) return;
      commit(loadWatchlistState());
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [commit]);

  const userId = currentUser?.id ?? null;

  const entries = userId
    ? [...(state[userId] ?? [])].sort((a, b) => b.addedAt - a.addedAt)
    : EMPTY_ENTRIES;

  const savedIds = new Set(entries.map((entry) => entry.titleId));

  const isSaved = (titleId: string): boolean => savedIds.has(titleId);

  const getEntry = (titleId: string): WatchlistEntry | undefined =>
    entries.find((entry) => entry.titleId === titleId);

  const add = useCallback(
    (titleId: string, forUserId?: string): boolean => {
      // `forUserId` covers the moment right after sign-in: the auth context has
      // updated, but this component has not re-rendered with the new user yet.
      const targetUserId = forUserId ?? userId;
      if (!targetUserId) return false;
      let added = false;
      updateUserEntries(targetUserId, (current) => {
        if (current.some((entry) => entry.titleId === titleId)) return current;
        added = true;
        return [{ titleId, addedAt: Date.now() }, ...current];
      });
      return added;
    },
    [updateUserEntries, userId],
  );

  const remove = useCallback(
    (titleId: string) => {
      if (!userId) return;
      updateUserEntries(userId, (current) => current.filter((entry) => entry.titleId !== titleId));
    },
    [updateUserEntries, userId],
  );

  const restore = useCallback(
    (entry: WatchlistEntry) => {
      if (!userId) return;
      updateUserEntries(userId, (current) => {
        if (current.some((existing) => existing.titleId === entry.titleId)) return current;
        return [...current, entry];
      });
    },
    [updateUserEntries, userId],
  );

  const value: WatchlistContextValue = {
    entries,
    count: entries.length,
    isSaved,
    getEntry,
    add,
    remove,
    restore,
  };

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist(): WatchlistContextValue {
  const context = useContext(WatchlistContext);
  if (!context) throw new Error('useWatchlist must be used inside <WatchlistProvider>.');
  return context;
}
