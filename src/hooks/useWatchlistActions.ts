import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWatchlist } from '../context/WatchlistContext';
import type { Title } from '../types';

/**
 * Shared "add / remove / undo" behaviour used by cards, hero slides, trending
 * and the details modal. Signed-out visitors are sent to /login with a `save`
 * parameter so the title is added automatically once they authenticate.
 */
export function useWatchlistActions() {
  const { currentUser } = useAuth();
  const { isSaved, getEntry, add, remove, restore } = useWatchlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const goToAuth = useCallback(
    (title: Title) => {
      const next = `${location.pathname}${location.search}`;
      const params = new URLSearchParams({ next, save: title.id });
      navigate(`/login?${params.toString()}`);
    },
    [location.pathname, location.search, navigate],
  );

  const addTitle = useCallback(
    (title: Title): 'added' | 'exists' | 'auth' => {
      if (!currentUser) {
        goToAuth(title);
        return 'auth';
      }
      if (isSaved(title.id)) return 'exists';
      add(title.id);
      showToast({ message: `Added “${title.title}” to your watchlist.`, tone: 'success' });
      return 'added';
    },
    [add, currentUser, goToAuth, isSaved, showToast],
  );

  const removeTitle = useCallback(
    (title: Title) => {
      if (!currentUser) return;
      const snapshot = getEntry(title.id) ?? { titleId: title.id, addedAt: Date.now() };
      remove(title.id);
      showToast({
        message: `Removed “${title.title}” from your watchlist.`,
        tone: 'info',
        action: { label: 'Undo', onClick: () => restore(snapshot) },
      });
    },
    [currentUser, getEntry, remove, restore, showToast],
  );

  const toggleTitle = useCallback(
    (title: Title) => {
      if (!currentUser) {
        goToAuth(title);
        return;
      }
      if (isSaved(title.id)) removeTitle(title);
      else addTitle(title);
    },
    [addTitle, currentUser, goToAuth, isSaved, removeTitle],
  );

  return { toggleTitle, addTitle, removeTitle, goToAuth, isSaved };
}
