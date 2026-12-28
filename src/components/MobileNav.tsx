import { Bookmark, Compass, LogOut, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useOnClickOutside } from '../hooks/useOnClickOutside';
import { useWatchlist } from '../context/WatchlistContext';
import { getInitials } from '../lib/format';

/** Fixed bottom navigation for phones and small tablets. Hidden from desktop via CSS. */
export function MobileNav() {
  const { currentUser, signOut } = useAuth();
  const { count } = useWatchlist();
  const { showToast } = useToast();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  useOnClickOutside([wrapRef], () => setSheetOpen(false), sheetOpen);

  useEffect(() => {
    if (!sheetOpen) return;
    const sheet = sheetRef.current;
    const firstFocusable = sheet?.querySelector<HTMLElement>('a, button');
    firstFocusable?.focus();

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setSheetOpen(false);
        accountButtonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sheetOpen]);

  const signInHref = `/login?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`;

  const handleSignOut = () => {
    setSheetOpen(false);
    signOut();
    showToast({ message: 'Signed out. See you at the next screening.', tone: 'info' });
  };

  return (
    <div className="mobile-nav-wrap" ref={wrapRef}>
      {sheetOpen && currentUser && (
        <div className="mobile-sheet" id="mobile-account-sheet" role="dialog" aria-label="Account" ref={sheetRef}>
          <div className="mobile-sheet__head">
            <span className="avatar avatar--lg" aria-hidden="true">
              {getInitials(currentUser.name)}
            </span>
            <div className="mobile-sheet__identity">
              <p className="account__fullname">{currentUser.name}</p>
              <p className="account__email">{currentUser.email}</p>
            </div>
            <button
              type="button"
              className="icon-button icon-button--outline icon-button--sm"
              aria-label="Close account menu"
              onClick={() => {
                setSheetOpen(false);
                accountButtonRef.current?.focus();
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="mobile-sheet__actions">
            <Link to="/watchlist" className="btn btn--secondary btn--block" onClick={() => setSheetOpen(false)}>
              <Bookmark size={17} aria-hidden="true" />
              My watchlist
              {count > 0 && <span className="btn__count">{count}</span>}
            </Link>
            <button type="button" className="btn btn--ghost btn--block mobile-sheet__signout" onClick={handleSignOut}>
              <LogOut size={17} aria-hidden="true" />
              Sign out
            </button>
          </div>
          <p className="account__hint">Demo account · stored in this browser only</p>
        </div>
      )}

      <nav className="mobile-nav" aria-label="Mobile">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `mobile-nav__item${isActive ? ' is-active' : ''}`}
          onClick={() => setSheetOpen(false)}
        >
          <Compass size={21} aria-hidden="true" />
          <span>Discover</span>
        </NavLink>
        <NavLink
          to="/watchlist"
          className={({ isActive }) => `mobile-nav__item${isActive ? ' is-active' : ''}`}
          onClick={() => setSheetOpen(false)}
        >
          <span className="mobile-nav__icon-wrap">
            <Bookmark size={21} aria-hidden="true" />
            {currentUser && count > 0 && <span className="mobile-nav__badge">{count > 99 ? '99+' : count}</span>}
          </span>
          <span>Watchlist</span>
        </NavLink>
        {currentUser ? (
          <button
            ref={accountButtonRef}
            type="button"
            className={`mobile-nav__item${sheetOpen ? ' is-active' : ''}`}
            aria-expanded={sheetOpen}
            aria-controls="mobile-account-sheet"
            onClick={() => setSheetOpen((value) => !value)}
          >
            <span className="avatar avatar--xs" aria-hidden="true">
              {getInitials(currentUser.name)}
            </span>
            <span>Account</span>
          </button>
        ) : (
          <Link to={signInHref} className="mobile-nav__item" onClick={() => setSheetOpen(false)}>
            <UserRound size={21} aria-hidden="true" />
            <span>Sign in</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
