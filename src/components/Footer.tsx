import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Logo } from './Logo';

export function Footer() {
  const { currentUser, signOut } = useAuth();
  const { showToast } = useToast();

  const handleSignOut = () => {
    signOut();
    showToast({ message: 'Signed out. See you at the next screening.', tone: 'info' });
  };

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Logo />
          <p className="site-footer__blurb">
            A quiet corner of the internet for people who love great stories — on the big screen, on the couch, and
            everywhere in between.
          </p>
          <p className="site-footer__note">
            Lumina is a frontend-only demo. Accounts and watchlists live in this browser, never on a server.
          </p>
        </div>

        <nav className="site-footer__col" aria-label="Browse">
          <h3>Browse</h3>
          <Link to="/">Discover</Link>
          <Link to="/?sort=rating">Top rated</Link>
          <Link to="/?type=movie">Movies</Link>
          <Link to="/?type=series">Series</Link>
          <Link to="/?type=anime">Anime</Link>
        </nav>

        <nav className="site-footer__col" aria-label="Genres">
          <h3>Moods</h3>
          <Link to="/?genre=Science+Fiction">Science fiction</Link>
          <Link to="/?genre=Drama">Drama</Link>
          <Link to="/?genre=Thriller">Thriller</Link>
          <Link to="/?genre=Comedy">Comedy</Link>
          <Link to="/?genre=Fantasy">Fantasy</Link>
        </nav>

        <nav className="site-footer__col" aria-label="Account">
          <h3>Account</h3>
          <Link to="/watchlist">Watchlist</Link>
          {currentUser ? (
            <>
              <span className="site-footer__signed-in">Signed in as {currentUser.name}</span>
              <button type="button" className="site-footer__button" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/signup">Create account</Link>
            </>
          )}
        </nav>
      </div>

      <div className="container site-footer__bottom">
        <p>© {new Date().getFullYear()} Lumina. Built with React, TypeScript and Vite.</p>
        <p>Title data and artwork courtesy of TMDB and Kitsu. Not endorsed or certified by either.</p>
      </div>
    </footer>
  );
}
