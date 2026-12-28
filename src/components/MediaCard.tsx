import { BookmarkCheck, BookmarkPlus, Star } from 'lucide-react';
import { formatCardMeta } from '../lib/format';
import type { Title } from '../types';
import { TypeBadge } from './TypeBadge';

interface MediaCardProps {
  title: Title;
  saved: boolean;
  onOpen: (title: Title) => void;
  onToggleSave: (title: Title) => void;
}

/**
 * Poster-first card used in every grid and rail. The poster itself is a button
 * that opens the details modal; the bookmark button sits beside it (not inside
 * it) so there are no nested interactive controls.
 */
export function MediaCard({ title, saved, onOpen, onToggleSave }: MediaCardProps) {
  return (
    <article className="media-card" data-type={title.type}>
      <button
        type="button"
        className="media-card__poster"
        onClick={() => onOpen(title)}
        aria-label={`View details for ${title.title}`}
        aria-haspopup="dialog"
      >
        <img
          src={title.poster}
          alt={`${title.title} poster`}
          width={500}
          height={750}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <span className="media-card__shade" aria-hidden="true" />
        <TypeBadge type={title.type} className="media-card__type" />
        <span className="media-card__body">
          <span className="media-card__title">{title.title}</span>
          <span className="media-card__meta">
            <Star size={13} fill="currentColor" aria-hidden="true" />
            <span className="media-card__rating">{title.rating.toFixed(1)}</span>
            <span className="media-card__sep" aria-hidden="true">
              ·
            </span>
            <span>{formatCardMeta(title)}</span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className={`save-toggle${saved ? ' is-saved' : ''}`}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${title.title} from watchlist` : `Add ${title.title} to watchlist`}
        title={saved ? 'In your watchlist' : 'Add to watchlist'}
        onClick={() => onToggleSave(title)}
      >
        {saved ? (
          <BookmarkCheck size={19} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <BookmarkPlus size={19} strokeWidth={2.2} aria-hidden="true" />
        )}
      </button>
    </article>
  );
}
