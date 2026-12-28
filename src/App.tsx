import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ScrollToTop } from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { WatchlistProvider } from './context/WatchlistContext';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { WatchlistPage } from './pages/WatchlistPage';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Lumina — Discover films, series and anime',
  '/watchlist': 'Your watchlist · Lumina',
  '/login': 'Sign in · Lumina',
  '/signup': 'Create your account · Lumina',
};

export default function App() {
  const { pathname } = useLocation();
  const isAuthRoute = pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    document.title = PAGE_TITLES[pathname] ?? 'Page not found · Lumina';
  }, [pathname]);

  return (
    <AuthProvider>
      <WatchlistProvider>
        <ToastProvider>
          <ScrollToTop />
          <div className={`app${isAuthRoute ? ' app--auth' : ''}`}>
            <a
              className="skip-link"
              href="#main-content"
              onClick={(event) => {
                event.preventDefault();
                const main = document.getElementById('main-content');
                main?.focus({ preventScroll: true });
                main?.scrollIntoView({ block: 'start' });
              }}
            >
              Skip to content
            </a>

            {!isAuthRoute && <Header />}

            <main id="main-content" tabIndex={-1} className={`app__main${isAuthRoute ? ' app__main--auth' : ''}`}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/watchlist"
                  element={
                    <ProtectedRoute>
                      <WatchlistPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/signup" element={<AuthPage mode="signup" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>

            {!isAuthRoute && <Footer />}
            {!isAuthRoute && <MobileNav />}
          </div>
        </ToastProvider>
      </WatchlistProvider>
    </AuthProvider>
  );
}
