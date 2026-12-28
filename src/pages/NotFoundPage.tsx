import { ArrowLeft, Compass } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getTitleById } from '../lib/catalog';

const FLOATING_POSTERS = ['interstellar', 'breaking-bad', 'frieren-beyond-journeys-end']
  .map((id) => getTitleById(id))
  .filter((title): title is NonNullable<typeof title> => Boolean(title?.poster));

export function NotFoundPage() {
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="not-found">
      <div className="not-found__glow" aria-hidden="true" />
      {FLOATING_POSTERS.length > 0 && (
        <div className="not-found__posters" aria-hidden="true">
          {FLOATING_POSTERS.map((title, index) => (
            <img
              key={title.id}
              src={title.poster}
              alt=""
              className={`not-found__poster not-found__poster--${index + 1}`}
              draggable={false}
            />
          ))}
        </div>
      )}

      <div className="container not-found__content">
        <p className="eyebrow">
          <span className="eyebrow__spark" aria-hidden="true" />
          Error 404 · Scene missing
        </p>
        <p className="not-found__code" aria-hidden="true">
          4<span>0</span>4
        </p>
        <h1 className="not-found__title">This scene didn’t make the final cut.</h1>
        <p className="not-found__desc">
          The page you’re looking for was moved, removed, or never existed. Let’s get you back to something worth
          watching.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary btn--lg">
            <Compass size={18} aria-hidden="true" />
            Back to discover
          </Link>
          <button type="button" className="btn btn--secondary btn--lg" onClick={handleGoBack}>
            <ArrowLeft size={18} aria-hidden="true" />
            Go back
          </button>
        </div>
        <div className="not-found__links">
          <span>Or try:</span>
          <Link to="/?sort=rating">Top rated</Link>
          <Link to="/?type=anime">Anime picks</Link>
          <Link to="/watchlist">Your watchlist</Link>
        </div>
      </div>
    </div>
  );
}
