import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWatchlist } from '../context/WatchlistContext';
import { AccountMenu } from './AccountMenu';
import { Logo } from './Logo';

export function Header() {
  const { currentUser } = useAuth();
  const { count } = useWatchlist();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const solid = scrolled || pathname !== '/';

  return (
    <header className={`site-header${solid ? ' is-solid' : ''}`}>
      <div className="container site-header__inner">
        <Logo />

        <nav className="site-nav" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}>
            Discover
          </NavLink>
          <NavLink to="/watchlist" className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}>
            Watchlist
            {currentUser && count > 0 && (
              <span className="site-nav__badge" aria-label={`${count} saved ${count === 1 ? 'title' : 'titles'}`}>
                {count > 99 ? '99+' : count}
              </span>
            )}
          </NavLink>
        </nav>

        <div className="site-header__actions">
          {currentUser ? (
            <AccountMenu />
          ) : (
            <>
              <NavLink to="/login" className="btn btn--ghost btn--sm">
                Sign in
              </NavLink>
              <NavLink to="/signup" className="btn btn--primary btn--sm">
                Join Lumina
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
